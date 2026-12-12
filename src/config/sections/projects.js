/**
 * Projects — the card sections Configuration describes (W17.12).
 *
 * PROJECTS' OWN PER-PROJECT FIELDS STAY EXACTLY AS THEY ARE THIS ROUND. A project
 * defines its own fields (`project.fields`, edited on the project card's "Custom
 * fields" block) and a task stores their values as `task.fields`. They are not
 * Configuration's custom fields, they are not migrated, and nothing here changes
 * them. They show in a task's Facts section, beside any Configuration field
 * placed there ("Project fields" below).
 *
 * Per card kind: the card's sections in on-screen order, and the built-in fields
 * in each with whether a person can change them on the card. Configuration's
 * "What people can edit" block reads this, and a section's `id` is where a
 * custom field is placed (`<CustomFieldSlot sectionId="…" />`).
 *
 * Drafted by r3-fields on 2026-12-04; made true to the cards by m-projects on
 * 2026-12-05. When a section or a field moves, change it here in the same commit.
 *
 * `task` carries custom fields: TaskCard has a slot in every section below. The
 * Comments block that ends the card is a thread, not a section of facts, so it
 * is not listed and takes no field. `project` does not carry custom fields this
 * round; its list only describes the card.
 */

const f = (label, editable = false) => ({ label, editable });

export const SECTIONS = {
  task: [
    { id: 'strip', label: 'Where it stands', fields: [f('Status', true), f('Priority', true), f('Due'), f('Assigned', true), f('Course'), f('Tags', true)] },
    { id: 'what-this-is', label: 'What this is', fields: [f('Notes', true)] },
    { id: 'work-beneath', label: 'The work beneath', fields: [f('Subtasks', true), f('Checklists', true), f('Done count')] },
    { id: 'what-it-waits-on', label: 'What it waits on', fields: [f('Waiting on', true), f('Blocks', true)] },
    { id: 'linked-records', label: 'Linked records', fields: [f('Linked records')] },
    { id: 'facts', label: 'Facts', fields: [f('Name', true), f('Starts', true), f('Due', true), f('Estimate', true), f('Milestone', true), f('Effort'), f('Project fields', true), f('Watchers', true), f('Raised by'), f('Created and updated')] },
  ],
  project: [
    { id: 'strip', label: 'At a glance', fields: [f('Health'), f('Curriculum'), f('Owner', true)] },
    { id: 'what-this-is', label: 'What this is', fields: [f('Description', true)] },
    { id: 'progress', label: 'Where it stands', fields: [f('Progress'), f('Effort'), f('Late'), f('Milestones')] },
    { id: 'facts', label: 'Facts', fields: [f('Name', true), f('Starts', true), f('Target', true), f('Created')] },
    { id: 'workflow', label: 'Workflow', fields: [f('Statuses', true), f('Tasks per status')] },
    { id: 'project-fields', label: 'Custom fields', fields: [f('Fields', true)] },
    { id: 'members', label: 'Members', fields: [f('Members', true)] },
  ],
};
