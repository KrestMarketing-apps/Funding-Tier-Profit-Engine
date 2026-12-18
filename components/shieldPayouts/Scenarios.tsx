'use client';
import React, { useState } from 'react';
import { Callout, Field, NumberInput, Panel, Row, T, fmtMoney, fmtNum, td, tdNum, th } from '../operatingModel/ui';
import { REP_COUNTS, SCENARIOS, MID, PROGS, mixFromAverage, mixStats, scenarioResult, MIXES, CUT_AMOUNT } from './model';

// The four default scenarios. The same four are in the PDF shared with Shield
// Services, so everyone is reading the same numbers.

const TONE: Record<string, string> = {
  losing: '#b91c1c', cutoff: '#b45309', average: '#0b7d6e', exceptional: '#1a6ed8',
};

const pctOf = (n: number) => `${Math.round(n * 100)}%`;
const signed = (n: number) => fmtMoney(n);

export default function Scenarios() {
  const [reps, setReps] = useState(4);
  const [prod, setProd] = useState(1);
  const [cutPct, setCutPct] = useState(0);
  const [cutAmt, setCutAmt] = useState(CUT_AMOUNT);
  const [clearPct, setClearPct] = useState(60); // one specified default, applied to all four scenarios
  const [mixMode, setMixMode] = useState<'own' | 'avg' | 'alloc'>('own');
  const [avgDebt, setAvgDebt] = useState(17500);
  const [alloc, setAlloc] = useState<number[]>([...MIXES.tightBelowCliff.w]);
  const allocSum = alloc.reduce((a, b) => a + b, 0);

  const btn = (active: boolean): React.CSSProperties => ({
    border: `1px solid ${active ? T.brand : T.line}`, background: active ? T.brandSoft : '#fff',
    color: active ? T.brandDark : T.body, borderRadius: 8, padding: '5px 11px',
    fontSize: 12, fontWeight: 700, cursor: 'pointer', fontFamily: T.sans,
  });

  const overrideMix = mixMode === 'avg' ? mixFromAverage(avgDebt) : mixMode === 'alloc' ? (allocSum > 0 ? alloc : null) : null;
  const withClear = (s: typeof SCENARIOS[number]) => ({ ...s, clearRate: clearPct / 100, ...(overrideMix ? { mix: overrideMix } : {}) });
  const res = SCENARIOS.map((s0) => { const s = withClear(s0); return { s, r: scenarioResult(s, reps, prod, cutPct / 100, cutAmt) }; });

  return (
    <Panel
      title="5 · Default scenarios: losing, break-even, average, exceptional"
      subtitle="Same four scenarios as the PDF for Shield Services. Volume is per rep, so they scale with headcount."
      accent="#d97706"
    >
      <div style={{ display: 'flex', gap: 6, alignItems: 'center', marginBottom: 10 }}>
        <span style={{ fontSize: 11, fontWeight: 700, color: T.muted, textTransform: 'uppercase', letterSpacing: 0.5 }}>Reps</span>
        {REP_COUNTS.map((n) => <button key={n} onClick={() => setReps(n)} style={btn(reps === n)}>{n}</button>)}
      </div>
      <Row cols={3}>
        <Field label="First-payment success rate (%)" hint="Share of gross enrollments whose first payment clears. One rate, applied to all four scenarios. Default 60%.">
          <NumberInput value={clearPct} min={0} max={100} step={1} suffix="%" onChange={setClearPct} />
        </Field>
        <Field label="Output of added reps (%)" hint="The first 4 reps produce each scenario's enrollments per rep per week. Every rep beyond 4 produces this share of that. 100% means added reps match the first four. No effect at 4 reps.">
          <NumberInput value={Math.round(prod * 100)} min={0} max={150} step={5} suffix="%" onChange={(v) => setProd(v / 100)} />
        </Field>
        <Field label="File mix" hint="What share of net paid files fall in each program. Choose how to set it.">
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <button onClick={() => setMixMode('own')} style={btn(mixMode === 'own')}>Each scenario&rsquo;s own</button>
            <button onClick={() => setMixMode('avg')} style={btn(mixMode === 'avg')}>Average enrolled debt</button>
            <button onClick={() => setMixMode('alloc')} style={btn(mixMode === 'alloc')}>Allocation by range</button>
          </div>
        </Field>
      </Row>
      <Row cols={3} style={{ marginTop: 8 }}>
        <Field label="Files with a client payment of $270 or more that are cut (%)" hint="Those programs may be adjusted down. 0 means none are cut. Every file is assumed bought out.">
          <NumberInput value={cutPct} min={0} max={100} step={5} suffix="%" onChange={setCutPct} />
        </Field>
        <Field label="Amount each cut payment drops ($)" hint="Lowers the Shield buyout. See the Payment Cut panel below.">
          <NumberInput value={cutAmt} min={0} max={270} step={10} prefix="$" onChange={setCutAmt} />
        </Field>
      </Row>
      {mixMode === 'avg' && (
        <div style={{ margin: '10px 0' }}>
          <Row cols={3}>
            <Field label="Average enrolled debt" hint="Files are split between the two nearest program midpoints so the average matches. Applied to all four scenarios.">
              <NumberInput value={avgDebt} min={4000} max={60000} step={500} prefix="$" onChange={setAvgDebt} />
            </Field>
          </Row>
        </div>
      )}
      {mixMode === 'alloc' && (
        <div style={{ margin: '10px 0' }}>
          <div style={{ fontSize: 11, color: T.muted, marginBottom: 4 }}>Share of net paid files in each program. The shares can total at most 100%. Total now {Math.round(allocSum)}%, {Math.max(0, 100 - Math.round(allocSum))}% left to place. Average enrolled debt: {fmtMoney(mixStats(alloc).avgDebt)}.</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: 8 }}>
            {PROGS.map((p, k) => (
              <Field key={p.code} label={`${p.code}: ${fmtMoney(p.min)}${Number.isFinite(p.max) ? ' to ' + fmtMoney(Math.floor(p.max)) : '+'}`}>
                <NumberInput value={alloc[k]} min={0} max={Math.max(0, 100 - (allocSum - alloc[k]))} step={5} suffix="%" onChange={(v) => setAlloc(alloc.map((a, q) => (q === k ? Math.max(0, Math.min(v, 100 - (allocSum - a))) : a)))} />
              </Field>
            ))}
          </div>
        </div>
      )}
      {mixMode !== 'own' && <div style={{ fontSize: 11, color: T.muted, margin: '4px 0 8px' }}>The four scenarios now differ only in volume per rep. The file mix and first-payment rate above are the same for all four.</div>}

      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              <th style={th}>At {reps} reps</th>
              {res.map(({ s }) => <th key={s.key} style={{ ...th, textAlign: 'right', color: TONE[s.key] }}>{s.name}</th>)}
            </tr>
          </thead>
          <tbody>
            {[
              { l: 'Gross enrollments a week (signed, before first-payment failures)', f: (r: ReturnType<typeof scenarioResult>) => fmtNum(r.enrollWeek, 1) },
              { l: 'First-payment success rate', f: (_: any, s: typeof SCENARIOS[number]) => pctOf(s.clearRate) },
              { l: 'Net paid files a week (after first-payment failures)', f: (r: ReturnType<typeof scenarioResult>) => fmtNum(r.paidWeek, 1) },
              { l: 'Gross enrollments a month (weekly × 52 ÷ 12)', f: (r: ReturnType<typeof scenarioResult>) => fmtNum(r.enrollMonth, 1) },
              { l: 'Net paid files a month (these earn the buyout)', f: (r: ReturnType<typeof scenarioResult>) => fmtNum(r.paidMonth, 1) },
              { l: 'Average enrolled debt (est.)', f: (r: ReturnType<typeof scenarioResult>) => fmtMoney(r.avgDebt) },
              { l: 'Share at $20,000 or more', f: (r: ReturnType<typeof scenarioResult>) => pctOf(r.above20) },
              { l: 'Shield pays us a month', f: (r: ReturnType<typeof scenarioResult>) => fmtMoney(r.revenue) },
              { l: 'Rep pay (volume plan)', f: (r: ReturnType<typeof scenarioResult>) => `-${fmtMoney(r.repPay)}` },
              { l: 'Shield fee', f: (r: ReturnType<typeof scenarioResult>) => `-${fmtMoney(r.shieldFee)}` },
              { l: 'Credit reports, documents, other fixed', f: (r: ReturnType<typeof scenarioResult>) => `-${fmtMoney(r.services + r.other)}` },
            ].map((row) => (
              <tr key={row.l}>
                <td style={td}>{row.l}</td>
                {res.map(({ s, r }) => <td key={s.key} style={tdNum}>{(row.f as any)(r, s)}</td>)}
              </tr>
            ))}
            <tr>
              <td style={{ ...td, fontWeight: 800, color: T.ink }}>Profit a month</td>
              {res.map(({ s, r }) => (
                <td key={s.key} style={{ ...tdNum, fontWeight: 800, color: r.profit >= 0 ? T.good : T.bad }}>{signed(r.profit)}</td>
              ))}
            </tr>
            <tr>
              <td style={td}>Cash out in month one</td>
              {res.map(({ s, r }) => <td key={s.key} style={tdNum}>{signed(r.firstMonthCash)}</td>)}
            </tr>
          </tbody>
        </table>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 10, marginTop: 12 }}>
        {SCENARIOS.map((s) => (
          <div key={s.key} style={{ border: `1px solid ${T.line}`, borderLeft: `4px solid ${TONE[s.key]}`, borderRadius: 8, padding: '9px 11px', background: '#fff' }}>
            <div style={{ fontSize: 12, fontWeight: 800, color: TONE[s.key] }}>{s.name}</div>
            <div style={{ fontSize: 11, color: T.muted, lineHeight: 1.5, marginTop: 3 }}>{s.blurb}</div>
            <div style={{ fontSize: 10.5, color: T.faint, marginTop: 4 }}>Mix: {overrideMix ? (mixMode === 'avg' ? `average ${fmtMoney(avgDebt)}` : 'your allocation') : s.mixLabel}</div>
          </div>
        ))}
      </div>

      <div style={{ marginTop: 18, fontSize: 12.5, fontWeight: 700, color: T.ink }}>What more reps does: profit a month</div>
      <div style={{ fontSize: 11, color: T.muted, marginBottom: 6 }}>Each rep keeps the output shown above. Change “Output of added reps” to see what happens if reps beyond the first four produce less.</div>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              <th style={th}>Reps</th>
              {SCENARIOS.map((s) => <th key={s.key} style={{ ...th, textAlign: 'right', color: TONE[s.key] }}>{s.name}</th>)}
            </tr>
          </thead>
          <tbody>
            {REP_COUNTS.map((n) => (
              <tr key={n}>
                <td style={{ ...td, fontWeight: 700 }}>{n} reps{n > 4 ? ` (+${n - 4})` : ''}</td>
                {SCENARIOS.map((s) => {
                  const r = scenarioResult(withClear(s), n, prod, cutPct / 100, cutAmt);
                  return <td key={s.key} style={{ ...tdNum, color: r.profit >= 0 ? T.good : T.bad, fontWeight: n === reps ? 800 : 400 }}>{signed(r.profit)}</td>;
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Callout tone="warn">
        More reps multiply the result in both directions. A losing month loses more with 12 reps, a month at break-even stays near zero, and a profitable month earns more only if each added rep produces what the first four do. Whether that holds depends on how many calls Shield can put in front of the reps. Ask Shield before adding any.
      </Callout>
      <Callout>
        Profit is before the Manager draw, taxes and any growth spend. Revenue arrives 30 to 45 days after signup, so month one is the full cost with no revenue. The Shield fee and credit-report and document costs are assumed to scale per rep ($1,000 a week and $375 a month each). The other fixed lines do not. Estimates, not Shield&rsquo;s written schedule.
      </Callout>
    </Panel>
  );
}
