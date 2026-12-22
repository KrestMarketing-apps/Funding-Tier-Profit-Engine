'use client';
import React from 'react';
import { Panel, T, fmtMoney, td, tdNum, th } from '../operatingModel/ui';
import { MIXES, PAYOUT, PROGS, SCENARIOS, compute, repPayFor, SECOND_PAY_20K } from './model';

// Granular charts. Every chart says what it shows, in plain words, in a heading and
// a one-line caption, and every axis is titled. Assumptions sit under each caption.

const SCEN_COLOR: Record<string, string> = { losing: '#b91c1c', cutoff: '#b45309', average: '#0b7d6e', exceptional: '#1a6ed8' };
const SHADES = ['#94a3b8', '#d97706', '#0f9d8a', '#1a6ed8', '#7c3aed'];

type Series = { name: string; color: string; values: number[]; dash?: string };

function niceTicks(lo: number, hi: number, count = 5): number[] {
  const span = Math.max(hi - lo, 1);
  const raw = span / count;
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? raw;
  const ticks: number[] = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi + 1e-9; v += step) ticks.push(Math.round(v * 100) / 100);
  return ticks;
}

function ChartCard({ title, what, assume, children }: {
  title: string; what: string; assume: string; children: React.ReactNode;
}) {
  return (
    <div style={{ border: `1px solid ${T.line}`, borderRadius: 12, padding: '14px 16px', background: '#fff', marginBottom: 14 }}>
      <div style={{ fontSize: 14, fontWeight: 800, color: T.ink }}>{title}</div>
      <div style={{ fontSize: 12, color: T.body, marginTop: 3, lineHeight: 1.5 }}>{what}</div>
      <div style={{ fontSize: 10.5, color: T.muted, margin: '3px 0 8px' }}>{assume}</div>
      {children}
    </div>
  );
}

function Legend({ items }: { items: { name: string; color: string; dash?: string }[] }) {
  return (
    <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', margin: '2px 0 6px' }}>
      {items.map((s) => (
        <span key={s.name} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 11.5, color: T.body }}>
          <svg width="22" height="8"><line x1="0" x2="22" y1="4" y2="4" stroke={s.color} strokeWidth="2.5" strokeDasharray={s.dash} /></svg>{s.name}
        </span>
      ))}
    </div>
  );
}

function LineChart({ xs, series, xTitle, yTitle, xFmt, refs, height = 280 }: {
  xs: number[]; series: Series[]; xTitle: string; yTitle: string;
  xFmt: (n: number) => string; refs?: { x: number; label: string }[]; height?: number;
}) {
  const W = 920, H = height, L = 78, R = 26, Tp = 14, B = 52;
  const all = series.flatMap((s) => s.values);
  const lo = Math.min(0, ...all), hi = Math.max(0, ...all) * 1.06 || 1;
  const yt = niceTicks(lo, hi);
  const yMin = Math.min(lo, yt[0]), yMax = Math.max(hi, yt[yt.length - 1]);
  const iw = W - L - R, ih = H - Tp - B;
  const x = (v: number) => L + ((v - xs[0]) / (xs[xs.length - 1] - xs[0] || 1)) * iw;
  const y = (v: number) => Tp + ih - ((v - yMin) / (yMax - yMin)) * ih;
  const step = Math.max(1, Math.ceil(xs.length / 9));
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block' }} role="img" aria-label={`${yTitle} by ${xTitle}`}>
      {yt.map((t) => (
        <g key={t}>
          <line x1={L} x2={W - R} y1={y(t)} y2={y(t)} stroke={t === 0 ? '#94a3b8' : T.lineSoft} strokeWidth={t === 0 ? 1.4 : 1} />
          <text x={L - 8} y={y(t) + 3.5} textAnchor="end" fontSize="10" fill={T.muted} fontFamily={T.mono}>{fmtMoney(t)}</text>
        </g>
      ))}
      {xs.map((v, i) => (i % step === 0 || i === xs.length - 1) && (
        <text key={v} x={x(v)} y={H - 30} textAnchor="middle" fontSize="10" fill={T.muted} fontFamily={T.mono}>{xFmt(v)}</text>
      ))}
      {refs?.map((r) => (
        <g key={r.label}>
          <line x1={x(r.x)} x2={x(r.x)} y1={Tp} y2={Tp + ih} stroke="#d97706" strokeDasharray="4 3" />
          <text x={x(r.x) + 4} y={Tp + 11} fontSize="9.5" fill="#b45309">{r.label}</text>
        </g>
      ))}
      {series.map((s) => (
        <path key={s.name} fill="none" stroke={s.color} strokeWidth={2.3} strokeDasharray={s.dash}
          d={s.values.map((v, i) => `${i === 0 ? 'M' : 'L'}${x(xs[i]).toFixed(1)},${y(v).toFixed(1)}`).join(' ')} />
      ))}
      <text x={L + iw / 2} y={H - 8} textAnchor="middle" fontSize="11" fontWeight="700" fill={T.body}>{xTitle}</text>
      <text transform={`translate(14 ${Tp + ih / 2}) rotate(-90)`} textAnchor="middle" fontSize="11" fontWeight="700" fill={T.body}>{yTitle}</text>
    </svg>
  );
}

const money = (n: number) => fmtMoney(n);
const pct = (n: number) => `${Math.round(n * 100)}%`;
const PROFIT_Y = 'Profit a month, before Manager draw';
const avg = SCENARIOS[2];

export default function Charts() {
  // A. profit by first-payment rate, per scenario
  const clearXs = [0.3, 0.35, 0.4, 0.45, 0.5, 0.55, 0.6, 0.65, 0.7, 0.75, 0.8, 0.85, 0.9];
  const A: Series[] = SCENARIOS.map((s) => ({
    name: s.name, color: SCEN_COLOR[s.key],
    values: clearXs.map((c) => compute({ reps: 4, enrollPerRepWeek: s.enrollPerRepWeek, clearRate: c, mix: s.mix }).profit),
  }));

  // B. profit by enrollments a week, per first-payment rate
  const weekXs = [8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30, 32, 34, 36];
  const clears = [0.5, 0.6, 0.7, 0.8];
  const B: Series[] = clears.map((c, i) => ({
    name: `${Math.round(c * 100)}% of first payments clear`, color: SHADES[i + 0],
    values: weekXs.map((wk) => compute({ reps: 4, enrollPerRepWeek: wk / 4, clearRate: c, mix: avg.mix }).profit),
  }));

  // C. profit by number of reps, per scenario
  const repXs = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
  const C: Series[] = SCENARIOS.map((s) => ({
    name: s.name, color: SCEN_COLOR[s.key],
    values: repXs.map((n) => compute({ reps: n, enrollPerRepWeek: s.enrollPerRepWeek, clearRate: s.clearRate, mix: s.mix }).profit),
  }));
  const C75: Series[] = SCENARIOS.map((s) => ({
    name: `${s.name}, added reps produce 75%`, color: SCEN_COLOR[s.key], dash: '5 4',
    values: repXs.map((n) => compute({ reps: n, enrollPerRepWeek: s.enrollPerRepWeek, clearRate: s.clearRate, mix: s.mix, productivity: 0.75 }).profit),
  }));

  // D. per paid file, split between rep pay and what we keep, by program
  const repPerFile = repPayFor(1);
  const bars = PROGS.map((p, i) => ({ code: p.code, rep: repPerFile, keep: PAYOUT[i] - repPerFile, min: p.min, max: p.max }));

  // E. share of files at $20,000 or more
  const shareXs = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100];
  const E: Series[] = [0.5, 0.6, 0.7].map((c, i) => ({
    name: `${Math.round(c * 100)}% of first payments clear`, color: SHADES[i + 1],
    values: shareXs.map((sh) => {
      const w = [0, 0, 0, 0, 100 - sh, sh, 0, 0, 0]; // rest in program E ($15K-$19,999), share in program F ($20K-$24,999)
      return compute({ reps: 4, enrollPerRepWeek: avg.enrollPerRepWeek, clearRate: c, mix: w }).profit;
    }),
  }));

  // F. cumulative cash, first six months. Revenue lands 30 to 45 days after signup: half the month after, half the month after that.
  const months = [1, 2, 3, 4, 5, 6];
  const lag = [0, 0.5, 1, 1, 1, 1];
  const F: Series[] = SCENARIOS.map((s) => {
    const r = compute({ reps: 4, enrollPerRepWeek: s.enrollPerRepWeek, clearRate: s.clearRate, mix: s.mix });
    let cum = 0;
    return { name: s.name, color: SCEN_COLOR[s.key], values: months.map((_, i) => (cum += lag[i] * (r.revenue - r.repPay) - r.fixed)) };
  });

  const barW = 920, barH = 300, bL = 78, bR = 20, bT = 14, bB = 68;
  const bMax = Math.max(...bars.map((b) => b.rep + b.keep)) * 1.06;
  const bIw = barW - bL - bR, bIh = barH - bT - bB, bGw = bIw / bars.length, bBw = bGw * 0.56;
  const by = (v: number) => bT + bIh - (v / bMax) * bIh;
  const bTicks = niceTicks(0, bMax);

  return (
    <Panel
      title="8 · Charts"
      subtitle="Each chart says in words what it shows. Four reps unless the chart says otherwise."
      accent="#7c3aed"
    >
      <ChartCard
        title="How much a month earns, by how many first payments clear"
        what="Each line is one of the four default months. Moving right means a larger share of enrollments make a first payment, and every one of those pays Funding Tier the buyout."
        assume="4 reps. Each scenario keeps its own volume and file sizes. Only the first-payment rate changes."
      >
        <Legend items={A} />
        <LineChart xs={clearXs} series={A} xTitle="Share of first payments that clear" yTitle={PROFIT_Y} xFmt={pct}
          refs={[{ x: 0.6, label: 'Measured: 60%' }, { x: 0.8, label: 'Shield’s claim: 80%' }]} />
      </ChartCard>

      <ChartCard
        title="How much a month earns, by gross enrollments a week"
        what="Each line is a different first-payment rate. Moving right means more files signed a week across the whole team, counted before first-payment failures. Net paid files a week is that number times the line’s success rate. The point where a line crosses the zero line is the break-even volume."
        assume={`4 reps. File sizes: ${avg.mixLabel.toLowerCase()}. Shield's estimate of 22 to 25 is read here as gross enrollments, which has not been confirmed.`}
      >
        <Legend items={B} />
        <div style={{ overflowX: 'auto', margin: '4px 0 8px' }}>
          <table style={{ borderCollapse: 'collapse', fontSize: 11 }}>
            <thead><tr><th style={th}>Net paid files a week</th>{[16, 22, 25, 30].map((g) => <th key={g} style={{ ...th, textAlign: 'right' }}>{g} gross</th>)}</tr></thead>
            <tbody>
              {clears.map((cr) => (
                <tr key={cr}><td style={td}>At {Math.round(cr * 100)}% success</td>{[16, 22, 25, 30].map((g) => <td key={g} style={tdNum}>{(g * cr).toFixed(1)}</td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
        <LineChart xs={weekXs} series={B} xTitle="Gross enrollments a week, all four reps (before first-payment failures)" yTitle={PROFIT_Y} xFmt={(n) => `${n}`}
          refs={[{ x: 22, label: 'Shield’s low estimate: 22' }]} />
      </ChartCard>

      <ChartCard
        title="How much a month earns, by number of reps"
        what="Solid lines assume each rep added beyond the first four produces what the first four do. Dashed lines assume each added rep produces 75% as much. A losing month loses more as reps are added."
        assume="Volume per rep and file sizes follow each scenario. Shield fee and credit-report costs scale with reps."
      >
        <Legend items={[...C, { name: 'Dashed: added reps produce 75%', color: '#64748b', dash: '5 4' }]} />
        <LineChart xs={repXs} series={[...C, ...C75]} xTitle="Number of reps inside Shield" yTitle={PROFIT_Y} xFmt={(n) => `${n}`} height={320} />
      </ChartCard>

      <ChartCard
        title="Where the money goes on one paid file, by program"
        what="Each bar is what Shield pays Funding Tier on one paid file. The grey part is the rep’s pay. The green part is what we keep. The bar gets taller at $10,000 and jumps at $20,000, where the client must make two payments."
        assume={`Rep pay is the first-band rate of ${money(repPerFile)} a file. Before the Shield fee and fixed costs. Bars are the full buyout; monthly figures count $20,000+ files at ${Math.round(SECOND_PAY_20K * 100)}% for the second payment.`}
      >
        <Legend items={[{ name: 'Rep pay', color: '#94a3b8' }, { name: 'What we keep', color: '#0f9d8a' }]} />
        <svg viewBox={`0 0 ${barW} ${barH}`} style={{ width: '100%', height: 'auto', display: 'block' }} role="img" aria-label="Shield payout split between rep pay and what we keep, by program">
          {bTicks.map((t) => (
            <g key={t}>
              <line x1={bL} x2={barW - bR} y1={by(t)} y2={by(t)} stroke={T.lineSoft} />
              <text x={bL - 8} y={by(t) + 3.5} textAnchor="end" fontSize="10" fill={T.muted} fontFamily={T.mono}>{money(t)}</text>
            </g>
          ))}
          {bars.map((b, i) => {
            const cx = bL + bGw * i + bGw / 2;
            return (
              <g key={b.code}>
                <rect x={cx - bBw / 2} y={by(b.keep)} width={bBw} height={by(0) - by(b.keep)} fill="#0f9d8a" />
                <rect x={cx - bBw / 2} y={by(b.keep + b.rep)} width={bBw} height={by(b.keep) - by(b.keep + b.rep)} fill="#94a3b8" />
                <text x={cx} y={by(b.keep + b.rep) - 5} textAnchor="middle" fontSize="10" fill={T.body} fontFamily={T.mono}>{money(b.keep + b.rep)}</text>
                <text x={cx} y={barH - 44} textAnchor="middle" fontSize="11" fontWeight="700" fill={T.ink}>Program {b.code}</text>
                <text x={cx} y={barH - 30} textAnchor="middle" fontSize="9" fill={T.muted}>
                  {b.min >= 1000 ? `$${b.min / 1000}K` : money(b.min)}{Number.isFinite(b.max) ? ` to $${Math.floor(b.max / 1000)}K` : '+'}
                </text>
              </g>
            );
          })}
          <text x={bL + bIw / 2} y={barH - 8} textAnchor="middle" fontSize="11" fontWeight="700" fill={T.body}>Program, by enrolled debt</text>
          <text transform={`translate(14 ${bT + bIh / 2}) rotate(-90)`} textAnchor="middle" fontSize="11" fontWeight="700" fill={T.body}>Dollars on one paid file</text>
        </svg>
      </ChartCard>

      <ChartCard
        title="How much a month earns, by share of files at $20,000 or more"
        what="Moving right means more of our paid files are at $20,000 or more, where the buyout jumps from $1,092 to $1,980 on a file of the same kind. The rest of the files are $15,000 to $19,999."
        assume={`4 reps at ${avg.enrollPerRepWeek * 4} gross enrollments a week. Files over the line are $20,000 to $24,999 (program F).`}
      >
        <Legend items={E} />
        <LineChart xs={shareXs} series={E} xTitle="Share of paid files at $20,000 or more" yTitle={PROFIT_Y} xFmt={(n) => `${n}%`} />
      </ChartCard>

      <ChartCard
        title="Cash on hand after each of the first six months"
        what="Month one is all cost, because Shield pays 30 to 45 days after signup. Each line shows the running total of cash in and out. Where it crosses zero, the cash laid out has been earned back."
        assume="4 reps. Half of each month’s revenue and rep pay lands the month after signup, half the month after that. Before the Manager draw."
      >
        <Legend items={F} />
        <LineChart xs={months} series={F} xTitle="Month after launch" yTitle="Running cash, before Manager draw" xFmt={(n) => `Month ${n}`} />
      </ChartCard>

      <div style={{ fontSize: 11, color: T.muted, lineHeight: 1.6 }}>
        All charts come from the same model as the tables above. Estimates, not Shield&rsquo;s written schedule. The file-mix preset used for the volume chart is {MIXES.nearSeventeen.label.toLowerCase()}.
      </div>
    </Panel>
  );
}
