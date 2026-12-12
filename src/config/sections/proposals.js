/**
 * Proposals — the card sections Configuration describes (W17.12).
 *
 * Per card kind: the card's sections in on-screen order, and the built-in fields
 * in each with whether a person can change them on the card. Configuration's
 * "What people can edit" block reads this, and a section's `id` is where a
 * custom field is placed (`<CustomFieldSlot sectionId="…" />`).
 *
 * Drafted by r3-fields on 2026-12-04; checked against `ProposalCard`
 * (src/views/Proposals.jsx) by m-users on 2026-12-05. When a section or a field
 * moves on the card, change it here in the same commit.
 *
 * A proposal cannot carry custom fields this round, so no slot is placed and
 * Configuration says so. Lines and quantities change only while it is a draft;
 * "Before this is sent" shows only while it is a draft or sent. The card ends
 * with its comment thread, which holds no fields.
 */

const f = (label, editable = false) => ({ label, editable });

export const SECTIONS = {
  proposal: [
    { id: 'what-was-offered', label: 'What was offered', fields: [f('Lines', true), f('Quantity', true), f('Recurrence'), f('Price')] },
    { id: 'totals', label: 'Totals', fields: [f('Today'), f('Every month'), f('Every quarter'), f('Over 12 months')] },
    { id: 'before-this-is-sent', label: 'Before this is sent', fields: [f('Blockers')] },
    { id: 'what-acceptance-wrote', label: 'What acceptance wrote', fields: [f('Contract')] },
    { id: 'facts', label: 'Facts', fields: [f('Company', true), f('Plan'), f('Sent to', true), f('Owner', true), f('Sent'), f('Decided')] },
  ],
};
