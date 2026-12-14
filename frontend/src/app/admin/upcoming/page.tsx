import { UnavailableFeatureBanner } from '@/components/ui/states';

export default function AdminUpcomingModulePage() {
  return (
    <div className="max-w-3xl">
      <UnavailableFeatureBanner
        title="Educational Master-Data Governance Module"
        moduleLabel="Phase 5 Backend API Pending"
        description="Institution, university, board, course, examination, cutoff, and bulk import CRUD APIs are planned for Phase 5. The relational database tables (114 educational models) are already prepared in PostgreSQL."
      />
    </div>
  );
}
