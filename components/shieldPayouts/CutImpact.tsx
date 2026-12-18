'use client';
import { useState } from 'react';
import { CUT_AMOUNT, CUT_MIN_PAYMENT, CS, PAYOUT, PROGS, cutPayout } from './model';
import { Field, NumberInput, Panel, T, fmtMoney } from '../operatingModel/ui';

// What happens to the Shield buyout when a client payment is adjusted down.
// Assumes every file is bought out (no revenue share on any file).
export default function CutImpact() {
  const [amt, setAmt] = useState(CUT_AMOUNT);
  const th: React.CSSProperties = { textAlign: 'right', padding: '6px 8px', fontSize: 10.5, color: T.muted, textTransform: 'uppercase', letterSpacing: 0.4, borderBottom: `1px solid ${T.line}` };
  const td: React.CSSProperties = { textAlign: 'right', padding: '6px 8px', fontSize: 12.5, borderBottom: `1px solid ${T.line}`, fontVariantNumeric: 'tabular-nums' };
  return (
    <Panel
      title="Payment Cut: What A Lower Client Payment Does To The Buyout"
      subtitle={`Client payments of $${CUT_MIN_PAYMENT} or more may be adjusted down. Every file here is assumed bought out. The buyout is (payment − $${CS.servicingDeductionPerPayment}) × ${CS.buyout.months} × rate, so a lower payment lowers it.`}
      accent="#d97706"
    >
      <Field label="Amount the payment drops ($)">
        <NumberInput value={amt} min={0} max={270} step={10} prefix="$" onChange={setAmt} />
      </Field>
      <div style={{ overflowX: 'auto', marginTop: 10 }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead><tr>
            <th style={{ ...th, textAlign: 'left' }}>Program</th><th style={{ ...th, textAlign: 'left' }}>Enrolled debt</th>
            <th style={th}>Client payment</th><th style={th}>Payment if cut</th><th style={th}>Buyout now</th><th style={th}>Buyout if cut</th>
            <th style={th}>Lost per file</th><th style={th}>Share lost</th><th style={th}>Client pays less in total</th>
          </tr></thead>
          <tbody>
            {PROGS.map((p, i) => {
              const ok = p.payment >= CUT_MIN_PAYMENT;
              const now = PAYOUT[i], cut = cutPayout(i, amt);
              return (
                <tr key={p.code}>
                  <td style={{ ...td, textAlign: 'left', fontWeight: 700 }}>{p.code}</td>
                  <td style={{ ...td, textAlign: 'left' }}>{fmtMoney(p.min)}{Number.isFinite(p.max) ? ` to ${fmtMoney(Math.floor(p.max))}` : ' and up'}</td>
                  <td style={td}>{fmtMoney(p.payment)}</td>
                  <td style={td}>{ok ? fmtMoney(p.payment - amt) : 'Not eligible'}</td>
                  <td style={td}>{fmtMoney(now)}</td>
                  <td style={td}>{fmtMoney(cut)}</td>
                  <td style={{ ...td, color: ok ? T.bad : T.faint }}>{ok ? `-${fmtMoney(now - cut)}` : '—'}</td>
                  <td style={td}>{ok && now > 0 ? `${((now - cut) / now * 100).toFixed(1)}%` : '—'}</td>
                  <td style={td}>{ok ? fmtMoney(amt * p.term) : '—'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div style={{ fontSize: 11.5, color: T.muted, marginTop: 8, lineHeight: 1.5 }}>
        Programs A to C are $220 and cannot be cut. At a $50 cut the buyout falls $195 on D and E (the 65% rate) and $300 on F to I (the 100% rate). Shield&rsquo;s fee and our rep pay do not change, so the loss comes straight out of Funding Tier profit. The client also pays $50 less every month for the whole term.</div>
    </Panel>
  );
}
