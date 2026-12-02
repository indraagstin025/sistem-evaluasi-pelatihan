import UnggahInovasiWizard from '@/components/UnggahInovasiWizard';
import { getSessionUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default async function PublicPathAliasPage() {
  const user = await getSessionUser();
  return (
    <UnggahInovasiWizard
      viewerRole={user?.role ?? null}
      viewerNama={user?.nama ?? null}
    />
  );
}
