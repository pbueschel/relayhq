/**
 * Problems — the card sections Configuration describes (W17.12).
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
 * A PROBLEM DOES NOT CARRY CUSTOM FIELDS THIS ROUND. The kinds that can are
 * ticket, change, asset (unit), license, contract, task, person and company
 * (W17.12); `problem` is not one of them, so the problem card has no
 * CustomFieldSlot and Configuration says so for this kind. The sections below
 * describe the card ("What people can edit") and are not places a field can go.
 * Checked against ProblemCard by m-service, 2026-12-05. The card's last block,
 * Comments (W17.9), holds no fields of the record and is not listed.
 */

const f = (label, editable = false) => ({ label, editable });

export const SECTIONS = {
  problem: [
    { id: 'strip', label: 'Where it stands', fields: [f('Status', true), f('Priority', true), f('Workaround documented'), f('Owner', true)] },
    { id: 'impact', label: 'Impact', fields: [f('Impact statement'), f('Incidents linked'), f('Still open'), f('Days unresolved'), f('Customers'), f('Internal teams')] },
    { id: 'linked-incidents', label: 'Linked incidents', fields: [f('Incidents', true)] },
    { id: 'permanent-fix', label: 'Permanent fix', fields: [f('Change', true)] },
    { id: 'knowledge-atoms', label: 'Knowledge atoms', fields: [f('Atoms', true)] },
    { id: 'root-cause-analysis', label: 'Root cause analysis', fields: [f('Symptom', true), f('Root cause', true), f('Workaround', true), f('Visible in the customer portal'), f('Contributing factors')] },
  ],
};
