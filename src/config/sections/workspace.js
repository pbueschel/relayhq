/**
 * My Workspace — the card sections Configuration describes (W17.12).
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
  ticket: [
    { id: 'strip', label: 'Where it stands', fields: [f('Status', true), f('Priority', true), f('Queue', true), f('Assigned', true), f('Labels'), f('SLA')] },
    { id: 'requester', label: 'Who it is from', fields: [f('Requester'), f('Customer or employee'), f('VIP'), f('Copied in'), f('Email'), f('Plan and seats')] },
    { id: 'conversation', label: 'Conversation', fields: [f('Description'), f('Came in on'), f('Raised against'), f('Replies and internal notes', true)] },
    { id: 'linked-items', label: 'Linked items', fields: [f('Linked items', true)] },
    { id: 'time', label: 'Time', fields: [f('Entries', true), f('Logged'), f('Chargeable', true), f('Agreement')] },
  ],
  approval: [
    { id: 'strip', label: 'Where it stands', fields: [f('Status', true), f('Stage'), f('Approved count'), f('Due'), f('Raised by')] },
    { id: 'what-this-decides', label: 'What this decides', fields: [f('Record'), f('Record status')] },
    { id: 'stage-ladder', label: 'Stage ladder', fields: [f('Stage'), f('Rule'), f('Approvers', true), f('Verdict', true), f('Due'), f('On timeout')] },
    { id: 'why-this-approval-exists', label: 'Why this approval exists', fields: [f('Policy'), f('Conditions')] },
  ],
};
