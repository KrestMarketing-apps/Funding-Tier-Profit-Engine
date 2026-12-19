import type {
  BackendBrand, BackendKey, Employee, EmployeeType, ModelInputs, WeekShifts, DayKey,
} from './types';
import { TEAM_UNASSIGNED } from './types';
import { sharedCosts, sharedLegacy, sharedLevelDebt, sharedShield } from './sharedTerms';

export const WEEKS_PER_MONTH = 52 / 12; // 4.3333…

// ── Brand identity for the three servicing partners ──────────────────────────
export const BRANDS: Record<BackendKey, BackendBrand> = {
  LEVEL: {
    key: 'LEVEL', name: 'Level Debt', legalName: 'Level Debt',
    monogram: 'LD', accent: '#0f9d8a', accentSoft: '#e6f7f4',
    // "level." wordmark — transparent PNG/WebP, dark type with a green accent.
    logoUrl: 'https://assets.cdn.filesafe.space/S4ztIlDxBovAboldwbOR/media/69c35b2cab2203b0fc83186d.webp',
    logoAspect: 224 / 84,
  },
  CS: {
    key: 'CS', name: 'Shield Services', legalName: 'Consumer Shield',
    monogram: 'SS', accent: '#1a6ed8', accentSoft: '#dbeafe',
    // Stacked CONSUMER / SHIELD lockup — square, ships on a white plate.
    logoUrl: 'https://assets.cdn.filesafe.space/S4ztIlDxBovAboldwbOR/media/69c35b2c25c6995d2d2d21fa.png',
    logoAspect: 1,
    logoHasWhitePlate: true,
  },
  LEGACY: {
    key: 'LEGACY', name: 'Elite Legal Practice', legalName: 'Legacy Capital Services',
    monogram: 'ELP', accent: '#d97706', accentSoft: '#fef3c7',
    // LEGACY CAPITAL SERVICES wordmark with the pillar mark — ships on a white plate.
    logoUrl: 'https://assets.cdn.filesafe.space/S4ztIlDxBovAboldwbOR/media/69e1c95dc56ad279084b3141.png',
    logoAspect: 400 / 150,
    logoHasWhitePlate: true,
  },
};

// ── Schedule helpers ─────────────────────────────────────────────────────────

/** Allowed clock window at launch: Mon-Fri 9:00-18:00 PST, Sat 10:00-15:00 PST (weekdays widen to 6:00-18:00 once coverage allows). */
export const WINDOW_WEEKDAY = { start: 9, end: 18 };
export const WINDOW_SATURDAY = { start: 10, end: 15 };

/** Default shift: 9:00am-6:00pm PST, Mon-Fri. Saturday off. */
export function defaultShifts(opts?: { saturday?: boolean }): WeekShifts {
  const weekday = { enabled: true, start: 9, end: 18 };
  const off = { enabled: false, start: 9, end: 18 };
  return {
    mon: { ...weekday }, tue: { ...weekday }, wed: { ...weekday },
    thu: { ...weekday }, fri: { ...weekday },
    sat: opts?.saturday ? { enabled: true, start: 6, end: 15 } : { ...off, start: 6, end: 15 },
    sun: { ...off },
  };
}

export const DAY_LABELS: Record<DayKey, string> = {
  mon: 'Mon', tue: 'Tue', wed: 'Wed', thu: 'Thu', fri: 'Fri', sat: 'Sat', sun: 'Sun',
};

// ── Employee factory ─────────────────────────────────────────────────────────

export const IN_HOUSE_MIN_WAGE = 16.9;
export const BPO_RATE_MIN = 3;
export const BPO_RATE_MAX = 15;

export const EMPLOYEE_TYPE_LABEL: Record<EmployeeType, string> = {
  inhouse: 'In-House / CA',
  bpo: 'BPO / Overseas',
  owner: 'Owner Operator',
  manager: 'Manager / Team Lead',
};

/** Types that earn an override on their team's closed deals. */
export const OVERRIDE_TYPES: EmployeeType[] = ['manager', 'owner'];

let seq = 0;
export function newEmployeeId(): string {
  seq += 1;
  return `emp_${seq}_${Math.round(seq * 7919) % 99991}`;
}

const DEFAULT_NAME: Record<EmployeeType, string> = {
  inhouse: 'In-House Closer',
  bpo: 'BPO Agent',
  owner: 'Owner Operator',
  manager: 'Team Lead',
};

/** Per-type defaults, so switching type in the roster does the sensible thing. */
export function typeDefaults(type: EmployeeType) {
  switch (type) {
    case 'owner':
      // Owner-operators take no hourly wage — they are paid by the business.
      // Owner-operator: no wage, no commission, no bonus, no override — paid
      // through the members' distribution agreement.
      return { hourlyRate: 0, unpaidBreakMinutes: 0, otEligible: false, commissionOnly: true, overridePct: 0, role: 'closer' as const };
    case 'manager':
      return { hourlyRate: IN_HOUSE_MIN_WAGE, unpaidBreakMinutes: 60, otEligible: true, commissionOnly: false, overridePct: 0.15, role: 'closer' as const };
    case 'bpo':
      return { hourlyRate: 5, unpaidBreakMinutes: 0, otEligible: false, commissionOnly: false, overridePct: 0, role: 'opener' as const };
    default:
      return { hourlyRate: IN_HOUSE_MIN_WAGE, unpaidBreakMinutes: 60, otEligible: true, commissionOnly: false, overridePct: 0, role: 'closer' as const };
  }
}

export function makeEmployee(partial: Partial<Employee> = {}): Employee {
  const type = partial.type ?? 'inhouse';
  const d = typeDefaults(type);
  return {
    id: partial.id ?? newEmployeeId(),
    name: partial.name ?? DEFAULT_NAME[type],
    type,
    role: partial.role ?? d.role,
    hourlyRate: partial.hourlyRate ?? d.hourlyRate,
    unpaidBreakMinutes: partial.unpaidBreakMinutes ?? d.unpaidBreakMinutes,
    otEligible: partial.otEligible ?? d.otEligible,
    hybridCloserSharePct: partial.hybridCloserSharePct ?? 50,
    startMonth: partial.startMonth ?? 1,
    endMonth: partial.endMonth ?? null,
    shifts: partial.shifts ?? defaultShifts(),
    commissionOnly: partial.commissionOnly ?? d.commissionOnly,
    overridePct: partial.overridePct ?? d.overridePct,
    teamId: partial.teamId ?? TEAM_UNASSIGNED,
  };
}

// ── Default roster ───────────────────────────────────────────────────────────
// Mirrors the current live model's starting position: 2 seats, one of which is
// commission-only, expressed as real people instead of abstract "seats".
export function defaultRoster(): Employee[] {
  return [
    makeEmployee({ name: 'Owner Operator', type: 'owner', role: 'closer', teamId: 'team-a' }),
    makeEmployee({ name: 'Closer 1 — In-House', type: 'inhouse', role: 'closer', teamId: 'team-a' }),
  ];
}

// ── Contract terms (verified against the production bundle) ──────────────────

export const DEFAULT_INPUTS: ModelInputs = {
  // Investor capital on day one (Paul Dillenback, $90,000 for 30%, Nov 2026).
  startingCash: 90000,
  // Tax resolution (Milestone): conservative case from the affiliate terms —
  // 50% of the $500 Phase 1 fee, 40% of a $5,000 Phase 2 case at the entry
  // volume tier (50% / 60% at higher tiers), paid as client payments clear;
  // 5% of debt enrollments buy Phase 1, half fund Phase 2 (Milestone reports
  // 70%); reps get 35% of Funding Tier's tax earnings. OFF by default.
  taxResolution: {
    enabled: false,
    startMonth: 6, attachPct: 5, phase1Fee: 500, phase1SharePct: 50, phase1LagMonths: 1,
    phase2ConversionPct: 50, phase2Fee: 5000, phase2SharePct: 40, phase2LagMonths: 2,
    phase2InstallmentMonths: 3, refundPct: 5, repCommissionPct: 35,
  },
  ramp: {
    rampMonths: 1,        // CHANGED: was 12
    // New overseas team: 1–2 week paid trial, training and script refinement inside the first
    // 90 days. Month 1 at 60% of planned deals, month 2 at 85%, full from month 3.
    launchFactors: [0.6, 0.85, 1],
    horizonMonths: 24,    // CHANGED: was 36
  },

  volume: {
    mode: 'derived',      // CHANGED: volume now derives from employed closer hours
    dealsPer8CloserHours: 1.25,
    overrideTotalDealsPerMonth: 75,
    mixPct: { LEVEL: 33, CS: 40, LEGACY: 27 },
    // First 90 days: at least 85% Shield Services while the team learns one
    // program, with 80% of those files taken as buyouts to offset early risk.
    launchMix: { months: 3, mixPct: { LEVEL: 10, CS: 85, LEGACY: 5 }, buyoutSharePct: 80 },
    // Off by default (safe case). The "possible" case turns it on.
    learningCurve: { enabled: false, startMonth: 4, gainPctPerMonth: 5, maxGainPct: 40 },
    avgDebt: { LEVEL: 16000, CS: 15000, LEGACY: 14000 },
  },

  operations: {
    closeRatePct: 15,
    // Which denominator the close rates below are quoted against. Check one
    // vendor invoice (billed transfers) against the CRM (raw transfers taken)
    // and set this once — it decides whether transfer spend falls.
    closeRateBasis: 'billed',
    buffers: [
      // price: 2-min corrected from $15 to $14.
      // passRatePct: share of raw transfers that survive the buffer and get
      // billed. ESTIMATES — the longer the buffer, the fewer survive, which is
      // exactly what the higher price buys. Calibrate from vendor invoices.
      { key: 'buffer1min', label: '1-minute buffer', bufferMinutes: 1, price: 8, mixPct: 0, passRatePct: 85, closeRatePct: 15 },
      { key: 'buffer2min', label: '2-minute buffer', bufferMinutes: 2, price: 14, mixPct: 100, passRatePct: 70, closeRatePct: 15 },
      { key: 'buffer5min', label: '5-minute buffer', bufferMinutes: 5, price: 55, mixPct: 0, passRatePct: 40, closeRatePct: 15 },
    ],
    avgHandleMinutes: 65,
    openerTransfersPerHour: 2,
    smsPerTransfer: 2,
    emailPerTransfer: 3,
    emailMonthlyCap: 5000,
    capDealsAtCapacity: true,
  },

  roster: defaultRoster(),

  laborPolicy: {
    otThresholdHrsPerWeek: 40,
    otMultiplier: 1.5,
    // California daily overtime — in-house W-2 closers are California
    // employees. Commission-only 1099 reps are untouched (otEligible false).
    californiaDailyOt: true,
    dailyOtThresholdHrs: 8,
    doubleTimeThresholdHrs: 12,
    doubleTimeMultiplier: 2,
    inHouseMinWage: IN_HOUSE_MIN_WAGE,
    bpoRateMin: BPO_RATE_MIN,
    bpoRateMax: BPO_RATE_MAX,
    offshoreBonusPct: 4.5,
    weeksPerMonth: WEEKS_PER_MONTH,
    windowWeekday: WINDOW_WEEKDAY,
    windowSaturday: WINDOW_SATURDAY,
  },

  // Contract terms come from the shared engine — never duplicated here.
  // chargebackClearMonths is the one term the shared engine does not carry:
  // Level Debt deals are free of chargeback liability after this many
  // completed client payments.
  levelDebt: sharedLevelDebt(2),

  // Draw-system scenario (OFF by default — 'contract' preserves the original
  // model exactly). Tiered on each rep's COMBINED monthly enrolled volume
  // across all three programs (Level Debt + Consumer Shield + Legacy
  // Capital), not Level Debt alone — rewards diversified production, and the
  // resolved rate applies to that rep's commission on all three programs.
  // $500K / $1M / $2M are the real breakpoints; the 1.00% base rate below
  // $500K is a placeholder — confirm before relying on it.
  repPay: {
    mode: 'contract',
    drawTiers: [
      { threshold: 0, rate: 0.01 },
      { threshold: 500000, rate: 0.0125 },
      { threshold: 1000000, rate: 0.015 },
      { threshold: 2000000, rate: 0.0175 },
    ],
    // ~90-day new-hire ramp: commission on a ramping US-based closer's deals
    // is earned at deal-month 3 (one payment cycle later than the standard
    // deal-month-2 schedule), not clawed back after the fact. See the
    // RampPolicy doc comment in types.ts for why it's structured this way.
    ramp: { enabled: true, rampMonths: 3, probationPayoutDealMonth: 3 },
  },

  consumerShield: sharedShield(),
  legacy: sharedLegacy(),

  // FIX: every backend remits in arrears. Level Debt already recognised at
  // deal-month 2; Shield and Legacy previously recognised in the same month the
  // client paid, which manufactured revenue in month 1.
  remittanceLag: { LEVEL: 0, CS: 1, LEGACY: 1 },

  // Rates, tiers and per-user tools also come from the shared engine. The only
  // additions are stable row ids and the DID provisioning policy, which
  // replaces the old fixed activeDIDs count with agents x N + extra.
  costs: (() => {
    const c = sharedCosts();
    // E&O policy purchased Nov 2026 (~$400–$500 / year).
    c.fixedCosts = [...c.fixedCosts, { id: 'fixed-eo', label: 'E&O Insurance', amount: 40 }];
    // Funding Tier system (Nathan, Dec 18): the company is not charged the $497 retail sub-account price; it pays only the direct usage rates
    // (per-transfer SMS, email, phone and DID usage are counted above).
    c.fixedCosts = c.fixedCosts.filter((f) => f.label !== 'KM App CRM');
    // Added Dec 18, 2026: the AI Employee plan ($97) and AI call review, assistant and hosting on ai.fundingtier.com (about $330, a budget to calibrate from invoices).
    c.fixedCosts = [...c.fixedCosts, { id: 'fixed-ai', label: 'AI plan, call review and hosting', amount: 427, note: 'AI Employee plan $97 + about $330 AI call review, assistant and hosting; calibrate from invoices' }];
    // Array service order (signed 9/22/2026, 12-month term from 11/01/2026): the greater of the
    // monthly usage minimum or usage. Until the integration is built, usage is zero and the
    // minimum is a straight cost. Modelled from a December 2026 launch: $0 through Feb 2027,
    // $500 Mar–Apr, $750 May–Jul, $1,000 Aug–Oct 2027, assumed to continue at $1,000 on renewal.
    // Per-transaction when live: credit report + score $1.70–$1.80, authentication $0.30, Offers Engine $0.55–$0.65.
    c.fixedCosts = [...c.fixedCosts, {
      id: 'fixed-array', label: 'Array platform minimum (credit-parameter checks)', amount: 0,
      note: 'Greater of the usage minimum or usage; $0 until Feb 2027, then $500 → $750 → $1,000',
      schedule: [{ fromMonth: 1, amount: 0 }, { fromMonth: 4, amount: 500 }, { fromMonth: 6, amount: 750 }, { fromMonth: 9, amount: 1000 }],
    }];
    return c;
  })(),

  reservePolicy: { targetMonthsOfOverhead: 6, disputeRatePct: 0.5 },

  overridePolicy: {
    enabled: true,
    // Percentage of the enrolled debt volume the manager's team closed. Same
    // basis as Level Debt's own graduated commission, and the only base where
    // 0.1%-0.25% produces a number that matters.
    base: 'enrolledVolume',
    minPct: 0.1,
    maxPct: 0.25,
    includeOwnDeals: true,
    payoutLagMonths: 1,
  },

  // Straight from the agent incentive reference.
  // Growth marketing — OFF by default so every existing figure is unchanged.
  // Tier 1 "test" numbers from the Growth Marketing Budget Plan (Nov 2026);
  // every rate is a planning assumption to be calibrated from the CRM.
  marketing: {
    directMail: {
      enabled: false, startMonth: 1, piecesPerMonth: 10000, costPerPiece: 0.8,
      dataCostPerMonth: 1500, responsePct: 1.25,
      // Qualified share: the prescreen list already excludes bankruptcies and sets
      // the debt floor; what remains is wrong party / duplicate, state program
      // exclusions and callers who cannot show an ability to pay. 70% planning.
      qualifiedPct: 70, closeRatePct: 20, avgDebt: 25000,
    },
    paidSocial: {
      enabled: false, startMonth: 1, spendPerMonth: 4000, costPerLead: 35,
      qualifiedPct: 30, closeRatePct: 15, avgDebt: 25000,
    },
    creativeAndTrackingPerMonth: 1500,
    // Marketing deals follow the transfer mix unless prescreen targeting
    // routes them differently (set in Growth Marketing).
    // Mail and social respondents are higher-intent, larger-debt households who lean toward settlement.
    mixPct: { LEVEL: 50, CS: 30, LEGACY: 20 },
  },
  bonusPolicy: {
    enabled: true,
    workingDaysPerMonth: 21.7,
    dealConcentration: 1.6,
    manualHitDays3Plus: 0,
    manualHitDays5Plus: 0,
    dailyDeal: [
      { minDealsPerDay: 3, bonusPerDeal: 50 },
      { minDealsPerDay: 5, bonusPerDeal: 75 },
    ],
    monthlyVolume: [
      { minDealsPerMonth: 8, bonus: 300 },
      { minDealsPerMonth: 12, bonus: 600 },
      { minDealsPerMonth: 17, bonus: 1000 },
      { minDealsPerMonth: 23, bonus: 1500 },
      { minDealsPerMonth: 30, bonus: 2250 },
    ],
    balancedBook: {
      minDeals: 5,
      tiers: [
        { minMixPct: 30, bonus: 100 },
        { minMixPct: 50, bonus: 250 },
        { minMixPct: 70, bonus: 500 },
      ],
    },
    ldEnrollment: [
      { minEnrolledPerDay: 75000, bonus: 75 },
      { minEnrolledPerDay: 100000, bonus: 125 },
    ],
    // Bonuses are provisional until the files clear the clawback and
    // chargeback windows, so a share is withheld from the month's payout.
    provisionalHoldbackPct: 0,
    payoutLagMonths: 1,
  },

  hiringPolicy: {
    // OFF by default. Volume now derives from employed closer hours, so adding
    // a seat adds volume — utilization sits at ~100% by construction and an
    // automatic trigger would hire every time the reserve is met. Growth is a
    // roster decision: add people in the Staffing & Labor roster instead.
    enabled: false,
    utilizationThresholdPct: 85,
    sustainMonths: 2,
    seatsAddedPerHire: 1,
    hireLagMonths: 1,
    maxSeats: 0,
    template: {
      type: 'inhouse',
      role: 'closer',
      hourlyRate: IN_HOUSE_MIN_WAGE,
      unpaidBreakMinutes: 60,
      otEligible: true,
      hybridCloserSharePct: 50,
      shifts: defaultShifts(),
      commissionOnly: false,
      overridePct: 0,
      teamId: TEAM_UNASSIGNED,
    },
  },

  survivalCurves: {
    // Level Debt is a settlement product: Funding Tier is paid once, after the
    // first payment clears, and is free of chargeback liability once the second
    // completed payment clears. Only months 1-2 matter.
    // First-pay clear: 60% observed (Nathan, Nov 19 2026); expected to rise
    // with tighter qualification (stated income / ability to pay) and the AI
    // call-QC risk score. Monthly cancellation is still the engine's
    // placeholder — replace with the reconciliation engine's measured rate.
    LEVEL: { firstPayPct: 60, cancelPctByMonth: [15], steadyStateMonthlyCancelPct: 15 },
    CS: { firstPayPct: 60, cancelPctByMonth: [15, 15, 15, 15, 15], steadyStateMonthlyCancelPct: 15 },
    LEGACY: { firstPayPct: 60, cancelPctByMonth: [15, 15, 15, 15, 15], steadyStateMonthlyCancelPct: 15 },
  },
};

export function cloneDefaults(): ModelInputs {
  return JSON.parse(JSON.stringify(DEFAULT_INPUTS, (k, v) => (v === Infinity ? '__INF__' : v)), (k, v) =>
    v === '__INF__' ? Infinity : v);
}
