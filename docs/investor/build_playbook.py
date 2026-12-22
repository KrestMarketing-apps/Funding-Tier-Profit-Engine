import json
from pkg_common import *
DE = json.load(open(HERE + '/deal-economics.json'))
S1S, S1T, S2S = sc('S1', 'SAFE'), sc('S1', 'TARGET'), sc('S2', 'SAFE')
cpd = SLIDE['cases']['SAFE']['costPerDeal']; c15 = CURVES['15000']
seat1, seat2 = S1S['seatCost'], S2S['seatCost']
PD = json.load(open(HERE + '/plan-d.json'))
def _pd(k): return next(r for r in PD['results'] if r['key'] == k)
AVG, EXC, LOS, CUT, Z2, Z1, NON = [_pd(k) for k in ('average', 'exceptional', 'losing', 'cutoff', 'zero2', 'zero1', 'none')]
PC = PD['costs']; FIXED = PC['steadyFixedWithBackOffice']; RES = 6 * FIXED; res = RES
SHIELD_SEAT = PC['feeMonthly'] / 4 + PC['services'] / 4
def used_up(r): return next((m['mo'] for m in r['months'] if m['bank'] < 0), None)
doc = 'Operating Playbook · Exhibit D'; T = 10; P = []

P.append(cover('Operating Playbook', 'Exhibit D — Internal. Who does what, every day, week and month; how the launch runs; how closers are tried, trained and paid; how marketing is tested; how money is counted and distributed; and the rules that trigger every hire, invest or hold decision.',
 [('For', 'Nathan Pottish and Paul Dillenback'), ('Prepared by', 'Nathan Pottish, Manager'), ('Date', DATE), ('Version', '3.0 — Shield strategic partner launch, KPI bonus, dollar thresholds, TCPA operations'), ('System', 'ai.fundingtier.com · app.krestmarketing.com'), ('Companion documents', 'Investment Proposal · Term Sheet (A) · Business Plan (B) · Compensation Schedule (C)')],
 'Internal operating document for the members of Funding Tier LLC. Not for distribution outside the Company. Figures are outputs of the operating model on stated assumptions and are re-run monthly with actuals.'))

# 1 Roles
P.append(page('Playbook · 1', 'Roles — Operator, Investor, Lead, Closers',
 'Everyone knows what is theirs. The operator runs the floor and the system; the investor is a full partner with a seat in operations whenever both agree; the lead arrives at the 4th closer.',
 '<div class="cols c4">' +
 ''.join(f'<div class="card" style="--c:{c}"><h3>{t}</h3><div class="sub">{s}</div>{ul(b, "b sm")}</div>' for t, s, b, c in [
  ('Operator — Nathan', 'Manager; closes daily', ['Closes files alongside the team', 'Trains and monitors up to 3 closers; hires within the roster plan', 'Transfer vendors, partner relationships, compliance', 'Initial role includes CTO and CMO duties: owns the system; publishes the daily briefing, weekly recap, monthly review', 'Marketing within budget (+25% flex); methods and technology change as needed to hit KPIs'], 'var(--teal)'),
  ('Investor — Paul', 'Member; may operate by agreement', ['Full information rights: dashboards, Company bank account view, model, P&amp;L by the 15th', 'Co-signer; one of two approvals above $10,000; one of two votes on both-member actions', 'Brings accounting (now) and HR (when US W-2 hires start)', 'May take an operating role — vendors, hiring, finance, partners — scoped in writing'], 'var(--navy)'),
  ('Team lead', 'Added at the 4th closer', ['US W-2, $22–$26 / hr + 0.1–0.25% override on team volume', 'Daily huddle, QC review within 24 hours, vendor disputes weekly', 'One lead per 5–6 closers', 'Frees the operator for enrollments and partners'], 'var(--purple)'),
  ('Closers', 'Shield-supplied reps (A, initial set-up) · Egypt BPO (B) · BPO (C) · US W-2 (D)', ['8-hour shifts inside the operating window', 'Qualify fast: income verification on every file', 'One program for 90 days (Shield), then all four', 'Offshore: $12 / hr + 3–6% KPI bonus · US: draw + commission (Exhibit C) · Plan A: $1,000 / rep / week to Shield, commission on paid files (estimate as of Dec 21, 2026; no signed terms yet)'], 'var(--blue)')]) + '</div>' +
 st('Hours Of Operation') + '<div class="cols c3">' + ul(['<b>Shield unit (Plan A): 9:00 AM – 5:00 PM Eastern (6:00 AM – 2:00 PM Pacific)</b>', '<b>West Coast unit, to start: Mon–Fri 9:00 AM – 6:00 PM Pacific; Saturday 9:00 AM – 3:00 PM Pacific</b>', '<b>Later: Mon–Fri 6:00 AM – 6:00 PM Pacific</b> as the unit expands'], 'b sm') + ul(['Closers clock in only inside the window (system-enforced)', 'Hours confirmed with Shield in writing'], 'b sm') + ul(['Shield-unit hours are confirmed with Shield in writing', 'Later remote hires chosen by US time zone to extend coverage', 'After-hours inbound → AI receptionist → next-shift callback', 'Before a first payment: call within 24 hours of enrollment and two to three times before the draft'], 'b sm') + '</div>', doc, 2, T))

# 2 Rhythm
P.append(page('Playbook · 2', 'The Operating Rhythm',
 'Daily briefing, weekly recap, monthly KPI review. The AI-powered dashboard reports what to continue, cut or improve; both members see the same screen.',
 table([('Cadence', ''), ('What happens', ''), ('Who', ''), ('Where', '')], [
  ['<b>Daily briefing (8 AM)</b>', 'Yesterday: calls received, qualified, enrolled by source and closer; first-pay clears; QC flags; Company bank account balance and A/R. Today: staffed seats, transfer order, any hold.', 'Operator posts; investor reads', 'Shared channel; dashboard → Daily'],
  ['<b>Daily huddle (15 min)</b>', 'Yesterday\'s files, today\'s focus, one coaching point; QC flags reviewed with the closer', 'Operator (lead when added) + closers', 'Video'],
  ['<b>Weekly recap (Friday)</b>', 'Per-closer KPIs: close, first-pay, QC score, hours, bonus-to-date. Vendor quality by buffer; disputes filed. Cost per enrolled file by source. Continue / cut / improve list from the dashboard.', 'Operator; both members review', 'Dashboard → Weekly; recap posted'],
  ['<b>Monthly close (days 1–15)</b>', 'Days 1–5 reconcile remittances to deals · 5–8 commission run and offshore bonus · 8–10 member approval of payroll and commission batch · 10–15 CPA posts P&amp;L, Company bank account vs reserve, K-1 estimate', 'Operator, CPA, both members', 'Pay engine; accounting'],
  ['<b>Monthly KPI review (the 15th)</b>', 'P&amp;L; waterfall calculation; measured close / first-pay / cancellation vs plan; model re-run with actuals; election rule check; <b>hire / invest / hold decision minuted</b>', 'Both members', 'Dashboard → Monthly; minutes in the system'],
  ['<b>Quarterly</b>', 'Review meeting; tax distributions; Manager bonus (after payback); partner performance review', 'Both members, CPA', ''],
 ], 'sm', ['1.5in', '4.6in', '1.6in', '1.6in']) +
 '<div class="cols c2">' + '<div>' + st('What The Dashboard Shows Every Morning') + ul(['Green / amber / red on every decision rule (§6) against the Company bank account and A/R', 'Cost per enrolled file by source vs target', 'First-pay and cancellation by cohort, by closer, by partner', 'Seats busy vs the 25% / 50% marketing share rule'], 'b sm') + '</div>' +
 '<div>' + st('Minutes That Matter') + ul(['Every monthly hire / invest / hold decision, with the numbers it rested on', 'Every both-member action (Term Sheet) and every dual-control approval over $10,000', 'Every election-rule change, 25 points at a time'], 'b sm') + '</div></div>', doc, 3, T))

# 3 90-day launch
P.append(shield_page('Playbook · 2A', doc, 4, T))
P.append(page('Playbook · 3', 'The 90-Day Launch',
 'Initial set-up (an estimate; no priced agreement has been received from Shield Services): four Shield-supplied representatives selling Consumer Shield programs, with Shield supplying the calls. One program, one script, one partner; buyouts are paid after the first client payment clears. Nothing here is a guarantee of volume or revenue.',
 '<div class="cols c3">' +
 '<div class="card" style="--c:var(--teal)"><h3>Week 0 — Close and set up</h3>' + ul(['Accounts opened: operating + high-yield reserve, both members as signers, dual control above $10,000', 'Investor access live: dashboards, model, Company bank account view', 'Shield Services terms agreed in writing first: weekly fee, payout schedule, phone minutes, replacement and exit terms', 'Shield script, SOP and certification assigned to each representative'], 'ck') + '</div>' +
 '<div class="card" style="--c:var(--blue)"><h3>Weeks 1–2 — Trial</h3>' + ul(['Plan for a ramp: month 1 at 60% of full productivity, month 2 at 85% — adjustments, refinement and extra training are expected, not a failure', 'Day 1–2: certification on the Shield script, router and income verification', 'Day 3+: live calls; operator listens to every closer\'s first 10 calls', 'QC on 100% of enrollment calls; coaching daily', 'Pass: ≥ 1 deal per 8 hours by day 10 and QC score ≥ 80', 'Fail: Shield replaces the representative; Plan B / C / D only if Shield cannot supply or terms are not agreed'], 'ck') + '</div>' +
 '<div class="card" style="--c:var(--purple)"><h3>Weeks 3–13 — Run and measure</h3>' + ul(['Close rate and first-payment rate reviewed weekly; disputes filed Friday', '80% buyout / 20% perpetual on validation files (cash first; the perpetual fifth is the measured sample)', 'Month 2 at the earliest: first payouts, if files enroll and first payments clear', 'Measured first-pay and month-2 data replace placeholders', f'Reserve target {M(res)} is built from profit and is met only if results reach the Average case (month {AVG["reserveMet"]}); it is not met in weaker cases'], 'ck') + '</div></div>' +
 '<div class="cols c2">' +
 '<div>' + st('Training Closers To Qualify Fast') + ul([
   '<b>Income verification is the payment-propensity test.</b> Employer, pay frequency, next pay date; payment set after the pay date',
   '<b>Higher stated debt loads</b> get a two-question check in the first 3 minutes: total unsecured balance and current monthly minimums — if the numbers do not hold together, disqualify kindly and move on',
   'Router shows the program and payout once debt, state and account types are entered; no quote before the router',
   'Required disclosures read in full; QC scores comprehension, not just completion'], 'b sm') + '</div>' +
 '<div>' + st('Launch Numbers — Plan A Average Case (Estimate)') +
 table([('', ''), ('Month 1', 'n'), ('Month 2', 'n'), ('Month 3', 'n')], [
  ['Enrolled', N(AVG['months'][0]['enrolled']), N(AVG['months'][1]['enrolled']), N(AVG['months'][2]['enrolled'])],
  ['Revenue', M(AVG['months'][0]['rev']), M(AVG['months'][1]['rev']), M(AVG['months'][2]['rev'])],
  ['Net', M(AVG['months'][0]['net']), M(AVG['months'][1]['net']), M(AVG['months'][2]['net'])],
  ['Company bank account', M(AVG['months'][0]['bank']), M(AVG['months'][1]['bank']), M(AVG['months'][2]['bank'])],
  ['Bank if nothing enrolls', M(NON['months'][0]['bank']), M(NON['months'][1]['bank']), M(NON['months'][2]['bank'])],
 ], 'sm', ['1.2in', '1in', '1in', '1in']) + '</div></div>', doc, 4, T, where='Business Plan §13 · Growth Plan → Month by Month'))

# 4 Floor, pay, bonus
P.append(page('Playbook · 4', 'The Sales Floor, File Quality And Closer Pay',
 'What a closer does all day, what makes a file count, and how each kind of closer is paid — including the offshore KPI bonus.',
 '<div class="cols c3">' +
 '<div>' + st('A Qualified File') + ul(['Unsecured debt above the program floor; state allowed for the program', 'Income verified; payment date set against the pay cycle', 'No active bankruptcy; no unexplained NSF pattern', 'Agreement signed; first-draft date set; opportunity created with the campaign code', 'QC score ≥ 80 or reviewed before the first draft'], 'ck') +
 st('Call QC') + ul(['Every enrollment call transcribed and scored (pressure, confusion, inability to pay, disclosures)', 'Flags reviewed by the operator / lead within 24 hours, before the draft', 'Scores feed the weekly recap and the offshore bonus'], 'b sm') + '</div>' +
 '<div>' + st('Offshore / BPO KPI Bonus — How It Is Earned') +
 table([('KPI', ''), ('Weight', 'n'), ('Target', '')], [
  ['First-pay rate on the closer\'s files (deal quality)', '40%', '≥ 60% safe · ≥ 70% target'],
  ['Hours worked and schedule adherence', '20%', '≥ 95% of scheduled hours'],
  ['QC score (attentiveness, disclosures)', '25%', 'Average ≥ 85'],
  ['Deals per 8 hours', '15%', '≥ 1.25'],
 ], 'sm', ['2.2in', '0.6in', '1.3in']) + ul([
   '<b>Goal: 3–6% of monthly hourly pay</b> ($62–$125 on $2,080); plan default 4.5%',
   'Paid as a flat % of the revenue the closer generated, scaled by the KPI score; nothing under 70% of targets',
   'Computed by the pay engine with the monthly commission run; shown on My Deals &amp; Pay'], 'b sm') + '</div>' +
 '<div>' + st('US W-2 Closer Pay (Plan D)') + ul([
   'Draw at or above the state minimum wage for every hour (Business Plan §9); HR provider engaged at the first hire',
   'Commission per file when it reaches its payout month and survives: validation $450 per first paid file; settlement 0.75–1.25% of enrolled debt; resolution $275–$400',
   'Daily-deal bonus $50 / deal at 3+ per day, $75 at 5+; ramp: first 3 months paid at deal-month 3',
   '30-day trial: ≥ 1 deal per 8 hours by day 15, first-pay within 5 points of the floor'], 'b sm') +
 st('Owner-Operator') + ul(['No commission, SPIFF or bonus on his own files; paid by draw and performance bonus under the distribution agreement'], 'b sm') + '</div></div>', doc, 5, T, where='Exhibit C · Business Plan §8'))

# 5 Marketing test protocol
P.append(page('Playbook · 5', 'Marketing — Test Protocol And The Mix Rule',
 'Transfers are the base. Mail and social are added to replace 25% of transfer volume with larger-debt files once the reserve is met, and never exceed 50% of occupancy.',
 '<div class="cols c2">' +
 '<div>' + st('Before Any Test') + ul([f'Reserve target {M(res)} met <b>and</b> Company bank account ≥ reserve + 2 months of the test budget', 'Seats have room: occupancy under 95% or a closer added for the inbound', 'List pre-scrubbed (vendor or internal) against DNC and Blacklist Alliance; consent language attorney-reviewed', 'Tracking number and campaign code per drop; source stamped on every contact in app.krestmarketing.com'], 'ck') +
 st('Tier 1 Tests') +
 table([('Channel', ''), ('Budget / mo', 'n'), ('Target cost per file', 'n'), ('Minimum run', '')], [
  ['Direct mail, TransUnion $25k+ prescreen', '$12,000', M(cpd['mail']), '2 drops, 2 months'],
  ['Paid social, retargeting mailed ZIPs', '$4,000', M(cpd['social']), '2 months'],
  ['Own data: dialing / SMS / RVM on coreg data', '$3,000', M(cpd['transfer'] * 2), '1 month'],
 ], 'sm', ['2.2in', '0.9in', '1.1in', '1in']) + '</div>' +
 '<div>' + st('Scale, Hold Or Cut') + ol([
   '<b>Scale</b> after 2 consecutive months at or under the target cost per enrolled file <b>and</b> first-pay within 5 points of transfers — raise the budget 50% at a time',
   '<b>Hold</b> when cost per file is within 25% of target — fix creative, list or script, re-test one month',
   '<b>Cut</b> after 2 months 25% over target, or first-pay 10 points under transfers — stop immediately, keep the learning']) +
 st('The Mix Rule') + ul(['<b>Target:</b> mail + social = 25% of monthly deals once the reserve is met', '<b>Cap:</b> never above 50% of occupancy or inbound volume — inbound arrives in bursts; transfers are bought by the hour', 'The dashboard shows the share daily; the model warns when a plan breaches 50%', 'Average debt by channel is reported monthly against the sliding scale (Business Plan §12): mail needs ~$20k, social ~$25k'], 'b sm') +
 st('Transfer Vendor Management') + ul(['Standard election $14 / 2-minute buffer; mix changed only on measured close rate by buffer', 'Coached or suspicious transfers tagged on the call and disputed every Friday', 'Second vendor added at stage 3; no vendor above 70% of volume'], 'b sm') + '</div></div>', doc, 6, T, where='Growth Marketing Budget Plan (project) · Growth Plan → Methods'))

# 6 Money: close, waterfall, decision rules
P.append(page('Playbook · 6', 'Money — Monthly Close, Waterfall And Decision Rules',
 'How cash is counted, in what order it moves, and the dollar thresholds that decide every hire, test and distribution.',
 '<div class="cols c2">' +
 '<div>' + st('Monthly Waterfall (In Order)') + ol([
   'Operating costs — labor, transfers, software, US commission net of clawbacks, offshore bonus, marketing within budget',
   f'Operating reserve — 6 months of overhead + chargeback buffer ({M(res)} at launch), held in the high-yield account',
   'Tax distributions — each member\'s share of taxable income × the CPA\'s assumed rate, quarterly',
   'Manager draw — $10,000 in a profitable month; $12,500 after 3 consecutive profitable months',
   'Capital returned — after the draw, 100% of member distributions to Paul until $100,000 is returned',
   'Accrued draw — any draw skipped in loss months',
   '70 / 30 — remaining profit; Manager bonus 10% of profit above $20,000 / month, quarterly, after payback']) +
 st('Accounts') + ul(['<b>Operating account</b>: about one month of spend', '<b>High-yield interest-bearing account</b>: reserve and undistributed proceeds; interest belongs to the Company', 'Both members signers on both; dual control above $10,000 — per transaction, including one-time purchases; split payments to one payee within 7 days count as one', 'A/R (payouts owed on files that have paid) is shown beside the Company bank account but never distributed'], 'b sm') + '</div>' +
 '<div>' + st('Decision Rules — Dollar Thresholds On The Launch Plan') +
 table([('Decision', ''), ('Rule', ''), ('Threshold', 'n')], [
  ['Add an offshore closer', 'Seats ≥ 90% busy 2 months and Company bank account ≥ reserve + 3 × seat', M(res + 3 * seat1) + math(f'{M(res)} + 3 × {M(seat1)}')],
  ['Add a US closer', 'Same, with the US seat cost', M(res + 3 * seat2) + math(f'{M(res)} + 3 × {M(seat2)}')],
  ['Add a team lead', 'At the 4th closer, or QC review > 48 hrs behind', M(res + 3 * 4500) + math(f'{M(res)} + 3 × $4,500')],
  ['Start a Tier 1 mail test', 'Reserve met and Company bank account ≥ reserve + 2 × budget', M(res + 24000) + math(f'{M(res)} + 2 × $12,000')],
  ['Distribute', 'Bank above reserve after the commission run; A/R excluded', '> ' + M(res)],
  ['Hold hiring', 'Bank under reserve 2 months, or first-pay < 50% 2 months', '< ' + M(res)],
  ['Switch validation to buyout', 'Measured cancel > 18% (<$20k) or > 11% ($20k+)', '—'],
 ], 'sm', ['1.4in', '2.4in', '1.3in']) + '</div></div>', doc, 7, T, where='Investment Proposal p.9 and p.12 · Term Sheet'))

# 7 Compliance operations
P.append(page('Playbook · 7', 'Compliance Operations — TCPA, DNC, Litigators And Data',
 'The checklist that runs before, during and after every campaign and call. Examples of each report are in the Funding Tier system under Admin → Compliance.',
 '<div class="cols c3">' +
 '<div class="card" style="--c:var(--red)"><h3>Before a list is touched</h3>' + ul(['Litigator, Blacklist Alliance and DNC scrubbing happen upstream, performed by our call-transfer vendors and strategic partners', 'Where we buy our own data for outbound dialing, SMS or voicemail, we scrub it (DNC, litigator, Blacklist Alliance) before any contact', 'The Company\'s own opt-out list honored in app.krestmarketing.com', 'Consent basis documented per record (coreg source, form, date, IP)', 'Attorney-reviewed creative and scripts; firm-offer structure on prescreen mail'], 'ck') + '</div>' +
 '<div class="card" style="--c:var(--amber)"><h3>On every call</h3>' + ul(['Transfer vendor consent record attached to the lead', 'Required disclosures read; no advance fee, no outcome promise', 'State exclusion enforced by the router before any quote', 'Opt-out honored immediately across every channel', 'Recording and transcript to call-QC'], 'ck') + '</div>' +
 '<div class="card" style="--c:var(--teal)"><h3>After</h3>' + ul(['Weekly dispute of coached or suspicious transfers', 'Complaint log: route to partner, track to close within 5 days', 'Monthly scrub refresh on any list still in use', 'Prospect financial data stays in the CRM and pay engine; no exports; vendor NDAs', 'E&amp;O policy current ($400–$500 / yr); incident log reviewed monthly'], 'ck') + '</div></div>' +
 '<div class="cols c2">' + '<div>' + st('Who Owns What') + table([('Control', ''), ('Owner', ''), ('Evidence', '')], [
  ['List scrubbing and DNC', 'Transfer vendors (upstream); Operator for purchased data', 'Vendor attestation; scrub report per purchased list, Admin → Compliance'],
  ['Consent records', 'Transfer vendors; web forms', 'Attached to each contact'],
  ['Disclosures and QC', 'Closers; QC reviewer', 'QC scorecard per call'],
  ['Partner complaints', 'Operator', 'Complaint log'],
  ['Data protection', 'Operator; all users', 'Access log; vendor NDAs on file'],
 ], 'sm', ['1.5in', '1.6in', '1.8in']) + '</div>' +
 '<div>' + st('If Something Goes Wrong') + ol(['Stop the campaign or the closer the same day', 'Pull the records: list, scrub report, consent, recording', 'Notify the other member and counsel within 24 hours', 'Fix the control, document it, re-start only after both members agree']) + '</div></div>', doc, 8, T, where='Business Plan §6'))

# 8 Scaling ladder & risk register
P.append(page('Playbook · 8', 'Scaling Ladder And Risk Register',
 'Growth is a roster decision made by the rules, one seat at a time. The register lists what we watch and what we do when it moves.',
 '<div class="cols c2">' +
 '<div>' + st('Scaling Ladder') +
 table([('Stage', ''), ('Team', ''), ('Volume', ''), ('Trigger to move up', '')], [
  ['Launch', 'Four Shield-supplied representatives (estimate)', f'~{N(AVG["months"][5]["enrolled"])} enrolled / mo (Average case)', f'Reserve {M(res)} met; capacity fully used'],
  ['2', '+ 1 representative + team lead', '—', f'Company bank account ≥ {M(res + 3 * SHIELD_SEAT)}; QC on time'],
  ['3', '6 representatives + lead; mail at 25%', '—', 'Two months at target cost per file'],
  ['4', 'Two teams of 5–6, 2 leads; US closers where they out-earn offshore', '~300', 'Both-member decision; office only if it pays'],
  ['5', 'Back-end servicing evaluated', '—', 'Separate financing (Term Sheet)'],
 ], 'sm', ['0.6in', '2in', '0.9in', '1.6in']) +
 st('Reserve Grows With The Team') + ul([f'Reserve = 6 × monthly overhead; at launch {M(res)}, about {M(res + 6 * seat1)} with a 4th closer, recalculated at every monthly close'], 'b sm') + '</div>' +
 '<div>' + st('Risk Register') +
 table([('Risk', ''), ('Watch', ''), ('Action', '')], [
  ['First-pay under 50%', 'Weekly, by closer and source', 'Hold hiring; re-train qualification; dispute vendor'],
  ['Cancellation over break-even', 'Monthly, by cohort and partner', 'Switch validation to buyout; review partner'],
  ['Transfer vendor quality', 'Close rate by buffer, weekly', 'Re-tune mix; disputes; second vendor'],
  ['TCPA / litigator', 'Scrub reports; complaints', 'Stop campaign; records; counsel (§7)'],
  ['Partner late remittance', 'Reconciliation days 1–5', 'Chase at day 16; escalate at day 30'],
  ['Operator capacity', 'QC backlog; coaching missed', 'Lead at the 4th closer; investor role'],
  ['Bank under reserve', 'Daily dashboard', 'Hold rule; no distributions'],
  ['Key person', 'Continuous', 'SOPs in the system; key-person insurance; continuity clause'],
 ], 'sm', ['1.4in', '1.6in', '2in']) + '</div></div>', doc, 9, T))

# 9 Definitions
P.append(page('Playbook · 9', 'Definitions And Where Things Live',
 'Short definitions for the floor, and the map of where each number, report and document is found.',
 '<div class="cols c2">' +
 '<div>' + table([('Term', ''), ('Meaning', '')], [
  ['<b>Payout</b>', 'What the partner remits to Funding Tier for a file'],
  ['<b>Qualified transfer</b>', 'A $14 call that stayed 2 minutes and met the program floor'],
  ['<b>First-pay</b>', 'The client\'s first payment cleared — the file counts'],
  ['<b>NSF</b>', 'A bounced client payment; on settlement, payment 2 NSF claws back the 8%'],
  ['<b>Buyout / perpetual</b>', 'Validation election: one lump, or the 36-month stream'],
  ['<b>Residual / accelerated</b>', 'Resolution election: monthly for the term, or front-loaded'],
  ['<b>Reserve</b>', '6 months of overhead + chargeback buffer, held before distributions'],
  ['<b>A/R</b>', 'Payouts partners owe on files that have already paid; never distributed'],
  ['<b>Dual control</b>', 'Both members approve any transaction over $10,000'],
  ['<b>KPI bonus</b>', 'Offshore closer bonus, 3–6% of hourly pay, on monthly KPIs'],
 ], 'sm', ['1.4in', '3.5in']) + '</div>' +
 '<div>' + table([('What', ''), ('Where', '')], [
  ['Deal router, scripts, SOPs, training, state hiring map', 'ai.fundingtier.com'],
  ['My Deals &amp; Pay (expected pay dates, commission, bonus)', 'ai.fundingtier.com → My Deals &amp; Pay'],
  ['Operating Model: Growth Plan, Scale Planner, Election Planner', 'ai.fundingtier.com → Admin → Operating Model'],
  ['Compliance evidence: scrub reports, consent, QC scorecards', 'ai.fundingtier.com → Admin → Compliance'],
  ['Contacts, pipelines, campaigns, DNC, dialer / SMS / RVM, recruiting', 'app.krestmarketing.com'],
  ['Daily briefing, weekly recap, monthly minutes', 'Shared channel + dashboard'],
  ['P&amp;L, Company bank account vs reserve, K-1', 'Accounting provider; dashboard → Monthly'],
  ['Investment package (Proposal, Term Sheet, Business Plan, Playbook)', 'Repo docs/investor · FUNDING TIER project'],
 ], 'sm', ['3in', '2.2in']) + '</div></div>', doc, 10, T))

write('playbook.html', 'Funding Tier — Operating Playbook (Exhibit D)', P)
print('playbook pages', len(P))
