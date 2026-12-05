/**
 * Companies — the card sections Configuration describes (W17.12).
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
 * A company carries custom fields (Customer tier). The Companies module is off
 * in the single-company build; Configuration then shows this kind under Users,
 * beside the contacts who belong to these companies.
 */

const f = (label, editable = false) => ({ label, editable });

export const SECTIONS = {
  company: [
    { id: 'who-they-are', label: 'Who they are', fields: [f('Domain'), f('Parent company'), f('Health'), f('Plan'), f('Seats'), f('Customer since'), f('Account manager')] },
    { id: 'what-we-can-see', label: 'What we can see', fields: [f('Tickets', true), f('Projects', true), f('Estate', true), f('Catalog and configuration', true), f('Agreed by', true)] },
    { id: 'what-that-lets-us-see', label: 'What that lets us see right now', fields: [f('Tickets'), f('Projects'), f('Estate'), f('Catalog and configuration')] },
    { id: 'what-changed-here', label: 'What changed here', fields: [f('Activity')] },
  ],
};
