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
 */

const f = (label, editable = false) => ({ label, editable });

export const SECTIONS = {
  catalogitem: [
    { id: 'strip', label: 'Where it stands', fields: [f('Name', true), f('Description', true), f('Audience', true), f('Tier'), f('Fulfillment'), f('Owner')] },
    { id: 'knowledge', label: 'Knowledge', fields: [f('Knowledge atoms', true)] },
    { id: 'request-forms', label: 'Request forms', fields: [f('Request forms', true)] },
    { id: 'linked-assets', label: 'Linked assets', fields: [f('Linked assets')] },
  ],
  serviceitem: [
    { id: 'strip', label: 'Where it stands', fields: [f('Status', true), f('Audience', true), f('Category', true), f('Popular', true), f('Grants access')] },
    { id: 'request-form', label: 'Request form', fields: [f('Request form', true)] },
    { id: 'before-you-order', label: 'Before you order', fields: [f('Knowledge atoms', true)] },
    { id: 'fulfillment', label: 'Fulfillment', fields: [f('Fulfillment queue', true), f('Approval policy', true)] },
    { id: 'provisions', label: 'Provisions', fields: [f('Asset model', true), f('License')] },
    { id: 'price-delivery', label: 'Price and delivery', fields: [f('One-off price', true), f('Recurring price', true), f('Recurrence', true), f('Delivery', true)] },
    { id: 'requester-reads', label: 'What the requester reads', fields: [f('Name', true), f('Full description', true), f('Icon', true)] },
  ],
};
