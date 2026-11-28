import React from 'react';
import { Users as UsersIcon } from 'lucide-react';
import { ModuleHeader, PageBody, EmptyState } from '@/ds';

/**
 * Users — placeholder. The module is being built (2026-11-28): Internal and
 * External users, a person card, bulk import, and SAML / SCIM identity sync.
 * This file exists so the card registry's import resolves while it is.
 */
export default function Users() {
  return (
    <div className="flex-1 flex flex-col overflow-hidden min-w-0">
      <ModuleHeader module="rules" icon={UsersIcon} title="Users" subtitle="Being built" />
      <PageBody>
        <EmptyState icon={UsersIcon} title="Users is being built" />
      </PageBody>
    </div>
  );
}
