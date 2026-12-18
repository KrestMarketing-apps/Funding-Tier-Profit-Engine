'use client';
import React from 'react';
import { Callout, Panel, T, fmtMoney, td, tdNum, th } from '../operatingModel/ui';
import { PROGS, advanceRow } from './model';

const pc = (n: number, d = 1) => (n * 100).toFixed(d) + '%';

export default function Advance() {
  return (
    <Panel
      title="9 · Buyout versus revenue share: what the lump sum pays us up front"
      subtitle="Total the client pays if they finish the program, what each option pays as a share of it, and how far ahead the buyout pays us."
      accent="#0b7d6e"
    >
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              {['Program', 'Enrolled debt', 'Client pays in total', 'Buyout to us', 'Buyout as % of total', 'Buyout in months of full pay', 'Revenue share, full program', 'Revenue share as % of total', 'Buyout as % of revenue share', 'Revenue share reaches buyout at payment', 'Months paid ahead', 'Days paid ahead', 'Program length (days)'].map((h, i) => (
                <th key={h} style={{ ...th, textAlign: i <= 1 ? 'left' : 'right' }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {PROGS.map((p, i) => {
              const a = advanceRow(i);
              return (
                <tr key={p.code}>
                  <td style={{ ...td, fontWeight: 700 }}>{p.code}</td>
                  <td style={td}>{fmtMoney(p.min)}{Number.isFinite(p.max) ? ` to ${fmtMoney(Math.floor(p.max))}` : ' and up'}</td>
                  <td style={tdNum}>{fmtMoney(a.total)}</td>
                  <td style={{ ...tdNum, fontWeight: 700 }}>{fmtMoney(a.buy)}</td>
                  <td style={tdNum}>{pc(a.buyPctTotal)}</td>
                  <td style={tdNum}>{a.monthsOfFullPay.toFixed(1)}</td>
                  <td style={tdNum}>{fmtMoney(a.perp)}</td>
                  <td style={tdNum}>{pc(a.perpPctTotal)}</td>
                  <td style={tdNum}>{pc(a.buyPctPerp, 0)}</td>
                  <td style={tdNum}>{a.n ?? 'never'}</td>
                  <td style={{ ...tdNum, fontWeight: 700 }}>{a.monthsAhead ?? 'n/a'}</td>
                  <td style={{ ...tdNum, fontWeight: 700 }}>{a.daysAhead ?? 'n/a'}</td>
                  <td style={tdNum}>{a.termDays}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <Callout>
        <strong>Reading it.</strong> Revenue share pays 100% of (payment − $40) on payments 1 to 4, then 35% to the end of the program, and only while the client keeps paying. &ldquo;Months paid ahead&rdquo; is how long a revenue-share file takes after the first payment to pay the same dollars the buyout pays at once (30.4 days a month). Under $20,000 the lump is paid about 3 months (91 days) ahead. At $20,000 and up it is about 9 months (274 days) ahead. The buyout is worth 15% of what the client pays at $20,000 and up, and 9% to 18% under it; revenue share is worth 35% to 40% if the client finishes. The gap is the price of cash now and no cancellation risk.
      </Callout>
      <div style={{ fontSize: 11, color: T.muted, lineHeight: 1.6, marginTop: 6 }}>Full program assumes the client completes every payment. Estimates, not Shield&rsquo;s written schedule.</div>
    </Panel>
  );
}
