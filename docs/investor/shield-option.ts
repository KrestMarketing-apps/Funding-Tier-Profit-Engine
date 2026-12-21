/** Optional Shield Services scenario for the investor package (Dec 2026): four reps, each scenario at its own first-payment clear rate. */
import { SCENARIOS, compute, PROGS, PAYOUT, CS, advanceRow } from '../../components/shieldPayouts/model';
const out = SCENARIOS.map((s) => {
  const r: any = compute({ reps: 4, enrollPerRepWeek: s.enrollPerRepWeek, clearRate: s.clearRate, mix: s.mix, productivity: 1, cutShare: 0 });
  return { name: s.name, clear: s.clearRate, perRepWeek: s.enrollPerRepWeek, files: r.paidMonth, revenue: r.revenue, repPay: r.repPay, fixed: r.fixed, profit: r.profit, firstMonthCash: r.firstMonthCash, payoutPerFile: r.payoutPerFile };
});
require('fs').writeFileSync(__dirname + '/shield-option.json', JSON.stringify({ reps: 4, scenarios: out, buyout: { admin: CS.servicingDeductionPerPayment, std: CS.buyout.standardRate, high: CS.buyout.highDebtRate, highMin: CS.buyout.highDebtMinDebt, months: CS.buyout.months },
  programs: PROGS.map((p: any, i: number) => ({ min: p.min, max: Number.isFinite(p.max) ? p.max : null, payment: p.payment, term: p.term, buyout: PAYOUT[i], perp: advanceRow(i).perp, catchUp: advanceRow(i).n })) }));
console.log(out);
