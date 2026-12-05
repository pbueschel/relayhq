/**
 * Automations — the card sections Configuration describes (W17.12).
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
 * A workflow is a canvas (a granted exception to the record rule), not a card,
 * so only a run is described here. A run carries no custom field this round
 * (W17.12). Made true to RunCard by m-rules on 2026-12-05.
 */

const f = (label, editable = false) => ({ label, editable });

export const SECTIONS = {
  run: [
    { id: 'strip', label: 'Where it stands', fields: [f('Status'), f('Mode'), f('Steps ran'), f('Items'), f('Started by'), f('Acted on'), f('Workflow')] },
    { id: 'why-stopped', label: 'Why it stopped', fields: [f('Failed at'), f('Waiting at')] },
    { id: 'steps', label: 'Steps', fields: [f('Step'), f('Status'), f('Branch taken'), f('Records'), f('People skipped'), f('Input'), f('Output'), f('Duration')] },
    { id: 'comments', label: 'Comments', fields: [f('Comments', true)] },
  ],
};
