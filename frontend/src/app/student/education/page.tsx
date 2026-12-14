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
  type StudentEducationRecord,
} from '@/services/student.service';
import type { AcademicRecordStatus, GradingScaleType } from '@/types/api';

export default function StudentEducationPage() {
  const queryClient = useQueryClient();
  const eduQuery = useQuery({
    queryKey: ['student-education'],
    queryFn: () => studentService.listEducation(),
  });

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<StudentEducationRecord | null>(null);
  const [deleteTarget, setDeleteTarget] =
    useState<StudentEducationRecord | null>(null);

  const [educationLevelId, setEducationLevelId] = useState('');
  const [customInstitutionName, setCustomInstitutionName] = useState('');
  const [customBoardName, setCustomBoardName] = useState('');
  const [tradeOrCourseName, setTradeOrCourseName] = useState('');
  const [completionYear, setCompletionYear] = useState('');
  const [completionStatus, setCompletionStatus] =
    useState<AcademicRecordStatus>('COMPLETED');
  const [gradingScale, setGradingScale] =
    useState<GradingScaleType>('PERCENTAGE');
  const [percentage, setPercentage] = useState('');
  const [cgpa, setCgpa] = useState('');
  const [grade, setGrade] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const openCreate = () => {
    setEditing(null);
    setEducationLevelId('');
    setCustomInstitutionName('');
    setCustomBoardName('');
    setTradeOrCourseName('');
    setCompletionYear('');
    setCompletionStatus('COMPLETED');
    setGradingScale('PERCENTAGE');
    setPercentage('');
    setCgpa('');
    setGrade('');
    setModalOpen(true);
  };

  const openEdit = (rec: StudentEducationRecord) => {
    setEditing(rec);
    setEducationLevelId(rec.educationLevelId);
    setCustomInstitutionName(rec.customInstitutionName ?? '');
    setCustomBoardName(rec.customBoardName ?? '');
    setTradeOrCourseName(rec.tradeOrCourseName ?? '');
    setCompletionYear(rec.completionYear ? String(rec.completionYear) : '');
    setCompletionStatus(rec.completionStatus);
    setGradingScale(rec.gradingScale);
    setPercentage(rec.percentage != null ? String(rec.percentage) : '');
    setCgpa(rec.cgpa != null ? String(rec.cgpa) : '');
    setGrade(rec.grade ?? '');
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload: Record<string, unknown> = {
        ...(editing ? {} : { educationLevelId: educationLevelId.trim() }),
        customInstitutionName: customInstitutionName.trim() || undefined,
        customBoardName: customBoardName.trim() || undefined,
        tradeOrCourseName: tradeOrCourseName.trim() || undefined,
        completionYear: completionYear ? Number(completionYear) : undefined,
        completionStatus,
        gradingScale,
        percentage:
          gradingScale === 'PERCENTAGE' && percentage
            ? Number(percentage)
            : undefined,
        cgpa:
          (gradingScale === 'CGPA_10' || gradingScale === 'CGPA_4') && cgpa
            ? Number(cgpa)
            : undefined,
        grade: grade.trim() || undefined,
      };

      if (editing) {
        await studentService.updateEducation(editing.id, payload);
        toast.success('Academic record updated.');
      } else {
        await studentService.addEducation(payload);
        toast.success('Academic record added.');
      }

      setModalOpen(false);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['student-education'] }),
        queryClient.invalidateQueries({ queryKey: ['student-completion'] }),
      ]);
    } catch (err) {
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : 'Failed to save academic record.',
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await studentService.deleteEducation(deleteTarget.id);
      toast.success('Academic record removed.');
      setDeleteTarget(null);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['student-education'] }),
        queryClient.invalidateQueries({ queryKey: ['student-completion'] }),
      ]);
    } catch (err) {
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : 'Failed to delete academic record.',
      );
    } finally {
      setDeleting(false);
    }
  };

  if (eduQuery.isLoading) {
    return <Skeleton className="h-48 w-full max-w-4xl" />;
  }

  if (eduQuery.isError) {
    return (
      <ErrorState
        message="Unable to load your academic history."
        onRetry={() => void eduQuery.refetch()}
      />
    );
  }

  const records = eduQuery.data ?? [];

  return (
    <div className="max-w-4xl space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-[var(--color-text)]">
            Academic History
          </h2>
          <p className="text-xs text-[var(--color-text-secondary)]">
            Add your Class 10, PUC / Class 12, ITI, Diploma, or Degree records.
          </p>
        </div>
        <Button size="sm" onClick={openCreate}>
          <Plus className="h-4 w-4" />
          Add Academic Record
        </Button>
      </div>

      {records.length === 0 ? (
        <EmptyState
          title="No academic records added yet"
          description="Add your Class 10, PUC / Class 12, ITI, Diploma, or Undergraduate history to improve your profile completion."
          action={
            <Button size="sm" onClick={openCreate}>
              <Plus className="h-4 w-4" />
              Add First Record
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
                    {rec.educationLevel?.name ??
                      rec.tradeOrCourseName ??
                      'Academic Record'}
                  </h3>
                  <Badge variant="primary">{rec.completionStatus}</Badge>
                  {rec.isHighestQualification && (
                    <Badge variant="teal">Highest Qualification</Badge>
                  )}
                </div>
                <p className="text-xs text-[var(--color-text-secondary)]">
                  {[
                    rec.customInstitutionName,
                    rec.customBoardName,
                    rec.customUniversityName,
                    rec.completionYear
                      ? `Class of ${rec.completionYear}`
                      : null,
                  ]
                    .filter(Boolean)
                    .join(' · ') || 'Details recorded'}
                </p>
                <p className="text-xs font-medium text-[var(--color-text)]">
                  {rec.percentage != null && `${rec.percentage}%`}
                  {rec.cgpa != null && `CGPA ${rec.cgpa}`}
                  {rec.grade && `Grade ${rec.grade}`}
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
                  aria-label="Delete academic record"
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
        title={editing ? 'Edit Academic Record' : 'Add Academic Record'}
      >
        <form onSubmit={handleSave} className="space-y-3.5">
          {!editing && (
            <Input
              label="Education Level ID (UUID)"
              value={educationLevelId}
              onChange={(e) => setEducationLevelId(e.target.value)}
              placeholder="EducationLevel UUID from master taxonomy"
              required
            />
          )}
          <Input
            label="Institution / School / College Name"
            value={customInstitutionName}
            onChange={(e) => setCustomInstitutionName(e.target.value)}
            placeholder="e.g. National Public School"
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Board / University Name"
              value={customBoardName}
              onChange={(e) => setCustomBoardName(e.target.value)}
              placeholder="e.g. CBSE / State PUC / VTU"
            />
            <Input
              label="Course / Trade / Stream"
              value={tradeOrCourseName}
              onChange={(e) => setTradeOrCourseName(e.target.value)}
              placeholder="e.g. Science PCMB / Electrician"
            />
            <Input
              label="Completion Year"
              type="number"
              min={1950}
              max={2100}
              value={completionYear}
              onChange={(e) => setCompletionYear(e.target.value)}
              placeholder="2025"
            />
            <Select
              label="Completion Status"
              value={completionStatus}
              onChange={(e) =>
                setCompletionStatus(e.target.value as AcademicRecordStatus)
              }
            >
              <option value="COMPLETED">Completed</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="DISCONTINUED">Discontinued</option>
            </Select>
            <Select
              label="Grading Scale"
              value={gradingScale}
              onChange={(e) =>
                setGradingScale(e.target.value as GradingScaleType)
              }
            >
              <option value="PERCENTAGE">Percentage</option>
              <option value="CGPA_10">CGPA (10-Point)</option>
              <option value="CGPA_4">CGPA (4-Point)</option>
              <option value="LETTER_GRADE">Letter Grade</option>
              <option value="PASS_FAIL">Pass / Fail</option>
            </Select>
            {gradingScale === 'PERCENTAGE' && (
              <Input
                label="Percentage (%)"
                type="number"
                step="0.01"
                min={0}
                max={100}
                value={percentage}
                onChange={(e) => setPercentage(e.target.value)}
              />
            )}
            {(gradingScale === 'CGPA_10' || gradingScale === 'CGPA_4') && (
              <Input
                label="CGPA"
                type="number"
                step="0.01"
                min={0}
                max={gradingScale === 'CGPA_10' ? 10 : 4}
                value={cgpa}
                onChange={(e) => setCgpa(e.target.value)}
              />
            )}
            {(gradingScale === 'LETTER_GRADE' ||
              gradingScale === 'PASS_FAIL') && (
              <Input
                label="Grade"
                value={grade}
                onChange={(e) => setGrade(e.target.value)}
                placeholder="e.g. A1 / Pass"
              />
            )}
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
        title="Delete Academic Record"
        description="Are you sure you want to remove this academic record? Your profile completion percentage will recalculate automatically."
        confirmLabel="Delete"
        danger
        loading={deleting}
      />
    </div>
  );
}
