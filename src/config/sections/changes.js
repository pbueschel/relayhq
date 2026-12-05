/**
 * Changes — the card sections Configuration describes (W17.12).
 *
 * Per card kind: the card's sections in on-screen order, and the built-in fields
 * in each with whether a person can change them on the card. Configuration's
 * "What people can edit" block reads this, and a section's `id` is where a
 * custom field is placed (`<CustomFieldSlot sectionId="…" />`).
 *
 * DRAFTED by r3-fields from reading the cards on 2026-12-04. The module's agent
 * owns this file and keeps it true to the card: when a section or a field moves,
 * change it here in the same commit.
 *
 * The change card is the worked example: every section below has a
 * CustomFieldSlot (src/views/Changes.jsx). Checked by m-service, 2026-12-05:
 * nine sections, nine slots; "Who signs it" is the Change Advisory Board, the
 * on-call authorization or the Pre-approved block, by change type, and each has
 * the `authority` slot. The card's last block, Comments (W17.9), holds no fields
 * of the record and is not a section a field can be placed in.
 */

const f = (label, editable = false) => ({ label, editable });

export const SECTIONS = {
  change: [
    { id: 'strip', label: 'Where it stands', fields: [f('Status', true), f('Type'), f('Risk'), f('Requested by'), f('Implementer', true), f('Cancel reason', true)] },
    { id: 'what-is-changing', label: 'What is changing', fields: [f('Title', true), f('Description', true), f('Raised')] },
    { id: 'affected', label: 'Affected', fields: [f('Services', true), f('Assets', true), f('Locations'), f('Components')] },
    { id: 'linked-records', label: 'Linked records', fields: [f('Linked records', true), f('Link type', true)] },
    { id: 'window', label: 'Window', fields: [f('Planned start', true), f('Planned end', true), f('Actual start'), f('Actual end')] },
    { id: 'risk-assessment', label: 'Risk assessment', fields: [f('Risk questions', true), f('Impact if it goes wrong', true), f('Risk and impact'), f('Risk points')] },
    { id: 'planning', label: 'Planning', fields: [f('Implementation plan', true), f('Backout plan', true), f('Test plan', true), f('Justification', true)] },
    { id: 'authority', label: 'Who signs it', fields: [f('Policy'), f('Stage'), f('Approvers'), f('Votes', true)] },
    { id: 'post-implementation-review', label: 'Post-implementation review', fields: [f('Outcome', true), f('Review notes', true), f('Follow-ups')] },
  ],
};
