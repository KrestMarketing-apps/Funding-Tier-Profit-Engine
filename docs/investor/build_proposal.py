import json
from pkg_common import *
DE = json.load(open(HERE + '/deal-economics.json'))
S1S, S1T, S2S, S2T = sc('S1', 'SAFE'), sc('S1', 'TARGET'), sc('S2', 'SAFE'), sc('S2', 'TARGET')
S1P, S2P = sc('S1', 'POSSIBLE'), sc('S2', 'POSSIBLE')
R0S, R1S = sc('R0', 'SAFE'), sc('R1', 'SAFE')
SH15, SH25 = DE['shield']['15000'], DE['shield']['25000']
doc = 'Investment Proposal'; T = 19; P = []
SHO = json.load(open(HERE + '/shield-option.json'))
PD = json.load(open(HERE + '/plan-d.json'))
def _pd(k): return next(r for r in PD['results'] if r['key'] == k)
AVG, EXC, LOS, CUT, Z2, Z1, NON = [_pd(k) for k in ('average', 'exceptional', 'losing', 'cutoff', 'zero2', 'zero1', 'none')]
PC = PD['costs']
FIXED = PC['steadyFixedWithBackOffice']            # steady-state fixed cost a month, back office included
RES = 6 * FIXED                                    # reserve target: six months of fixed overhead
SHIELD_SEAT = PC['feeMonthly'] / 4 + PC['services'] / 4   # one Shield-supplied rep seat a month (fee + credit pulls and documents)
def used_up(r):
    return next((m['mo'] for m in r['months'] if m['bank'] < 0), None)
def low12(r):
    m = min(r['months'][:12], key=lambda x: x['bank']); return m['bank'], m['mo']
class _O(dict):
    __getattr__ = dict.get
AVGO = {'net': AVG['steadyNet'], 'months': AVG['months'], 'reserveMet': AVG['reserveMet'] or 12}
EXCO = {'net': EXC['steadyNet'], 'months': EXC['months'], 'reserveMet': EXC['reserveMet'] or 12}
PHONE = 0  # Plan A: Shield absorbs phone minutes (Nathan, Dec 18; Adam, Dec 17 call), so no phone cost is added

P.append(cover('Investment Proposal',
 'Proposed $100,000 capital contribution for a 30% membership interest in Funding Tier LLC: return of capital ahead of the 70 / 30 profit split, formula-based buyback options, shared governance controls, and a base-case operating plan that is profitable on conservative assumptions.',
 [('Prepared for', 'Paul Dillenback'), ('Prepared by', 'Nathan Pottish, Manager · Funding Tier LLC'), ('Date', DATE),
  ('Version', '3.0 — $100,000 runway; revised for Paul\'s sixteen points (page 16); Plan A, Shield-supplied representatives (page 17)'), ('Exhibits', 'A Term Sheet · B Business Plan · C Compensation Schedule · D Operating Playbook'), ('Live model', 'ai.fundingtier.com → Admin → Operating Model → Growth Plan')]))

# 1 Mission + executive summary
P.append(page('Investment Proposal · 1', 'Mission And Executive Summary',
 'Funding Tier LLC (the "Company") enrolls consumers in debt-relief programs offered by servicing partners and earns compensation as client payments clear. This proposal invites a $100,000 committed capital contribution for a 30% membership interest and is a non-binding expression of intent, except for the confidentiality, intellectual-property and expense provisions in Exhibit A.',
 st('Our Mission', 'aligned stakeholder interests') +
 '<div class="callout" style="font-size:9pt"><b>Stakeholder alignment.</b> Each enrolled file is structured to benefit the client (an affordable, clearly explained program), the closer (fair, timely compensation), the servicing partner (a qualified file that persists) and the members (recurring, partner-paid revenue). The objective is a scalable operation supported by disciplined marketing investment, adequate capital and a platform already in production.</div>' +
 kv([('The investment', '$100,000', 'For a 30% membership interest in Funding Tier LLC, paid in one payment at closing (page 9)'),
     ('Return of capital', 'Paid first', 'After operating costs, the reserve, tax distributions and the Manager\'s draw, the Investor receives 100% of member distributions until $100,000 is returned; the 70 / 30 split begins afterward'),
     ('Estimated monthly fixed cost', M(cost_range(PC)['low']) + ' – ' + M(cost_range(PC)['high']), 'Rises from low to high as the Company scales (see table below); payable whether or not any file enrolls'),
     ('If no files enroll', f'Funds exhausted in month {used_up(NON)}', 'No revenue is assumed or guaranteed. The $100,000 may be lost in whole or in part')]) +
 st('What The Monthly Fixed Cost Includes, And When', 'estimate; low, mid and high') + cost_table(PC) +
 '<div class="cols c2">' +
 '<div>' + st('Investment Highlights') + ul([
   '<b>Operating infrastructure in production.</b> ai.fundingtier.com is a hybrid operational system for deal routing, scripting, training, recruiting, payout reconciliation and modeling, integrated with the marketing and automation platform on its Krest Marketing sub-account (app.krestmarketing.com). It can add scalable call-center technology as needed.',
   '<b>Diversified program offering.</b> Validation first (the enrollment priority), then settlement, resolution and tax resolution, each on a partner schedule.',
   '<b>Strategic partnership with Shield Services.</b> Shield Services (Consumer Shield) is the Company\'s principal servicing partner for debt validation and a strategic relationship in onboarding, training and operational structuring. Expanded collaboration, including Shield-supplied representatives (Plan A, page 17), is under discussion; no definitive agreement exists and related figures are estimates.',
   '<b>Credit-data capability.</b> A TransUnion credit-data gateway for mail prescreening is built. An Array integration (target February 1, 2027) is intended to lower credit-pull costs and support soft-pull qualification (page 16); Array minimums ($0 through February 2027, then $500, $750 and $1,000 a month) are budgeted as overhead.',
   '<b>Investor transparency.</b> The Investor sees the same dashboards and Company bank account view.']) + '</div>' +
 '<div>' + st('Base-Case Operating Strategy') + '<div style="font-size:8.4pt;font-style:italic;margin:0 0 5px;line-height:1.35">The base case, not a fixed commitment: the Manager adjusts marketing, staffing and program mix against measured results (close rate, first-payment rate, cancellation, cost per paid file) to maximize profitability, within Exhibit A limits.</div>' + ol([
   '<b>Staffing (initial set-up).</b> Four representatives supplied by Shield Services at an estimated $1,000 per representative per week, with Shield supplying the calls (Plan A, estimate; no priced agreement has been received). Plans B, C and D (page 5) are alternatives.',
   '<b>Lead acquisition and program mix.</b> Shield supplies the calls; enrollments are in Shield Services programs and compensated as file buyouts. Revenue arrives about one month after the first client payment clears and is not guaranteed.',
   f'<b>Reserve and marketing.</b> The reserve target is {M(RES)}; it is built from profit, not from the capital, and is not met in every case (page 6). Marketing is added only after it is met.',
   '<b>Scaling and distributions.</b> Add closers and a team lead per page 8 thresholds. Once the reserve is met and after the Manager\'s draw, 100% of member distributions go to the Investor until $100,000 is returned, then 70 / 30.']) +
 where('Business Plan (Exhibit B) §1–§3 · Growth Plan on ai.fundingtier.com') + '</div></div>', doc, 2, T))

# 2 Already built
P.append(page('Investment Proposal · 2', 'What Is Already Built',
 'The investment funds people and calls, not software. Everything below exists and runs today; the investor receives live access to all of it at closing.',
 '<div class="cols c3">' +
 f'<div class="card" style="--c:var(--teal)"><h3>ai.fundingtier.com — hybrid operational system</h3><div class="sub">Custom-built; the deal router is part of it</div>' + ul([
   'Deal router: debt, state, account types and the client\'s priority pick the program and show the payout',
   'State-aware scripts and enrollment SOPs for every program',
   'Training library, hiring pipeline with AI résumé screening and the state hiring map',
   'My Deals &amp; Pay: every closer sees each file\'s expected pay date',
   'Operating Model: Growth Plan, Scale Planner, Election Planner (this document\'s numbers)'], 'b sm') + '</div>' +
 f'<div class="card" style="--c:var(--blue)"><h3>app.krestmarketing.com — the sub-account</h3><div class="sub">Issued by Krest Marketing; marketing and communications</div>' + ul([
   'Krest Marketing provides the automations, phone, SMS, email and communications technology',
   'Contacts, pipelines, workflows, call tracking and campaign attribution',
   'Scrubbing is done upstream by transfer vendors; in-house only on data we buy',
   'Automations that push each prospect\'s general information to the backend partner, which then enrolls the client',
   'Recruiting pipeline for closers and BPOs'], 'b sm') + '</div>' +
 f'<div class="card" style="--c:var(--purple)"><h3>Data, QC and pay</h3><div class="sub">Built for cost control and clean files</div>' + ul([
   '<b>TransUnion credit-data purchase gateway</b> for prescreened mail-piece marketing',
   '<b>Array</b> (integration available, not yet built) — pings a credit report for a pass / fail on a range or specific credit parameters; not a full pull; can reduce the backend providers\' credit-pull costs; usage minimum $0 → $500 → $750 → $1,000 / month over the 12-month order, carried as overhead; per check when live: report + score $1.70–$1.80, authentication $0.30, Offers Engine $0.55–$0.65',
   'AI call-QC: every enrollment call transcribed and scored before the first draft',
   'Pay and reconciliation engine: matches every partner remittance to its deal, applies clawbacks, produces the commission run the CPA posts from',
   'E&amp;O insurance in place ($400–$500 / year)'], 'b sm') + '</div></div>' +
 st('What The Stack Means For The Investment') +
 '<div class="cols c2">' + ul([
   '<b>No build risk.</b> The $100,000 is spent on closers and calls that produce files from month one.',
   '<b>Lower cost per file.</b> Credit-parameter checks and QC happen before money is spent on a bad call.',
   '<b>Nothing lives in a spreadsheet or in anyone\'s head.</b> Every number in this proposal is produced by the same engine the business runs on.']) +
 ul(['<b>Full visibility.</b> AI-powered dashboards tell both members what to continue, cut or improve — daily briefing, weekly recap, monthly KPI review.',
   '<b>Scales without re-platforming.</b> Adding closers, a second transfer vendor or a mail program is configuration, not development.',
   '<b>Compliance by design.</b> Consent records, state exclusions and disclosures are enforced in the system; list scrubbing sits upstream with our vendors.',
   '<b>Dynamic by design.</b> Marketing and communication technology and methods will change as needed to reach the KPIs and budget.']) + '</div>', doc, 3, T,
 where='Business Plan §2 · live demo on ai.fundingtier.com'))

# 3 How we are paid
l15, c15, e15 = DE['cases']['SAFE']['15000']['LEVEL'], DE['cases']['SAFE']['15000']['CS'], DE['cases']['SAFE']['15000']['ELP' if False else 'LEGACY']
_BO = SHO['buyout']
_progs = SHO['programs']
def _band(lo, hi):
    return f'${lo:,.0f}' + ('+' if hi is None else f' – ${int(hi):,.0f}')
_rows = []
for pg in _progs:
    rate = _BO['high'] if pg['min'] >= _BO['highMin'] else _BO['std']
    b50 = (pg['payment'] - 50 - _BO['admin']) * rate * _BO['months']
    hi = pg['min'] >= _BO['highMin']
    g = 'n g' if hi else 'n'
    _rows.append([(_band(pg['min'], pg['max']), 'b' if hi else ''), f"{pg['term']} months", M(pg['payment']), P0(rate * 100), (M(pg['buyout']), g), (M(b50), 'n'), ('−' + M(pg['buyout'] - b50), 'n r'), M(pg['perp'])])
def _bars():
    W, H, bw, gap, base = 900, 235, 78, 20, 200
    mx = max(pg['buyout'] for pg in _progs)
    out = f'<svg viewBox="0 0 {W} {H}" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto;display:block" font-family="DM Sans, Arial">'
    for n, pg in enumerate(_progs):
        x = 10 + n * (bw + gap); h = pg['buyout'] / mx * 135; hi = pg['min'] >= _BO['highMin']
        out += f'<rect x="{x}" y="{base - h:.0f}" width="{bw}" height="{h:.0f}" rx="4" fill="{"#17a589" if hi else "#9db4c0"}"/>'
        out += f'<text x="{x + bw / 2}" y="{base - h - 6:.0f}" text-anchor="middle" font-size="17" font-weight="700" fill="#14313a">{M(pg["buyout"])}</text>'
        lab = ('$' + format(int(pg['min']) // 1000, ',') + 'k' + ('+' if pg['max'] is None else '–' + str(int(round(pg['max'])) // 1000) + 'k')) if pg['min'] >= 5000 else ('$4k–5k' if pg['min'] == 4000 else '')
        out += f'<text x="{x + bw / 2}" y="{base + 20}" text-anchor="middle" font-size="15" fill="#4a5d68">{lab}</text>'
    xj = 10 + 5 * (bw + gap) - gap / 2
    out += f'<line x1="{xj}" y1="26" x2="{xj}" y2="{base + 4}" stroke="#d9534f" stroke-width="2" stroke-dasharray="6 4"/>'
    out += f'<text x="{xj - 8}" y="22" text-anchor="end" font-size="15" font-weight="700" fill="#d9534f">Under $20,000: 65% of our share</text>'
    out += f'<text x="{xj + 8}" y="22" font-size="15" font-weight="700" fill="#0f7a66">$20,000+: 100% (+81% jump)</text>'
    return out + '</svg>'
P.append(page('Investment Proposal · 3', 'How Funding Tier Is Paid — Shield File Buyouts First',
 'For the first six months Funding Tier plans to take Shield Services file buyouts to recover cash quickly: one payment per file, about a month after enrollment, once the client\'s first payment clears. Nothing is paid on a file that does not clear, and nothing here is guaranteed.',
 st('How One Buyout Is Calculated', 'worked example: a $17,500 file') +
 '<div class="wf">' + ''.join(f'<div class="nd" style="--c:{c}"><div class="k">{k}</div><div class="t">{t}</div><div class="d">{d}</div></div>' + ('<div class="a">›</div>' if n < 4 else '') for n, (k, t, d, c) in enumerate([
   ('Step 1 · Client pays', '$320 a month', 'Program payment, $15,000 to $19,999 of debt', 'var(--teal)'),
   ('Step 2 · Admin fee', '− $40 = $280', 'Shield\'s fee on each payment', 'var(--blue)'),
   ('Step 3 · Our share', '× 65% = $182', '100% on files of $20,000 or more', 'var(--amber)'),
   ('Step 4 · Six months', '× 6 = $1,092', 'Six months of our share, paid as one lump', 'var(--purple)'),
   ('Step 5 · Cash in', '$1,092 per file', 'Modeled a month after the first client payment', 'var(--green)')])) + '</div>' +
 st('Shield Services Buyout By Debt Range', 'program term, price and what we receive in one payment') +
 table([('Debt enrolled', ''), ('Program term', 'n'), ('Client pays / mo', 'n'), ('Our share', 'n'), ('Buyout (× 6)', 'n'), ('If price drops $50', 'n'), ('Change', 'n'), ('36-month perpetual', 'n')],
  _rows, 'sm', ['1.5in', '1in', '1in', '0.7in', '0.9in', '1in', '0.8in', '1.1in']) +
 st('The Jump At $20,000 Of Debt', 'buyout per paid file, same six-month calculation') + _bars() +
 '<div class="callout"><b>Price flexibility.</b> The Company may lower the monthly payment on any deal by up to <b>$50</b> (on payments of $270 or more) to help a client enroll; on the $420 and $520 programs Shield indicates up to $100. Each $50 given up lowers the buyout by <b>$195</b> on files under $20,000 ($50 × 65% × 6) and by <b>$300</b> on files of $20,000 and over ($50 × 100% × 6). It also lowers the perpetual stream.</div>' +
 st('Why Buyouts First, And What We Do Not Control') + ul([
   '<b>Cash in month 2 under $20,000; month 3 at $20,000 and over.</b> A buyout is about 3.9 months of full payments (6 months of our 65% share) in one payment; on files under $20,000 the perpetual would take four payments to catch up.',
   '<b>The trade-off.</b> A buyout gives up the long stream: on a $17,500 file, ' + M(SHO['programs'][4]['perp']) + ' over 36 months if the client never cancels, against ' + M(SHO['programs'][4]['buyout']) + ' now. The election is made file by file and reviewed after six months.',
   '<b>Not in our control.</b> The first payment must clear or there is no buyout. Files of $20,000 and over pay at 100% (a $25,000 file: $380 × 6 = $2,280) but require <b>two</b> client payments or the buyout is charged back; Shield estimates about 85% make the second. Shield\'s terms for Plan A are unsigned.'], 'b sm') +
 st('All Programs, In Enrollment Priority Order') +
 table([('Program', ''), ('Partner', ''), ('Payout to Funding Tier', ''), ('When it arrives', '')], [
  ['<b>Debt Validation</b> (first)', 'Shield Services', 'Buyout or perpetual (above)', 'Buyout: after first payment (second at $20,000+)'],
  ['<b>Debt Settlement</b>', 'Level Debt', '8% of enrolled debt, once' + math('$15,000 × 8% = $1,200; clawed back if payment 2 missed'), 'Month 2, after first payment clears'],
  ['<b>Debt Resolution</b>', 'Elite Legal Practice', 'Payments 1–2 pass through less $4; from payment 3, 60% of (draft − $84) monthly', 'Monthly'],
  ['<b>Tax Resolution</b>', 'Milestone Tax Solutions', '50% of the $500 Phase 1 fee; 40–60% of the ~$5,000 Phase 2 fee', 'As each payment clears'],
 ], 'xs', ['1.3in', '1.5in', '5.4in', '2.4in']), doc, 3, T,
 where='Business Plan §6–§7 for every program at $15k and $25k · Election Planner on ai.fundingtier.com'))

# 4 Team plan
P.append(page('Investment Proposal · 4', 'The Team: Plans A, B, C And D',
 'The initial set-up is Plan A: four representatives supplied by Shield Services, at an estimated $1,000 per representative per week. Plans B, C and D are the alternatives and the fallback if Shield\'s terms are not agreed in writing. Each plan has its own cost, its own hours and its own program option.',
 '<div class="card" style="--c:var(--navy);margin-bottom:6px"><h3>Plan A — Reps Supplied By Shield Services (Initial Set-Up)</h3><div class="sub">Four reps inside Shield, selling the Consumer Shield program · Shield supplies the calls · cost basis on page 17</div>' + ul([
   '<b>Estimate as of December 21, 2026</b>, from verbal terms from Adam Robles (Shield Services); no final priced contract has been received',
   '<b>$1,000 per rep per 40-hour week, billed four weeks a month</b> ($16,000 a month for four). Shield hires, trains, manages and replaces the reps; no Company payroll or HR provider',
   '<b>Shield absorbs the reps\' phone minutes</b> (verbal). The Company pays credit pulls and documents ($1,500 a month) and its own system usage ($552 a month)',
   '<b>Program option:</b> Shield file buyouts for the first six months to recover cash quickly; perpetual stream later, chosen file by file',
   '<b>$450 a paid file</b>, flat, paid only when the first payment clears (Shield\'s recommendation; it has also paid $350); paperwork kept in separate agreements (Exhibit G)',
   '<b>Hours:</b> 9:00 AM – 5:00 PM Eastern, no Saturdays (stated by Shield December 21; not yet in writing)'], 'b sm') + '</div>' +
 '<div class="cols c2">' +
 '<div class="card" style="--c:var(--teal)"><h3>Plan B — Egypt Closers Via CallBlade</h3><div class="sub">Referred by Shield Services · experienced in Shield enrollments</div>' + ul([
   '<b>$12 / hour</b>, minimum 3 full-time closers (the vendor\'s floor)',
   '1–2 week paid trial; the model assumes 60% of planned deals in month 1 and 85% in month 2',
   f'Seat cost {M(S1S["seatCost"])} a month all-in' + math(f'$12 × 40 hrs × 4.333 wks = $2,080 + 4.5% bonus = {M(S1S["seatCost"])}'),
   '<b>Program option:</b> validation first; settlement, resolution and tax as the file fits; no commission, the Company keeps 100% of each payout'], 'b sm') + '</div>' +
 '<div class="card" style="--c:var(--blue)"><h3>Plan C — A Cheaper BPO Elsewhere</h3><div class="sub">Phone-sales and debt experience required</div>' + ul([
   'Philippines, Latin America or South Africa, $6–$10 / hour',
   'Same trial, same KPIs, same bonus structure; used only if Plan B cannot staff 3 seats',
   'Risk: accent and debt-program knowledge',
   '<b>Program option:</b> same router, scripts and QC as Plan B; validation first'], 'b sm') + '</div></div>' +
 '<div class="card" style="--c:var(--purple)"><h3>Plan D — One US Closer On A Draw</h3><div class="sub">Well-vetted, virtual, any state · 30-day trial</div>' + ul([
   'A draw against commission is required so pay meets state minimum wage (Exhibit B §9)',
   f'Seat cost {M(S2S["seatCost"])} a month before commission' + math('$16.90 × 40 × 4.333 + payroll taxes'),
   'Commission: 0.75–1.25% of enrolled debt (settlement) or $275–$400 per file (validation / resolution)',
   '<b>Program option:</b> validation first; a US closer suits larger-debt files; HR provider engaged only when this plan is used'], 'b sm') + '</div>' +
 '<div class="cols c2">' +
 '<div>' + st('Hours Of Operation') + ul([
   '<b>Plan A (Shield facility):</b> 9:00 AM – 5:00 PM Eastern (6:00 AM – 2:00 PM Pacific), no Saturdays. Stated by Shield on December 21; to be confirmed in writing',
   '<b>Plans B, C and D, West Coast sales unit:</b> Monday–Friday 9:00 AM – 6:00 PM Pacific; Saturday 9:00 AM – 3:00 PM Pacific',
   '<b>Later:</b> Monday–Friday 6:00 AM – 6:00 PM Pacific as the unit expands; Saturday stays 9:00 AM – 3:00 PM'], 'b sm') + '</div>' +
 '<div>' + st('When A Lead Or Manager Is Added') + ul([
   '<b>Not applicable under Plan A.</b> Shield supervises, trains and manages the reps at its own facility',
   '<b>Plans B, C and D only:</b> one operator can train and monitor up to 3 closers; at the 4th, hire a team lead (US W-2, $22–$26 / hour + 0.1–0.25% override)',
   '<b>Capacity (Shield, verbal):</b> 8 to 12 representatives can be seated, with another office possible. Shield advises 4 to 6 in year 1, then growth of 30 to 40% in each of years 2 and 3'], 'b sm') + '</div></div>', doc, 5, T,
 where='Business Plan §8–§9 · Playbook §3'))

# 5 Marketing mix
sl = SLIDE['cases']['SAFE']; cpd = sl['costPerDeal']
P.append(page('Investment Proposal · 5', 'Inbound Lead Sources And Marketing Sources',
 'Under Plan A, Shield Services supplies the calls from its own marketing. Under Plans B to D, purchased live transfers fill the seats from day one. Mail and paid social cost more per call because the caller is higher-intent: a mail response is a household choosing a loan swap or debt relief; a social call is someone who went looking. Both should carry larger debt, close more often and lean toward settlement — target 25% of volume, never more than 50%.',
 '<div class="cols c2">' +
 '<div class="card" style="--c:var(--navy)"><h3>1. Shield Services Calls (Plan A, First Source)</h3>' + ul([
   'Shield supplies the calls from its own marketing to the reps it deploys for us; the cost is inside the $1,000 per rep per week, with <b>no per-call fee</b>',
   'We do not control volume or call mix. Shield describes these as new inbound consumer calls it has no representative free to answer, not previously worked leads',
   '<b>What we are asking Shield for:</b> a fair spread of debt sizes to our reps, and a weekly report of the debt-size mix by rep (see the questions for Adam)',
   'Estimate only; no priced agreement has been received'], 'b sm') + '</div>' +
 '<div class="card" style="--c:var(--teal)"><h3>2. Live Transfers — The Standard Election</h3>' + ul([
   '<b>$14 per call, 2-minute buffer</b>: we pay only if the caller stays on 2 minutes',
   f'Cost per deal {M(cpd["transfer"])}' + math('$14 ÷ 15% close'),
   'Typical enrolled debt $15,000; vendors can fill well beyond the launch roster',
   'Closers are trained to qualify or disqualify fast for higher stated debt loads; <b>income verification is the payment-propensity test</b> — no file without it'], 'b sm') + '</div>' +
 '<div class="card" style="--c:var(--blue)"><h3>3. Direct Mail On TransUnion Data</h3>' + ul([
   '$25,000 of maxed-out revolving debt is the <b>floor</b>; target band $25,000–$250,000',
   f'Cost per deal {M(cpd["mail"])}' + math('$0.80 / piece ÷ 1.25% response ÷ 70% qualified ÷ 20% close'),
   'Firm-offer-of-credit structure through the lender partner; attorney-reviewed creative',
   'Starts after the reserve is met; sized to replace 25% of transfer volume'], 'b sm') + '</div>' +
 '<div class="card" style="--c:var(--purple)"><h3>4. Paid Social, And Our Own Data Campaigns</h3>' + ul([
   f'Social: $35 / lead, 30% qualified, 15% close → {M(cpd["social"])} per deal — retargeting of mailed ZIPs only',
   '<b>Option:</b> run our own dialing, SMS and ringless-voicemail campaigns on purchased co-registration data through app.krestmarketing.com, scrubbed against DNC and litigator lists first',
   'Both are tested at Tier 1 budgets and continued only on measured cost per enrolled file'], 'b sm') + '</div></div>' +
 '<div class="cols c32">' +
 '<div>' + st('Sliding Scale — Average Debt A Mail Or Social Deal Needs To Be Profitable', 'safe case · expected net per deal after all survival discounts') +
 table([('Average enrolled debt', ''), ('Net per deal, US-closed', 'n'), ('Net per deal, owner / offshore-closed', 'n'), ('vs transfer cost ' + M(cpd['transfer']), ''), ('vs mail cost ' + M(cpd['mail']), ''), ('vs social cost ' + M(cpd['social']), '')],
  [[M(r['debt']), M(r['netUs']), M(r['netNoComm']),
    ('<span class="tag h">profitable</span>', ''),
    ('<span class="tag h">profitable</span>' if r['netUs'] > cpd['mail'] * 1.1 else '<span class="tag a">thin</span>' if r['netUs'] > cpd['mail'] * 0.9 else '<span class="tag x">loses</span>', ''),
    ('<span class="tag h">profitable</span>' if r['netUs'] > cpd['social'] * 1.1 else '<span class="tag a">thin</span>' if r['netUs'] > cpd['social'] * 0.9 else '<span class="tag x">loses</span>', '')] for r in sl['rows']], 'sm', ['1.3in', '1.1in', '1.4in', '1in', '1in', '1in']) + '</div>' +
 '<div>' + st('What The Scale Says') + ul([
   f'<b>Transfers pay at any debt load</b> — {M(cpd["transfer"])} to acquire a file worth {M(sl["rows"][0]["netUs"])}+ expected.',
   f'<b>Mail needs about $20,000 average debt</b> to clear its {M(cpd["mail"])} cost with margin when a US closer takes the call, and $15,000 when the owner or an offshore closer does.',
   f'<b>Social needs about $25,000</b> — which is why both channels only mail or target the $25k+ band.',
   'The target case (70% first pay, 10% cancel) moves every row up by roughly 45%.',
   '<b>Why a cap of 50%:</b> marketing calls are inbound and arrive in bursts; transfers are bought by the hour. Keeping transfers at half the volume keeps every seat busy every day.'], 'b sm') +
 where('Business Plan §10 · Growth Plan → Methods on ai.fundingtier.com') + '</div></div>', doc, 6, T))

# 6 Plan A scenarios and downside cases
def prow(r, label):
    lo, lm = low12(r); u = used_up(r)
    return [f'<b>{label}</b>', f"{r['perRepWeek']:.2f}" if r['perRepWeek'] and r['key'] not in ('none',) else '0', P0(r['clear'] * 100) if r['key'] != 'none' else '—',
            f"{r['steadyPaid']:.0f}", M(r['steadyRev']), M(r['steadyRep']), M(r['steadyFixed']), (M(r['steadyNet']), 'n g' if r['steadyNet'] > 0 else 'n r'),
            M(r['y1']), (M(r['months'][5]['bank']), 'n r' if r['months'][5]['bank'] < 0 else 'n'), M(r['m12bank']), (f'Month {u}' if u else 'Not in 24 months', 'n r' if u else 'n')]
phdr = [('Case', ''), ('Enrolled / rep / wk', 'n'), ('First pay clears', 'n'), ('Paid files / mo', 'n'), ('Revenue / mo', 'n'), ('Rep commission', 'n'), ('Fixed costs', 'n'), ('Net / mo (steady)', 'n'), ('Year-1 net', 'n'), ('Company bank account, month 6', 'n'), ('Company bank account, month 12', 'n'), ('Capital used up', 'n')]
BE_SMALL = FIXED / (CUT['payout'] - 450); BE_AVG = FIXED / (AVG['payout'] - 450)
P.append(page('Investment Proposal · 6', 'Plan A Scenarios And Downside Cases',
 'Initial set-up: four Shield-supplied representatives at an estimated $1,000 per representative per week. These are estimates, not forecasts. Shield\'s volume range is Shield\'s own estimate, not Funding Tier\'s measured result; no priced agreement has been received. Every case uses its own first-payment clear rate. Cash applies a one-month lag between enrollment and the buyout payment and a 60% / 85% / 100% ramp over the first three months. No case is a floor or a guarantee, and the capital can be lost in whole or in part.',
 st('Steady-State Month (Average Of Months 19–24) And First-Year Cash', 'starting bank $100,000 · before the Manager\'s draw, taxes and distributions') +
 table(phdr, [prow(EXC, 'Exceptional Month'), prow(AVG, 'Average Profitable Month'), prow(CUT, 'Shield Low-Estimate Month'), prow(LOS, 'Losing Month'), prow(Z1, 'One month of zero enrollments, then Average'), prow(Z2, 'Two months of zero enrollments, then Average'), prow(NON, 'No enrollments at all')], 'xs',
  ['2.55in', '0.65in', '0.6in', '0.6in', '0.8in', '0.8in', '0.75in', '0.85in', '0.85in', '1.05in', '0.8in', '0.85in']) +
 '<div class="cols c3">' +
 '<div>' + st('What Moves The Number') + ul([
   f'<b>Fixed cost comes first.</b> {M(cost_range(PC)["low"])} to {M(cost_range(PC)["high"])} a month (low to high, page 2) is owed from the first week whether or not any file enrolls; revenue arrives about a month after the first client payment clears.',
   f'<b>Break-even needs volume.</b> About {BE_SMALL:.0f} paid files a month on the smallest files ({M(CUT["payout"])} each) or about {BE_AVG:.0f} on the average mix ({M(AVG["payout"])} each), after {M(450)} a file in representative commission.',
   '<b>First-payment clear rate is the largest swing.</b> It is Shield\'s program risk and ours: a client who does not make the first payment pays us nothing.'], 'b sm') + '</div>' +
 '<div>' + st('There Is No Floor On The Company Bank Account Balance') + ul([
   f'<b>With no enrollments the $100,000 is used up in month {used_up(NON)}.</b> With one month of zero enrollments the lowest Company bank account balance in year 1 is {M(low12(Z1)[0])}; with two, {M(low12(Z2)[0])}. A third or fourth month would take it lower still.',
   f'<b>The Losing Month case uses up the capital in month {used_up(LOS)}.</b> A business that stays there loses money every month.',
   'The cases show how the model behaves under stated assumptions. No case shows the lowest the Company bank account balance can reach.'], 'b sm') + '</div>' +
 '<div>' + st('Why Numbers Are Not Promises') + ul([
   'Volume, close rate, first-payment rate, cancellation and the payout per file are all estimates and change with actual results; the model is re-run with actuals monthly.',
   'Shield\'s terms are unsigned: a change in the weekly fee, the payout schedule or Shield\'s remittance timing changes every figure.',
   'Not included: the Manager\'s draw (paid only from profit), tax, growth marketing, the optional guaranteed draw, any legal or filing cost above the placeholder, and tax resolution (upside only).'], 'b sm') +
 where('Business Plan §11 · Growth Plan → Bottom Line') + '</div></div>', doc, 7, T))

# 7 KPIs, sensitivity and month by month, Plan A
def pdrows(r, ms=(1, 2, 12)):
    return [[f'Month {m["mo"]}', f"{m['enrolled']:.0f}", f"{m['paid']:.0f}", M(m['rev']), (M(m['net']), 'n g' if m['net'] >= 0 else 'n r'), (M(m['bank']), 'n r' if m['bank'] < 0 else 'n')] for m in r['months'] if m['mo'] in ms]
pdh = [('', ''), ('Gross enrolled', 'n'), ('Paid (net)', 'n'), ('Revenue in', 'n'), ('Net', 'n'), ('Company bank account', 'n')]
_m1 = AVG['months'][0]
SENS, DEBT = PD['sens'], PD['debtCases']
def _sr(r, label):
    rm = r['reserveMet']
    return [label, f"{r['clear']*100:.0f}%", f"{r['months'][-1]['enrolled']:.0f}", f"{r['steadyPaid']:.0f}", M(r['steadyNet']), M(r['y1']), M(r['m12bank']), f'Month {rm}' if rm else 'Not met']
sh = [('Scenario', ''), ('First-pay rate', 'n'), ('Gross / mo', 'n'), ('Paid / mo', 'n'), ('Net / mo (steady)', 'n'), ('Year-1 net', 'n'), ('Company bank account, month 12', 'n'), ('Reserve met', 'n')]
dh2 = [('Average debt per file', ''), ('Buyout / paid file', 'n'), ('Net / mo (steady)', 'n'), ('Year-1 net', 'n'), ('Company bank account, month 12', 'n')]
P.append(page('Investment Proposal · 8', 'Plan A — The KPIs That Matter, Sensitivity And Month By Month',
 'Four Shield-supplied representatives; an estimate, not a forecast. Each scenario changes one KPI and holds the rest at the Average profile. Months 1 and 2 ramp at 60% and 85%; revenue lags a month.',
 kv([('First-payment pay rate', '55% Average', 'share of signed files whose first payment clears'),
     ('Gross enrollments / rep / week', f'{AVG["perRepWeek"]:.2f}', f'Shield\'s estimate 5.25 to 6.25 · {AVG["months"][-1]["enrolled"]:.0f} a month'),
     ('Paid files (net) / month', f'{AVG["steadyPaid"]:.0f}', 'gross × first-pay rate; only paid files earn a buyout'),
     ('Average debt per file', '$17,500 → $20,000+', f'{M(AVG["payout"])} a paid file under $20,000; {M(DEBT[3]["payout"])} at $20,000 to $24,999')]) +
 '<div class="callout" style="font-size:8.4pt"><b>Gross versus net.</b> Weekly enrollments are <b>gross</b> (signed files, before first-payment failures and cancellations); paid files are <b>net</b> (gross × first-pay rate). Only paid files earn a buyout.</div>' +
 '<div class="cols c2">' +
 '<div>' + st('First-Pay Rate, All Else Equal', 'Average profile') +
 table(sh, [_sr(r, f'Scenario {n + 1}') for n, r in enumerate(SENS)], 'xs', ['0.72in', '0.55in', '0.5in', '0.45in', '0.65in', '0.68in', '0.7in', '0.6in']) + '</div>' +
 '<div>' + st('Debt Per File, All Else Equal', '55% first-pay, all files in band') +
 table(dh2, [[r['label'], M(r['payout']), (M(r['steadyNet']), 'n g' if r['steadyNet'] >= 0 else 'n r'), M(r['y1']), M(r['m12bank'])] for r in DEBT], 'xs', ['1.2in', '0.75in', '0.8in', '0.75in', '0.75in']) + '</div></div>' +
 '<div class="cols c2">' +
 '<div>' + st('Average Profitable Month', 'gross enrolled · paid (net)') + table(pdh, pdrows(AVG), 'xs', ['0.62in', '0.62in', '0.55in', '0.75in', '0.7in', '0.8in']) + '</div>' +
 '<div>' + st('Two Months Of Zero Enrollments, Then Average') + table(pdh, pdrows(Z2), 'xs', ['0.62in', '0.62in', '0.55in', '0.75in', '0.7in', '0.8in']) + '</div></div>' +
 ul([
   '<b>Why first-pay rate matters:</b> each five points moves the steady month by about ' + M((SENS[1]['steadyNet'] - SENS[0]['steadyNet'])) + '. <b>Why debt size matters more:</b> from $20,000 of debt the buyout uses 100% of the payment less $40, not 65%, so a file steps up from ' + M(DEBT[2]['payout']) + ' to ' + M(DEBT[3]['payout']) + '. <i>This rule is recorded in our operating model from Shield\'s affiliate program and payout documents. The original page is not in the project files, so Adam is asked to confirm it in writing.</i>',
   '<b>Test any KPI in the simulator.</b> The Shield Payouts simulator on ai.fundingtier.com changes first-pay rate, gross enrollments, debt per file and rep pay one at a time. It is a test tool, not a forecast.',
   '<b>Marketing decision.</b> If Shield transfers miss the benchmarks (first-pay rate near 55%, enough files at $20,000+ of debt), the Manager decides how much marketing to add, within the budget and bank rules on page 9.',
   f'<b>Month 1 costs {M(_m1["fixed"])}</b> before any enrollment pays, including a {M(PC["setupOnce"])} placeholder for legal and set-up (not quoted). Slow-start low: {M(low12(Z2)[0])}, month {low12(Z2)[1]}. No scenario is a floor or guarantee.'], 'b sm') +
 where('Shield Payouts simulator on ai.fundingtier.com · Business Plan §11 shows every case for 24 months'), doc, 8, T))

seat1, seat2 = SHIELD_SEAT, S2S['seatCost']
res = RES
P.append(page('Investment Proposal · 8', 'Decision Rules In Plain Words',
 'These are the simple rules for spending money. Each rule says: do not do this until the Company bank account has enough cash. The dashboard shows every rule in green, amber or red each morning, so neither member has to guess.',
 st('The Idea In One Sentence', 'cash first, growth second') +
 '<div class="callout" style="font-size:12pt"><b>We do not hire or spend on marketing until there is enough cash in the Company bank account to cover the new cost for a few months.</b> That keeps one slow month from becoming a crisis.</div>' +
 st('Two Words To Know') + ul([
   f'<b>Reserve:</b> {M(res)} kept in the Company bank account, about six months of the fixed bills. Think of it as the safety cushion.',
   '<b>Accounts receivable:</b> money our partners still owe us for files that already paid. It is counted on the dashboard, but never spent until it arrives.'], 'b') +
 st('The Rules', 'what has to be true, in dollars') +
 table([('When we want to', ''), ('We wait until', ''), ('The dollar line', '')], [
  ['<b>Add another rep</b>', 'The team is full for 2 months in a row, and the Company bank account holds the reserve plus 3 months of the new rep', M(res + 3 * seat1)],
  ['<b>Add a team lead</b>', 'We reach 4 reps, or call review falls 48 hours behind, and the cash line is met', M(res + 3 * 4500)],
  ['<b>Test a marketing channel</b>', 'The reserve is full, and the account holds 2 extra months of the test budget (example: $12,000 a month of mail)', M(res + 24000)],
  ['<b>Spend more on a channel that works</b>', 'It costs no more than our target for 2 months, and the clients it brings pay at about the same rate', f'Mail ≤ {M(cpd["mail"])} per file; social ≤ {M(cpd["social"])}'],
  ['<b>Stop a channel that does not work</b>', 'It costs 25% over target for 2 months, or its clients pay 10 points less often', f'Mail > {M(cpd["mail"] * 1.25)} per file; social > {M(cpd["social"] * 1.25)}'],
  ['<b>Pay out profit</b>', 'Only what is above the reserve in the Company bank account after the month is closed', f'Account balance above {M(res)}'],
  ['<b>Pause all hiring</b>', 'Automatic when the account sits under the reserve for 2 months, or fewer than half of signed files make a first payment for 2 months', f'Account balance under {M(res)}'],
 ], 'md', ['2.3in', '4.4in', '1.9in']), doc, 9, T,
 where='Playbook §6 · Growth Plan → Month by Month signals'))


# 9 Use of funds / capital unlocks
P.append(page('Investment Proposal · 9', 'What The $100,000 Unlocks',
 'In dollars: what the capital pays for and when it is spent. The $100,000 is paid once, at closing. It is runway for fixed costs, not a reserve and not a guarantee.',
 '<div class="cols c2">' +
 '<div>' + st('Use Of Funds — First 6 Months, Plan A (Estimate)') +
 table([('Line', ''), ('Amount', 'n')], [
  ['Shield-supplied representatives × 6 months' + math('$1,000 × 4 reps × 4 billed weeks × 6'), M(PC['feeMonthly'] * 6)],
  ['Credit pulls and documents × 6' + math('$375 × 4 reps × 6'), M(PC['services'] * 6)],
  ['Funding Tier system usage and AI at direct cost × 6' + math('$125 + $97 + $330 = $552 a month'), M(PC['system'] * 6)],
  ['E&O insurance × 6', M(PC['eo'] * 6)],
  ['Array platform minimums (months 4–6)' + math('$500 + $500 + $750'), '$1,750'],
  ['Bookkeeping and accounting × 6 (placeholder, not quoted)' + math('$500 × 6'), M(PC['bookkeeping'] * 6)],
  ['Legal and set-up (placeholder, not quoted)', M(PC['setupOnce'])],
 ], 'sm', ['6in', '1.4in'], tot=['Fixed cost committed in the first 6 months', (M(PC['feeMonthly'] * 6 + PC['services'] * 6 + PC['system'] * 6 + PC['eo'] * 6 + 1750 + PC['bookkeeping'] * 6 + PC['setupOnce']), 'n')]) +
 '<div class="callout" style="margin-top:6px"><b>This table assumes no revenue, and none is guaranteed.</b> ' + f'Representative commission ($450 a paid file) is owed only when files pay and is not in the table. In the Average case revenue in months 2–6 is {M(sum(m["rev"] for m in AVG["months"][1:6]))}; in the Losing Month case it is {M(sum(m["rev"] for m in LOS["months"][1:6]))}. If nothing enrolls the $100,000 is used up in month {used_up(NON)}.</div></div>' +
 '<div>' + st('One Payment, At Closing') +
 table([('', ''), ('$100,000, paid once at closing', '')], [
  ['<b>Timing</b>', 'One payment at closing; the full 30% interest is issued at closing'],
  ['<b>Cash on day one</b>', f'$100,000, about {100000 / PC["steadyFixed"]:.1f} months of fixed cost if nothing enrolls; month 1 alone is {M(AVG["months"][0]["fixed"])}. It is runway, not the {M(RES)} reserve target, which is built from profit'],
  ['<b>Team size at launch</b>', 'Four Shield-supplied representatives (estimate); more only by a both-member action once the reserve target is met'],
  ['<b>Marketing test</b>', 'Only after the reserve target is met, which depends on results'],
  ['<b>Operator capacity</b>', 'Shield hires, trains and manages the representatives (estimate)'],
  ['<b>Risk to Paul</b>', 'All capital is committed at closing and the whole $100,000 is at risk; it is not a test of results and it is not a guarantee'],
 ], 'sm', ['1.3in', '4.6in']) +
 ul(['<b>The $100,000 is at risk.</b> Capital not yet spent sits in the Company\'s high-yield business account.'], 'b sm') + '</div></div>', doc, 10, T,
 where='Term Sheet (Exhibit A) — Purchase Price · Business Plan §11'))

# 10 Roles and governance
P.append(page('Investment Proposal · 10', 'Roles, Governance And Controls — In Plain Terms',
 'The investor wants the ability to help operate, and that help may be essential. Neither member is restricted from the business: operating decisions are the Manager\'s day to day, the big ones need both, and the investor can take on operating duties whenever both agree.',
 '<div class="cols c2">' +
 '<div class="card" style="--c:var(--teal)"><h3>Role Of The Operator (Nathan Pottish, Manager)</h3>' + ul([
   'Initial role includes CTO and CMO responsibilities',
   'Runs sales daily: closes files, trains and monitors closers, manages the transfer vendors and partner relationships',
   'Owns the system (ai.fundingtier.com, app.krestmarketing.com), compliance, hiring within the approved roster, and marketing within budget (+25% flex)',
   'Produces the daily briefing, weekly recap and monthly KPI review from the dashboards',
   'Paid through the distribution agreement — no commission or bonus on files he closes (page 11)'], 'b sm') + '</div>' +
 '<div class="card" style="--c:var(--navy)"><h3>Role Of The Investor (Paul Dillenback, Member)</h3>' + ul([
   'Capital partner with full information rights: live dashboards, Company bank account view, the model, monthly P&amp;L by the 15th, quarterly review, K-1',
   '<b>May help operate</b> — vendor sourcing, hiring, finance, partner relationships — in any role both members agree to in writing, with duties and any pay set at the time',
   'Co-signer on every account; one of the two approvals above $10,000; one of the two votes on both-member actions',
   'Brings accounting and HR providers at his expense (HR engaged only when US W-2 closers are hired)'], 'b sm') + '</div></div>' +
 st('What The Control Terms Mean') +
 table([('Term', ''), ('What it means in practice', ''), ('Example', '')], [
  ['<b>Dual control above $10,000</b>', 'Any single payment, transfer or purchase over $10,000 needs both members to approve it at the bank before it goes out. It applies per transaction, including a one-time purchase. Routine payroll, transfer-vendor invoices and software under $10,000 are the Manager\'s alone.', 'A $12,000 mail drop: both approve. A $9,000 vendor invoice: Manager approves. Two $6,000 payments to the same vendor in a week: flagged for both.'],
  ['<b>Debt over $25,000 or any guarantee</b>', 'The company may not borrow more than $25,000 in total, or sign any loan, lease or vendor contract that one member personally guarantees, without both members agreeing. Below $25,000 (a software plan, a short vendor net-30) is routine.', 'A $30,000 line of credit, an office lease, or a personal guarantee on a transfer vendor\'s terms: both members.'],
  ['<b>Both-member actions</b>', 'Issuing equity, selling the company or its software, changing a program partner or the commission plan, hiring above rep level, related-party payments, expansion events (office, Tier 3 marketing, back-end servicing), new bank or card accounts, amending the operating agreement.', 'Adding a second validation partner: both. Replacing one transfer vendor with another: Manager.'],
  ['<b>Operating cadence</b>', '<b>Daily briefing</b> (calls, files, first-pays, Company bank account) · <b>weekly recap</b> (per-closer KPIs, vendor quality, cost per file) · <b>monthly KPI review</b> (P&amp;L, waterfall, hire / invest / hold decision, minuted). An AI-powered dashboard reports what to continue, cut or improve.', 'Monday 8 AM briefing in the shared channel; Friday recap; the 15th of the month review.'],
  ['<b>Deadlock</b>', 'If both-member action is not agreed: a mediation step, then status quo (no action).', 'Disagreement on an office lease → stays virtual.'],
 ], 'sm', ['1.6in', '5.4in', '2.9in']), doc, 11, T, where='Term Sheet (Exhibit A) · Playbook §1–§2'))

# 10b Full waterfall chart: where every dollar goes
def wf_svg(items, H=300, top=40, bottom=70, W=900):
    n = len(items); bw = 74; gap = (W - n * bw) / (n + 1)
    lv = 0; spans = []
    for it in items:
        if it['k'] == 'start': a, b = 0, it['v']; lv = it['v']
        elif it['k'] == 'down': a, b = lv - it['v'], lv; lv -= it['v']
        else: a, b = 0, lv
        spans.append((a, b))
    mx = max(b for a, b in spans); ph = H - top - bottom
    y = lambda v: H - bottom - v / mx * ph
    out = f'<svg viewBox="0 0 {W} {H}" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto;display:block" font-family="DM Sans, Arial">'
    out += f'<line x1="0" y1="{y(0)}" x2="{W}" y2="{y(0)}" stroke="#c9d3d9"/>'
    for n_, (it, (a, b)) in enumerate(zip(items, spans)):
        x = gap + n_ * (bw + gap); yt, yb = y(b), y(a); h = max(2, yb - yt)
        out += f'<rect x="{x:.0f}" y="{yt:.0f}" width="{bw}" height="{h:.0f}" rx="4" fill="{it["c"]}"/>'
        val = ('−' if it['k'] == 'down' and it['v'] else '') + M(it['v'] if it['k'] != 'sub' else b)
        out += f'<text x="{x + bw / 2:.0f}" y="{yt - 7:.0f}" text-anchor="middle" font-size="16" font-weight="700" fill="#14313a">{val}</text>'
        for li, line in enumerate(it['t'].split('|')):
            out += f'<text x="{x + bw / 2:.0f}" y="{H - bottom + 20 + li * 17}" text-anchor="middle" font-size="14" fill="#4a5d68">{line}</text>'
        if n_ < n - 1:
            yy = y(a if it['k'] == 'down' else b)
            out += f'<line x1="{x + bw:.0f}" y1="{yy:.0f}" x2="{x + bw + gap:.0f}" y2="{yy:.0f}" stroke="#9aa8b5" stroke-dasharray="4 3"/>'
    return out + '</svg>'
_net = AVG['steadyNet']; _rev = AVG['steadyRev']; _rep = AVG['steadyRep']; _fx = AVG['steadyFixed']
_tax = _net * 0.30; _d1, _d2 = draw_paid(_net, 10000), draw_paid(_net, 12500)
_paul1 = _net * 0.70 - _d1
_bonus = max(0, (_net - 20000) * 0.10); _dist2 = _net * 0.70 - _d2 - _bonus
W1 = [dict(k='start', v=_rev, c='#17a589', t='Buyouts|received'), dict(k='down', v=_rep, c='#d9534f', t='Rep|commission'), dict(k='down', v=_fx, c='#d9534f', t='Fixed|costs'),
      dict(k='sub', c='#14313a', t='Net|profit'), dict(k='down', v=_tax, c='#e0a030', t='Tax|distributions'),
      dict(k='down', v=_d1, c='#8a63c9', t='Manager|draw'), dict(k='sub', c='#2e8b57', t='To Paul:|capital back')]
W2 = [dict(k='start', v=_net, c='#14313a', t='Net|profit'), dict(k='down', v=_tax, c='#e0a030', t='Tax|distributions'), dict(k='down', v=_d2, c='#8a63c9', t='Manager|draw'),
      dict(k='down', v=_bonus, c='#8a63c9', t='Manager|bonus'), dict(k='sub', c='#2e8b57', t='Left to|split 70 / 30')]
_pb = max(1, round(100000 / max(1, _paul1)))
P.append(page('Investment Proposal · 10', 'Capital Returned — Where Every Dollar Goes',
 'One steady month in the Average case, an estimate and not a guarantee. Read left to right: money comes in, costs come out, then taxes and the Manager\'s draw, and what is left goes to Paul until his $100,000 is returned. All of it moves through the Company bank account.',
 st('Until Paul\'s $100,000 Is Returned', 'Average case, steady month, reserve already full') + wf_svg(W1) +
 '<div class="callout"><b>How to read it.</b> Buyouts are the money Shield pays us. We pay the reps and the fixed costs first. The reserve comes next; in this month it is already full, so the top-up is $0. Members then receive a tax distribution so each can pay their own taxes. ' + ('The Manager draw is $10,000.' if _d1 else '<b>No Manager draw is paid in this month</b>: after a $10,000 draw the profit would be under the $5,000 test, so the draw is skipped and accrued.') + ' Everything left, <b>' + M(_paul1) + ' a month</b>, goes to Paul as capital returned: about ' + str(_pb) + ' months of mature profit to reach $100,000.</div>' +
 st('After Paul Is Paid Back', 'the 70 / 30 split begins') + wf_svg(W2, H=270) +
 '<div class="callout">' + ('' if _d2 else '<b>At this profit level the $12,500 draw does not pass its test, so no draw is paid.</b> ') + 'After payback the Manager draw is $12,500 when the test passes, plus a 10% bonus on profit above $20,000 a month. What is left, <b>' + M(_dist2) + '</b> in this month, is split 70% to Nathan and 30% to Paul. Tax distributions go to both members in proportion to their shares.</div>' +
 st('Before The Reserve Is Full', 'the first months') + ul([
   f'<b>Reserve first.</b> The reserve target is {M(RES)}, six months of fixed overhead. The order of payment puts the reserve ahead of the draw and of any distribution to Paul, so in the early months profit builds the reserve first. Whether the draw is also paid while the reserve is still being built is a point both members confirm in the definitive documents.',
   '<b>The Manager draw is paid only when the month passes two tests:</b> net profit after the draw is at least $5,000, and the month-end Company bank account balance is higher than last month. Any draw skipped is accrued without interest.',
   '<b>If there is a loss,</b> there is no draw, no distribution and nothing to Paul; the loss comes out of the $100,000 runway.'], 'b sm'), doc, 11, T, where='Term Sheet — Distributions, Manager Compensation'))

# 11 Waterfall & founder comp
P.append(page('Investment Proposal · 11', 'Distribution Waterfall And Operator Compensation',
 'Nathan is a day-to-day operator who also closes files. He is paid through the distribution agreement — a draw and a performance bonus — never a commission on his own enrollments. Here is the order money moves in, and two worked months.',
 '<div class="wf">' +
 ''.join(f'<div class="nd" style="--c:{c}"><div class="k">{k}</div><div class="t">{t}</div><div class="d">{d}</div></div>' + ('<div class="a">›</div>' if i < 6 else '') for i, (k, t, d, c) in enumerate([
   ('Step 1', 'Operating costs', 'Labor, transfers, software, US closer commission net of clawbacks, marketing within budget', 'var(--teal)'),
   ('Step 2', 'Operating reserve', '6 months of overhead + chargeback buffer, held in the high-yield account', 'var(--blue)'),
   ('Step 3', 'Tax distributions', 'Each member\'s share of taxable income × the CPA\'s assumed rate, quarterly', 'var(--amber)'),
   ('Step 4', 'Manager draw', '$10,000 / month, paid only when the month passes the draw test (net profit after the draw at least $5,000 and cash up); $12,500 after 3 straight profitable months', 'var(--purple)'),
   ('Step 5', 'Capital returned', 'After steps 1–4 (including the Manager\'s draw), 100% of member distributions to Paul until $100,000 is returned', 'var(--navy)'),
   ('Step 6', 'Accrued draw', 'Any Manager draw skipped because its test was not met, without interest', 'var(--mut)'),
   ('Step 7', '70 / 30', 'Remaining profit 70% Nathan, 30% Paul; Manager bonus 10% of profit above $20k / mo, quarterly, after payback', 'var(--green)')])) + '</div>' +
 '<div class="cols c2">' +
 '<div>' + st('Worked Month A — Month 6, Average Case', 'reserve already met') +
 table([('Line', ''), ('Amount', 'n')], [
  ['Net profit after every operating cost (step 1)', M(AVGO['months'][5]['net'])],
  ['Reserve top-up (step 2) — already at target', '$0'],
  ['Tax distributions (step 3), est. 30% of profit' + math(f'{M(AVGO["months"][5]["net"])} × 30% → 70 / 30 to members'), '-' + M(AVGO['months'][5]['net'] * 0.30)],
  ['Manager draw (step 4)' + ('' if draw_paid(AVGO['months'][5]['net'], 10000) else ' — test not met, skipped'), ('-' if draw_paid(AVGO['months'][5]['net'], 10000) else '') + M(draw_paid(AVGO['months'][5]['net'], 10000))],
  ['To Paul — capital returned (step 5), after the draw', (M(AVGO['months'][5]['net'] * 0.70 - draw_paid(AVGO['months'][5]['net'], 10000)), 'n g')],
 ], 'sm', ['5.2in', '1.3in'], tot=['Paul\'s cumulative payback after this month', (M(sum(max(0, m['net'] * 0.7 - draw_paid(m['net'], 10000)) for m in AVGO['months'][AVGO['reserveMet']-1:6])), 'n')]) + '</div>' +
 '<div>' + st('Worked Month B — A Steady Month After Payback', 'steady month, Average case') +
 table([('Line', ''), ('Amount', 'n')], [
  ['Net profit after every operating cost', M(AVGO['net'])],
  ['Tax distributions, est. 30%', '-' + M(AVGO['net'] * 0.30)],
  ['Manager draw' + ('' if _d2 else ' — test not met, skipped'), ('-' if _d2 else '') + M(_d2)],
  ['Manager performance bonus' + math('10% of profit above $20,000'), ('-' if _bonus else '') + M(_bonus)],
  ['Distributable', M(_dist2)],
  ['→ Paul 30%', (M(_dist2 * 0.30), 'n g')],
  ['→ Nathan 70% (plus draw and bonus above)', (M(_dist2 * 0.70), 'n g')],
 ], 'sm', ['5.2in', '1.3in']) + '</div></div>' +
 ul([f'<b>Payback timing on this path:</b> Paul\'s $100,000 is returned in roughly {max(1, round(100000 / max(1, (AVGO["months"][11]["net"] * 0.7 - draw_paid(AVGO["months"][11]["net"], 10000)))))} months of mature profit after the reserve is met — about month {AVGO["reserveMet"] + max(1, round(100000 / max(1, (AVGO["months"][11]["net"] * 0.7 - draw_paid(AVGO["months"][11]["net"], 10000)))))} in the Average case, and only if that case holds.' + ('' if _d1 else ' This assumes no Manager draw is paid, because the Average month does not pass the draw test.') + ' Tax rate is illustrative; the CPA sets it.'], 'b sm'), doc, 12, T, where='Term Sheet — Distributions, Manager Compensation'))

# 12 Buyback, liquidity, minority, FMV clause
val = 3.0 * AVGO['net'] * 12
P.append(page('Investment Proposal · 12', 'Buyback Options, Liquidity And The Minority Position',
 'What Paul can sell, when, and for how much — and what owning 30% of a private LLC does and does not give him.',
 '<div class="cols c2">' +
 '<div>' + st('Founder Buyback Options') + ul([
   '<b>Option 1 — year 5:</b> Nathan may buy 5% of the company (one sixth of Paul\'s stake) during a 12-month window starting on the 5th anniversary.',
   '<b>Option 2 — year 10:</b> a further 5% during a 12-month window starting on the 10th anniversary.',
   '<b>Early window:</b> Option 1 opens at year 3 if Paul has already received $200,000 in cumulative distributions (2× his capital).',
   '<b>Price for each 5% slice</b> = 5% of company value, less a 10% discount (never less than Paul\'s cost for the slice, $16,667). <b>Company value</b> = 3.0 × trailing-twelve-month net profit after Manager compensation, per the books. No window opens until 12 profitable months exist.',
   '<b>Paul keeps at least 20%</b> for as long as he likes; the options are Nathan\'s right, never Paul\'s obligation to sell more.'], 'b sm') +
 st('Two Worked Scenarios') +
 table([('', ''), ('Scenario 1 — Average case holds', 'n'), ('Scenario 2 — Exceptional case holds', 'n')], [
  ['Trailing-12-month net profit after Manager comp' + math('steady month × 12 − draw − bonus'), M(AVGO['net'] * 12 - draw_paid(AVGO['net'], 12500) * 12 - max(0, AVGO['net'] - 20000) * 0.1 * 12), M(EXCO['net'] * 12 - draw_paid(EXCO['net'], 12500) * 12 - max(0, EXCO['net'] - 20000) * 0.1 * 12)],
  ['Company value at 3.0×', M(3 * (AVGO['net'] * 12 - draw_paid(AVGO['net'], 12500) * 12 - max(0, AVGO['net'] - 20000) * 0.1 * 12)), M(3 * (EXCO['net'] * 12 - draw_paid(EXCO['net'], 12500) * 12 - max(0, EXCO['net'] - 20000) * 0.1 * 12))],
  ['Price of one 5% slice' + math('5% × value × 90%'), M(0.05 * 0.9 * 3 * (AVGO['net'] * 12 - draw_paid(AVGO['net'], 12500) * 12 - max(0, AVGO['net'] - 20000) * 0.1 * 12)), M(0.05 * 0.9 * 3 * (EXCO['net'] * 12 - draw_paid(EXCO['net'], 12500) * 12 - max(0, EXCO['net'] - 20000) * 0.1 * 12))],
  ['Paul\'s distributions by year 5, after payback (30% share, illustrative)', M(0.3 * (AVGO['net'] * 0.7 - draw_paid(AVGO['net'], 12500) - max(0, AVGO['net'] - 20000) * 0.1) * 12 * 4.5), M(0.3 * (EXCO['net'] * 0.7 - draw_paid(EXCO['net'], 12500) - max(0, EXCO['net'] - 20000) * 0.1) * 12 * 4.5)],
 ], 'sm', ['3.3in', '1.6in', '1.6in']) + ('' if draw_paid(AVGO['net'], 12500) else ul(['Scenario 1 can exceed Scenario 2 because no Manager draw passes its test in the Average case, which leaves more to distribute.'], 'b sm')) + '</div>' +
 '<div>' + st('Liquidity — What "Private" Means') + ul([
   'There is no market for LLC units; Paul\'s ways out are the buyback options, a sale of the company (tag-along: he sells on the same terms as Nathan), or a private sale after Nathan\'s right of first refusal.',
   'Distributions, not resale, are the return: after the Manager\'s draw, 100% of member distributions until his $100,000 is back, then 30% of profit for as long as he holds.',
   'On death or permanent disability of either member, the other may buy the interest at the formula price; key-person insurance on the Manager funds it.'], 'b sm') +
 st('Minority Position — What 30% Gives And Does Not') + ul([
   '<b>Gives:</b> a vote on every both-member action, co-signature on every account, dual approval above $10,000, full information rights, pre-emptive rights on new issuance, and a seat in operations by agreement.',
   '<b>Does not give:</b> control of day-to-day decisions, or the power to remove the Manager except for cause as defined in the operating agreement.',
   '<b>Dilution protection:</b> no new units without his approval; first right to fund future capital on the same terms as any outsider.'], 'b sm') +
 st('If Nathan\'s Interest Is Ever Purchased') + ul([
   'Nathan\'s 70% may be purchased for <b>fair market value</b> (independent appraisal, or 3.0× trailing-twelve-month net profit if the parties agree to the formula as the maximum) on his death, permanent disability or a written election to sell.',
   'Proceeds are paid to <b>Samuel Pottish (brother), Sophia Pottish (sister) and Daniel Pottish (nephew), split three ways</b>, as named in the operating agreement\'s transfer-on-death provision; the purchaser receives the units free of claims.'], 'b sm') + '</div></div>', doc, 13, T,
 where='Term Sheet — Repurchase Options, Transfer Restrictions, Continuity'))

# 13 Risk factors
P.append(page('Investment Proposal · 13', 'Risk Factors And How Each Is Mitigated',
 'Every business in this category faces the same risks. What differs is whether the mitigation is a policy someone remembers or a control the system enforces. Ours are the second kind.',
 '<div class="cols c2">' +
 ''.join(f'<div class="card" style="--c:{c}"><h3>{t}</h3><div class="sub">{s}</div>{ul(m, "ck")}</div>' for t, s, m, c in [
  ('TCPA, do-not-call and litigators', 'The largest single legal exposure in outbound marketing', [
    'Litigator scrubbing, Blacklist Alliance and DNC management happen upstream, performed by our call-transfer vendors and strategic partners',
    'Where we buy our own data for outbound dialing, SMS or voicemail, we scrub it (DNC, litigator, Blacklist Alliance) before any contact',
    'Opt-outs honored across every channel in real time in app.krestmarketing.com',
    'Transfer vendors hold written consent records; coached or suspicious transfers disputed weekly',
    'Prior express written consent captured on every web form and mail response'], 'var(--red)'),
  ('Client attrition and chargebacks', 'Files that stop paying stop paying us', [
    'Income verification on every file — payment propensity, not just willingness',
    'AI call-QC before the first draft; pressure or confusion goes to review',
    'Shield-first 90 days (≥85%, 80% buyouts) so closers master one program before all four and early cash is locked in',
    'Settlement second-payment NSF (15%) and perpetual cancellations are in every number here',
    'Buyout election on validation files when cancellation runs above the break-even (page 12 of Exhibit B)'], 'var(--amber)'),
  ('Partner concentration', 'Four partners remit our revenue', [
    'Four programs across four partners (Level Debt, Shield Services, Elite Legal Practice, Milestone Tax Solutions); any one can be replaced without re-platforming',
    'Remittances reconciled to the deal within 5 days; a late remittance is chased, not absorbed',
    'Changing a partner is a both-member action'], 'var(--blue)'),
  ('Key person', 'Nathan is operator, closer and builder', [
    'Every SOP, script and process lives in the system, not in his head',
    'Team lead added at the 4th closer; investor may take an operating role',
    'Key-person insurance; continuity clause at formula price'], 'var(--purple)'),
  ('Regulatory change', 'State debt-relief laws and the Telemarketing Sales Rule evolve', [
    'Partners, not Funding Tier, hold the client funds and program licences',
    'Router enforces state exclusions before a quote; the state hiring map does the same for reps',
    'No advance fees ever; scripted disclosures; E&O policy in place'], 'var(--teal)'),
  ('Capital and cash', 'Fixed costs are paid before any payout; revenue is not guaranteed', [
    f'No floor: with no enrollments the $100,000 is used up in month {used_up(NON)}; a slow start (two zero months) takes the Company bank account to {M(low12(Z2)[0])}',
    'Hold rule: no hiring while the Company bank account is under the reserve target',
    'Reserve and proceeds in a high-yield interest-bearing account under dual control'], 'var(--navy)'),
 ]) + '</div>' +
 where('Examples of the scrub reports, consent records and QC scorecards are in the Funding Tier system (Admin → Compliance) and in the Playbook §7'), doc, 14, T))

# 14 SWOT + market in brief
P.append(page('Investment Proposal · 14', 'Market And SWOT In Brief',
 'Demand is large and permanently replenished; the constraint is finding, qualifying and keeping the right clients inside the rules. Exhibit B §4 carries the full market assessment with sources.',
 '<div class="cols c2">' +
 '<div>' + st('The Market In Four Numbers') + kv([
   ('US household debt', '$19.1T', 'Q3 2026, New York Fed — up $520B in a year'),
   ('Credit card balances', '$1.285T', 'record; 6.9% flowing into 90+ day delinquency annually'),
   ('Debt settlement services', '$4.1B', '2026 market, 7.2% CAGR to $5.8B by 2031 (Mordor)'),
   ('Share in North America', '61%', 'Freedom, National Debt Relief, Beyond, Americor, ClearOne lead')]) +
 '<div style="height:6px"></div>' + ul([
   '<b>Growth:</b> delinquencies at their highest since 2016 and digital settlement platforms expanding; the category is forecast to grow 7% a year.',
   '<b>Profitability:</b> front-end enrollment carries no servicing cost and no client funds; margin is set by cost per file and retention — the two levers this plan measures weekly.',
   '<b>Tax resolution:</b> the IRS accepted only 14% of 38,797 offers in compromise in FY2025 — a large population of taxpayers who need professional help; Milestone prices every case before it is sold.'], 'b sm') + '</div>' +
 '<div class="swot">' +
 f'<div class="q" style="--c:var(--green)"><h3>Strengths</h3>{ul(["Integrated system already built and running", "Four programs from one call; partner-paid, no client funds", "TransUnion data gateway built; Array credit-parameter check available", "Virtual operation, no office; fixed cost of about $22,900 a month is still owed before any payout"], "b sm")}</div>' +
 f'<div class="q" style="--c:var(--red)"><h3>Weaknesses</h3>{ul(["Dependence on Shield Services: unsigned verbal terms and Shield\'s own volume estimates", "Revenue arrives 1–2 months behind enrollment", "Retention and first-payment rates are assumed, then measured", "New brand; no mail history yet"], "b sm")}</div>' +
 f'<div class="q" style="--c:var(--blue)"><h3>Opportunities</h3>{ul(["Record consumer debt and rising delinquency", "$25k+ households reachable through TransUnion prescreen mail", "Tax resolution attached to the same call at no acquisition cost", "Build the back end later and keep the whole payout"], "b sm")}</div>' +
 f'<div class="q" style="--c:var(--amber)"><h3>Threats</h3>{ul(["TCPA litigators and state rule changes", "Transfer vendor quality and price", "<b>Market saturation</b> — many respondents are already in a program and looking for faster settlements or lower payments; a threat to retention and an opportunity for the router, which can place them in a better-fit program"], "b sm")}</div>' +
 '</div></div>', doc, 15, T, where='Business Plan §4 (market, sources) and §5 (SWOT)'))

# 16 Paul's sixteen points
def _pt(n, ask, ans, plain):
    c = {'Yes': 'n g', 'Changed': 'b', 'Middle': 'b', 'Not reopened': 'n r'}
    return [n, ask, f'<b>{ans}</b>', plain]
P.append(page('Investment Proposal · 16', 'Paul\'s Sixteen Points — What We Did',
 'Paul\'s December 14 response asked for sixteen changes. This is each one, our answer, and what it means in plain words. The exact wording is in Exhibit A.',
 table([('#', ''), ('Paul asked for', ''), ('Our answer', ''), ('What it means', '')], [
  _pt('1', 'Accounting and HR paid by the Company', 'Yes, with a limit', 'Paul pays until the reserve is full or month 6. After that the Company pays, up to $2,000 a month.'),
  _pt('2', 'A clear rule for the Manager draw', 'Yes', 'The draw is paid only if the month earns at least $5,000 after the draw and the Company bank account grew.'),
  _pt('3', 'Protection on the buyback price', 'Changed', 'Two 5% sales (year 5 and year 10), so Paul always keeps at least 20%. Discount cut from 20% to 10%. Never below his cost.'),
  _pt('4', 'No unpaid draw ahead of Paul', 'Middle', 'Skipped draw can be caught up later, capped at $60,000, no interest, only after Paul is paid back, and it expires after 24 months.'),
  _pt('5', 'A clear base for the bonus', 'Yes', 'The bonus is measured on profit before distributions, and paid only if the reserve is full.'),
  _pt('6', 'A limit on marketing spending', 'Yes, with a limit', 'The Manager can add the lesser of 25% or $3,000 a month once the reserve is full, with 2 business days notice.'),
  _pt('7', 'A tax strategy', 'Yes', 'A CPA reviews it before closing.'),
  _pt('8', 'Separate entities per program', 'Yes, in steps', 'Added as programs are added (Exhibit G), with a right to spin one out.'),
  _pt('9', 'Clear legal ownership', 'Yes', 'The full 30% is issued at closing against the single $100,000 payment.'),
  _pt('10', 'Death, disability, succession', 'Middle', 'Option to buy at the formula price, up to 24 months to pay, and each member names a successor.'),
  _pt('11', 'State of formation', 'Yes', 'Decided with counsel in one session before closing.'),
  _pt('12', 'Litigation and insurance', 'Yes', 'Insurance and a legal-cost reserve; defending Company claims is a Company expense.'),
  _pt('13', 'One master agreement', 'Yes', 'One agreement, no reliance on projections, separate lawyers for each side.'),
  _pt('14', 'Contributions and valuation', 'Not reopened', 'The schedule is provided. The price stays: 30% for $100,000.'),
  _pt('15', 'Array integration date', 'Milestone', 'Target is February 1, 2027. It is a goal, not a condition to close, and it is not claimed as built.'),
  _pt('16', 'Software and IP rights', 'Yes, narrowed', 'A permanent, royalty-free, non-exclusive licence that moves only with the business.'),
 ], 'md', ['0.4in', '2.4in', '1.5in', '4.4in']), doc, 16, T))

# 17 Runway, draw, Plan A cost basis
_sc = SHO['scenarios']
P.append(page('Investment Proposal · 17', 'The $100,000 As Runway, And The Plan A Cost Basis',
 'The $100,000 is committed so the plan can run through slow months without a second ask. It is runway for fixed costs: it is not a reserve, not a guarantee of return and not a floor on the Company bank account balance. Plan A is the initial set-up; every figure on it is an estimate.',
 '<div class="cols c2">' +
 '<div>' + st('Runway, Not A Guarantee') + ul([
   f'<b>With no enrollments the $100,000 is used up in month {used_up(NON)}</b>; with a slow start the Company bank account balance can fall to {M(low12(Z2)[0])} (two zero months). In the Losing Month case it is used up in month {used_up(LOS)}.',
   '<b>The capital is at risk in whole or in part.</b> Paul\'s capital returns from distributions only (waterfall, page 12), and distributions begin only after the reserve target is met. This proposal and Exhibit A are non-binding except confidentiality, IP and expenses.',
   '<b>Why flat:</b> a fixed figure is simple to document and lets the Manager plan fixed costs against a known amount.'], 'b sm') +
 st('Guaranteed Minimum Draw (Option)') + ul([
   '<b>What:</b> $5,000 per month for the first six months, paid even if the draw tests are not met.',
   f'<b>Cost to the runway:</b> up to $30,000 over six months, in months the tests fail. It is not in any figure in this proposal; paid in full it shortens the no-enrollment runway by roughly {30000 / PC["steadyFixed"]:.1f} months.',
   '<b>Why offered:</b> it lets the Manager run the plan full-time without the draw depending on the slowest months.'], 'b sm') +
 st('Holding Company (If Chosen)') + ul(['The founder may hold his 70% through a holding company he wholly owns. Paul\'s rights, the waterfall and the both-member actions do not change.'], 'b sm') + '</div>' +
 '<div>' + st('Plan A Monthly Cost Basis (Estimate As Of December 21, 2026)') +
 table([('Line', ''), ('Monthly', 'n')], [
  ['Shield-supplied representatives' + math('$1,000 × 4 reps × 4 billed weeks'), M(PC['feeMonthly'])],
  ['Credit pulls and documents' + math('$375 × 4 reps'), M(PC['services'])],
  ['Funding Tier system usage and AI at direct cost' + math('$125 + $97 + $330'), M(PC['system'])],
  ['E&O insurance', M(PC['eo'])],
  ['Array platform minimum' + math('$0 to month 3, then $500, $750, $1,000'), '$0 → $1,000'],
  ['Bookkeeping and accounting (placeholder, not quoted)', M(PC['bookkeeping'])],
  ['Back office (Paul pays to month 6 or the reserve, then Company expense, capped)', M(PC['backOffice'])],
 ], 'sm', ['5.2in', '1.3in'], tot=['Fixed cost a month at steady state', (M(FIXED), 'n')]) +
 ul([
   '<b>Variable:</b> representative commission of $450 a paid file, flat, owed only when a first payment clears.',
   '<b>One-time:</b> legal and set-up, a $5,000 placeholder (not quoted).',
   '<b>Not included:</b> the Manager\'s draw, taxes, growth marketing, the optional draw above, state filings or licences not yet priced, and any change in Shield\'s weekly fee, payout schedule or remittance timing.',
   '<b>Status:</b> verbal terms from Adam Robles (Shield Services); no final priced contract or agreement has been received, including Shield covering phones, dialer, CRM and call recording; none of it is in writing.'], 'b sm') + '</div></div>', doc, 17, T))

# 18 What changed after the December 21 Shield call
OLD = json.load(open('/home/claude/funding-tier-profit-engine/docs/investor/plan-d.prior.json'))
def _old(k): return next(r for r in OLD['results'] if r['key'] == k)
_oa, _ob = _old('average'), _old('losing')
def _350(k): return next(r for r in PD['at350'] if r['key'] == k)['steadyNet']
P.append(page('Investment Proposal · 18', 'Plan A Update After The December 21 Shield Call',
 'What Shield Services stated on December 21, 2026 and what it changes. These are verbal statements from Adam Robles; none is a signed term, and the figures remain estimates.',
 '<div class="cols c2">' +
 '<div>' + st('What Changed In The Figures', 'previous draft → this draft') +
 table([('Item', ''), ('December 20', 'n'), ('December 21', 'n')], [
  ['Shield fee a month, four representatives', M(OLD['costs']['feeMonthly']), M(PC['feeMonthly'])],
  ['Representative commission a paid file', '$250 – $350', '$450'],
  ['Fixed cost a month at steady state', M(OLD['costs']['steadyFixedWithBackOffice']), M(FIXED)],
  ['Average month, net (steady)', M(_oa['steadyNet']), M(AVG['steadyNet'])],
  ['Average case, year-1 net', M(_oa['y1']), M(AVG['y1'])],
  ['Losing month, net (steady)', M(_ob['steadyNet']), M(LOS['steadyNet'])],
  ['Shield low-estimate month, net (steady)', M(_old('cutoff')['steadyNet']), M(CUT['steadyNet'])],
 ], 'sm', ['3.3in', '1.2in', '1.2in']) +
 ul([f'<b>Representative pay is the main reason the figures fell.</b> At $350 a paid file instead of $450, the Average month would net {M(_350("average"))} and the Shield low-estimate month {M(_350("cutoff"))}.'], 'b sm') +
 st('Terms Stated By Shield') + ul([
   'Phones, dialer, CRM, call recording and AI call coaching are covered by Shield',
   'Remittance weekly: stated as about the Friday of the week after the client pays. Its payout document says the 10th and 24th, so the model keeps a one-month lag until confirmed',
   'If enrollments fall short of about 100 in a month for four representatives, Shield suggested reducing the next month\'s fee in proportion (not modeled)',
   'Credit pulls about $2.70 each and about six per closed file, roughly $1,650 a month at the Average volume against $1,500 modeled',
   'Funding Tier can see all of its reports and calls'], 'b sm') + '</div>' +
 '<div>' + st('Client Care Before The First Payment') + ul([
   'The representative calls each client within 24 hours and stays in contact two to three times before the first payment',
   'Shield\'s customer advocate calls within 24 to 48 hours; the client remains Funding Tier\'s responsibility until the first payment'], 'b sm') +
 st('Compliance Disclosure') + ul([
   'Shield says its calls are consumer inbound with TrustedForm and Jornaya consent records',
   'It reports three telephone consumer protection (TCPA) matters in the past two years, settled at its own cost. Allocation of this liability must be in the written agreement'], 'b sm') +
 st('Possible Later Addition (In No Figure In This Proposal)') + ul([
   'Shield offered after-hours calls (about 4:00 – 7:00 PM Pacific) to Funding Tier\'s own representatives at no call cost',
   'Daytime calls beyond the four seats: about 75 to 80 a day at an estimated $2 to $3 a call'], 'b sm') +
 st('Still To Confirm In Writing') + ul([
   'Every term on this page, and the written staffing and payout agreements',
   'Whether Shield\'s own representatives may contact a Funding Tier client who cancels'], 'b sm') + '</div></div>', doc, 18, T))

# 17 Closing
P.append(page('Investment Proposal · 19', 'Closing Process And Acknowledgement',
 'Six steps from agreement to the first representative\'s first call. Counsel for each party reviews everything; the Term Sheet (Exhibit A) carries the binding confidentiality and expense terms.',
 '<div class="cols c2">' +
 '<div>' + st('Steps To Close') + ol([
   '<b>Agree the terms</b> in this proposal and Exhibit A; confirm the closing date.',
   '<b>Counsel drafts</b> the Membership Interest Purchase Agreement and the Amended and Restated Operating Agreement, attaching Exhibits B (Business Plan), C (Compensation Schedule), the Accounts Schedule and the Confidentiality / IP terms, including the transfer-on-death provision for Nathan\'s interest.',
   '<b>Accountant\'s tax review</b>: partnership classification, EIN and state filings, assumed tax-distribution rate.',
   '<b>Open the accounts</b>: operating account and high-yield reserve account with both members as signers and dual control above $10,000.',
   '<b>Sign and fund</b> the full $100,000; investor access to dashboards, model and Company bank account view is live the same day.',
   '<b>Launch</b>: Shield representatives start (Plan A); file buyouts for the first six months; first daily briefing the next morning.']) + '</div>' +
 '<div>' + st('Open Items To Confirm With Paul') + ul([
   'Investing personally or through an entity he controls',
   '$100,000 paid once, at closing',
   'Whether he wants an operating role now, and in what area',
   'Accounting and HR providers he will bring (HR deferred until US W-2 hires)',
   'Any changes to the buyback windows or the 3.0× formula'], 'b sm') +
 st('Still Being Confirmed With Partners') + ul([
   'Exact remittance timing on Shield buyouts and ELP accelerated elections',
   'Measured monthly cancellation by program (replaces the 15% placeholder as data arrives)',
   'Milestone: TCPA liability allocation, excluded states, exit terms'], 'b sm') +
 '<div class="sig"><div>Funding Tier LLC · by Nathan Pottish, Manager · Date</div><div>Paul Dillenback · Date</div></div></div></div>', doc, 18, T))

write('investment-proposal.html', 'Funding Tier — Investment Proposal', P)
print('proposal pages', len(P))
