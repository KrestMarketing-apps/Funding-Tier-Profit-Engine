import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { payQuery } from "../../../lib/payDb";
import { LEVEL_TIERS, levelTierFor, PAY_RULES_VERSION } from "../../../lib/payRules";

/**
 * GET /agent-tools/api/my-comp
 *
 * What the AI Deal Router needs to show the signed-in person their OWN
 * estimated commission on a deal it is pricing:
 *
 *   - payPlan        from ao_agents.pay_plan. Only US-based commissioned closers
 *                    (null or 'us_commission') earn deal commission — BPO,
 *                    hourly and 'none' do not, so the Router hides it for them.
 *   - levelVolume    this person's Level Debt enrolled volume so far this
 *                    calendar month (Pacific), from ao_closer_pay — the same
 *                    rows My Deals & Pay shows. It sets their Level tier.
 *
 * Read-only, and only ever about the caller (x-ft-user, set by middleware from
 * the session). Never returns another person's numbers, client names or debt.
 */
export const dynamic = "force-dynamic";

const COMMISSIONED = new Set(["", "us_commission"]);

export async function GET() {
  const h = headers();
  const email = (h.get("x-ft-user") ?? "").trim().toLowerCase();
  if (!email) return NextResponse.json({ ok: false, error: "Not signed in." }, { status: 401 });

  let payPlan: string | null = null;
  let known = false;
  let levelVolume = 0;
  try {
    const a = await payQuery<{ pay_plan: string | null }>(
      `select pay_plan from ao_agents where lower(email) = $1 order by active desc nulls last limit 1`,
      [email],
    );
    if (a.length) { known = true; payPlan = a[0].pay_plan ?? null; }

    const v = await payQuery<{ vol: number | null }>(
      `select coalesce(sum(enrolled_debt), 0)::float as vol
         from ao_closer_pay
        where lower(agent_email) = $1
          and backend = 'LEVEL'
          and state not in ('cancelled')
          and enrolled_at >= date_trunc('month', (now() at time zone 'America/Los_Angeles'))::date`,
      [email],
    );
    levelVolume = Number(v[0]?.vol ?? 0);
  } catch (e: any) {
    // No database for this deployment yet — the Router falls back to Tier 1.
    return NextResponse.json({ ok: false, error: e?.message ?? "Pay data unavailable." }, { status: 503 });
  }

  const commissionable = COMMISSIONED.has(payPlan ?? "");
  const tier = levelTierFor(levelVolume);
  const next = LEVEL_TIERS.find((t) => t.minMonthlyVolume > levelVolume) ?? null;

  return NextResponse.json(
    {
      ok: true,
      rulesVersion: PAY_RULES_VERSION,
      known,
      payPlan: payPlan ?? (known ? "us_commission" : null),
      commissionable,
      levelVolume,
      levelTier: { id: tier.id, label: tier.label, rate: tier.rate },
      nextLevelTier: next ? { id: next.id, label: next.label, rate: next.rate, needs: Math.max(0, next.minMonthlyVolume - levelVolume) } : null,
    },
    { headers: { "cache-control": "no-store" } },
  );
}
