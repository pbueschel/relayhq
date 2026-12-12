/**
 * Seed composition.
 *
 * Each domain owns one file. Adding demo data means editing your domain's file
 * only — this index just assembles. The seed is immutable: the store copies it
 * at boot and every user action mutates the copy, never these modules.
 */

import { emptyState } from '../schema.js';
import { CURRENT_USER, AGENTS, DIRECTORY, CONTACTS, ORGANIZATIONS, JOB_FUNCTIONS } from './people.js';
import { IDENTITY_PROVIDERS, IDENTITY_CHANGES, SYNC_RUNS, PEOPLE_IMPORTS } from './identity.js';
import { SELF_ORG_ID, stampOrgIds } from './companies.js';
import { PROPOSALS } from './proposals.js';
import { CHILD_NODES } from './childnodes.js';
import { TIME_ENTRIES } from './time.js';
import { CATALOG } from './catalog.js';
import { KNOWLEDGE } from './knowledge.js';
import { SUBFORMS, FORMS } from './forms.js';
import { SERVICE_CATEGORIES, SERVICE_ITEMS, SERVICE_SUBFORMS } from './servicecatalog.js';
import { QUEUES, RULES, APPROVAL_POLICIES, SLA_POLICIES } from './rules.js';
import { TICKETS, PROBLEMS, CHANGES, APPROVALS } from './service.js';
import { TASKS, PROJECTS } from './work.js';
import { ASSETS, ASSET_MODELS, LOCATIONS, CONTRACTS } from './assets.js';
import { CURRICULA, COURSES, ENROLLMENTS } from './learning.js';
import { LESSON_RECORDS } from './lessonrecords.js';
import { AUTOMATIONS, AUTOMATION_RUNS } from './automations.js';
import { ACTIVITY } from './activity.js';
import { FIELD_DEFS, FIELD_PLACEMENTS, stampCustomValues } from './fields.js';

export function buildSeed() {
  const s = emptyState();

  s.currentUser = CURRENT_USER;
  s.agents = AGENTS;
  s.directory = DIRECTORY;
  s.contacts = CONTACTS;
  s.organizations = ORGANIZATIONS;
  s.jobFunctions = JOB_FUNCTIONS;

  /* Where people come from. Every person row already carries its own source;
   * these are the provider, the changes waiting at it, the sync log and the
   * bulk imports those rows point at. Nothing here reaches a network. */
  s.identityProviders = IDENTITY_PROVIDERS;
  s.identityChanges = IDENTITY_CHANGES;
  s.syncRuns = SYNC_RUNS;
  s.peopleImports = PEOPLE_IMPORTS;

  s.catalog = CATALOG;
  s.knowledge = KNOWLEDGE;
  // A service item's request form is an ordinary subform, so the service
  // catalog contributes into the same collection rather than growing a second
  // form model. Same builder, same conditional fields, same routing.
  s.subforms = [...SUBFORMS, ...SERVICE_SUBFORMS];
  s.forms = FORMS;

  s.serviceCategories = SERVICE_CATEGORIES;
  s.serviceItems = SERVICE_ITEMS;

  s.queues = QUEUES;
  s.rules = RULES;
  s.approvalPolicies = APPROVAL_POLICIES;
  s.slaPolicies = SLA_POLICIES;

  s.tickets = TICKETS;
  s.problems = PROBLEMS;
  s.changes = CHANGES;
  s.approvals = APPROVALS;

  s.tasks = TASKS;
  s.projects = PROJECTS;
  // Service time. Extends the tasks model — a task keeps its estimate and its
  // hours; a time entry answers who spent how long on whose ticket.
  s.timeEntries = TIME_ENTRIES;

  s.assets = ASSETS;
  s.assetModels = ASSET_MODELS;
  s.locations = LOCATIONS;
  s.contracts = CONTRACTS;

  s.curricula = CURRICULA;
  s.courses = COURSES;
  s.enrollments = ENROLLMENTS;
  // One record per read of an atom, carrying WHICH surface it was read on.
  // The 'course' half is derived from ENROLLMENTS above, so the two cannot drift.
  s.lessonRecords = LESSON_RECORDS;

  s.automations = AUTOMATIONS;
  s.automationRuns = AUTOMATION_RUNS;

  // A priced offer to one company. Lines reference serviceItems by id.
  s.proposals = PROPOSALS;

  /* What a child company stores about the parent's catalog — ONLY what it
   * changed. Every other field reads through live at the version the child
   * holds, and no article and no intake form is ever copied. */
  s.childNodes = CHILD_NODES;

  s.activity = ACTIVITY;

  /* Notes and comments are two things (W17.9). Both start empty: no seeded
   * comment and no seeded history, so every entry a reviewer sees was made in
   * this browser by a press they can replay. */
  s.comments = [];
  s.noteVersions = [];

  /* Custom fields (W17.12): one definition per field, where each is placed, and
   * the handful of values the demo starts with, written onto records by id. */
  s.fieldDefs = FIELD_DEFS;
  s.fieldPlacements = FIELD_PLACEMENTS;
  stampCustomValues(s);

  s.settings = {
    // RelayHQ runs internal and external service on one instance. The mode
    // toggle changes vocabulary and which surfaces are emphasised; it does not
    // fork the data model.
    mode: 'both',              // 'internal' | 'external' | 'both'
    orgName: 'Northwind Systems',
    /* WHICH COMPANY THIS INSTANCE IS. Northwind Systems is an ordinary
     * `organizations` row — the one with `parentId: null` — and this points at
     * it. Everything that used to be a stored `isExternal` flag derives from
     * the comparison `record.orgId !== settings.selfOrgId`. */
    selfOrgId: SELF_ORG_ID,
    /* Single-company mode. The evaluation build shows the sample operator only; the
     * multi-company layer is switched off, not removed. See src/lib/tenancy.js. */
    multiCompany: false,
    businessHours: { start: '09:00', end: '17:00', days: [1, 2, 3, 4, 5], tz: 'America/Chicago' },
    /* How long the record of an ended agreement is kept (W17.11), in years; null is
     * forever — Phil's default. An Administrator changes it in Configuration › Assets. */
    endedAgreementRecordYears: null,
    /* Lists of choices (W17.10.12.3): words added on Configuration and not yet
     * carried by any record. W17.10.16: one department made here by hand, which
     * no directory supplies, so the department list shows a row that can be
     * renamed and deleted beside the ones Northwind directory locks. */
    lists: { department: ['Field Services'] },
  };

  /* EVERY RECORD LANDS IN EXACTLY ONE COMPANY, and this is where that happens.
   * The pass runs LAST because it derives two collections from others: an
   * approval takes its company from the record it is deciding, and an enrolment
   * from its learner. Run it earlier and both would read an empty table.
   * The policy, and the two rulings that look arbitrary, are in companies.js. */
  stampOrgIds(s);

  return s;
}
