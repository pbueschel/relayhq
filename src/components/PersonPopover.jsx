import React from 'react';
import { Briefcase, Building2, Mail, Phone, ArrowRight } from 'lucide-react';
import { useTheme, cx, ICON, Avatar, Popover } from '@/ds';
import { useStore } from '@/store/store.js';
import { openCard } from '@/lib/router.js';
import { PersonStatusMark } from '@/components/PersonStatusMark.jsx';

/**
 * PersonPopover — the light pop-up a person's name opens (round three, W17.4).
 *
 * Phil: "a light pop-up on the click of a person that shows name, job title,
 * department, email, and phone, as well as a link to see their full profile."
 *
 * Name (with the status mark when they are not active), title, department —
 * for a customer contact, who has no department, their organization's name —
 * email and phone. A field with no value is left out, not shown empty. Email
 * and phone are selectable text. "Open full profile" closes the pop-up and
 * opens the person card over the page you are on.
 *
 * Mounted by PersonLink only while open, so the 61 names on a page cost nothing.
 */
/* Collections only, never a selector over a prop — see the note in PersonLink.jsx. */
const selectOrganizations = s => s.organizations;

export function PersonPopover({ person, anchorRef, onClose }) {
  const { t } = useTheme();
  const organizations = useStore(selectOrganizations);
  const org = person.orgId ? (organizations || []).find(o => o.id === person.orgId) : null;
  const place = person.department || org?.name || '';
  const PlaceIcon = person.department ? Briefcase : Building2;
  const open = () => { onClose(); openCard('person', person.id); };

  return (
    <Popover open onClose={onClose} anchorRef={anchorRef} label={`About ${person.name}`} width={288}>
      <div className="p-4 space-y-3">
        <div className="flex items-start gap-3 min-w-0">
          <Avatar name={person.name} size="lg" />
          <div className="min-w-0">
            <p className={cx('text-sm font-semibold break-words', t.text)}>
              {person.name} <PersonStatusMark person={person} className="ml-1" />
            </p>
            {person.title && <p className={cx('text-xs mt-0.5 break-words', t.textSecondary)}>{person.title}</p>}
          </div>
        </div>
        {(place || person.email || person.phone) && (
          <dl className="space-y-1.5">
            {place && <Fact icon={PlaceIcon} label={person.department ? 'Department' : 'Organization'}>{place}</Fact>}
            {person.email && <Fact icon={Mail} label="Email" selectable>{person.email}</Fact>}
            {person.phone && <Fact icon={Phone} label="Phone" selectable>{person.phone}</Fact>}
          </dl>
        )}
      </div>
      <div className={cx('border-t px-4 py-2.5', t.border)}>
        <button type="button" onClick={open}
          className={cx('flex items-center gap-1.5 text-sm font-medium rounded', t.text)}>
          Open full profile <ArrowRight size={ICON.sm} aria-hidden="true" />
        </button>
      </div>
    </Popover>
  );
}

function Fact({ icon: Icon, label, selectable, children }) {
  const { t } = useTheme();
  return (
    <div className="flex items-center gap-2 min-w-0">
      <dt className="flex-shrink-0">
        <Icon size={ICON.sm} className={t.textMuted} aria-hidden="true" />
        <span className="sr-only">{label}</span>
      </dt>
      <dd className={cx('text-xs min-w-0 break-all', t.textSecondary, selectable && 'select-text')}>{children}</dd>
    </div>
  );
}
