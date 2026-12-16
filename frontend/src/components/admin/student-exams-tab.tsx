'use client';

import React, { useState } from 'react';
import { Edit2, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge, Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { ConfirmDialog, Modal } from '@/components/ui/modal';
import { Select } from '@/components/ui/select';
import { EmptyState, Skeleton } from '@/components/ui/states';
import { ApiClientError } from '@/lib/api-client';
import { adminService } from '@/services/admin.service';
import type {
  StudentExaminationRecord,
  StudentLookups,
} from './student-types';

interface Props {
  userId: string;
  records: StudentExaminationRecord[];
  isLoading: boolean;
  lookups?: StudentLookups;
  onUpdated: () => Promise<void>;
}

export function StudentExamsTab({
  userId,
  records,
  isLoading,
  lookups,
  onUpdated,
}: Props) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<StudentExaminationRecord | null>(null);
  const [deleteTarget, setDeleteTarget] =
    useState<StudentExaminationRecord | null>(null);
  const [saving, setSaving] = useState(false);

  const [examinationId, setExaminationId] = useState('');
  const [customExaminationName, setCustomExaminationName] = useState('');
  const [examinationCategoryId, setExaminationCategoryId] = useState('');
  const [academicYear, setAcademicYear] = useState('');
  const [score, setScore] = useState('');
  const [maxScore, setMaxScore] = useState('');
  const [scoreTypeId, setScoreTypeId] = useState('');
  const [percentile, setPercentile] = useState('');
  const [rank, setRank] = useState('');
  const [rankTypeId, setRankTypeId] = useState('');
  const [qualificationStatus, setQualificationStatus] = useState('APPEARED');
  const [attemptNumber, setAttemptNumber] = useState('');
  const [examDate, setExamDate] = useState('');
  const [verificationStatus, setVerificationStatus] = useState('UNVERIFIED');

  const openAdd = () => {
    setEditing(null);
    setExaminationId('');
    setCustomExaminationName('');
    setExaminationCategoryId('');
    setAcademicYear(String(new Date().getFullYear()));
    setScore('');
    setMaxScore('');
    setScoreTypeId('');
    setPercentile('');
    setRank('');
    setRankTypeId('');
    setQualificationStatus('APPEARED');
    setAttemptNumber('1');
    setExamDate('');
    setVerificationStatus('UNVERIFIED');
    setModalOpen(true);
  };

  const openEdit = (r: StudentExaminationRecord) => {
    setEditing(r);
    setExaminationId(r.examinationId ?? '');
    setCustomExaminationName(r.customExaminationName ?? '');
    setExaminationCategoryId(r.examinationCategoryId ?? '');
    setAcademicYear(r.academicYear != null ? String(r.academicYear) : '');
    setScore(r.score != null ? String(r.score) : '');
    setMaxScore(r.maxScore != null ? String(r.maxScore) : '');
    setScoreTypeId(r.scoreTypeId ?? '');
    setPercentile(r.percentile != null ? String(r.percentile) : '');
    setRank(r.rank != null ? String(r.rank) : '');
    setRankTypeId(r.rankTypeId ?? '');
    setQualificationStatus(r.qualificationStatus);
    setAttemptNumber(r.attemptNumber != null ? String(r.attemptNumber) : '');
    setExamDate(r.examDate ? r.examDate.slice(0, 10) : '');
    setVerificationStatus(r.verificationStatus);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!examinationId && !customExaminationName.trim()) {
      toast.error('Select an examination or enter a custom examination name.');
      return;
    }
    setSaving(true);
    try {
      const payload: Record<string, unknown> = {
        examinationId: examinationId || undefined,
        customExaminationName: customExaminationName.trim() || undefined,
        examinationCategoryId: examinationCategoryId || undefined,
        academicYear: academicYear ? Number(academicYear) : undefined,
        score: score !== '' ? Number(score) : undefined,
        maxScore: maxScore !== '' ? Number(maxScore) : undefined,
        scoreTypeId: scoreTypeId || undefined,
        percentile: percentile !== '' ? Number(percentile) : undefined,
        rank: rank !== '' ? Number(rank) : undefined,
        rankTypeId: rankTypeId || undefined,
        qualificationStatus,
        attemptNumber: attemptNumber ? Number(attemptNumber) : undefined,
        examDate: examDate || undefined,
      };
      if (editing) {
        payload.verificationStatus = verificationStatus;
        await adminService.updateStudentExamination(userId, editing.id, payload);
        toast.success('Examination record updated.');
      } else {
        await adminService.addStudentExamination(userId, payload);
        toast.success('Examination record added.');
      }
      setModalOpen(false);
      await onUpdated();
    } catch (err) {
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : 'Failed to save examination record.',
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await adminService.deleteStudentExamination(userId, deleteTarget.id);
      toast.success('Examination record deleted.');
      setDeleteTarget(null);
      await onUpdated();
    } catch (err) {
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : 'Failed to delete examination record.',
      );
    } finally {
      setSaving(false);
    }
  };

  if (isLoading) {
    return <Skeleton className="h-40 w-full" />;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-xs text-[var(--color-text-secondary)]">
          View, add, edit, verify, or delete student entrance & competitive
          examination records.
        </p>
        <Button size="sm" onClick={openAdd}>
          <Plus className="h-3.5 w-3.5 mr-1" />
          Add Examination Record
        </Button>
      </div>

      {records.length === 0 ? (
        <EmptyState
          title="No examination records"
          description="Student has not added examination records yet."
        />
      ) : (
        <div className="space-y-3">
          {records.map((r) => (
            <Card key={r.id} className="p-4">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="text-sm font-semibold text-[var(--color-text)]">
                      {r.examination?.name ??
                        r.customExaminationName ??
                        'Examination'}
                    </h4>
                    <Badge variant="primary">{r.qualificationStatus}</Badge>
                    <Badge
                      variant={
                        r.verificationStatus === 'VERIFIED'
                          ? 'success'
                          : r.verificationStatus === 'REJECTED'
                            ? 'error'
                            : 'warning'
                      }
                    >
                      {r.verificationStatus}
                    </Badge>
                  </div>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-[var(--color-text-secondary)]">
                    {r.examinationCategory && (
                      <span>Category: {r.examinationCategory.name}</span>
                    )}
                    {r.academicYear && <span>Year: {r.academicYear}</span>}
                    {r.examDate && (
                      <span>
                        Date: {new Date(r.examDate).toLocaleDateString()}
                      </span>
                    )}
                    {r.score != null && (
                      <span>
                        Score: {r.score}
                        {r.maxScore != null ? ` / ${r.maxScore}` : ''}
                        {r.scoreType ? ` (${r.scoreType.name})` : ''}
                      </span>
                    )}
                    {r.percentile != null && (
                      <span>Percentile: {r.percentile}%</span>
                    )}
                    {r.rank != null && (
                      <span>
                        Rank: {r.rank}
                        {r.rankType ? ` (${r.rankType.name})` : ''}
                      </span>
                    )}
                    {r.attemptNumber != null && (
                      <span>Attempt #{r.attemptNumber}</span>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => openEdit(r)}
                  >
                    <Edit2 className="h-3.5 w-3.5 mr-1" />
                    Edit
                  </Button>
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => setDeleteTarget(r)}
                  >
                    <Trash2 className="h-3.5 w-3.5 mr-1" />
                    Delete
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Examination Record' : 'Add Examination Record'}
      >
        <form
          onSubmit={handleSave}
          className="space-y-3 max-h-[75vh] overflow-y-auto pr-1"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select
              label="Examination"
              value={examinationId}
              onChange={(e) => setExaminationId(e.target.value)}
            >
              <option value="">Custom Examination</option>
              {lookups?.examinations.map((ex) => (
                <option key={ex.id} value={ex.id}>
                  {ex.name}
                </option>
              ))}
            </Select>
            <Input
              label="Custom Examination Name"
              value={customExaminationName}
              onChange={(e) => setCustomExaminationName(e.target.value)}
              placeholder="If not in list"
            />
            <Select
              label="Category"
              value={examinationCategoryId}
              onChange={(e) => setExaminationCategoryId(e.target.value)}
            >
              <option value="">Select category</option>
              {lookups?.examinationCategories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
            <Select
              label="Qualification Status"
              value={qualificationStatus}
              onChange={(e) => setQualificationStatus(e.target.value)}
            >
              <option value="APPEARED">APPEARED</option>
              <option value="QUALIFIED">QUALIFIED</option>
              <option value="NOT_QUALIFIED">NOT_QUALIFIED</option>
              <option value="UPCOMING">UPCOMING</option>
            </Select>
            <Input
              label="Academic Year"
              type="number"
              value={academicYear}
              onChange={(e) => setAcademicYear(e.target.value)}
            />
            <Input
              label="Exam Date"
              type="date"
              value={examDate}
              onChange={(e) => setExamDate(e.target.value)}
            />
            <Input
              label="Score"
              type="number"
              step="0.01"
              value={score}
              onChange={(e) => setScore(e.target.value)}
            />
            <Input
              label="Max Score"
              type="number"
              step="0.01"
              value={maxScore}
              onChange={(e) => setMaxScore(e.target.value)}
            />
            <Select
              label="Score Type"
              value={scoreTypeId}
              onChange={(e) => setScoreTypeId(e.target.value)}
            >
              <option value="">Select score type</option>
              {lookups?.scoreTypes.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.name}
                </option>
              ))}
            </Select>
            <Input
              label="Percentile"
              type="number"
              step="0.001"
              value={percentile}
              onChange={(e) => setPercentile(e.target.value)}
            />
            <Input
              label="Rank"
              type="number"
              value={rank}
              onChange={(e) => setRank(e.target.value)}
            />
            <Select
              label="Rank Type"
              value={rankTypeId}
              onChange={(e) => setRankTypeId(e.target.value)}
            >
              <option value="">Select rank type</option>
              {lookups?.rankTypes.map((rt) => (
                <option key={rt.id} value={rt.id}>
                  {rt.name}
                </option>
              ))}
            </Select>
            <Input
              label="Attempt Number"
              type="number"
              value={attemptNumber}
              onChange={(e) => setAttemptNumber(e.target.value)}
            />
            {editing && (
              <Select
                label="Verification Status"
                value={verificationStatus}
                onChange={(e) => setVerificationStatus(e.target.value)}
              >
                <option value="UNVERIFIED">UNVERIFIED</option>
                <option value="VERIFIED">VERIFIED</option>
                <option value="REJECTED">REJECTED</option>
              </Select>
            )}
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
              {editing ? 'Update Record' : 'Add Record'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => void handleDelete()}
        title="Delete Examination Record"
        description={`Delete "${deleteTarget?.examination?.name ?? deleteTarget?.customExaminationName ?? 'this examination record'}"?`}
        confirmLabel="Delete"
        danger
        loading={saving}
      />
    </div>
  );
}
