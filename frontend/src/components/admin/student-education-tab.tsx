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
import type { StudentEducationRecord, StudentLookups } from './student-types';

interface Props {
  userId: string;
  records: StudentEducationRecord[];
  isLoading: boolean;
  lookups?: StudentLookups;
  onUpdated: () => Promise<void>;
}

export function StudentEducationTab({
  userId,
  records,
  isLoading,
  lookups,
  onUpdated,
}: Props) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<StudentEducationRecord | null>(null);
  const [deleteTarget, setDeleteTarget] =
    useState<StudentEducationRecord | null>(null);
  const [saving, setSaving] = useState(false);

  const [educationLevelId, setEducationLevelId] = useState('');
  const [customInstitutionName, setCustomInstitutionName] = useState('');
  const [educationBoardId, setEducationBoardId] = useState('');
  const [customBoardName, setCustomBoardName] = useState('');
  const [universityId, setUniversityId] = useState('');
  const [customUniversityName, setCustomUniversityName] = useState('');
  const [streamId, setStreamId] = useState('');
  const [disciplineId, setDisciplineId] = useState('');
  const [qualificationId, setQualificationId] = useState('');
  const [programmeId, setProgrammeId] = useState('');
  const [branchId, setBranchId] = useState('');
  const [specialisationId, setSpecialisationId] = useState('');
  const [tradeOrCourseName, setTradeOrCourseName] = useState('');
  const [startYear, setStartYear] = useState('');
  const [completionYear, setCompletionYear] = useState('');
  const [completionStatus, setCompletionStatus] = useState('COMPLETED');
  const [gradingScale, setGradingScale] = useState('PERCENTAGE');
  const [percentage, setPercentage] = useState('');
  const [cgpa, setCgpa] = useState('');
  const [grade, setGrade] = useState('');
  const [isHighestQualification, setIsHighestQualification] = useState(false);

  const openAdd = () => {
    setEditing(null);
    setEducationLevelId(lookups?.educationLevels[0]?.id ?? '');
    setCustomInstitutionName('');
    setEducationBoardId('');
    setCustomBoardName('');
    setUniversityId('');
    setCustomUniversityName('');
    setStreamId('');
    setDisciplineId('');
    setQualificationId('');
    setProgrammeId('');
    setBranchId('');
    setSpecialisationId('');
    setTradeOrCourseName('');
    setStartYear('');
    setCompletionYear('');
    setCompletionStatus('COMPLETED');
    setGradingScale('PERCENTAGE');
    setPercentage('');
    setCgpa('');
    setGrade('');
    setIsHighestQualification(false);
    setModalOpen(true);
  };

  const openEdit = (r: StudentEducationRecord) => {
    setEditing(r);
    setEducationLevelId(r.educationLevelId);
    setCustomInstitutionName(r.customInstitutionName ?? '');
    setEducationBoardId(r.educationBoardId ?? '');
    setCustomBoardName(r.customBoardName ?? '');
    setUniversityId(r.universityId ?? '');
    setCustomUniversityName(r.customUniversityName ?? '');
    setStreamId(r.streamId ?? '');
    setDisciplineId(r.disciplineId ?? '');
    setQualificationId(r.qualificationId ?? '');
    setProgrammeId(r.programmeId ?? '');
    setBranchId(r.branchId ?? '');
    setSpecialisationId(r.specialisationId ?? '');
    setTradeOrCourseName(r.tradeOrCourseName ?? '');
    setStartYear(r.startYear != null ? String(r.startYear) : '');
    setCompletionYear(r.completionYear != null ? String(r.completionYear) : '');
    setCompletionStatus(r.completionStatus);
    setGradingScale(r.gradingScale);
    setPercentage(r.percentage != null ? String(r.percentage) : '');
    setCgpa(r.cgpa != null ? String(r.cgpa) : '');
    setGrade(r.grade ?? '');
    setIsHighestQualification(r.isHighestQualification);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!educationLevelId) {
      toast.error('Education level is required.');
      return;
    }
    setSaving(true);
    try {
      const payload: Record<string, unknown> = {
        educationLevelId,
        customInstitutionName: customInstitutionName.trim() || undefined,
        educationBoardId: educationBoardId || undefined,
        customBoardName: customBoardName.trim() || undefined,
        universityId: universityId || undefined,
        customUniversityName: customUniversityName.trim() || undefined,
        streamId: streamId || undefined,
        disciplineId: disciplineId || undefined,
        qualificationId: qualificationId || undefined,
        programmeId: programmeId || undefined,
        branchId: branchId || undefined,
        specialisationId: specialisationId || undefined,
        tradeOrCourseName: tradeOrCourseName.trim() || undefined,
        startYear: startYear ? Number(startYear) : undefined,
        completionYear: completionYear ? Number(completionYear) : undefined,
        completionStatus,
        gradingScale,
        percentage: percentage !== '' ? Number(percentage) : undefined,
        cgpa: cgpa !== '' ? Number(cgpa) : undefined,
        grade: grade.trim() || undefined,
        isHighestQualification,
      };

      if (editing) {
        await adminService.updateStudentEducation(userId, editing.id, payload);
        toast.success('Academic record updated.');
      } else {
        await adminService.addStudentEducation(userId, payload);
        toast.success('Academic record added.');
      }
      setModalOpen(false);
      await onUpdated();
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
    setSaving(true);
    try {
      await adminService.deleteStudentEducation(userId, deleteTarget.id);
      toast.success('Academic record deleted.');
      setDeleteTarget(null);
      await onUpdated();
    } catch (err) {
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : 'Failed to delete academic record.',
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
          Manage all academic qualifications and school/college history for this
          student.
        </p>
        <Button size="sm" onClick={openAdd}>
          <Plus className="h-3.5 w-3.5 mr-1" />
          Add Academic Record
        </Button>
      </div>

      {records.length === 0 ? (
        <EmptyState
          title="No academic records"
          description="This student has no academic history records yet. Add one above."
        />
      ) : (
        <div className="space-y-3">
          {records.map((r) => (
            <Card key={r.id} className="p-4">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="text-sm font-semibold text-[var(--color-text)]">
                      {r.educationLevel?.name ?? 'Education Record'}
                    </h4>
                    <Badge
                      variant={
                        r.completionStatus === 'COMPLETED'
                          ? 'success'
                          : 'warning'
                      }
                    >
                      {r.completionStatus}
                    </Badge>
                    {r.isHighestQualification && (
                      <Badge variant="primary">Highest Qualification</Badge>
                    )}
                  </div>
                  <p className="text-xs text-[var(--color-text-secondary)]">
                    Institution:{' '}
                    <span className="text-[var(--color-text)] font-medium">
                      {r.institution?.name ?? r.customInstitutionName ?? '—'}
                    </span>
                    {' · '}Board/University:{' '}
                    <span className="text-[var(--color-text)]">
                      {r.educationBoard?.name ??
                        r.customBoardName ??
                        r.university?.name ??
                        r.customUniversityName ??
                        '—'}
                    </span>
                  </p>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-[var(--color-text-secondary)]">
                    {r.stream && <span>Stream: {r.stream.name}</span>}
                    {r.discipline && (
                      <span>Discipline: {r.discipline.name}</span>
                    )}
                    {r.qualification && (
                      <span>Qualification: {r.qualification.name}</span>
                    )}
                    {r.programme && <span>Programme: {r.programme.name}</span>}
                    {r.branch && <span>Branch: {r.branch.name}</span>}
                    {r.specialisation && (
                      <span>Specialisation: {r.specialisation.name}</span>
                    )}
                    {r.tradeOrCourseName && (
                      <span>Course: {r.tradeOrCourseName}</span>
                    )}
                    <span>
                      Years: {r.startYear ?? '—'} – {r.completionYear ?? '—'}
                    </span>
                    <span>
                      Score ({r.gradingScale}):{' '}
                      {r.percentage != null
                        ? `${r.percentage}%`
                        : r.cgpa != null
                          ? `${r.cgpa} CGPA`
                          : r.grade ?? '—'}
                    </span>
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
        title={editing ? 'Edit Academic Record' : 'Add Academic Record'}
      >
        <form
          onSubmit={handleSave}
          className="space-y-3 max-h-[75vh] overflow-y-auto pr-1"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select
              label="Education Level"
              value={educationLevelId}
              onChange={(e) => setEducationLevelId(e.target.value)}
              required
            >
              <option value="">Select level</option>
              {lookups?.educationLevels.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </Select>
            <Select
              label="Completion Status"
              value={completionStatus}
              onChange={(e) => setCompletionStatus(e.target.value)}
            >
              <option value="COMPLETED">COMPLETED</option>
              <option value="PURSUING">PURSUING</option>
              <option value="APPEARING">APPEARING</option>
              <option value="DROPPED">DROPPED</option>
            </Select>
            <Input
              label="Institution Name"
              value={customInstitutionName}
              onChange={(e) => setCustomInstitutionName(e.target.value)}
              placeholder="School / College name"
            />
            <Input
              label="Trade / Course Name"
              value={tradeOrCourseName}
              onChange={(e) => setTradeOrCourseName(e.target.value)}
              placeholder="e.g. Science PCM / B.Tech CSE"
            />
            <Select
              label="Education Board"
              value={educationBoardId}
              onChange={(e) => setEducationBoardId(e.target.value)}
            >
              <option value="">None / Custom</option>
              {lookups?.educationBoards.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </Select>
            <Input
              label="Custom Board Name"
              value={customBoardName}
              onChange={(e) => setCustomBoardName(e.target.value)}
            />
            <Select
              label="University"
              value={universityId}
              onChange={(e) => setUniversityId(e.target.value)}
            >
              <option value="">None / Custom</option>
              {lookups?.universities.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </Select>
            <Input
              label="Custom University Name"
              value={customUniversityName}
              onChange={(e) => setCustomUniversityName(e.target.value)}
            />
            <Select
              label="Stream"
              value={streamId}
              onChange={(e) => setStreamId(e.target.value)}
            >
              <option value="">Select stream</option>
              {lookups?.streams.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </Select>
            <Select
              label="Discipline"
              value={disciplineId}
              onChange={(e) => setDisciplineId(e.target.value)}
            >
              <option value="">Select discipline</option>
              {lookups?.disciplines.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </Select>
            <Select
              label="Qualification"
              value={qualificationId}
              onChange={(e) => setQualificationId(e.target.value)}
            >
              <option value="">Select qualification</option>
              {lookups?.qualifications.map((q) => (
                <option key={q.id} value={q.id}>
                  {q.name}
                </option>
              ))}
            </Select>
            <Select
              label="Programme"
              value={programmeId}
              onChange={(e) => setProgrammeId(e.target.value)}
            >
              <option value="">Select programme</option>
              {lookups?.programmes.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </Select>
            <Select
              label="Branch"
              value={branchId}
              onChange={(e) => setBranchId(e.target.value)}
            >
              <option value="">Select branch</option>
              {lookups?.branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </Select>
            <Select
              label="Specialisation"
              value={specialisationId}
              onChange={(e) => setSpecialisationId(e.target.value)}
            >
              <option value="">Select specialisation</option>
              {lookups?.specialisations.map((sp) => (
                <option key={sp.id} value={sp.id}>
                  {sp.name}
                </option>
              ))}
            </Select>
            <Input
              label="Start Year"
              type="number"
              value={startYear}
              onChange={(e) => setStartYear(e.target.value)}
              placeholder="2022"
            />
            <Input
              label="Completion Year"
              type="number"
              value={completionYear}
              onChange={(e) => setCompletionYear(e.target.value)}
              placeholder="2024"
            />
            <Select
              label="Grading Scale"
              value={gradingScale}
              onChange={(e) => setGradingScale(e.target.value)}
            >
              <option value="PERCENTAGE">PERCENTAGE</option>
              <option value="CGPA_10">CGPA_10</option>
              <option value="CGPA_4">CGPA_4</option>
              <option value="GRADE">GRADE</option>
              <option value="MARKS">MARKS</option>
            </Select>
            <Input
              label="Percentage"
              type="number"
              step="0.01"
              value={percentage}
              onChange={(e) => setPercentage(e.target.value)}
              placeholder="88.50"
            />
            <Input
              label="CGPA"
              type="number"
              step="0.01"
              value={cgpa}
              onChange={(e) => setCgpa(e.target.value)}
              placeholder="9.1"
            />
            <Input
              label="Grade"
              value={grade}
              onChange={(e) => setGrade(e.target.value)}
              placeholder="A+"
            />
          </div>

          <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
            <input
              type="checkbox"
              checked={isHighestQualification}
              onChange={(e) => setIsHighestQualification(e.target.checked)}
            />
            Mark as Highest Qualification
          </label>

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
        title="Delete Academic Record"
        description={`Delete "${deleteTarget?.educationLevel?.name ?? 'this academic record'}"? This cannot be undone.`}
        confirmLabel="Delete"
        danger
        loading={saving}
      />
    </div>
  );
}
