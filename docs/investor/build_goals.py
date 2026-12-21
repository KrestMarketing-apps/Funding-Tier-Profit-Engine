"""One-page goals sheet for the daily 10-minute check-in (asked for by Paul)."""
from pkg_common import *
S1S = sc('S1', 'SAFE'); S1T = sc('S1', 'TARGET'); S1P = sc('S1', 'POSSIBLE')
import json
from pkg_common import HERE
PD = json.load(open(HERE + '/plan-d.json'))
def _pd(k): return next(r for r in PD['results'] if r['key'] == k)
AVG, EXC, LOS, CUT, Z2, NON = [_pd(k) for k in ('average', 'exceptional', 'losing', 'cutoff', 'zero2', 'none')]
PC = PD['costs']; FIXED = PC['steadyFixedWithBackOffice']; res = 6 * FIXED; seat1 = PC['feeMonthly'] / 4 + PC['services'] / 4
def used_up(r): return next((m['mo'] for m in r['months'] if m['bank'] < 0), None)
doc = 'Goals One-Pager'; T = 1

def goal(n, title, big, smalls, help_, color):
    return (f'<div class="card" style="--c:{color};padding:6px 10px"><h3 style="display:flex;gap:8px;align-items:center"><span class="tag" style="background:{color};color:#fff;font-size:7.5pt;padding:1px 7px">{n}</span>{title}</h3>'
            f'<div class="sub" style="font-size:7.8pt;color:var(--ink);margin:3px 0 4px"><b>Big goal:</b> {big}</div>'
            f'<div style="display:grid;grid-template-columns:3fr 2fr;gap:8px"><div><div class="mini" style="font-weight:700;color:var(--teal2);text-transform:uppercase;letter-spacing:.5px;margin-bottom:1px">Smaller goals that get us there</div>{ul(smalls, "ck")}</div>'
            f'<div><div class="mini" style="font-weight:700;color:var(--navy2);text-transform:uppercase;letter-spacing:.5px;margin-bottom:1px">Where Paul can help</div>{ul(help_, "b sm")}</div></div></div>')

body = (
 '<div class="cols c2" style="gap:8px">' +
 goal('1', 'Close And Launch (Weeks 0–2)', 'Capital in, Shield terms in writing, four Shield-supplied representatives on the phones.',
      ['Term sheet agreed; counsel drafting MIPA + operating agreement', 'Operating + high-yield accounts open, both signers, dual control >$10k', 'Shield terms signed: $1,000 per rep per week, payouts, phone minutes', 'Shield script certified for each rep', 'Investor dashboard, model and Company bank account view live'],
      ['Confirm the closing date and funding', 'Bring the accountant; sign NDAs', 'Review Shield\'s agreement with Nathan', 'Be a second set of eyes on the first 10 QC\'d calls'], 'var(--teal)') +
 goal('2', 'Prove The Numbers (Months 1–3)', f'Ramp 60% → 85% → 100% of Shield\'s estimated volume; measure the clear rate. Reserve {M(res)}, met only if results reach the Average case. With no enrollments the $100,000 is gone by month {used_up(NON)}.',
      ['1–2 week trial: each representative ≥1 deal per 8 hours by day 10; QC ≥80', 'Enrollments per rep per week vs Shield\'s 5.25 to 6.25 estimate', 'First-payment clear rate by representative', 'Month-1 → month-2 revenue {0} → {1} (Average case, not guaranteed)'.format(M(AVG['months'][0]['rev']), M(AVG['months'][1]['rev'])), 'Weekly review against the cash runway'],
      ['Daily 10-minute check-in on the dashboard', 'Vendor sourcing: a second transfer vendor shortlisted', 'Watch the Company bank account vs reserve line with Nathan', 'Flag anything that looks like false hope'], 'var(--blue)') +
 goal('3', 'Pay Paul Back And Open The Mix (Months 3–8)', f'Capital returned ahead of the 70/30 split; all four programs live (validation, settlement, resolution, tax); mail test approved; team lead hired.',
      ['Distributions start the month the reserve is met (draw, then 100% to Paul)', 'Mix opens to 33/40/27 from month 4; election rule set from measured cancellation', f'4th closer when seats ≥90% busy 2 months and Company bank account ≥ {M(res + 3 * seat1)}', f'Team lead at the 4th closer (Company bank account ≥ {M(res + 3 * 4500)})', f'Tier 1 mail test ($12k/mo) when Company bank account ≥ {M(res + 24000)}; cost per file ≤ $543'],
      ['Approve both-member items fast (lead hire, mail test)', 'Help recruit the team lead and vet Plan D US closers', 'Review the monthly waterfall with the CPA', 'Confirm Array / TransUnion terms and compliance vendors'], 'var(--purple)') +
 goal('4', 'Compound (Months 9–24)', f'Steady month {M(AVG["steadyNet"])} Average, {M(EXC["steadyNet"])} Exceptional, {M(CUT["steadyNet"])} at Shield\'s low estimate. Estimates, not forecasts.',
      ['First-payment clear rate improved through QC, service and partner oversight', 'Enrollments per rep per week tracked against Shield\'s estimate', 'Tax resolution attached from month 6; measured attach rate', 'Mail + social only after the reserve target, at 25% of volume, never above 50%'],
      ['Operating role if you want one (vendors, finance, partners)', 'Quarterly review: election rule, partner scorecards', 'Back-end servicing evaluated together as a separate financing', 'Keep the reserve and proceeds in the high-yield account'], 'var(--navy)') +
 '</div>' +
 st('The Daily 10-Minute Check-In', 'same four questions every day · dashboard open · 8 AM Pacific') +
 '<div class="cols c4" style="gap:8px">' +
 ''.join(f'<div class="callout" style="padding:5px 9px"><b>{q}</b><div class="mini">{a}</div></div>' for q, a in [
   ('1. Calls and deals yesterday?', 'Calls taken, qualified, enrolled — by representative; vs Shield\'s estimate'),
   ('2. Money in, money out?', 'First-pay clears, remittances, Company bank account vs reserve, A/R due'),
   ('3. Anything red?', 'QC flags, vendor quality, a closer under pace, a rule in red on the dashboard'),
   ('4. What is Paul doing today?', 'One item from the "where Paul can help" column — agreed, then done')]) + '</div>')

P = [page('For Paul · Goals', 'Goals, Smaller Goals, And Where You Can Help',
          'One page for the daily 10-minute meeting. Four big goals in order; the smaller goals that get us to each; and what Paul can pick up. Numbers are estimates for Plan A (four Shield-supplied representatives), not forecasts or guarantees.', body, doc, 1, T,
          where='Playbook §2 (rhythm) and §6 (dollar rules) · dashboard on ai.fundingtier.com')]
write('goals.html', 'Funding Tier — Goals One-Pager', P)
print('goals pages', len(P))
