'use client';

import React, { useState } from 'react';
import { Edit2, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge, Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { ConfirmDialog, Modal } from '@/components/ui/modal';
import { Select } from '@/components/ui/select';
import { EmptyState, Skeleton } from '@/components/ui/states';
import { ApiClientError } from '@/lib/api-client';
import { adminService } from '@/services/admin.service';
import type { StudentLookups, StudentPreferencesData } from './student-types';

interface Props {
  userId: string;
  prefs: StudentPreferencesData | null | undefined;
  isLoading: boolean;
  lookups?: StudentLookups;
  onUpdated: () => Promise<void>;
}

function toggleId(list: string[], id: string): string[] {
  return list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
}

function ChipGroup({
  label,
  items,
}: {
  label: string;
  items?: Array<{ id: string; name: string }>;
}) {
  return (
    <div>
      <p className="text-[11px] text-[var(--color-text-secondary)] mb-1">
        {label}
      </p>
      {items && items.length > 0 ? (
        <div className="flex flex-wrap gap-1.5">
          {items.map((i) => (
            <Badge key={i.id} variant="primary">
              {i.name}
            </Badge>
          ))}
        </div>
      ) : (
        <span className="text-xs text-[var(--color-text-muted)]">None</span>
      )}
    </div>
  );
}

export function StudentPreferencesTab({
  userId,
  prefs,
  isLoading,
  lookups,
  onUpdated,
}: Props) {
  const [modalOpen, setModalOpen] = useState(false);
  const [clearOpen, setClearOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const [desiredEducationLevelId, setDesiredEducationLevelId] = useState('');
  const [minAnnualBudget, setMinAnnualBudget] = useState('');
  const [maxAnnualBudget, setMaxAnnualBudget] = useState('');
  const [scholarshipInterest, setScholarshipInterest] = useState(false);
  const [hostelRequired, setHostelRequired] = useState(false);
  const [notes, setNotes] = useState('');
  const [preferredStreamIds, setPreferredStreamIds] = useState<string[]>([]);
  const [preferredDisciplineIds, setPreferredDisciplineIds] = useState<
    string[]
  >([]);
  const [preferredStateIds, setPreferredStateIds] = useState<string[]>([]);
  const [preferredStudyModeIds, setPreferredStudyModeIds] = useState<string[]>(
    [],
  );
  const [preferredInstitutionTypeIds, setPreferredInstitutionTypeIds] =
    useState<string[]>([]);
  const [preferredOwnershipIds, setPreferredOwnershipIds] = useState<string[]>(
    [],
  );

  const openEdit = () => {
    setDesiredEducationLevelId(prefs?.desiredEducationLevelId ?? '');
    setMinAnnualBudget(
      prefs?.minAnnualBudget != null ? String(prefs.minAnnualBudget) : '',
    );
    setMaxAnnualBudget(
      prefs?.maxAnnualBudget != null ? String(prefs.maxAnnualBudget) : '',
    );
    setScholarshipInterest(Boolean(prefs?.scholarshipInterest));
    setHostelRequired(Boolean(prefs?.hostelRequired));
    setNotes(prefs?.notes ?? '');
    setPreferredStreamIds((prefs?.preferredStreams ?? []).map((x) => x.id));
    setPreferredDisciplineIds(
      (prefs?.preferredDisciplines ?? []).map((x) => x.id),
    );
    setPreferredStateIds((prefs?.preferredStates ?? []).map((x) => x.id));
    setPreferredStudyModeIds(
      (prefs?.preferredStudyModes ?? []).map((x) => x.id),
    );
    setPreferredInstitutionTypeIds(
      (prefs?.preferredInstitutionTypes ?? []).map((x) => x.id),
    );
    setPreferredOwnershipIds(
      (prefs?.preferredOwnerships ?? []).map((x) => x.id),
    );
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await adminService.upsertStudentPreferences(userId, {
        desiredEducationLevelId: desiredEducationLevelId || undefined,
        minAnnualBudget:
          minAnnualBudget !== '' ? Number(minAnnualBudget) : undefined,
        maxAnnualBudget:
          maxAnnualBudget !== '' ? Number(maxAnnualBudget) : undefined,
        scholarshipInterest,
        hostelRequired,
        notes: notes.trim() || undefined,
        preferredStreamIds,
        preferredDisciplineIds,
        preferredStateIds,
        preferredStudyModeIds,
        preferredInstitutionTypeIds,
        preferredOwnershipIds,
      });
      toast.success('Student preferences updated.');
      setModalOpen(false);
      await onUpdated();
    } catch (err) {
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : 'Failed to save preferences.',
      );
    } finally {
      setSaving(false);
    }
  };

  const handleClear = async () => {
    setSaving(true);
    try {
      await adminService.deleteStudentPreferences(userId);
      toast.success('Student preferences cleared.');
      setClearOpen(false);
      await onUpdated();
    } catch (err) {
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : 'Failed to clear preferences.',
      );
    } finally {
      setSaving(false);
    }
  };

  if (isLoading) {
    return <Skeleton className="h-40 w-full" />;
  }

  const hasData = Boolean(prefs && (prefs.id || prefs.desiredEducationLevelId));

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-xs text-[var(--color-text-secondary)]">
          Manage student career, course, location, and budget preferences.
        </p>
        <div className="flex items-center gap-2">
          <Button size="sm" onClick={openEdit}>
            <Edit2 className="h-3.5 w-3.5 mr-1" />
            {hasData ? 'Edit Preferences' : 'Configure Preferences'}
          </Button>
          {hasData && (
            <Button
              variant="danger"
              size="sm"
              onClick={() => setClearOpen(true)}
            >
              <Trash2 className="h-3.5 w-3.5 mr-1" />
              Clear
            </Button>
          )}
        </div>
      </div>

      {!hasData ? (
        <EmptyState
          title="No preferences configured"
          description="Student has not set educational preferences yet."
        />
      ) : (
        <Card className="p-5 space-y-4">
          <dl className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
            <div>
              <dt className="text-[var(--color-text-secondary)]">
                Desired Education Level
              </dt>
              <dd className="font-medium text-[var(--color-text)] mt-0.5">
                {prefs?.desiredEducationLevel?.name ?? '—'}
              </dd>
            </div>
            <div>
              <dt className="text-[var(--color-text-secondary)]">
                Annual Budget Range
              </dt>
              <dd className="font-medium text-[var(--color-text)] mt-0.5">
                {prefs?.minAnnualBudget != null || prefs?.maxAnnualBudget != null
                  ? `₹${prefs?.minAnnualBudget ?? 0} – ₹${prefs?.maxAnnualBudget ?? '∞'}`
                  : '—'}
              </dd>
            </div>
            <div>
              <dt className="text-[var(--color-text-secondary)]">
                Scholarship Interest
              </dt>
              <dd className="mt-0.5">
                <Badge
                  variant={prefs?.scholarshipInterest ? 'success' : 'neutral'}
                >
                  {prefs?.scholarshipInterest ? 'Yes' : 'No'}
                </Badge>
              </dd>
            </div>
            <div>
              <dt className="text-[var(--color-text-secondary)]">
                Hostel Required
              </dt>
              <dd className="mt-0.5">
                <Badge variant={prefs?.hostelRequired ? 'success' : 'neutral'}>
                  {prefs?.hostelRequired ? 'Yes' : 'No'}
                </Badge>
              </dd>
            </div>
          </dl>

          {prefs?.notes && (
            <div className="text-xs">
              <p className="text-[var(--color-text-secondary)]">Notes</p>
              <p className="text-[var(--color-text)] mt-0.5">{prefs.notes}</p>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[var(--color-border)]">
            <ChipGroup
              label="Preferred Streams"
              items={prefs?.preferredStreams}
            />
            <ChipGroup
              label="Preferred Disciplines"
              items={prefs?.preferredDisciplines}
            />
            <ChipGroup
              label="Preferred States"
              items={prefs?.preferredStates}
            />
            <ChipGroup
              label="Preferred Study Modes"
              items={prefs?.preferredStudyModes}
            />
            <ChipGroup
              label="Preferred Institution Types"
              items={prefs?.preferredInstitutionTypes}
            />
            <ChipGroup
              label="Preferred Ownerships"
              items={prefs?.preferredOwnerships}
            />
          </div>
        </Card>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Edit Student Preferences"
      >
        <form
          onSubmit={handleSave}
          className="space-y-4 max-h-[75vh] overflow-y-auto pr-1"
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Select
              label="Desired Education Level"
              value={desiredEducationLevelId}
              onChange={(e) => setDesiredEducationLevelId(e.target.value)}
            >
              <option value="">Select level</option>
              {lookups?.educationLevels.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </Select>
            <Input
              label="Min Annual Budget (₹)"
              type="number"
              value={minAnnualBudget}
              onChange={(e) => setMinAnnualBudget(e.target.value)}
            />
            <Input
              label="Max Annual Budget (₹)"
              type="number"
              value={maxAnnualBudget}
              onChange={(e) => setMaxAnnualBudget(e.target.value)}
            />
          </div>

          <div className="flex flex-wrap gap-6 text-xs">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={scholarshipInterest}
                onChange={(e) => setScholarshipInterest(e.target.checked)}
              />
              Interested in Scholarships
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={hostelRequired}
                onChange={(e) => setHostelRequired(e.target.checked)}
              />
              Hostel Required
            </label>
          </div>

          <Input
            label="Notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Counselling or preference notes..."
          />

          <div className="space-y-3 text-xs">
            <div>
              <p className="font-medium mb-1">Preferred Streams</p>
              <div className="flex flex-wrap gap-2">
                {lookups?.streams.map((s) => (
                  <label
                    key={s.id}
                    className="inline-flex items-center gap-1.5 px-2 py-1 rounded border border-[var(--color-border)] cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={preferredStreamIds.includes(s.id)}
                      onChange={() =>
                        setPreferredStreamIds((p) => toggleId(p, s.id))
                      }
                    />
                    {s.name}
                  </label>
                ))}
              </div>
            </div>

            <div>
              <p className="font-medium mb-1">Preferred Study Modes</p>
              <div className="flex flex-wrap gap-2">
                {lookups?.studyModes.map((m) => (
                  <label
                    key={m.id}
                    className="inline-flex items-center gap-1.5 px-2 py-1 rounded border border-[var(--color-border)] cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={preferredStudyModeIds.includes(m.id)}
                      onChange={() =>
                        setPreferredStudyModeIds((p) => toggleId(p, m.id))
                      }
                    />
                    {m.name}
                  </label>
                ))}
              </div>
            </div>

            <div>
              <p className="font-medium mb-1">Preferred Institution Types</p>
              <div className="flex flex-wrap gap-2">
                {lookups?.institutionTypes.map((it) => (
                  <label
                    key={it.id}
                    className="inline-flex items-center gap-1.5 px-2 py-1 rounded border border-[var(--color-border)] cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={preferredInstitutionTypeIds.includes(it.id)}
                      onChange={() =>
                        setPreferredInstitutionTypeIds((p) =>
                          toggleId(p, it.id),
                        )
                      }
                    />
                    {it.name}
                  </label>
                ))}
              </div>
            </div>

            <div>
              <p className="font-medium mb-1">Preferred Ownerships</p>
              <div className="flex flex-wrap gap-2">
                {lookups?.ownerships.map((o) => (
                  <label
                    key={o.id}
                    className="inline-flex items-center gap-1.5 px-2 py-1 rounded border border-[var(--color-border)] cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={preferredOwnershipIds.includes(o.id)}
                      onChange={() =>
                        setPreferredOwnershipIds((p) => toggleId(p, o.id))
                      }
                    />
                    {o.name}
                  </label>
                ))}
              </div>
            </div>

            <div>
              <p className="font-medium mb-1">Preferred States</p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 max-h-36 overflow-y-auto p-2 border border-[var(--color-border)] rounded">
                {lookups?.states.map((st) => (
                  <label
                    key={st.id}
                    className="inline-flex items-center gap-1.5 cursor-pointer truncate"
                  >
                    <input
                      type="checkbox"
                      checked={preferredStateIds.includes(st.id)}
                      onChange={() =>
                        setPreferredStateIds((p) => toggleId(p, st.id))
                      }
                    />
                    <span className="truncate">{st.name}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-[var(--color-border)]">
            <Button
              variant="outline"
              onClick={() => setModalOpen(false)}
              disabled={saving}
            >
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              Save Preferences
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={clearOpen}
        onClose={() => setClearOpen(false)}
        onConfirm={() => void handleClear()}
        title="Clear Student Preferences"
        description="Remove all saved educational preferences for this student?"
        confirmLabel="Clear Preferences"
        danger
        loading={saving}
      />
    </div>
  );
}
