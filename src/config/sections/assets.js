/**
 * Assets — the card sections Configuration describes (W17.12).
 *
 * Per card kind: the card's sections in on-screen order, and the built-in fields
 * in each with whether a person can change them on the card. Configuration's
 * "What people can edit" block reads this, and a section's `id` is where a
 * custom field is placed (`<CustomFieldSlot sectionId="…" />`).
 *
 * DRAFTED by r3-fields from reading the cards on 2026-12-04; made true to the
 * cards by m-assets on 2026-12-05 (notes are editable since W17.9, the unit's
 * Warranty and the license's Renews facts were missing). The module's agent
 * owns this file and keeps it true to the card: when a section or a field moves,
 * change it here in the same commit.
 *
 * W17.11 (r3-renewals, 2026-12-05): the support group sits beside the person
 * responsible on the unit and license facts; the agreement's renewal section
 * holds the new terms, the exit form, the end-day line, the work raised and,
 * once ended, the audit record. The banner a decision puts on a covered unit or
 * license is not a section: it holds no field.
 *
 * Every section listed here carries a CustomFieldSlot on the unit, license and
 * agreement cards. The location card carries no custom fields this round, so
 * its sections are descriptive only. The Comments thread closing each card is
 * not a section: it holds comments, not fields, and nothing is placed in it.
 *
 * The asset card shows a hardware unit (kind `asset`) and a software license
 * (`license`) with different sections, so the two are listed — and carry
 * custom fields — separately.
 */

const f = (label, editable = false) => ({ label, editable });

export const SECTIONS = {
  asset: [
    { id: 'strip', label: 'Where it stands', fields: [f('Status', true), f('Warranty'), f('Note for the next movement', true)] },
    { id: 'facts', label: 'The facts', fields: [f('Held by', true), f('Managed by'), f('Support group', true), f('Location', true), f('Contract'), f('Warranty'), f('End of life'), f('Purchased'), f('Cost'), f('Notes', true)] },
    { id: 'needs-carries', label: 'What it needs and carries', fields: [f('Needs'), f('Carries')] },
    { id: 'catalog-items', label: 'Catalog items it answers for', fields: [f('Catalog items', true)] },
    { id: 'work', label: 'Work about this record', fields: [f('Tickets'), f('Tasks'), f('Changes')] },
    { id: 'custody', label: 'Chain of custody', fields: [f('Movements')] },
  ],
  license: [
    { id: 'strip', label: 'Where it stands', fields: [f('Position'), f('Term'), f('Renews'), f('Seats allocated', true)] },
    { id: 'facts', label: 'The facts', fields: [f('Seats owned', true), f('Cost per seat'), f('Annual spend'), f('Renews'), f('License model'), f('Owner'), f('Support group', true), f('Contract'), f('Notes', true)] },
    { id: 'seat-holders', label: 'Who holds a seat', fields: [f('Holder', true), f('Seats', true), f('Since')] },
    { id: 'catalog-items', label: 'Catalog items it answers for', fields: [f('Catalog items', true)] },
    { id: 'work', label: 'Work about this record', fields: [f('Tickets'), f('Tasks'), f('Changes')] },
  ],
  location: [
    { id: 'strip', label: 'Where it stands', fields: [f('Type'), f('Parent site')] },
    { id: 'facts', label: 'The facts', fields: [f('Site lead'), f('Time zone'), f('Desks'), f('Notes', true)] },
    { id: 'sits-here', label: 'What sits here', fields: [f('Units'), f('Shared'), f('Held by people'), f('In stock')] },
    { id: 'sites-beneath', label: 'Sites beneath it', fields: [f('Sites')] },
  ],
  contract: [
    { id: 'strip', label: 'Where it stands', fields: [f('In force'), f('Ends'), f('Renewal type'), f('Decision')] },
    { id: 'renewal', label: 'Renewal', fields: [f('Notice deadline'), f('Decision', true), f('New terms', true), f('Exit form', true), f('What the end day releases'), f('Work this decision raised'), f('Audit record')] },
    { id: 'facts', label: 'The facts', fields: [f('Vendor'), f('Owner'), f('Value'), f('Term'), f('Notice period'), f('Time included'), f('Notes', true)] },
    { id: 'covers', label: 'What it covers', fields: [f('Licenses'), f('Units')] },
  ],
};
