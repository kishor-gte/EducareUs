'use client';

import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { ErrorState, Skeleton } from '@/components/ui/states';
import { ApiClientError } from '@/lib/api-client';
import {
  studentService,
  type StudentPreferences,
} from '@/services/student.service';

function PreferencesForm({
  initial,
  onSaved,
}: {
  initial: StudentPreferences;
  onSaved: () => void;
}) {
  const [minBudget, setMinBudget] = useState(
    initial.minAnnualBudget != null ? String(initial.minAnnualBudget) : '',
  );
  const [maxBudget, setMaxBudget] = useState(
    initial.maxAnnualBudget != null ? String(initial.maxAnnualBudget) : '',
  );
  const [scholarshipInterest, setScholarshipInterest] = useState(
    Boolean(initial.scholarshipInterest),
  );
  const [hostelRequired, setHostelRequired] = useState(
    Boolean(initial.hostelRequired),
  );
  const [notes, setNotes] = useState(initial.notes ?? '');
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await studentService.upsertPreferences({
        minAnnualBudget: minBudget ? Number(minBudget) : undefined,
        maxAnnualBudget: maxBudget ? Number(maxBudget) : undefined,
        scholarshipInterest,
        hostelRequired,
        notes: notes.trim() || undefined,
      });
      toast.success('Education preferences saved.');
      onSaved();
    } catch (err) {
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : 'Failed to save education preferences.',
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Input
          label="Minimum Annual Budget (INR)"
          type="number"
          min={0}
          value={minBudget}
          onChange={(e) => setMinBudget(e.target.value)}
          placeholder="e.g. 50000"
        />
        <Input
          label="Maximum Annual Budget (INR)"
          type="number"
          min={0}
          value={maxBudget}
          onChange={(e) => setMaxBudget(e.target.value)}
          placeholder="e.g. 250000"
        />
      </div>

      <div className="space-y-2">
        <label className="flex items-center gap-2 text-sm text-[var(--color-text)] cursor-pointer">
          <input
            type="checkbox"
            checked={scholarshipInterest}
            onChange={(e) => setScholarshipInterest(e.target.checked)}
            className="accent-[var(--color-primary)]"
          />
          Interested in scholarships &amp; financial assistance
        </label>
        <label className="flex items-center gap-2 text-sm text-[var(--color-text)] cursor-pointer">
          <input
            type="checkbox"
            checked={hostelRequired}
            onChange={(e) => setHostelRequired(e.target.checked)}
            className="accent-[var(--color-primary)]"
          />
          Require hostel / residential accommodation
        </label>
      </div>

      <Input
        label="Additional Notes"
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        placeholder="Preferred cities, streams, or career goals..."
        maxLength={512}
      />

      <div className="flex justify-end pt-2 border-t border-[var(--color-border)]">
        <Button type="submit" loading={saving}>
          Save Preferences
        </Button>
      </div>
    </form>
  );
}

export default function StudentPreferencesPage() {
  const queryClient = useQueryClient();
  const prefsQuery = useQuery({
    queryKey: ['student-preferences'],
    queryFn: () => studentService.getPreferences(),
  });

  if (prefsQuery.isLoading) {
    return <Skeleton className="h-56 w-full max-w-2xl" />;
  }

  if (prefsQuery.isError || !prefsQuery.data) {
    return (
      <ErrorState
        message="Unable to load your education preferences."
        onRetry={() => void prefsQuery.refetch()}
      />
    );
  }

  return (
    <div className="max-w-2xl space-y-5">
      <Card className="p-5">
        <div className="mb-4 pb-3 border-b border-[var(--color-border)]">
          <h2 className="text-base font-semibold text-[var(--color-text)]">
            Education &amp; Budget Preferences
          </h2>
          <p className="text-xs text-[var(--color-text-secondary)]">
            Configure your annual fee budget, scholarship interest, and hostel
            preferences.
          </p>
        </div>

        <PreferencesForm
          key={JSON.stringify(prefsQuery.data)}
          initial={prefsQuery.data}
          onSaved={() => {
            void Promise.all([
              queryClient.invalidateQueries({
                queryKey: ['student-preferences'],
              }),
              queryClient.invalidateQueries({
                queryKey: ['student-completion'],
              }),
            ]);
          }}
        />
      </Card>
    </div>
  );
}
