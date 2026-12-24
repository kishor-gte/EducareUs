'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  Plus,
  Shield,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { ApiClientError } from '@/lib/api-client';
import {
  type ScholarshipDifficultyLevel,
  formatINR,
  scholarshipExamsService,
} from '@/services/scholarship-exams.service';

const STEPS = [
  'Basic Info',
  'Eligibility',
  'Schedule & Marking',
  'Questions Info',
  'Scholarship Prizes',
  'Security',
  'Preview & Create',
];

function defaultDateTimeLocal(hoursAhead: number): string {
  const d = new Date(Date.now() + hoursAhead * 3600_000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function toDateTimeLocal(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function NewScholarshipExamInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editId = searchParams.get('editId');
  const isEditing = Boolean(editId);
  const queryClient = useQueryClient();
  const [step, setStep] = useState(0);
  const [hydratedEdit, setHydratedEdit] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newSubjectName, setNewSubjectName] = useState('');
  const [newTopicName, setNewTopicName] = useState('');

  const [form, setForm] = useState({
    title: '',
    description: '',
    categoryId: '',
    subjectId: '',
    topicId: '',
    difficultyLevel: 'MEDIUM' as ScholarshipDifficultyLevel,
    instructions:
      'Read each question carefully. Ensure a stable internet connection. Do not switch tabs or exit fullscreen during the exam.',
    bannerImageUrl: '',
    language: 'English',
    organisingAuthority: 'EducareUs',
    termsAndConditions: 'Standard EducareUs scholarship examination terms apply.',
    openToAllStudents: true,
    eligibleEducationLevels: '',
    eligibleStreams: '',
    eligibleStates: '',
    minAge: '',
    maxAge: '',
    requireVerifiedEmail: false,
    requireVerifiedMobile: false,
    requireCompleteProfile: false,
    maxParticipants: '',
    registrationOpenAt: defaultDateTimeLocal(1),
    registrationCloseAt: defaultDateTimeLocal(48),
    examStartAt: defaultDateTimeLocal(50),
    examEndAt: defaultDateTimeLocal(54),
    durationMinutes: 60,
    passingMarks: 10,
    maxAttemptsPerUser: 1,
    negativeMarkingEnabled: false,
    negativeMarksPerWrong: 0.25,
    marksPerCorrect: 1,
    allowPrevNavigation: true,
    randomiseQuestions: true,
    randomiseOptions: true,
    autoSubmitOnTimeout: true,
    allowLateEntry: false,
    lateEntryGraceMinutes: 10,
    resultPublishAt: defaultDateTimeLocal(72),
    firstPrizeAmountInr: 10000,
    secondPrizeAmountInr: 5000,
    scholarshipDescription: 'Merit-based monetary scholarship for Rank 1 and Rank 2 winners.',
    scholarshipEligibility: 'Must pass the exam and clear integrity verification.',
    winnerVerificationReqs: 'Valid student ID card and verified bank account or UPI ID.',
    distributionDeadlineAt: defaultDateTimeLocal(240),
    tieBreakingRules:
      '1. Highest score 2. Most correct answers 3. Fewest incorrect answers 4. Shortest completion time.',
    prizePoolFundedConfirmed: false,
    requireFullscreen: true,
    detectTabSwitch: true,
    detectWindowBlur: true,
    blockCopyPaste: true,
    blockRightClick: true,
    warningLimit: 3,
    maxViolationsBeforeAutoEnd: 5,
    preventMultipleDevices: true,
    leaderboardVisibility: 'WINNERS_ONLY' as 'WINNERS_ONLY' | 'FULL_LEADERBOARD' | 'HIDDEN',
    showSolutionsOnResult: true,
  });

  const taxonomyQuery = useQuery({
    queryKey: ['admin-scholarship-taxonomy'],
    queryFn: () => scholarshipExamsService.listAdminTaxonomy(),
  });

  useQuery({
    queryKey: ['admin-scholarship-exam', editId],
    queryFn: async () => {
      const e = await scholarshipExamsService.getAdminExam(editId!);
      if (!hydratedEdit) {
        setForm({
          title: e.title ?? '',
          description: e.description ?? '',
          categoryId: e.categoryId ?? e.category?.id ?? '',
          subjectId: e.subjectId ?? e.subject?.id ?? '',
          topicId: e.topicId ?? '',
          difficultyLevel: e.difficultyLevel ?? 'MEDIUM',
          instructions: e.instructions ?? '',
          bannerImageUrl: e.bannerImageUrl ?? '',
          language: e.language ?? 'English',
          organisingAuthority: e.organisingAuthority ?? 'EducareUs',
          termsAndConditions: e.termsAndConditions ?? '',
          openToAllStudents: Boolean(e.openToAllStudents),
          eligibleEducationLevels: (e.eligibleEducationLevels ?? []).join(', '),
          eligibleStreams: (e.eligibleStreams ?? []).join(', '),
          eligibleStates: (e.eligibleStates ?? []).join(', '),
          minAge: e.minAge !== null && e.minAge !== undefined ? String(e.minAge) : '',
          maxAge: e.maxAge !== null && e.maxAge !== undefined ? String(e.maxAge) : '',
          requireVerifiedEmail: Boolean(e.requireVerifiedEmail),
          requireVerifiedMobile: Boolean(e.requireVerifiedMobile),
          requireCompleteProfile: Boolean(e.requireCompleteProfile),
          maxParticipants:
            e.maxParticipants !== null && e.maxParticipants !== undefined
              ? String(e.maxParticipants)
              : '',
          registrationOpenAt: toDateTimeLocal(e.registrationOpenAt),
          registrationCloseAt: toDateTimeLocal(e.registrationCloseAt),
          examStartAt: toDateTimeLocal(e.examStartAt),
          examEndAt: toDateTimeLocal(e.examEndAt),
          durationMinutes: Number(e.durationMinutes ?? 60),
          passingMarks: Number(e.passingMarks ?? 0),
          maxAttemptsPerUser: Number(e.maxAttemptsPerUser ?? 1),
          negativeMarkingEnabled: Boolean(e.negativeMarkingEnabled),
          negativeMarksPerWrong: Number(e.negativeMarksPerWrong ?? 0),
          marksPerCorrect: Number(e.marksPerCorrect ?? 1),
          allowPrevNavigation: Boolean(e.allowPrevNavigation),
          randomiseQuestions: Boolean(e.randomiseQuestions),
          randomiseOptions: Boolean(e.randomiseOptions),
          autoSubmitOnTimeout: Boolean(e.autoSubmitOnTimeout),
          allowLateEntry: Boolean(e.allowLateEntry),
          lateEntryGraceMinutes: Number(e.lateEntryGraceMinutes ?? 0),
          resultPublishAt: toDateTimeLocal(e.resultPublishAt),
          firstPrizeAmountInr: Number(e.firstPrizeAmountInr ?? 0),
          secondPrizeAmountInr: Number(e.secondPrizeAmountInr ?? 0),
          scholarshipDescription: e.scholarshipDescription ?? '',
          scholarshipEligibility: e.scholarshipEligibility ?? '',
          winnerVerificationReqs: e.winnerVerificationReqs ?? '',
          distributionDeadlineAt: toDateTimeLocal(e.distributionDeadlineAt),
          tieBreakingRules: e.tieBreakingRules ?? '',
          prizePoolFundedConfirmed: Boolean(e.prizePoolFundedConfirmed),
          requireFullscreen: Boolean(e.requireFullscreen),
          detectTabSwitch: Boolean(e.detectTabSwitch),
          detectWindowBlur: Boolean(e.detectWindowBlur),
          blockCopyPaste: Boolean(e.blockCopyPaste),
          blockRightClick: Boolean(e.blockRightClick),
          warningLimit: Number(e.warningLimit ?? 3),
          maxViolationsBeforeAutoEnd: Number(e.maxViolationsBeforeAutoEnd ?? 5),
          preventMultipleDevices: Boolean(e.preventMultipleDevices),
          leaderboardVisibility: e.leaderboardVisibility ?? 'WINNERS_ONLY',
          showSolutionsOnResult: Boolean(e.showSolutionsOnResult),
        });
        setHydratedEdit(true);
      }
      return e;
    },
    enabled: isEditing,
  });

  const categories = taxonomyQuery.data ?? [];
  const selectedCategory = categories.find((c) => c.id === form.categoryId);
  const subjects = selectedCategory?.subjects ?? [];
  const selectedSubject = subjects.find((s) => s.id === form.subjectId);
  const topics = selectedSubject?.topics ?? [];

  const createCategoryMut = useMutation({
    mutationFn: (name: string) => scholarshipExamsService.createCategory({ name }),
    onSuccess: (created) => {
      toast.success(`Category "${created.name}" created.`);
      setNewCategoryName('');
      setForm((f) => ({ ...f, categoryId: created.id, subjectId: '', topicId: '' }));
      void queryClient.invalidateQueries({ queryKey: ['admin-scholarship-taxonomy'] });
    },
    onError: (err) => toast.error(err instanceof ApiClientError ? err.message : 'Failed to create category'),
  });

  const createSubjectMut = useMutation({
    mutationFn: (name: string) =>
      scholarshipExamsService.createSubject({ categoryId: form.categoryId, name }),
    onSuccess: (created) => {
      toast.success(`Subject "${created.name}" created.`);
      setNewSubjectName('');
      setForm((f) => ({ ...f, subjectId: created.id, topicId: '' }));
      void queryClient.invalidateQueries({ queryKey: ['admin-scholarship-taxonomy'] });
    },
    onError: (err) => toast.error(err instanceof ApiClientError ? err.message : 'Failed to create subject'),
  });

  const createTopicMut = useMutation({
    mutationFn: (name: string) =>
      scholarshipExamsService.createTopic({ subjectId: form.subjectId, name }),
    onSuccess: (created) => {
      toast.success(`Topic "${created.name}" created.`);
      setNewTopicName('');
      setForm((f) => ({ ...f, topicId: created.id }));
      void queryClient.invalidateQueries({ queryKey: ['admin-scholarship-taxonomy'] });
    },
    onError: (err) => toast.error(err instanceof ApiClientError ? err.message : 'Failed to create topic'),
  });

  const createExamMut = useMutation({
    mutationFn: async () => {
      const payload = {
        title: form.title,
        description: form.description,
        categoryId: form.categoryId,
        subjectId: form.subjectId || null,
        topicId: form.topicId || null,
        difficultyLevel: form.difficultyLevel,
        instructions: form.instructions,
        bannerImageUrl: form.bannerImageUrl || null,
        language: form.language,
        organisingAuthority: form.organisingAuthority,
        termsAndConditions: form.termsAndConditions || null,
        openToAllStudents: form.openToAllStudents,
        eligibleEducationLevels: form.eligibleEducationLevels.split(',').map((s) => s.trim()).filter(Boolean),
        eligibleStreams: form.eligibleStreams.split(',').map((s) => s.trim()).filter(Boolean),
        eligibleStates: form.eligibleStates.split(',').map((s) => s.trim()).filter(Boolean),
        minAge: form.minAge ? Number(form.minAge) : null,
        maxAge: form.maxAge ? Number(form.maxAge) : null,
        requireVerifiedEmail: form.requireVerifiedEmail,
        requireVerifiedMobile: form.requireVerifiedMobile,
        requireCompleteProfile: form.requireCompleteProfile,
        maxParticipants: form.maxParticipants ? Number(form.maxParticipants) : null,
        registrationOpenAt: form.registrationOpenAt ? new Date(form.registrationOpenAt).toISOString() : null,
        registrationCloseAt: form.registrationCloseAt ? new Date(form.registrationCloseAt).toISOString() : null,
        examStartAt: new Date(form.examStartAt).toISOString(),
        examEndAt: new Date(form.examEndAt).toISOString(),
        durationMinutes: Number(form.durationMinutes),
        passingMarks: Number(form.passingMarks),
        maxAttemptsPerUser: Number(form.maxAttemptsPerUser),
        negativeMarkingEnabled: form.negativeMarkingEnabled,
        negativeMarksPerWrong: Number(form.negativeMarksPerWrong),
        marksPerCorrect: Number(form.marksPerCorrect),
        allowPrevNavigation: form.allowPrevNavigation,
        randomiseQuestions: form.randomiseQuestions,
        randomiseOptions: form.randomiseOptions,
        autoSubmitOnTimeout: form.autoSubmitOnTimeout,
        allowLateEntry: form.allowLateEntry,
        lateEntryGraceMinutes: Number(form.lateEntryGraceMinutes),
        resultPublishAt: form.resultPublishAt ? new Date(form.resultPublishAt).toISOString() : null,
        firstPrizeAmountInr: Number(form.firstPrizeAmountInr),
        secondPrizeAmountInr: Number(form.secondPrizeAmountInr),
        scholarshipDescription: form.scholarshipDescription,
        scholarshipEligibility: form.scholarshipEligibility,
        winnerVerificationReqs: form.winnerVerificationReqs,
        distributionDeadlineAt: form.distributionDeadlineAt
          ? new Date(form.distributionDeadlineAt).toISOString()
          : null,
        tieBreakingRules: form.tieBreakingRules,
        prizePoolFundedConfirmed: form.prizePoolFundedConfirmed,
        requireFullscreen: form.requireFullscreen,
        detectTabSwitch: form.detectTabSwitch,
        detectWindowBlur: form.detectWindowBlur,
        blockCopyPaste: form.blockCopyPaste,
        blockRightClick: form.blockRightClick,
        warningLimit: Number(form.warningLimit),
        maxViolationsBeforeAutoEnd: Number(form.maxViolationsBeforeAutoEnd),
        preventMultipleDevices: form.preventMultipleDevices,
        leaderboardVisibility: form.leaderboardVisibility,
        showSolutionsOnResult: form.showSolutionsOnResult,
      };
      return isEditing && editId
        ? scholarshipExamsService.updateExam(editId, payload)
        : scholarshipExamsService.createExam(payload);
    },
    onSuccess: (saved) => {
      void queryClient.invalidateQueries({ queryKey: ['admin-scholarship-exams'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-scholarship-stats'] });
      if (isEditing) {
        toast.success('Scholarship exam updated successfully!');
        router.push(`/admin/scholarship-exams/${saved.id}`);
      } else {
        toast.success('Exam draft created! Now add questions using the Question Builder.');
        router.push(`/admin/scholarship-exams/${saved.id}?tab=questions`);
      }
    },
    onError: (err) => {
      toast.error(err instanceof ApiClientError ? err.message : `Failed to ${isEditing ? 'update' : 'create'} exam.`);
    },
  });

  const totalPool = Number(form.firstPrizeAmountInr || 0) + Number(form.secondPrizeAmountInr || 0);
  const [attemptedSteps, setAttemptedSteps] = useState<Record<number, boolean>>({});
  const [nowTs, setNowTs] = useState<number>(() => Date.now());

  useEffect(() => {
    const t = setInterval(() => setNowTs(Date.now()), 30_000);
    return () => clearInterval(t);
  }, []);

  const getMinNowLocal = () => {
    const d = new Date(nowTs - 60_000);
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  };
  const nowLocalMin = getMinNowLocal();

  const getStepErrors = (idx: number): Record<string, string> => {
    const errs: Record<string, string> = {};
    const nowMs = nowTs - 2 * 60_000; // 2-minute tolerance

    if (idx === 0) {
      if (form.title.trim().length < 3) errs.title = 'Exam title must be at least 3 characters.';
      else if (form.title.trim().length > 200) errs.title = 'Exam title cannot exceed 200 characters.';
      if (form.description.trim().length < 10) errs.description = 'Description must be at least 10 characters.';
      if (!form.categoryId) errs.categoryId = 'Please select or create an exam category.';
      if (form.language.trim().length < 2) errs.language = 'Exam language is required.';
      if (form.organisingAuthority.trim().length < 2) errs.organisingAuthority = 'Organising authority is required.';
      if (form.instructions.trim().length < 10) errs.instructions = 'Instructions must be at least 10 characters.';
    }

    if (idx === 1) {
      if (form.maxParticipants !== '') {
        const mp = Number(form.maxParticipants);
        if (!Number.isInteger(mp) || mp < 1 || mp > 1_000_000) {
          errs.maxParticipants = 'Max participants must be a whole number between 1 and 1,000,000.';
        }
      }
      if (!form.registrationOpenAt) {
        errs.registrationOpenAt = 'Registration opening date & time is required.';
      } else {
        const openMs = new Date(form.registrationOpenAt).getTime();
        if (Number.isNaN(openMs)) errs.registrationOpenAt = 'Invalid registration opening date.';
        else if (!isEditing && openMs < nowMs) errs.registrationOpenAt = 'Registration opening date cannot be in the past.';
      }
      if (!form.registrationCloseAt) {
        errs.registrationCloseAt = 'Registration closing date & time is required.';
      } else {
        const closeMs = new Date(form.registrationCloseAt).getTime();
        if (Number.isNaN(closeMs)) {
          errs.registrationCloseAt = 'Invalid registration closing date.';
        } else {
          if (!isEditing && closeMs < nowMs) errs.registrationCloseAt = 'Registration closing date cannot be in the past.';
          if (form.registrationOpenAt && closeMs <= new Date(form.registrationOpenAt).getTime()) {
            errs.registrationCloseAt = 'Registration closing time must be after opening time.';
          }
          if (form.examEndAt && closeMs > new Date(form.examEndAt).getTime()) {
            errs.registrationCloseAt = 'Registration cannot close after the exam ends.';
          }
        }
      }
    }

    if (idx === 2) {
      const startMs = form.examStartAt ? new Date(form.examStartAt).getTime() : NaN;
      const endMs = form.examEndAt ? new Date(form.examEndAt).getTime() : NaN;
      if (!form.examStartAt || Number.isNaN(startMs)) {
        errs.examStartAt = 'Valid exam start date & time is required.';
      } else {
        if (!isEditing && startMs < nowMs) errs.examStartAt = 'Exam start date & time cannot be in the past.';
        if (form.registrationOpenAt && startMs < new Date(form.registrationOpenAt).getTime()) {
          errs.examStartAt = 'Exam cannot start before registration opens.';
        }
      }
      if (!form.examEndAt || Number.isNaN(endMs)) {
        errs.examEndAt = 'Valid exam end date & time is required.';
      } else if (!Number.isNaN(startMs) && endMs <= startMs) {
        errs.examEndAt = 'Exam end time must be after exam start time.';
      }

      const dur = Number(form.durationMinutes);
      if (!Number.isInteger(dur) || dur < 1 || dur > 600) {
        errs.durationMinutes = 'Duration must be a whole number between 1 and 600 minutes.';
      } else if (!Number.isNaN(startMs) && !Number.isNaN(endMs) && endMs > startMs) {
        const windowMins = (endMs - startMs) / 60_000;
        if (dur > windowMins) {
          errs.durationMinutes = `Duration (${dur} min) cannot exceed the scheduled exam window (${Math.floor(windowMins)} min).`;
        }
      }

      if (form.resultPublishAt) {
        const resMs = new Date(form.resultPublishAt).getTime();
        if (Number.isNaN(resMs)) {
          errs.resultPublishAt = 'Invalid result publish date.';
        } else if (resMs < nowMs) {
          errs.resultPublishAt = 'Result publish date cannot be in the past.';
        } else if (!Number.isNaN(endMs) && resMs < endMs) {
          errs.resultPublishAt = 'Result publish date must be on or after the exam end time.';
        }
      }

      if (!Number.isFinite(form.marksPerCorrect) || form.marksPerCorrect < 0.25) {
        errs.marksPerCorrect = 'Marks per correct answer must be at least 0.25.';
      }
      if (!Number.isFinite(form.passingMarks) || form.passingMarks < 0) {
        errs.passingMarks = 'Passing marks cannot be negative.';
      }
      if (form.negativeMarkingEnabled) {
        if (!Number.isFinite(form.negativeMarksPerWrong) || form.negativeMarksPerWrong <= 0) {
          errs.negativeMarksPerWrong = 'Negative marks must be greater than 0 when negative marking is enabled.';
        } else if (form.negativeMarksPerWrong > form.marksPerCorrect) {
          errs.negativeMarksPerWrong = 'Negative marks cannot exceed marks per correct answer.';
        }
      }
      if (form.allowLateEntry) {
        const grace = Number(form.lateEntryGraceMinutes);
        if (!Number.isInteger(grace) || grace < 1 || grace > 180) {
          errs.lateEntryGraceMinutes = 'Grace period must be between 1 and 180 minutes.';
        } else if (grace >= dur) {
          errs.lateEntryGraceMinutes = 'Grace period must be shorter than the exam duration.';
        }
      }
    }

    if (idx === 4) {
      const first = Number(form.firstPrizeAmountInr);
      const second = Number(form.secondPrizeAmountInr);
      if (!Number.isFinite(first) || first < 0) {
        errs.firstPrizeAmountInr = 'First place prize must be 0 or greater.';
      }
      if (!Number.isFinite(second) || second < 0) {
        errs.secondPrizeAmountInr = 'Second place prize must be 0 or greater.';
      }
      if (second > 0 && first < second) {
        errs.secondPrizeAmountInr = 'First-place prize cannot be lower than second-place prize.';
      }
      if (totalPool > 0 && form.tieBreakingRules.trim().length < 10) {
        errs.tieBreakingRules = 'Provide clear tie-breaking rules (min 10 characters) for prize-bearing exams.';
      }
      if (form.distributionDeadlineAt) {
        const distMs = new Date(form.distributionDeadlineAt).getTime();
        if (Number.isNaN(distMs)) {
          errs.distributionDeadlineAt = 'Invalid distribution deadline date.';
        } else if (distMs < nowMs) {
          errs.distributionDeadlineAt = 'Distribution deadline cannot be in the past.';
        } else if (form.examEndAt && distMs < new Date(form.examEndAt).getTime()) {
          errs.distributionDeadlineAt = 'Distribution deadline must be on or after the exam end time.';
        }
      }
    }

    if (idx === 5) {
      const warn = Number(form.warningLimit);
      const autoEnd = Number(form.maxViolationsBeforeAutoEnd);
      if (!Number.isInteger(warn) || warn < 1 || warn > 20) {
        errs.warningLimit = 'Warning limit must be between 1 and 20.';
      }
      if (!Number.isInteger(autoEnd) || autoEnd < 1 || autoEnd > 50) {
        errs.maxViolationsBeforeAutoEnd = 'Auto-end violations must be between 1 and 50.';
      } else if (autoEnd < warn) {
        errs.maxViolationsBeforeAutoEnd = 'Auto-end threshold cannot be lower than the warning limit.';
      }
    }

    return errs;
  };

  const currentErrors = getStepErrors(step);
  const currentErrorList = Object.values(currentErrors);
  const isCurrentStepValid = currentErrorList.length === 0;
  const allStepsValid = [0, 1, 2, 3, 4, 5].every(
    (s) => Object.keys(getStepErrors(s)).length === 0,
  );

  const handleNext = () => {
    setAttemptedSteps((p) => ({ ...p, [step]: true }));
    if (!isCurrentStepValid) {
      toast.error(currentErrorList[0] || 'Please fix the highlighted errors before continuing.');
      return;
    }
    setStep((s) => Math.min(STEPS.length - 1, s + 1));
  };

  const handleStepperClick = (targetIdx: number) => {
    if (targetIdx <= step) {
      setStep(targetIdx);
      return;
    }
    for (let i = 0; i < targetIdx; i += 1) {
      const errs = getStepErrors(i);
      const msgs = Object.values(errs);
      if (msgs.length > 0) {
        setAttemptedSteps((p) => ({ ...p, [i]: true }));
        setStep(i);
        toast.error(`Fix Step ${i + 1} (${STEPS[i]}): ${msgs[0]}`);
        return;
      }
    }
    setStep(targetIdx);
  };

  const showErr = (field: string) =>
    (attemptedSteps[step] || Boolean(currentErrors[field])) && currentErrors[field] ? (
      <p className="text-[11px] font-medium text-rose-600 mt-1">{currentErrors[field]}</p>
    ) : null;

  return (
    <div className="space-y-5 max-w-5xl">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link href="/admin/scholarship-exams">
            <Button size="sm" variant="outline">
              <ArrowLeft className="h-4 w-4" />
              Back
            </Button>
          </Link>
          <div>
            <h1 className="text-xl font-extrabold text-[var(--color-text)]">
              {isEditing ? 'Edit Scholarship Exam' : 'Create Scholarship Exam'}
            </h1>
            <p className="text-xs text-[var(--color-text-secondary)]">
              7-step wizard • Times displayed in Asia/Kolkata (IST)
            </p>
          </div>
        </div>
      </div>

      {/* Stepper */}
      <div className="flex flex-wrap gap-2">
        {STEPS.map((label, idx) => {
          const stepHasErrors = Object.keys(getStepErrors(idx)).length > 0;
          return (
            <button
              key={label}
              type="button"
              onClick={() => handleStepperClick(idx)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                step === idx
                  ? 'bg-[var(--color-primary)] text-white shadow-xs'
                  : attemptedSteps[idx] && stepHasErrors
                    ? 'bg-rose-50 text-rose-700 border border-rose-300'
                    : idx < step && !stepHasErrors
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-white text-[var(--color-text-secondary)] border border-[var(--color-border)]'
              }`}
            >
              {idx + 1}. {label}
            </button>
          );
        })}
      </div>

      <Card className="p-6 space-y-5">
        {currentErrorList.length > 0 && (attemptedSteps[step] || step === 1 || step === 2 || step === 4 || step === 5) && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800 space-y-1">
            <p className="font-bold flex items-center gap-1.5">
              <AlertCircle className="h-4 w-4 shrink-0" />
              Please fix the following before moving forward:
            </p>
            <ul className="list-disc pl-5 space-y-0.5">
              {currentErrorList.map((msg) => (
                <li key={msg}>{msg}</li>
              ))}
            </ul>
          </div>
        )}
        {step === 0 && (
          <div className="space-y-4">
            <h2 className="text-base font-bold text-[var(--color-text)]">Step 1: Basic Exam Information</h2>
            <div>
              <label className="block text-xs font-semibold mb-1">Exam Title *</label>
              <Input
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                placeholder="e.g., National Quantitative Aptitude Scholarship 2027"
              />
              {showErr('title')}
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Description *</label>
              <textarea
                rows={3}
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                className="w-full rounded-md border border-[var(--color-border-strong)] p-2.5 text-sm"
                placeholder="Describe what this scholarship examination covers..."
              />
              {showErr('description')}
            </div>
            <div className="grid sm:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold">Category *</label>
                <Select
                  value={form.categoryId}
                  onChange={(e) => setForm((f) => ({ ...f, categoryId: e.target.value, subjectId: '', topicId: '' }))}
                >
                  <option value="">Select Category</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </Select>
                <div className="flex gap-1.5">
                  <Input
                    value={newCategoryName}
                    onChange={(e) => setNewCategoryName(e.target.value)}
                    placeholder="Add new category"
                    className="h-8 text-xs"
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={!newCategoryName.trim() || createCategoryMut.isPending}
                    onClick={() => createCategoryMut.mutate(newCategoryName.trim())}
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold">Subject (optional)</label>
                <Select
                  value={form.subjectId}
                  disabled={!form.categoryId}
                  onChange={(e) => setForm((f) => ({ ...f, subjectId: e.target.value, topicId: '' }))}
                >
                  <option value="">Select Subject</option>
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </Select>
                {form.categoryId && (
                  <div className="flex gap-1.5">
                    <Input
                      value={newSubjectName}
                      onChange={(e) => setNewSubjectName(e.target.value)}
                      placeholder="Add new subject"
                      className="h-8 text-xs"
                    />
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={!newSubjectName.trim() || createSubjectMut.isPending}
                      onClick={() => createSubjectMut.mutate(newSubjectName.trim())}
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold">Topic (optional)</label>
                <Select
                  value={form.topicId}
                  disabled={!form.subjectId}
                  onChange={(e) => setForm((f) => ({ ...f, topicId: e.target.value }))}
                >
                  <option value="">Select Topic</option>
                  {topics.map((t) => (
                    <option key={t.id} value={t.id}>{t.name}</option>
                  ))}
                </Select>
                {form.subjectId && (
                  <div className="flex gap-1.5">
                    <Input
                      value={newTopicName}
                      onChange={(e) => setNewTopicName(e.target.value)}
                      placeholder="Add new topic"
                      className="h-8 text-xs"
                    />
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={!newTopicName.trim() || createTopicMut.isPending}
                      onClick={() => createTopicMut.mutate(newTopicName.trim())}
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                )}
              </div>
            </div>

            <div className="grid sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1">Difficulty Level</label>
                <Select
                  value={form.difficultyLevel}
                  onChange={(e) => setForm((f) => ({ ...f, difficultyLevel: e.target.value as ScholarshipDifficultyLevel }))}
                >
                  <option value="EASY">Easy</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="HARD">Hard</option>
                  <option value="EXPERT">Expert</option>
                </Select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Language</label>
                <Input value={form.language} onChange={(e) => setForm((f) => ({ ...f, language: e.target.value }))} />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Organising Authority</label>
                <Input
                  value={form.organisingAuthority}
                  onChange={(e) => setForm((f) => ({ ...f, organisingAuthority: e.target.value }))}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Exam Instructions *</label>
              <textarea
                rows={3}
                value={form.instructions}
                onChange={(e) => setForm((f) => ({ ...f, instructions: e.target.value }))}
                className="w-full rounded-md border border-[var(--color-border-strong)] p-2.5 text-sm"
              />
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-4">
            <h2 className="text-base font-bold text-[var(--color-text)]">Step 2: Eligibility & Free Registration</h2>
            <p className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
              All scholarship examinations are completely free for eligible students — no subscription package or entry fee is required.
            </p>
            <div className="grid sm:grid-cols-2 gap-3 text-sm">
              {[
                { key: 'openToAllStudents', label: 'Open to all registered eligible students' },
                { key: 'requireVerifiedEmail', label: 'Require verified email address' },
                { key: 'requireVerifiedMobile', label: 'Require verified mobile number' },
                { key: 'requireCompleteProfile', label: 'Require ≥80% completed student profile' },
              ].map((item) => (
                <label key={item.key} className="flex items-center gap-2 p-2.5 border rounded-lg cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(form[item.key as keyof typeof form])}
                    onChange={(e) => setForm((f) => ({ ...f, [item.key]: e.target.checked }))}
                  />
                  <span>{item.label}</span>
                </label>
              ))}
            </div>
            <div className="grid sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1">Max Participants (optional)</label>
                <Input
                  type="number"
                  value={form.maxParticipants}
                  onChange={(e) => setForm((f) => ({ ...f, maxParticipants: e.target.value }))}
                  placeholder="Unlimited"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Registration Opens (IST) *</label>
                <Input
                  type="datetime-local"
                  min={nowLocalMin}
                  max={form.registrationCloseAt || undefined}
                  value={form.registrationOpenAt}
                  onChange={(e) => setForm((f) => ({ ...f, registrationOpenAt: e.target.value }))}
                />
                {showErr('registrationOpenAt')}
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Registration Closes (IST) *</label>
                <Input
                  type="datetime-local"
                  min={form.registrationOpenAt || nowLocalMin}
                  max={form.examEndAt || undefined}
                  value={form.registrationCloseAt}
                  onChange={(e) => setForm((f) => ({ ...f, registrationCloseAt: e.target.value }))}
                />
                {showErr('registrationCloseAt')}
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <h2 className="text-base font-bold text-[var(--color-text)]">Step 3: Schedule & Marking Scheme</h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1">Exam Start (IST) *</label>
                <Input
                  type="datetime-local"
                  min={form.registrationOpenAt || nowLocalMin}
                  max={form.examEndAt || undefined}
                  value={form.examStartAt}
                  onChange={(e) => setForm((f) => ({ ...f, examStartAt: e.target.value }))}
                />
                {showErr('examStartAt')}
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Exam End (IST) *</label>
                <Input
                  type="datetime-local"
                  min={form.examStartAt || nowLocalMin}
                  value={form.examEndAt}
                  onChange={(e) => setForm((f) => ({ ...f, examEndAt: e.target.value }))}
                />
                {showErr('examEndAt')}
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Duration (minutes) *</label>
                <Input
                  type="number"
                  min={1}
                  max={600}
                  value={form.durationMinutes}
                  onChange={(e) => setForm((f) => ({ ...f, durationMinutes: Number(e.target.value) }))}
                />
                {showErr('durationMinutes')}
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Result Publish Date (IST)</label>
                <Input
                  type="datetime-local"
                  min={form.examEndAt || nowLocalMin}
                  value={form.resultPublishAt}
                  onChange={(e) => setForm((f) => ({ ...f, resultPublishAt: e.target.value }))}
                />
                {showErr('resultPublishAt')}
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Marks per Correct Answer</label>
                <Input
                  type="number"
                  step="0.25"
                  value={form.marksPerCorrect}
                  onChange={(e) => setForm((f) => ({ ...f, marksPerCorrect: Number(e.target.value) }))}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Passing Marks</label>
                <Input
                  type="number"
                  step="0.5"
                  value={form.passingMarks}
                  onChange={(e) => setForm((f) => ({ ...f, passingMarks: Number(e.target.value) }))}
                />
              </div>
            </div>
            <div className="grid sm:grid-cols-2 gap-3 text-sm">
              {[
                { key: 'negativeMarkingEnabled', label: 'Enable negative marking' },
                { key: 'allowPrevNavigation', label: 'Allow previous question navigation' },
                { key: 'randomiseQuestions', label: 'Randomise question order per student' },
                { key: 'randomiseOptions', label: 'Randomise answer options per student' },
                { key: 'autoSubmitOnTimeout', label: 'Auto-submit when server timer expires' },
                { key: 'allowLateEntry', label: 'Allow late entry with grace period' },
              ].map((item) => (
                <label key={item.key} className="flex items-center gap-2 p-2.5 border rounded-lg cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(form[item.key as keyof typeof form])}
                    onChange={(e) => setForm((f) => ({ ...f, [item.key]: e.target.checked }))}
                  />
                  <span>{item.label}</span>
                </label>
              ))}
            </div>
            {form.negativeMarkingEnabled && (
              <div className="max-w-xs">
                <label className="block text-xs font-semibold mb-1">Negative Marks per Wrong Answer</label>
                <Input
                  type="number"
                  step="0.25"
                  min={0}
                  value={form.negativeMarksPerWrong}
                  onChange={(e) => setForm((f) => ({ ...f, negativeMarksPerWrong: Number(e.target.value) }))}
                />
              </div>
            )}
          </div>
        )}

        {step === 3 && (
          <div className="space-y-3">
            <h2 className="text-base font-bold text-[var(--color-text)]">Step 4: Question Builder</h2>
            <div className="rounded-xl border border-indigo-200 bg-indigo-50/60 p-4 text-sm text-indigo-900 space-y-2">
              <p className="font-semibold">Questions are added right after saving the exam draft.</p>
              <p className="text-xs leading-relaxed">
                On the next screen, you can manually add all 8 question types (MCQ Single, Multiple Select, True/False, Numerical, Short Answer, Descriptive, Image-based, Passage-based), import questions from Excel with preview, or generate draft questions using Gemini AI for administrator approval.
              </p>
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-4">
            <h2 className="text-base font-bold text-[var(--color-text)] flex items-center gap-2">
              <Award className="h-4 w-4 text-amber-600" />
              Step 5: Scholarship Prize Configuration (INR)
            </h2>
            <div className="grid sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1">First Place Prize (₹)</label>
                <Input
                  type="number"
                  min={0}
                  value={form.firstPrizeAmountInr}
                  onChange={(e) => setForm((f) => ({ ...f, firstPrizeAmountInr: Number(e.target.value) }))}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Second Place Prize (₹)</label>
                <Input
                  type="number"
                  min={0}
                  value={form.secondPrizeAmountInr}
                  onChange={(e) => setForm((f) => ({ ...f, secondPrizeAmountInr: Number(e.target.value) }))}
                />
              </div>
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 flex flex-col justify-center">
                <span className="text-[11px] font-semibold text-amber-800">Total Scholarship Pool</span>
                <span className="text-xl font-extrabold text-amber-900 tabular-nums">
                  {formatINR(totalPool)}
                </span>
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Tie-Breaking Rules</label>
              <textarea
                rows={2}
                value={form.tieBreakingRules}
                onChange={(e) => setForm((f) => ({ ...f, tieBreakingRules: e.target.value }))}
                className="w-full rounded-md border border-[var(--color-border-strong)] p-2.5 text-sm"
              />
            </div>
            <label className="flex items-start gap-2.5 p-3 rounded-lg border border-amber-200 bg-amber-50/70 text-xs text-amber-950 cursor-pointer">
              <input
                type="checkbox"
                checked={form.prizePoolFundedConfirmed}
                onChange={(e) => setForm((f) => ({ ...f, prizePoolFundedConfirmed: e.target.checked }))}
                className="mt-0.5"
              />
              <span>
                I confirm that the scholarship prize pool of <strong>{formatINR(totalPool)}</strong> is funded and approved for distribution to verified winners. (Required before publishing.)
              </span>
            </label>
          </div>
        )}

        {step === 5 && (
          <div className="space-y-4">
            <h2 className="text-base font-bold text-[var(--color-text)] flex items-center gap-2">
              <Shield className="h-4 w-4 text-[var(--color-primary)]" />
              Step 6: Examination Security & Integrity Controls
            </h2>
            <div className="grid sm:grid-cols-2 gap-3 text-sm">
              {[
                { key: 'requireFullscreen', label: 'Require fullscreen examination mode' },
                { key: 'detectTabSwitch', label: 'Detect tab switches' },
                { key: 'detectWindowBlur', label: 'Detect browser focus loss' },
                { key: 'blockCopyPaste', label: 'Restrict copy & paste' },
                { key: 'blockRightClick', label: 'Restrict right-click context menu' },
                { key: 'preventMultipleDevices', label: 'Prevent multiple-device sessions' },
              ].map((item) => (
                <label key={item.key} className="flex items-center gap-2 p-2.5 border rounded-lg cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(form[item.key as keyof typeof form])}
                    onChange={(e) => setForm((f) => ({ ...f, [item.key]: e.target.checked }))}
                  />
                  <span>{item.label}</span>
                </label>
              ))}
            </div>
            <div className="grid sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1">Warning Limit</label>
                <Input
                  type="number"
                  min={1}
                  value={form.warningLimit}
                  onChange={(e) => setForm((f) => ({ ...f, warningLimit: Number(e.target.value) }))}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Auto-End After Violations</label>
                <Input
                  type="number"
                  min={1}
                  value={form.maxViolationsBeforeAutoEnd}
                  onChange={(e) => setForm((f) => ({ ...f, maxViolationsBeforeAutoEnd: Number(e.target.value) }))}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Leaderboard Visibility</label>
                <Select
                  value={form.leaderboardVisibility}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      leaderboardVisibility: e.target.value as 'WINNERS_ONLY' | 'FULL_LEADERBOARD' | 'HIDDEN',
                    }))
                  }
                >
                  <option value="WINNERS_ONLY">Winners Only (Rank 1 & 2)</option>
                  <option value="FULL_LEADERBOARD">Full Privacy-Safe Leaderboard</option>
                  <option value="HIDDEN">Hidden</option>
                </Select>
              </div>
            </div>
          </div>
        )}

        {step === 6 && (
          <div className="space-y-4">
            <h2 className="text-base font-bold text-[var(--color-text)] flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              Step 7: Preview & Save Exam Draft
            </h2>
            <div className="grid sm:grid-cols-2 gap-4 text-sm">
              <div className="p-4 rounded-xl border bg-slate-50 space-y-1">
                <p className="font-bold text-[var(--color-text)]">{form.title || 'Untitled Exam'}</p>
                <p className="text-xs text-[var(--color-text-secondary)]">
                  Category: {selectedCategory?.name ?? 'Not selected'}
                </p>
                <p className="text-xs text-[var(--color-text-secondary)]">
                  Difficulty: {form.difficultyLevel} • Duration: {form.durationMinutes} min
                </p>
              </div>
              <div className="p-4 rounded-xl border border-amber-200 bg-amber-50 space-y-1">
                <p className="text-xs font-semibold text-amber-800">Scholarship Pool</p>
                <p className="text-lg font-extrabold text-amber-950">{formatINR(totalPool)}</p>
                <p className="text-xs text-amber-800">
                  1st Place: {formatINR(form.firstPrizeAmountInr)} • 2nd Place: {formatINR(form.secondPrizeAmountInr)}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Navigation Footer */}
        <div className="flex items-center justify-between pt-4 border-t border-[var(--color-border)]">
          <Button
            type="button"
            variant="outline"
            disabled={step === 0}
            onClick={() => setStep((s) => Math.max(0, s - 1))}
          >
            <ArrowLeft className="h-4 w-4" />
            Previous
          </Button>
          {step < STEPS.length - 1 ? (
            <Button
              type="button"
              disabled={!isCurrentStepValid}
              onClick={handleNext}
            >
              Next
              <ArrowRight className="h-4 w-4" />
            </Button>
          ) : (
            <Button
              type="button"
              loading={createExamMut.isPending}
              disabled={!allStepsValid}
              onClick={() => createExamMut.mutate()}
            >
              {isEditing ? 'Save Changes' : 'Save Draft & Add Questions'}
              <ArrowRight className="h-4 w-4" />
            </Button>
          )}
        </div>
      </Card>
    </div>
  );
}

export default function NewScholarshipExamPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-slate-500">Loading exam wizard...</div>}>
      <NewScholarshipExamInner />
    </Suspense>
  );
}
