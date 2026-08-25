/**
 * WHICH CLOCK A TICKET IS ON, RESOLVED IN ONE PLACE.
 *
 * The order is explicit rather than implied: the policy stamped on the record
 * wins, then the customer's plan, then the internal policy. It lived inside
 * `slaFor()` in the agent workspace, which meant the desk could resolve a
 * clock and intake could not — every portal submission wrote `slaPolicyId:
 * null`, so the clock a customer was promised by their plan never started, and
 * the desk silently re-derived it on every render instead.
 *
 * Lifted here so intake stamps the SAME policy the desk would have resolved.
 * Two callers, one order: `Portal.submit()` and `Workspace.slaFor()`.
 *
 * `basis` is what the SLA panel says out loud — "why is this ticket on a
 * one-hour clock?" is a question every support lead asks in week one.
 *
 * @returns {{ policy: object|null, basis: 'record'|'plan'|'internal'|null, org: object|null }|null}
 */
export function resolveSlaPolicy(ticket, slaPolicies, organizations) {
  if (!ticket) return null;
  const policies = slaPolicies || [];
  const org = ticket.orgId ? (organizations || []).find(o => o.id === ticket.orgId) || null : null;

  const stamped = policies.find(p => p.id === ticket.slaPolicyId) || null;
  if (stamped) return { policy: stamped, basis: 'record', org };

  if (org) {
    const byPlan = policies.find(p => p.appliesTo?.kind === 'plan' && p.appliesTo.plan === org.plan) || null;
    if (byPlan) return { policy: byPlan, basis: 'plan', org };
  }

  const internal = policies.find(p => p.appliesTo?.kind === 'internal') || null;
  if (internal) return { policy: internal, basis: 'internal', org };

  return { policy: null, basis: null, org };
}
