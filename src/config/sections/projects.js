/**
 * Projects — the card sections Configuration describes (W17.12).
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
 * Projects' own per-project fields (defined on a project, stored on a task as
 * `task.fields`) are left as they are this round; they show in a task's Facts
 * section beside any custom field placed there.
 */

const f = (label, editable = false) => ({ label, editable });

export const SECTIONS = {
  task: [
    { id: 'strip', label: 'Where it stands', fields: [f('Status', true), f('Priority', true), f('Due', true), f('Assigned', true), f('Course'), f('Tags')] },
    { id: 'what-this-is', label: 'What this is', fields: [f('Notes', true)] },
    { id: 'work-beneath', label: 'The work beneath', fields: [f('Subtasks', true), f('Checklists', true), f('Done count')] },
    { id: 'what-it-waits-on', label: 'What it waits on', fields: [f('Waiting on', true), f('Blocks', true)] },
    { id: 'linked-records', label: 'Linked records', fields: [f('Linked records')] },
    { id: 'facts', label: 'Facts', fields: [f('Name', true), f('Starts', true), f('Due', true), f('Estimate', true), f('Milestone', true), f('Effort'), f('Project fields', true), f('Watchers', true), f('Raised by'), f('Created and updated')] },
  ],
  project: [
    { id: 'strip', label: 'Where it stands', fields: [f('Health'), f('Curriculum'), f('Owner', true)] },
    { id: 'what-this-is', label: 'What this is', fields: [f('Description', true)] },
    { id: 'progress', label: 'Progress', fields: [f('Progress'), f('Effort'), f('Late'), f('Milestones')] },
    { id: 'facts', label: 'Facts', fields: [f('Name', true), f('Starts', true), f('Target', true), f('Created')] },
    { id: 'workflow', label: 'Workflow', fields: [f('Statuses', true), f('Tasks per status')] },
    { id: 'project-fields', label: 'Custom fields', fields: [f('Fields', true)] },
    { id: 'members', label: 'Members', fields: [f('Members', true)] },
  ],
};
