/**
 * Users — the card sections Configuration describes (W17.12).
 *
 * Per card kind: the card's sections in on-screen order, and the built-in fields
 * in each with whether a person can change them on the card. Configuration's
 * "What people can edit" block reads this, and a section's `id` is where a
 * custom field is placed (`<CustomFieldSlot sectionId="…" />`).
 *
 * Drafted by r3-fields on 2026-12-04; made true to `PersonCard`
 * (src/views/Users.jsx) by m-users on 2026-12-05. When a section or a field
 * moves on the card, change it here in the same commit.
 *
 * One card serves staff and customer contacts; a field placed on `person`
 * shows on both. Fields marked editable are fixed instead on a person whose
 * identity provider owns them (Users › Identity sync › attribute mapping) — and
 * so is a custom field the mapping points at while the directory owns it (F5).
 * A person is never closed or resolved, so `canClose` does not apply to this
 * card and a required person field never blocks anything; it shows "Required".
 * The card ends with its comment thread, which holds no fields.
 */

const f = (label, editable = false) => ({ label, editable });

export const SECTIONS = {
  person: [
    { id: 'strip', label: 'Where it stands', fields: [f('Staff or customer'), f('Status', true), f('Source'), f('Role'), f('VIP')] },
    {
      id: 'who-they-are', label: 'Who they are',
      fields: [
        f('Name', true), f('Title', true), f('Department', true), f('Organization'), f('Manager', true),
        f('Location', true), f('Email', true), f('Phone', true), f('Job function', true), f('Time zone', true), f('VIP', true),
      ],
    },
    {
      id: 'where-this-came-from', label: 'Where this came from',
      fields: [
        f('Identity provider'), f('Their id there'), f('Last synced'), f('Import'), f('Imported'), f('Run by'),
        f('Entered'), f('By'), f('Directory owns'), f('Kept here'),
      ],
    },
    {
      id: 'what-is-attached', label: 'What is attached',
      fields: [
        f('Organization'), f('SLA'), f('Reports to'), f('Their reports'), f('Holds'), f('Assigned to them'),
        f('Raised by them'), f('Approvals waiting'), f('Open tasks'), f('Queues'), f('Customer accounts'), f('Learning'),
      ],
    },
    { id: 'notes', label: 'Notes', fields: [f('Notes', true)] },
  ],
};
