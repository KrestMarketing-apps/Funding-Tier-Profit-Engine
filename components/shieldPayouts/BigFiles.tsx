'use client';
import React, { useState } from 'react';
import { Callout, Field, NumberInput, Panel, Row, T, fmtMoney, td, tdNum, th } from '../operatingModel/ui';
import { CS, PROGS, PAYOUT, breakEvenCancel, expectedBuyout, expectedPerpetual } from './model';
import { shield } from '../operatingModel/backends';

// Policy for the largest files. A file of $50,000 or more pays a $3,480 buyout, but
// the same file on the perpetual can pay far more if the client keeps paying.
// Whether it does depends on how many clients cancel each month, which we do not yet
// know for our files. This panel shows the trade so the decision can be made file by file.

const BIG = PROGS.filter((p) => p.min >= 30000); // H and I

export default function BigFiles() {
  const [cancel, setCancel] = useState(10);

  return (
    <Panel
      title="7 · Policy for files of $50,000 and up: buyout or revenue share"
      subtitle="Shield earns the most on the biggest files. Decide each one on the spot, against a retention number we can check."
      accent="#d97706"
    >
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              <th style={th}>Program</th>
              <th style={th}>Enrolled Debt</th>
              <th style={{ ...th, textAlign: 'right' }}>Client Payment</th>
              <th style={{ ...th, textAlign: 'right' }}>Number Of Payments</th>
              <th style={{ ...th, textAlign: 'right' }}>Client Pays In Total</th>
              <th style={{ ...th, textAlign: 'right' }}>One-Time Buyout</th>
              <th style={{ ...th, textAlign: 'right' }}>Perpetual If Nobody Cancels</th>
              <th style={{ ...th, textAlign: 'right' }}>Payments To Beat Buyout</th>
              <th style={{ ...th, textAlign: 'right' }}>Break-Even Cancel Rate</th>
            </tr>
          </thead>
          <tbody>
            {BIG.map((p) => (
              <tr key={p.code}>
                <td style={{ ...td, fontWeight: 700 }}>{p.code}</td>
                <td style={td}>{fmtMoney(p.min)}{Number.isFinite(p.max) ? ` to ${fmtMoney(Math.floor(p.max))}` : ' and up'}</td>
                <td style={tdNum}>{fmtMoney(p.payment)}</td>
                <td style={tdNum}>{p.term}</td>
                <td style={tdNum}>{fmtMoney(p.payment * p.term)}</td>
                <td style={tdNum}>{fmtMoney(PAYOUT[PROGS.indexOf(p)])}</td>
                <td style={tdNum}>{fmtMoney(shield.perpetualFullTerm(p.min, CS))}</td>
                <td style={tdNum}>{shield.breakEvenPayments(p.min, CS) ?? 'never'}</td>
                <td style={{ ...tdNum, fontWeight: 700 }}>{(breakEvenCancel(p.min) * 100).toFixed(1)}% a month</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Callout>
        <strong>Reading it.</strong> On the perpetual we are paid 100% of (payment − $40) on payments 1 to 4, then 35% until the program ends. The buyout is paid once, and on a file of $20,000 or more only after two client payments clear. A $50,000 file on the perpetual earns more than the buyout once the client makes 10 payments. In expected terms, the perpetual wins if fewer than about {(breakEvenCancel(50000) * 100).toFixed(0)}% of clients cancel each month, and the buyout wins if more do. Month one on the perpetual still pays $580 on a $50,000 file, which covers the rep commission, so it does not create a cash problem.
      </Callout>

      <Row cols={3} style={{ marginTop: 12 }}>
        <Field label="Monthly cancellation rate after the first payment" hint="Our model default is 15%. We have no measured figure yet.">
          <NumberInput value={cancel} min={0} max={50} step={1} suffix="%" onChange={setCancel} />
        </Field>
      </Row>
      <div style={{ overflowX: 'auto', marginTop: 8 }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              <th style={th}>At {cancel}% cancelling a month</th>
              {BIG.map((p) => <th key={p.code} style={{ ...th, textAlign: 'right' }}>Program {p.code}</th>)}
            </tr>
          </thead>
          <tbody>
            <tr>
              <td style={td}>Expected buyout (needs two payments)</td>
              {BIG.map((p) => <td key={p.code} style={tdNum}>{fmtMoney(expectedBuyout(p.min, cancel / 100))}</td>)}
            </tr>
            <tr>
              <td style={td}>Expected perpetual</td>
              {BIG.map((p) => <td key={p.code} style={tdNum}>{fmtMoney(expectedPerpetual(p.min, cancel / 100))}</td>)}
            </tr>
            <tr>
              <td style={{ ...td, fontWeight: 800 }}>Better choice</td>
              {BIG.map((p) => {
                const perp = expectedPerpetual(p.min, cancel / 100) > expectedBuyout(p.min, cancel / 100);
                return <td key={p.code} style={{ ...tdNum, fontWeight: 800, color: perp ? T.good : T.warn }}>{perp ? 'Perpetual' : 'Buyout'}</td>;
              })}
            </tr>
          </tbody>
        </table>
      </div>

      <div style={{ marginTop: 16, fontSize: 12.5, fontWeight: 700, color: T.ink }}>Proposed policy</div>
      <ul style={{ margin: '6px 0 0 18px', padding: 0, fontSize: 12, lineHeight: 1.7, color: T.body }}>
        <li><strong>Default is the buyout on every file.</strong> It pays now and funds the fixed costs, which is the point of this option.</li>
        <li><strong>A file of $50,000 or more is held for a decision</strong> before it is submitted. After QC has checked the debt against the credit report, Nathan elects buyout or revenue share on that file.</li>
        <li><strong>Elect revenue share only when retention supports it.</strong> That means Shield&rsquo;s own cancellation data for the band is under the break-even rate above, and the file&rsquo;s client can afford the payment.</li>
        <li><strong>The rep is paid the same either way.</strong> Commission is on the cleared first payment, so the rep never sees or cares which election was made.</li>
        <li><strong>Move the line down only with data.</strong> At $30,000 to $49,999 the same trade holds (break-even is the same cancel rate), but the dollars are smaller. Revisit after 90 days of results.</li>
      </ul>
      <div style={{ marginTop: 10, fontSize: 11, color: T.muted, lineHeight: 1.6 }}>
        To confirm with Shield: whether the election is made per file at enrollment and whether it can be changed after, the cancellation rate by band for our files, and whether a revenue-share file carries any clawback or minimum. Expected perpetual assumes the same share of clients cancels every month after the first payment. Estimates, not Shield&rsquo;s written schedule.
      </div>
    </Panel>
  );
}
