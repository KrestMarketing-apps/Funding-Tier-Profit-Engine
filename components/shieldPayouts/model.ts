// Shield in-house reps: scenario model shared by the admin page and the PDF script.
// Every payout figure comes from the Operating Model's own Shield helpers.
import { DEFAULT_INPUTS } from '../operatingModel/config';
import { shield } from '../operatingModel/backends';

export const CS = DEFAULT_INPUTS.consumerShield;
export const PROGS = CS.programs;
export const PAYOUT = PROGS.map((pr) => shield.buyoutPayout(pr.min, CS));
/** Client payments of this much or more may be adjusted down (Nathan, Dec 17). */
export const CUT_MIN_PAYMENT = 270;
export const CUT_AMOUNT = 50;
/** Buyout for one program if its client payment is cut by `amt`. Programs under the minimum payment cannot be cut. */
export function cutPayout(i: number, amt = CUT_AMOUNT): number {
  const p = PROGS[i];
  if (p.payment < CUT_MIN_PAYMENT) return PAYOUT[i];
  const rate = p.min >= CS.buyout.highDebtMinDebt ? CS.buyout.highDebtRate : CS.buyout.standardRate;
  return Math.max(0, p.payment - amt - CS.servicingDeductionPerPayment) * CS.buyout.months * rate;
}
export const MID = PROGS.map((pr) =>
  Number.isFinite(pr.max) ? Math.round((pr.min + pr.max) / 2) : Math.round(pr.min * 1.2));
const I20 = PROGS.findIndex((pr) => pr.min === CS.buyout.highDebtMinDebt);
const I10 = PROGS.findIndex((pr) => pr.min === 10000);

/** Costs that move with the number of Shield-deployed reps, and the one that does not. */
export const COSTS = {
  feePerRepWeek: 1000,      // Shield fee per completed 40-hour week, calls and CRM included
  billedWeeksPerYear: 48,   // Shield bills 4 weeks a month ($16,000 for 4 reps); a 5th week is not billed (Adam, Dec 21, verbal)
  servicesPerRepMonth: 375, // $1,500 a month for credit reports and documents at 4 reps
  // Steady-state month, Dec 20 2026: E&O $40, the Array minimum $1,000, the Funding Tier system at direct cost $552 (usage $125 + AI plan $97 + AI review and hosting $330),
  // bookkeeping and accounting $500 (placeholder, not quoted) and the back office $2,000 (Company expense from month 7, capped in Exhibit A) = $4,092.
  // Earlier note: SMS, email and phone usage on our
  // own numbers (about $125), the AI Employee plan ($97), and AI call review, assistant and hosting on ai.fundingtier.com (about $330, a budget
  // to calibrate from actual invoices). The $497 retail sub-account price is not charged to the company. Shield absorbs the reps' phone minutes.
  otherFixedMonth: 4092,
};

/** Rep pay plan: $450 per first paid file (first payment cleared), flat in every band (Nathan, Dec 21).
 *  Bands are kept so the simulator can still test a tiered plan. */
export const PAY_BANDS = [
  { upTo: 20, rate: 450 },
  { upTo: 35, rate: 450 },
  { upTo: Infinity, rate: 450 },
];
/** Share of first-paying files of $20,000+ that also make the second payment, which Shield requires to keep that buyout (Adam, Dec 21, verbal). */
export const SECOND_PAY_20K = 0.85;

export function repPayFor(paidPerRep: number, rates?: number[]): number {
  let pay = 0, prev = 0;
  for (let i = 0; i < PAY_BANDS.length; i++) {
    const b = { upTo: PAY_BANDS[i].upTo, rate: rates?.[i] ?? PAY_BANDS[i].rate };
    const n = Math.max(0, Math.min(paidPerRep, b.upTo) - prev);
    pay += n * b.rate;
    prev = b.upTo;
  }
  return pay;
}

export const BASE_REPS = 4;

/** File mix that reproduces a chosen average enrolled debt: split between the two nearest program midpoints so the average matches. */
export function mixFromAverage(avg: number): number[] {
  const w = new Array(MID.length).fill(0);
  if (avg <= MID[0]) { w[0] = 100; return w; }
  if (avg >= MID[MID.length - 1]) { w[MID.length - 1] = 100; return w; }
  for (let i = 0; i < MID.length - 1; i++) {
    if (avg >= MID[i] && avg <= MID[i + 1]) {
      const t = (avg - MID[i]) / (MID[i + 1] - MID[i]);
      w[i] = (1 - t) * 100; w[i + 1] = t * 100; break;
    }
  }
  return w;
}

export type Mix = number[]; // percent of paid files in bands A..I

export const MIXES: Record<string, { label: string; w: Mix }> = {
  underTen: { label: 'All files under $10,000', w: [34, 33, 33, 0, 0, 0, 0, 0, 0] },
  nearSeventeen: { label: 'All files near $17,500', w: [0, 0, 0, 0, 100, 0, 0, 0, 0] },
  tightBelowCliff: { label: 'Mostly $10,000 to $29,999, some over the cliff', w: [0, 0, 10, 15, 45, 25, 5, 0, 0] },
};

export type Scenario = {
  key: string; name: string; blurb: string;
  enrollPerRepWeek: number; clearRate: number; mix: Mix; mixLabel: string;
};

/** Four reps is the base. Volume is per rep so the scenarios scale with headcount. */
export const SCENARIOS: Scenario[] = [
  {
    key: 'losing', name: 'Losing Month',
    blurb: 'Enrollments fall short of Shield\u2019s low estimate, every file is small and half the first payments clear.',
    enrollPerRepWeek: 4, clearRate: 0.5, mix: MIXES.underTen.w, mixLabel: MIXES.underTen.label,
  },
  {
    key: 'cutoff', name: 'Shield Low-Estimate Month',
    blurb: 'Shield\u2019s low estimate of volume, the smallest files and half the first payments clear. This loses money once rep commission, the back office and bookkeeping are counted.',
    enrollPerRepWeek: 5.25, clearRate: 0.5, mix: MIXES.underTen.w, mixLabel: MIXES.underTen.label,
  },
  {
    key: 'average', name: 'Average Profitable Month',
    blurb: 'The middle of Shield\u2019s range, a clear rate a little under what we have measured, and no files over $20,000.',
    enrollPerRepWeek: 5.875, clearRate: 0.55, mix: MIXES.nearSeventeen.w, mixLabel: MIXES.nearSeventeen.label,
  },
  {
    key: 'exceptional', name: 'Exceptional Month',
    blurb: 'The top of Shield\u2019s range, a 65% clear rate and about three in ten files over the $20,000 cliff.',
    enrollPerRepWeek: 6.25, clearRate: 0.65, mix: MIXES.tightBelowCliff.w, mixLabel: MIXES.tightBelowCliff.label,
  },
];

export const REP_COUNTS = [4, 6, 8, 12];

/** cutShare = share (0 to 1) of eligible files (client payment $270 or more) whose payment is cut by cutAmt. */
export function mixStats(w: Mix, cutShare = 0, cutAmt = CUT_AMOUNT) {
  const sum = w.reduce((a, b) => a + b, 0) || 1;
  const n = w.map((x) => x / sum);
  const pay = (i: number) => (1 - cutShare) * PAYOUT[i] + cutShare * cutPayout(i, cutAmt);
  return {
    avgDebt: n.reduce((a, x, i) => a + x * MID[i], 0),
    payout: n.reduce((a, x, i) => a + x * pay(i), 0),
    // Expected buyout per first-paying file: $20,000+ files count only if the second payment also clears.
    expected: n.reduce((a, x, i) => a + x * pay(i) * (i >= I20 ? SECOND_PAY_20K : 1), 0),
    above20: n.slice(I20).reduce((a, b) => a + b, 0),
    under10: n.slice(0, I10).reduce((a, b) => a + b, 0),
  };
}

export type Result = {
  reps: number; enrollWeek: number; enrollMonth: number; paidWeek: number; paidMonth: number;
  revenue: number; repPay: number; shieldFee: number; services: number; other: number;
  fixed: number; profit: number; avgDebt: number; payoutPerFile: number; above20: number; under10: number;
  firstMonthCash: number;
};

export function compute(opts: {
  reps: number; enrollPerRepWeek: number; clearRate: number; mix: Mix; productivity?: number;
  payRates?: number[]; cutShare?: number; cutAmt?: number;
  feePerRepWeek?: number; servicesPerRepMonth?: number; otherFixedMonth?: number; billedWeeksPerYear?: number;
}): Result {
  const reps = Math.max(0, opts.reps);
  const prod = opts.productivity ?? 1;
  const fee = opts.feePerRepWeek ?? COSTS.feePerRepWeek;
  const svc = opts.servicesPerRepMonth ?? COSTS.servicesPerRepMonth;
  const other = opts.otherFixedMonth ?? COSTS.otherFixedMonth;
  // The first four reps produce the scenario's per-rep volume. Reps added beyond four produce `prod` times it.
  const effectiveReps = Math.min(reps, BASE_REPS) + Math.max(0, reps - BASE_REPS) * prod;
  const enrollWeek = effectiveReps * opts.enrollPerRepWeek;
  const enrollMonth = enrollWeek * 52 / 12;
  const paidWeek = enrollWeek * opts.clearRate; // net of first-payment failures
  const paidMonth = enrollMonth * opts.clearRate;
  const ms = mixStats(opts.mix, opts.cutShare ?? 0, opts.cutAmt ?? CUT_AMOUNT);
  const revenue = paidMonth * ms.expected;
  const repPay = reps > 0 ? reps * repPayFor(paidMonth / reps, opts.payRates) : 0;
  const shieldFee = reps * fee * (opts.billedWeeksPerYear ?? COSTS.billedWeeksPerYear) / 12;
  const services = reps * svc;
  const fixed = shieldFee + services + other;
  return {
    reps, enrollWeek, enrollMonth, paidWeek, paidMonth, revenue, repPay, shieldFee, services, other, fixed,
    profit: revenue - repPay - fixed,
    avgDebt: ms.avgDebt, payoutPerFile: ms.expected, above20: ms.above20, under10: ms.under10,
    // Revenue lags signup by 30 to 45 days, so the first month is the fixed cost and the rep pay is not yet owed.
    firstMonthCash: -fixed,
  };
}

export const scenarioResult = (s: Scenario, reps = 4, productivity = 1, cutShare = 0, cutAmt = CUT_AMOUNT) =>
  compute({ reps, enrollPerRepWeek: s.enrollPerRepWeek, clearRate: s.clearRate, mix: s.mix, productivity, cutShare, cutAmt });

/** Lowest share of first payments that must clear for the month to break even. null = not reachable even at 100%. */
export function breakEvenClearRate(opts: Omit<Parameters<typeof compute>[0], 'clearRate'>): number | null {
  if (compute({ ...opts, clearRate: 1 }).profit < 0) return null;
  let lo = 0, hi = 1;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (compute({ ...opts, clearRate: mid }).profit >= 0) hi = mid; else lo = mid;
  }
  return hi;
}

/** Expected perpetual income per paid file if a constant share of clients cancels each month after the first payment. */
export function expectedPerpetual(debt: number, monthlyCancel: number): number {
  const p = shield.getProgram(debt, CS);
  if (!p) return 0;
  let t = 0;
  for (let m = 1; m <= p.term; m++) t += Math.pow(1 - monthlyCancel, m - 1) * shield.perpetualRevenueForDealMonth(debt, m, CS);
  return t;
}

/** Expected buyout per first-paying file at a monthly cancellation rate. */
export function expectedBuyout(debt: number, monthlyCancel: number): number {
  return shield.buyoutPayout(debt, CS) * Math.pow(1 - monthlyCancel, shield.buyoutTriggerMonth(debt, CS) - 1);
}

/** Monthly cancellation rate at which the perpetual and the one-time buyout are worth the same. */
export function breakEvenCancel(debt: number): number {
  let lo = 0, hi = 0.6;
  for (let i = 0; i < 50; i++) {
    const mid = (lo + hi) / 2;
    // A $20,000+ buyout also needs the second payment, lost if the client cancels after the first.
    if (expectedPerpetual(debt, mid) > expectedBuyout(debt, mid)) lo = mid; else hi = mid;
  }
  return lo;
}

/** Buyout against the same file on the perpetual, per program (admin and PDF). Day counts use 30.4 days a month. */
export function advanceRow(i: number) {
  const p = PROGS[i];
  const total = p.payment * p.term;
  const buy = PAYOUT[i];
  const perp = shield.perpetualFullTerm(p.min, CS);
  const n = shield.breakEvenPayments(p.min, CS); // payment number at which the perpetual has paid the buyout amount
  const net = p.payment - CS.servicingDeductionPerPayment;
  return {
    total, buy, perp,
    buyPctTotal: buy / total, perpPctTotal: perp / total, buyPctPerp: buy / perp,
    monthsOfFullPay: net > 0 ? buy / net : 0,           // buyout expressed in months of full (payment - deduction)
    n, monthsAhead: n == null ? null : n - 1, daysAhead: n == null ? null : Math.round((n - 1) * 30.4),
    termMonths: p.term, termDays: Math.round((p.term - 1) * 30.4),
  };
}
