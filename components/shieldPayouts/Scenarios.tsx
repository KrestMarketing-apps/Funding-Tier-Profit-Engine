'use client';
import React, { useState } from 'react';
import { Callout, Panel, T, fmtMoney, fmtNum, td, tdNum, th } from '../operatingModel/ui';
import { REP_COUNTS, SCENARIOS, scenarioResult } from './model';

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
  const [clearOverride, setClearOverride] = useState<number | null>(null);

  const btn = (active: boolean): React.CSSProperties => ({
    border: `1px solid ${active ? T.brand : T.line}`, background: active ? T.brandSoft : '#fff',
    color: active ? T.brandDark : T.body, borderRadius: 8, padding: '5px 11px',
    fontSize: 12, fontWeight: 700, cursor: 'pointer', fontFamily: T.sans,
  });

  const withClear = (s: typeof SCENARIOS[number]) => (clearOverride == null ? s : { ...s, clearRate: clearOverride });
  const res = SCENARIOS.map((s0) => { const s = withClear(s0); return { s, r: scenarioResult(s, reps, prod) }; });

  return (
    <Panel
      title="5 · Default scenarios: losing, break-even, average, exceptional"
      subtitle="Same four scenarios as the PDF for Shield Services. Volume is per rep, so they scale with headcount."
      accent="#d97706"
    >
      <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap', alignItems: 'center', marginBottom: 12 }}>
        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
          <span style={{ fontSize: 11, fontWeight: 700, color: T.muted, textTransform: 'uppercase', letterSpacing: 0.5 }}>Reps</span>
          {REP_COUNTS.map((n) => <button key={n} onClick={() => setReps(n)} style={btn(reps === n)}>{n}</button>)}
        </div>
        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
          <span style={{ fontSize: 11, fontWeight: 700, color: T.muted, textTransform: 'uppercase', letterSpacing: 0.5 }}>First payments clearing</span>
          <button onClick={() => setClearOverride(null)} style={btn(clearOverride == null)}>As defined</button>
          {[0.4, 0.5, 0.6, 0.7, 0.8].map((v) => <button key={v} onClick={() => setClearOverride(v)} style={btn(clearOverride === v)}>{Math.round(v * 100)}%</button>)}
        </div>
        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
          <span style={{ fontSize: 11, fontWeight: 700, color: T.muted, textTransform: 'uppercase', letterSpacing: 0.5 }}>Output per rep</span>
          {[1, 0.75, 0.5].map((v) => <button key={v} onClick={() => setProd(v)} style={btn(prod === v)}>{Math.round(v * 100)}%</button>)}
        </div>
      </div>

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
            <div style={{ fontSize: 10.5, color: T.faint, marginTop: 4 }}>Mix: {s.mixLabel}</div>
          </div>
        ))}
      </div>

      <div style={{ marginTop: 18, fontSize: 12.5, fontWeight: 700, color: T.ink }}>What more reps does: profit a month</div>
      <div style={{ fontSize: 11, color: T.muted, marginBottom: 6 }}>Each rep keeps the output shown above. Switch “Output per rep” to see what happens if added reps produce less.</div>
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
                  const r = scenarioResult(withClear(s), n, prod);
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
