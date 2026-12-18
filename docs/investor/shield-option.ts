/** Optional Shield Services scenario for the investor package (Dec 2026): four reps, 60% first-payment clear in every case. */
import { SCENARIOS, compute } from '../../components/shieldPayouts/model';
const FIRST_PAY = 0.6;
const out = SCENARIOS.map((s) => {
  const r: any = compute({ reps: 4, enrollPerRepWeek: s.enrollPerRepWeek, clearRate: FIRST_PAY, mix: s.mix, productivity: 1, cutShare: 0 });
  return { name: s.name, files: r.paidMonth, revenue: r.revenue, repPay: r.repPay, fixed: r.fixed, profit: r.profit, firstMonthCash: r.firstMonthCash, payoutPerFile: r.payoutPerFile };
});
require('fs').writeFileSync(__dirname + '/shield-option.json', JSON.stringify({ firstPay: FIRST_PAY, reps: 4, scenarios: out }));
console.log(out);
