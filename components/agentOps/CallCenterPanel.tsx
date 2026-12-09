'use client';
import React, { useEffect, useMemo, useState } from 'react';
import { Btn, Callout, Panel, T, td, th } from '../operatingModel/ui';
import { Pill, Tile, Tiles, mmss } from './parts';

/**
 * Call Center — MOCKUP.
 *
 * Shows what the in-house call center will look like once it is built on the
 * carrier: live floor, round-robin queue, listen / whisper / barge, and an AI
 * coach that follows the call and tells the rep what to say next. Everything
 * here is sample data and a scripted conversation. Nothing is connected.
 */

type Stage = 'Greeting' | 'Qualify' | 'Debt Review' | 'Program Pitch' | 'Disclosures' | 'Close';
const STAGES: Stage[] = ['Greeting', 'Qualify', 'Debt Review', 'Program Pitch', 'Disclosures', 'Close'];

type Line = { who: 'rep' | 'caller'; text: string; stage: Stage };
type Coach = { afterLine: number; say: string; why: string; flag?: string };

type Agent = {
  id: string; name: string; status: 'on-call' | 'available' | 'wrap-up' | 'break';
  secs: number; callToday: number; closeToday: number; lastCallLine?: Line[]; coach?: Coach[];
  caller?: string; state?: string; source?: string;
};

const SCRIPT_A: Line[] = [
  { who: 'rep', stage: 'Greeting', text: 'Thanks for calling Funding Tier, this is Sam. Who do I have the pleasure of speaking with?' },
  { who: 'caller', stage: 'Greeting', text: "Hi, I'm Dana. I got a letter about lowering my credit card payments." },
  { who: 'rep', stage: 'Qualify', text: 'Happy to help, Dana. Which state are you in, and roughly how much credit card debt are we talking about?' },
  { who: 'caller', stage: 'Qualify', text: "I'm in Ohio. Around thirty thousand across six cards. I'm barely covering the minimums." },
  { who: 'rep', stage: 'Debt Review', text: 'Understood. Are you current on those, or have some gone to collections?' },
  { who: 'caller', stage: 'Debt Review', text: 'Two are a couple months behind. The rest are current.' },
  { who: 'rep', stage: 'Program Pitch', text: 'Based on that, there is a program that rolls everything into one monthly payment.' },
  { who: 'caller', stage: 'Program Pitch', text: "Is this a loan? I don't want more debt." },
  { who: 'rep', stage: 'Program Pitch', text: 'No, it is not a loan. You make one monthly deposit and the debts are worked on for you.' },
  { who: 'caller', stage: 'Disclosures', text: 'Okay. What does it cost, and will it hurt my credit?' },
  { who: 'rep', stage: 'Disclosures', text: 'Great question. Let me walk you through the fees and what to expect on credit.' },
  { who: 'caller', stage: 'Close', text: 'That sounds fair. What do I need to do to get started?' },
];
const COACH_A: Coach[] = [
  { afterLine: 1, say: 'Confirm her state and total unsecured debt before anything else.', why: 'State decides which programs are even available.' },
  { afterLine: 3, say: 'Ask: "Are any accounts in collections or in a lawsuit?" Then ask about income and the payment date.', why: 'Qualifies the file and sets the first-payment date early.' },
  { afterLine: 5, say: 'Recap before pitching: "Six cards, about $30k, two behind, minimums only. Did I get that right?"', why: 'Confirms the numbers and builds agreement before the offer.' },
  { afterLine: 7, say: 'Say plainly: "This is not a loan and results vary." Then move to the monthly payment.', why: 'She asked about a loan. Answer it directly, do not skip past it.', flag: 'Do not promise a result or a credit outcome.' },
  { afterLine: 9, say: 'Read the fee disclosure word for word, then ask: "What questions do you have about that?"', why: 'Disclosures must be read, not rushed. QC scores comprehension.', flag: 'Required disclosure not read yet.' },
  { afterLine: 11, say: 'Close: "Let\'s get your first payment date set for the day after payday. What day do you get paid?"', why: 'A payment date on the pay cycle clears more first payments.' },
];

const SCRIPT_B: Line[] = [
  { who: 'caller', stage: 'Greeting', text: "Hello? I'm returning a call from this number." },
  { who: 'rep', stage: 'Greeting', text: 'Thanks for calling back. This is Priya with Funding Tier. Who am I speaking with?' },
  { who: 'caller', stage: 'Qualify', text: "It's Marcus. I filled out a form about my credit cards." },
  { who: 'rep', stage: 'Qualify', text: 'Perfect, Marcus. What state are you in, and what are you hoping to fix first?' },
  { who: 'caller', stage: 'Qualify', text: 'Texas. The monthly payments are crushing me, about eighteen thousand total.' },
];
const COACH_B: Coach[] = [
  { afterLine: 1, say: 'Get his name and state, then confirm what he filled out.', why: 'Tie the call back to the lead source.' },
  { afterLine: 3, say: 'Texas has its own servicing rules. Confirm total debt, then check the state coverage map before pitching.', why: 'Wrong program for the state is the most common lost deal.' },
];

const SCRIPT_C: Line[] = [
  { who: 'rep', stage: 'Close', text: 'Perfect. I will send the agreement now. Check your email and text me if anything looks off.' },
  { who: 'caller', stage: 'Close', text: 'Got it. Thank you, this is a relief.' },
];

const BASE_AGENTS: Agent[] = [
  { id: 'a1', name: 'Sam R.', status: 'on-call', secs: 412, callToday: 9, closeToday: 2, caller: 'Dana', state: 'OH', source: 'Direct Mail' },
  { id: 'a2', name: 'Priya K.', status: 'on-call', secs: 38, callToday: 7, closeToday: 1, caller: 'Marcus', state: 'TX', source: 'Web Form' },
  { id: 'a3', name: 'Jordan T.', status: 'wrap-up', secs: 21, callToday: 8, closeToday: 3, caller: 'Elena', state: 'AZ', source: 'Direct Mail' },
  { id: 'a4', name: 'Lee M.', status: 'available', secs: 0, callToday: 6, closeToday: 1 },
];

const QUEUE = [
  { pos: 1, source: 'Web Form', state: 'FL', waiting: 14, next: 'Lee M.' },
  { pos: 2, source: 'Direct Mail', state: 'CA', waiting: 6, next: 'Priya K.' },
];

const RECENT = [
  { time: '2:41pm', agent: 'Jordan T.', source: 'Direct Mail', dur: 1180, outcome: 'Enrolled', score: 94 },
  { time: '2:12pm', agent: 'Sam R.', source: 'Web Form', dur: 640, outcome: 'Not Qualified', score: 88 },
  { time: '1:50pm', agent: 'Priya K.', source: 'Direct Mail', dur: 902, outcome: 'Follow Up', score: 81 },
  { time: '1:22pm', agent: 'Lee M.', source: 'Web Form', dur: 1043, outcome: 'Enrolled', score: 97 },
];

type Mode = 'listen' | 'whisper' | 'barge';
const MODE_INFO: Record<Mode, { label: string; blurb: string; tone: 'good' | 'warn' | 'bad' }> = {
  listen: { label: 'Listen', blurb: 'You hear both sides. Nobody hears you.', tone: 'good' },
  whisper: { label: 'Whisper', blurb: 'The rep hears you. The caller does not.', tone: 'warn' },
  barge: { label: 'Barge', blurb: 'Everyone hears you. Three-way call.', tone: 'bad' },
};

const statusTone = (s: Agent['status']) =>
  s === 'on-call' ? 'brand' : s === 'available' ? 'good' : s === 'wrap-up' ? 'warn' : 'plain';

export function CallCenterPanel() {
  const [tick, setTick] = useState(0);
  const [selected, setSelected] = useState('a1');
  const [mode, setMode] = useState<Mode>('listen');
  const [sent, setSent] = useState<string[]>([]);
  const [autoCoach, setAutoCoach] = useState(true);

  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(id);
  }, []);

  const agents = BASE_AGENTS.map((a) => (a.status === 'on-call' ? { ...a, secs: a.secs + tick } : a));
  const scripts: Record<string, { lines: Line[]; coach: Coach[] }> = {
    a1: { lines: SCRIPT_A, coach: COACH_A },
    a2: { lines: SCRIPT_B, coach: COACH_B },
    a3: { lines: SCRIPT_C, coach: [] },
  };
  const agent = agents.find((a) => a.id === selected) ?? agents[0];
  const script = scripts[agent.id];

  // One transcript line every 5 seconds, looping when the scripted call ends.
  const shown = script ? Math.min(script.lines.length, 2 + Math.floor(tick / 5)) : 0;
  const lines = script ? script.lines.slice(0, shown) : [];
  const stage: Stage = lines.length ? lines[lines.length - 1].stage : 'Greeting';
  const stageIdx = STAGES.indexOf(stage);
  const coachNow = script
    ? [...script.coach].filter((c) => c.afterLine < shown).sort((a, b) => b.afterLine - a.afterLine)[0]
    : undefined;

  const onCall = agents.filter((a) => a.status === 'on-call').length;
  const avail = agents.filter((a) => a.status === 'available').length;
  const modeInfo = MODE_INFO[mode];

  const sendCoach = () => {
    if (coachNow) setSent((s) => [...s, `${mmss(agent.secs)} → ${agent.name}: ${coachNow.say}`]);
  };

  const transcriptRef = useMemo(() => ({ n: lines.length }), [lines.length]);

  return (
    <>
      <Callout tone="warn">
        <strong>Mockup.</strong> This is a design preview with sample data and a scripted call. It is not connected to the
        carrier, to app.krestmarketing.com or to any real caller. Names, numbers and scores are made up.
      </Callout>

      <Tiles>
        <Tile label="On Calls" value={`${onCall} of ${agents.length}`} note="reps talking now" tone="good" />
        <Tile label="Available" value={String(avail)} note="next in line gets the call" />
        <Tile label="In Queue" value={String(QUEUE.length)} note="longest wait 0:14" tone="warn" />
        <Tile label="Calls Today" value={String(agents.reduce((s, a) => s + a.callToday, 0))} note="inbound vendor calls" />
        <Tile label="Enrolled Today" value={String(agents.reduce((s, a) => s + a.closeToday, 0))} note="sample" />
        <Tile label="Avg Wait" value="0:09" note="before a rep picks up" />
      </Tiles>

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(320px, 1fr) minmax(420px, 1.5fr)', gap: 14, alignItems: 'start' }}>
        {/* LEFT: floor and queue */}
        <div>
          <Panel title="Live Floor" accent={T.accent}
            tooltip="Every rep and what they are doing right now. Pick a rep to listen in, whisper to them or barge into the call."
            subtitle="Click a rep to open their call.">
            <div style={{ display: 'grid', gap: 8 }}>
              {agents.map((a) => {
                const active = a.id === selected;
                const live = a.status === 'on-call';
                return (
                  <button key={a.id} onClick={() => setSelected(a.id)}
                    style={{
                      textAlign: 'left', cursor: 'pointer', fontFamily: T.sans,
                      border: `1px solid ${active ? T.brand : T.line}`, borderRadius: 10, padding: '9px 11px',
                      background: active ? T.brandSoft : T.bg,
                    }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ fontWeight: 800, fontSize: 13, color: T.ink }}>{a.name}</span>
                      <Pill tone={statusTone(a.status)}>{a.status === 'on-call' ? 'On Call' : a.status === 'wrap-up' ? 'Wrap-Up' : a.status === 'available' ? 'Available' : 'Break'}</Pill>
                      <span style={{ marginLeft: 'auto', fontFamily: T.mono, fontSize: 12, color: live ? T.brandDark : T.faint, fontWeight: 700 }}>
                        {a.status === 'available' ? 'idle' : mmss(a.secs)}
                      </span>
                    </div>
                    <div style={{ fontSize: 11, color: T.muted, marginTop: 3 }}>
                      {a.caller ? `${a.caller} · ${a.state} · ${a.source}` : 'Waiting for the next call'}
                      {' · '}{a.callToday} calls · {a.closeToday} enrolled today
                    </div>
                  </button>
                );
              })}
            </div>
          </Panel>

          <Panel title="Call Queue" accent={T.accent}
            tooltip="Incoming calls are handed to the next available rep in rotation (round robin). Reps who just closed a deal or just took a call go to the back of the line."
            subtitle="Round robin, next available rep.">
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead><tr>
                <th style={th}>#</th><th style={th}>Source</th><th style={th}>State</th><th style={th}>Waiting</th><th style={th}>Goes To</th>
              </tr></thead>
              <tbody>
                {QUEUE.map((q) => (
                  <tr key={q.pos}>
                    <td style={td}>{q.pos}</td><td style={td}>{q.source}</td><td style={td}>{q.state}</td>
                    <td style={td}>0:{String(q.waiting + (tick % 60)).padStart(2, '0')}</td>
                    <td style={td}><Pill tone="brand">{q.next}</Pill></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Panel>
        </div>

        {/* RIGHT: live monitor + AI coach */}
        <div>
          <Panel
            title={`Live Call Monitor · ${agent.name}`}
            accent={T.accent}
            tooltip="Hear the call as it happens. Listen is silent, whisper talks only to the rep, barge joins everyone."
            subtitle={agent.caller ? `${agent.caller} · ${agent.state} · ${agent.source} · ${mmss(agent.secs)}` : 'No active call for this rep.'}
            right={<Pill tone={modeInfo.tone}>{modeInfo.label} Mode</Pill>}
          >
            {/* Supervisor controls */}
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 6 }}>
              {(Object.keys(MODE_INFO) as Mode[]).map((m) => (
                <Btn key={m} onClick={() => setMode(m)} size="sm" tone={mode === m ? 'primary' : 'plain'}>
                  {MODE_INFO[m].label}
                </Btn>
              ))}
              <Btn onClick={() => setSent((s) => [...s, `${mmss(agent.secs)} → Transferred to a manager`])} size="sm">Warm Transfer</Btn>
              <Btn onClick={() => setSent((s) => [...s, `${mmss(agent.secs)} → Call flagged for review`])} size="sm">Flag For Review</Btn>
            </div>
            <div style={{ fontSize: 11, color: T.muted, marginBottom: 10 }}>{modeInfo.blurb}</div>

            {script ? (
              <>
                {/* Stage tracker */}
                <div style={{ display: 'flex', gap: 4, marginBottom: 10 }}>
                  {STAGES.map((s, i) => (
                    <div key={s} style={{ flex: 1 }}>
                      <div style={{ height: 5, borderRadius: 999, background: i <= stageIdx ? T.brand : T.lineSoft }} />
                      <div style={{ fontSize: 9.5, marginTop: 3, fontWeight: i === stageIdx ? 800 : 600, color: i === stageIdx ? T.brandDark : T.faint }}>{s}</div>
                    </div>
                  ))}
                </div>

                {/* AI coach card */}
                <div style={{
                  border: `1px solid ${T.brandLine}`, background: T.brandSoft, borderRadius: 10, padding: '10px 12px', marginBottom: 10,
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                    <span style={{ fontSize: 10, fontWeight: 800, letterSpacing: 0.6, textTransform: 'uppercase', color: T.brandDark }}>AI Call Coach</span>
                    <Pill tone="brand">Live</Pill>
                    <label style={{ marginLeft: 'auto', fontSize: 11, color: T.muted, display: 'flex', gap: 5, alignItems: 'center', cursor: 'pointer' }}>
                      <input type="checkbox" checked={autoCoach} onChange={(e) => setAutoCoach(e.target.checked)} />
                      Show prompts to the rep automatically
                    </label>
                  </div>
                  {coachNow ? (
                    <>
                      <div style={{ fontSize: 13.5, fontWeight: 700, color: T.ink, lineHeight: 1.45 }}>{coachNow.say}</div>
                      <div style={{ fontSize: 11, color: T.muted, marginTop: 4 }}>Why: {coachNow.why}</div>
                      {coachNow.flag && (
                        <div style={{ marginTop: 6, fontSize: 11, fontWeight: 700, color: T.warn, background: T.warnBg, border: `1px solid ${T.warnLine}`, borderRadius: 7, padding: '4px 8px' }}>
                          Compliance: {coachNow.flag}
                        </div>
                      )}
                      <div style={{ marginTop: 8, display: 'flex', gap: 6 }}>
                        <Btn onClick={sendCoach} size="sm" tone="primary">Whisper This To {agent.name.split(' ')[0]}</Btn>
                        <Btn onClick={() => setMode('whisper')} size="sm">Switch To Whisper</Btn>
                      </div>
                    </>
                  ) : (
                    <div style={{ fontSize: 12.5, color: T.body }}>Listening. The first prompt appears once the rep and caller have exchanged a few lines.</div>
                  )}
                  <div style={{ fontSize: 10.5, color: T.faint, marginTop: 8 }}>
                    {autoCoach
                      ? 'The rep sees the suggestion on their own screen as a prompt. Only they see it.'
                      : 'Prompts stay on this screen until a manager whispers them.'}
                  </div>
                </div>

                {/* Transcript */}
                <div style={{ border: `1px solid ${T.line}`, borderRadius: 10, background: T.bg, maxHeight: 250, overflowY: 'auto', padding: '8px 10px' }}
                  data-lines={transcriptRef.n}>
                  {lines.map((l, i) => (
                    <div key={i} style={{ display: 'flex', gap: 8, padding: '4px 0', fontSize: 12.5, lineHeight: 1.45 }}>
                      <span style={{ flex: '0 0 52px', fontWeight: 800, fontSize: 10, textTransform: 'uppercase', letterSpacing: 0.4, color: l.who === 'rep' ? T.brandDark : T.muted, paddingTop: 2 }}>
                        {l.who === 'rep' ? 'Rep' : 'Caller'}
                      </span>
                      <span style={{ color: T.body }}>{l.text}</span>
                    </div>
                  ))}
                  {shown < script.lines.length && (
                    <div style={{ fontSize: 11, color: T.faint, padding: '4px 0' }}>Live transcript…</div>
                  )}
                </div>
              </>
            ) : (
              <div style={{ padding: '18px 4px', fontSize: 12, color: T.faint }}>
                {agent.name} is available. When the next call is handed to them, it shows up here.
              </div>
            )}

            {sent.length > 0 && (
              <div style={{ marginTop: 10 }}>
                <div style={{ fontSize: 9.5, fontWeight: 700, letterSpacing: 0.5, textTransform: 'uppercase', color: T.muted, marginBottom: 4 }}>Sent This Session</div>
                {sent.slice(-4).map((s, i) => (
                  <div key={i} style={{ fontSize: 11.5, color: T.body, padding: '2px 0' }}>{s}</div>
                ))}
              </div>
            )}
          </Panel>

          <Panel title="Recent Calls And Recordings" accent={T.accent}
            tooltip="Every call is recorded and scored. Reps can open their own recordings and the scored notes to retrain on their own calls."
            subtitle="Each rep sees only their own calls.">
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead><tr>
                <th style={th}>Time</th><th style={th}>Rep</th><th style={th}>Source</th><th style={th}>Length</th>
                <th style={th}>Outcome</th><th style={th}>QC Score</th><th style={th}>Recording</th>
              </tr></thead>
              <tbody>
                {RECENT.map((r, i) => (
                  <tr key={i}>
                    <td style={td}>{r.time}</td><td style={td}>{r.agent}</td><td style={td}>{r.source}</td>
                    <td style={td}>{mmss(r.dur)}</td>
                    <td style={td}><Pill tone={r.outcome === 'Enrolled' ? 'good' : r.outcome === 'Follow Up' ? 'warn' : 'plain'}>{r.outcome}</Pill></td>
                    <td style={td}>{r.score}</td>
                    <td style={td}><Btn onClick={() => undefined} size="sm">▶ Play</Btn></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Panel>
        </div>
      </div>
    </>
  );
}
