'use client';

import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge, Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { ErrorState, Skeleton } from '@/components/ui/states';
import { ApiClientError } from '@/lib/api-client';
import { adminService } from '@/services/admin.service';

function AdminProfileForm({
  initial,
  onSaved,
}: {
  initial: { displayName: string; designation: string; department: string };
  onSaved: () => void;
}) {
  const [displayName, setDisplayName] = useState(initial.displayName);
  const [designation, setDesignation] = useState(initial.designation);
  const [department, setDepartment] = useState(initial.department);
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await adminService.updateMyProfile({
        displayName: displayName.trim() || undefined,
        designation: designation.trim() || undefined,
        department: department.trim() || undefined,
      });
      toast.success('Administrator profile updated.');
      onSaved();
    } catch (err) {
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : 'Failed to update admin profile.',
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-3.5">
      <Input
        label="Display Name"
        value={displayName}
        onChange={(e) => setDisplayName(e.target.value)}
      />
      <Input
        label="Designation"
        value={designation}
        onChange={(e) => setDesignation(e.target.value)}
        placeholder="e.g. Platform Governance Lead"
      />
      <Input
        label="Department"
        value={department}
        onChange={(e) => setDepartment(e.target.value)}
        placeholder="e.g. Operations"
      />
      <div className="flex justify-end pt-2">
        <Button type="submit" loading={saving}>
          Save Profile
        </Button>
      </div>
    </form>
  );
}

export default function AdminProfilePage() {
  const queryClient = useQueryClient();
  const profileQuery = useQuery({
    queryKey: ['admin-me'],
    queryFn: () => adminService.getMyProfile(),
  });

  if (profileQuery.isLoading) {
    return <Skeleton className="h-48 w-full max-w-2xl" />;
  }

  if (profileQuery.isError || !profileQuery.data) {
    return (
      <ErrorState
        message="Unable to load administrator profile."
        onRetry={() => void profileQuery.refetch()}
      />
    );
  }

  const d = profileQuery.data as {
    email?: string;
    profile?: {
      displayName?: string;
      designation?: string | null;
      department?: string | null;
    };
    security?: { mfaEnabled?: boolean; recoveryCodesRemainingCount?: number };
  };

  return (
    <div className="max-w-2xl space-y-4">
      <Card className="p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-border)] pb-4">
          <div>
            <h2 className="text-lg font-extrabold tracking-tight text-[var(--color-text)]">
              Administrator Profile
            </h2>
            <p className="text-xs text-[var(--color-text-secondary)]">
              {d.email}
            </p>
          </div>
          <Badge variant={d.security?.mfaEnabled ? 'success' : 'warning'}>
            {d.security?.mfaEnabled
              ? `MFA Enabled (${d.security.recoveryCodesRemainingCount ?? 0} recovery codes)`
              : 'MFA Not Enrolled'}
          </Badge>
        </div>

        <AdminProfileForm
          key={d.profile?.displayName ?? 'admin'}
          initial={{
            displayName: d.profile?.displayName ?? '',
            designation: d.profile?.designation ?? '',
            department: d.profile?.department ?? '',
          }}
          onSaved={() => {
            void queryClient.invalidateQueries({ queryKey: ['admin-me'] });
          }}
        />
      </Card>
    </div>
  );
}
