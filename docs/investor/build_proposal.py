import json
from pkg_common import *
DE = json.load(open(HERE + '/deal-economics.json'))
S1S, S1T, S2S, S2T = sc('S1', 'SAFE'), sc('S1', 'TARGET'), sc('S2', 'SAFE'), sc('S2', 'TARGET')
S1P, S2P = sc('S1', 'POSSIBLE'), sc('S2', 'POSSIBLE')
R0S, R1S = sc('R0', 'SAFE'), sc('R1', 'SAFE')
SH15, SH25 = DE['shield']['15000'], DE['shield']['25000']
doc = 'Investment Proposal'; T = 18; P = []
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
PHONE = 0  # Plan D: Shield absorbs phone minutes (Nathan, Dec 18; Adam, Dec 17 call), so no phone cost is added

P.append(cover('Investment Proposal',
 'Proposed $100,000 capital contribution for a 30% membership interest in Funding Tier LLC: return of capital ahead of the 70 / 30 profit split, formula-based buyback options, shared governance controls, and a base-case operating plan that is profitable on conservative assumptions.',
 [('Prepared for', 'Paul Dillenback'), ('Prepared by', 'Nathan Pottish, Manager · Funding Tier LLC'), ('Date', DATE),
  ('Version', '3.0 — $100,000 runway; revised for Paul\'s sixteen points (page 16); Plan D, Shield-supplied representatives (page 17)'), ('Exhibits', 'A Term Sheet · B Business Plan · C Compensation Schedule · D Operating Playbook'), ('Live model', 'ai.fundingtier.com → Admin → Operating Model → Growth Plan')]))

# 1 Mission + executive summary
P.append(page('Investment Proposal · 1', 'Mission And Executive Summary',
 'Funding Tier LLC (the "Company") enrolls consumers in debt-relief programs offered by servicing partners and earns compensation as client payments clear. This proposal invites a $100,000 committed capital contribution for a 30% membership interest and is a non-binding expression of intent, except for the confidentiality, intellectual-property and expense provisions in Exhibit A.',
 st('Our Mission', 'aligned stakeholder interests') +
 '<div class="callout" style="font-size:9pt"><b>Stakeholder alignment.</b> Each enrolled file is structured to benefit the client (an affordable, clearly explained program), the closer (fair, timely compensation), the servicing partner (a qualified file that persists) and the members (recurring, partner-paid revenue). The objective is a scalable operation supported by disciplined marketing investment, adequate capital and a platform already in production.</div>' +
 kv([('The ask', '$100,000', '30% of Funding Tier LLC · tranches optional (page 9)'),
     ('Capital returned', 'Ahead of 70 / 30', 'after costs, reserve, tax and the Manager\'s draw, 100% of member distributions go to the Investor until $100,000 is returned'),
     ('Estimated fixed cost a month', M(FIXED), 'four Shield-supplied reps, systems, insurance, bookkeeping and back office · owed whether or not any file enrolls'),
     ('If nothing enrolls', f'Capital used up in month {used_up(NON)}', 'no revenue is assumed or guaranteed; the $100,000 can be lost in whole or in part')]) +
 '<div class="cols c2">' +
 '<div>' + st('Investment Highlights') + ul([
   '<b>Operating infrastructure in production.</b> ai.fundingtier.com is a hybrid operational system for deal routing, scripting, training, recruiting, payout reconciliation and modeling, integrated with the marketing and automation platform on its Krest Marketing sub-account (app.krestmarketing.com). It can add scalable call-center technology as needed.',
   '<b>Diversified program offering.</b> Validation first (the enrollment priority), then settlement, resolution and tax resolution, each on a partner schedule.',
   '<b>Strategic partnership with Shield Services.</b> Shield Services (Consumer Shield) is the Company\'s principal servicing partner for debt validation and a strategic relationship in onboarding, training and operational structuring. Expanded collaboration, including Shield-supplied representatives (Plan D, page 17), is under discussion; no definitive agreement exists and related figures are estimates.',
   '<b>Credit-data capability.</b> A TransUnion credit-data gateway for mail prescreening is built. An Array integration (target February 1, 2027) is intended to lower credit-pull costs and support soft-pull qualification (page 16); Array minimums ($0 through February 2027, then $500, $750 and $1,000 a month) are budgeted as overhead.',
   '<b>Investor transparency.</b> The Investor sees the same dashboards and bank view.']) + '</div>' +
 '<div>' + st('Base-Case Operating Strategy') + '<div style="font-size:8.4pt;font-style:italic;margin:0 0 5px;line-height:1.35">The base case, not a fixed commitment: the Manager adjusts marketing, staffing and program mix against measured results (close rate, first-payment rate, cancellation, cost per paid file) to maximize profitability, within Exhibit A limits.</div>' + ol([
   '<b>Staffing (initial set-up).</b> Four representatives supplied by Shield Services at an estimated $1,000 per representative per week, with Shield supplying the calls (Plan D, estimate; no priced agreement has been received). Plans A, B and C (page 5) are alternatives.',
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
_groups = [(_progs[0]['min'], _progs[2]['max'], _progs[0])] + [(g['min'], g['max'], g) for g in _progs[3:]]   # the three bands under $10,000 pay the same
def _band(lo, hi):
    return f'${lo:,.0f}' + ('+' if hi is None else f' – ${round(hi):,.0f}')
_rows = []
for lo, hi, pg in _groups:
    rate = _BO['high'] if pg['min'] >= _BO['highMin'] else _BO['std']
    _rows.append([_band(lo, hi), M(pg['payment']), '−' + M(_BO['admin']), P0(rate * 100), (M(pg['buyout']), 'n g'), M(pg['buyout'] - 250), M(pg['perp'])])
P.append(page('Investment Proposal · 3', 'How Funding Tier Is Paid — Shield File Buyouts First',
 'For the first six months Funding Tier plans to take Shield Services file buyouts to recover cash quickly: one payment per file, about a month after enrollment, once the client\'s first payment clears. Nothing is paid on a file that does not clear, and nothing here is guaranteed.',
 st('How One Buyout Is Calculated', 'worked example: a $17,500 file') +
 '<div class="wf">' + ''.join(f'<div class="nd" style="--c:{c}"><div class="k">{k}</div><div class="t">{t}</div><div class="d">{d}</div></div>' + ('<div class="a">›</div>' if n < 4 else '') for n, (k, t, d, c) in enumerate([
   ('Step 1 · Client pays', '$320 a month', 'Program payment, $15,000 to $19,999 of debt', 'var(--teal)'),
   ('Step 2 · Admin fee', '− $40 = $280', 'Shield\'s fee on each payment', 'var(--blue)'),
   ('Step 3 · Our share', '× 65% = $182', '100% on files of $20,000 or more', 'var(--amber)'),
   ('Step 4 · Six months', '× 6 = $1,092', 'Six months of our share, paid as one lump', 'var(--purple)'),
   ('Step 5 · Cash in', '$1,092 per file', 'About a month after the first client payment', 'var(--green)')])) + '</div>' +
 st('Shield Services Buyout By File Size', 'Plan D rep pay is $250 to $350 a paid file; $250 shown') +
 table([('Debt enrolled', ''), ('Client pays / mo', 'n'), ('Admin fee', 'n'), ('Our share', 'n'), ('Buyout (× 6)', 'n'), ('Left after $250 rep pay', 'n'), ('Perpetual over 36 months, if nobody cancels', 'n')],
  _rows, 'xs', ['1.6in', '1.1in', '0.8in', '0.8in', '1.1in', '1.4in', '2.3in']) +
 st('Why Buyouts First, And What We Do Not Control') + ul([
   '<b>Cash in month 2.</b> A buyout is about 3.9 months of full payments (6 months of our 65% share) in one payment; on files under $20,000 the perpetual would take four payments to catch up.',
   '<b>The trade-off.</b> A buyout gives up the long stream: on a $17,500 file, ' + M(SHO['programs'][4]['perp']) + ' over 36 months if the client never cancels, against ' + M(SHO['programs'][4]['buyout']) + ' now. The election is made file by file and reviewed after six months.',
   '<b>Not in our control.</b> The first payment must clear or there is no buyout; files of $20,000 and over pay at 100% (a $25,000 file: $380 × 6 = $2,280); and Shield\'s terms for Plan D are unsigned.'], 'b sm') +
 st('All Programs, In Enrollment Priority Order') +
 table([('Program', ''), ('Partner', ''), ('Payout to Funding Tier', ''), ('When it arrives', '')], [
  ['<b>Debt Validation</b> (first)', 'Shield Services', 'Buyout or perpetual (above)', 'Buyout: month after first payment'],
  ['<b>Debt Settlement</b>', 'Level Debt', '8% of enrolled debt, once' + math('$15,000 × 8% = $1,200; clawed back if payment 2 missed'), 'Month 2, after first payment clears'],
  ['<b>Debt Resolution</b>', 'Elite Legal Practice', 'Payments 1–2 pass through less $4; from payment 3, 60% of (draft − $84) monthly', 'Monthly'],
  ['<b>Tax Resolution</b>', 'Milestone Tax Solutions', '50% of the $500 Phase 1 fee; 40–60% of the ~$5,000 Phase 2 fee', 'As each payment clears'],
 ], 'xs', ['1.3in', '1.5in', '5.4in', '2.4in']), doc, 3, T,
 where='Business Plan §6–§7 for every program at $15k and $25k · Election Planner on ai.fundingtier.com'))

# 4 Team plan
P.append(page('Investment Proposal · 4', 'The Team: Plans A, B, C And D',
 'The initial set-up is Plan D: four representatives supplied by Shield Services at an estimated $1,000 per representative per week (page 17). Plans A, B and C are the alternatives and the fallback if Shield\'s terms are not agreed in writing. HR services are not needed until in-house US closers are hired.',
 '<div class="cols c3">' +
 '<div class="card" style="--c:var(--teal)"><h3>Plan A — Egypt closers via CallBlade</h3><div class="sub">Referred by Shield Services · experienced in Shield enrollments</div>' + ul([
   '<b>$12 / hour</b>, minimum 3 full-time closers (the vendor\'s floor)',
   '1–2 week paid trial; underperformers replaced from the same source; the model assumes 60% of planned deals in month 1 and 85% in month 2 while training and script refinement happen',
   'KPI bonus 3–6% of monthly hourly pay for exceptional performance (page 10 and Exhibit C)',
   f'Seat cost {M(S1S["seatCost"])} / month all-in' + math(f'$12 × 40 hrs × 4.333 wks = $2,080 + 4.5% bonus = {M(S1S["seatCost"])}'),
   'No commission; files they close keep 100% of the payout'], 'b sm') + '</div>' +
 '<div class="card" style="--c:var(--blue)"><h3>Plan B — a cheaper BPO elsewhere</h3><div class="sub">Phone-sales and debt experience required</div>' + ul([
   'Philippines, Latin America or South Africa floors at $6–$10 / hour',
   'Same trial, same KPIs, same bonus structure',
   'Only if Plan A fails its trial or cannot staff 3 seats',
   'Scripts, router and QC are identical — the vendor plugs into the same system',
   'Risk: accent and debt-program knowledge; mitigated by the Shield-first 90 days'], 'b sm') + '</div>' +
 '<div class="card" style="--c:var(--purple)"><h3>Plan C — one US closer on a draw</h3><div class="sub">Well-vetted, virtual, any state · 30-day trial</div>' + ul([
   'W-2 inside sales must earn at least state minimum wage every week, so a draw against commission is required (Exhibit B §9 lists every state)',
   f'Seat cost {M(S2S["seatCost"])} / month before commission' + math('$16.90 × 40 × 4.333 + payroll taxes'),
   'Commission: 0.75–1.25% of enrolled debt (settlement) or $275–$400 per file (validation / resolution), paid when the file pays',
   'Best sourced from debt-relief hubs: Arizona, Texas, Florida, New York, California — National Debt Relief and Americor already hire this role remotely',
   'HR provider engaged only when this plan is used'], 'b sm') + '</div></div>' +
 '<div class="card" style="--c:var(--navy);margin-bottom:6px"><h3>Plan D — Reps supplied by Shield Services</h3><div class="sub">Four reps inside Shield, selling the Consumer Shield program · Shield supplies the calls · details on page 17</div>' + ul([
   '<b>Estimate as of December 20, 2026</b>, from verbal terms from Adam Robles (Shield Services); no final priced contract or agreement has been received',
   '<b>$1,000 per rep per 40-hour week</b> ($17,333 a month for four). Shield hires, trains, manages and replaces the reps; no Company payroll, HR provider or per-call transfer fee',
   '<b>Shield absorbs the reps\' phone minutes</b> (verbal, not yet in writing). The Company pays credit pulls and documents ($1,500 a month) and the direct cost of its own Funding Tier system usage, SMS, email, phone and AI ($552 a month)',
   'Commission only, paid on files whose first payment cleared; staffing and payout kept in separate agreements through Entity B (Exhibit G), Shield as employer of record',
   '<b>The initial set-up on which every projection in this proposal is based.</b> If Shield\'s terms are not agreed in writing, the Company moves to Plan A, B or C, and the figures change'], 'b sm') + '</div>' +
 '<div class="cols c2">' +
 '<div>' + st('Hours Of Operation') + ul([
   '<b>Shield Services unit (Plan D): 9:00 AM – 5:00 PM Eastern (6:00 AM – 2:00 PM Pacific)</b>, to be confirmed in writing',
   '<b>West Coast sales unit, to start: Monday–Friday 9:00 AM – 6:00 PM Pacific; Saturday 9:00 AM – 3:00 PM Pacific</b> (clock-in window enforced in the system)',
   '<b>Later: Monday–Friday 6:00 AM – 6:00 PM Pacific</b> as the unit expands; Saturday stays 9:00 AM – 3:00 PM',
   'Closers work 8-hour shifts inside their window; Plan A would be on the US day shift'], 'b sm') + '</div>' +
 '<div>' + st('When A Lead Or Manager Is Added') + ul([
   '<b>One operator can train and monitor up to 3 closers</b> while closing — the launch roster is sized to that limit',
   '<b>At the 4th closer, promote or hire a team lead</b> (US W-2, $22–$26 / hour + a 0.1–0.25% override on team volume); one lead per 5–6 closers',
   'The lead runs daily huddles, QC review and vendor disputes so Nathan stays on enrollments and the partner relationship'], 'b sm') + '</div></div>', doc, 5, T,
 where='Business Plan §8–§9 · Playbook §3'))

# 5 Marketing mix
sl = SLIDE['cases']['SAFE']; cpd = sl['costPerDeal']
P.append(page('Investment Proposal · 5', 'Where The Calls Come From',
 'Under Plan D Shield supplies the calls; under Plans A to C, purchased live transfers fill the seats from day one. Mail and paid social cost more per call because the caller is higher-intent: a mail response is a household choosing a loan swap or debt relief; a social call is someone who went looking. Both should carry larger debt, close more often and lean toward settlement — target 25% of volume, never more than 50%.',
 '<div class="cols c3">' +
 '<div class="card" style="--c:var(--teal)"><h3>Live transfers — the standard election</h3>' + ul([
   '<b>$14 per call, 2-minute buffer</b>: we pay only if the caller stays on 2 minutes',
   f'Cost per deal {M(cpd["transfer"])}' + math('$14 ÷ 15% close'),
   'Typical enrolled debt $15,000; vendors can fill well beyond the launch roster',
   'Closers are trained to qualify or disqualify fast for higher stated debt loads; <b>income verification is the payment-propensity test</b> — no file without it'], 'b sm') + '</div>' +
 '<div class="card" style="--c:var(--blue)"><h3>Direct mail on TransUnion data</h3>' + ul([
   '$25,000 of maxed-out revolving debt is the <b>floor</b>; target band $25,000–$250,000',
   f'Cost per deal {M(cpd["mail"])}' + math('$0.80 / piece ÷ 1.25% response ÷ 70% qualified ÷ 20% close'),
   'Firm-offer-of-credit structure through the lender partner; attorney-reviewed creative',
   'Starts after the reserve is met; sized to replace 25% of transfer volume'], 'b sm') + '</div>' +
 '<div class="card" style="--c:var(--purple)"><h3>Paid social, and our own data campaigns</h3>' + ul([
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

# 6 Plan D scenarios and downside cases
def prow(r, label):
    lo, lm = low12(r); u = used_up(r)
    return [f'<b>{label}</b>', f"{r['perRepWeek']:.2f}" if r['perRepWeek'] and r['key'] not in ('none',) else '0', P0(r['clear'] * 100) if r['key'] != 'none' else '—',
            f"{r['steadyPaid']:.0f}", M(r['steadyRev']), M(r['steadyRep']), M(r['steadyFixed']), (M(r['steadyNet']), 'n g' if r['steadyNet'] > 0 else 'n r'),
            M(r['y1']), (M(r['months'][5]['bank']), 'n r' if r['months'][5]['bank'] < 0 else 'n'), M(r['m12bank']), (f'Month {u}' if u else 'Not in 24 months', 'n r' if u else 'n')]
phdr = [('Case', ''), ('Enrolled / rep / wk', 'n'), ('First pay clears', 'n'), ('Paid files / mo', 'n'), ('Revenue / mo', 'n'), ('Rep commission', 'n'), ('Fixed costs', 'n'), ('Net / mo (steady)', 'n'), ('Year-1 net', 'n'), ('Bank, month 6', 'n'), ('Bank, month 12', 'n'), ('Capital used up', 'n')]
BE_SMALL = FIXED / (CUT['payout'] - 250); BE_AVG = FIXED / (AVG['payout'] - 250)
P.append(page('Investment Proposal · 6', 'Plan D Scenarios And Downside Cases',
 'Initial set-up: four Shield-supplied representatives at an estimated $1,000 per representative per week. These are estimates, not forecasts. Shield\'s volume range is Shield\'s own estimate, not Funding Tier\'s measured result; no priced agreement has been received. Every case uses its own first-payment clear rate. Cash applies a one-month lag between enrollment and the buyout payment and a 60% / 85% / 100% ramp over the first three months. No case is a floor or a guarantee, and the capital can be lost in whole or in part.',
 st('Steady-State Month (Average Of Months 19–24) And First-Year Cash', 'starting bank $100,000 · before the Manager\'s draw, taxes and distributions') +
 table(phdr, [prow(EXC, 'Exceptional Month'), prow(AVG, 'Average Profitable Month'), prow(CUT, 'Shield Low-Estimate Month'), prow(LOS, 'Losing Month'), prow(Z1, 'One month of zero enrollments, then Average'), prow(Z2, 'Two months of zero enrollments, then Average'), prow(NON, 'No enrollments at all')], 'xs',
  ['2.55in', '0.65in', '0.6in', '0.6in', '0.8in', '0.8in', '0.75in', '0.85in', '0.85in', '1.05in', '0.8in', '0.85in']) +
 '<div class="cols c3">' +
 '<div>' + st('What Moves The Number') + ul([
   f'<b>Fixed cost comes first.</b> {M(FIXED)} a month is owed from the first week whether or not any file enrolls; revenue arrives about a month after the first client payment clears.',
   f'<b>Break-even needs volume.</b> About {BE_SMALL:.0f} paid files a month on the smallest files ({M(CUT["payout"])} each) or about {BE_AVG:.0f} on the average mix ({M(AVG["payout"])} each), after {M(250)} a file in representative commission.',
   '<b>First-payment clear rate is the largest swing.</b> It is Shield\'s program risk and ours: a client who does not make the first payment pays us nothing.'], 'b sm') + '</div>' +
 '<div>' + st('There Is No Floor On The Bank Balance') + ul([
   f'<b>With no enrollments the $100,000 is used up in month {used_up(NON)}.</b> With one month of zero enrollments the lowest bank in year 1 is {M(low12(Z1)[0])}; with two, {M(low12(Z2)[0])}. A third or fourth month would take it lower still.',
   f'<b>The Losing Month case uses up the capital in month {used_up(LOS)}.</b> A business that stays there loses money every month.',
   'The cases show how the model behaves under stated assumptions. No case shows the lowest the bank can reach.'], 'b sm') + '</div>' +
 '<div>' + st('Why Numbers Are Not Promises') + ul([
   'Volume, close rate, first-payment rate, cancellation and the payout per file are all estimates and change with actual results; the model is re-run with actuals monthly.',
   'Shield\'s terms are unsigned: a change in the weekly fee, the payout schedule or Shield\'s remittance timing changes every figure.',
   'Not included: the Manager\'s draw (paid only from profit), tax, growth marketing, the optional guaranteed draw, any legal or filing cost above the placeholder, and tax resolution (upside only).'], 'b sm') +
 where('Business Plan §11 · Growth Plan → Bottom Line') + '</div></div>', doc, 7, T))

# 7 KPIs, sensitivity and month by month, Plan D
def pdrows(r, ms=(1, 2, 12)):
    return [[f'Month {m["mo"]}', f"{m['enrolled']:.0f}", f"{m['paid']:.0f}", M(m['rev']), (M(m['net']), 'n g' if m['net'] >= 0 else 'n r'), (M(m['bank']), 'n r' if m['bank'] < 0 else 'n')] for m in r['months'] if m['mo'] in ms]
pdh = [('', ''), ('Gross enrolled', 'n'), ('Paid (net)', 'n'), ('Revenue in', 'n'), ('Net', 'n'), ('Bank', 'n')]
_m1 = AVG['months'][0]
SENS, DEBT = PD['sens'], PD['debtCases']
def _sr(r, label):
    rm = r['reserveMet']
    return [label, f"{r['clear']*100:.0f}%", f"{r['months'][-1]['enrolled']:.0f}", f"{r['steadyPaid']:.0f}", M(r['steadyNet']), M(r['y1']), M(r['m12bank']), f'Month {rm}' if rm else 'Not met']
sh = [('Scenario', ''), ('First-pay rate', 'n'), ('Gross / mo', 'n'), ('Paid / mo', 'n'), ('Net / mo (steady)', 'n'), ('Year-1 net', 'n'), ('Bank, month 12', 'n'), ('Reserve met', 'n')]
dh2 = [('Average debt per file', ''), ('Buyout / paid file', 'n'), ('Net / mo (steady)', 'n'), ('Year-1 net', 'n'), ('Bank, month 12', 'n')]
P.append(page('Investment Proposal · 8', 'Plan D — The KPIs That Matter, Sensitivity And Month By Month',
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
   '<b>Why first-pay rate matters:</b> each five points moves the steady month by about ' + M((SENS[1]['steadyNet'] - SENS[0]['steadyNet'])) + '. <b>Why debt size matters more:</b> from $20,000 of debt the buyout uses 100% of the payment less $40, not 65%, so a file steps up from ' + M(DEBT[2]['payout']) + ' to ' + M(DEBT[3]['payout']) + '.',
   '<b>Test any KPI in the simulator.</b> The Shield Payouts simulator on ai.fundingtier.com changes first-pay rate, gross enrollments, debt per file and rep pay one at a time. It is a test tool, not a forecast.',
   '<b>Marketing decision.</b> If Shield transfers miss the benchmarks (first-pay rate near 55%, enough files at $20,000+ of debt), the Manager decides how much marketing to add, within the budget and bank rules on page 9.',
   f'<b>Month 1 costs {M(_m1["fixed"])}</b> before any enrollment pays, including a {M(PC["setupOnce"])} placeholder for legal and set-up (not quoted). Slow-start low: {M(low12(Z2)[0])}, month {low12(Z2)[1]}. No scenario is a floor or guarantee.'], 'b sm') +
 where('Shield Payouts simulator on ai.fundingtier.com · Business Plan §11 shows every case for 24 months'), doc, 8, T))

seat1, seat2 = SHIELD_SEAT, S2S['seatCost']
res = RES
P.append(page('Investment Proposal · 8', 'Decision Rules With Dollar Thresholds',
 'Every hire, every marketing dollar and every distribution follows a rule both members can read off the bank balance and the accounts receivable. The dashboard shows each rule in green, amber or red every morning.',
 table([('Decision', ''), ('Rule', ''), ('Dollar threshold on the launch plan', ''), ('Who decides', '')], [
  ['<b>Add a closer</b>', 'Capacity fully used for 2 consecutive months <b>and</b> bank ≥ reserve target + 3 months of the new seat', f'Shield-supplied seat: bank ≥ {M(res + 3 * seat1)}' + math(f'{M(res)} reserve + 3 × {M(seat1)}') + f'US seat: bank ≥ {M(res + 3 * seat2)}' + math(f'{M(res)} reserve + 3 × {M(seat2)}'), 'Operator, within the approved roster plan; both members above rep level'],
  ['<b>Add a team lead</b>', 'On the 4th closer, or when QC review falls behind 48 hours', f'Bank ≥ {M(res + 3 * 4500)}' + math(f'{M(res)} + 3 × $4,500 lead cost'), 'Both members'],
  ['<b>Start a marketing test</b>', 'Reserve met <b>and</b> bank ≥ reserve + 2 months of the test budget; seats have room for the inbound', f'Tier 1 mail ($12k / mo): bank ≥ {M(res + 24000)}' + math(f'{M(res)} + 2 × $12,000'), 'Operator within budget (+25% flex); Tier 3 ($90k+) both members'],
  ['<b>Scale a channel</b>', 'Two consecutive months at or under target cost per enrolled file <b>and</b> first-pay rate within 5 points of transfers', f'Mail target ≤ {M(cpd["mail"])} per file; social ≤ {M(cpd["social"])}', 'Operator; reported weekly'],
  ['<b>Cut a channel</b>', 'Cost per enrolled file 25% over target for 2 months, or first-pay rate 10 points under transfers', f'Mail > {M(cpd["mail"] * 1.25)} per file; social > {M(cpd["social"] * 1.25)}', 'Operator, immediately'],
  ['<b>Distribute</b>', 'Bank ≥ reserve target + accounts receivable due within 30 days is <b>not</b> counted; distribute the excess monthly by the waterfall', f'Bank > {M(res)} after the month\'s commission run', 'Monthly close, both members see the calculation'],
  ['<b>Hold / pause hiring</b>', 'Bank below reserve target for 2 months, or first-pay rate under 50% for 2 months', f'Bank < {M(res)}', 'Automatic; reviewed at the monthly KPI meeting'],
 ], 'sm', ['1.3in', '3.6in', '3in', '2in']) +
 '<div class="cols c2">' + ul([
   '<b>Accounts receivable</b> means payouts the partners owe for files that have already made their first payment. It is tracked by the reconciliation engine and shown beside the bank balance, but a distribution is never paid out of it.',
   '<b>Reserve target</b> = 6 months of fixed overhead (labor, software, telephony, insurance) + a chargeback buffer. It is recalculated monthly as the team grows.'], 'b sm') +
 ul(['<b>Reserve and proceeds sit in a high-yield interest-bearing business account</b> under dual control; the operating account holds one month of spend.',
   '<b>Why these thresholds:</b> three months of a seat is the longest a new closer can run before their files pay; two months of a test is the shortest honest read of a channel.'], 'b sm') + '</div>', doc, 9, T,
 where='Playbook §6 · Growth Plan → Month by Month signals'))

# 9 Use of funds / capital unlocks
P.append(page('Investment Proposal · 9', 'What The $100,000 Unlocks',
 'In dollars: what the capital pays for, when it is spent, and the two ways to fund it. The $100,000 is runway for fixed costs, not a reserve and not a guarantee; the choice of tranches or a lump sum is Paul\'s.',
 '<div class="cols c2">' +
 '<div>' + st('Use Of Funds — First 6 Months, Plan D (Estimate)') +
 table([('Line', ''), ('Amount', 'n')], [
  ['Shield-supplied representatives × 6 months' + math('$1,000 × 4 reps × 52 weeks ÷ 12 × 6'), M(PC['feeMonthly'] * 6)],
  ['Credit pulls and documents × 6' + math('$375 × 4 reps × 6'), M(PC['services'] * 6)],
  ['Funding Tier system usage and AI at direct cost × 6' + math('$125 + $97 + $330 = $552 a month'), M(PC['system'] * 6)],
  ['E&O insurance × 6', M(PC['eo'] * 6)],
  ['Array platform minimums (months 4–6)' + math('$500 + $500 + $750'), '$1,750'],
  ['Bookkeeping and accounting × 6 (placeholder, not quoted)' + math('$500 × 6'), M(PC['bookkeeping'] * 6)],
  ['Legal and set-up (placeholder, not quoted)', M(PC['setupOnce'])],
 ], 'sm', ['6in', '1.4in'], tot=['Fixed cost committed in the first 6 months', (M(PC['feeMonthly'] * 6 + PC['services'] * 6 + PC['system'] * 6 + PC['eo'] * 6 + 1750 + PC['bookkeeping'] * 6 + PC['setupOnce']), 'n')]) +
 '<div class="callout" style="margin-top:6px"><b>This table assumes no revenue, and none is guaranteed.</b> ' + f'Representative commission ($250 to $350 a paid file) is owed only when files pay and is not in the table. In the Average case revenue in months 2–6 is {M(sum(m["rev"] for m in AVG["months"][1:6]))}; in the Losing Month case it is {M(sum(m["rev"] for m in LOS["months"][1:6]))}. If nothing enrolls the $100,000 is used up in month {used_up(NON)}.</div></div>' +
 '<div>' + st('Two Ways To Fund It — Paul\'s Choice') +
 table([('', ''), ('Three tranches ($40,000 / $30,000 / $30,000)', ''), ('$100,000 at closing', '')], [
  ['<b>Timing</b>', 'Closing, month 2, month 3; interest issued pro rata to each tranche (12% / 9% / 9%)', '100% at closing; 30% issued at once'],
  ['<b>Cash on day one</b>', f'$40,000 — about {40000 / (PC["steadyFixed"]):.1f} months of fixed cost; month 1 alone is {M(AVG["months"][0]["fixed"])}', f'$100,000 — about {100000 / PC["steadyFixed"]:.1f} months of fixed cost with no revenue. It is runway, not the {M(RES)} reserve target, which is built from profit'],
  ['<b>Team size at launch</b>', 'Four Shield-supplied representatives (estimate)', 'Four Shield-supplied representatives; more only by a both-member action once the reserve target is met'],
  ['<b>Marketing test</b>', 'Only after the reserve target is met, which depends on results', 'Same: only after the reserve target is met'],
  ['<b>Operator capacity</b>', 'Shield hires, trains and manages the representatives (estimate)', 'Same; the lump sum extends the runway, it does not speed up volume'],
  ['<b>Risk to Paul</b>', 'Timing only: tranches 2 and 3 are paid on fixed dates (first day of months 2 and 3), before the first payouts arrive, so they are not a test of results', 'All capital is committed at closing; the amount at risk is the same'],
 ], 'sm', ['1.3in', '2.2in', '2.4in']) +
 ul(['<b>Either way the $100,000 is at risk.</b> The tranches spread the payment dates; they do not reduce the loss if enrollments are slow. Capital not yet spent sits in the high-yield account either way.'], 'b sm') + '</div></div>', doc, 10, T,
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
   'Capital partner with full information rights: live dashboards, bank view, the model, monthly P&amp;L by the 15th, quarterly review, K-1',
   '<b>May help operate</b> — vendor sourcing, hiring, finance, partner relationships — in any role both members agree to in writing, with duties and any pay set at the time',
   'Co-signer on every account; one of the two approvals above $10,000; one of the two votes on both-member actions',
   'Brings accounting and HR providers at his expense (HR engaged only when US W-2 closers are hired)'], 'b sm') + '</div></div>' +
 st('What The Control Terms Mean') +
 table([('Term', ''), ('What it means in practice', ''), ('Example', '')], [
  ['<b>Dual control above $10,000</b>', 'Any single payment, transfer or purchase over $10,000 needs both members to approve it at the bank before it goes out. It applies per transaction, including a one-time purchase. Routine payroll, transfer-vendor invoices and software under $10,000 are the Manager\'s alone.', 'A $12,000 mail drop: both approve. A $9,000 vendor invoice: Manager approves. Two $6,000 payments to the same vendor in a week: flagged for both.'],
  ['<b>Debt over $25,000 or any guarantee</b>', 'The company may not borrow more than $25,000 in total, or sign any loan, lease or vendor contract that one member personally guarantees, without both members agreeing. Below $25,000 (a software plan, a short vendor net-30) is routine.', 'A $30,000 line of credit, an office lease, or a personal guarantee on a transfer vendor\'s terms: both members.'],
  ['<b>Both-member actions</b>', 'Issuing equity, selling the company or its software, changing a program partner or the commission plan, hiring above rep level, related-party payments, expansion events (office, Tier 3 marketing, back-end servicing), new bank or card accounts, amending the operating agreement.', 'Adding a second validation partner: both. Replacing one transfer vendor with another: Manager.'],
  ['<b>Operating cadence</b>', '<b>Daily briefing</b> (calls, files, first-pays, bank) · <b>weekly recap</b> (per-closer KPIs, vendor quality, cost per file) · <b>monthly KPI review</b> (P&amp;L, waterfall, hire / invest / hold decision, minuted). An AI-powered dashboard reports what to continue, cut or improve.', 'Monday 8 AM briefing in the shared channel; Friday recap; the 15th of the month review.'],
  ['<b>Deadlock</b>', 'If both-member action is not agreed: a mediation step, then status quo (no action).', 'Disagreement on an office lease → stays virtual.'],
 ], 'sm', ['1.6in', '5.4in', '2.9in']), doc, 11, T, where='Term Sheet (Exhibit A) · Playbook §1–§2'))

# 11 Waterfall & founder comp
P.append(page('Investment Proposal · 11', 'Distribution Waterfall And Operator Compensation',
 'Nathan is a day-to-day operator who also closes files. He is paid through the distribution agreement — a draw and a performance bonus — never a commission on his own enrollments. Here is the order money moves in, and two worked months.',
 '<div class="wf">' +
 ''.join(f'<div class="nd" style="--c:{c}"><div class="k">{k}</div><div class="t">{t}</div><div class="d">{d}</div></div>' + ('<div class="a">›</div>' if i < 6 else '') for i, (k, t, d, c) in enumerate([
   ('Step 1', 'Operating costs', 'Labor, transfers, software, US closer commission net of clawbacks, marketing within budget', 'var(--teal)'),
   ('Step 2', 'Operating reserve', '6 months of overhead + chargeback buffer, held in the high-yield account', 'var(--blue)'),
   ('Step 3', 'Tax distributions', 'Each member\'s share of taxable income × the CPA\'s assumed rate, quarterly', 'var(--amber)'),
   ('Step 4', 'Manager draw', '$10,000 / month, paid only in a profitable month; $12,500 after 3 straight profitable months', 'var(--purple)'),
   ('Step 5', 'Capital returned', 'After steps 1–4 (including the Manager\'s draw), 100% of member distributions to Paul until $100,000 is returned', 'var(--navy)'),
   ('Step 6', 'Accrued draw', 'Any Manager draw skipped in loss months, without interest', 'var(--mut)'),
   ('Step 7', '70 / 30', 'Remaining profit 70% Nathan, 30% Paul; Manager bonus 10% of profit above $20k / mo, quarterly, after payback', 'var(--green)')])) + '</div>' +
 '<div class="cols c2">' +
 '<div>' + st('Worked Month A — Month 6, Average Case', 'reserve already met') +
 table([('Line', ''), ('Amount', 'n')], [
  ['Net profit after every operating cost (step 1)', M(AVGO['months'][5]['net'])],
  ['Reserve top-up (step 2) — already at target', '$0'],
  ['Tax distributions (step 3), est. 30% of profit' + math(f'{M(AVGO["months"][5]["net"])} × 30% → 70 / 30 to members'), '-' + M(AVGO['months'][5]['net'] * 0.30)],
  ['Manager draw (step 4)', '-$10,000'],
  ['To Paul — capital returned (step 5), after the draw', (M(AVGO['months'][5]['net'] * 0.70 - 10000), 'n g')],
 ], 'sm', ['5.2in', '1.3in'], tot=['Paul\'s cumulative payback after this month', (M(sum(max(0, m['net'] * 0.7 - 10000) for m in AVGO['months'][AVGO['reserveMet']-1:6])), 'n')]) + '</div>' +
 '<div>' + st('Worked Month B — A Steady Month After Payback', 'steady month, Average case') +
 table([('Line', ''), ('Amount', 'n')], [
  ['Net profit after every operating cost', M(AVGO['net'])],
  ['Tax distributions, est. 30%', '-' + M(AVGO['net'] * 0.30)],
  ['Manager draw', '-$12,500'],
  ['Manager performance bonus' + math(f'({M(AVGO["net"])} − $20,000) × 10%'), '-' + M((AVGO['net'] - 20000) * 0.10)],
  ['Distributable', M(AVGO['net'] * 0.70 - 12500 - (AVGO['net'] - 20000) * 0.10)],
  ['→ Paul 30%', (M((AVGO['net'] * 0.70 - 12500 - (AVGO['net'] - 20000) * 0.10) * 0.30), 'n g')],
  ['→ Nathan 70% (plus draw and bonus above)', (M((AVGO['net'] * 0.70 - 12500 - (AVGO['net'] - 20000) * 0.10) * 0.70), 'n g')],
 ], 'sm', ['5.2in', '1.3in']) + '</div></div>' +
 ul([f'<b>Payback timing on this path:</b> Paul\'s $100,000 is returned in roughly {max(1, round(100000 / max(1, (AVGO["months"][11]["net"] * 0.7 - 10000))))} months of mature profit after the reserve is met — about month {AVGO["reserveMet"] + max(1, round(100000 / max(1, (AVGO["months"][11]["net"] * 0.7 - 10000))))} in the Average case, and only if that case holds. Tax rate is illustrative; the CPA sets it.'], 'b sm'), doc, 12, T, where='Term Sheet — Distributions, Manager Compensation'))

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
  ['Trailing-12-month net profit after Manager comp' + math('steady month × 12 − draw − bonus'), M(AVGO['net'] * 12 - 12500 * 12 - (AVGO['net'] - 20000) * 0.1 * 12), M(EXCO['net'] * 12 - 12500 * 12 - (EXCO['net'] - 20000) * 0.1 * 12)],
  ['Company value at 3.0×', M(3 * (AVGO['net'] * 12 - 12500 * 12 - (AVGO['net'] - 20000) * 0.1 * 12)), M(3 * (EXCO['net'] * 12 - 12500 * 12 - (EXCO['net'] - 20000) * 0.1 * 12))],
  ['Price of one 5% slice' + math('5% × value × 90%'), M(0.05 * 0.9 * 3 * (AVGO['net'] * 12 - 12500 * 12 - (AVGO['net'] - 20000) * 0.1 * 12)), M(0.05 * 0.9 * 3 * (EXCO['net'] * 12 - 12500 * 12 - (EXCO['net'] - 20000) * 0.1 * 12))],
  ['Paul\'s distributions by year 5, after payback (30% share, illustrative)', M(0.3 * (AVGO['net'] * 0.7 - 12500 - (AVGO['net'] - 20000) * 0.1) * 12 * 4.5), M(0.3 * (EXCO['net'] * 0.7 - 12500 - (EXCO['net'] - 20000) * 0.1) * 12 * 4.5)],
 ], 'sm', ['3.3in', '1.6in', '1.6in']) + '</div>' +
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
    f'No floor: with no enrollments the $100,000 is used up in month {used_up(NON)}; a slow start (two zero months) takes the bank to {M(low12(Z2)[0])}',
    'Hold rule: no hiring while the bank is under the reserve target',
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
P.append(page('Investment Proposal · 16', 'Revisions In This Version — Paul\'s Sixteen Points',
 'Paul\'s December 14 response asked for sixteen changes. Most are accepted as asked or with a working change; a few keep the original position with a stated middle. Every term is in Exhibit A, page 4.',
 table([('#', ''), ('Paul asked', ''), ('Our answer', ''), ('Where', '')], [
  ['1', 'Accounting and HR as a Company expense', '<b>Accepted with changes:</b> Investor\'s expense until the reserve is met or month 6 (later of), then a Company expense at standard rates, capped at $2,000 / mo; software stays the computation of record', 'A · p.5'],
  ['2', 'An objective draw gate', '<b>Accepted with changes:</b> net profit after draw ≥ $5,000 and month-end cash up (excluding capital and receivables); no other hold trigger', 'A · p.2'],
  ['3', 'Buyback price protection', '<b>Changed:</b> two 5% slices (year 5 and year 10), so Paul keeps at least 20%; discount reduced from 20% to 10%; 3.0× formula stays; a slice never sells below Paul\'s cost; early window at $200,000, inclusive of capital', 'A · p.2'],
  ['4', 'No unpaid draw ahead of Paul', '<b>Middle:</b> catch-up capped at $60,000, interest-free, behind his payback, expiring after 24 months', 'A · p.2'],
  ['5', 'Clear performance-bonus base', '<b>Accepted:</b> profit measured before member distributions; paid only if quarter-end cash meets the reserve target', 'A · p.2'],
  ['6', 'Limit on marketing authority', '<b>Accepted with changes:</b> lesser of 25% and $3,000 / mo, once the reserve is met, notice in two business days', 'A · p.3'],
  ['7', 'Tax strategy', '<b>Accepted:</b> first CPA review completed before closing', 'A · p.5'],
  ['8', 'Program entities', '<b>Accepted in principle:</b> phased as programs are added (Exhibit G), with a spin-out right', 'A · p.4'],
  ['9', 'Legal ownership', '<b>Accepted:</b> interests issued pro rata to each tranche; voice through the both-member actions', 'A · p.4'],
  ['10', 'Death, disability, succession', '<b>Middle:</b> option and ROFR at the formula price, up to 24 months to pay, each member names a successor signatory', 'A · p.4'],
  ['11', 'State of formation', '<b>Accepted:</b> decided in one joint structure session with counsel before closing', 'A · p.4'],
  ['12', 'Litigation and insurance', '<b>Accepted:</b> cover and a litigation reserve line; defence of Company claims is a Company expense', 'A · p.4'],
  ['13', 'Master Umbrella Agreement', '<b>Accepted:</b> one agreement, non-reliance on projections, separate counsel for each party', 'A · p.4'],
  ['14', 'Contributions and valuation', '<b>Disclosed, not reopened:</b> the schedule is provided; the 30% for $100,000 stands', 'A · p.4'],
  ['15', 'Array integration date', '<b>Milestone:</b> targeted for February 1, 2027, not a condition to close; not represented as built. Two functions: a credit-pull cost saver for in-house and non-Shield enrollments (Offers Engine), and landing-page soft-pull integration for high-intent ad and organic leads', 'A · p.4'],
  ['16', 'IP and software', '<b>Accepted, narrowed:</b> perpetual, irrevocable, royalty-free, non-exclusive licence, assignable only with the business', 'A · p.5'],
 ], 'sm', ['0.3in', '2.4in', '6.2in', '0.8in']), doc, 16, T))

# 17 Runway, draw, Plan D cost basis
_sc = SHO['scenarios']
P.append(page('Investment Proposal · 17', 'The $100,000 As Runway, And The Plan D Cost Basis',
 'The $100,000 is committed so the plan can run through slow months without a second ask. It is runway for fixed costs: it is not a reserve, not a guarantee of return and not a floor on the bank balance. Plan D is the initial set-up; every figure on it is an estimate.',
 '<div class="cols c2">' +
 '<div>' + st('Runway, Not A Guarantee') + ul([
   f'<b>With no enrollments the $100,000 is used up in month {used_up(NON)}</b>; with a slow start the bank can fall to {M(low12(Z2)[0])} (two zero months). In the Losing Month case it is used up in month {used_up(LOS)}.',
   '<b>The capital is at risk in whole or in part.</b> Paul\'s capital returns from distributions only (waterfall, page 12), and distributions begin only after the reserve target is met. This proposal and Exhibit A are non-binding except confidentiality, IP and expenses.',
   '<b>Why flat:</b> a fixed figure is simple to document and lets the Manager plan fixed costs against a known amount.'], 'b sm') +
 st('Guaranteed Minimum Draw (Option)') + ul([
   '<b>What:</b> $5,000 per month for the first six months, paid even if the draw tests are not met.',
   f'<b>Cost to the runway:</b> up to $30,000 over six months, in months the tests fail. It is not in any figure in this proposal; paid in full it shortens the no-enrollment runway by roughly {30000 / PC["steadyFixed"]:.1f} months.',
   '<b>Why offered:</b> it lets the Manager run the plan full-time without the draw depending on the slowest months.'], 'b sm') +
 st('Holding Company (If Chosen)') + ul(['The founder may hold his 70% through a holding company he wholly owns. Paul\'s rights, the waterfall and the both-member actions do not change.'], 'b sm') + '</div>' +
 '<div>' + st('Plan D Monthly Cost Basis (Estimate As Of December 20, 2026)') +
 table([('Line', ''), ('Monthly', 'n')], [
  ['Shield-supplied representatives' + math('$1,000 × 4 reps × 52 weeks ÷ 12'), M(PC['feeMonthly'])],
  ['Credit pulls and documents' + math('$375 × 4 reps'), M(PC['services'])],
  ['Funding Tier system usage and AI at direct cost' + math('$125 + $97 + $330'), M(PC['system'])],
  ['E&O insurance', M(PC['eo'])],
  ['Array platform minimum' + math('$0 to month 3, then $500, $750, $1,000'), '$0 → $1,000'],
  ['Bookkeeping and accounting (placeholder, not quoted)', M(PC['bookkeeping'])],
  ['Back office (Paul pays to month 6 or the reserve, then Company expense, capped)', M(PC['backOffice'])],
 ], 'sm', ['5.2in', '1.3in'], tot=['Fixed cost a month at steady state', (M(FIXED), 'n')]) +
 ul([
   '<b>Variable:</b> representative commission of $250, $300 and $350 a paid file by monthly tier, owed only when a first payment clears.',
   '<b>One-time:</b> legal and set-up, a $5,000 placeholder (not quoted).',
   '<b>Not included:</b> the Manager\'s draw, taxes, growth marketing, the optional draw above, state filings or licences not yet priced, and any change in Shield\'s weekly fee, payout schedule or remittance timing.',
   '<b>Status:</b> verbal terms from Adam Robles (Shield Services); no final priced contract or agreement has been received, and Shield absorbing the representatives\' phone minutes is unconfirmed in writing.'], 'b sm') + '</div></div>', doc, 17, T))

# 17 Closing
P.append(page('Investment Proposal · 18', 'Closing Process And Acknowledgement',
 'Six steps from agreement to the first closer\'s first call. Counsel for each party reviews everything; the Term Sheet (Exhibit A) carries the binding confidentiality and expense terms.',
 '<div class="cols c2">' +
 '<div>' + st('Steps To Close') + ol([
   '<b>Agree the terms</b> in this proposal and Exhibit A; choose tranches or lump sum.',
   '<b>Counsel drafts</b> the Membership Interest Purchase Agreement and the Amended and Restated Operating Agreement, attaching Exhibits B (Business Plan), C (Compensation Schedule), the Accounts Schedule and the Confidentiality / IP terms, including the transfer-on-death provision for Nathan\'s interest.',
   '<b>Accountant\'s tax review</b>: partnership classification, EIN and state filings, assumed tax-distribution rate.',
   '<b>Open the accounts</b>: operating account and high-yield reserve account with both members as signers and dual control above $10,000.',
   '<b>Sign and fund</b> the first tranche (or the full $100,000); investor access to dashboards, model and bank view is live the same day.',
   '<b>Launch</b>: CallBlade trial begins; transfers switched on; Shield-first for 90 days (80% buyouts); first daily briefing the next morning.']) + '</div>' +
 '<div>' + st('Open Items To Confirm With Paul') + ul([
   'Investing personally or through an entity he controls',
   'Tranches or $100,000 at closing',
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
