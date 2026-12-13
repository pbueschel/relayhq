/**
 * RelayHQ state shape — the contract every module builds against.
 *
 * ============================================================================
 * THE ONE STRUCTURAL CHANGE FROM v1, AND WHY
 * ============================================================================
 * v1 nested content inside catalog nodes:
 *
 *     item.actions = { subforms: [...], knowledgeBases: [...] }
 *
 * That made an article the private property of exactly one catalog item. It is
 * the right shape for a help centre and the wrong shape for everything else we
 * now need, because the product thesis is that ONE authored atom serves THREE
 * surfaces:
 *
 *     deflection   — the customer drilling the catalog hits it before the form
 *     enablement   — the agent working a ticket sees it in context
 *     training     — it is a lesson inside a course that teaches a job function
 *
 * A nested article cannot be a lesson in two courses and a help topic under two
 * catalog items at once. So knowledge and subforms are now TOP-LEVEL
 * collections, and catalog items reference them by id:
 *
 *     item.knowledgeIds = ['kb-reset-password']
 *     item.subformIds   = ['sf-access-request']
 *
 * Everything else about the catalog is unchanged. This is the change that makes
 * the training layer possible rather than bolted on.
 * ============================================================================
 */

/**
 * @typedef {Object} CatalogNode
 * @property {string} id
 * @property {string} name
 * @property {'product'|'subcategory'|'item'} type
 * @property {string} [description]
 * @property {CatalogNode[]} [children]     present on product | subcategory
 * @property {string[]} [knowledgeIds]      present on item — refs into `knowledge`
 * @property {string[]} [subformIds]        present on item — refs into `subforms`
 * @property {string[]} [assetIds]          present on item — refs into `assets`
 * @property {'internal'|'external'|'both'} [audience]
 */

/**
 * A knowledge atom. Serves as a help article, an agent-facing reference, and a
 * course lesson without being copied.
 *
 * @typedef {Object} KnowledgeItem
 * @property {string} id
 * @property {string} title
 * @property {'article'|'guide'} format   article = rich text; guide = Stories-style slides
 * @property {string} [body]              HTML, for format 'article'
 * @property {Slide[]} [slides]           for format 'guide'
 * @property {string} summary
 * @property {'draft'|'published'|'archived'} status
 * @property {'internal'|'external'|'both'} audience
 * @property {string[]} tags
 * @property {string} ownerId
 * @property {string} updatedAt
 * @property {number} [helpfulYes]
 * @property {number} [helpfulNo]
 * @property {number} [views]
 * -- fields that let the SAME atom act as a lesson --
 * @property {string} [objective]         what the learner can do after this
 * @property {number} [minutes]           estimated time
 * @property {string[]} [prerequisiteIds] other knowledge ids
 * @property {Question[]} [check]         optional knowledge check
 */

/**
 * @typedef {Object} Slide
 * @property {string} id
 * @property {'image'|'video'|'text'} type
 * @property {string} [url]
 * @property {string} [heading]
 * @property {string} caption            rich text
 * @property {number} [seconds]          auto-advance duration; 0 = manual only
 * @property {string} [alt]              required for image slides (accessibility)
 */

/**
 * @typedef {Object} Question
 * @property {string} id
 * @property {'single'|'multi'|'boolean'} type
 * @property {string} prompt
 * @property {{id:string,label:string,correct:boolean}[]} options
 * @property {string} [explanation]
 */

/**
 * A request form attached to catalog items. Multiple subforms per item is the
 * point — "Report a problem" and "Request access" are different intakes on the
 * same item and route to different queues.
 *
 * @typedef {Object} Subform
 * @property {string} id
 * @property {string} name
 * @property {string} [description]
 * @property {Field[]} fields
 * @property {{queueId:string}} [routing]
 * @property {string} [approvalPolicyId]  policy that runs on submission
 * @property {'internal'|'external'|'both'} audience
 * @property {'incident'|'service_request'} raises  what a submission BECOMES.
 *   Declared here rather than inferred at render time from `ticket.serviceItemId`:
 *   that only gets set when the portal drill stands on a service frame, so one
 *   intake reachable from both doors — sf-request-access is on 20 catalog items
 *   AND on svc-app-access — had two identities depending on the route in.
 * @property {?{kind:'hardware', modelId:string}|{kind:'software', licenceId:string}} fulfils
 *   what a service request provisions: an asset model, or a software licence.
 *   Null when the request is not for a specific product (onboarding, a desk
 *   move, an expense sign-off) — those are still service requests, they simply
 *   have no hardware or software to hang off. Never set on an incident.
 */

/**
 * @typedef {Object} Field
 * @property {string} id
 * @property {'text'|'textarea'|'select'|'multiselect'|'checkbox'|'email'|'phone'|'date'|'number'|'currency'|'file'|'user'|'asset'} type
 * @property {string} label
 * @property {boolean} required
 * @property {string[]} [options]
 * @property {string} [placeholder]
 * @property {string} [help]
 * @property {{fieldId:string, op:string, value:*}} [showIf]  conditional display
 */

/**
 * The complete root state. Modules own their own slices and must not reshape
 * another module's slice.
 */
/**
 * ============================================================================
 * TWO CATALOGS, BECAUSE THEY ANSWER DIFFERENT QUESTIONS
 * ============================================================================
 * The portal has two front doors and they are not the same shape:
 *
 *   GET HELP        "something is wrong"  → a Product › Subcategory › Item tree,
 *                   where an Item carries knowledge first and a report-a-problem
 *                   form second. This is `catalog`, unchanged.
 *
 *   SERVICE CATALOG "I want something"    → a flat Category › ServiceItem list of
 *                   orderable things, where an item carries a price, a delivery
 *                   time, an approval and a fulfilment queue. This is
 *                   `serviceCategories` + `serviceItems`, new.
 *
 * Collapsing them into one tree was the mistake. "Cannot sign in" and "Request a
 * new laptop" look similar in a tree and behave nothing alike: one wants an
 * answer, the other wants an outcome with a cost and a sign-off.
 *
 * WHAT THEY SHARE, DELIBERATELY: a ServiceItem's request form is an ordinary
 * `subform` — same builder, same conditional fields, same routing — and a
 * ServiceItem can carry `knowledgeIds` for "read this before you order". The
 * author-once rule holds across both catalogs.
 */

/**
 * @typedef {Object} ServiceCategory
 * @property {string} id
 * @property {string} name
 * @property {string} description
 * @property {string} icon                 lucide icon name
 * @property {'internal'|'external'|'both'} audience
 * @property {number} order
 */

/**
 * @typedef {Object} ServiceItem
 * @property {string} id
 * @property {string} categoryId
 * @property {string} name
 * @property {string} shortDescription     one line, shown on the card
 * @property {string} description          full copy, shown on the request screen
 * @property {string} icon
 * @property {'internal'|'external'|'both'} audience
 * @property {string} subformId            the request form — an ordinary subform
 * @property {string[]} knowledgeIds       "before you order" help
 * @property {string} [approvalPolicyId]   what has to be signed off
 * @property {boolean} [grantsAccess]      ordering this gives somebody access to
 *   something. A property of the THING, not of one form's field — a shared
 *   mailbox, elevated rights, a role change and a door badge are all access
 *   grants, and they live in three different categories with three different
 *   forms. Policies key on this rather than on a field one form happens to ask.
 * @property {string} fulfilmentQueueId    where the request lands
 * @property {number|null} price           one-off cost, null when free
 * @property {number|null} recurringPrice
 * @property {'monthly'|'annual'|null} recurrence
 * @property {number} deliveryDays         "available in N working days"
 * @property {string} [assetModelId]       when ordering provisions a real asset
 * @property {boolean} popular
 * @property {'draft'|'published'} status
 */

/**
 * ============================================================================
 * READING AN ATOM IS AN EVENT, AND IT IS RECORDED ONCE
 * ============================================================================
 * A `LessonRecord` says: this person read this atom, at this time, and THIS is
 * the surface they read it on. That last field is the whole point.
 *
 * The thesis is that one authored atom serves deflection, agent enablement and
 * training at once (Rule 0). Until reading was recorded, that claim could only
 * be argued: a customer read the guide that answered their question in the help
 * centre and nothing counted it — not toward the course the atom is a lesson
 * in, not toward deflection. The record closes that loop WITHOUT copying the
 * atom, because it carries the atom's id rather than its content.
 *
 * `source` is what makes the rollup honest. The same `knowledgeId` appearing
 * three times with three sources is one atom read three ways, which is the
 * product working, not duplication.
 *
 * `personId` is a `usr-` id from `directory` OR a `con-` id from `contacts`.
 * External readers count: a customer's admin reading the webhook guide in the
 * help centre is progress against the Customer Admin course they are enrolled
 * on, and the Academy has to be able to say so.
 *
 * `courseId` is set only when `source` is 'course' — a deflection read has no
 * course behind it, and inventing one would attribute progress to a course the
 * reader never opened.
 *
 * @typedef {Object} LessonRecord
 * @property {string} id
 * @property {string} knowledgeId          the atom that was read — never a copy of it
 * @property {string} personId             a `usr-` or a `con-` id; external readers count
 * @property {'course'|'deflection'|'agent_context'} source  which surface it was read on
 * @property {string|null} courseId        set only when source is 'course'
 * @property {string} at                   ISO timestamp
 */

/**
 * ============================================================================
 * A COMPANY IS AN `organizations` ROW WITH A NULLABLE `parentId`
 * ============================================================================
 * There is no `tenants` collection and no partition key. `locations` already
 * ships this exact pattern as a working nine-row tree, and a second hierarchy
 * mechanism would be a second thing to get wrong.
 *
 * `org-northwind` is the operator — the one row with `parentId: null`, pointed
 * at by `settings.selfOrgId`. Every record in the nine record collections
 * carries exactly one `orgId` and none carries two, so `isExternal` stops being
 * a stored flag and becomes `orgId !== settings.selfOrgId` (see
 * `isExternalOrg()` in store.js). Children never see each other, and the depth
 * is one: a child never has a child. test/smoke.js asserts all four.
 *
 * @typedef {Object} Organization
 * @property {string} id
 * @property {string} name
 * @property {string} domain
 * @property {string|null} parentId   null on the operator; the operator's id on a client
 * @property {string} abbr            hand-assigned monogram — NOT derived from the name
 * @property {string} hue             an ACCENT_HUES member, unique across siblings
 * @property {string|null} plan       null on the operator, which is why an internal
 *   ticket cannot resolve onto a customer's SLA clock
 * @property {number|null} seats
 * @property {string|null} csm        a `usr-` id
 * @property {string|null} since      ISO date
 * @property {string|null} healthScore
 * @property {Grants|null} grants     null on the operator — it grants nothing to itself
 */

/**
 * WHAT A CLIENT IS ALLOWED TO SEE, STORED ON THE CLIENT'S OWN ROW.
 *
 * The grant lives on the child, not on the operator, because the grant reads as
 * the CHILD'S CONSENT: this is what we agreed you could see, this is who at our
 * company agreed to it, and this is when. A permission table owned by the
 * operator would say the opposite thing about the same four rungs.
 *
 * @typedef {Object} Grants
 * @property {Grant} tickets
 * @property {Grant} projects
 * @property {Grant} estate
 * @property {Grant} catalog
 */

/**
 * @typedef {Object} Grant
 * @property {'none'|'count'|'read'|'work'} level
 *   none = the record type is not shared · count = a number and no rows ·
 *   read = the rows · work = the rows, and the client can act on them
 * @property {string} by   a `con-` id at the GRANTING company
 * @property {string} at   ISO date
 */

/**
 * A priced offer to one company. Lines REFERENCE `serviceItems` by id and stamp
 * the price they were offered at; nothing about the item is copied. Rule 0,
 * applied to money — a price rise next quarter cannot rewrite what a client
 * already accepted.
 *
 * @typedef {Object} Proposal
 * @property {string} id
 * @property {string} key                the human key, PRO-1001
 * @property {string} orgId
 * @property {string} title
 * @property {'draft'|'sent'|'accepted'|'declined'} status
 * @property {ProposalLine[]} lines
 * @property {number} subtotal           the one-off total, as the document said it
 * @property {number} recurringTotal     per month
 * @property {string|null} sentAt
 * @property {string|null} decidedAt
 * @property {string} ownerId            a `usr-` id
 * @property {string} contactId          a `con-` id at `orgId`
 * @property {string|null} decisionNote
 * @property {string|null} contractId    the agreement an acceptance wrote
 */

/**
 * @typedef {Object} ProposalLine
 * @property {string} serviceItemId      references `serviceItems` — never a copy
 * @property {number} qty
 * @property {number} priceAtSend        the term of the offer, not a cache
 * @property {'monthly'|'annual'|null} recurrence   null = one-off
 */

/**
 * One person, one ticket, one stretch of work. EXTENDS the `tasks` model rather
 * than forking it: a task keeps `estimateHours`/`timeSpentHours` for planned
 * project effort, and a time entry answers the question a task cannot — who
 * spent how long on which customer's ticket, and whether it is chargeable.
 *
 * No `orgId`. A time entry reaches its company through `ticketId → ticket.orgId`
 * so the hours a client is shown and the ticket they were booked against can
 * never disagree.
 *
 * @typedef {Object} TimeEntry
 * @property {string} id
 * @property {string} ticketId
 * @property {string} personId       a `usr-` id
 * @property {number} minutes
 * @property {string} at             ISO timestamp
 * @property {string} note
 * @property {boolean} billable      a claim about the WORK, not about an invoice
 * @property {string|null} contractId
 */

/**
 * ============================================================================
 * A PERSON IS A RECORD, AND A RECORD SAYS WHERE IT CAME FROM
 * ============================================================================
 * People are still three collections — `directory` (staff, `usr-` ids, a
 * superset of `agents`) and `contacts` (customers, `con-` ids) — because every
 * module already reads them that way. What changed on 2026-11-28 is that each
 * row carries its own provenance, so the Users module can show "entered by
 * hand / bulk-imported / synced from an identity provider" without a join
 * table that could disagree with the person it describes.
 *
 * @typedef {Object} PersonProvenance   fields present on every directory and contact row
 * @property {'active'|'suspended'|'deprovisioned'} status
 * @property {'manual'|'import'|'idp'} source   who keeps the record NOW
 * @property {string|null} createdAt     when the record first existed here
 * @property {string|null} createdById   a `usr-` id — who typed it in
 * @property {string|null} importId      refs `peopleImports` — kept after a directory takes over
 * @property {string|null} idpId         refs `identityProviders`
 * @property {string|null} externalId    the provider's own id for this person
 * @property {string|null} linkedAt      when the provider first claimed the record
 * @property {string|null} syncedAt      the last sync that confirmed it
 * @property {string|null} phone
 * @property {string} notes
 *
 * WHICH FIELDS ARE MANAGED IS NOT STORED ON THE PERSON. It is read off the
 * provider's attribute mapping (`scim.mapping[].owner === 'idp'`), so changing
 * who owns Title changes every synced person's card at once.
 *
 * @typedef {Object} IdentityProvider
 * @property {string} id
 * @property {string} name
 * @property {'internal'|'external'} audience
 * @property {'connected'|'paused'} status
 * @property {Object} saml   spEntityId, acsUrl, metadataUrl, idpEntityId, ssoUrl, certificate, userIdAttribute
 * @property {Object} scim   baseUrl, token (last4 only — never the token), mapping, lastSyncAt. No role mapping: a directory never sets a role (W17.10.15)
 *
 * @typedef {Object} IdentityChange   a change waiting at the provider
 * @property {string} id
 * @property {string} providerId
 * @property {'create'|'update'|'deactivate'} kind
 * @property {string} externalId
 * @property {string} personId            the person it is about, or the id a joiner will get
 * @property {'waiting'|'applied'|'skipped'} state
 * @property {Object} attributes          in the PROVIDER'S vocabulary; they go through the mapping
 *
 * @typedef {Object} SyncRun
 * @property {string} id
 * @property {string} providerId
 * @property {string} at
 * @property {'first'|'scheduled'|'manual'} trigger
 * @property {string|null} byId
 * @property {{kind:'created'|'updated'|'deactivated'|'linked'|'skipped', personId:string, detail:string}[]} entries
 *
 * @typedef {Object} PeopleImport
 * @property {string} id
 * @property {string} name                the file's name, or "Pasted rows"
 * @property {'internal'|'external'} audience
 * @property {string} at
 * @property {string} byId
 * @property {number} rows
 * @property {string[]} createdIds
 * @property {string[]} updatedIds
 * @property {{row:number, name:string, reason:string}[]} skipped
 */

/**
 * ============================================================================
 * HARDWARE THAT ARRIVED BY IMPORT (W21.7, 2026-12-13)
 * ============================================================================
 * A CSV import on Assets only ADDS units (src/lib/hardwareImport.js). Each one
 * says where it came from, the person card's way, plus a stamp per field:
 *
 * @typedef {Object} HardwareProvenance   on a hardware unit an import wrote
 * @property {'import'} source
 * @property {string} importId            refs `hardwareImports`
 * @property {Object<string, {source:'import', importId:string, at:string}>} fieldSources
 *           one stamp per unit field the file supplied (`serial`, `cost`, …).
 *           W21.6 reads it to lock imported facts. A unit typed in by hand has none.
 *
 * @typedef {Object} HardwareImport
 * @property {string} id
 * @property {string} name                the file's name, or "Pasted rows"
 * @property {string} at
 * @property {string|null} byId
 * @property {string|null} orgId          the company the units were added to
 * @property {number} rows                rows read, good and skipped
 * @property {string[]} createdIds        the units it added
 * @property {{row:number, tag:string, problems:string[]}[]} skipped
 */

/**
 * ============================================================================
 * NOTES AND COMMENTS ARE TWO THINGS (round three, W17.9, 2026-12-04)
 * ============================================================================
 * Phil: "Comments should be uneditable, except to be deleted by an approved
 * permission level, and Notes should be editable, but have version history."
 *
 * A COMMENT is said once and stays said. It is never edited. An Administrator
 * may remove one: the body is emptied IN THE STORE and `removedBy`/`removedAt`
 * are set, so the entry stays in the thread and reads "Removed by …". A ticket
 * has no comments — its public replies and internal notes are its notes.
 *
 * @typedef {Object} Comment
 * @property {string} id
 * @property {{kind:string, id:string}} on   kind is a card kind from src/cards/registry.js
 * @property {string} authorId               a `usr-` id
 * @property {string} at                     ISO timestamp
 * @property {string} body                   '' once removed
 * @property {string|null} removedBy         a `usr-` id
 * @property {string|null} removedAt
 *
 * A NOTE stays a field on its own record and is edited with `NoteField`. Each
 * Save also appends one version here, so the record keeps only the current
 * text and this collection holds what it said before.
 *
 * @typedef {Object} NoteVersion
 * @property {string} id
 * @property {{kind:string, id:string, field:string}} on   field is the record's property name
 * @property {string|null} authorId
 * @property {string} at
 * @property {string} text                   the text as it was saved
 */

/**
 * ============================================================================
 * CUSTOM FIELDS (round three, W17.12, 2026-12-04)
 * ============================================================================
 * Phil picked "defined once, shared" (F3 A): a field is ONE definition that can
 * be placed on several kinds of record, so "Cost center" on a person, a ticket
 * and a unit is one field with one list of choices.
 *
 * A FieldDef is the definition. `key` names the value on every record and never
 * changes once a value exists. A field is archived, never deleted: archiving
 * hides it from cards and pickers and keeps every value already entered.
 *
 * @typedef {Object} FieldDef
 * @property {string} id                     `fld-` id
 * @property {string} key                    the property in `record.custom`
 * @property {string} name
 * @property {'text'|'longtext'|'number'|'date'|'choice'|'multichoice'|'yesno'|'person'} type
 * @property {string[]} choices              for 'choice' and 'multichoice'; [] otherwise
 * @property {string} help                   shown under the field
 * @property {boolean} required              staff cannot close the record while it is empty; never the portal
 * @property {boolean} archived
 *
 * A FieldPlacement says where a field shows: which kind of record, which section
 * of that card (an id from src/config/sections/<module>.js), in what position.
 * `kind` is a card kind from src/cards/registry.js, except `license` — a software
 * asset, which the `asset` card shows with its own sections.
 *
 * @typedef {Object} FieldPlacement
 * @property {string} id                     `fpl-` id
 * @property {string} fieldId                refs `fieldDefs`
 * @property {'ticket'|'change'|'asset'|'license'|'contract'|'task'|'person'|'company'} kind
 * @property {string} sectionId
 * @property {number} order                  position within the section, 0 first
 *
 * VALUES LIVE ON THE RECORD: `record.custom = { [key]: value }`. No second copy.
 */

export const STATE_KEYS = /** @type {const} */ ([
  // people
  'currentUser', 'agents', 'directory', 'contacts', 'organizations', 'jobFunctions',
  // where people come from — the directory connection, what waits at it, the sync log, the bulk imports
  'identityProviders', 'identityChanges', 'syncRuns', 'peopleImports',
  // catalog + content
  'catalog', 'knowledge', 'subforms', 'forms',
  // the service catalog — orderable things, distinct from the help tree above
  'serviceCategories', 'serviceItems',
  // service records
  'tickets', 'problems', 'changes', 'approvals',
  // work management — timeEntries extends this model, it does not fork it
  'tasks', 'projects', 'timeEntries',
  // rules
  'queues', 'rules', 'approvalPolicies', 'slaPolicies',
  // automation
  'automations', 'automationRuns',
  // assets
  'assets', 'assetModels', 'locations', 'contracts',
  // the hardware CSV imports a unit can point at (W21.7)
  'hardwareImports',
  // the client space — a company is an organizations row with a parentId
  'proposals',
  // what a child company stores about the parent's catalog: only what it changed
  'childNodes',
  // learning
  'curricula', 'courses', 'enrollments', 'lessonRecords',
  // what people say about a record (never edited) and what each note said before (W17.9)
  'comments', 'noteVersions',
  // custom fields: one definition each, and where each is placed (W17.12). Values live on the record.
  'fieldDefs', 'fieldPlacements',
  // system
  'activity', 'settings',
]);

/** Every collection defaults to empty so a module never reads undefined. */
export function emptyState() {
  const s = {};
  for (const k of STATE_KEYS) s[k] = [];
  s.currentUser = null;
  s.settings = {};
  return s;
}
