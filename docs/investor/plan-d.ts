/**
 * Plan D base case (Dec 20, 2026): four Shield-supplied representatives at $1,000 per rep per week.
 * Month-by-month cash model with revenue lag, ramp and downside cases. Every figure is an ESTIMATE:
 * Shield's volume range is Shield's own estimate and no priced agreement has been signed.
 * Each scenario uses ITS OWN first-payment clear rate (the earlier shield-option.json forced 60% on all of them).
 */
import { SCENARIOS, COSTS, mixStats, repPayFor, SECOND_PAY_20K } from '../../components/shieldPayouts/model';

const REPS = 4, CAPITAL = 100000, WEEKS = 52 / 12;
const RAMP = [0.6, 0.85, 1];                       // months 1, 2, 3+ (volume as a share of the scenario rate)
const ARRAY = (m: number) => (m < 4 ? 0 : m < 6 ? 500 : m < 9 ? 750 : 1000);
const FEE = REPS * COSTS.feePerRepWeek * COSTS.billedWeeksPerYear / 12;
const SERVICES = REPS * COSTS.servicesPerRepMonth;           // credit pulls and documents, held fixed (conservative)
const SYSTEM = 125 + 97 + 330;                               // usage + AI plan + AI review/hosting at direct cost = 552
const EO = 40;
const BOOKKEEPING = 500;                                     // PLACEHOLDER, not quoted
const SETUP_ONCE = 5000;                                     // PLACEHOLDER legal / formation / definitive documents, not quoted
const BACKOFFICE = 2000;                                     // Company expense capped at $2,000 from month 7 (Exhibit A)
const sc = (k: string) => SCENARIOS.find((s) => s.key === k)!;

type Plan = { key: string; name: string; blurb: string; per: number; clear: number; mix: number[]; vol: (m: number) => number };
const base = (k: string) => { const s = sc(k); return { per: s.enrollPerRepWeek, clear: s.clearRate, mix: s.mix }; };
const ramp = (m: number) => RAMP[Math.min(m, 3) - 1];
const plans: Plan[] = [
  { key: 'none', name: 'No Enrollments At All', blurb: 'Nothing is ever enrolled. Shows how long the capital lasts.', ...base('average'), vol: () => 0 },
  { key: 'zero2', name: 'Two Months Of Zero Enrollments, Then Average', blurb: 'No enrollments in months 1 and 2; the reps then ramp to the Average Profitable Month profile.', ...base('average'), vol: (m) => (m <= 2 ? 0 : ramp(m - 2)) },
  { key: 'zero1', name: 'One Month Of Zero Enrollments, Then Average', blurb: 'No enrollments in month 1; the reps then ramp to the Average Profitable Month profile.', ...base('average'), vol: (m) => (m <= 1 ? 0 : ramp(m - 1)) },
  { key: 'losing', name: 'Losing Month', blurb: sc('losing').blurb, ...base('losing'), vol: ramp },
  { key: 'cutoff', name: 'Shield Low-Estimate Month', blurb: sc('cutoff').blurb, ...base('cutoff'), vol: ramp },
  { key: 'average', name: 'Average Profitable Month', blurb: sc('average').blurb, ...base('average'), vol: ramp },
  { key: 'exceptional', name: 'Exceptional Month', blurb: sc('exceptional').blurb, ...base('exceptional'), vol: ramp },
];

function run(p: Plan, horizon = 24, rates?: number[]) {
  const ms = mixStats(p.mix);
  const payout = ms.payout;
  // Files of $20,000+ earn the buyout only after the SECOND payment: one month later, and about 85% make it.
  const over = (w: number[]) => w.map((x, i) => (i >= 5 ? x : 0)), under = (w: number[]) => w.map((x, i) => (i < 5 ? x : 0));
  const payHi = ms.above20 > 0 ? mixStats(over(p.mix)).payout : 0, payLo = ms.above20 < 1 ? mixStats(under(p.mix)).payout : 0;
  const paid: number[] = [], enr: number[] = [];
  for (let m = 1; m <= horizon; m++) { const e = REPS * p.per * WEEKS * p.vol(m); enr.push(e); paid.push(e * p.clear); }
  let bank = CAPITAL, low = CAPITAL, lowMo = 0, reserveMet: number | null = null, bo = 7;
  const months: any[] = [];
  for (let m = 1; m <= horizon; m++) {
    const lagPaid = m > 1 ? paid[m - 2] : 0;                  // files whose first payment cleared last month: buyout arrives now
    const rev = lagPaid * (1 - ms.above20) * payLo + (m > 2 ? paid[m - 3] : 0) * ms.above20 * SECOND_PAY_20K * payHi;
    const rep = REPS * repPayFor(lagPaid / REPS, rates);
    const back = m >= bo ? BACKOFFICE : 0;
    const fixed = FEE + SERVICES + SYSTEM + EO + ARRAY(m) + BOOKKEEPING + back + (m === 1 ? SETUP_ONCE : 0);
    const net = rev - rep - fixed;
    bank += net;
    const overhead = FEE + SERVICES + SYSTEM + EO + ARRAY(m) + BOOKKEEPING + BACKOFFICE;
    const reserve = 6 * overhead;
    if (bank < low) { low = bank; lowMo = m; }
    if (reserveMet == null && bank >= reserve) { reserveMet = m; if (m + 1 < bo) bo = m + 1; }
    months.push({ mo: m, enrolled: enr[m - 1], paid: paid[m - 1], rev, rep, fixed, net, bank, reserve });
  }
  const steady = months.slice(-6);
  const avg = (k: string) => steady.reduce((a, x) => a + x[k], 0) / steady.length;
  return {
    key: p.key, name: p.name, blurb: p.blurb, perRepWeek: p.per, clear: p.clear, payout, months,
    low, lowMo, reserveMet, y1: months.slice(0, 12).reduce((a, x) => a + x.net, 0), m12bank: months[11].bank, m24bank: months[23].bank,
    steadyNet: avg('net'), steadyRev: avg('rev'), steadyRep: avg('rep'), steadyFixed: avg('fixed'), steadyPaid: avg('paid'),
    cashOutOfPocketMo1: months[0].fixed,
  };
}
const results = plans.map((p) => run(p));
// Alternative: $350 a paid file (the lower figure Shield said it has paid) instead of $450.
const at350 = plans.map((p) => run(p, 24, [350, 350, 350]));
// Sensitivity (all else equal, Average profile): first-payment clear rate 50-70%, and average debt per file at a 55% clear rate.
const avgS = sc('average');
const sens = [0.5, 0.55, 0.6, 0.65, 0.7].map((c) => run({ key: 's' + c, name: Math.round(c * 100) + '%', blurb: '', per: avgS.enrollPerRepWeek, clear: c, mix: avgS.mix, vol: ramp }));
const mixAt = (i: number) => { const w = new Array(9).fill(0); w[i] = 100; return w; };
const debtCases = [[2, '$8,800 – $9,999'], [3, '$10,000 – $14,999'], [4, '$15,000 – $19,999'], [5, '$20,000 – $24,999'], [6, '$25,000 – $29,999']].map(([i, label]) =>
  ({ label, ...run({ key: 'd' + i, name: String(label), blurb: '', per: avgS.enrollPerRepWeek, clear: 0.55, mix: mixAt(i as number), vol: ramp }) }));

const costs = { feeMonthly: FEE, services: SERVICES, system: SYSTEM, eo: EO, bookkeeping: BOOKKEEPING, setupOnce: SETUP_ONCE, backOffice: BACKOFFICE, arraySchedule: [0, 500, 750, 1000],
  steadyFixed: FEE + SERVICES + SYSTEM + EO + 1000 + BOOKKEEPING, steadyFixedWithBackOffice: FEE + SERVICES + SYSTEM + EO + 1000 + BOOKKEEPING + BACKOFFICE };
require('fs').writeFileSync(__dirname + '/plan-d.json', JSON.stringify({ reps: REPS, capital: CAPITAL, ramp: RAMP, costs, results, at350, sens, debtCases }));
for (const r of results) console.log(r.name.padEnd(48), 'low', Math.round(r.low), 'mo', r.lowMo, 'y1', Math.round(r.y1), 'm12', Math.round(r.m12bank), 'steady', Math.round(r.steadyNet), 'resMet', r.reserveMet, 'payout/file', Math.round(r.payout), 'paid/mo', r.steadyPaid.toFixed(1));
console.log(costs);
for (const r of sens) console.log('sens', r.name, Math.round(r.steadyPaid), Math.round(r.steadyRev), Math.round(r.steadyNet), Math.round(r.y1), Math.round(r.months[5].bank), Math.round(r.m12bank), r.reserveMet);
for (const r of debtCases) console.log('debt', r.label, Math.round(r.payout), Math.round(r.steadyNet), Math.round(r.y1), Math.round(r.m12bank));
for (const r of at350) console.log('at350', r.name, Math.round(r.steadyNet), Math.round(r.y1), r.reserveMet);
