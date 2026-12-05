/**
 * Business Rules — the card sections Configuration describes (W17.12).
 *
 * Per card kind: the card's sections in on-screen order, and the built-in fields
 * in each with whether a person can change them on the card. Configuration's
 * "What people can edit" block reads this, and a section's `id` is where a
 * custom field is placed (`<CustomFieldSlot sectionId="…" />`).
 *
 * DRAFTED by r3-fields from reading the cards on 2026-12-04; made true to the
 * cards by m-rules on 2026-12-05. The module's agent owns this file and keeps it
 * true to the card: when a section or a field moves, change it here in the same
 * commit.
 *
 * None of these four kinds carries a custom field this round (W17.12): the
 * sections are described, and no slot is placed on these cards.
 */

const f = (label, editable = false) => ({ label, editable });

export const SECTIONS = {
  queue: [
    { id: 'strip', label: 'Where it stands', fields: [f('Default queue'), f('Audience'), f('Members')] },
    { id: 'belongs-here', label: 'What belongs here', fields: [f('Name', true), f('Intake address', true), f('Description', true), f('Audience', true), f('Color', true)] },
    { id: 'lands-here', label: 'What lands here', fields: [f('Request forms'), f('Rules'), f('Approval stages'), f('Waiting now')] },
    { id: 'who-picks-up', label: 'Who picks it up', fields: [f('Members', true)] },
    { id: 'comments', label: 'Comments', fields: [f('Comments', true)] },
  ],
  rule: [
    { id: 'strip', label: 'Where it stands', fields: [f('Enabled', true), f('Run order', true)] },
    { id: 'why', label: 'Why this exists', fields: [f('Name', true), f('Why this exists', true)] },
    { id: 'when', label: 'When', fields: [f('Summary'), f('Trigger', true), f('Conditions', true)] },
    { id: 'then', label: 'Then', fields: [f('Actions', true)] },
    { id: 'test', label: 'Test', fields: [f('Sample record', true), f('Outcome')] },
    { id: 'comments', label: 'Comments', fields: [f('Comments', true)] },
  ],
  policy: [
    { id: 'strip', label: 'Where it stands', fields: [f('Enabled', true), f('On rejection', true), f('Stages', true)] },
    { id: 'protects', label: 'What this protects', fields: [f('Name', true), f('Description', true)] },
    { id: 'when', label: 'When', fields: [f('Summary'), f('Conditions', true), f('Started by rules'), f('Required by forms')] },
    { id: 'then', label: 'Then', fields: [f('Stages', true), f('Approvers', true), f('Decision rule', true), f('Due in (hours)', true), f('If nobody decides in time', true)] },
    { id: 'test', label: 'Test', fields: [f('Preview as requester', true), f('Who would be asked')] },
    { id: 'running-now', label: 'Running now', fields: [f('Approvals')] },
    { id: 'comments', label: 'Comments', fields: [f('Comments', true)] },
  ],
  sla: [
    { id: 'strip', label: 'Where it stands', fields: [f('First response'), f('Resolution')] },
    { id: 'promised', label: 'What was promised', fields: [f('Name', true), f('Description', true)] },
    { id: 'when', label: 'When', fields: [f('Applies to', true), f('Plan', true), f('Customers on this plan'), f('Clock', true)] },
    { id: 'then', label: 'Then', fields: [f('First response target (hours)', true), f('Resolution target (hours)', true), f('Per-priority targets', true)] },
    { id: 'on-clock', label: 'On this clock now', fields: [f('Open tickets'), f('Resolved or closed')] },
    { id: 'comments', label: 'Comments', fields: [f('Comments', true)] },
  ],
};
