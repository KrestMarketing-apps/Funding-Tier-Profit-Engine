'use client';
import React, { useMemo, useState } from 'react';
import { DEFAULT_INPUTS } from '../operatingModel/config';
import { shield } from '../operatingModel/backends';
import {
  Callout, Field, NumberInput, Panel, Row, T,
  fmtMoney, fmtNum, td, tdNum, th,
} from '../operatingModel/ui';

// Debt mix and profit. The Shield buyout steps up by band and jumps at $20,000, so
// two books with the same average enrolled debt can earn very different money.
// This panel takes the share of paid files in each band (the numbers to ask Shield
// for) and shows profit, plus how profit moves with the size of a single file.

const CS = DEFAULT_INPUTS.consumerShield;
const PROGS = CS.programs;
const PAYOUT = PROGS.map((pr) => shield.buyoutPayout(pr.min, CS));
const MID = PROGS.map((pr) => (Number.isFinite(pr.max) ? Math.round((pr.min + pr.max) / 2) : Math.round(pr.min * 1.2)));
const CODE_INDEX_20K = PROGS.findIndex((pr) => pr.min === CS.buyout.highDebtMinDebt);
const CODE_INDEX_10K = PROGS.findIndex((pr) => pr.min === 10000);

type Preset = { label: string; w: number[] };
const PRESETS: Preset[] = [
  { label: 'All files near $17.5K', w: [0, 0, 0, 0, 100, 0, 0, 0, 0] },
  { label: 'Tight below the cliff', w: [0, 0, 10, 15, 45, 25, 5, 0, 0] },
  { label: 'Small files plus a few large', w: [25, 25, 20, 5, 0, 0, 0, 20, 5] },
  { label: 'Barbell', w: [10, 15, 15, 5, 5, 10, 10, 25, 5] },
  { label: 'Under $10K only', w: [34, 33, 33, 0, 0, 0, 0, 0, 0] },
];

function stats(w: number[], paid: number, commission: number, fixed: number) {
  const sum = w.reduce((a, b) => a + b, 0) || 1;
  const n = w.map((x) => x / sum);
  const avgDebt = n.reduce((a, x, i) => a + x * MID[i], 0);
  const payout = n.reduce((a, x, i) => a + x * PAYOUT[i], 0);
  const above20 = n.slice(CODE_INDEX_20K).reduce((a, b) => a + b, 0);
  const under10 = n.slice(0, CODE_INDEX_10K).reduce((a, b) => a + b, 0);
  const keep = payout - commission;
  return {
    avgDebt, payout, above20, under10, keep,
    profit: paid * keep - fixed,
    breakEven: keep > 0 ? fixed / keep : Infinity,
  };
}

function ProfitCurve({ paid, commission, fixed, mixAvg, mixProfit }: {
  paid: number; commission: number; fixed: number; mixAvg: number; mixProfit: number;
}) {
  const W = 920, H = 320, L = 66, R = 18, Tp = 16, B = 40;
  const xMin = 4000, xMax = 60000;
  const pts: { d: number; v: number }[] = [];
  for (let d = xMin; d <= xMax; d += 250) pts.push({ d, v: paid * (shield.buyoutPayout(d, CS) - commission) - fixed });
  const yMax = Math.max(...pts.map((q) => q.v), mixProfit) * 1.08;
  const yMin = Math.min(0, ...pts.map((q) => q.v));
  const iw = W - L - R, ih = H - Tp - B;
  const x = (d: number) => L + ((d - xMin) / (xMax - xMin)) * iw;
  const y = (v: number) => Tp + ih - ((v - yMin) / (yMax - yMin)) * ih;
  const path = pts.map((q, i) => `${i === 0 ? 'M' : 'L'}${x(q.d).toFixed(1)},${y(q.v).toFixed(1)}`).join(' ');
  const xt = [10000, 20000, 30000, 40000, 50000, 60000];
  const yt = [0, 0.25, 0.5, 0.75, 1].map((f) => yMin + f * (yMax - yMin));
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block' }} role="img"
      aria-label="Monthly profit if every paid file were the same enrolled debt amount">
      {yt.map((t) => (
        <g key={t}>
          <line x1={L} x2={W - R} y1={y(t)} y2={y(t)} stroke={T.lineSoft} />
          <text x={L - 8} y={y(t) + 3.5} textAnchor="end" fontSize="10" fill={T.muted} fontFamily={T.mono}>{fmtMoney(t)}</text>
        </g>
      ))}
      {xt.map((t) => (
        <text key={t} x={x(t)} y={H - 18} textAnchor="middle" fontSize="10" fill={T.muted} fontFamily={T.mono}>{fmtMoney(t)}</text>
      ))}
      <line x1={x(CS.buyout.highDebtMinDebt)} x2={x(CS.buyout.highDebtMinDebt)} y1={Tp} y2={Tp + ih} stroke="#d97706" strokeDasharray="4 3" />
      <text x={x(CS.buyout.highDebtMinDebt) + 5} y={Tp + 12} fontSize="10" fill="#b45309">$20,000 cliff</text>
      <path d={path} fill="none" stroke="#0f9d8a" strokeWidth={2.2} />
      <circle cx={x(Math.min(Math.max(mixAvg, xMin), xMax))} cy={y(mixProfit)} r={6} fill="#1a6ed8" stroke="#fff" strokeWidth={2} />
      <text x={x(Math.min(Math.max(mixAvg, xMin), xMax)) + 10} y={y(mixProfit) - 8} fontSize="10.5" fontWeight="700" fill="#1a6ed8">
        Your mix: {fmtMoney(mixProfit)}
      </text>
      <text x={L} y={H - 2} fontSize="10" fill={T.muted}>Every paid file at this enrolled debt amount →</text>
    </svg>
  );
}

const pctInput = (v: number) => `${Math.round(v * 100)}%`;

export default function MixProfit() {
  const [w, setW] = useState<number[]>(PRESETS[1].w);
  const [paid, setPaid] = useState(61);
  const [commission, setCommission] = useState(250);
  const [fixed, setFixed] = useState(20400);

  const s = useMemo(() => stats(w, paid, commission, fixed), [w, paid, commission, fixed]);
  const sum = w.reduce((a, b) => a + b, 0);
  const presetRows = useMemo(() => PRESETS.map((pr) => ({ pr, st: stats(pr.w, paid, commission, fixed) })), [paid, commission, fixed]);

  return (
    <Panel
      title="6 · Debt mix and profit"
      subtitle="The average enrolled debt hides the answer. What matters is the share of paid files in each band."
      accent="#1a6ed8"
    >
      <Callout tone="warn">
        <strong>Ask Shield for the mix, not the average.</strong> Their “about $19K” can describe a book of files all sitting at $19K ($1,092 each) or a split of small and large files that pays far more. Request, for our files over the last 90 days: the count of enrollments and of paid files in each of the nine bands (A to I), the share at $20,000 or more, the share under $10,000, and the average first-payment rate in each band.
      </Callout>

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', margin: '12px 0' }}>
        {PRESETS.map((pr) => (
          <button key={pr.label} onClick={() => setW(pr.w)} style={{
            border: `1px solid ${T.line}`, background: '#fff', borderRadius: 8, padding: '5px 10px',
            fontSize: 11.5, fontWeight: 700, color: T.body, cursor: 'pointer', fontFamily: T.sans,
          }}>{pr.label}</button>
        ))}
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
                  <NumberInput value={v} min={0} max={100} step={5} suffix="%" onChange={(n) => setW((cur) => cur.map((c, j) => (j === i ? n : c)))} />
                </td>
              ))}
              <td style={{ ...tdNum, fontWeight: 700, color: sum === 100 ? T.good : T.warn }}>{sum}%</td>
            </tr>
          </tbody>
        </table>
      </div>
      {sum !== 100 && <Callout tone="warn">The shares add to {sum}%. The results below scale them to 100%.</Callout>}

      <Row cols={3} style={{ marginTop: 12 }}>
        <Field label="Paid files a month"><NumberInput value={paid} min={0} step={5} onChange={setPaid} /></Field>
        <Field label="Average rep pay per paid file"><NumberInput value={commission} min={0} step={25} prefix="$" onChange={setCommission} /></Field>
        <Field label="Fixed costs a month"><NumberInput value={fixed} min={0} step={500} prefix="$" onChange={setFixed} /></Field>
      </Row>

      <Row cols={4} style={{ marginTop: 12 }}>
        {[
          { l: 'Average enrolled debt', v: fmtMoney(s.avgDebt) },
          { l: 'Average Shield payout per paid file', v: fmtMoney(s.payout) },
          { l: 'Share at $20,000 or more', v: pctInput(s.above20) },
          { l: 'Share under $10,000', v: pctInput(s.under10) },
          { l: 'We keep per paid file', v: fmtMoney(s.keep) },
          { l: 'Paid files to break even', v: Number.isFinite(s.breakEven) ? fmtNum(Math.ceil(s.breakEven)) : 'never' },
          { l: 'Profit a month, before the Manager draw', v: fmtMoney(s.profit), tone: s.profit >= 0 ? T.good : T.bad },
          { l: 'Profit a year', v: fmtMoney(s.profit * 12), tone: s.profit >= 0 ? T.good : T.bad },
        ].map((c) => (
          <div key={c.l} style={{ border: `1px solid ${T.line}`, borderRadius: 11, padding: '11px 13px', background: '#fff' }}>
            <div style={{ fontSize: 9, fontWeight: 700, letterSpacing: 0.5, textTransform: 'uppercase', color: T.muted }}>{c.l}</div>
            <div style={{ fontSize: 19, fontWeight: 800, marginTop: 5, fontFamily: T.mono, color: c.tone ?? T.ink }}>{c.v}</div>
          </div>
        ))}
      </Row>

      <div style={{ marginTop: 18, fontSize: 12.5, fontWeight: 700, color: T.ink }}>Profit if every paid file were the same size</div>
      <div style={{ fontSize: 11, color: T.muted, marginBottom: 6 }}>The green line steps up at each band. The blue dot is your mix above. When it sits above the line, the mix earns more than a book of identical files at the same average.</div>
      <ProfitCurve paid={paid} commission={commission} fixed={fixed} mixAvg={s.avgDebt} mixProfit={s.profit} />

      <div style={{ marginTop: 14, fontSize: 12.5, fontWeight: 700, color: T.ink }}>Same inputs, different mixes</div>
      <div style={{ overflowX: 'auto', marginTop: 6 }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              <th style={th}>Mix</th>
              <th style={{ ...th, textAlign: 'right' }}>Average Debt</th>
              <th style={{ ...th, textAlign: 'right' }}>At $20K+</th>
              <th style={{ ...th, textAlign: 'right' }}>Under $10K</th>
              <th style={{ ...th, textAlign: 'right' }}>Payout / File</th>
              <th style={{ ...th, textAlign: 'right' }}>Break-Even Files</th>
              <th style={{ ...th, textAlign: 'right' }}>Profit / Month</th>
            </tr>
          </thead>
          <tbody>
            {presetRows.map(({ pr, st }) => (
              <tr key={pr.label}>
                <td style={{ ...td, fontWeight: 700 }}>{pr.label}</td>
                <td style={tdNum}>{fmtMoney(st.avgDebt)}</td>
                <td style={tdNum}>{pctInput(st.above20)}</td>
                <td style={tdNum}>{pctInput(st.under10)}</td>
                <td style={tdNum}>{fmtMoney(st.payout)}</td>
                <td style={tdNum}>{Number.isFinite(st.breakEven) ? Math.ceil(st.breakEven) : 'never'}</td>
                <td style={{ ...tdNum, fontWeight: 700, color: st.profit >= 0 ? T.good : T.bad }}>{fmtMoney(st.profit)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div style={{ marginTop: 16, fontSize: 12.5, fontWeight: 700, color: T.ink }}>KPIs to run the floor on</div>
      <ul style={{ margin: '6px 0 0 18px', padding: 0, fontSize: 12, lineHeight: 1.7, color: T.body }}>
        <li><strong>Paid files per week.</strong> Break-even is {Number.isFinite(s.breakEven) ? Math.ceil(s.breakEven) : '—'} a month ({Number.isFinite(s.breakEven) ? (s.breakEven / (52 / 12)).toFixed(1) : '—'} a week) at this mix.</li>
        <li><strong>First-payment clear rate.</strong> Enrollments only count once the first payment clears, so this is the multiplier on everything.</li>
        <li><strong>Share at $20,000 or more.</strong> Each point moves profit more than any other mix number, because a file over the cliff pays $888 or more extra.</li>
        <li><strong>Share under $10,000.</strong> These files pay $702 each. Watch for it growing.</li>
        <li><strong>Average enrolled debt per rep, against the team.</strong> Low can mean skipped questions, high can mean padding. Audit both against the credit report and the recording.</li>
      </ul>
      <div style={{ marginTop: 10, fontSize: 11, color: T.muted, lineHeight: 1.6 }}>
        Average debt uses the midpoint of each band, and $60,000 for the top band, so it is an estimate. Profit is before the Manager draw, taxes and any growth spend. It assumes every paid file is a buyout.
      </div>
    </Panel>
  );
}
