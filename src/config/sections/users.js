/**
 * Users — the card sections Configuration describes (W17.12).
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
 * One card serves staff and customer contacts; a field placed on `person`
 * shows on both.
 */

const f = (label, editable = false) => ({ label, editable });

export const SECTIONS = {
  person: [
    { id: 'strip', label: 'Where it stands', fields: [f('Staff or customer'), f('Status', true), f('Source'), f('Role'), f('VIP', true)] },
    { id: 'who-they-are', label: 'Who they are', fields: [f('Name', true), f('Title', true), f('Department', true), f('Manager', true), f('Location', true), f('Email', true), f('Phone', true), f('Job function', true)] },
    { id: 'where-this-came-from', label: 'Where this came from', fields: [f('Identity provider'), f('Their id there'), f('Last synced'), f('Directory owns'), f('Kept here')] },
    { id: 'what-is-attached', label: 'What is attached', fields: [f('Reports to'), f('Their reports'), f('Holds'), f('Assigned to them'), f('Raised by them'), f('Open tasks'), f('Learning')] },
    { id: 'notes', label: 'Notes', fields: [f('Notes', true)] },
  ],
};
