/**
 * Products & Services — the card sections Configuration describes (W17.12).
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
 * Checked against both cards by m-catalog on 2026-12-05. Neither kind carries
 * custom fields this round (Configuration says so), so no section here is a
 * placement target yet. A category or sub-category opened as a `catalogitem`
 * card shows what is beneath it in place of the three item sections. Both cards
 * end with a comment thread (W17.9); comments are posted, never edited, so the
 * thread is not listed as a field.
 */

const f = (label, editable = false) => ({ label, editable });

export const SECTIONS = {
  catalogitem: [
    { id: 'strip', label: 'Where it stands', fields: [f('Name', true), f('Description', true), f('Audience', true), f('Tier'), f('Popular'), f('Fulfillment'), f('Owner')] },
    { id: 'knowledge', label: 'Knowledge', fields: [f('Knowledge atoms', true)] },
    { id: 'request-forms', label: 'Request forms', fields: [f('Request forms', true)] },
    { id: 'linked-assets', label: 'Linked assets', fields: [f('Linked assets')] },
  ],
  serviceitem: [
    { id: 'strip', label: 'Where it stands', fields: [f('Status', true), f('Audience', true), f('Category', true), f('Popular', true), f('Grants access'), f('Price')] },
    { id: 'request-form', label: 'Request form', fields: [f('Request form', true)] },
    { id: 'before-you-order', label: 'Before you order', fields: [f('Knowledge atoms', true)] },
    { id: 'fulfillment', label: 'Fulfillment', fields: [f('Fulfillment queue', true), f('Approval policy', true)] },
    { id: 'provisions', label: 'Provisions', fields: [f('Asset model', true), f('License')] },
    { id: 'price-delivery', label: 'Price and delivery', fields: [f('One-off price', true), f('Recurring price', true), f('Recurrence', true), f('Delivery', true)] },
    { id: 'requester-reads', label: 'What the requester reads', fields: [f('Name', true), f('Short description', true), f('Full description', true), f('Icon', true)] },
  ],
};
