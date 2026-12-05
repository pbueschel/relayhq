/**
 * Business Rules — the card sections Configuration describes (W17.12).
 *
 * Per card kind: the card's sections in on-screen order, and the built-in fields
 * in each with whether a person can change them on the card. Configuration's
 * "What people can edit" block reads this, and a section's `id` is where a
 * custom field is placed (`<CustomFieldSlot sectionId="…" />`).
 *
 * DRAFTED by r3-fields from reading the cards on 2026-12-04. The module's agent
 * owns this file and keeps it true to the card: when a section or a field moves,
 * change it here in the same commit.
 */

const f = (label, editable = false) => ({ label, editable });

export const SECTIONS = {
  queue: [
    { id: 'strip', label: 'Where it stands', fields: [f('Default queue'), f('Audience', true), f('Members', true)] },
    { id: 'belongs-here', label: 'What belongs here', fields: [f('Name', true), f('Intake address', true), f('Description', true), f('Color', true)] },
    { id: 'lands-here', label: 'What lands here', fields: [f('Request forms'), f('Rules'), f('Approval stages'), f('Waiting now')] },
    { id: 'who-picks-up', label: 'Who picks it up', fields: [f('Members', true)] },
  ],
  rule: [
    { id: 'strip', label: 'Where it stands', fields: [f('Enabled', true), f('Run order', true)] },
    { id: 'why', label: 'Why this exists', fields: [f('Name', true), f('Why this exists', true)] },
    { id: 'when', label: 'When', fields: [f('Summary'), f('Trigger', true), f('Conditions', true)] },
    { id: 'then', label: 'Then', fields: [f('Actions', true)] },
    { id: 'test', label: 'Test', fields: [f('Sample record', true), f('Outcome')] },
  ],
  policy: [
    { id: 'strip', label: 'Where it stands', fields: [f('Enabled', true), f('On rejection', true), f('Stages', true)] },
    { id: 'protects', label: 'What this protects', fields: [f('Name', true), f('Description', true)] },
    { id: 'when', label: 'When', fields: [f('Summary'), f('Conditions', true), f('Started by rules'), f('Required by forms')] },
    { id: 'then', label: 'Then', fields: [f('Stages', true), f('Approvers', true), f('Decision rule', true), f('Due in (hours)', true), f('If nobody decides in time', true)] },
    { id: 'test', label: 'Test', fields: [f('Preview as requester', true), f('Who would be asked')] },
    { id: 'running-now', label: 'Running now', fields: [f('Approvals')] },
  ],
  sla: [
    { id: 'strip', label: 'Where it stands', fields: [f('First response', true), f('Resolution', true)] },
    { id: 'promised', label: 'What was promised', fields: [f('Name', true), f('Description', true)] },
    { id: 'when', label: 'When', fields: [f('Applies to', true), f('Plan', true), f('Customers on this plan'), f('Clock', true)] },
    { id: 'then', label: 'Then', fields: [f('First response target (hours)', true), f('Resolution target (hours)', true), f('Per-priority targets', true)] },
    { id: 'on-clock', label: 'On this clock now', fields: [f('Open tickets'), f('Resolved or closed')] },
  ],
};
