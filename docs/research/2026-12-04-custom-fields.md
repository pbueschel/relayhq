# Custom fields in service-management and customer-service products

**2026-12-04.** How do established ITSM and customer-service products (ServiceNow, Jira Service Management, Freshservice, Zendesk, Salesforce Service Cloud, HubSpot) handle custom fields? That covers the field types they offer, which records can carry them, where admins define them and whether one definition is shared, how directory attributes reach user fields, and what goes wrong. Every claim is cited to a vendor page that was read. Claims taken only from search snippets, community posts or third parties are marked "(unverified)". Halo was not researched.

## 1. Field types

| Product | Types offered (from the page cited) |
|---|---|
| Zendesk | Checkbox, credit card, currency (custom objects only), date, decimal, drop-down (up to 2,000 values), multi-line, multi-select (up to 2,000), numeric, regex, roll-up summary, text, lookup, multi-lookup (tickets only, higher plans), parent-child (custom objects only) [Z1] |
| Jira (company-managed) | Short text (255 chars), paragraph, number (number, currency or percentage format), date, date-time, checkboxes, radio, select list (single, multi or cascading), labels, group picker, user picker, version picker, space picker, parent, Assets object, formula, plus calculated display fields such as time in status [J1] |
| JSM Assets (CMDB) | Default attributes: text, boolean, integer, float, date, datetime, URL, email, textarea (10,000 chars), select, IP address. Other attribute types: object reference, user, group, project, status, Bitbucket repository [J2] |
| Freshservice tickets | Single-line text, number, paragraph, checkbox, drop-down, multi-select drop-down, dependent (three-level), date, decimal, URL, content (display-only) [F1] |
| Freshservice users | Single-line text, paragraph, checkbox, number, drop-down, date, phone number, URL [F2] |
| HubSpot | The API pairs a storage `type` (bool, enumeration, date, datetime, string, number) with a display `fieldType` (booleancheckbox, checkbox, radio, select, date, file, text, textarea, html, phonenumber, number, calculation_equation) [H1]. The UI also offers a HubSpot user type and a score type [H2] |
| Salesforce | Currency, checkbox, date and datetime, and formula [S1]. Picklist and multi-select picklist [S2]. Lookup, master-detail, and hierarchical (User object only) relationships [S3]. Text, number, email and similar types were not confirmed from a page that loaded (unverified) |
| ServiceNow | The admin picks a Type when creating a field [N1]. The full list of types was not read (unverified). Reference fields such as manager exist on sys_user [N2] |

The common core across all of these: single-line text, long text, number (sometimes with a separate decimal type), date (sometimes with a separate date-time type), single-select, multi-select, checkbox, URL, and a user/person picker. Products differ mainly on reference and lookup fields to other records: Zendesk lookup [Z1], Jira Assets object [J1], Salesforce lookup and master-detail [S3]. Zendesk alone uses tags to carry select and checkbox values, which matters for reporting and deletion (sections 2 and 5) [Z1].

## 2. Which records carry custom fields

- **Zendesk:** tickets, users, organisations, and custom objects. Credit-card fields are not allowed on users or organisations, and numeric fields there are capped at 12 digits [Z1]. Custom user fields are visible to all agents but end users can't see or edit them [Z3].
- **Jira/JSM:** work items (issues/requests) through custom fields [J1]. Assets objects (CIs) carry attributes defined per object type [J2].
- **Freshservice:** tickets, problems, changes, releases, tasks and time entries [F3], plus users, with requester and agent fields sharing one definition [F2]. Asset-type fields were not read (unverified).
- **ServiceNow:** a field can be added from any form [N1], so in practice any table. Incident, problem and change extend the Task table and inherit its fields. Records are stored in one hierarchy with `sys_class_name` telling them apart, so a field added to Task appears on all of them [N3].
- **HubSpot:** any object in the Select an object list, including contacts, companies, deals and tickets [H2].
- **Salesforce:** custom fields can be added to standard objects such as Contact and Account, and to custom objects [S1].

## 3. Where fields are defined, and whether one definition is shared

The pattern is the same everywhere: **one central field definition, with per-form or per-context presentation.**

- **Zendesk:** fields are defined in Admin Center > Objects and rules > Tickets > Fields [Z2], and user fields under People > Configuration > User fields [Z3]. A ticket form is a set of fields, and "ticket field properties are set at the field level, not the form level," so a field marked required is required on every form that uses it. An account can have up to 300 forms [Z4]. With several forms, an admin adds each field to each form by hand [Z2].
- **Jira:** one field can have several *contexts*, each scoped to spaces (projects) and work types, with its own options and default value. Data from every context is stored together and reported together [J3]. In JSM, each request type is built on a work type. The work type owns the fields, and the request type controls how the portal form looks, including hidden fields filled with preset values [J4].
- **Freshservice:** fields live in the Field Manager, either global or per workspace. A field can only be edited at the level where it was created. Workspace admins can show or hide global fields with business rules but can't change them [F3][F4].
- **ServiceNow:** an admin adds a field through the form layout. The system adds a `u_` prefix to mark it as custom [N1], and inheritance down the Task hierarchy makes the field shared by default [N3].
- **HubSpot:** fields are created in Settings > Properties, one object at a time [H2].
- **Salesforce:** fields are created in Setup > Object Manager > object > Fields & Relationships [S1][S3].

## 4. Directory and identity-provider attributes into user fields

- **Freshservice (Entra SCIM):** the gallery app syncs standard SCIM attributes (name, emails, phones, title, department, manager, externalId) and an `isAgent` flag. Custom attributes are added in Entra under the schema `urn:ietf:params:scim:schemas:extension:freshservice:2.0:User:<field>` and then mapped [F5]. **Freshservice (on-prem AD via the Probe):** a fixed default mapping covers name, email, phones, manager, title, department and address. Admins can add custom mappings from any AD attribute to default or custom requester fields, and a user with no email is not created [F6].
- **Zendesk:** Zendesk says it has no official SCIM connections. Okta and Entra instead call its API, which "allow[s] you to map custom user fields" [Z5]. Okta discovers Zendesk's schema, so custom attributes can be added in Profile Editor and pushed [O1]. Zendesk's JWT SSO accepts a `user_fields` object keyed by field key (checkbox as boolean, drop-down by option name). It also accepts organisation (which must already exist with an exactly matching name) and tags, which *replace* the user's existing tags [Z6].
- **Atlassian Guard:** SCIM updates a fixed set of profile attributes: display name, email, organisation, job title, time zone, department and preferred language [J5]. For JSM *customer* accounts, only account status, full name, locale and time zone sync [J6]. A community thread says synced attributes cannot be read directly into JSM custom fields (unverified).
- **ServiceNow (LDAP):** LDAP rows land in an import-set table, and a transform map writes them to `sys_user`. The username field coalesces (sAMAccountName for AD) to prevent duplicates. Manager arrives as a distinguished name (DN) and needs `LDAPUtils.setManager` and `processManagers` to resolve it to a user. Values longer than the field length (often 40) are silently truncated. Binary IDs such as objectGUID need a script to coalesce. Only one active map should exist per source and target pair [N2].

The common pattern: the directory supplies a short list of standard attributes (name, email, title, department, manager, phone, locale). Anything else needs an explicit admin mapping to a field key, and the manager attribute needs special handling to resolve a reference.

## 5. What goes wrong

- **Sprawl and performance.** Atlassian found that response times for viewing, searching, creating and editing grow with the raw number of custom fields. In its tests, 2,800 fields were significantly slower than 1,400. Its advice: avoid global contexts, reuse generic fields, review usage quarterly, and don't add a "None" option [J7]. Jira Cloud now enforces 700 fields per space (enforced since March 2026) and 20,000 options per field (rolling out from September 2026), with no site-wide cap [J8].
- **Hard caps per type.** Freshservice caps fields per type. Globally: 30 text, 30 drop-down (10 of them lookup), 20 multi-select, and 10 each of number, decimal, date, checkbox and paragraph. Workspace caps are higher [F3]. ServiceNow allows at most 1,000 columns per table, and more than 10 medium-length or longer string fields can cause a "Row size too large" error [N1]. Salesforce's cap of about 500 custom fields per object could not be confirmed, because its limits page refused the fetch (unverified).
- **Reporting.** Reporting on Zendesk custom fields needs a Professional or Enterprise plan [Z1]. Freshservice ticket exports leave out custom fields [F4]. Salesforce reports on multi-select picklists must use *includes*, and each combination of values forms its own group [S2].
- **Required fields at intake.** Zendesk keeps "required to submit" (end user) separate from "required to solve" (agent). Triggers, automations and merges bypass required-to-solve [Z2], and because the required setting is per field, it applies on every form [Z4]. JSM handles fields the portal can't show by hiding them with a preset value [J4]. Freshservice makes fields mandatory through business rules that target agents, requesters or both [F4].
- **Rename, retype and delete.** Deleting a Zendesk ticket field drops its data from existing tickets, including closed ones. Only drop-down, multi-select and checkbox values survive, as tags [Z2]. Deleting a user field is permanent, while deactivating it can be reversed [Z7]. Zendesk user-field keys can't be changed after creation [Z3]. Converting a Salesforce multi-select picklist to single-select clears existing values [S2]. HubSpot warns that changing a field type can invalidate existing values, and fields in use by segments or workflows can't be edited [H2]. Zendesk also warns that reusing a tag across two fields locks both fields from editing [Z1].

## What it implies for RelayHQ

Written against `main` at `977a672`. The repo facts are cited by file and line; the market facts are the sections above.

**RelayHQ already has two field vocabularies, and the new one should be neither a third nor a copy.** The forms builder offers thirteen typed fields (`src/views/Forms.jsx:62`), and projects already carry their own custom fields, defined on the project (`src/store/seed/work.js:113`) and stored on each task as `task.fields` keyed by field id (`src/views/Projects.jsx:1866`), with a person type (`PersonCell`, `src/views/Projects.jsx:1126`) and a rule that the project's own fields sit with the card's facts (`src/views/Projects.jsx:3353`). The market's common core (section 1) is a subset of the forms vocabulary, so the definition should reuse those type names, and start with the core eight: text, long text, number, date, single choice, multiple choice, yes/no, person. Links to other records come later, as everyone else did it.

**One definition, applied to several kinds of record.** Every product in section 3 defines a field once and decides separately where it shows; Jira's contexts and ServiceNow's task inheritance both exist so that one field reports as one column across record types. A RelayHQ field definition is therefore a record of its own (name, key, type, options, help text, which record kinds carry it, whether it is required and when), and a value lives on the record as `fields[defId]`, the shape tasks already use (`src/views/Assets.jsx:3041` writes `fields: {}` on every renewal task).

**The directory mapping stays the one place ownership is decided.** Identity sync maps an attribute onto one of eight fixed person fields (`PERSON_FIELDS`, `src/store/seed/identity.js:56`) and drops any attribute nothing is mapped to as "no field is mapped to this attribute" (`src/lib/identity.js:220`). Section 4 shows the same shape everywhere: a short standard set, then an explicit admin mapping per extra attribute. So a person custom field should become one more target in the existing mapping table, inheriting its owner switch (directory owns it and locks it, or RelayHQ keeps it). Nothing should be created automatically from an attribute that arrives.

**Required fields must not block intake.** Zendesk's split between required-to-submit and required-to-solve (section 5) is the useful precedent. In external customer service a requester who cannot submit is a lost customer, so a field a requester sees should never be required by default; "required to close" is the agent-side rule.

**Removing a field is archiving it.** Deleting a field destroys values people entered on every record (Zendesk, section 5). RelayHQ's own rule on human-produced data says the same thing. A field is archived: hidden from cards and pickers, values kept, reversible. Its key cannot change once values exist.

**Sprawl is a governance problem, not a technical one, at this size.** The caps in section 5 matter at thousands of fields; RelayHQ's risk is a list nobody prunes. The Configuration page should show, per field, how many records carry a value, so an unused field is visible.

**For the three products.** *Internal service management:* fields on tickets, changes, units, licences, agreements and people, with the directory filling people's. *External customer service:* the same definition must reach companies and contacts (a customer tier, an account number) and must not make the portal harder to submit; a customer's own directory is not connected today (`src/store/seed/identity.js`, one internal provider), so contact fields are typed or imported. *Training:* a learner is a person, so person fields (department, cost centre) are what courses and enrolments can later filter by; knowledge atoms and courses should not get custom fields in the first cut, because Rule 0 makes an atom one shared thing and a field on it would be read by every product at once. That is a decision for later, not a default.

## Sources

- [Z1] https://support.zendesk.com/hc/en-us/articles/4408838961562-About-custom-fields-and-custom-field-types
- [Z2] https://support.zendesk.com/hc/en-us/articles/4408883152794
- [Z3] https://support.zendesk.com/hc/en-us/articles/4408822051866-Adding-custom-fields-to-users
- [Z4] https://support.zendesk.com/hc/en-us/articles/203661616-Creating-ticket-forms-to-support-multiple-request-types-Professional-Add-on-and-Enterprise-
- [Z5] https://support.zendesk.com/hc/en-us/articles/8966513066138-Does-Zendesk-support-SCIM
- [Z6] https://support.zendesk.com/hc/en-us/articles/4408881965722-Anatomy-of-a-JWT-request
- [Z7] https://support.zendesk.com/hc/en-us/articles/4410715696410-Managing-custom-user-fields
- [O1] https://help.okta.com/oie/en-us/content/topics/provisioning/zendesk/zendesk-integrate.htm
- [J1] https://support.atlassian.com/jira-cloud-administration/docs/custom-fields-types-in-company-managed-projects/
- [J2] https://support.atlassian.com/assets/docs/attribute-types/
- [J3] https://support.atlassian.com/jira-cloud-administration/docs/what-are-field-contexts/
- [J4] https://support.atlassian.com/jira-service-management-cloud/docs/what-are-hidden-fields-and-unsupported-fields-in-request-types
- [J5] https://support.atlassian.com/provisioning-users/docs/understand-user-provisioning/
- [J6] https://support.atlassian.com/provisioning-users/docs/understand-customer-provisioning-for-jira-service-management/
- [J7] https://confluence.atlassian.com/enterprise/managing-custom-fields-in-jira-effectively-945523781.html
- [J8] https://support.atlassian.com/jira-cloud-administration/docs/data-limits-and-guardrails/
- [F1] https://support.freshservice.com/en/support/solutions/articles/156450-understanding-different-types-of-ticket-fields-and-their-importance-in-freshservice
- [F2] https://support.freshservice.com/en/support/solutions/articles/210046-adding-custom-fields-for-users-requesters-agents-in-freshservice
- [F3] https://support.freshservice.com/support/solutions/articles/156449-set-up-form-fields-for-tickets-problems-changes-releases-and-tasks
- [F4] https://support.freshservice.com/support/solutions/articles/154126-manage-ticket-fields-with-field-manager
- [F5] https://learn.microsoft.com/en-us/entra/identity/saas-apps/freshservice-provisioning-tutorial
- [F6] https://support.freshservice.com/en/support/solutions/articles/221819-mapping-active-directory-fields-while-importing-requesters-through-freshservice-probe
- [N1] https://www.servicenow.com/docs/bundle/yokohama-platform-administration/page/administer/field-administration/task/t_CreatingNewFields.html
- [N2] https://www.servicenow.com/docs/r/zurich/platform-security/ldap-integration/c_LDAPTransformMaps.html
- [N3] https://www.servicenow.com/docs/bundle/yokohama-platform-administration/page/administer/table-administration/concept/table-extension-and-classes.html
- [H1] https://developers.hubspot.com/docs/api-reference/latest/crm/properties/guide
- [H2] https://knowledge.hubspot.com/properties/create-and-edit-properties
- [S1] https://trailhead.salesforce.com/content/learn/modules/data_modeling/objects_intro
- [S2] https://trailhead.salesforce.com/content/learn/modules/picklist_admin/picklist_admin_start
- [S3] https://trailhead.salesforce.com/content/learn/modules/data_modeling/object_relationships
