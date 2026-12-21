/** Optional Shield Services scenario for the investor package (Dec 2026): four reps, each scenario at its own first-payment clear rate. */
import { SCENARIOS, compute } from '../../components/shieldPayouts/model';
const out = SCENARIOS.map((s) => {
  const r: any = compute({ reps: 4, enrollPerRepWeek: s.enrollPerRepWeek, clearRate: s.clearRate, mix: s.mix, productivity: 1, cutShare: 0 });
  return { name: s.name, clear: s.clearRate, perRepWeek: s.enrollPerRepWeek, files: r.paidMonth, revenue: r.revenue, repPay: r.repPay, fixed: r.fixed, profit: r.profit, firstMonthCash: r.firstMonthCash, payoutPerFile: r.payoutPerFile };
});
require('fs').writeFileSync(__dirname + '/shield-option.json', JSON.stringify({ reps: 4, scenarios: out }));
console.log(out);
