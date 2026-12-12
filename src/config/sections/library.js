/**
 * Library — the card sections Configuration describes (W17.12).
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
 * knowledge, form and portalform made true against the cards by m-library,
 * 2026-12-05 (courses, curricula and learners are the Learning agent's).
 *
 * Knowledge atoms and courses carry no custom fields: Rule 0 makes an atom one
 * shared thing, read by all three products at once (research, 2026-12-04).
 */

const f = (label, editable = false) => ({ label, editable });

export const SECTIONS = {
  knowledge: [
    { id: 'strip', label: 'Where it stands', fields: [f('Status', true), f('Audience', true), f('Owner', true)] },
    /* Titled "Article" or "Guide" by the atom's format. The summary leads it but is edited under Properties. */
    { id: 'article', label: 'Article or guide', fields: [f('Summary'), f('Body or slides', true)] },
    { id: 'used-in', label: 'Used in', fields: [f('Catalog items'), f('Services'), f('Courses', true), f('Help center')] },
    { id: 'lesson', label: 'As a lesson', fields: [f('Objective', true), f('Estimated minutes', true), f('Check questions', true)] },
    { id: 'properties', label: 'Properties', fields: [f('Title', true), f('Summary', true), f('Tags', true), f('Read'), f('Atom id')] },
    /* People add comments; nobody changes one (W17.9), so the thread is not "editable". */
    { id: 'comments', label: 'Comments', fields: [f('Comments')] },
  ],
  form: [
    { id: 'strip', label: 'Where it stands', fields: [f('Accepting submissions', true), f('Audience', true), f('A submission becomes', true), f('Destination queue', true), f('Approval policy', true)] },
    { id: 'fields', label: 'Fields', fields: [f('Fields', true), f('Field order', true), f('Conditions', true)] },
    { id: 'preview', label: 'As a requester sees it', fields: [f('Preview')] },
    { id: 'used-by', label: 'Used by', fields: [f('Catalog items'), f('Services'), f('Portals')] },
    { id: 'properties', label: 'Properties', fields: [f('Name', true), f('Description', true), f('Submit button', true), f('On submission', true), f('Owner'), f('Form id')] },
    { id: 'comments', label: 'Comments', fields: [f('Comments')] },
  ],
  portalform: [
    { id: 'strip', label: 'Where it stands', fields: [f('Status', true), f('Audience', true), f('Who can raise a request', true), f('Before the form', true), f('Owner')] },
    /* Shown here; the headline and supporting line are edited under Properties. */
    { id: 'visitor-meets', label: 'What a visitor meets', fields: [f('Headline'), f('Supporting line')] },
    /* W17.10.3: the home page's look. Saves as it changes; read only to anyone but an Administrator or the owner. */
    { id: 'home-page', label: 'Home page', fields: [f('Background', true), f('Brand color', true), f('Show the supporting line', true)] },
    { id: 'products-in-scope', label: 'Products in scope', fields: [f('Products', true)] },
    { id: 'forms-reachable', label: 'Request forms reachable', fields: [f('Request forms')] },
    { id: 'properties', label: 'Properties', fields: [f('Portal name', true), f('Description', true), f('Portal path', true), f('Headline', true), f('Supporting line', true), f('Portal id')] },
    { id: 'comments', label: 'Comments', fields: [f('Comments')] },
  ],
  course: [
    { id: 'strip', label: 'Where it stands', fields: [f('Status', true), f('Audience', true), f('Order', true), f('Certificate', true), f('Curricula'), f('Summary', true)] },
    { id: 'progress', label: 'Your progress', fields: [f('Status'), f('Due'), f('Lessons credited'), f('Score')] },
    { id: 'lessons', label: 'Lessons', fields: [f('Modules', true), f('Lessons', true)] },
    { id: 'checks', label: 'Checks and certification', fields: [f('Module quizzes', true), f('Pass mark', true), f('Certificate', true)] },
    { id: 'enrolled', label: 'Enrolled', fields: [f('Learners', true), f('Progress'), f('Score'), f('Due')] },
  ],
  curriculum: [
    { id: 'strip', label: 'Where it stands', fields: [f('Status', true), f('Audience', true), f('Certificate', true), f('Complete'), f('Summary', true)] },
    { id: 'courses', label: 'Courses, in order', fields: [f('Courses', true), f('Course order', true)] },
    { id: 'who-for', label: 'Who it is for', fields: [f('Teaches', true), f('Target', true), f('Note', true)] },
    { id: 'coverage', label: 'Coverage', fields: [f('Competencies', true)] },
    { id: 'team', label: 'Team readiness', fields: [f('People on it', true), f('Complete'), f('In progress'), f('Overdue')] },
  ],
  learner: [
    { id: 'strip', label: 'Where they stand', fields: [f('Staff or customer'), f('Overdue'), f('Courses'), f('Passed'), f('Certificates')] },
    { id: 'enrollments', label: 'Enrollments', fields: [f('Courses enrolled', true), f('Progress'), f('Due'), f('Score')] },
    { id: 'reading-record', label: 'Reading record', fields: [f('Reads'), f('Source')] },
    { id: 'certificates', label: 'Certificates', fields: [f('Curriculum certificates'), f('Course certificates')] },
  ],
};
