/**
 * Assets — the card sections Configuration describes (W17.12).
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
 * The asset card shows a hardware unit (kind `asset`) and a software license
 * (`license`) with different sections, so the two are listed — and carry
 * custom fields — separately.
 */

const f = (label, editable = false) => ({ label, editable });

export const SECTIONS = {
  asset: [
    { id: 'strip', label: 'Where it stands', fields: [f('Status', true), f('Warranty'), f('Note for the next movement', true)] },
    { id: 'facts', label: 'The facts', fields: [f('Held by', true), f('Managed by'), f('Location', true), f('Contract'), f('End of life'), f('Purchased'), f('Cost'), f('Notes')] },
    { id: 'needs-carries', label: 'What it needs and carries', fields: [f('Needs'), f('Carries')] },
    { id: 'catalog-items', label: 'Catalog items it answers for', fields: [f('Catalog items', true)] },
    { id: 'work', label: 'Work about this record', fields: [f('Tickets'), f('Tasks'), f('Changes')] },
    { id: 'custody', label: 'Chain of custody', fields: [f('Movements')] },
  ],
  license: [
    { id: 'strip', label: 'Where it stands', fields: [f('Position'), f('Term'), f('Renews'), f('Seats allocated', true)] },
    { id: 'facts', label: 'The facts', fields: [f('Seats owned', true), f('Cost per seat'), f('Annual spend'), f('License model'), f('Owner'), f('Contract'), f('Notes')] },
    { id: 'seat-holders', label: 'Who holds a seat', fields: [f('Holder', true), f('Seats', true), f('Since')] },
    { id: 'catalog-items', label: 'Catalog items it answers for', fields: [f('Catalog items', true)] },
    { id: 'work', label: 'Work about this record', fields: [f('Tickets'), f('Tasks'), f('Changes')] },
  ],
  location: [
    { id: 'strip', label: 'Where it stands', fields: [f('Type'), f('Parent site')] },
    { id: 'facts', label: 'The facts', fields: [f('Site lead'), f('Time zone'), f('Desks'), f('Notes')] },
    { id: 'sits-here', label: 'What sits here', fields: [f('Units'), f('Shared'), f('Held by people'), f('In stock')] },
    { id: 'sites-beneath', label: 'Sites beneath it', fields: [f('Sites')] },
  ],
  contract: [
    { id: 'strip', label: 'Where it stands', fields: [f('In force'), f('Ends'), f('Renewal type'), f('Decision', true)] },
    { id: 'renewal', label: 'Renewal', fields: [f('Notice deadline'), f('Decision', true), f('Renewal task')] },
    { id: 'facts', label: 'The facts', fields: [f('Vendor'), f('Owner'), f('Value'), f('Term'), f('Notice period'), f('Time included'), f('Notes')] },
    { id: 'covers', label: 'What it covers', fields: [f('Licenses'), f('Units')] },
  ],
};
