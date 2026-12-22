// ─────────────────────────────────────────────────────────────────────────────
// Funding Tier — Operating Model :: Type definitions
// Drop-in for the Next.js app. No React, no DOM — pure types.
// ─────────────────────────────────────────────────────────────────────────────

export type BackendKey = 'LEVEL' | 'CS' | 'LEGACY';

export const BACKEND_KEYS: BackendKey[] = ['LEVEL', 'CS', 'LEGACY'];

export interface BackendBrand {
  key: BackendKey;
  name: string;
  legalName: string;
  /** Monogram used by the logo badge when no artwork is supplied. */
  monogram: string;
  accent: string;
  accentSoft: string;
  /** Optional URL to real logo artwork; falls back to the monogram badge. */
  logoUrl?: string;
  /** width ÷ height of the artwork, so the badge reserves the right box. */
  logoAspect?: number;
  /** Artwork ships with a solid white plate rather than transparency. */
  logoHasWhitePlate?: boolean;
}

// ── Employees / roster ───────────────────────────────────────────────────────

export type EmployeeType = 'inhouse' | 'bpo' | 'owner' | 'manager';
export type EmployeeRole = 'opener' | 'closer' | 'hybrid';
export type DayKey = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';

export const DAY_KEYS: DayKey[] = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];

export interface DayShift {
  enabled: boolean;
  /** Decimal hours, PST. 9.5 = 9:30am. */
  start: number;
  end: number;
}

export type WeekShifts = Record<DayKey, DayShift>;

export interface Employee {
  id: string;
  name: string;
  type: EmployeeType;
  role: EmployeeRole;
  hourlyRate: number;
  /** Unpaid meal break deducted per worked day. */
  unpaidBreakMinutes: number;
  /** Only In-House / CA staff accrue the 1.5x premium by default. */
  otEligible: boolean;
  /** For role === 'hybrid': share of paid hours spent closing (0-100). */
  hybridCloserSharePct: number;
  /** First simulation month this person is on payroll. */
  startMonth: number;
  /** Last simulation month, or null for open-ended. */
  endMonth: number | null;
  shifts: WeekShifts;
  /** Commission-only reps cost $0 in labor but still consume capacity. */
  commissionOnly: boolean;
  /**
   * Managers and owner-operators earn an override on the deals their team
   * closes, on top of anything they close themselves. 0.1%-0.25% is the band.
   */
  overridePct: number;
  /** Team this person belongs to. Managers earn the override on their own team. */
  teamId: string;
}

export const TEAM_UNASSIGNED = 'house';

export type OverrideBase = 'enrolledVolume' | 'repCommission' | 'ftRevenue';

export interface OverridePolicy {
  enabled: boolean;
  base: OverrideBase;
  minPct: number;
  maxPct: number;
  /** Managers earn the override on deals they personally closed too. */
  includeOwnDeals: boolean;
  /** Months between a deal closing and the override reaching the manager. */
  payoutLagMonths: number;
}

export interface LaborPolicy {
  otThresholdHrsPerWeek: number;
  otMultiplier: number;
  /**
   * California daily overtime (Labor Code §510): hours over 8 in a day at 1.5x,
   * over 12 at 2x, and the first 8 hours on a 7th consecutive day at 1.5x.
   * Weekly and daily overtime are not stacked — each hour is paid once at the
   * highest rate that applies. Optional so older inputs still type-check.
   */
  dailyOtThresholdHrs?: number;
  doubleTimeThresholdHrs?: number;
  doubleTimeMultiplier?: number;
  californiaDailyOt?: boolean;
  inHouseMinWage: number;
  bpoRateMin: number;
  bpoRateMax: number;
  /**
   * Performance bonus for offshore / BPO closers, as a flat % of their monthly
   * hourly pay (business rule: 3–6%). Earned on monthly KPIs — deal quality,
   * hours, attentiveness — and paid as a % of the revenue they generate.
   */
  offshoreBonusPct?: number;
  weeksPerMonth: number;
  /** Allowed clock-in window, enforced by the UI. */
  windowWeekday: { start: number; end: number };
  windowSaturday: { start: number; end: number };
}

export interface EmployeeCost {
  /** Hours per week paid at double time (California, over 12 in a day). */
  doubleTimeHoursPerWeek?: number;
  employee: Employee;
  weeklyPaidHours: number;
  regularHoursPerWeek: number;
  otHoursPerWeek: number;
  monthlyPaidHours: number;
  monthlyCloserHours: number;
  monthlyOpenerHours: number;
  regularCostPerMonth: number;
  otCostPerMonth: number;
  monthlyCost: number;
  effectiveHourlyCost: number;
  warnings: string[];
}

// ── Volume / operations ──────────────────────────────────────────────────────

export interface VolumeInputs {
  mode: 'derived' | 'override';
  /** Deals produced per 8 paid CLOSER hours. Business rule: 1.0 - 1.5. */
  dealsPer8CloserHours: number;
  overrideTotalDealsPerMonth: number;
  /** Percentage split of total volume across the three backends. Sums to 100. */
  mixPct: Record<BackendKey, number>;
  avgDebt: Record<BackendKey, number>;
  /**
   * Launch routing: for the first `months` the model pushes files to one
   * backend (Shield Services, 100%) before settling into `mixPct`. Outliers
   * still enroll elsewhere in practice; the model keeps it simple.
   */
  launchMix?: {
    months: number;
    mixPct: Record<BackendKey, number>;
    /** Shield buyout share during the launch months (80 = 80% buyouts, 20% perpetual). */
    buyoutSharePct?: number;
  };
  /**
   * Learning curve: closers get better at qualifying and enrolling, so deals
   * per 8 closer hours rise over time on the same calls (handle time falls from
   * ~65 to ~45 minutes). Off by default — the "possible" case switches it on.
   */
  learningCurve?: { enabled: boolean; startMonth: number; gainPctPerMonth: number; maxGainPct: number };
}

export interface RampInputs {
  rampMonths: number;
  horizonMonths: number;
  /**
   * Launch ramp for a brand-new team: productivity factor by model month
   * (e.g. [0.6, 0.85, 1] = 60% in month 1 while the 1–2 week trial, training
   * and script refinement happen, 85% in month 2, full from month 3).
   * Overrides rampMonths for the months listed.
   */
  launchFactors?: number[];
}

export type BufferKey = 'buffer1min' | 'buffer2min' | 'buffer5min';

export interface TransferMix {
  buffer1min: number;
  buffer2min: number;
  buffer5min: number;
}

/**
 * One buffer tier of the transfer funnel.
 *
 * A vendor routes a live call. If it disconnects before the buffer elapses it
 * is a "dud" and is never billed — which is exactly why a longer buffer costs
 * more per transfer. So each tier carries its own pass rate and its own close
 * rate, and the only comparison that means anything is cost per CLOSED deal.
 */
export interface TransferBuffer {
  key: BufferKey;
  label: string;
  /** Minutes a call must survive before it becomes billable. */
  bufferMinutes: number;
  /** Price per BILLED transfer. */
  price: number;
  /** Share of raw transfers routed on this tier (the three sum to 100). */
  mixPct: number;
  /** Share of raw transfers on this tier that survive the buffer and get billed. */
  passRatePct: number;
  /** Close rate on this tier, on the basis set by closeRateBasis. */
  closeRatePct: number;
}

/** Which denominator the close rate is quoted against. */
export type CloseRateBasis = 'billed' | 'all';

export interface OperationsInputs {
  /** Legacy blended close rate. Kept in sync with the per-buffer tiers. */
  closeRatePct: number;
  closeRateBasis: CloseRateBasis;
  buffers: TransferBuffer[];
  avgHandleMinutes: number;
  /** Qualified transfers an opener produces per paid hour. */
  openerTransfersPerHour: number;
  smsPerTransfer: number;
  emailPerTransfer: number;
  emailMonthlyCap: number;
  /** When true, deals are capped by closer talk-time capacity. */
  capDealsAtCapacity: boolean;
  /**
   * Monthly budget for purchased transfers (billed price × transfers). 0 or
   * undefined = buy whatever fills the closers. When the budget binds, closer
   * time goes unused unless marketing fills it.
   */
  transferBudgetPerMonth?: number;
}

export interface BufferFunnel {
  key: BufferKey;
  label: string;
  price: number;
  mixPct: number;
  passRatePct: number;
  closeRatePct: number;
  rawTransfers: number;
  duds: number;
  billedTransfers: number;
  deals: number;
  cost: number;
  costPerDeal: number;
}

export interface TransferFunnel {
  buffers: BufferFunnel[];
  rawTransfers: number;
  duds: number;
  billedTransfers: number;
  /** Billed ÷ raw, across the mix. */
  blendedPassRatePct: number;
  dudRatePct: number;
  /** deals ÷ raw transfers taken. */
  closeRateOnAllPct: number;
  /** deals ÷ billed transfers. */
  closeRateOnBilledPct: number;
  /** Cost ÷ billed transfers. */
  blendedPricePerBilled: number;
  costPerClosedDeal: number;
  totalCost: number;
  /** Transfers the in-house opener pool covered, which are never purchased. */
  openerCoveredRaw: number;
}

// ── Backend contract terms ───────────────────────────────────────────────────

export interface CommissionTier { threshold: number; rate: number }

export interface LevelDebtTerms {
  minDebt: number;
  revenueSharePct: number;
  revenueRecognizedMonth: number;
  agentPayoutMonth: number;
  commissionTiers: CommissionTier[];
  /** Months of cleared client payments required to clear chargeback liability. */
  chargebackClearMonths: number;
}

// ── Rep pay model ────────────────────────────────────────────────────────────
// Two ways to pay reps on their production:
//   'contract' — each backend's own live commission schedule (Level Debt's
//                company-wide tiered %, Consumer Shield's flat per-program
//                commission, Legacy Capital's flat band commission).
//   'draw'     — hourly wage is a non-recoverable floor (no clawback; reps who
//                don't produce enough are managed out via a separate 2-month
//                policy, not modeled here), PLUS a single commission rate —
//                tiered on each rep's own COMBINED monthly enrolled volume
//                across ALL THREE programs (Level Debt + Consumer Shield +
//                Legacy Capital) — applied uniformly to that rep's production
//                on all three. Rewarding total, diversified volume rather than
//                Level Debt volume alone is the point: a rep who also closes
//                Shield and Legacy business raises the volume that unlocks a
//                higher rate on everything, including Level Debt.
//                Volume-per-rep is the average across closers on the roster
//                that month — the same averaging convention the bonus engine
//                already uses (see bonuses.ts), since deals aren't attributed
//                to a specific named rep anywhere else in this model either.
//
// SCOPE: the draw scenario — including the ramp policy below — applies only
// to US-based reps (Employee.type !== 'bpo'). BPO/overseas production always
// runs on the contract schedule, split from US production by closer-hour
// share the same way manager overrides are split by team share elsewhere in
// this file. In the typical roster (BPO staff as openers, 0 closer hours)
// this is a no-op; it only matters if a BPO seat is configured as a closer.
export type RepPayMode = 'contract' | 'draw';

// A rep's first RAMP window is a probationary/ramp period, not a clawback:
// commission on deals THEY close during this window isn't treated as EARNED
// until one payment cycle later than the standard schedule (deal-month 3
// instead of 2, since every backend currently pays at deal-month 2) — enough
// time to see whether the deal actually sticks before the money is owed.
// This is the legally safer structure for a California employer: California
// courts (Steinhebel v. LA Times Communications; Deleon v. Verizon, upholding
// a 365-day vesting period) have consistently upheld DELAYING when a
// commission is earned, but are hostile to clawing back a commission already
// paid. Written into the plan up front and applied only going forward, a
// 90-day earning delay is well inside precedent. It's also standard market
// practice for ramping reps on large teams (a non-recoverable draw during a
// ~90-day ramp, per 2024 sales-comp benchmarking), so it isn't a hard thing
// to explain to a new hire: "your first 90 days of deals pay out on the 3rd
// payment instead of the 2nd, so we can see it stuck before we owe it."
export interface RampPolicy {
  enabled: boolean;
  /** Months since Employee.startMonth a US-based closer is considered "ramping". ~90 days = 3. */
  rampMonths: number;
  /** Deal-month a ramping closer's commission is earned/paid at, instead of the backend's normal schedule. */
  probationPayoutDealMonth: number;
}

export interface RepPayPolicy {
  mode: RepPayMode;
  /** Tiered scale applied to each rep's own combined monthly enrolled volume across all three programs. */
  drawTiers: CommissionTier[];
  /** New-hire ramp/probation window — US-based reps only. See RampPolicy above. */
  ramp: RampPolicy;
}

export interface ShieldProgram {
  code: string; min: number; max: number;
  payment: number; term: number; commission: number;
}

export interface ShieldTerms {
  minDebt: number;
  servicingDeductionPerPayment: number;
  frontMonths: number;
  frontCaptureRate: number;
  backendCaptureRate: number;
  agentPayoutMonth: number;
  programs: ShieldProgram[];
  /** Enrollment File Buyout contract terms (Consumer Shield Deal Payout Schedule). */
  buyout: ShieldBuyoutTerms;
  /**
   * Share of Consumer Shield files Funding Tier elects to sell back through the
   * buyout, 0-100. 0 = every file stays on the monthly perpetuity (the original
   * contract), 100 = every file is bought out after its first payment clears.
   */
  buyoutSharePct: number;
}

export interface ShieldBuyoutTerms {
  months: number;
  standardRate: number;
  highDebtRate: number;
  highDebtMinDebt: number;
  triggerDealMonth: number;
  /** $20k+ files need two client payments. Defaults to 2 when absent from saved inputs. */
  highDebtTriggerDealMonth?: number;
}

export interface LegacyBand { code: string; min: number; max: number; total: number }

export interface LegacyTerms {
  minDebt: number;
  /** Floor on the CLIENT DRAFT, not on the service fee. This is what caps the term. */
  minMonthlyPayment: number;
  /** Payment-processing fee per draft. A split schedule drafts twice, so it is charged twice. */
  draftFee: number;
  /** Flat monthly program maintenance. Charged once a month even on a split schedule. */
  maintenanceFee: number;
  splitSchedule: boolean;
  maxTerm: number;
  /** Program length actually written, clamped by the $250 draft floor. */
  targetTerm: number;
  tier1Rate: number;
  tier2Rate: number;
  tier2FileThreshold: number;
  agentPayoutMonth: number;
  feeRate: number;
  bands: LegacyBand[];
  /** Exhibit D Option 2 — the Accelerated payout model's terms. */
  accelerated?: LegacyAcceleratedTerms;
  /**
   * Share of ELP files enrolled under the Accelerated model, 0-100. 0 = every
   * file on the Residual (billable) model, the original contract. Files written
   * under the accelerated minimum term are paid residual regardless.
   */
  acceleratedSharePct?: number;
}

export interface LegacyAcceleratedTerms {
  frontRate: number;
  frontMonths: number;
  backRate: number;
  backMonths: number;
  minTerm: number;
  /** 'net' = payment less maintenance and fees (Exhibit D Service Fee base); 'draft' = payment less draft fee only. */
  base: 'net' | 'draft';
}

/**
 * Months of lag between a client payment clearing and the backend remitting
 * to Funding Tier. Every backend pays in arrears — this is why month 1 is
 * always a zero-revenue month.
 */
export interface RemittanceLag {
  LEVEL: number;
  CS: number;
  LEGACY: number;
}

// ── Costs ────────────────────────────────────────────────────────────────────

export interface FixedCost {
  id: string; label: string; amount: number;
  /** Optional step schedule: amount in force from each model month (first matching, highest fromMonth wins). */
  schedule?: { fromMonth: number; amount: number }[];
  /** Shown under the line in the cost breakdown. */
  note?: string;
}
export interface PerUserCost {
  id: string; label: string; amountPerUser: number; enabled: boolean;
  /**
   * 'ELP_FILES' prices the seat off Legacy Capital Services' Exhibit D seat
   * schedule — $25 over 50 ELP files in the month, $50 for 1-49, $100 at zero —
   * instead of amountPerUser.
   */
  tieredBy?: 'ELP_FILES';
}

export interface UsageRates {
  inboundForwardPerMin: number;
  smsPerSegment: number;
  emailPer1000: number;
  didRentalPerMonth: number;
}

export interface TrackdriveTier {
  key: string; threshold: number; did: number; inbound: number;
  api: number; reject: number;
}

export interface TransferCosts { buffer1min: number; buffer2min: number; buffer5min: number }

export interface DidPolicy {
  /** DIDs provisioned per active agent. */
  perAgent: number;
  /** Flat additional DIDs on top of the per-agent allocation. */
  additional: number;
}

/**
 * Soft credit pulls.
 *
 * A soft pull is run on every qualified transfer Funding Tier is billed for —
 * it is how the file is underwritten before a program is quoted. It is a cost
 * of operating, incurred whether or not the call closes, and it is charged per
 * pull rather than per deal.
 *
 * Duds never reach a pull: they disconnect before the buffer elapses, are never
 * invoiced by the vendor, and never reach a closer. So the multiplier is BILLED
 * transfers, not raw transfers.
 */
export interface CreditPullPolicy {
  enabled: boolean;
  /**
   * Cost of a single soft credit pull, by the backend whose system runs it.
   * Level Debt pulls run through Forth via Spinwheel; Elite Legal Practice runs
   * its own in Salesforce; Consumer Shield runs Equifax.
   */
  pricePerPullByBackend: Record<BackendKey, number>;
  /** Pulls run per billed qualified transfer. Normally 1. */
  pullsPerBilledTransfer: number;
  /** @deprecated Flat price from saved profiles before per-backend pricing. Ignored. */
  pricePerPull?: number;
}

export interface CostInputs {
  fixedCosts: FixedCost[];
  perUserCosts: PerUserCost[];
  usageRates: UsageRates;
  trackdriveTiers: TrackdriveTier[];
  trackdriveOutboundPerMin: number;
  transferCost: TransferCosts;
  dids: DidPolicy;
  creditPulls: CreditPullPolicy;
}

// ── Policy ───────────────────────────────────────────────────────────────────

export interface DailyDealTier { minDealsPerDay: number; bonusPerDeal: number }
export interface MonthlyVolumeTier { minDealsPerMonth: number; bonus: number }
export interface BalancedBookTier { minMixPct: number; bonus: number }
export interface LdEnrollmentTier { minEnrolledPerDay: number; bonus: number }

export interface BonusPolicy {
  enabled: boolean;
  /** Working days per month used to convert monthly volume into daily rates. */
  workingDaysPerMonth: number;
  /**
   * Deals do not arrive evenly. This multiplies a rep's average daily deal
   * count on their good days, so daily thresholds can actually be reached.
   * 1.0 = perfectly even. Raise it to match observed clumping.
   */
  dealConcentration: number;
  /** Set > 0 to bypass the concentration model and state hit-days directly. */
  manualHitDays3Plus: number;
  manualHitDays5Plus: number;
  dailyDeal: DailyDealTier[];
  monthlyVolume: MonthlyVolumeTier[];
  balancedBook: { minDeals: number; tiers: BalancedBookTier[] };
  ldEnrollment: LdEnrollmentTier[];
  /**
   * Bonuses are provisional until the related files clear the clawback and
   * chargeback windows. This holds back a share of accrued bonus.
   */
  provisionalHoldbackPct: number;
  /**
   * Months between the production month and the bonus hitting cash. Bonuses are
   * earned on deals written, but paid with a later payroll — same arrears
   * principle that keeps month 1 free of commission.
   */
  payoutLagMonths: number;
}

export interface BonusLine {
  id: string;
  label: string;
  detail: string;
  formula: string;
  amount: number;
}

export interface BonusResult {
  lines: BonusLine[];
  total: number;
  heldBack: number;
  paid: number;
}

export interface ReservePolicy {
  targetMonthsOfOverhead: number;
  disputeRatePct: number;
}

export interface HiringPolicy {
  enabled: boolean;
  utilizationThresholdPct: number;
  sustainMonths: number;
  seatsAddedPerHire: number;
  hireLagMonths: number;
  maxSeats: number;
  /** Template used to materialise an auto-hired employee. */
  template: Omit<Employee, 'id' | 'name' | 'startMonth' | 'endMonth'>;
}

export interface SurvivalCurveInputs {
  firstPayPct: number;
  cancelPctByMonth: number[];
  steadyStateMonthlyCancelPct: number;
}

// ── Growth marketing (direct mail · bureau data · paid social) ───────────────

/**
 * A marketing channel produces INBOUND qualified calls that closers handle in
 * place of purchased transfers. The channel's own close rate and average
 * enrolled debt travel with the deals it produces, which is the whole point of
 * paying for targeting: fewer, larger, better-closing calls.
 */
export interface DirectMailChannel {
  enabled: boolean;
  startMonth: number;
  piecesPerMonth: number;
  /** Print + postage + data append + handling, all in, per piece. */
  costPerPiece: number;
  /** Credit-bureau prescreen / modeled list spend per month (reseller fee + minimum). */
  dataCostPerMonth: number;
  /** Share of pieces that produce an inbound call. */
  responsePct: number;
  /** Share of inbound calls that are qualified (reach a real pitch). */
  qualifiedPct: number;
  /** Close rate on qualified inbound mail calls. */
  closeRatePct: number;
  /** Average enrolled debt on a mail-sourced deal — the targeting dividend. */
  avgDebt: number;
}

export interface PaidSocialChannel {
  enabled: boolean;
  startMonth: number;
  spendPerMonth: number;
  /** Cost per lead (form fill or click-to-call). */
  costPerLead: number;
  /** Share of leads that become a qualified call. */
  qualifiedPct: number;
  closeRatePct: number;
  avgDebt: number;
}

export interface MarketingInputs {
  directMail: DirectMailChannel;
  paidSocial: PaidSocialChannel;
  /** Creative, landing pages, call-tracking numbers, compliance review. */
  creativeAndTrackingPerMonth: number;
  /**
   * Where marketing deals enroll. Optional — falls back to the transfer mix.
   * Matters because only Level Debt pays on enrolled debt (8%); Shield and ELP
   * pay flat drafts, so a larger debt load earns more only on Level Debt.
   */
  mixPct?: Record<BackendKey, number>;
}

export interface MarketingChannelMonth {
  key: 'mail' | 'social';
  label: string;
  active: boolean;
  spend: number;
  /** Mail pieces or social leads. */
  units: number;
  inboundCalls: number;
  qualifiedCalls: number;
  /** Qualified calls the roster had talk time to take. */
  handledCalls: number;
  deals: number;
  closeRatePct: number;
  avgDebt: number;
  enrolledVolume: number;
  costPerQualifiedCall: number;
  costPerDeal: number;
}

export interface MarketingMonthDetail {
  channels: MarketingChannelMonth[];
  spend: number;
  creativeAndTracking: number;
  qualifiedCalls: number;
  handledCalls: number;
  /** Qualified calls that went unanswered for lack of closer talk time. */
  unansweredCalls: number;
  deals: number;
  enrolledVolume: number;
  callMinutes: number;
}

// ── Root ─────────────────────────────────────────────────────────────────────

/**
 * Tax resolution (Milestone Tax Solutions) — a layer sold on the same calls.
 * Phase 1 is a paid investigation; Phase 2 is the resolution engagement.
 * Funding Tier is paid a share of each phase's fee as the client's payments
 * clear; reps are paid a share of what Funding Tier earns.
 */
export interface TaxResolutionInputs {
  enabled: boolean;
  /** First month tax resolution is sold on the calls (1 = from launch). */
  startMonth?: number;
  /** Share of debt deals (closed enrollments) that also buy a Phase 1 investigation, 0-100. */
  attachPct: number;
  phase1Fee: number;
  /** Funding Tier's share of the Phase 1 fee, 0-100. */
  phase1SharePct: number;
  /** Months after the deal until the Phase 1 fee clears. */
  phase1LagMonths: number;
  /** Share of Phase 1 clients who fund Phase 2, 0-100. */
  phase2ConversionPct: number;
  phase2Fee: number;
  /** Funding Tier's share of the Phase 2 fee by volume tier, 0-100 (40 / 50 / 60). */
  phase2SharePct: number;
  /** Months after Phase 1 until Phase 2 funding begins. */
  phase2LagMonths: number;
  /** Months the Phase 2 fee is paid over (1 = paid in full). */
  phase2InstallmentMonths: number;
  /** Refunds and chargebacks as a share of tax revenue, 0-100. */
  refundPct: number;
  /** Rep commission as a share of Funding Tier's tax earnings, 0-100. */
  repCommissionPct: number;
}

export interface ModelInputs {
  /** Cash in the bank on day one (investor capital). Optional; 0 if unset. */
  startingCash?: number;
  /** Tax resolution layer. Optional; off if unset. */
  taxResolution?: TaxResolutionInputs;
  ramp: RampInputs;
  volume: VolumeInputs;
  operations: OperationsInputs;
  roster: Employee[];
  laborPolicy: LaborPolicy;
  levelDebt: LevelDebtTerms;
  repPay: RepPayPolicy;
  consumerShield: ShieldTerms;
  legacy: LegacyTerms;
  remittanceLag: RemittanceLag;
  costs: CostInputs;
  reservePolicy: ReservePolicy;
  hiringPolicy: HiringPolicy;
  overridePolicy: OverridePolicy;
  bonusPolicy: BonusPolicy;
  survivalCurves: Record<BackendKey, SurvivalCurveInputs>;
  marketing: MarketingInputs;
}

// ── Outputs ──────────────────────────────────────────────────────────────────

export interface CostBreakdownLine {
  id: string;
  label: string;
  detail: string;
  formula: string;
  amount: number;
}

export interface CostBreakdownGroup {
  id: string;
  label: string;
  note: string;
  lines: CostBreakdownLine[];
  subtotal: number;
}

export interface MonthlyCostBreakdown {
  groups: CostBreakdownGroup[];
  total: number;
  trackdriveTierKey: string;
  totalCallMinutes: number;
  totalSmsSegments: number;
  totalEmails: number;
  didCount: number;
  /** Soft credit pulls run this month — one per billed qualified transfer. */
  creditPullCount: number;
  /** Pull spend this month split by backend, from the ledger. */
  creditPullSpendByBackend: Record<BackendKey, number>;
  headcount: number;
}

export interface CapacityDetail {
  closerHours: number;
  openerHours: number;
  paidHours: number;
  /** Deals the closer pool can produce under the deals-per-8-hours rule. */
  ruleCapacityDeals: number;
  /** Deals the closer pool can produce under AHT x close-rate arithmetic. */
  talkTimeCapacityDeals: number;
  bindingConstraint: 'rule' | 'talk-time' | 'override' | 'budget';
  targetDeals: number;
  utilizationPct: number;
  /** Utilization implied by the deals-per-hour rule before any capacity cap. */
  ruleUtilizationPct: number;
  requiredCallMinutes: number;
  availableCallMinutes: number;
  openerRawSupply: number;
  openerSuppliedTransfers: number;
  purchasedTransfers: number;
  totalTransfers: number;
  /** Inbound marketing calls handled this month (minutes already removed from closer hours). */
  marketingCallsHandled: number;
  marketingDeals: number;
}

export interface PartnerMonthDetail {
  key: BackendKey;
  dealsSubmitted: number;
  activeDeals: number;
  revenue: number;
  repCommission: number;
}

export interface MonthRow {
  month: number;
  deals: number;
  dealsByBackend: Record<BackendKey, number>;
  /** Includes tax-resolution revenue when that layer is on. */
  revenue: number;
  /** Includes rep commission on tax-resolution earnings. */
  repCommission: number;
  /** Tax resolution layer this month (zero when off). */
  tax: { phase1Deals: number; phase2Deals: number; revenue: number; repCommission: number };
  /** Override paid out in cash this month (accrued payoutLagMonths earlier). */
  managerOverride: number;
  /** Override accrued on this month's production. */
  managerOverrideAccrued: number;
  /** Bonuses accrued on this month's production. */
  bonuses: BonusResult;
  /** Bonus cash actually leaving the business this month. */
  bonusPaid: number;
  overhead: number;
  transferCost: number;
  laborCost: number;
  marketingCost: number;
  marketing: MarketingMonthDetail;
  netCashFlow: number;
  cashPosition: number;
  /** Cumulative net cash flow (excludes starting capital). */
  cumulativeNet: number;
  reserveTarget: number;
  reserveMet: boolean;
  seats: number;
  utilizationPct: number;
  event: string;
  notes: string;
  capacity: CapacityDetail;
  funnel: TransferFunnel;
  costs: MonthlyCostBreakdown;
  partners: PartnerMonthDetail[];
}

export interface PartnerRollup {
  key: BackendKey;
  dealsSubmitted: number;
  avgDebt: number;
  enrolledVolume: number;
  revenue: number;
  repCommission: number;
  netRevenue: number;
  revenueModel: string;
  perpetuity: boolean;
}

export interface HiringEvent { month: number; seatsAfter: number; label: string }

export interface ModelResults {
  months: MonthRow[];
  partners: PartnerRollup[];
  employeeCosts: EmployeeCost[];
  totals: {
    revenue: number;
    repCommission: number;
    managerOverride: number;
    bonuses: number;
    overhead: number;
    transferCost: number;
    laborCost: number;
    marketingCost: number;
    marketingDeals: number;
    marketingEnrolledVolume: number;
    finalCash: number;
    distributableAboveReserve: number;
    firstCashPositiveMonth: number | null;
    peakCapitalRequired: number;
    /** First month the bank balance (starting cash + cumulative net) goes below zero, or null. */
    cashOutMonth: number | null;
    /** Lowest bank balance reached. */
    lowestCash: number;
    reserveTargetFirstMet: number | null;
    finalSeatCount: number;
    startingSeatCount: number;
    peakUtilizationPct: number;
    hiringEvents: HiringEvent[];
  };
  warnings: string[];
}
