'use client';
import React, { useMemo, useState } from 'react';
import { Callout, Field, NumberInput, Panel, Row, T, fmtMoney, fmtNum, td, tdNum, th } from '../operatingModel/ui';
import {
  COSTS, CUT_AMOUNT, MID, PAY_BANDS, PAYOUT, PROGS, SCENARIOS, breakEvenClearRate, compute, mixStats, type Mix,
} from './model';

// Full simulator. Every variable is live: reps, enrollments per rep, the share of
// first payments that clear (a buyout needs only ONE cleared payment), the mix of
// file sizes, rep pay, the Shield fee and the other fixed costs.

type Preset = { label: string; w: Mix };
const PRESETS: Preset[] = [
  { label: 'All files near $17.5K', w: [0, 0, 0, 0, 100, 0, 0, 0, 0] },
  { label: 'Tight below the cliff', w: [0, 0, 10, 15, 45, 25, 5, 0, 0] },
  { label: 'Small files plus a few large', w: [25, 25, 20, 5, 0, 0, 0, 20, 5] },
  { label: 'Barbell', w: [10, 15, 15, 5, 5, 10, 10, 25, 5] },
  { label: 'Under $10K only', w: [34, 33, 33, 0, 0, 0, 0, 0, 0] },
];

const pctOf = (v: number) => `${Math.round(v * 100)}%`;
const tone = (v: number) => (v >= 0 ? T.good : T.bad);

function bandIndex(d: number) {
  const i = PROGS.findIndex((p) => d >= p.min && d <= p.max);
  return i < 0 ? 0 : i;
}

function ProfitCurve({ base, mixProfit, mixAvg }: {
  base: Omit<Parameters<typeof compute>[0], 'mix'>; mixProfit: number; mixAvg: number;
}) {
  const W = 920, H = 300, L = 66, R = 24, Tp = 16, B = 40;
  const xMin = 4000, xMax = 60000;
  const pts: { d: number; v: number }[] = [];
  for (let d = xMin; d <= xMax; d += 250) {
    const w = PROGS.map((_, i) => (i === bandIndex(d) ? 100 : 0));
    pts.push({ d, v: compute({ ...base, mix: w }).profit });
  }
  const yMax = Math.max(...pts.map((q) => q.v), mixProfit) * 1.08;
  const yMin = Math.min(0, ...pts.map((q) => q.v), mixProfit);
  const iw = W - L - R, ih = H - Tp - B;
  const x = (d: number) => L + ((d - xMin) / (xMax - xMin)) * iw;
  const y = (v: number) => Tp + ih - ((v - yMin) / (yMax - yMin)) * ih;
  const path = pts.map((q, i) => `${i === 0 ? 'M' : 'L'}${x(q.d).toFixed(1)},${y(q.v).toFixed(1)}`).join(' ');
  const yt = [0, 0.25, 0.5, 0.75, 1].map((f) => yMin + f * (yMax - yMin));
  const cx = x(Math.min(Math.max(mixAvg, xMin), xMax));
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block' }} role="img"
      aria-label="Monthly profit if every paid file were the same enrolled debt amount">
      {yt.map((t) => (
        <g key={t}>
          <line x1={L} x2={W - R} y1={y(t)} y2={y(t)} stroke={T.lineSoft} />
          <text x={L - 8} y={y(t) + 3.5} textAnchor="end" fontSize="10" fill={T.muted} fontFamily={T.mono}>{fmtMoney(t)}</text>
        </g>
      ))}
      {[10000, 20000, 30000, 40000, 50000, 60000].map((t) => (
        <text key={t} x={x(t)} y={H - 18} textAnchor="middle" fontSize="10" fill={T.muted} fontFamily={T.mono}>{fmtMoney(t)}</text>
      ))}
      <line x1={x(20000)} x2={x(20000)} y1={Tp} y2={Tp + ih} stroke="#d97706" strokeDasharray="4 3" />
      <text x={x(20000) + 5} y={Tp + 12} fontSize="10" fill="#b45309">$20,000 cliff</text>
      <path d={path} fill="none" stroke="#0f9d8a" strokeWidth={2.2} />
      <circle cx={cx} cy={y(mixProfit)} r={6} fill="#1a6ed8" stroke="#fff" strokeWidth={2} />
      <text x={Math.min(cx + 10, W - 150)} y={y(mixProfit) - 9} fontSize="10.5" fontWeight="700" fill="#1a6ed8">Your mix: {fmtMoney(mixProfit)}</text>
      <text x={L} y={H - 2} fontSize="10" fill={T.muted}>Every paid file at this enrolled debt amount →</text>
    </svg>
  );
}

export default function MixProfit() {
  const [w, setW] = useState<Mix>(PRESETS[1].w);
  const [reps, setReps] = useState(4);
  const [perRepWeek, setPerRepWeek] = useState(5.875);
  const [clear, setClear] = useState(60); // percent
  const [productivity, setProductivity] = useState(100);
  const [rates, setRates] = useState<number[]>(PAY_BANDS.map((b) => b.rate));
  const [feeWeek, setFeeWeek] = useState(COSTS.feePerRepWeek);
  const [weeksBilled, setWeeksBilled] = useState(COSTS.billedWeeksPerYear);
  const [svc, setSvc] = useState(COSTS.servicesPerRepMonth);
  const [other, setOther] = useState(COSTS.otherFixedMonth);
  const [cutPct, setCutPct] = useState(0);
  const [cutAmt, setCutAmt] = useState(CUT_AMOUNT);

  const base = useMemo(() => ({
    reps, enrollPerRepWeek: perRepWeek, clearRate: clear / 100, productivity: productivity / 100,
    payRates: rates, feePerRepWeek: feeWeek, billedWeeksPerYear: weeksBilled, servicesPerRepMonth: svc, otherFixedMonth: other, cutShare: cutPct / 100, cutAmt,
  }), [reps, perRepWeek, clear, productivity, rates, feeWeek, weeksBilled, svc, other, cutPct, cutAmt]);

  const r = useMemo(() => compute({ ...base, mix: w }), [base, w]);
  const ms = useMemo(() => mixStats(w, cutPct / 100, cutAmt), [w, cutPct, cutAmt]);
  const sum = w.reduce((a, b) => a + b, 0);
  const keepPerFile = r.paidMonth > 0 ? (r.revenue - r.repPay) / r.paidMonth : 0;
  const bevenClear = useMemo(() => {
    const { clearRate: _c, ...rest } = base;
    return breakEvenClearRate({ ...rest, mix: w });
  }, [base, w]);

  // Grid: profit by first-payment rate (rows) and enrollments per week (columns), at the current reps and mix.
  const clearRows = [40, 50, 60, 70, 80, 90];
  const weekCols = [12, 16, 20, 24, 28, 32];
  const grid = clearRows.map((c) => weekCols.map((wk) => compute({
    ...base, clearRate: c / 100, mix: w, productivity: 1, enrollPerRepWeek: wk / Math.max(reps, 1),
  }).profit));

  const rowOfScenarios = SCENARIOS.map((s) => ({
    s, vals: [40, 50, 60, 70, 80].map((c) => compute({
      reps, enrollPerRepWeek: s.enrollPerRepWeek, clearRate: c / 100, mix: s.mix, productivity: productivity / 100,
      payRates: rates, feePerRepWeek: feeWeek, billedWeeksPerYear: weeksBilled, servicesPerRepMonth: svc, otherFixedMonth: other,
    }).profit),
  }));

  const btn: React.CSSProperties = {
    border: `1px solid ${T.line}`, background: '#fff', borderRadius: 8, padding: '5px 10px',
    fontSize: 11.5, fontWeight: 700, color: T.body, cursor: 'pointer', fontFamily: T.sans,
  };

  return (
    <Panel
      title="6 · Full simulator: first-payment rate, volume, file mix, reps and costs"
      subtitle="Change anything. A buyout needs only one cleared payment, so the first-payment rate decides how many enrollments turn into revenue."
      accent="#1a6ed8"
    >
      <Callout tone="warn">
        <strong>The first-payment rate is the multiplier on everything.</strong> An enrollment earns nothing until its first payment clears, and then it earns the whole buyout at once. Ask Shield for the clear rate overall and by band, for our files, over the last 90 days. We measured 60%. Shield quoted 80%.
      </Callout>

      <Row cols={4} style={{ marginTop: 12 }}>
        <Field label="Reps inside Shield"><NumberInput value={reps} min={1} step={1} onChange={setReps} /></Field>
        <Field label="Gross enrollments per rep per week (before first-payment failures)"><NumberInput value={perRepWeek} min={0} step={0.25} onChange={setPerRepWeek} /></Field>
        <Field label="First payments that clear" hint="One cleared payment triggers the buyout.">
          <NumberInput value={clear} min={0} max={100} step={5} suffix="%" onChange={setClear} />
        </Field>
        <Field label="Output of reps beyond the first 4 (%)" hint="The first 4 reps produce the enrollments per rep above. Each rep added beyond 4 produces this share of it. No effect at 4 or fewer reps."><NumberInput value={productivity} min={0} max={200} step={5} suffix="%" onChange={setProductivity} /></Field>
      </Row>
      <Row cols={4} style={{ marginTop: 8 }}>
        <Field label="Shield fee per rep per completed 40-hour week"><NumberInput value={feeWeek} min={0} step={50} prefix="$" onChange={setFeeWeek} /></Field>
        <Field label="Weeks billed per year" hint="52 less holidays, outages and training weeks Shield credits"><NumberInput value={weeksBilled} min={0} max={52} step={1} onChange={setWeeksBilled} /></Field>
        <Field label="Credit reports and documents per rep per month"><NumberInput value={svc} min={0} step={25} prefix="$" onChange={setSvc} /></Field>
        <Field label="Other fixed costs a month (E&O, Array, Funding Tier system and AI)"><NumberInput value={other} min={0} step={100} prefix="$" onChange={setOther} /></Field>
        <Field label="Files with a client payment of $270 or more that are cut (%)" hint="Client payments on those programs may be adjusted down. 0 means none are cut. All files are assumed bought out."><NumberInput value={cutPct} min={0} max={100} step={5} suffix="%" onChange={setCutPct} /></Field>
        <Field label="Amount each cut payment drops ($)" hint="Lowers the Shield buyout; see the payment-cut panel"><NumberInput value={cutAmt} min={0} max={270} step={10} prefix="$" onChange={setCutAmt} /></Field>
        <Field label="Rep pay per paid file: 1–20 / 21–35 / 36+">
          <div style={{ display: 'flex', gap: 6 }}>
            {rates.map((v, i) => (
              <NumberInput key={i} value={v} min={0} step={25} prefix="$" onChange={(n) => setRates((cur) => cur.map((c, j) => (j === i ? n : c)))} />
            ))}
          </div>
        </Field>
      </Row>

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', margin: '14px 0 8px' }}>
        <span style={{ fontSize: 11, fontWeight: 700, color: T.muted, alignSelf: 'center', textTransform: 'uppercase', letterSpacing: 0.5 }}>File mix</span>
        {PRESETS.map((pr) => <button key={pr.label} onClick={() => setW(pr.w)} style={btn}>{pr.label}</button>)}
      </div>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ borderCollapse: 'collapse', width: '100%' }}>
          <thead>
            <tr>
              <th style={th}>Share of paid files</th>
              {PROGS.map((pr) => <th key={pr.code} style={{ ...th, textAlign: 'right' }}>{pr.code}</th>)}
              <th style={{ ...th, textAlign: 'right' }}>Total</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td style={td}>Enrolled debt</td>
              {PROGS.map((pr) => (
                <td key={pr.code} style={{ ...tdNum, fontSize: 10.5 }}>
                  {pr.min >= 1000 ? `$${pr.min / 1000}K` : fmtMoney(pr.min)}{Number.isFinite(pr.max) ? '' : '+'}
                </td>
              ))}
              <td style={td} />
            </tr>
            <tr>
              <td style={td}>Shield pays us</td>
              {PAYOUT.map((v, i) => <td key={i} style={tdNum}>{fmtMoney(v)}</td>)}
              <td style={td} />
            </tr>
            <tr>
              <td style={td}>Percent of files</td>
              {w.map((v, i) => (
                <td key={i} style={{ ...td, minWidth: 64 }}>
                  <NumberInput value={v} min={0} max={Math.max(0, 100 - (sum - v))} step={5} suffix="%" onChange={(n) => setW((cur) => { const others = cur.reduce((a, b, j) => a + (j === i ? 0 : b), 0); return cur.map((c, j) => (j === i ? Math.max(0, Math.min(n, 100 - others)) : c)); })} />
                </td>
              ))}
              <td style={{ ...tdNum, fontWeight: 700, color: sum === 100 ? T.good : T.warn }}>{sum}%</td>
            </tr>
          </tbody>
        </table>
      </div>
      {sum !== 100 && <Callout tone="warn">The shares can total at most 100% and now add to {sum}%. {100 - sum}% of files are not placed in a program yet. Until the total is 100%, the results scale what is entered up to 100%.</Callout>}

      <Row cols={4} style={{ marginTop: 14 }}>
        {[
          { l: 'Gross enrollments a week (before first-payment failures)', v: fmtNum(r.enrollWeek, 1) },
          { l: 'Net paid files a week (after first-payment failures)', v: fmtNum(r.paidWeek, 1) },
          { l: 'Gross enrollments a month', v: fmtNum(r.enrollMonth, 1) },
          { l: 'Net paid files a month (earn the buyout)', v: fmtNum(r.paidMonth, 1) },
          { l: 'Average enrolled debt (est.)', v: fmtMoney(ms.avgDebt) },
          { l: 'Share at $20,000 or more', v: pctOf(ms.above20) },
          { l: 'Shield pays us a month', v: fmtMoney(r.revenue) },
          { l: 'Rep pay and fixed costs a month', v: `-${fmtMoney(r.repPay + r.fixed)}` },
          { l: 'Profit a month, before Manager draw', v: fmtMoney(r.profit), c: tone(r.profit) },
          { l: 'Profit a year', v: fmtMoney(r.profit * 12), c: tone(r.profit) },
          { l: 'We keep per paid file', v: fmtMoney(keepPerFile) },
          { l: 'First-payment rate needed to break even', v: bevenClear == null ? 'not reachable' : pctOf(bevenClear), c: bevenClear == null || bevenClear > clear / 100 ? T.bad : T.good },
          { l: 'Paid files needed to break even', v: keepPerFile > 0 ? fmtNum(Math.ceil(r.fixed / keepPerFile)) : 'never' },
          { l: 'Cash out in month one', v: fmtMoney(-r.fixed) },
        ].map((c) => (
          <div key={c.l} style={{ border: `1px solid ${T.line}`, borderRadius: 11, padding: '11px 13px', background: '#fff' }}>
            <div style={{ fontSize: 9, fontWeight: 700, letterSpacing: 0.5, textTransform: 'uppercase', color: T.muted }}>{c.l}</div>
            <div style={{ fontSize: 19, fontWeight: 800, marginTop: 5, fontFamily: T.mono, color: c.c ?? T.ink }}>{c.v}</div>
          </div>
        ))}
      </Row>

      <div style={{ marginTop: 20, fontSize: 12.5, fontWeight: 700, color: T.ink }}>Profit a month: first-payment rate against gross enrollments a week (net paid files a week = gross × rate)</div>
      <div style={{ fontSize: 11, color: T.muted, marginBottom: 6 }}>At {reps} reps, the file mix above, and the costs and rep pay above.</div>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              <th style={th}>First payments that clear</th>
              {weekCols.map((c) => <th key={c} style={{ ...th, textAlign: 'right' }}>{c} a week</th>)}
            </tr>
          </thead>
          <tbody>
            {clearRows.map((c, i) => (
              <tr key={c}>
                <td style={{ ...td, fontWeight: 700 }}>{c}%</td>
                {grid[i].map((v, j) => (
                  <td key={j} style={{ ...tdNum, color: tone(v), background: v < 0 ? T.badBg : v < 5000 ? T.warnBg : undefined, fontWeight: 600 }}>{fmtMoney(v)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div style={{ marginTop: 18, fontSize: 12.5, fontWeight: 700, color: T.ink }}>The four default scenarios at different first-payment rates</div>
      <div style={{ overflowX: 'auto', marginTop: 6 }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              <th style={th}>Scenario</th>
              {[40, 50, 60, 70, 80].map((c) => <th key={c} style={{ ...th, textAlign: 'right' }}>{c}% clear</th>)}
            </tr>
          </thead>
          <tbody>
            {rowOfScenarios.map(({ s, vals }) => (
              <tr key={s.key}>
                <td style={{ ...td, fontWeight: 700 }}>{s.name}</td>
                {vals.map((v, i) => <td key={i} style={{ ...tdNum, color: tone(v) }}>{fmtMoney(v)}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div style={{ marginTop: 18, fontSize: 12.5, fontWeight: 700, color: T.ink }}>Profit if every paid file were the same size</div>
      <div style={{ fontSize: 11, color: T.muted, marginBottom: 6 }}>The green line steps up at each band. The blue dot is your mix. When it sits above the line, the mix earns more than identical files at the same average.</div>
      <ProfitCurve base={base} mixProfit={r.profit} mixAvg={ms.avgDebt} />

      <div style={{ marginTop: 16, fontSize: 12.5, fontWeight: 700, color: T.ink }}>KPIs to run the floor on</div>
      <ul style={{ margin: '6px 0 0 18px', padding: 0, fontSize: 12, lineHeight: 1.7, color: T.body }}>
        <li><strong>Gross enrollments per rep per week.</strong> Files signed, counted before any first-payment failure. The first-payment rate is applied after this number, never inside it.</li>
        <li><strong>First-payment clear rate.</strong> At this mix it must stay above {bevenClear == null ? 'a level we cannot reach' : pctOf(bevenClear)} to break even. Track it weekly, overall and by band.</li>
        <li><strong>Share at $20,000 or more.</strong> Each point moves profit more than any other mix number.</li>
        <li><strong>Share under $10,000.</strong> These files pay $702 each. Watch for it growing.</li>
        <li><strong>Average enrolled debt per rep against the team.</strong> Low can mean skipped questions, high can mean padding.</li>
      </ul>
      <div style={{ marginTop: 10, fontSize: 11, color: T.muted, lineHeight: 1.6 }}>
        Average debt uses the midpoint of each band ({MID.map((m) => fmtMoney(m)).join(', ')}), so it is an estimate. Profit is before the Manager draw, taxes and growth spend. It assumes every paid file is a buyout, and revenue arrives 30 to 45 days after signup.
      </div>
    </Panel>
  );
}
