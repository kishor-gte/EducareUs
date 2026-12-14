'use client';

import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge, Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { ErrorState, Skeleton } from '@/components/ui/states';
import { ApiClientError } from '@/lib/api-client';
import { useAuth } from '@/providers/auth-provider';
import { studentService } from '@/services/student.service';

function ProfileForm({
  initial,
  mobileNumber,
  email,
  onSaved,
}: {
  initial: {
    fullName: string;
    dateOfBirth: string;
    gender: string;
    preferredLanguage: string;
    postalCode: string;
  };
  mobileNumber: string;
  email: string;
  onSaved: () => void;
}) {
  const [fullName, setFullName] = useState(initial.fullName);
  const [dateOfBirth, setDateOfBirth] = useState(initial.dateOfBirth);
  const [gender, setGender] = useState(initial.gender);
  const [preferredLanguage, setPreferredLanguage] = useState(
    initial.preferredLanguage,
  );
  const [postalCode, setPostalCode] = useState(initial.postalCode);
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await studentService.updateMyProfile({
        fullName: fullName.trim() || undefined,
        dateOfBirth: dateOfBirth || undefined,
        gender: gender || undefined,
        preferredLanguage: preferredLanguage || undefined,
        postalCode: postalCode.trim() || undefined,
      });
      toast.success('Student profile updated successfully.');
      onSaved();
    } catch (err) {
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : 'Failed to update student profile.',
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Input
          label="Full Name"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
        />
        <Input label="Registered Mobile" value={mobileNumber} disabled />
        <Input label="Registered Email" value={email} disabled />
        <Input
          label="Date of Birth"
          type="date"
          value={dateOfBirth}
          onChange={(e) => setDateOfBirth(e.target.value)}
        />
        <Select
          label="Gender (Optional)"
          value={gender}
          onChange={(e) => setGender(e.target.value)}
        >
          <option value="">Prefer not to say</option>
          <option value="FEMALE">Female</option>
          <option value="MALE">Male</option>
          <option value="OTHER">Other</option>
        </Select>
        <Select
          label="Preferred Language"
          value={preferredLanguage}
          onChange={(e) => setPreferredLanguage(e.target.value)}
        >
          <option value="en">English</option>
          <option value="hi">Hindi</option>
          <option value="kn">Kannada</option>
          <option value="ta">Tamil</option>
          <option value="te">Telugu</option>
          <option value="mr">Marathi</option>
        </Select>
        <Input
          label="PIN / Postal Code"
          value={postalCode}
          onChange={(e) => setPostalCode(e.target.value)}
          placeholder="e.g. 560001"
          maxLength={12}
        />
      </div>

      <div className="flex justify-end gap-2 pt-2 border-t border-[var(--color-border)]">
        <Button type="submit" loading={saving}>
          Save Profile Changes
        </Button>
      </div>
    </form>
  );
}

export default function StudentProfilePage() {
  const { user, refreshUser } = useAuth();
  const queryClient = useQueryClient();

  const profileQuery = useQuery({
    queryKey: ['student-profile'],
    queryFn: () => studentService.getMyProfile(),
  });

  if (profileQuery.isLoading) {
    return <Skeleton className="h-64 w-full max-w-3xl" />;
  }

  if (profileQuery.isError) {
    return (
      <ErrorState
        message="Unable to load your profile."
        onRetry={() => void profileQuery.refetch()}
      />
    );
  }

  const data = profileQuery.data as
    | {
        user?: {
          userProfile?: {
            fullName?: string;
            dateOfBirth?: string;
            gender?: string;
            preferredLanguage?: string;
          };
        };
        postalCode?: string;
      }
    | undefined;

  return (
    <div className="max-w-3xl space-y-5">
      <Card className="p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-[var(--color-border)] pb-3">
          <div>
            <h2 className="text-base font-semibold text-[var(--color-text)]">
              Personal &amp; Contact Information
            </h2>
            <p className="text-xs text-[var(--color-text-secondary)]">
              Keep your profile details accurate for admission eligibility
              checks.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant={user?.mobileVerified ? 'success' : 'warning'}>
              {user?.mobileVerified ? 'Mobile Verified' : 'Mobile Unverified'}
            </Badge>
            <Badge variant={user?.emailVerified ? 'success' : 'neutral'}>
              {user?.emailVerified ? 'Email Verified' : 'Email Unverified'}
            </Badge>
          </div>
        </div>

        <ProfileForm
          key={data?.user?.userProfile?.fullName ?? 'profile'}
          initial={{
            fullName:
              data?.user?.userProfile?.fullName ??
              user?.profile?.fullName ??
              '',
            dateOfBirth: data?.user?.userProfile?.dateOfBirth
              ? String(data.user.userProfile.dateOfBirth).slice(0, 10)
              : '',
            gender: data?.user?.userProfile?.gender ?? '',
            preferredLanguage:
              data?.user?.userProfile?.preferredLanguage ?? 'en',
            postalCode: data?.postalCode ?? '',
          }}
          mobileNumber={user?.mobileNumber ?? ''}
          email={user?.email ?? 'Not provided'}
          onSaved={() => {
            void Promise.all([
              queryClient.invalidateQueries({ queryKey: ['student-profile'] }),
              queryClient.invalidateQueries({
                queryKey: ['student-completion'],
              }),
              refreshUser(),
            ]);
          }}
        />
      </Card>
    </div>
  );
}
