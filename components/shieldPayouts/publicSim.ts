// Shield-facing simulator math. Takes every Shield term as an input so Shield can
// test it. It deliberately has NO Funding Tier rep pay, Manager draw or other
// internal cost: the public page shows only what Shield pays us and what we pay Shield.
import { PROGS, MID, CS } from './model';

export type PubInputs = {
  reps: number; perRepWeek: number; clearPct: number;
  feePerRepWeek: number; weeksBilled: number; servicesPerRepMonth: number;
  deduction: number; monthsMultiple: number; stdRatePct: number; highRatePct: number; cliff: number;
  secondPayPct: number;  // share of cliff-and-up files that make the second payment required to keep the buyout
  settlementPct: number; settleMin: number; perpN: number; perpPct: number;
  cutPct: number; cutAmt: number;  // share of $270+ files whose payment is cut, and by how much
  payments: number[];   // client monthly payment per program
  mix: number[];        // percent of net paid files per program
};

export const PUB_DEFAULTS: PubInputs = {
  reps: 4, perRepWeek: 5.875, clearPct: 55,
  feePerRepWeek: 1000, weeksBilled: 52, servicesPerRepMonth: 375,
  deduction: CS.servicingDeductionPerPayment, monthsMultiple: 6,
  stdRatePct: 65, highRatePct: 100, cliff: CS.buyout.highDebtMinDebt, secondPayPct: 85,
  settlementPct: 8, settleMin: 7000, perpN: 4, perpPct: 35,
  cutPct: 0, cutAmt: 50,
  payments: PROGS.map((p) => p.payment),
  mix: [0, 0, 0, 0, 100, 0, 0, 0, 0],
};

export const PRESETS: { key: string; name: string; blurb: string; v: Partial<PubInputs> }[] = [
  { key: 'low', name: 'Scenario 1: Low', blurb: '16 gross a week, 50% first payments clear, files under $10,000', v: { perRepWeek: 4, clearPct: 50, mix: [34, 33, 33, 0, 0, 0, 0, 0, 0] } },
  { key: 'moderate', name: 'Scenario 2: Moderate', blurb: '21 gross a week, 50% clear, files under $10,000', v: { perRepWeek: 5.25, clearPct: 50, mix: [34, 33, 33, 0, 0, 0, 0, 0, 0] } },
  { key: 'average', name: 'Scenario 3: Average', blurb: '23.5 gross a week, 55% clear, files near $17,500', v: { perRepWeek: 5.875, clearPct: 55, mix: [0, 0, 0, 0, 100, 0, 0, 0, 0] } },
  { key: 'strong', name: 'Scenario 4: Strong', blurb: '25 gross a week, 65% clear, mostly $10,000 to $29,999', v: { perRepWeek: 6.25, clearPct: 65, mix: [0, 0, 10, 15, 45, 25, 5, 0, 0] } },
];

export function payoutFor(i: number, x: PubInputs): number {
  const rate = (PROGS[i].min >= x.cliff ? x.highRatePct : x.stdRatePct) / 100;
  return Math.max(0, x.payments[i] - x.deduction) * x.monthsMultiple * rate;
}

/** Programs with a client payment of $270 or more can have it adjusted down. */
export const CUT_MIN = 270;
export function cutPayoutFor(i: number, x: PubInputs): number {
  if (x.payments[i] < CUT_MIN) return payoutFor(i, x);
  const rate = (PROGS[i].min >= x.cliff ? x.highRatePct : x.stdRatePct) / 100;
  return Math.max(0, x.payments[i] - x.cutAmt - x.deduction) * x.monthsMultiple * rate;
}
/** Buyout per file after blending in the share of eligible files that are cut. */
export const blendedPayoutFor = (i: number, x: PubInputs) =>
  (1 - x.cutPct / 100) * payoutFor(i, x) + (x.cutPct / 100) * cutPayoutFor(i, x);

export function payoutAtDebt(debt: number, x: PubInputs): { i: number; payout: number } {
  let i = 0;
  PROGS.forEach((p, k) => { if (debt >= p.min) i = k; });
  return { i, payout: payoutFor(i, x) };
}

/** Range of one program's figure as a share of the enrolled debt it covers (low end of debt = highest share). */
export function pctRange(i: number, x: PubInputs) {
  const p = PROGS[i];
  const lo = p.min, hi = Number.isFinite(p.max) ? Math.floor(p.max) : 100000;
  const pay = x.payments[i], buy = payoutFor(i, x), total = pay * p.term;
  return {
    lo, hi,
    payPctHigh: pay / lo, payPctLow: pay / hi,
    buyPctHigh: buy / lo, buyPctLow: buy / hi,
    totalPctHigh: total / lo, totalPctLow: total / hi,
    // Debt settlement needs a minimum enrolled debt. Below it the file is not eligible, so only Shield fits.
    settleEligible: hi >= x.settleMin,
    settleHigh: (x.settlementPct / 100) * Math.max(lo, x.settleMin), settleLow: (x.settlementPct / 100) * hi,
    settlePartial: lo < x.settleMin && hi >= x.settleMin,
  };
}

export function simulate(x: PubInputs) {
  const sum = x.mix.reduce((a, b) => a + b, 0) || 1;
  const w = x.mix.map((m) => m / sum);
  const enrollWeek = x.reps * x.perRepWeek;
  const enrollMonth = enrollWeek * 52 / 12;
  const paidWeek = enrollWeek * x.clearPct / 100;
  const paidMonth = enrollMonth * x.clearPct / 100;
  const avgDebt = w.reduce((a, s, i) => a + s * MID[i], 0);
  const payPerFile = w.reduce((a, s, i) => a + s * blendedPayoutFor(i, x) * (PROGS[i].min >= x.cliff ? x.secondPayPct / 100 : 1), 0);
  const revenue = paidMonth * payPerFile;
  const shieldFee = x.reps * x.feePerRepWeek * x.weeksBilled / 12;
  const services = x.reps * x.servicesPerRepMonth;
  const settlementPerFile = avgDebt >= x.settleMin ? (x.settlementPct / 100) * avgDebt : 0;
  const settleEligible = avgDebt >= x.settleMin;
  return {
    enrollWeek, enrollMonth, paidWeek, paidMonth, avgDebt, payPerFile, revenue, shieldFee, services,
    leftForOurCosts: revenue - shieldFee - services,
    payPctOfDebt: avgDebt > 0 ? payPerFile / avgDebt : 0,
    settlementPerFile, settleEligible,
    above20: w.reduce((a, s, i) => a + (PROGS[i].min >= x.cliff ? s : 0), 0),
  };
}

const num = (v: string | undefined, d: number, lo = 0, hi = 1e7) => {
  const n = v === undefined || v === '' ? NaN : Number(v);
  return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d;
};

/** The mix can total at most 100%. Later programs are trimmed if a link adds to more. */
function capTo100(m: number[]): number[] {
  let left = 100;
  return m.map((v) => { const k = Math.max(0, Math.min(v, left)); left -= k; return k; });
}

/** Reads the URL query. Anything missing or out of range falls back to the default. */
export function parseInputs(q: Record<string, string | string[] | undefined>): PubInputs {
  const g = (k: string) => { const v = q[k]; return Array.isArray(v) ? v[0] : v; };
  const preset = PRESETS.find((p) => p.key === g('s'));
  const base: PubInputs = { ...PUB_DEFAULTS, ...(preset?.v ?? {}) };
  return {
    reps: num(g('reps'), base.reps, 0, 200),
    perRepWeek: num(g('wk'), base.perRepWeek, 0, 100),
    clearPct: num(g('clear'), base.clearPct, 0, 100),
    feePerRepWeek: num(g('fee'), base.feePerRepWeek, 0, 100000),
    weeksBilled: num(g('wkb'), base.weeksBilled, 0, 52),
    servicesPerRepMonth: num(g('svc'), base.servicesPerRepMonth, 0, 100000),
    deduction: PUB_DEFAULTS.deduction,
    monthsMultiple: PUB_DEFAULTS.monthsMultiple,
    stdRatePct: PUB_DEFAULTS.stdRatePct,
    highRatePct: PUB_DEFAULTS.highRatePct,
    cliff: PUB_DEFAULTS.cliff,
    secondPayPct: num(g('p2'), base.secondPayPct, 0, 100),
    settlementPct: PUB_DEFAULTS.settlementPct,
    settleMin: PUB_DEFAULTS.settleMin,
    perpN: num(g('pn'), base.perpN, 0, 60),
    perpPct: num(g('pp'), base.perpPct, 0, 100),
    cutPct: num(g('cut'), base.cutPct, 0, 100),
    cutAmt: num(g('cuta'), base.cutAmt, 0, 270),
    payments: PUB_DEFAULTS.payments,
    mix: capTo100(PROGS.map((_, i) => num(g('m' + i), base.mix[i], 0, 100))),
  };
}

/** Buyout against a perpetual on the same file, from the live inputs. 30.4 days a month. */
export function advanceFor(i: number, x: PubInputs) {
  const p = PROGS[i];
  const net = Math.max(0, x.payments[i] - x.deduction);
  const buy = payoutFor(i, x);
  const total = x.payments[i] * p.term;
  let cum = 0, n: number | null = null;
  for (let k = 1; k <= p.term; k++) {
    cum += net * (k <= x.perpN ? 1 : x.perpPct / 100);
    if (n === null && buy > 0 && cum >= buy) n = k;
  }
  return {
    total, buy, perp: cum,
    buyPctTotal: total > 0 ? buy / total : 0, perpPctTotal: total > 0 ? cum / total : 0, buyPctPerp: cum > 0 ? buy / cum : 0,
    monthsOfFullPay: net > 0 ? buy / net : 0,
    n, monthsAhead: n === null ? null : n - 1, daysAhead: n === null ? null : Math.round((n - 1) * 30.4),
    termDays: Math.round((p.term - 1) * 30.4),
  };
}
