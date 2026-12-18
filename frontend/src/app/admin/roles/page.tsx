'use client';

import { useQuery } from '@tanstack/react-query';
import { Badge, Card } from '@/components/ui/card';
import { ErrorState, Skeleton } from '@/components/ui/states';
import { adminService } from '@/services/admin.service';

export default function AdminRolesPage() {
  const rolesQuery = useQuery({
    queryKey: ['admin-roles'],
    queryFn: () => adminService.listRoles(),
  });

  if (rolesQuery.isLoading) {
    return <Skeleton className="h-64 w-full max-w-5xl" />;
  }

  if (rolesQuery.isError) {
    return (
      <ErrorState
        message="Unable to load roles and permissions."
        onRetry={() => void rolesQuery.refetch()}
      />
    );
  }

  return (
    <div className="max-w-5xl space-y-5">
      <div className="rounded-2xl border border-slate-200/90 bg-gradient-to-br from-[#F4F5FF] via-white to-indigo-50/50 p-5 shadow-xs">
        <h2 className="text-lg font-extrabold tracking-tight text-[var(--color-text)]">
          System Roles &amp; Permissions
        </h2>
        <p className="text-xs text-[var(--color-text-secondary)] mt-0.5">
          Platform role definitions and capability permissions matrix.
        </p>
      </div>

      <div className="edu-stagger grid grid-cols-1 lg:grid-cols-2 gap-4">
        {(rolesQuery.data ?? []).map((role) => (
          <Card key={role.id} interactive className="p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-[var(--color-text)]">
                {role.code}
              </h3>
              <Badge variant="primary">
                {role.permissions.length} Permissions
              </Badge>
            </div>
            {role.description && (
              <p className="text-xs text-[var(--color-text-secondary)]">
                {role.description}
              </p>
            )}
            <div className="flex flex-wrap gap-1.5 pt-2 border-t border-[var(--color-border)]">
              {role.permissions.map((perm) => (
                <Badge key={perm.id} variant="neutral">
                  {perm.code}
                </Badge>
              ))}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
