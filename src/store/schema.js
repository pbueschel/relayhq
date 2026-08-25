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

export const STATE_KEYS = /** @type {const} */ ([
  // people
  'currentUser', 'agents', 'directory', 'contacts', 'organizations', 'jobFunctions',
  // catalog + content
  'catalog', 'knowledge', 'subforms', 'forms',
  // the service catalog — orderable things, distinct from the help tree above
  'serviceCategories', 'serviceItems',
  // service records
  'tickets', 'problems', 'changes', 'approvals',
  // work management
  'tasks', 'projects',
  // rules
  'queues', 'rules', 'approvalPolicies', 'slaPolicies',
  // automation
  'automations', 'automationRuns',
  // assets
  'assets', 'assetModels', 'locations', 'contracts',
  // learning
  'curricula', 'courses', 'enrollments', 'lessonRecords',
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
