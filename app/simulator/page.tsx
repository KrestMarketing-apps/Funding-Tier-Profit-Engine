import { cookies } from "next/headers";
import { COOKIE, readSession } from "../../lib/session";
import { SIM_COOKIE, isSimKey } from "../../lib/simUnlock";
import { PROGS, MID } from "../../components/shieldPayouts/model";
import { CUT_MIN, PRESETS, PUB_DEFAULTS, advanceFor, cutPayoutFor, parseInputs, payoutAtDebt, payoutFor, pctRange, simulate, type PubInputs } from "../../components/shieldPayouts/publicSim";

// Public and server-rendered: no login, no client JavaScript. Every variable is a form
// field and the result is a normal URL, so a scenario is a link and the browser's
// Print command saves it as a PDF. It shows only what Shield pays Funding Tier and
// what Funding Tier pays Shield. The one exception is rep commission, which is rendered
// only for a signed-in admin and never reaches anyone else's browser.
const REP_COMMISSION = 450;
export const dynamic = "force-dynamic";
export const metadata = { title: "Shield Services In-House Reps: Scenario Simulator", robots: { index: false, follow: false } };

const INK = "#0f172a", BODY = "#334155", MUTED = "#64748b", LINE = "#e2e8f0", TEAL = "#0f9d8a", AMBER = "#d97706";
const $ = (n: number) => (n < 0 ? "-" : "") + "$" + Math.abs(Math.round(n)).toLocaleString("en-US");
const pc = (n: number, d = 1) => (n * 100).toFixed(d) + "%";
const f1 = (n: number) => n.toFixed(1);

const cell: React.CSSProperties = { padding: "9px 10px", borderBottom: `1px solid ${LINE}`, fontSize: 12.5, textAlign: "right", fontVariantNumeric: "tabular-nums" };
const head: React.CSSProperties = { ...cell, fontSize: 10.5, fontWeight: 700, color: MUTED, textTransform: "uppercase", letterSpacing: 0.4, background: "#f8fafc" };
const left: React.CSSProperties = { textAlign: "left" };
const inp: React.CSSProperties = { width: "100%", boxSizing: "border-box", padding: "8px 10px", border: `1px solid ${LINE}`, borderRadius: 8, fontSize: 13.5, background: "#fbfdff", marginTop: 4, fontFamily: "inherit" };

function Field({ label, name, value, hint, step = "any" }: { label: string; name: string; value: number; hint?: string; step?: string }) {
  return (
    <label style={{ display: "block", fontSize: 11.5, color: BODY, fontWeight: 600 }}>
      {label}
      <input name={name} defaultValue={value} type="number" step={step} style={inp} />
      {hint && <span style={{ display: "block", fontWeight: 400, color: MUTED, fontSize: 10.5, marginTop: 2 }}>{hint}</span>}
    </label>
  );
}

function PctChart({ x }: { x: PubInputs }) {
  const W = 880, H = 300, L = 56, R = 16, T = 14, B = 50;
  const pts: { d: number; v: number }[] = [];
  for (let d = 4000; d <= 100000; d += 250) pts.push({ d, v: payoutAtDebt(d, x).payout / d });
  const maxV = Math.max(...pts.map((p) => p.v), x.settlementPct / 100) * 1.12;
  const sx = (d: number) => L + ((d - 4000) / 96000) * (W - L - R);
  const sy = (v: number) => T + (1 - v / maxV) * (H - T - B);
  const path = pts.map((p, i) => `${i ? "L" : "M"}${sx(p.d).toFixed(1)},${sy(p.v).toFixed(1)}`).join(" ");
  const yt = [0, 0.02, 0.04, 0.06, 0.08, 0.10, 0.12, 0.14].filter((t) => t <= maxV);
  const xt = [10000, 20000, 30000, 40000, 50000, 60000, 70000, 80000, 90000, 100000];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: "auto" }} role="img" aria-label="One-time buyout as a share of enrolled debt, by enrolled debt">
      {yt.map((t) => <g key={t}><line x1={L} x2={W - R} y1={sy(t)} y2={sy(t)} stroke={LINE} /><text x={L - 6} y={sy(t) + 3.5} textAnchor="end" fontSize="10" fill={MUTED}>{(t * 100).toFixed(0)}%</text></g>)}
      {xt.map((t) => <text key={t} x={sx(t)} y={H - 30} textAnchor="middle" fontSize="10" fill={MUTED}>{"$" + t / 1000 + "K"}</text>)}
      <line x1={sx(Math.max(4000, x.settleMin))} x2={W - R} y1={sy(x.settlementPct / 100)} y2={sy(x.settlementPct / 100)} stroke={AMBER} strokeDasharray="5 4" strokeWidth="2" />
      {x.settleMin > 4000 && <text x={sx(4000) + 4} y={sy(x.settlementPct / 100) - 6} fontSize="10" fill="#b45309">Settlement not available under {"$" + x.settleMin.toLocaleString("en-US")}</text>}
      <text x={W - R - 4} y={sy(x.settlementPct / 100) - 6} textAnchor="end" fontSize="10.5" fill="#b45309">Debt settlement: {x.settlementPct}% of enrolled debt, from {"$" + x.settleMin.toLocaleString("en-US")}</text>
      <path d={path} fill="none" stroke={TEAL} strokeWidth="2.4" />
      <text x={L + (W - L - R) / 2} y={H - 8} textAnchor="middle" fontSize="11" fontWeight="700" fill={BODY}>Enrolled debt on the file</text>
      <text transform={`translate(13 ${T + (H - T - B) / 2}) rotate(-90)`} textAnchor="middle" fontSize="11" fontWeight="700" fill={BODY}>One-time buyout, as % of enrolled debt</text>
    </svg>
  );
}

// This path is open in middleware, so the session cookie is verified here.
async function isAdmin(): Promise<boolean> {
  if (await isSimKey(cookies().get(SIM_COOKIE)?.value)) return true;
  const secret = process.env.SESSION_SECRET;
  if (!secret) return false;
  return (await readSession(cookies().get(COOKIE)?.value, secret))?.role === "admin";
}

export default async function Page({ searchParams }: { searchParams: Record<string, string | string[] | undefined> }) {
  const x = parseInputs(searchParams);
  const r = simulate(x);
  const qs = new URLSearchParams();
  const add = (k: string, v: number) => qs.set(k, String(+v.toFixed(4)));
  add("reps", x.reps); add("wk", x.perRepWeek); add("clear", x.clearPct); add("fee", x.feePerRepWeek); add("wkb", x.weeksBilled); add("svc", x.servicesPerRepMonth); add("p2", x.secondPayPct);
  add("cut", x.cutPct); add("cuta", x.cutAmt); add("pn", x.perpN); add("pp", x.perpPct);
  PROGS.forEach((_, i) => { add("m" + i, x.mix[i]); });
  const admin = await isAdmin();
  const asShield = admin && searchParams.view === "shield";
  const internal = admin && !asShield;
  const rcRaw = Number(typeof searchParams.rc === "string" && searchParams.rc !== "" ? searchParams.rc : REP_COMMISSION);
  const rc = Number.isFinite(rcRaw) && rcRaw >= 0 ? Math.min(rcRaw, 100000) : REP_COMMISSION;
  // Commission is owed on every file whose first payment clears. On files at the cliff and up it is
  // taken back from the rep when the second payment never completes.
  const commFiles = r.paidMonth * (1 - r.above20 * (1 - x.secondPayPct / 100));
  const repPay = commFiles * rc;
  const afterRep = r.leftForOurCosts - repPay;
  const link = "?" + qs.toString();
  const mixSum = x.mix.reduce((a, b) => a + b, 0);

  const activeKey = typeof searchParams.s === "string" ? searchParams.s : "";
  const kpis: [string, string, string, boolean?][] = [
    ["Net paid files a month", f1(r.paidMonth), `${f1(r.enrollWeek)} gross a week × ${x.clearPct}% clear`],
    ["Shield pays us a month", $(r.revenue), `${$(r.payPerFile)} per paid file`],
    ["We pay Shield a month", "-" + $(r.shieldFee + r.services), `${x.reps} reps, fee plus documents`],
    ["Left to cover our own costs", $(r.leftForOurCosts), "Before our rep pay and overhead", r.leftForOurCosts < 0],
  ];

  if (internal) {
    kpis[3] = ["Rep commission a month", "-" + $(repPay), `${$(rc)} per first paid file`];
    kpis.push(["Left after rep pay", $(afterRep), "Before overhead", afterRep < 0]);
  }

  const tiles: [string, string, string?][] = [
    ["Gross enrollments a week", f1(r.enrollWeek), "Files signed, before first-payment failures"],
    ["First-payment success rate", x.clearPct + "%", "Applied once, after the gross number"],
    ["Net paid files a week", f1(r.paidWeek), "Gross × success rate"],
    ["Net paid files a month", f1(r.paidMonth), "Net a week × 52 ÷ 12. These earn the buyout"],
    ["Average enrolled debt (estimate)", $(r.avgDebt), "Uses the middle of each program's range"],
    ["Shield pays us a month", $(r.revenue), "Net paid files × buyout per file; $20,000+ files count only with a second payment"],
    ["We pay Shield a month", "-" + $(r.shieldFee), `${x.reps} reps × ${$(x.feePerRepWeek)} a week × ${x.weeksBilled} weeks ÷ 12`],
    ["Credit reports and documents", "-" + $(r.services), `${x.reps} reps × ${$(x.servicesPerRepMonth)} a month`],
    ["Left to cover our own costs", $(r.leftForOurCosts), "Before our rep pay and overhead, which are not shown here"],
    ["Our buyout as % of enrolled debt", pc(r.payPctOfDebt, 2), "Blended across the mix"],
    ["Debt settlement would pay on the same debt", r.settleEligible ? pc(x.settlementPct / 100, 1) : "Not eligible", r.settleEligible ? `${$(r.settlementPerFile)} a file, against ${$(r.payPerFile)} here` : `Average debt is under the ${$(x.settleMin)} settlement minimum, so only this program fits`],
    ["Share of paid files at the cliff or above", pc(r.above20, 0), `${$(x.cliff)} of enrolled debt and up`],
  ];
  if (internal) {
    tiles.splice(9, 0,
      ["Rep commission a month", "-" + $(repPay), `${f1(commFiles)} files × ${$(rc)}, after ${$(x.cliff)}+ clawbacks`],
      ["Left after rep commission", $(afterRep), "Before overhead"],
    );
    tiles[8] = ["Left to cover our own costs", $(r.leftForOurCosts), "Before rep pay and overhead"];
  }

  return (
    <div className="ft">
      <style>{`
:root{--navy:#050d1a;--navy2:#0a1b30;--teal:#0f9d8a;--mint:#2de2c3;--sky:#38bdf8;--ink:#0f172a;--line:#e2e8f0}
html,body{margin:0;background:#eef3f7}
.ft{font-family:Inter,system-ui,-apple-system,"Segoe UI","Helvetica Neue",Arial,sans-serif;color:var(--ink);min-height:100vh}
.mono{font-family:ui-monospace,"SF Mono","JetBrains Mono",Menlo,Consolas,monospace}
.hero{position:relative;color:#e6f1f5;padding:34px 20px 0;background:radial-gradient(1100px 420px at 85% -10%,rgba(45,226,195,.22),transparent 60%),radial-gradient(800px 380px at 5% 0%,rgba(56,189,248,.16),transparent 60%),linear-gradient(180deg,#050d1a 0%,#0a1b30 100%)}
.hero:before{content:"";position:absolute;left:0;right:0;top:0;bottom:44px;background-image:linear-gradient(rgba(148,200,220,.07) 1px,transparent 1px),linear-gradient(90deg,rgba(148,200,220,.07) 1px,transparent 1px);background-size:34px 34px;mask-image:linear-gradient(180deg,#000 30%,transparent 100%);-webkit-mask-image:linear-gradient(180deg,#000 30%,transparent 100%)}
.wrap{position:relative;max-width:1040px;margin:0 auto}
.brand{display:flex;align-items:center;gap:12px}
.brandname{font-weight:800;letter-spacing:.2em;font-size:12px;color:#cfe9ee}
.brandsub{font-size:10.5px;letter-spacing:.18em;color:#6fb7c4;margin-top:2px}
.chips{display:flex;gap:8px;flex-wrap:wrap;margin-left:auto}
.chip{display:inline-flex;align-items:center;gap:6px;font-size:11px;padding:5px 10px;border-radius:999px;border:1px solid rgba(120,220,210,.28);background:rgba(15,157,138,.12);color:#9ff0e0}
.dot{width:7px;height:7px;border-radius:50%;background:var(--mint);box-shadow:0 0 0 0 rgba(45,226,195,.6);animation:pulse 2s infinite}
@keyframes pulse{0%{box-shadow:0 0 0 0 rgba(45,226,195,.55)}70%{box-shadow:0 0 0 8px rgba(45,226,195,0)}100%{box-shadow:0 0 0 0 rgba(45,226,195,0)}}
.hero h1{font-size:36px;line-height:1.1;margin:26px 0 10px;letter-spacing:-.02em;font-weight:800;color:#fff}
.hero h1 span{background:linear-gradient(90deg,var(--mint),var(--sky));-webkit-background-clip:text;background-clip:text;color:transparent}
.hero p.lead{font-size:14px;line-height:1.65;color:#a9c4cd;max-width:740px;margin:0}
.pills{display:flex;gap:8px;flex-wrap:wrap;margin:20px 0 4px}
.pill{padding:8px 14px;border-radius:10px;font-size:12.5px;font-weight:600;text-decoration:none;color:#d7eef2;border:1px solid rgba(150,210,225,.22);background:rgba(255,255,255,.04);transition:all .15s}
.pill:hover{border-color:var(--mint);background:rgba(45,226,195,.1);color:#fff}
.pill.on{background:linear-gradient(135deg,rgba(45,226,195,.25),rgba(56,189,248,.2));border-color:var(--mint);color:#fff}
.kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px;margin:22px 0 -44px;position:relative}
.kpi{border-radius:14px;padding:16px 18px;background:rgba(255,255,255,.96);color:var(--ink);box-shadow:0 12px 34px rgba(3,10,22,.35);border:1px solid rgba(255,255,255,.6);position:relative;overflow:hidden}
.kpi:before{content:"";position:absolute;left:0;top:0;bottom:0;width:4px;background:linear-gradient(180deg,var(--mint),var(--teal))}
.kpi.warn:before{background:linear-gradient(180deg,#fbbf24,#d97706)}
.kpi .l{font-size:10.5px;font-weight:700;letter-spacing:.09em;text-transform:uppercase;color:#64748b}
.kpi .v{font-size:28px;font-weight:800;margin-top:6px;letter-spacing:-.02em}
.kpi .h{font-size:11px;color:#64748b;margin-top:3px;line-height:1.4}
.body{max-width:1040px;margin:0 auto;padding:70px 20px 60px}
.card{background:#fff;border:1px solid var(--line);border-radius:16px;padding:20px 22px;margin:0 0 18px;box-shadow:0 1px 2px rgba(15,23,42,.04),0 10px 26px rgba(15,23,42,.05)}
.card h2{display:flex;align-items:center;gap:10px;font-size:17px;margin:0 0 6px;letter-spacing:-.01em}
.card h2:before{content:"";width:5px;height:20px;border-radius:3px;background:linear-gradient(180deg,var(--mint),var(--teal))}
.sec{font-size:11px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;color:var(--teal);margin:18px 0 8px;display:flex;align-items:center;gap:8px}
.sec:after{content:"";flex:1;height:1px;background:linear-gradient(90deg,var(--line),transparent)}
.terms{font-size:12px;line-height:1.6;color:#475569;background:linear-gradient(135deg,#f0fdfa,#f0f9ff);border:1px solid #cdeee8;border-radius:10px;padding:10px 12px;margin-bottom:6px}
table{border-collapse:separate;border-spacing:0;width:100%;border:1px solid var(--line);border-radius:12px;overflow:hidden}
tbody tr:nth-child(even) td{background:#fafcfd}
tbody tr:hover td{background:#f0fdfa}
input:focus{outline:none;border-color:var(--teal)!important;box-shadow:0 0 0 3px rgba(15,157,138,.18)}
input[type=number]{-moz-appearance:number-input;appearance:auto}
input[type=number]::-webkit-inner-spin-button,input[type=number]::-webkit-outer-spin-button{-webkit-appearance:inner-spin-button;opacity:1}
.btn{border:0;border-radius:10px;padding:10px 20px;font-weight:700;font-size:13.5px;cursor:pointer;color:#fff;background:linear-gradient(135deg,#12b39e,#0f8f7e);box-shadow:0 6px 16px rgba(15,157,138,.3)}
.btn.ghost{background:#fff;color:#0f172a;border:1px solid var(--line);box-shadow:none;font-weight:600}
.foot{text-align:center;font-size:11px;color:#64748b;margin-top:26px;letter-spacing:.04em}
@media (max-width:640px){.hero h1{font-size:27px}.chips{margin-left:0}}
@media print{html,body{background:#fff!important}.hero{background:#fff!important;color:#0f172a!important;padding-top:10px}.hero:before{display:none}.hero h1,.hero h1 span{color:#0f172a!important;-webkit-text-fill-color:#0f172a;background:none!important}.hero p.lead,.brandname,.brandsub{color:#334155!important}.chips,.pills,.noprint{display:none!important}.kpis{margin-bottom:0}.kpi{box-shadow:none;border:1px solid #cbd5e1}.body{padding-top:16px}.card{box-shadow:none;break-inside:avoid}.pb{page-break-before:always}}
`}</style>
      <header className="hero">
        <div className="wrap">
          <div className="brand">
            <svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#2de2c3"/><stop offset="1" stopColor="#0f9d8a"/></linearGradient></defs><path d="M20 2l15 8.5v19L20 38 5 29.5v-19z" fill="rgba(45,226,195,.12)" stroke="url(#g)" strokeWidth="1.6"/><path d="M11 25l6-6 4 4 8-9" fill="none" stroke="url(#g)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"/><circle cx="29" cy="14" r="2.2" fill="#2de2c3"/></svg>
            <div><div className="brandname">FUNDING TIER</div><div className="brandsub">SHIELD SERVICES</div></div>
            <div className="chips"><span className="chip"><i className="dot" />Live model</span><span className="chip">Shield Services</span><span className="chip">Shareable link</span></div>
          </div>
          <h1>In-House Reps <span>Scenario Simulator</span></h1>
          <p className="lead">
            Change any number below and press Update. The model rebuilds and the address bar holds your scenario, so you can send the link or save the page as a PDF.
            Please check every payment, rate, fee and the buyout rule against what Shield actually pays. These are estimates, not Shield&rsquo;s written schedule.
          </p>
          <div className="pills noprint">
            {PRESETS.map((p) => <a key={p.key} href={`?s=${p.key}${asShield ? "&view=shield" : ""}`} title={p.blurb} className={"pill" + (activeKey === p.key ? " on" : "")}>{p.name}</a>)}
            <a href="?" className="pill">Reset</a>
          </div>
          <div className="kpis" style={internal ? { gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))" } : undefined}>
            {kpis.map(([l, v, h, w]) => (
              <div key={l} className={"kpi" + (w ? " warn" : "")}><div className="l">{l}</div><div className="v mono">{v}</div><div className="h">{h}</div></div>
            ))}
          </div>
        </div>
      </header>
      <main className="body">
      {admin && (
        <div className="noprint card" style={{ fontSize: 12.5, lineHeight: 1.55, borderColor: "#fcd34d", background: "#fffbeb" }}>
          {internal
            ? <><b>Internal view.</b> Rep commission shows because you are signed in as admin or unlocked this device. Other visitors do not see it. Switch views before you screen-share or save a PDF for Shield. <a href={link + "&view=shield"}>Show what Shield sees</a></>
            : <><b>Shield view.</b> Rep commission is hidden. <a href={link}>Back to internal view</a></>}
        </div>
      )}

      <form method="get" className="noprint card">
        {asShield && <input type="hidden" name="view" value="shield" />}
        {internal && (
          <div style={{ maxWidth: 260, marginBottom: 12 }}>
            <Field label="Rep commission per first paid file ($)" name="rc" value={rc} hint="Internal. Not shown to Shield" />
          </div>
        )}
        <div className="terms">
          Terms used: the buyout is (client payment − {$(x.deduction)} servicing) × {x.monthsMultiple} months × {x.stdRatePct}% under {$(x.cliff)} of enrolled debt and {x.highRatePct}% at {$(x.cliff)} and up, paid once, after the first payment clears. Debt settlement is compared at {x.settlementPct}% of enrolled debt, from {$(x.settleMin)}. These are fixed on this page. Please tell us if any of them is wrong.
        </div>
        <div className="sec">Volume</div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(190px,1fr))", gap: 12 }}>
          <Field label="Reps inside Shield" name="reps" value={x.reps} />
          <Field label="Gross enrollments per rep per week" name="wk" value={x.perRepWeek} hint="Signed files, before first-payment failures" />
          <Field label="First-payment success rate (%)" name="clear" value={x.clearPct} hint="Share of gross enrollments whose first payment clears" />
        </div>
        <div className="sec">Fees and buyout rule</div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(170px,1fr))", gap: 12 }}>
          <Field label="Shield fee per rep per completed 40-hour week ($)" name="fee" value={x.feePerRepWeek} hint={`That is ${$(x.feePerRepWeek / 40)} per rep hour`} />
          <Field label="Weeks billed per year" name="wkb" value={x.weeksBilled} hint="48 = four billed weeks a month" />
          <Field label="$20,000+ files that make the second payment (%)" name="p2" value={x.secondPayPct} hint="Files of $20,000 and up need two client payments to earn the buyout" />
          <Field label="Credit reports and documents per rep per month ($)" name="svc" value={x.servicesPerRepMonth} />
          <Field label="Files with a client payment of $270 or more that are cut (%)" name="cut" value={x.cutPct} hint="Those programs may be adjusted down. 0 means none. Every file is assumed bought out" />
          <Field label="Amount each cut payment drops ($)" name="cuta" value={x.cutAmt} hint="Lowers the buyout. See the payment cut table below" />
          <Field label="Revenue share: payments paid at 100%" name="pn" value={x.perpN} hint="Used only for the buyout versus revenue share table" />
          <Field label="Revenue share: % of payment after that" name="pp" value={x.perpPct} />
        </div>
        <div className="sec">Programs and mix of files</div>
        <div style={{ fontSize: 11.5, color: MUTED, marginBottom: 6 }}>The mix is the share of net paid files in each program. The shares can total at most 100%. <b id="mixtotal">Now: {mixSum}%, {Math.max(0, 100 - mixSum)}% left.</b></div>
        <div style={{ overflowX: "auto" }}>
          <table>
            <thead><tr><th style={{ ...head, ...left }}>Program</th><th style={{ ...head, ...left }}>Enrolled debt</th><th style={head}>Client payment</th><th style={head}>Share of paid files (%)</th></tr></thead>
            <tbody>
              {PROGS.map((p, i) => (
                <tr key={p.code}>
                  <td style={{ ...cell, ...left, fontWeight: 700 }}>{p.code}</td>
                  <td style={{ ...cell, ...left }}>{$(p.min)}{Number.isFinite(p.max) ? ` to ${$(Math.floor(p.max))}` : " and up"}</td>
                  <td style={cell}>{$(x.payments[i])}</td>
                  <td style={cell}><input name={"m" + i} className="mixin" defaultValue={x.mix[i]} type="number" step="any" min={0} max={100} style={{ ...inp, width: 90, textAlign: "right" }} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div style={{ display: "flex", gap: 10, marginTop: 14, alignItems: "center", flexWrap: "wrap" }}>
          <button type="submit" className="btn">Update</button>
          <button type="button" id="pdf" className="btn ghost">Save as PDF</button>
          <button type="button" id="copy" className="btn ghost">Copy link to this scenario</button>
          <a href={link} style={{ fontSize: 12, color: MUTED }}>Permanent link to these numbers</a>
        </div>
      </form>
      <script dangerouslySetInnerHTML={{ __html: `(function(){var ins=[].slice.call(document.querySelectorAll('.mixin')),t=document.getElementById('mixtotal');function tot(){return ins.reduce(function(a,e){return a+(+e.value||0)},0)}function show(){var s=tot();t.textContent='Now: '+Math.round(s*100)/100+'%, '+Math.max(0,Math.round((100-s)*100)/100)+'% left.';t.style.color=s>=99.995?'#0f766e':'#b45309'}ins.forEach(function(e){e.addEventListener('input',function(){var o=tot()-(+e.value||0),v=+e.value||0;if(v<0)v=0;if(v>100-o)v=Math.max(0,100-o);if(String(v)!==e.value&&e.value!=='')e.value=v;show()})});show()})();document.getElementById('pdf').onclick=function(){window.print()};document.getElementById('copy').onclick=function(){var b=this;(navigator.clipboard?navigator.clipboard.writeText((function(){var u=new URL(location.href);u.searchParams.delete('rc');u.searchParams.delete('view');return u.href})()):Promise.reject()).then(function(){b.textContent='Link copied'},function(){b.textContent='Copy it from the address bar'})};` }} />

      <section className="card"><h2>Results</h2>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(215px,1fr))", gap: 10 }}>
        {tiles.map(([l, v, h]) => (
          <div key={l} style={{ border: `1px solid ${LINE}`, borderRadius: 12, padding: "12px 14px", background: "linear-gradient(180deg,#fff,#f8fbfc)" }}>
            <div style={{ fontSize: 11, color: MUTED, fontWeight: 600 }}>{l}</div>
            <div className="mono" style={{ fontSize: 20, fontWeight: 800, marginTop: 3 }}>{v}</div>
            {h && <div style={{ fontSize: 10.5, color: MUTED, marginTop: 2, lineHeight: 1.4 }}>{h}</div>}
          </div>
        ))}
      </div>

      </section>
      <section className="card pb">
      <h2>Payout Schedule: What We Are Paid, As A Share Of Enrolled Debt</h2>
      <p style={{ fontSize: 12, color: MUTED, margin: "0 0 8px", lineHeight: 1.5 }}>What Shield pays us, as a share of enrolled debt. Each range runs from the smallest debt in the program (the highest share) to the largest (the lowest share). Program I has no upper limit in the schedule we have, so it shows its share at $50,000 and falls as debt rises. The last column is what a debt settlement file would pay on the same debt at {x.settlementPct}%. Debt settlement needs a minimum of {$(x.settleMin)} enrolled debt, so smaller files can only go to this program.</p>
      <div style={{ overflowX: "auto" }}>
        <table>
          <thead>
            <tr>
              {["Program", "Enrolled debt", "Client payment", "Number of payments", "Client pays in total", "One-time buyout to us", "Buyout as % of debt", "Settlement pays us on same debt"].map((h, i) => <th key={h} style={{ ...head, ...(i < 2 ? left : {}) }}>{h}</th>)}
            </tr>
          </thead>
          <tbody>
            {PROGS.map((p, i) => {
              const g = pctRange(i, x);
              return (
                <tr key={p.code}>
                  <td style={{ ...cell, ...left, fontWeight: 700 }}>{p.code}</td>
                  <td style={{ ...cell, ...left }}>{Number.isFinite(p.max) ? `${$(g.lo)} to ${$(g.hi)}` : `${$(g.lo)} and up`}</td>
                  <td style={cell}>{$(x.payments[i])}</td>
                  <td style={cell}>{p.term}</td>
                  <td style={cell}>{$(x.payments[i] * p.term)}</td>
                  <td style={{ ...cell, fontWeight: 700 }}>{$(payoutFor(i, x))}</td>
                  <td style={{ ...cell, fontWeight: 700 }}>{Number.isFinite(p.max) ? `${pc(g.buyPctLow, 2)} to ${pc(g.buyPctHigh, 2)}` : `${pc(g.buyPctHigh, 2)} at ${$(g.lo)}, lower above`}</td>
                  <td style={cell}>{g.settleEligible ? `${Number.isFinite(p.max) ? $(g.settleHigh) + " to " + $(g.settleLow) : $(g.settleHigh) + " at " + $(g.lo) + ", more above"}${g.settlePartial ? " (from " + $(x.settleMin) + ")" : ""}` : `Not eligible (under ${$(x.settleMin)})`}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p style={{ fontSize: 11.5, color: MUTED, lineHeight: 1.55, marginTop: 8 }}>
        Buyout = (client payment − {$(x.deduction)}) × {x.monthsMultiple} × the buyout rate ({x.stdRatePct}% under {$(x.cliff)}, {x.highRatePct}% at {$(x.cliff)} and up). A file one dollar either side of the cliff pays very differently, which is why the mix of file sizes matters more than the average.
        Programs A, B and C charge the same payment, but the program is set by the enrolled debt, not chosen by the client: $4,000 to $4,999 runs 18 payments, $5,000 to $8,799 runs 24 and $8,800 to $9,999 runs 36. Smaller debts finish sooner. The term does not change the buyout.
      </p>


      </section>
      <section className="card pb">
      <h2>Buyout Versus Revenue Share: What The Lump Sum Pays Us Up Front</h2>
      <p style={{ fontSize: 12, color: MUTED, margin: "0 0 8px", lineHeight: 1.5 }}>
        Revenue share pays 100% of (payment − {$(x.deduction)}) on the first {x.perpN} payments, then {x.perpPct}% to the end of the program, and only while the client keeps paying. The buyout pays one lump after the first cleared payment.
        &ldquo;Months paid ahead&rdquo; is how long a revenue-share file would take after the first payment to pay us the same dollars as the buyout (30.4 days a month). &ldquo;Full program&rdquo; assumes the client completes every payment and nobody cancels.
      </p>
      <div style={{ overflowX: "auto" }}>
        <table>
          <thead><tr>{["Program", "Enrolled debt", "Client pays in total", "Buyout to us", "Buyout as % of total", "Buyout in months of full pay", "Revenue share, full program", "Revenue share as % of total", "Buyout as % of revenue share", "Revenue share reaches the buyout at payment", "Months paid ahead", "Days paid ahead", "Program length (days)"].map((h, i) => <th key={h} style={{ ...head, ...(i <= 1 ? left : {}) }}>{h}</th>)}</tr></thead>
          <tbody>
            {PROGS.map((p, i) => {
              const a = advanceFor(i, x);
              return (
                <tr key={p.code}>
                  <td style={{ ...cell, ...left, fontWeight: 700 }}>{p.code}</td>
                  <td style={{ ...cell, ...left }}>{Number.isFinite(p.max) ? `${$(p.min)} to ${$(Math.floor(p.max))}` : `${$(p.min)} and up`}</td>
                  <td style={cell}>{$(a.total)}</td>
                  <td style={{ ...cell, fontWeight: 700 }}>{$(a.buy)}</td>
                  <td style={cell}>{pc(a.buyPctTotal, 1)}</td>
                  <td style={cell}>{a.monthsOfFullPay.toFixed(1)}</td>
                  <td style={cell}>{$(a.perp)}</td>
                  <td style={cell}>{pc(a.perpPctTotal, 1)}</td>
                  <td style={cell}>{pc(a.buyPctPerp, 0)}</td>
                  <td style={cell}>{a.n ?? "never"}</td>
                  <td style={{ ...cell, fontWeight: 700 }}>{a.monthsAhead ?? "n/a"}</td>
                  <td style={{ ...cell, fontWeight: 700 }}>{a.daysAhead ?? "n/a"}</td>
                  <td style={cell}>{a.termDays}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p style={{ fontSize: 11.5, color: MUTED, lineHeight: 1.55, marginTop: 8 }}>
        Reading it: on a $15,000 file (program E) the buyout pays about 3.9 months of full payments in one lump, which a revenue-share file would take until payment 4 to match, so the lump is paid roughly 3 months (91 days) ahead. At $20,000 and up the buyout is 6 full months of payment and a revenue-share file needs 10 payments, so the lump is paid about 9 months (274 days) ahead, after the client's second payment, which files of $20,000 and up require. The cost is the rest of the program: the revenue share keeps paying if the client does, and stops if the client cancels.
      </p>

      </section>
      <section className="card pb">
      <h2>If A Client Payment Is Adjusted Down: What It Does To The Buyout</h2>
      <p style={{ fontSize: 12.5, color: BODY, lineHeight: 1.55, margin: "0 0 8px", maxWidth: 780 }}>
        Client payments of {$(CUT_MIN)} or more may be adjusted down by {$(x.cutAmt)}. This table assumes every file is bought out. The buyout is calculated on the payment, so a lower payment lowers it. Programs at {$(CUT_MIN - 50)} or less cannot be cut. Question for Shield: is the buyout calculated on the adjusted payment, and who approves the adjustment?
      </p>
      <div style={{ overflowX: "auto" }}>
        <table>
          <thead><tr><th style={{ ...head, ...left }}>Program</th><th style={{ ...head, ...left }}>Enrolled debt</th><th style={head}>Client payment</th><th style={head}>Payment if cut</th><th style={head}>Buyout now</th><th style={head}>Buyout if cut</th><th style={head}>Lost per file</th><th style={head}>Share lost</th><th style={head}>Client pays less in total</th></tr></thead>
          <tbody>
            {PROGS.map((p, i) => {
              const ok = x.payments[i] >= CUT_MIN, now = payoutFor(i, x), cutv = cutPayoutFor(i, x);
              return (
                <tr key={p.code}>
                  <td style={{ ...cell, ...left, fontWeight: 700 }}>{p.code}</td>
                  <td style={{ ...cell, ...left }}>{$(p.min)}{Number.isFinite(p.max) ? ` to ${$(Math.floor(p.max))}` : " and up"}</td>
                  <td style={cell}>{$(x.payments[i])}</td>
                  <td style={cell}>{ok ? $(x.payments[i] - x.cutAmt) : "Not eligible"}</td>
                  <td style={cell}>{$(now)}</td>
                  <td style={cell}>{$(cutv)}</td>
                  <td style={{ ...cell, color: ok ? "#b91c1c" : MUTED }}>{ok ? "-" + $(now - cutv) : "n/a"}</td>
                  <td style={cell}>{ok && now > 0 ? ((now - cutv) / now * 100).toFixed(1) + "%" : "n/a"}</td>
                  <td style={cell}>{ok ? $(x.cutAmt * p.term) : "n/a"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      </section>
      <section className="card pb">
      <h2>One-Time Buyout As A Share Of Enrolled Debt</h2>
      <p style={{ fontSize: 12, color: MUTED, margin: "0 0 6px" }}>Each point is a file with that much enrolled debt. The dashed line is what debt settlement pays on the same debt. Where the green line is below it, the same file would have paid more as a settlement.</p>
      <PctChart x={x} />
      <div style={{ fontSize: 10.5, color: MUTED, marginTop: 14 }}>Estimates for discussion. Mix shown: {PROGS.map((p, i) => (x.mix[i] ? `${p.code} ${x.mix[i]}%` : null)).filter(Boolean).join(", ") || "none"} · average enrolled debt uses range midpoints ({MID.map((m) => $(m)).join(", ")}).</div>
      </section>
      <div className="foot">FUNDING TIER · Estimates for discussion, not an offer or an agreement</div>
    </main>
    </div>
  );
}
