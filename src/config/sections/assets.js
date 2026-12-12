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
 * W17.10.12 (crud, 2026-12-11): every card's facts edit through "Edit details" —
 * the unit's tag, serial, model, dates, cost, managed by and contract; the
 * license's product, vendor, cost, renewal, term, model, owner and contract; the
 * site's name, kind, parent and address; the agreement's facts and what it covers.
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
    { id: 'facts', label: 'The facts', fields: [f('Asset tag', true), f('Serial', true), f('Model', true), f('Held by', true), f('Managed by', true), f('Support group', true), f('Location', true), f('Contract', true), f('Warranty', true), f('End of life', true), f('Purchased', true), f('Cost', true), f('Notes', true)] },
    { id: 'needs-carries', label: 'What it needs and carries', fields: [f('Needs'), f('Carries')] },
    { id: 'catalog-items', label: 'Catalog items it answers for', fields: [f('Catalog items', true)] },
    { id: 'work', label: 'Work about this record', fields: [f('Tickets'), f('Tasks'), f('Changes')] },
    { id: 'custody', label: 'Chain of custody', fields: [f('Movements')] },
  ],
  license: [
    { id: 'strip', label: 'Where it stands', fields: [f('Position'), f('Term', true), f('Renews', true), f('Seats allocated', true)] },
    { id: 'facts', label: 'The facts', fields: [f('Product', true), f('Vendor', true), f('Seats owned', true), f('Cost per seat', true), f('Annual spend'), f('Renews', true), f('Term', true), f('License model', true), f('Owner', true), f('Support group', true), f('Contract', true), f('Notes', true)] },
    { id: 'seat-holders', label: 'Who holds a seat', fields: [f('Holder', true), f('Seats', true), f('Since')] },
    { id: 'catalog-items', label: 'Catalog items it answers for', fields: [f('Catalog items', true)] },
    { id: 'work', label: 'Work about this record', fields: [f('Tickets'), f('Tasks'), f('Changes')] },
  ],
  location: [
    { id: 'strip', label: 'Where it stands', fields: [f('Kind', true), f('Parent site', true)] },
    { id: 'facts', label: 'The facts', fields: [f('Name', true), f('Address', true), f('Site lead'), f('Time zone', true), f('Desks', true), f('Notes', true)] },
    { id: 'sits-here', label: 'What sits here', fields: [f('Units'), f('Shared'), f('Held by people'), f('In stock')] },
    { id: 'sites-beneath', label: 'Sites beneath it', fields: [f('Sites')] },
  ],
  contract: [
    { id: 'strip', label: 'Where it stands', fields: [f('In force'), f('Ends'), f('Renewal type'), f('Decision')] },
    { id: 'renewal', label: 'Renewal', fields: [f('Notice deadline'), f('Decision', true), f('New terms', true), f('Exit form', true), f('What the end day releases'), f('Work this decision raised'), f('Audit record')] },
    { id: 'facts', label: 'The facts', fields: [f('Name', true), f('Vendor', true), f('Owner', true), f('Value', true), f('Term', true), f('Notice period', true), f('Type', true), f('Time included'), f('Notes', true)] },
    { id: 'covers', label: 'What it covers', fields: [f('Licenses', true), f('Units', true)] },
  ],
};
