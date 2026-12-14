'use client';

import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge, Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { ConfirmDialog, Modal } from '@/components/ui/modal';
import { Select } from '@/components/ui/select';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/states';
import { ApiClientError } from '@/lib/api-client';
import {
  studentService,
  type StudentExaminationRecord,
} from '@/services/student.service';
import type { StudentExamQualificationStatus } from '@/types/api';

export default function StudentExaminationsPage() {
  const queryClient = useQueryClient();
  const examsQuery = useQuery({
    queryKey: ['student-examinations'],
    queryFn: () => studentService.listExaminations(),
  });

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<StudentExaminationRecord | null>(null);
  const [deleteTarget, setDeleteTarget] =
    useState<StudentExaminationRecord | null>(null);

  const [customExaminationName, setCustomExaminationName] = useState('');
  const [academicYear, setAcademicYear] = useState('');
  const [score, setScore] = useState('');
  const [maxScore, setMaxScore] = useState('');
  const [percentile, setPercentile] = useState('');
  const [rank, setRank] = useState('');
  const [qualificationStatus, setQualificationStatus] =
    useState<StudentExamQualificationStatus>('APPEARED');
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const openCreate = () => {
    setEditing(null);
    setCustomExaminationName('');
    setAcademicYear('2026');
    setScore('');
    setMaxScore('');
    setPercentile('');
    setRank('');
    setQualificationStatus('APPEARED');
    setModalOpen(true);
  };

  const openEdit = (rec: StudentExaminationRecord) => {
    setEditing(rec);
    setCustomExaminationName(rec.customExaminationName ?? '');
    setAcademicYear(rec.academicYear ? String(rec.academicYear) : '');
    setScore(rec.score != null ? String(rec.score) : '');
    setMaxScore(rec.maxScore != null ? String(rec.maxScore) : '');
    setPercentile(rec.percentile != null ? String(rec.percentile) : '');
    setRank(rec.rank != null ? String(rec.rank) : '');
    setQualificationStatus(rec.qualificationStatus);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload: Record<string, unknown> = {
        customExaminationName: customExaminationName.trim() || undefined,
        academicYear: academicYear ? Number(academicYear) : undefined,
        score: score ? Number(score) : undefined,
        maxScore: maxScore ? Number(maxScore) : undefined,
        percentile: percentile ? Number(percentile) : undefined,
        rank: rank ? Number(rank) : undefined,
        qualificationStatus,
      };

      if (editing) {
        await studentService.updateExamination(editing.id, payload);
        toast.success('Examination record updated.');
      } else {
        await studentService.addExamination(payload);
        toast.success('Examination record added.');
      }

      setModalOpen(false);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['student-examinations'] }),
        queryClient.invalidateQueries({ queryKey: ['student-completion'] }),
      ]);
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
    setDeleting(true);
    try {
      await studentService.deleteExamination(deleteTarget.id);
      toast.success('Examination record removed.');
      setDeleteTarget(null);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['student-examinations'] }),
        queryClient.invalidateQueries({ queryKey: ['student-completion'] }),
      ]);
    } catch (err) {
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : 'Failed to delete examination record.',
      );
    } finally {
      setDeleting(false);
    }
  };

  if (examsQuery.isLoading) {
    return <Skeleton className="h-48 w-full max-w-4xl" />;
  }

  if (examsQuery.isError) {
    return (
      <ErrorState
        message="Unable to load examination records."
        onRetry={() => void examsQuery.refetch()}
      />
    );
  }

  const records = examsQuery.data ?? [];

  return (
    <div className="max-w-4xl space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-[var(--color-text)]">
            Examination Records
          </h2>
          <p className="text-xs text-[var(--color-text-secondary)]">
            Track entrance, board, or competitive examination scores,
            percentiles, and ranks.
          </p>
        </div>
        <Button size="sm" onClick={openCreate}>
          <Plus className="h-4 w-4" />
          Add Exam Record
        </Button>
      </div>

      {records.length === 0 ? (
        <EmptyState
          title="No examination records yet"
          description="Add entrance or competitive exam attempts when available."
          action={
            <Button size="sm" onClick={openCreate}>
              <Plus className="h-4 w-4" />
              Add Exam Record
            </Button>
          }
        />
      ) : (
        <div className="space-y-3">
          {records.map((rec) => (
            <Card
              key={rec.id}
              className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm font-semibold text-[var(--color-text)]">
                    {rec.customExaminationName ?? 'Examination Record'}
                  </h3>
                  <Badge variant="teal">{rec.qualificationStatus}</Badge>
                  {rec.academicYear && (
                    <Badge variant="neutral">{rec.academicYear}</Badge>
                  )}
                </div>
                <p className="text-xs text-[var(--color-text-secondary)]">
                  {[
                    rec.score != null
                      ? `Score: ${rec.score}${rec.maxScore ? ` / ${rec.maxScore}` : ''}`
                      : null,
                    rec.percentile != null
                      ? `Percentile: ${rec.percentile}`
                      : null,
                    rec.rank != null ? `Rank: ${rec.rank}` : null,
                  ]
                    .filter(Boolean)
                    .join(' · ') || 'Result details pending'}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => openEdit(rec)}
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Edit
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setDeleteTarget(rec)}
                  aria-label="Delete exam record"
                >
                  <Trash2 className="h-3.5 w-3.5 text-[var(--color-error)]" />
                </Button>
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
        <form onSubmit={handleSave} className="space-y-3.5">
          <Input
            label="Examination Name"
            value={customExaminationName}
            onChange={(e) => setCustomExaminationName(e.target.value)}
            placeholder="e.g. JEE Main 2026 / KCET / NEET"
            required
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Academic Year"
              type="number"
              value={academicYear}
              onChange={(e) => setAcademicYear(e.target.value)}
            />
            <Select
              label="Qualification Status"
              value={qualificationStatus}
              onChange={(e) =>
                setQualificationStatus(
                  e.target.value as StudentExamQualificationStatus,
                )
              }
            >
              <option value="APPEARED">Appeared</option>
              <option value="QUALIFIED">Qualified</option>
              <option value="NOT_QUALIFIED">Not Qualified</option>
              <option value="RESULT_AWAITED">Result Awaited</option>
              <option value="ABSENT">Absent</option>
            </Select>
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
            <Input
              label="Percentile"
              type="number"
              step="0.001"
              min={0}
              max={100}
              value={percentile}
              onChange={(e) => setPercentile(e.target.value)}
            />
            <Input
              label="Rank"
              type="number"
              min={1}
              value={rank}
              onChange={(e) => setRank(e.target.value)}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              variant="outline"
              onClick={() => setModalOpen(false)}
              disabled={saving}
            >
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              {editing ? 'Save Changes' : 'Add Record'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => void handleDelete()}
        title="Delete Examination Record"
        description="Are you sure you want to remove this examination record?"
        confirmLabel="Delete"
        danger
        loading={deleting}
      />
    </div>
  );
}
