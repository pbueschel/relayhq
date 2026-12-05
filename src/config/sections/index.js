/**
 * Every module's card sections, keyed by sidebar item id (W17.12).
 *
 * Configuration's menu has one entry per sidebar item; this says which card
 * kinds each entry describes, in the order its blocks are shown, and where each
 * kind's sections are declared. A kind that cannot carry custom fields this
 * round is still described — the page says so in one line.
 */
import { SECTIONS as workspace } from './workspace.js';
import { SECTIONS as projects } from './projects.js';
import { SECTIONS as changes } from './changes.js';
import { SECTIONS as problems } from './problems.js';
import { SECTIONS as assets } from './assets.js';
import { SECTIONS as companies } from './companies.js';
import { SECTIONS as proposals } from './proposals.js';
import { SECTIONS as catalog } from './catalog.js';
import { SECTIONS as library } from './library.js';
import { SECTIONS as rules } from './rules.js';
import { SECTIONS as automations } from './automations.js';
import { SECTIONS as users } from './users.js';

/** Sidebar item id → { kind → sections }. */
export const MODULE_SECTIONS = {
  workspace, projects, changes, problems, assets, companies, proposals,
  catalog, library, rules, automations, users,
};

/** What each kind's block is called on the Configuration page. */
export const KIND_LABEL = {
  ticket: 'Ticket', approval: 'Approval', task: 'Task', project: 'Project', change: 'Change',
  problem: 'Problem', asset: 'Hardware unit', license: 'Software license', location: 'Location',
  contract: 'Agreement', company: 'Company', proposal: 'Proposal', catalogitem: 'Catalog item',
  serviceitem: 'Service', knowledge: 'Knowledge atom', form: 'Request form', portalform: 'Portal',
  course: 'Course', curriculum: 'Curriculum', learner: 'Learner', queue: 'Queue', rule: 'Rule',
  policy: 'Approval policy', sla: 'SLA', run: 'Automation run', person: 'Person',
};

/** A kind's sections wherever they are declared, or []. */
export function sectionsOf(kind) {
  for (const byKind of Object.values(MODULE_SECTIONS)) if (byKind[kind]) return byKind[kind];
  return [];
}
