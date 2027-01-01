/**
 * Staff are Specialists (W23.1, 2027-01-01): the schema 9 → 10 step for a saved browser copy.
 *
 * A copy saved at schema 9 holds the seed's old words, where a member of staff was an "agent".
 * Each row below is one old text the app itself wrote, and where it wrote it. A field changes only
 * while it still holds EXACTLY that text, so a sentence someone edited is left as they wrote it.
 * No id, role value, job function id or option id is touched.
 *
 *   [old words, new words, sum, addresses]
 *
 * No sum: the old words are the whole field. With a sum: the field is long, `sum` is the fingerprint
 * of its whole old text, and the words are replaced once inside it. An address is a collection, then
 * keys or record ids; `a,b` is either of two, `*` is every one in a list.
 *
 * This is history: a later change to the seed never edits it. test/engines.js runs it over
 * test/fixtures/staff-words-v9.json.
 */
const ROWS = [
  ['Support Agent', 'Support Specialist', '', ['agents/usr-devon,usr-nadia,usr-sam/title', 'directory/usr-devon,usr-nadia,usr-sam/title', 'jobFunctions/support-agent/label', 'identityChanges/idc-title/attributes/title', 'subforms/sf-new-hire/fields/nh-function/options/*', 'subforms/sf-svc-role-change/fields/rc-new-function/options/*', 'tickets/*/answers/nh-function,rc-new-function', 'automations/auto-onboarding/sample/hire/title', 'automationRuns/*/steps/*/output/hire/title', 'automationRuns/*/steps/*/input/hire/title', 'automationRuns/*/steps/*/output/enrollment/curriculum', 'curricula/cur-support-agent/name', 'activity/act-0007/targetLabel']],
  ['Support Agent (new)', 'Support Specialist (new)', '', ['agents/usr-sam/title', 'directory/usr-sam/title']],
  ['Support Agent (new) · Support · reports to Lisa Park', 'Support Specialist (new) · Support · reports to Lisa Park', '', ['syncRuns/syn-joiner/entries/*/detail']],
  ['agent workspace', 'workspace', 'nydd0j', ['knowledge/kb-sso-explained/body']],
  ['agent-enablement', 'specialist-enablement', '', ['knowledge/kb-triage-basics,kb-writing-to-customers,kb-escalation-paths,kb-using-macros,kb-reading-a-ticket,kb-sla-explained,kb-handling-angry,kb-closing-well/tags/*']],
  ['support-agent', 'support-specialist', '', ['knowledge/kb-triage-basics,kb-writing-to-customers,kb-escalation-paths,kb-using-macros,kb-reading-a-ticket,kb-sla-explained,kb-handling-angry,kb-closing-well/tags/*']],
  ['agent', 'person', 'aqouw4', ['knowledge/kb-triage-basics/check/q-tb-2/explanation']],
  ['agent', 'specialist', 'bnzxmc', ['knowledge/kb-escalation-paths/body']],
  ['Agents', 'Specialists', '1hhwybu', ['knowledge/kb-escalation-paths/check/q-esc-1/explanation']],
  ['agent', 'specialist', 'n7cwy2', ['knowledge/kb-using-macros/slides/sl-mac-3/alt']],
  ['Notes always come from agents', 'Notes always come from specialists', '', ['knowledge/kb-reading-a-ticket/check/q-rat-1/options/o3/label']],
  ['an agent', 'a specialist', 'gnozwq', ['knowledge/kb-sla-explained/body']],
  ['agent', 'person', 'en9okt', ['knowledge/kb-closing-well/objective']],
  ['agent', 'person', 'uierm7', ['knowledge/kb-closing-well/body']],
  ['agent that is <strong>Support Agent', 'specialist that is <strong>Support Specialist', 'ewhs0b', ['knowledge/kb-onboarding-checklist/slides/sl-onb-5/caption']],
  ['agents', 'specialists', '1l3d8m', ['tickets/tkt-4818/description']],
  ['the agent console', 'my workspace', '1euvwm4', ['tickets/tkt-4819/description']],
  ['Agent console', 'Open a ticket in My Workspace', '16h1jnf', ['tickets/tkt-4819/comments/cmt-4819-2/body']],
  ['agent', 'specialist', '1dxefyh', ['tickets/tkt-4819/comments/cmt-4819-3/body']],
  ['agent side panel', 'side panel on a ticket', 'w397xl', ['tasks/tsk-aca-02/description']],
  ['Wire course completion into the agent scorecard', 'Wire course completion into the specialist scorecard', '', ['tasks/tsk-aca-07/title']],
  ['agents', 'specialists', '7se37n', ['tasks/tsk-aca-08/description']],
  ['agents', 'specialists', '5auwuj', ['tasks/tsk-me-04/description', 'activity/act-0018/detail']],
  ['agents', 'support specialists', '1k0puzi', ['projects/prj-academy-launch/description']],
  ['Internal agents', 'Specialists', '', ['projects/prj-academy-launch/fields/cf-aca-audience/options/agents/label']],
  ['new-agent', 'new-hire', '1u0ehrs', ['rules/rule-enterprise-senior-queue/description']],
  ['agents', 'specialists', 'shmx3b', ['slaPolicies/sla-internal/description']],
  ['New hire — Sam Whitfield (Support Agent)', 'New hire — Sam Whitfield (Support Specialist)', '', ['automations/auto-onboarding/sample/ticket/title', 'automationRuns/*/steps/*/output/ticket/title', 'automationRuns/*/steps/*/input/ticket/title']],
  ['Coaching review with the agent', 'Coaching review with the specialist', '', ['automations/auto-csat-followup/nodes/csat-task/name', 'automationRuns/*/steps/*/name']],
  ['CSAT 2/5 — coaching review with the resolving agent', 'CSAT 2/5 — coaching review with the resolving specialist', '', ['automationRuns/*/steps/*/output/task/title', 'automationRuns/*/steps/*/input/task/title']],
  ['New hire form submitted — Sam Whitfield (Support Agent)', 'New hire form submitted — Sam Whitfield (Support Specialist)', '', ['automationRuns/*/trigger']],
  ['agent', 'specialist', '18ft2ub', ['curricula/cur-support-agent/summary']],
  ['Northwind Support Agent', 'Northwind Support Specialist', '', ['curricula/cur-support-agent/certificateName']],
  ['Agents', 'Specialists', 'yl34ot', ['curricula/cur-support-agent/note']],
  ['Use macros and the agent workspace', 'Use macros and the workspace', '', ['curricula/cur-support-agent/competencies/cmp-sa-tools/label']],
  ['agents', 'specialists', '18ua2y6', ['curricula/cur-customer-admin/summary']],
  ['agent workspace', 'workspace', '181qish', ['courses/crs-support-tooling/summary']],
  ['agents', 'specialists', 'f5zxnr', ['courses/crs-customer-admin/modules/mod-ca-support/summary']],
  ['agent', 'side', 'obnhja', ['activity/act-0034/detail']],
  ['agent', 'side', '4h686i', ['activity/act-0042/detail']],
  ['Title: Support Agent (new) → Support Agent', 'Title: Support Specialist (new) → Support Specialist', '', ['syncRuns/*/entries/*/detail']],
  ['Role: Agent → Administrator', 'Role: Specialist → Administrator', '', ['syncRuns/*/entries/*/detail']],
  ['Role: Administrator → Agent', 'Role: Administrator → Specialist', '', ['syncRuns/*/entries/*/detail']],
  ['Role: Agent → Manager', 'Role: Specialist → Manager', '', ['syncRuns/*/entries/*/detail']],
  ['Role: Manager → Agent', 'Role: Manager → Specialist', '', ['syncRuns/*/entries/*/detail']],
  ['Role: Agent → Requester', 'Role: Specialist → Requester', '', ['syncRuns/*/entries/*/detail']],
  ['Role: Requester → Agent', 'Role: Requester → Specialist', '', ['syncRuns/*/entries/*/detail']],
];

/** FNV-1a over the text, in base 36. */
function sumOf(s) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193);
  return (h >>> 0).toString(36);
}

/** `value` with every string at `path` passed through `fn`; the same object when nothing changed. */
function mapAt(value, path, fn) {
  if (!path.length) return typeof value === 'string' ? fn(value) : value;
  if (!value || typeof value !== 'object') return value;
  const [step, ...rest] = path;
  const names = step.split(',');
  const isList = Array.isArray(value);
  let next = value;
  for (const key of Object.keys(value)) {
    if (!(isList ? step === '*' || names.includes(value[key]?.id) : names.includes(key))) continue;
    const to = mapAt(value[key], rest, fn);
    if (to === value[key]) continue;
    if (next === value) next = isList ? [...value] : { ...value };
    next[key] = to;
  }
  return next;
}

/** The form and question whose option 'Support Agent' was renamed: an option's text IS its stored value. */
const RENAMED_OPTION = { 'sf-new-hire': 'nh-function', 'sf-svc-role-change': 'rc-new-function' };

/** A condition someone built on that question follows the option it names, or the field it guards
 * would never show again. A condition on any other question, or in a copy of the form, stays. */
function followOption(state) {
  if (!Array.isArray(state?.subforms)) return state;
  let moved = false;
  const subforms = state.subforms.map(form => {
    const question = RENAMED_OPTION[form?.id];
    const points = f => f?.showIf?.fieldId === question && f.showIf.value === 'Support Agent';
    if (!question || !Array.isArray(form.fields) || !form.fields.some(points)) return form;
    moved = true;
    return { ...form, fields: form.fields.map(f => (points(f) ? { ...f, showIf: { ...f.showIf, value: 'Support Specialist' } } : f)) };
  });
  return moved ? { ...state, subforms } : state;
}

export function staffAreSpecialists(state) {
  let next = followOption(state);
  for (const [from, to, sum, addresses] of ROWS) {
    const swap = text => (sum
      ? (sumOf(text) === sum ? text.replace(from, () => to) : text)
      : (text === from ? to : text));
    for (const address of addresses) next = mapAt(next, address.split('/'), swap);
  }
  return next;
}
