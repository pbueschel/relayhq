/**
 * Companies — the card sections Configuration describes (W17.12).
 *
 * Per card kind: the card's sections in on-screen order, and the built-in fields
 * in each with whether a person can change them on the card. Configuration's
 * "What people can edit" block reads this, and a section's `id` is where a
 * custom field is placed (`<CustomFieldSlot sectionId="…" />`).
 *
 * Drafted by r3-fields on 2026-12-04; made true to `CompanyCard`
 * (src/views/Companies.jsx) by m-users on 2026-12-05. When a section or a field
 * moves on the card, change it here in the same commit.
 *
 * A company carries custom fields (Customer tier). The Companies module is off
 * in the single-company build; Configuration then shows this kind under Users,
 * beside the contacts who belong to these companies. On the operator's own
 * record the grant grid is replaced by one "Sharing" line, and fields placed in
 * `what-we-can-see` show there. A company is never closed, so `canClose` does
 * not apply. The card ends with its comment thread, which holds no fields.
 */

const f = (label, editable = false) => ({ label, editable });

export const SECTIONS = {
  company: [
    { id: 'who-they-are', label: 'Who they are', fields: [f('Domain', true), f('Parent company', true), f('Health'), f('Plan', true), f('Seats', true), f('Customer since'), f('Account manager', true), f('Agreements'), f('Proposals'), f('People')] },
    { id: 'what-we-can-see', label: 'What we can see', fields: [f('Tickets', true), f('Projects', true), f('Estate', true), f('Catalog and configuration', true), f('Agreed by', true)] },
    { id: 'what-that-lets-us-see', label: 'What that lets us see right now', fields: [f('Tickets'), f('Projects'), f('Estate'), f('Catalog and configuration')] },
    { id: 'what-changed-here', label: 'What changed here', fields: [f('Activity')] },
  ],
};
