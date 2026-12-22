'use client';
import React, { useMemo, useState } from 'react';
import { DEFAULT_INPUTS } from '../operatingModel/config';
import { shield } from '../operatingModel/backends';
import {
  Callout, Field, NumberInput, Panel, Row, T,
  fmtMoney, fmtNum, td, tdNum, th,
} from '../operatingModel/ui';
import ToolShell, { TabStrip } from '../ToolShell';
import { p } from '../../lib/paths';
import MixProfit from './MixProfit';
import Scenarios from './Scenarios';
import BigFiles from './BigFiles';
import Charts from './Charts';
import Advance from './Advance';
import CutImpact from './CutImpact';

// ─────────────────────────────────────────────────────────────────────────────
// Shield Services Payouts — what Consumer Shield pays Funding Tier on each file,
// by enrolled-debt band, set against the rep commission.
//
// Two views of the same file, switched by the toggle:
//   • One-Time (File Buyout): one lump after the first payment clears.
//       (monthly payment - $40) x 6 x rate, rate 65% under $20,000, 100% at $20,000+.
//   • Perpetual: 100% of (payment - $40) for payments 1-4, then 35% to the end of
//       the term, for as long as the client keeps paying.
//
// All payout math comes from the Operating Model's own `shield` helpers and the
// default Consumer Shield terms, so this page cannot drift from the model. It is
// an illustration, not Shield's written schedule — see the footer note.
// ─────────────────────────────────────────────────────────────────────────────

const CS = DEFAULT_INPUTS.consumerShield;
type View = 'One-Time Buyout' | 'Perpetual';
const TABS: View[] = ['One-Time Buyout', 'Perpetual'];

/** Rep commission per PAID file (first payment cleared). Commission only. */
type CommissionTier = { from: number; label: string; amount: number };
const DEFAULT_TIERS: CommissionTier[] = [
  { from: 0, label: 'Under $10,000', amount: 450 },
  { from: 10000, label: '$10,000 to $19,999', amount: 450 },
  { from: 20000, label: '$20,000 to $29,999', amount: 450 },
  { from: 30000, label: '$30,000 and up', amount: 450 },
];

function commissionFor(debt: number, tiers: CommissionTier[]): number {
  let amt = tiers[0].amount;
  for (const t of tiers) if (debt >= t.from) amt = t.amount;
  return amt;
}

const bandLabel = (min: number, max: number) =>
  Number.isFinite(max) ? `${fmtMoney(min)} – ${fmtMoney(Math.floor(max))}` : `${fmtMoney(min)} and up`;

/** Perpetual income for the first n payments of a file whose client keeps paying. */
function perpetualThrough(debt: number, n: number): number {
  const prog = shield.getProgram(debt, CS);
  if (!prog) return 0;
  let total = 0;
  for (let m = 1; m <= Math.min(n, prog.term); m++) total += shield.perpetualRevenueForDealMonth(debt, m, CS);
  return total;
}

/** Representative debt for a band, used to read the band's payout from the helpers. */
const bandDebt = (min: number) => min;

type PayoutRow = {
  code: string; min: number; max: number; payment: number; term: number;
  rate: number; buyout: number; front: number; back: number;
  p6: number; p12: number; full: number; breakEven: number | null;
  commission: number;
};

const pctSpan = (amt: number, lo: number, hi: number) => {
  if (!Number.isFinite(hi)) return `${((amt / lo) * 100).toFixed(2)}% at ${fmtMoney(lo)}, lower above`;
  const top = Number.isFinite(hi) ? Math.floor(hi) : 100000;
  return `${((amt / top) * 100).toFixed(2)}% to ${((amt / lo) * 100).toFixed(2)}%`;
};

const SETTLE_MIN = 7000;
const settleCell = (lo: number, hi: number) => {
  if (!Number.isFinite(hi)) return `${fmtMoney(lo * 0.08)} at ${fmtMoney(lo)}, more above`;
  const top = Number.isFinite(hi) ? Math.floor(hi) : 100000;
  if (top < SETTLE_MIN) return 'Not eligible';
  return `${fmtMoney(Math.max(lo, SETTLE_MIN) * 0.08)} to ${fmtMoney(top * 0.08)}${lo < SETTLE_MIN ? ' (from $7,000)' : ''}`;
};

function buildRows(tiers: CommissionTier[]): PayoutRow[] {
  return CS.programs.map((pr) => {
    const d = bandDebt(pr.min);
    const net = pr.payment - CS.servicingDeductionPerPayment;
    return {
      code: pr.code, min: pr.min, max: pr.max, payment: pr.payment, term: pr.term,
      rate: shield.buyoutRate(d, CS),
      buyout: shield.buyoutPayout(d, CS),
      front: net * CS.frontCaptureRate,
      back: net * CS.backendCaptureRate,
      p6: perpetualThrough(d, 6),
      p12: perpetualThrough(d, 12),
      full: shield.perpetualFullTerm(d, CS),
      breakEven: shield.breakEvenPayments(d, CS),
      commission: commissionFor(d, tiers),
    };
  });
}

const BUYOUT_COLOR = '#0f9d8a';
const PERP_COLOR = '#1a6ed8';
const COMM_COLOR = '#d97706';

/** Paired bars per band: what Shield pays vs. the commission we owe. Plain SVG. */
function PayoutChart({ rows, view }: { rows: PayoutRow[]; view: View }) {
  const W = 920, H = 300, L = 54, R = 16, Tp = 18, B = 52;
  const pay = (r: PayoutRow) => (view === 'One-Time Buyout' ? r.buyout : r.p12);
  const max = Math.max(...rows.map((r) => Math.max(pay(r), r.commission))) * 1.12;
  const iw = W - L - R, ih = H - Tp - B;
  const gw = iw / rows.length, bw = Math.min(26, gw * 0.3);
  const y = (v: number) => Tp + ih - (v / max) * ih;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => f * max);
  const color = view === 'One-Time Buyout' ? BUYOUT_COLOR : PERP_COLOR;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block' }} role="img"
      aria-label="Shield payout against rep commission by debt band">
      {ticks.map((t) => (
        <g key={t}>
          <line x1={L} x2={W - R} y1={y(t)} y2={y(t)} stroke={T.lineSoft} />
          <text x={L - 8} y={y(t) + 3.5} textAnchor="end" fontSize="10" fill={T.muted} fontFamily={T.mono}>{fmtMoney(t)}</text>
        </g>
      ))}
      {rows.map((r, i) => {
        const cx = L + gw * i + gw / 2;
        const cliff = r.min === CS.buyout.highDebtMinDebt;
        return (
          <g key={r.code}>
            {cliff && <rect x={cx - gw / 2} y={Tp} width={gw} height={ih} fill="#fffbeb" opacity={0.7} />}
            <rect x={cx - bw - 1} y={y(pay(r))} width={bw} height={y(0) - y(pay(r))} fill={color} rx={2} />
            <rect x={cx + 1} y={y(r.commission)} width={bw} height={y(0) - y(r.commission)} fill={COMM_COLOR} rx={2} />
            <text x={cx - bw / 2 - 1} y={y(pay(r)) - 4} textAnchor="middle" fontSize="9.5" fill={T.body} fontFamily={T.mono}>{fmtMoney(pay(r))}</text>
            <text x={cx + bw / 2 + 1} y={y(r.commission) - 4} textAnchor="middle" fontSize="9.5" fill={T.body} fontFamily={T.mono}>{fmtMoney(r.commission)}</text>
            <text x={cx} y={H - 32} textAnchor="middle" fontSize="11" fontWeight="700" fill={T.ink}>{r.code}</text>
            <text x={cx} y={H - 18} textAnchor="middle" fontSize="9" fill={T.muted}>
              {r.min >= 1000 ? `$${r.min / 1000}K` : fmtMoney(r.min)}{Number.isFinite(r.max) ? '' : '+'}
            </text>
          </g>
        );
      })}
      <line x1={L} x2={W - R} y1={y(0)} y2={y(0)} stroke={T.line} />
    </svg>
  );
}

function Swatch({ color, label }: { color: string; label: string }) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 11.5, color: T.body, marginRight: 14 }}>
      <span style={{ width: 11, height: 11, borderRadius: 3, background: color, display: 'inline-block' }} />{label}
    </span>
  );
}

const moneyCell = (n: number, tone?: 'good' | 'bad') => (
  <td style={{ ...tdNum, color: tone === 'bad' ? T.bad : tone === 'good' ? T.good : undefined, fontWeight: tone ? 700 : undefined }}>{fmtMoney(n)}</td>
);

export default function ShieldPayouts({ mode = 'admin' }: { mode?: 'admin' | 'agent' }) {
  const [view, setView] = useState<View>('One-Time Buyout');
  const [tiers, setTiers] = useState<CommissionTier[]>(DEFAULT_TIERS);
  const [debt, setDebt] = useState(17000);
  const [paidFiles, setPaidFiles] = useState(60);

  const rows = useMemo(() => buildRows(tiers), [tiers]);
  const oneTime = view === 'One-Time Buyout';

  // Calculator + monthly illustration use the band the typed debt falls in.
  const prog = shield.getProgram(debt, CS);
  const calc = useMemo(() => {
    if (!prog) return null;
    return {
      prog,
      rate: shield.buyoutRate(debt, CS),
      buyout: shield.buyoutPayout(debt, CS),
      commission: commissionFor(debt, tiers),
      p12: perpetualThrough(debt, 12),
      full: shield.perpetualFullTerm(debt, CS),
    };
  }, [debt, tiers, prog]);

  const calcPayout = calc ? (oneTime ? calc.buyout : calc.p12) : 0;
  const calcNet = calc ? calcPayout - calc.commission : 0;
  const monthly = calc ? calcNet * paidFiles : 0;

  const cliffBelow = rows.find((r) => r.min < CS.buyout.highDebtMinDebt && r.max >= CS.buyout.highDebtMinDebt - 1);
  const cliffAbove = rows.find((r) => r.min === CS.buyout.highDebtMinDebt);

  const heroSlot = (
    <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', alignItems: 'center' }}>
      <TabStrip tabs={TABS} active={view} onChange={(t) => setView(t as View)} />
      <span style={{ fontSize: 12, color: '#cfe0e8' }}>
        {oneTime
          ? 'One lump per file, paid after the first payment clears. Nothing recurs.'
          : 'A share of every monthly payment for as long as the client keeps paying.'}
      </span>
      <a href={p('/operating-model')} style={{
        marginLeft: 'auto', background: '#fff', color: T.brandDark, borderRadius: 9, padding: '8px 14px',
        fontWeight: 800, fontSize: 12.5, textDecoration: 'none', whiteSpace: 'nowrap',
      }}>Open the Operating Model →</a>
    </div>
  );

  return (
    <div style={{ fontFamily: T.sans, color: T.body, background: T.shell, minHeight: '100vh' }}>
      <ToolShell
        mode={mode}
        tool="Shield Payouts"
        eyebrow="ADMIN · SHIELD SERVICES"
        badge={{ text: 'ADMIN ONLY' }}
        title="Shield Services Payouts"
        subtitle="What Shield Services pays Funding Tier on each file, by enrolled-debt band, against the commission we pay the rep. Switch between the one-time file buyout and the perpetual monthly share."
        heroSlot={heroSlot}
      >
        <div>
          {/* 1 · Chart */}
          <Panel
            title={oneTime ? '1 · One-time buyout vs. rep commission' : '1 · Perpetual (first 12 payments) vs. rep commission'}
            subtitle="Per paid file. Commission is paid only after the first payment clears."
            accent={T.brand}
            right={<div><Swatch color={oneTime ? BUYOUT_COLOR : PERP_COLOR} label={oneTime ? 'Shield buyout' : 'Perpetual, 12 payments'} /><Swatch color={COMM_COLOR} label="Rep commission" /></div>}
          >
            <PayoutChart rows={rows} view={view} />
            {cliffBelow && cliffAbove && oneTime && (
              <Callout tone="warn">
                <strong>The $20,000 cliff.</strong> A file at {fmtMoney(Math.floor(cliffBelow.max))} pays {fmtMoney(cliffBelow.buyout)}; a file at {fmtMoney(cliffAbove.min)} pays {fmtMoney(cliffAbove.buyout)}.
                The buyout rate jumps from {Math.round(cliffBelow.rate * 100)}% to {Math.round(cliffAbove.rate * 100)}%, so the shaded band is where a padded debt number is most tempting. A file over the line also needs two client payments, or Shield takes the buyout back. Verify enrolled debt against the credit report on every file.
              </Callout>
            )}
          </Panel>

          {/* 2 · Table */}
          <Panel
            title={oneTime ? '2 · One-time payout by debt band' : '2 · Perpetual payout by debt band'}
            subtitle={oneTime
              ? '(Monthly payment − $40) × 6 months × buyout rate'
              : '100% of (payment − $40) on payments 1–4, then 35% through the end of the term'}
            accent={T.brand}
          >
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  {oneTime ? (
                    <tr>
                      <th style={th}>Program</th><th style={th}>Enrolled Debt</th>
                      <th style={{ ...th, textAlign: 'right' }}>Client Payment</th>
                      <th style={{ ...th, textAlign: 'right' }}>Number Of Payments</th>
                      <th style={{ ...th, textAlign: 'right' }}>Client Pays In Total</th>
                      <th style={{ ...th, textAlign: 'right' }}>Buyout Rate</th>
                      <th style={{ ...th, textAlign: 'right' }}>Shield Pays Us</th>
                      <th style={{ ...th, textAlign: 'right' }}>Shield Pays Us As % Of Debt</th>
                      <th style={{ ...th, textAlign: 'right' }}>Debt Settlement Pays On Same Debt (8%, $7,000 Minimum)</th>
                      <th style={{ ...th, textAlign: 'right' }}>Rep Commission</th>
                      <th style={{ ...th, textAlign: 'right' }}>We Keep</th>
                      <th style={{ ...th, textAlign: 'right' }}>Commission % of Payout</th>
                    </tr>
                  ) : (
                    <tr>
                      <th style={th}>Program</th><th style={th}>Enrolled Debt</th>
                      <th style={{ ...th, textAlign: 'right' }}>Client Payment</th>
                      <th style={{ ...th, textAlign: 'right' }}>Term</th>
                      <th style={{ ...th, textAlign: 'right' }}>Pmts 1–4 (each)</th>
                      <th style={{ ...th, textAlign: 'right' }}>Pmt 5+ (each)</th>
                      <th style={{ ...th, textAlign: 'right' }}>First 6</th>
                      <th style={{ ...th, textAlign: 'right' }}>First 12</th>
                      <th style={{ ...th, textAlign: 'right' }}>Full Term</th>
                      <th style={{ ...th, textAlign: 'right' }}>Rep Commission</th>
                      <th style={{ ...th, textAlign: 'right' }}>Net at 12</th>
                      <th style={{ ...th, textAlign: 'right' }}>Payments To Beat Buyout</th>
                    </tr>
                  )}
                </thead>
                <tbody>
                  {rows.map((r) => {
                    const cliff = r.min === CS.buyout.highDebtMinDebt;
                    const rowBg = cliff ? { background: T.warnBg } : undefined;
                    return oneTime ? (
                      <tr key={r.code} style={rowBg}>
                        <td style={{ ...td, fontWeight: 700 }}>{r.code}</td>
                        <td style={td}>{bandLabel(r.min, r.max)}</td>
                        <td style={tdNum}>{fmtMoney(r.payment)}</td>
                        <td style={tdNum}>{r.term}</td>
                        <td style={tdNum}>{fmtMoney(r.payment * r.term)}</td>
                        <td style={tdNum}>{Math.round(r.rate * 100)}%</td>
                        {moneyCell(r.buyout)}
                        <td style={tdNum}>{pctSpan(r.buyout, r.min, r.max)}</td>
                        <td style={tdNum}>{settleCell(r.min, r.max)}</td>
                        {moneyCell(r.commission)}
                        {moneyCell(r.buyout - r.commission, r.buyout - r.commission > 0 ? 'good' : 'bad')}
                        <td style={tdNum}>{((r.commission / r.buyout) * 100).toFixed(0)}%</td>
                      </tr>
                    ) : (
                      <tr key={r.code} style={rowBg}>
                        <td style={{ ...td, fontWeight: 700 }}>{r.code}</td>
                        <td style={td}>{bandLabel(r.min, r.max)}</td>
                        <td style={tdNum}>{fmtMoney(r.payment)}</td>
                        <td style={tdNum}>{r.term} mo</td>
                        {moneyCell(r.front)}
                        {moneyCell(r.back)}
                        {moneyCell(r.p6)}
                        {moneyCell(r.p12)}
                        {moneyCell(r.full)}
                        {moneyCell(r.commission)}
                        {moneyCell(r.p12 - r.commission, r.p12 - r.commission > 0 ? 'good' : 'bad')}
                        <td style={tdNum}>{r.breakEven == null ? 'never' : `${r.breakEven} pmts`}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {oneTime ? (
              <Callout>
                <strong>Why three programs charge $220.</strong> Programs A, B and C share the same $220 payment and differ only in how many payments the client makes: 18, 24 and 36. The client does not choose; the enrolled debt sets the program ($4,000 to $4,999 is 18 payments, $5,000 to $8,799 is 24, $8,800 to $9,999 is 36). A smaller debt finishes sooner, and more months on a larger debt keeps the payment easy to afford, which is one reason the program is easier than a settlement. The number of payments does not change our buyout, which is six months of payment in every program. It changes what the client pays in total, and it matters only if a file is on the perpetual, where the term sets how long we can be paid.
                <br /><br />The buyout is collected once, after the first payment clears (two payments on files of $20,000 or more), and replaces every later payment on that file. Files under $10,000 (programs A–C) all pay the same {fmtMoney(rows[0].buyout)}, which is why the commission is lowest there.
              </Callout>
            ) : (
              <Callout tone="warn">
                Perpetual income assumes the client keeps paying. Full Term is the ceiling if nobody cancels; the Operating Model applies a survival curve to estimate what actually arrives. “Payments To Beat Buyout” is how many payments a file must make before the perpetual total passes the one-time buyout. Commission is a one-time cost in both views.
              </Callout>
            )}
          </Panel>

          {/* 3 · Commission tiers */}
          <Panel title="3 · Rep commission tiers" subtitle="Per paid file, paid only after the first payment clears. Edit to test other tiers; the table and chart update." accent={COMM_COLOR}>
            <Row cols={4}>
              {tiers.map((t, i) => (
                <Field key={t.from} label={t.label}>
                  <NumberInput
                    value={t.amount} min={0} step={5} prefix="$"
                    onChange={(v) => setTiers((cur) => cur.map((c, j) => (j === i ? { ...c, amount: v } : c)))}
                  />
                </Field>
              ))}
            </Row>
            <Callout>
              Tiers tied to enrolled debt give a rep a reason to overstate it. Pay on the debt verified against the credit report in QC, not the number the rep typed.
            </Callout>
          </Panel>

          {/* 4 · Calculator */}
          <Panel title="4 · File and month calculator" subtitle={`Uses the ${view} view`} accent={T.brand}>
            <Row cols={3}>
              <Field label="Verified enrolled debt"><NumberInput value={debt} min={0} step={500} prefix="$" onChange={setDebt} /></Field>
              <Field label="Paid files in a month (first payment cleared)"><NumberInput value={paidFiles} min={0} step={5} onChange={setPaidFiles} /></Field>
              <Field label="Program">
                <div style={{ fontSize: 13, fontWeight: 700, color: T.ink, paddingTop: 6 }}>
                  {calc ? `${calc.prog.code} · ${bandLabel(calc.prog.min, calc.prog.max)}` : `Below the ${fmtMoney(CS.minDebt)} minimum`}
                </div>
              </Field>
            </Row>
            {calc && (
              <Row cols={4} style={{ marginTop: 12 }}>
                {[
                  { l: oneTime ? 'Shield pays per file' : 'Perpetual, first 12 payments', v: fmtMoney(calcPayout) },
                  { l: 'Rep commission per file', v: fmtMoney(calc.commission) },
                  { l: 'We keep per file', v: fmtMoney(calcNet), tone: calcNet > 0 ? T.good : T.bad },
                  { l: `Across ${fmtNum(paidFiles)} paid files`, v: fmtMoney(monthly), tone: monthly > 0 ? T.good : T.bad },
                ].map((c) => (
                  <div key={c.l} style={{ border: `1px solid ${T.line}`, borderRadius: 11, padding: '11px 13px', background: '#fff' }}>
                    <div style={{ fontSize: 9, fontWeight: 700, letterSpacing: 0.5, textTransform: 'uppercase', color: T.muted }}>{c.l}</div>
                    <div style={{ fontSize: 19, fontWeight: 800, marginTop: 5, fontFamily: T.mono, color: c.tone ?? T.ink }}>{c.v}</div>
                  </div>
                ))}
              </Row>
            )}
            <Callout>
              Before fixed costs. The $4,000-a-week Shield fee ($16,000 a month), $1,500 a month for credit reports and documents, and the insurance and Array minimum lines come out of this. Fixed costs run about $18,600 a month, so divide that by “We keep per file” to get the paid files needed to break even.
            </Callout>
          </Panel>

          <Scenarios />

          <MixProfit />

          <Advance />
          <CutImpact />

          <BigFiles />

          <Charts />

          <div style={{ fontSize: 11.5, color: T.muted, lineHeight: 1.6, padding: '4px 2px 24px' }}>
            Built from the Consumer Shield terms in the Operating Model ({CS.buyout.months}-month buyout, {Math.round(CS.buyout.standardRate * 100)}% under {fmtMoney(CS.buyout.highDebtMinDebt)}, {Math.round(CS.buyout.highDebtRate * 100)}% at {fmtMoney(CS.buyout.highDebtMinDebt)} and up, which needs two client payments; {fmtMoney(CS.servicingDeductionPerPayment)} servicing deduction per payment). This is an illustration, not Shield’s written schedule. Confirm bands, payments, rates, the $20,000 cliff and any clawback in writing with Shield Services.
          </div>
        </div>
      </ToolShell>
    </div>
  );
}
