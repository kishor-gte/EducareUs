'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import { useRouter, useSearchParams } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  Edit3,
  Plus,
  Save,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { Badge, Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ErrorState, Skeleton } from '@/components/ui/states';
import { ApiClientError } from '@/lib/api-client';
import { useAuth } from '@/providers/auth-provider';
import {
  studentService,
  type StudentEducationRecord,
  type StudentExaminationRecord,
} from '@/services/student.service';
import type {
  AcademicRecordStatus,
  GradingScaleType,
  StudentExamQualificationStatus,
} from '@/types/api';

const STEPS = [
  { id: 1, key: 'basic_info', title: 'Personal & Contact', short: 'Personal' },
  { id: 2, key: 'location', title: 'Location & Domicile', short: 'Location' },
  {
    id: 3,
    key: 'current_education',
    title: 'Current Education',
    short: 'Current Edu',
  },
  {
    id: 4,
    key: 'academic_history',
    title: 'Academic History',
    short: 'Academics',
  },
  {
    id: 5,
    key: 'examination_records',
    title: 'Examination Records',
    short: 'Exams',
  },
  {
    id: 6,
    key: 'education_preferences',
    title: 'Education Preferences',
    short: 'Preferences',
  },
  { id: 7, key: 'review', title: 'Review & Complete', short: 'Review' },
] as const;

const SECTION_PARAM_TO_STEP: Record<string, number> = {
  personal: 1,
  basic_info: 1,
  location: 2,
  education: 3,
  current_education: 3,
  academic: 4,
  academic_history: 4,
  examinations: 5,
  examination_records: 5,
  preferences: 6,
  education_preferences: 6,
  review: 7,
};

function FieldLabel({
  htmlFor,
  label,
  required,
  optional,
}: {
  htmlFor?: string;
  label: string;
  required?: boolean;
  optional?: boolean;
}) {
  return (
    <label
      htmlFor={htmlFor}
      className="block text-xs font-medium text-[var(--color-text)] mb-1"
    >
      {label}
      {required && <span className="text-red-600 ml-0.5">*</span>}
      {optional && (
        <span className="text-[var(--color-text-secondary)] font-normal ml-1">
          (Optional)
        </span>
      )}
    </label>
  );
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} role="alert" className="mt-1 text-xs text-red-600">
      {message}
    </p>
  );
}

const inputBaseClass =
  'w-full h-9 px-3 text-sm rounded-md border bg-[var(--color-surface)] text-[var(--color-text)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/30 disabled:opacity-60 disabled:bg-[var(--color-surface-secondary)]';

export function StudentProfileWizard() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const { user, refreshUser } = useAuth();
  const formContainerRef = useRef<HTMLDivElement>(null);

  const profileQuery = useQuery({
    queryKey: ['student-profile'],
    queryFn: () => studentService.getMyProfile(),
  });
  const completionQuery = useQuery({
    queryKey: ['student-completion'],
    queryFn: () => studentService.getProfileCompletion(),
  });
  const draftQuery = useQuery({
    queryKey: ['student-profile-draft'],
    queryFn: () => studentService.getProfileDraft(),
  });
  const educationListQuery = useQuery({
    queryKey: ['student-education'],
    queryFn: () => studentService.listEducation(),
  });
  const examListQuery = useQuery({
    queryKey: ['student-examinations'],
    queryFn: () => studentService.listExaminations(),
  });
  const prefsQuery = useQuery({
    queryKey: ['student-preferences'],
    queryFn: () => studentService.getPreferences(),
  });

  const countriesQuery = useQuery({
    queryKey: ['master-countries'],
    queryFn: () => studentService.listCountries(),
  });
  const levelsQuery = useQuery({
    queryKey: ['master-education-levels'],
    queryFn: () => studentService.listEducationLevels(),
  });
  const streamsQuery = useQuery({
    queryKey: ['master-streams'],
    queryFn: () => studentService.listStreams(),
  });
  const examsMasterQuery = useQuery({
    queryKey: ['master-examinations'],
    queryFn: () => studentService.listExaminationsMaster(),
  });
  const examCategoriesQuery = useQuery({
    queryKey: ['master-examination-categories'],
    queryFn: () => studentService.listExaminationCategories(),
  });

  const [step, setStep] = useState<number>(1);
  const [stepInitialized, setStepInitialized] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  // Step 1 state
  const [fullName, setFullName] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [gender, setGender] = useState('');
  const [preferredLanguage, setPreferredLanguage] = useState('en');
  const [nationality, setNationality] = useState('Indian');
  const [profileImageUrl, setProfileImageUrl] = useState('');
  const [photoUploading, setPhotoUploading] = useState(false);
  const [photoError, setPhotoError] = useState('');
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);

  // Editable Mobile & Email OTP state
  const [editingMobile, setEditingMobile] = useState(false);
  const [newMobile, setNewMobile] = useState('');
  const [mobileOtpSent, setMobileOtpSent] = useState(false);
  const [mobileOtp, setMobileOtp] = useState('');
  const [mobileError, setMobileError] = useState('');
  const [mobileBusy, setMobileBusy] = useState(false);

  const [editingEmail, setEditingEmail] = useState(false);
  const [newEmail, setNewEmail] = useState('');
  const [emailOtpSent, setEmailOtpSent] = useState(false);
  const [emailOtp, setEmailOtp] = useState('');
  const [emailError, setEmailError] = useState('');
  const [emailBusy, setEmailBusy] = useState(false);

  const maxDob = useMemo(() => {
    const today = new Date();
    const maxDate = new Date(
      today.getFullYear() - 18,
      today.getMonth(),
      today.getDate(),
    );
    const yyyy = maxDate.getFullYear();
    const mm = String(maxDate.getMonth() + 1).padStart(2, '0');
    const dd = String(maxDate.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }, []);

  // Step 2 state
  const [countryId, setCountryId] = useState('');
  const [stateId, setStateId] = useState('');
  const [districtId, setDistrictId] = useState('');
  const [subDistrictId, setSubDistrictId] = useState('');
  const [cityId, setCityId] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [domicileStateId, setDomicileStateId] = useState('');
  const [reservationCategory, setReservationCategory] = useState('');
  const [pwdStatus, setPwdStatus] = useState('NO');

  // Step 3 state
  const [currentEducationLevelId, setCurrentEducationLevelId] = useState('');
  const [highestQualificationId, setHighestQualificationId] = useState('');
  const [currentStreamId, setCurrentStreamId] = useState('');
  const [currentInstitutionName, setCurrentInstitutionName] = useState('');
  const [currentBoardOrUniversity, setCurrentBoardOrUniversity] = useState('');
  const [currentClassYearSemester, setCurrentClassYearSemester] = useState('');
  const [currentAcademicYear, setCurrentAcademicYear] = useState('2026-27');
  const [currentEducationStatus, setCurrentEducationStatus] =
    useState('PURSUING');
  const [expectedCompletionYear, setExpectedCompletionYear] = useState('');

  // Step 4 state
  const [noPreviousAcademicRecords, setNoPreviousAcademicRecords] =
    useState(false);
  const [editingEduId, setEditingEduId] = useState<string | null>(null);
  const [showEduForm, setShowEduForm] = useState(false);
  const [eduLevelId, setEduLevelId] = useState('');
  const [eduInstitution, setEduInstitution] = useState('');
  const [eduBoard, setEduBoard] = useState('');
  const [eduCourse, setEduCourse] = useState('');
  const [eduPassingYear, setEduPassingYear] = useState('');
  const [eduStatus, setEduStatus] = useState<AcademicRecordStatus>('COMPLETED');
  const [eduMarksObtained, setEduMarksObtained] = useState('');
  const [eduMaxMarks, setEduMaxMarks] = useState('');
  const [eduPercentage, setEduPercentage] = useState('');
  const [eduGradingScale, setEduGradingScale] =
    useState<GradingScaleType>('PERCENTAGE');
  const [eduCgpa, setEduCgpa] = useState('');
  const [eduGrade, setEduGrade] = useState('');
  const [eduErrors, setEduErrors] = useState<Record<string, string>>({});

  // Step 5 state
  const [examParticipation, setExamParticipation] = useState<
    'YES' | 'PREPARING' | 'NO'
  >('YES');
  const [noEntranceExamsYet, setNoEntranceExamsYet] = useState(false);
  const [editingExamId, setEditingExamId] = useState<string | null>(null);
  const [showExamForm, setShowExamForm] = useState(false);
  const [examCategoryId, setExamCategoryId] = useState('');
  const [examMasterId, setExamMasterId] = useState('');
  const [customExamName, setCustomExamName] = useState('');
  const [examYear, setExamYear] = useState('');
  const [examSession, setExamSession] = useState('');
  const [examPaper, setExamPaper] = useState('');
  const [examRegNo, setExamRegNo] = useState('');
  const [examParticipationStatus, setExamParticipationStatus] = useState<
    'REGISTERED' | 'APPEARED' | 'AWAITING_RESULT' | 'RESULT_DECLARED'
  >('APPEARED');
  const [examScore, setExamScore] = useState('');
  const [examMaxScore, setExamMaxScore] = useState('');
  const [examPercentile, setExamPercentile] = useState('');
  const [examRank, setExamRank] = useState('');
  const [examStateRank, setExamStateRank] = useState('');
  const [examCategoryRank, setExamCategoryRank] = useState('');
  const [examStatus, setExamStatus] =
    useState<StudentExamQualificationStatus>('APPEARED');
  const [examErrors, setExamErrors] = useState<Record<string, string>>({});

  // Step 6 state
  const [desiredEducationLevelId, setDesiredEducationLevelId] = useState('');
  const [preferredStreamIds, setPreferredStreamIds] = useState<string[]>([]);
  const [preferredStateIds, setPreferredStateIds] = useState<string[]>([]);
  const [preferredCourse, setPreferredCourse] = useState('');
  const [preferredInstitutionType, setPreferredInstitutionType] =
    useState('NO_PREFERENCE');
  const [minAnnualBudget, setMinAnnualBudget] = useState('');
  const [maxAnnualBudget, setMaxAnnualBudget] = useState('');
  const [hostelRequired, setHostelRequired] = useState(false);
  const [scholarshipInterest, setScholarshipInterest] = useState(true);
  const [intendedAdmissionYear, setIntendedAdmissionYear] = useState('2027');
  const [counsellingInterest, setCounsellingInterest] = useState(true);
  const [careerInterests, setCareerInterests] = useState('');

  // Dependent geo queries
  const statesQuery = useQuery({
    queryKey: ['master-states', countryId],
    queryFn: () => studentService.listStates(countryId || undefined),
    enabled: Boolean(countryId),
  });
  const allStatesQuery = useQuery({
    queryKey: ['master-all-states'],
    queryFn: () => studentService.listStates(),
  });
  const districtsQuery = useQuery({
    queryKey: ['master-districts', stateId],
    queryFn: () => studentService.listDistricts(stateId || undefined),
    enabled: Boolean(stateId),
  });
  const subDistrictsQuery = useQuery({
    queryKey: ['master-sub-districts', districtId],
    queryFn: () => studentService.listSubDistricts(districtId || undefined),
    enabled: Boolean(districtId),
  });
  const citiesQuery = useQuery({
    queryKey: ['master-cities', districtId],
    queryFn: () => studentService.listCities(districtId || undefined),
    enabled: Boolean(districtId),
  });
  const qualificationsQuery = useQuery({
    queryKey: ['master-qualifications', currentEducationLevelId],
    queryFn: () =>
      studentService.listQualifications(currentEducationLevelId || undefined),
    enabled: Boolean(currentEducationLevelId),
  });

  // Hydrate form from backend profile + draft + preferences
  useEffect(() => {
    const p = profileQuery.data as Record<string, unknown> | undefined;
    const d = draftQuery.data;
    if (!p) return;

    const u = (p.user as Record<string, unknown> | undefined) ?? {};
    const up = (u.userProfile as Record<string, unknown> | undefined) ?? {};
    const draftData = (d?.data ?? {}) as Record<string, unknown>;

    queueMicrotask(() => {
      setFullName(
        String(
          up.fullName ?? draftData.fullName ?? user?.profile?.fullName ?? '',
        ),
      );
      const rawDob = up.dateOfBirth
        ? String(up.dateOfBirth).slice(0, 10)
        : String(draftData.dateOfBirth ?? '');
      setDateOfBirth(rawDob);
      setGender(String(up.gender ?? draftData.gender ?? ''));
      setPreferredLanguage(
        String(up.preferredLanguage ?? draftData.preferredLanguage ?? 'en'),
      );
      setNationality(String(draftData.nationality ?? 'Indian'));
      setProfileImageUrl(
        String(up.profileImageUrl ?? draftData.profileImageUrl ?? ''),
      );

      setCountryId(String(p.countryId ?? draftData.countryId ?? ''));
      setStateId(String(p.stateId ?? draftData.stateId ?? ''));
      setDistrictId(String(p.districtId ?? draftData.districtId ?? ''));
      setSubDistrictId(String(p.subDistrictId ?? draftData.subDistrictId ?? ''));
      setCityId(String(p.cityId ?? draftData.cityId ?? ''));
      setPostalCode(String(p.postalCode ?? draftData.postalCode ?? ''));
      setDomicileStateId(
        String(p.domicileStateId ?? draftData.domicileStateId ?? ''),
      );
      setReservationCategory(String(draftData.reservationCategory ?? ''));
      setPwdStatus(String(draftData.pwdStatus ?? 'NO'));

      setCurrentEducationLevelId(
        String(
          p.currentEducationLevelId ?? draftData.currentEducationLevelId ?? '',
        ),
      );
      setHighestQualificationId(
        String(
          p.highestQualificationId ?? draftData.highestQualificationId ?? '',
        ),
      );
      setCurrentStreamId(
        String(p.currentStreamId ?? draftData.currentStreamId ?? ''),
      );
      setCurrentInstitutionName(String(draftData.currentInstitutionName ?? ''));
      setCurrentBoardOrUniversity(
        String(draftData.currentBoardOrUniversity ?? ''),
      );
      setCurrentClassYearSemester(
        String(draftData.currentClassYearSemester ?? ''),
      );
      setCurrentAcademicYear(
        String(draftData.currentAcademicYear ?? '2026-27'),
      );
      setCurrentEducationStatus(
        String(draftData.currentEducationStatus ?? 'PURSUING'),
      );
      setExpectedCompletionYear(
        String(draftData.expectedCompletionYear ?? ''),
      );

      if (d) {
        setNoPreviousAcademicRecords(Boolean(d.noPreviousAcademicRecords));
        setNoEntranceExamsYet(Boolean(d.noEntranceExamsYet));
        const savedPart = draftData.examParticipation as
          | 'YES'
          | 'PREPARING'
          | 'NO'
          | undefined;
        if (savedPart) {
          setExamParticipation(savedPart);
        } else if (d.noEntranceExamsYet) {
          setExamParticipation('NO');
        }
        setLastSavedAt(d.lastSavedAt ?? null);
      }
      setHasUnsavedChanges(false);
    });
  }, [profileQuery.data, draftQuery.data, user]);

  useEffect(() => {
    const prefs = prefsQuery.data;
    const draftData = (draftQuery.data?.data ?? {}) as Record<string, unknown>;
    queueMicrotask(() => {
      if (prefs) {
        setDesiredEducationLevelId(prefs.desiredEducationLevelId ?? '');
        setPreferredStreamIds(prefs.preferredStreamIds ?? []);
        setPreferredStateIds(prefs.preferredStateIds ?? []);
        setMinAnnualBudget(
          prefs.minAnnualBudget != null ? String(prefs.minAnnualBudget) : '',
        );
        setMaxAnnualBudget(
          prefs.maxAnnualBudget != null ? String(prefs.maxAnnualBudget) : '',
        );
        setHostelRequired(Boolean(prefs.hostelRequired));
        setScholarshipInterest(Boolean(prefs.scholarshipInterest));
      }
      if (draftData.preferredCourse) {
        setPreferredCourse(String(draftData.preferredCourse));
      }
      if (draftData.preferredInstitutionType) {
        setPreferredInstitutionType(
          String(draftData.preferredInstitutionType),
        );
      }
      if (draftData.intendedAdmissionYear) {
        setIntendedAdmissionYear(String(draftData.intendedAdmissionYear));
      }
      if (draftData.careerInterests) {
        setCareerInterests(String(draftData.careerInterests));
      }
      if (draftData.counsellingInterest !== undefined) {
        setCounsellingInterest(Boolean(draftData.counsellingInterest));
      }
    });
  }, [prefsQuery.data, draftQuery.data]);

  // Determine initial step from URL query, draft, or first incomplete section
  useEffect(() => {
    if (stepInitialized) return;
    const stepParam = searchParams.get('step');
    const sectionParam = searchParams.get('section');
    queueMicrotask(() => {
      if (stepParam && Number(stepParam) >= 1 && Number(stepParam) <= 7) {
        setStep(Number(stepParam));
        setStepInitialized(true);
        return;
      }
      if (sectionParam && SECTION_PARAM_TO_STEP[sectionParam]) {
        setStep(SECTION_PARAM_TO_STEP[sectionParam]);
        setStepInitialized(true);
        return;
      }
      if (completionQuery.data) {
        if (completionQuery.data.completionPercentage === 100) {
          setStep(7);
        } else if (draftQuery.data?.lastStep) {
          setStep(draftQuery.data.lastStep);
        } else if (completionQuery.data.pendingSections.length > 0) {
          const firstPending = completionQuery.data.pendingSections[0];
          setStep(SECTION_PARAM_TO_STEP[firstPending] ?? 1);
        }
        setStepInitialized(true);
      }
    });
  }, [searchParams, completionQuery.data, draftQuery.data, stepInitialized]);

  // Auto-calculate percentage in Step 4 when marks obtained & max marks are entered
  useEffect(() => {
    const obtained = Number(eduMarksObtained);
    const max = Number(eduMaxMarks);
    if (
      eduMarksObtained !== '' &&
      eduMaxMarks !== '' &&
      !Number.isNaN(obtained) &&
      !Number.isNaN(max) &&
      max > 0 &&
      obtained >= 0 &&
      obtained <= max
    ) {
      queueMicrotask(() => {
        setEduPercentage(((obtained / max) * 100).toFixed(2));
      });
    }
  }, [eduMarksObtained, eduMaxMarks]);

  const selectedLevelCode = useMemo(() => {
    return (
      levelsQuery.data?.find((l) => l.id === currentEducationLevelId)?.code ??
      ''
    );
  }, [levelsQuery.data, currentEducationLevelId]);

  const isSchoolLevel =
    selectedLevelCode === 'CLASS_10' ||
    selectedLevelCode === 'HIGHER_SECONDARY';

  const scrollToFirstError = (errMap: Record<string, string>) => {
    const firstKey = Object.keys(errMap)[0];
    if (!firstKey) return;
    const el = document.getElementById(firstKey);
    if (el) {
      el.focus();
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  const validateStep = (targetStep: number): Record<string, string> => {
    const nextErrors: Record<string, string> = {};
    if (targetStep === 1) {
      if (!fullName.trim()) {
        nextErrors.fullName = 'Please enter your full name.';
      }
      if (!dateOfBirth) {
        nextErrors.dateOfBirth = 'Please select your date of birth.';
      } else {
        const parsed = new Date(dateOfBirth);
        if (Number.isNaN(parsed.getTime())) {
          nextErrors.dateOfBirth = 'Please enter a valid date of birth.';
        } else {
          const today = new Date();
          const todayOnly = new Date(
            today.getFullYear(),
            today.getMonth(),
            today.getDate(),
          );
          const dobOnly = new Date(
            parsed.getUTCFullYear(),
            parsed.getUTCMonth(),
            parsed.getUTCDate(),
          );
          if (dobOnly > todayOnly) {
            nextErrors.dateOfBirth = 'Date of birth cannot be in the future.';
          } else {
            let age = todayOnly.getFullYear() - dobOnly.getFullYear();
            const mDiff = todayOnly.getMonth() - dobOnly.getMonth();
            if (
              mDiff < 0 ||
              (mDiff === 0 && todayOnly.getDate() < dobOnly.getDate())
            ) {
              age--;
            }
            if (age < 18) {
              nextErrors.dateOfBirth = 'You must be at least 18 years old.';
            }
          }
        }
      }
      if (!preferredLanguage) {
        nextErrors.preferredLanguage = 'Please select your preferred language.';
      }
    } else if (targetStep === 2) {
      if (!countryId) nextErrors.countryId = 'Please select your country.';
      if (!stateId) nextErrors.stateId = 'Please select your state.';
      if (!districtId && (districtsQuery.data?.length ?? 0) > 0) {
        nextErrors.districtId = 'Please select your district.';
      }
      if (!cityId && (citiesQuery.data?.length ?? 0) > 0) {
        nextErrors.cityId = 'Please select your city or town.';
      }
      if (postalCode.trim() && !/^\d{6}$/.test(postalCode.trim())) {
        nextErrors.postalCode = 'Please enter a valid 6-digit PIN code.';
      }
    } else if (targetStep === 3) {
      if (!currentEducationLevelId) {
        nextErrors.currentEducationLevelId =
          'Please select your current education level.';
      }
      if (!currentInstitutionName.trim()) {
        nextErrors.currentInstitutionName =
          'Please enter your institution name.';
      }
    } else if (targetStep === 4) {
      if (
        !noPreviousAcademicRecords &&
        (educationListQuery.data?.length ?? 0) === 0
      ) {
        nextErrors.academicHistory =
          'Add at least one academic record or select that previous academic records are not applicable.';
      }
    } else if (targetStep === 5) {
      if (
        examParticipation === 'YES' &&
        (examListQuery.data?.length ?? 0) === 0
      ) {
        nextErrors.examinationRecords =
          'Add an examination record or select another examination participation option.';
      }
    } else if (targetStep === 6) {
      if (
        !desiredEducationLevelId &&
        preferredStreamIds.length === 0 &&
        !preferredCourse.trim()
      ) {
        nextErrors.preferredCourse =
          'Please select a course or choose Undecided.';
      }
      if (
        minAnnualBudget !== '' &&
        (Number.isNaN(Number(minAnnualBudget)) || Number(minAnnualBudget) < 0)
      ) {
        nextErrors.minAnnualBudget =
          'Please enter a valid non-negative budget.';
      }
      if (
        maxAnnualBudget !== '' &&
        (Number.isNaN(Number(maxAnnualBudget)) || Number(maxAnnualBudget) < 0)
      ) {
        nextErrors.maxAnnualBudget =
          'Please enter a valid non-negative budget.';
      }
      if (!intendedAdmissionYear) {
        nextErrors.intendedAdmissionYear =
          'Please select your intended admission year.';
      }
    }
    return nextErrors;
  };

  const buildDraftPayload = (targetStep: number) => ({
    lastStep: targetStep,
    noEntranceExamsYet,
    noPreviousAcademicRecords,
    data: {
      fullName: fullName.trim(),
      dateOfBirth,
      gender,
      preferredLanguage,
      nationality,
      profileImageUrl: profileImageUrl.trim(),
      countryId,
      stateId,
      districtId,
      subDistrictId,
      cityId,
      postalCode: postalCode.trim(),
      domicileStateId,
      reservationCategory,
      pwdStatus,
      currentEducationLevelId,
      highestQualificationId,
      currentStreamId,
      currentInstitutionName: currentInstitutionName.trim(),
      currentBoardOrUniversity: currentBoardOrUniversity.trim(),
      currentClassYearSemester: currentClassYearSemester.trim(),
      currentAcademicYear,
      currentEducationStatus,
      expectedCompletionYear,
      preferredCourse: preferredCourse.trim(),
      preferredInstitutionType,
      intendedAdmissionYear,
      careerInterests: careerInterests.trim(),
      counsellingInterest,
      examParticipation,
    },
  });

  const invalidateAll = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['student-profile'] }),
      queryClient.invalidateQueries({ queryKey: ['student-completion'] }),
      queryClient.invalidateQueries({ queryKey: ['student-profile-draft'] }),
      queryClient.invalidateQueries({ queryKey: ['student-education'] }),
      queryClient.invalidateQueries({ queryKey: ['student-examinations'] }),
      queryClient.invalidateQueries({ queryKey: ['student-preferences'] }),
    ]);
    await refreshUser();
  };

  const handleSaveAsDraft = async () => {
    if (saving) return;
    setSaving(true);
    try {
      const saved = await studentService.saveProfileDraft(
        buildDraftPayload(step),
      );
      setLastSavedAt(saved.lastSavedAt);
      setHasUnsavedChanges(false);
      await queryClient.invalidateQueries({
        queryKey: ['student-profile-draft'],
      });
      await queryClient.invalidateQueries({ queryKey: ['student-completion'] });
      toast.success('Draft saved successfully.');
    } catch (err) {
      toast.error(
        err instanceof ApiClientError ? err.message : 'Failed to save draft.',
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSaveAndNext = async () => {
    if (saving) return;
    const stepErrors = validateStep(step);
    setErrors(stepErrors);
    if (Object.keys(stepErrors).length > 0) {
      scrollToFirstError(stepErrors);
      return;
    }

    setSaving(true);
    try {
      if (step === 1) {
        await studentService.updateMyProfile({
          fullName: fullName.trim(),
          dateOfBirth: dateOfBirth || undefined,
          gender: gender || undefined,
          preferredLanguage: preferredLanguage || undefined,
          profileImageUrl: profileImageUrl.trim() || undefined,
        });
      } else if (step === 2) {
        await studentService.updateMyProfile({
          countryId: countryId || undefined,
          stateId: stateId || undefined,
          districtId: districtId || undefined,
          subDistrictId: subDistrictId || undefined,
          cityId: cityId || undefined,
          domicileStateId: domicileStateId || undefined,
          postalCode: postalCode.trim() || undefined,
        });
      } else if (step === 3) {
        await studentService.updateMyProfile({
          currentEducationLevelId: currentEducationLevelId || undefined,
          highestQualificationId: highestQualificationId || undefined,
          currentStreamId: currentStreamId || undefined,
        });
      } else if (step === 6) {
        await studentService.upsertPreferences({
          desiredEducationLevelId: desiredEducationLevelId || undefined,
          preferredStreamIds,
          preferredStateIds,
          minAnnualBudget:
            minAnnualBudget !== '' ? Number(minAnnualBudget) : undefined,
          maxAnnualBudget:
            maxAnnualBudget !== '' ? Number(maxAnnualBudget) : undefined,
          hostelRequired,
          scholarshipInterest,
          notes: preferredCourse.trim() || undefined,
        });
      }

      const nextStep = Math.min(7, step + 1);
      const saved = await studentService.saveProfileDraft(
        buildDraftPayload(nextStep),
      );
      setLastSavedAt(saved.lastSavedAt);
      setHasUnsavedChanges(false);
      await invalidateAll();
      setStep(nextStep);
      toast.success('Section saved.');
    } catch (err) {
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : 'Failed to save section. Please check your inputs.',
      );
    } finally {
      setSaving(false);
    }
  };

  const handleCompleteProfile = async () => {
    if (saving) return;
    setSaving(true);
    try {
      await studentService.completeProfile();
      await invalidateAll();
      toast.success('Your student profile is now 100% complete!');
      router.push('/student/dashboard');
    } catch (err) {
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : 'Please complete all required sections before finishing.',
      );
    } finally {
      setSaving(false);
    }
  };

  // Academic record CRUD handlers
  const resetEduForm = () => {
    setEditingEduId(null);
    setEduLevelId('');
    setEduInstitution('');
    setEduBoard('');
    setEduCourse('');
    setEduPassingYear('');
    setEduStatus('COMPLETED');
    setEduMarksObtained('');
    setEduMaxMarks('');
    setEduPercentage('');
    setEduGradingScale('PERCENTAGE');
    setEduCgpa('');
    setEduGrade('');
    setEduErrors({});
  };

  const handleSaveEduRecord = async () => {
    const errs: Record<string, string> = {};
    if (!eduLevelId) errs.eduLevelId = 'Please select your qualification.';
    if (!eduInstitution.trim())
      errs.eduInstitution = 'Please enter your institution name.';
    const currentYear = new Date().getFullYear();
    if (eduPassingYear) {
      const yr = Number(eduPassingYear);
      if (
        Number.isNaN(yr) ||
        yr < 1970 ||
        (eduStatus === 'COMPLETED' && yr > currentYear)
      ) {
        errs.eduPassingYear = 'Please select a valid passing year.';
      }
    }
    if (eduMarksObtained !== '' && eduMaxMarks !== '') {
      const m = Number(eduMarksObtained);
      const max = Number(eduMaxMarks);
      if (max <= 0) errs.eduMaxMarks = 'Maximum marks must be greater than zero.';
      if (m < 0 || m > max)
        errs.eduMarksObtained = 'Marks obtained cannot exceed maximum marks.';
    }
    if (eduPercentage !== '') {
      const pct = Number(eduPercentage);
      if (Number.isNaN(pct) || pct < 0 || pct > 100) {
        errs.eduPercentage = 'Percentage must be between 0 and 100.';
      }
    }
    if (eduCgpa !== '') {
      const cg = Number(eduCgpa);
      const maxCg = eduGradingScale === 'CGPA_4' ? 4 : 10;
      if (Number.isNaN(cg) || cg < 0 || cg > maxCg) {
        errs.eduCgpa =
          'Please enter a valid CGPA based on the selected grading scale.';
      }
    }
    setEduErrors(errs);
    if (Object.keys(errs).length > 0) return;

    const payload = {
      educationLevelId: eduLevelId,
      customInstitutionName: eduInstitution.trim(),
      customBoardName: eduBoard.trim() || undefined,
      tradeOrCourseName: eduCourse.trim() || undefined,
      completionYear: eduPassingYear ? Number(eduPassingYear) : undefined,
      completionStatus: eduStatus,
      gradingScale: eduGradingScale,
      percentage:
        eduPercentage !== '' ? Number(eduPercentage) : undefined,
      cgpa: eduCgpa !== '' ? Number(eduCgpa) : undefined,
      grade: eduGrade.trim() || undefined,
    };

    try {
      if (editingEduId) {
        await studentService.updateEducation(editingEduId, payload);
        toast.success('Academic record updated.');
      } else {
        await studentService.addEducation(payload);
        toast.success('Academic record added.');
      }
      resetEduForm();
      setShowEduForm(false);
      await invalidateAll();
    } catch (err) {
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : 'Failed to save academic record.',
      );
    }
  };

  const handleDeleteEduRecord = async (id: string) => {
    if (!window.confirm('Delete this academic record?')) return;
    try {
      await studentService.deleteEducation(id);
      toast.success('Academic record deleted.');
      await invalidateAll();
    } catch (err) {
      toast.error(
        err instanceof ApiClientError ? err.message : 'Failed to delete record.',
      );
    }
  };

  // Examination record CRUD handlers
  const resetExamForm = () => {
    setEditingExamId(null);
    setExamMasterId('');
    setCustomExamName('');
    setExamYear('');
    setExamScore('');
    setExamMaxScore('');
    setExamPercentile('');
    setExamRank('');
    setExamStatus('APPEARED');
    setExamErrors({});
  };

  const handleSaveExamRecord = async () => {
    const errs: Record<string, string> = {};
    if (!examMasterId && !customExamName.trim()) {
      errs.examMasterId = 'Please select an examination.';
    }
    if (!examYear || Number(examYear) < 1990 || Number(examYear) > 2030) {
      errs.examYear = 'Please select a valid examination year.';
    }
    if (examRank !== '' && (Number(examRank) <= 0 || !Number.isInteger(Number(examRank)))) {
      errs.examRank = 'Rank must be a positive whole number.';
    }
    if (examPercentile !== '') {
      const p = Number(examPercentile);
      if (Number.isNaN(p) || p < 0 || p > 100) {
        errs.examPercentile = 'Percentile must be between 0 and 100.';
      }
    }
    setExamErrors(errs);
    if (Object.keys(errs).length > 0) return;

    const payload = {
      examinationId: examMasterId || undefined,
      customExaminationName: !examMasterId ? customExamName.trim() : undefined,
      academicYear: Number(examYear),
      score: examScore !== '' ? Number(examScore) : undefined,
      maxScore: examMaxScore !== '' ? Number(examMaxScore) : undefined,
      percentile: examPercentile !== '' ? Number(examPercentile) : undefined,
      rank: examRank !== '' ? Number(examRank) : undefined,
      qualificationStatus: examStatus,
    };

    try {
      if (editingExamId) {
        await studentService.updateExamination(editingExamId, payload);
        toast.success('Examination record updated.');
      } else {
        await studentService.addExamination(payload);
        toast.success('Examination record added.');
      }
      resetExamForm();
      setShowExamForm(false);
      await invalidateAll();
    } catch (err) {
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : 'Failed to save examination record.',
      );
    }
  };

  const handleDeleteExamRecord = async (id: string) => {
    if (!window.confirm('Delete this examination record?')) return;
    try {
      await studentService.deleteExamination(id);
      toast.success('Examination record deleted.');
      await invalidateAll();
    } catch (err) {
      toast.error(
        err instanceof ApiClientError ? err.message : 'Failed to delete record.',
      );
    }
  };

  if (profileQuery.isLoading || completionQuery.isLoading) {
    return (
      <div className="space-y-4 max-w-6xl">
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  if (profileQuery.isError || completionQuery.isError) {
    return (
      <ErrorState
        message="Unable to load your student profile."
        onRetry={() => {
          void profileQuery.refetch();
          void completionQuery.refetch();
        }}
      />
    );
  }

  const completion = completionQuery.data;
  const completedSet = new Set(completion?.completedSections ?? []);
  const percentage = completion?.completionPercentage ?? 0;

  return (
    <div className="max-w-6xl space-y-5" ref={formContainerRef}>
      {/* Profile Completion Header */}
      <Card className="p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-lg font-semibold text-[var(--color-text)]">
                Student Profile Completion
              </h1>
              <Badge variant={percentage === 100 ? 'success' : 'warning'}>
                {percentage}% Complete
              </Badge>
            </div>
            <p className="mt-1 text-xs text-[var(--color-text-secondary)]">
              {completion?.recommendedNextAction ??
                'Complete all applicable sections for accurate college and career guidance.'}
              {lastSavedAt && (
                <span className="ml-2">
                  • Last saved {new Date(lastSavedAt).toLocaleString()}
                </span>
              )}
            </p>
          </div>
          <div className="w-full sm:w-56">
            <div className="flex justify-between text-xs mb-1">
              <span className="text-[var(--color-text-secondary)]">
                Overall Progress
              </span>
              <span className="font-semibold text-[var(--color-text)]">
                {percentage}%
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-[var(--color-surface-secondary)] overflow-hidden">
              <div
                className="h-full bg-[var(--color-primary)] rounded-full transition-all duration-300"
                style={{ width: `${percentage}%` }}
              />
            </div>
          </div>
        </div>
      </Card>

      {/* Mobile Compact Step Indicator */}
      <div className="lg:hidden">
        <Card className="p-3 flex items-center justify-between">
          <div>
            <p className="text-xs text-[var(--color-text-secondary)]">
              Step {step} of {STEPS.length}
            </p>
            <p className="text-sm font-semibold text-[var(--color-text)]">
              {STEPS[step - 1].title}
            </p>
          </div>
          <div className="flex items-center gap-1">
            {STEPS.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setStep(s.id)}
                aria-label={`Go to ${s.title}`}
                className={`h-2 rounded-full transition-all ${
                  s.id === step
                    ? 'w-5 bg-[var(--color-primary)]'
                    : completedSet.has(s.key)
                      ? 'w-2 bg-emerald-500'
                      : 'w-2 bg-[var(--color-border)]'
                }`}
              />
            ))}
          </div>
        </Card>
      </div>

      {/* Main Two-Column Workspace: Left Stepper + Right Form */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Desktop Stepper Navigation */}
        <aside className="hidden lg:block lg:col-span-3">
          <Card className="p-2.5 space-y-1 sticky top-20">
            {STEPS.map((s) => {
              const isActive = step === s.id;
              const isDone =
                s.id < 7
                  ? completedSet.has(s.key)
                  : percentage === 100;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    setErrors({});
                    setStep(s.id);
                  }}
                  className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-md text-left text-sm transition-colors ${
                    isActive
                      ? 'bg-[var(--color-primary)] text-white font-medium'
                      : 'text-[var(--color-text)] hover:bg-[var(--color-surface-secondary)]'
                  }`}
                >
                  {isDone ? (
                    <CheckCircle2
                      className={`h-4 w-4 shrink-0 ${
                        isActive ? 'text-white' : 'text-emerald-600'
                      }`}
                    />
                  ) : (
                    <Circle
                      className={`h-4 w-4 shrink-0 ${
                        isActive
                          ? 'text-white'
                          : 'text-[var(--color-text-secondary)]'
                      }`}
                    />
                  )}
                  <span className="truncate">
                    {s.id}. {s.title}
                  </span>
                </button>
              );
            })}
          </Card>
        </aside>

        {/* Active Step Content */}
        <div className="lg:col-span-9">
          <Card className="p-5 sm:p-6">
            {/* Step 1: Personal & Contact */}
            {step === 1 && (
              <div className="space-y-5">
                <div>
                  <h2 className="text-base font-semibold text-[var(--color-text)]">
                    Step 1 — Personal & Contact Information
                  </h2>
                  <p className="text-xs text-[var(--color-text-secondary)] mt-0.5">
                    Your verified contact details are automatically fetched.
                    Personal details help personalise your guidance.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <FieldLabel
                      htmlFor="fullName"
                      label="Full Name"
                      required
                    />
                    <input
                      id="fullName"
                      type="text"
                      value={fullName}
                      onChange={(e) => {
                        setFullName(e.target.value);
                        if (errors.fullName)
                          setErrors((p) => ({ ...p, fullName: '' }));
                      }}
                      aria-invalid={Boolean(errors.fullName)}
                      aria-describedby="fullName-error"
                      className={`${inputBaseClass} ${
                        errors.fullName
                          ? 'border-red-500'
                          : 'border-[var(--color-border)]'
                      }`}
                    />
                    <FieldError id="fullName-error" message={errors.fullName} />
                  </div>

                  <div>
                    <FieldLabel
                      htmlFor="dateOfBirth"
                      label="Date of Birth"
                      required
                    />
                    <input
                      id="dateOfBirth"
                      type="date"
                      max={maxDob}
                      value={dateOfBirth}
                      onChange={(e) => {
                        setDateOfBirth(e.target.value);
                        if (errors.dateOfBirth)
                          setErrors((p) => ({ ...p, dateOfBirth: '' }));
                      }}
                      aria-invalid={Boolean(errors.dateOfBirth)}
                      aria-describedby="dateOfBirth-error"
                      className={`${inputBaseClass} ${
                        errors.dateOfBirth
                          ? 'border-red-500'
                          : 'border-[var(--color-border)]'
                      }`}
                    />
                    <FieldError
                      id="dateOfBirth-error"
                      message={errors.dateOfBirth}
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <FieldLabel
                        htmlFor="registeredMobile"
                        label="Registered Mobile Number"
                      />
                      {!editingMobile && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingMobile(true);
                            setNewMobile(user?.mobileNumber ?? '');
                            setMobileOtpSent(false);
                            setMobileOtp('');
                            setMobileError('');
                          }}
                          className="text-xs font-medium text-[var(--color-primary)] hover:underline"
                        >
                          Edit
                        </button>
                      )}
                    </div>
                    {!editingMobile ? (
                      <div className="relative">
                        <input
                          id="registeredMobile"
                          type="text"
                          value={user?.mobileNumber ?? 'Not provided'}
                          disabled
                          className={`${inputBaseClass} border-[var(--color-border)] pr-24`}
                        />
                        <span className="absolute right-2 top-1.5">
                          <Badge
                            variant={
                              user?.mobileVerified ? 'success' : 'warning'
                            }
                          >
                            {user?.mobileVerified ? 'Verified' : 'Pending'}
                          </Badge>
                        </span>
                      </div>
                    ) : (
                      <div className="space-y-2 p-2.5 rounded-md border border-[var(--color-border)] bg-[var(--color-surface-secondary)]/40">
                        <div className="flex gap-2">
                          <input
                            type="tel"
                            value={newMobile}
                            onChange={(e) => {
                              setNewMobile(e.target.value);
                              setMobileError('');
                            }}
                            placeholder="+919876543210"
                            className={`${inputBaseClass} ${
                              mobileError
                                ? 'border-red-500'
                                : 'border-[var(--color-border)]'
                            }`}
                          />
                          <Button
                            type="button"
                            size="sm"
                            loading={mobileBusy}
                            onClick={async () => {
                              const digits = newMobile.replace(/\D/g, '');
                              const ten =
                                digits.length === 12 && digits.startsWith('91')
                                  ? digits.slice(2)
                                  : digits;
                              if (!newMobile.trim()) {
                                setMobileError(
                                  'Please enter your mobile number.',
                                );
                                return;
                              }
                              if (!/^[6-9]\d{9}$/.test(ten)) {
                                setMobileError(
                                  'Please enter a valid 10-digit mobile number.',
                                );
                                return;
                              }
                              setMobileBusy(true);
                              setMobileError('');
                              try {
                                await studentService.requestMobileChangeOtp(
                                  newMobile,
                                );
                                setMobileOtpSent(true);
                                toast.success(
                                  'Verification code sent to your new mobile number.',
                                );
                              } catch (err) {
                                setMobileError(
                                  err instanceof ApiClientError
                                    ? err.message
                                    : 'Failed to send verification code.',
                                );
                              } finally {
                                setMobileBusy(false);
                              }
                            }}
                          >
                            Send OTP
                          </Button>
                        </div>
                        {mobileOtpSent && (
                          <div className="flex gap-2">
                            <input
                              type="text"
                              value={mobileOtp}
                              onChange={(e) => {
                                setMobileOtp(e.target.value);
                                setMobileError('');
                              }}
                              placeholder="Enter 6-digit OTP"
                              maxLength={6}
                              className={`${inputBaseClass} border-[var(--color-border)]`}
                            />
                            <Button
                              type="button"
                              size="sm"
                              loading={mobileBusy}
                              onClick={async () => {
                                if (!mobileOtp.trim()) {
                                  setMobileError(
                                    'Please enter the verification code.',
                                  );
                                  return;
                                }
                                setMobileBusy(true);
                                setMobileError('');
                                try {
                                  await studentService.verifyMobileChangeOtp(
                                    newMobile,
                                    mobileOtp,
                                  );
                                  await invalidateAll();
                                  setEditingMobile(false);
                                  toast.success(
                                    'Mobile number updated and verified.',
                                  );
                                } catch (err) {
                                  setMobileError(
                                    err instanceof ApiClientError
                                      ? err.message
                                      : 'Invalid verification code.',
                                  );
                                } finally {
                                  setMobileBusy(false);
                                }
                              }}
                            >
                              Verify
                            </Button>
                          </div>
                        )}
                        {mobileError && (
                          <p role="alert" className="text-xs text-red-600">
                            {mobileError}
                          </p>
                        )}
                        <button
                          type="button"
                          onClick={() => setEditingMobile(false)}
                          className="text-xs text-[var(--color-text-secondary)] hover:underline"
                        >
                          Cancel
                        </button>
                      </div>
                    )}
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <FieldLabel
                        htmlFor="registeredEmail"
                        label="Registered Email Address"
                        optional
                      />
                      {!editingEmail && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingEmail(true);
                            setNewEmail(user?.email ?? '');
                            setEmailOtpSent(false);
                            setEmailOtp('');
                            setEmailError('');
                          }}
                          className="text-xs font-medium text-[var(--color-primary)] hover:underline"
                        >
                          Edit
                        </button>
                      )}
                    </div>
                    {!editingEmail ? (
                      <div className="relative">
                        <input
                          id="registeredEmail"
                          type="text"
                          value={user?.email ?? 'Not provided'}
                          disabled
                          className={`${inputBaseClass} border-[var(--color-border)] pr-24`}
                        />
                        {user?.email && (
                          <span className="absolute right-2 top-1.5">
                            <Badge
                              variant={
                                user?.emailVerified ? 'success' : 'warning'
                              }
                            >
                              {user?.emailVerified ? 'Verified' : 'Pending'}
                            </Badge>
                          </span>
                        )}
                      </div>
                    ) : (
                      <div className="space-y-2 p-2.5 rounded-md border border-[var(--color-border)] bg-[var(--color-surface-secondary)]/40">
                        <div className="flex gap-2">
                          <input
                            type="email"
                            value={newEmail}
                            onChange={(e) => {
                              setNewEmail(e.target.value);
                              setEmailError('');
                            }}
                            placeholder="student@example.com"
                            className={`${inputBaseClass} ${
                              emailError
                                ? 'border-red-500'
                                : 'border-[var(--color-border)]'
                            }`}
                          />
                          <Button
                            type="button"
                            size="sm"
                            loading={emailBusy}
                            onClick={async () => {
                              if (
                                !newEmail.trim() ||
                                !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
                                  newEmail.trim(),
                                )
                              ) {
                                setEmailError(
                                  'Please enter a valid email address.',
                                );
                                return;
                              }
                              setEmailBusy(true);
                              setEmailError('');
                              try {
                                await studentService.requestEmailChangeOtp(
                                  newEmail.trim(),
                                );
                                setEmailOtpSent(true);
                                toast.success(
                                  'Verification code sent to your new email address.',
                                );
                              } catch (err) {
                                setEmailError(
                                  err instanceof ApiClientError
                                    ? err.message
                                    : 'Failed to send verification code.',
                                );
                              } finally {
                                setEmailBusy(false);
                              }
                            }}
                          >
                            Send OTP
                          </Button>
                        </div>
                        {emailOtpSent && (
                          <div className="flex gap-2">
                            <input
                              type="text"
                              value={emailOtp}
                              onChange={(e) => {
                                setEmailOtp(e.target.value);
                                setEmailError('');
                              }}
                              placeholder="Enter 6-digit OTP"
                              maxLength={6}
                              className={`${inputBaseClass} border-[var(--color-border)]`}
                            />
                            <Button
                              type="button"
                              size="sm"
                              loading={emailBusy}
                              onClick={async () => {
                                if (!emailOtp.trim()) {
                                  setEmailError(
                                    'Please enter the verification code.',
                                  );
                                  return;
                                }
                                setEmailBusy(true);
                                setEmailError('');
                                try {
                                  await studentService.verifyEmailChangeOtp(
                                    newEmail.trim(),
                                    emailOtp,
                                  );
                                  await invalidateAll();
                                  setEditingEmail(false);
                                  toast.success(
                                    'Email address updated and verified.',
                                  );
                                } catch (err) {
                                  setEmailError(
                                    err instanceof ApiClientError
                                      ? err.message
                                      : 'Invalid verification code.',
                                  );
                                } finally {
                                  setEmailBusy(false);
                                }
                              }}
                            >
                              Verify
                            </Button>
                          </div>
                        )}
                        {emailError && (
                          <p role="alert" className="text-xs text-red-600">
                            {emailError}
                          </p>
                        )}
                        <button
                          type="button"
                          onClick={() => setEditingEmail(false)}
                          className="text-xs text-[var(--color-text-secondary)] hover:underline"
                        >
                          Cancel
                        </button>
                      </div>
                    )}
                  </div>

                  <div>
                    <FieldLabel htmlFor="gender" label="Gender" optional />
                    <select
                      id="gender"
                      value={gender}
                      onChange={(e) => setGender(e.target.value)}
                      className={`${inputBaseClass} border-[var(--color-border)]`}
                    >
                      <option value="">Prefer not to say</option>
                      <option value="FEMALE">Female</option>
                      <option value="MALE">Male</option>
                      <option value="OTHER">Other</option>
                    </select>
                  </div>

                  <div>
                    <FieldLabel
                      htmlFor="preferredLanguage"
                      label="Preferred Language"
                      required
                    />
                    <select
                      id="preferredLanguage"
                      value={preferredLanguage}
                      onChange={(e) => {
                        setPreferredLanguage(e.target.value);
                        if (errors.preferredLanguage)
                          setErrors((p) => ({ ...p, preferredLanguage: '' }));
                      }}
                      aria-invalid={Boolean(errors.preferredLanguage)}
                      aria-describedby="preferredLanguage-error"
                      className={`${inputBaseClass} ${
                        errors.preferredLanguage
                          ? 'border-red-500'
                          : 'border-[var(--color-border)]'
                      }`}
                    >
                      <option value="en">English</option>
                      <option value="hi">Hindi</option>
                      <option value="kn">Kannada</option>
                      <option value="ta">Tamil</option>
                      <option value="te">Telugu</option>
                      <option value="mr">Marathi</option>
                    </select>
                    <FieldError
                      id="preferredLanguage-error"
                      message={errors.preferredLanguage}
                    />
                  </div>

                  <div>
                    <FieldLabel
                      htmlFor="nationality"
                      label="Nationality"
                      optional
                    />
                    <input
                      id="nationality"
                      type="text"
                      value={nationality}
                      onChange={(e) => setNationality(e.target.value)}
                      className={`${inputBaseClass} border-[var(--color-border)]`}
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <FieldLabel label="Profile Photograph" optional />
                    <div className="flex flex-wrap items-center gap-4 mt-1 p-3 rounded-md border border-[var(--color-border)] bg-[var(--color-surface-secondary)]/30">
                      <div className="h-16 w-16 rounded-full overflow-hidden bg-[var(--color-primary)]/10 text-[var(--color-primary)] flex items-center justify-center font-semibold text-lg shrink-0 border border-[var(--color-border)]">
                        {photoPreview || profileImageUrl ? (
                          <Image
                            src={photoPreview || profileImageUrl}
                            alt="Profile photograph"
                            width={64}
                            height={64}
                            unoptimized
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <span>
                            {(fullName || 'S')
                              .trim()
                              .split(/\s+/)
                              .map((p) => p[0])
                              .slice(0, 2)
                              .join('')
                              .toUpperCase()}
                          </span>
                        )}
                      </div>
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <label className="inline-flex items-center px-3 py-1.5 text-xs font-medium rounded-md bg-[var(--color-primary)] text-white hover:bg-[var(--color-primary-hover)] cursor-pointer">
                            {photoUploading
                              ? 'Uploading...'
                              : profileImageUrl || photoPreview
                                ? 'Change Photo'
                                : 'Upload Photo'}
                            <input
                              type="file"
                              accept="image/jpeg,image/jpg,image/png,image/webp"
                              className="sr-only"
                              disabled={photoUploading}
                              onChange={async (e) => {
                                const file = e.target.files?.[0];
                                if (!file) return;
                                setPhotoError('');
                                const allowed = [
                                  'image/jpeg',
                                  'image/jpg',
                                  'image/png',
                                  'image/webp',
                                ];
                                if (!allowed.includes(file.type)) {
                                  setPhotoError(
                                    'Only JPG, JPEG, PNG and WebP images are supported.',
                                  );
                                  return;
                                }
                                if (file.size > 5 * 1024 * 1024) {
                                  setPhotoError(
                                    'Image size must not exceed the permitted limit.',
                                  );
                                  return;
                                }
                                const localUrl = URL.createObjectURL(file);
                                setPhotoPreview(localUrl);
                                setPhotoUploading(true);
                                try {
                                  const res =
                                    await studentService.uploadProfilePhoto(
                                      file,
                                    );
                                  setProfileImageUrl(res.profileImageUrl);
                                  await invalidateAll();
                                  toast.success('Profile photograph updated.');
                                } catch (err) {
                                  setPhotoPreview(null);
                                  setPhotoError(
                                    err instanceof Error
                                      ? err.message
                                      : 'Image upload failed. Please try again.',
                                  );
                                } finally {
                                  setPhotoUploading(false);
                                }
                              }}
                            />
                          </label>
                          {(profileImageUrl || photoPreview) && (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              disabled={photoUploading}
                              onClick={async () => {
                                setPhotoError('');
                                try {
                                  await studentService.removeProfilePhoto();
                                  setProfileImageUrl('');
                                  setPhotoPreview(null);
                                  await invalidateAll();
                                  toast.success('Profile photograph removed.');
                                } catch {
                                  setPhotoError(
                                    'Unable to remove the profile photo. Please try again.',
                                  );
                                }
                              }}
                            >
                              Remove Photo
                            </Button>
                          )}
                        </div>
                        <p className="text-[11px] text-[var(--color-text-secondary)]">
                          JPG, JPEG, PNG or WebP. Max size 5 MB.
                        </p>
                        {photoError && (
                          <p role="alert" className="text-xs text-red-600">
                            {photoError}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Step 2: Location & Domicile */}
            {step === 2 && (
              <div className="space-y-5">
                <div>
                  <h2 className="text-base font-semibold text-[var(--color-text)]">
                    Step 2 — Location & Domicile Information
                  </h2>
                  <p className="text-xs text-[var(--color-text-secondary)] mt-0.5">
                    Provide your current residential location and admission
                    domicile state.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <FieldLabel htmlFor="countryId" label="Country" required />
                    <select
                      id="countryId"
                      value={countryId}
                      onChange={(e) => {
                        setCountryId(e.target.value);
                        setStateId('');
                        setDistrictId('');
                        setSubDistrictId('');
                        setCityId('');
                        if (errors.countryId)
                          setErrors((p) => ({ ...p, countryId: '' }));
                      }}
                      aria-invalid={Boolean(errors.countryId)}
                      className={`${inputBaseClass} ${
                        errors.countryId
                          ? 'border-red-500'
                          : 'border-[var(--color-border)]'
                      }`}
                    >
                      <option value="">Select country</option>
                      {countriesQuery.data?.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                    <FieldError
                      id="countryId-error"
                      message={errors.countryId}
                    />
                  </div>

                  <div>
                    <FieldLabel
                      htmlFor="stateId"
                      label="State / Union Territory (Residential)"
                      required
                    />
                    <select
                      id="stateId"
                      value={stateId}
                      disabled={!countryId}
                      onChange={(e) => {
                        setStateId(e.target.value);
                        setDistrictId('');
                        setSubDistrictId('');
                        setCityId('');
                        if (errors.stateId)
                          setErrors((p) => ({ ...p, stateId: '' }));
                      }}
                      aria-invalid={Boolean(errors.stateId)}
                      className={`${inputBaseClass} ${
                        errors.stateId
                          ? 'border-red-500'
                          : 'border-[var(--color-border)]'
                      }`}
                    >
                      <option value="">Select state</option>
                      {statesQuery.data?.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                    <FieldError id="stateId-error" message={errors.stateId} />
                  </div>

                  <div>
                    <FieldLabel
                      htmlFor="districtId"
                      label="District"
                      required={(districtsQuery.data?.length ?? 0) > 0}
                      optional={(districtsQuery.data?.length ?? 0) === 0}
                    />
                    <select
                      id="districtId"
                      value={districtId}
                      disabled={!stateId || districtsQuery.isLoading}
                      onChange={(e) => {
                        setDistrictId(e.target.value);
                        setSubDistrictId('');
                        setCityId('');
                        if (errors.districtId)
                          setErrors((p) => ({ ...p, districtId: '' }));
                      }}
                      aria-invalid={Boolean(errors.districtId)}
                      className={`${inputBaseClass} ${
                        errors.districtId
                          ? 'border-red-500'
                          : 'border-[var(--color-border)]'
                      }`}
                    >
                      <option value="">
                        {!stateId
                          ? 'Please select your state first.'
                          : districtsQuery.isLoading
                            ? 'Loading districts...'
                            : districtsQuery.isError
                              ? 'Unable to load districts. Please try again.'
                              : (districtsQuery.data?.length ?? 0) === 0
                                ? 'No districts available for the selected state.'
                                : 'Select district'}
                      </option>
                      {districtsQuery.data?.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.name}
                        </option>
                      ))}
                    </select>
                    <FieldError
                      id="districtId-error"
                      message={errors.districtId}
                    />
                  </div>

                  <div>
                    <FieldLabel
                      htmlFor="subDistrictId"
                      label="Taluk / Sub-district"
                      optional
                    />
                    <select
                      id="subDistrictId"
                      value={subDistrictId}
                      disabled={!districtId}
                      onChange={(e) => setSubDistrictId(e.target.value)}
                      className={`${inputBaseClass} border-[var(--color-border)]`}
                    >
                      <option value="">Select sub-district</option>
                      {subDistrictsQuery.data?.map((sd) => (
                        <option key={sd.id} value={sd.id}>
                          {sd.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <FieldLabel
                      htmlFor="cityId"
                      label="City / Town / Village"
                      required={(citiesQuery.data?.length ?? 0) > 0}
                      optional={(citiesQuery.data?.length ?? 0) === 0}
                    />
                    <select
                      id="cityId"
                      value={cityId}
                      disabled={!districtId}
                      onChange={(e) => {
                        setCityId(e.target.value);
                        if (errors.cityId)
                          setErrors((p) => ({ ...p, cityId: '' }));
                      }}
                      aria-invalid={Boolean(errors.cityId)}
                      className={`${inputBaseClass} ${
                        errors.cityId
                          ? 'border-red-500'
                          : 'border-[var(--color-border)]'
                      }`}
                    >
                      <option value="">Select city / town</option>
                      {citiesQuery.data?.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                    <FieldError id="cityId-error" message={errors.cityId} />
                  </div>

                  <div>
                    <FieldLabel
                      htmlFor="postalCode"
                      label="PIN / Postal Code"
                      optional
                    />
                    <input
                      id="postalCode"
                      type="text"
                      maxLength={6}
                      value={postalCode}
                      onChange={(e) => {
                        setPostalCode(e.target.value.replace(/\D/g, ''));
                        if (errors.postalCode)
                          setErrors((p) => ({ ...p, postalCode: '' }));
                      }}
                      placeholder="e.g. 560001"
                      aria-invalid={Boolean(errors.postalCode)}
                      className={`${inputBaseClass} ${
                        errors.postalCode
                          ? 'border-red-500'
                          : 'border-[var(--color-border)]'
                      }`}
                    />
                    <FieldError
                      id="postalCode-error"
                      message={errors.postalCode}
                    />
                  </div>

                  <div>
                    <FieldLabel
                      htmlFor="domicileStateId"
                      label="Domicile State (For Admission Eligibility)"
                      optional
                    />
                    <select
                      id="domicileStateId"
                      value={domicileStateId}
                      onChange={(e) => setDomicileStateId(e.target.value)}
                      className={`${inputBaseClass} border-[var(--color-border)]`}
                    >
                      <option value="">Same as residential / Not set</option>
                      {allStatesQuery.data?.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <FieldLabel
                      htmlFor="reservationCategory"
                      label="Admission Reservation Category"
                      optional
                    />
                    <select
                      id="reservationCategory"
                      value={reservationCategory}
                      onChange={(e) => setReservationCategory(e.target.value)}
                      className={`${inputBaseClass} border-[var(--color-border)]`}
                    >
                      <option value="">Prefer not to specify</option>
                      <option value="GENERAL">General / Unreserved</option>
                      <option value="OBC_NCL">OBC-NCL</option>
                      <option value="SC">SC</option>
                      <option value="ST">ST</option>
                      <option value="EWS">EWS</option>
                    </select>
                  </div>

                  <div>
                    <FieldLabel
                      htmlFor="pwdStatus"
                      label="PwD Status"
                      optional
                    />
                    <select
                      id="pwdStatus"
                      value={pwdStatus}
                      onChange={(e) => setPwdStatus(e.target.value)}
                      className={`${inputBaseClass} border-[var(--color-border)]`}
                    >
                      <option value="NO">No</option>
                      <option value="YES">Yes</option>
                    </select>
                  </div>
                </div>
              </div>
            )}

            {/* Step 3: Current Education */}
            {step === 3 && (
              <div className="space-y-5">
                <div>
                  <h2 className="text-base font-semibold text-[var(--color-text)]">
                    Step 3 — Current Education Details
                  </h2>
                  <p className="text-xs text-[var(--color-text-secondary)] mt-0.5">
                    Fields adapt dynamically based on your current education
                    level.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <FieldLabel
                      htmlFor="currentEducationLevelId"
                      label="Current Education Level"
                      required
                    />
                    <select
                      id="currentEducationLevelId"
                      value={currentEducationLevelId}
                      onChange={(e) => {
                        setCurrentEducationLevelId(e.target.value);
                        setHighestQualificationId('');
                        if (errors.currentEducationLevelId)
                          setErrors((p) => ({
                            ...p,
                            currentEducationLevelId: '',
                          }));
                      }}
                      aria-invalid={Boolean(errors.currentEducationLevelId)}
                      className={`${inputBaseClass} ${
                        errors.currentEducationLevelId
                          ? 'border-red-500'
                          : 'border-[var(--color-border)]'
                      }`}
                    >
                      <option value="">Select education level</option>
                      {levelsQuery.data?.map((l) => (
                        <option key={l.id} value={l.id}>
                          {l.name}
                        </option>
                      ))}
                    </select>
                    <FieldError
                      id="currentEducationLevelId-error"
                      message={errors.currentEducationLevelId}
                    />
                  </div>

                  {(qualificationsQuery.data?.length ?? 0) > 0 && (
                    <div>
                      <FieldLabel
                        htmlFor="highestQualificationId"
                        label="Current Educational Qualification"
                        optional
                      />
                      <select
                        id="highestQualificationId"
                        value={highestQualificationId}
                        onChange={(e) =>
                          setHighestQualificationId(e.target.value)
                        }
                        className={`${inputBaseClass} border-[var(--color-border)]`}
                      >
                        <option value="">Select qualification</option>
                        {qualificationsQuery.data?.map((q) => (
                          <option key={q.id} value={q.id}>
                            {q.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div>
                    <FieldLabel
                      htmlFor="currentInstitutionName"
                      label="School / College / Institution Name"
                      required
                    />
                    <input
                      id="currentInstitutionName"
                      type="text"
                      value={currentInstitutionName}
                      onChange={(e) => {
                        setCurrentInstitutionName(e.target.value);
                        if (errors.currentInstitutionName)
                          setErrors((p) => ({
                            ...p,
                            currentInstitutionName: '',
                          }));
                      }}
                      aria-invalid={Boolean(errors.currentInstitutionName)}
                      placeholder="e.g. National Public School"
                      className={`${inputBaseClass} ${
                        errors.currentInstitutionName
                          ? 'border-red-500'
                          : 'border-[var(--color-border)]'
                      }`}
                    />
                    <FieldError
                      id="currentInstitutionName-error"
                      message={errors.currentInstitutionName}
                    />
                  </div>

                  <div>
                    <FieldLabel
                      htmlFor="currentBoardOrUniversity"
                      label={
                        isSchoolLevel
                          ? 'Education Board'
                          : 'University / Board'
                      }
                      optional
                    />
                    <input
                      id="currentBoardOrUniversity"
                      type="text"
                      value={currentBoardOrUniversity}
                      onChange={(e) =>
                        setCurrentBoardOrUniversity(e.target.value)
                      }
                      placeholder={
                        isSchoolLevel
                          ? 'e.g. CBSE / ICSE / State Board'
                          : 'e.g. VTU / Delhi University'
                      }
                      className={`${inputBaseClass} border-[var(--color-border)]`}
                    />
                  </div>

                  {selectedLevelCode !== 'CLASS_10' && (
                    <div>
                      <FieldLabel
                        htmlFor="currentStreamId"
                        label="Academic Stream"
                        optional
                      />
                      <select
                        id="currentStreamId"
                        value={currentStreamId}
                        onChange={(e) => setCurrentStreamId(e.target.value)}
                        className={`${inputBaseClass} border-[var(--color-border)]`}
                      >
                        <option value="">Select stream</option>
                        {streamsQuery.data?.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div>
                    <FieldLabel
                      htmlFor="currentClassYearSemester"
                      label={
                        isSchoolLevel
                          ? 'Current Class'
                          : 'Current Year / Semester'
                      }
                      optional
                    />
                    <input
                      id="currentClassYearSemester"
                      type="text"
                      value={currentClassYearSemester}
                      onChange={(e) =>
                        setCurrentClassYearSemester(e.target.value)
                      }
                      placeholder={
                        isSchoolLevel
                          ? 'e.g. Class 10 / 2nd PUC'
                          : 'e.g. 2nd Year / Semester 4'
                      }
                      className={`${inputBaseClass} border-[var(--color-border)]`}
                    />
                  </div>

                  <div>
                    <FieldLabel
                      htmlFor="currentAcademicYear"
                      label="Academic Year"
                      optional
                    />
                    <input
                      id="currentAcademicYear"
                      type="text"
                      value={currentAcademicYear}
                      onChange={(e) => setCurrentAcademicYear(e.target.value)}
                      placeholder="e.g. 2026-27"
                      className={`${inputBaseClass} border-[var(--color-border)]`}
                    />
                  </div>

                  <div>
                    <FieldLabel
                      htmlFor="currentEducationStatus"
                      label="Education Status"
                      optional
                    />
                    <select
                      id="currentEducationStatus"
                      value={currentEducationStatus}
                      onChange={(e) =>
                        setCurrentEducationStatus(e.target.value)
                      }
                      className={`${inputBaseClass} border-[var(--color-border)]`}
                    >
                      <option value="PURSUING">Pursuing</option>
                      <option value="COMPLETED">Completed</option>
                      <option value="DISTANCE_ONLINE">
                        Distance / Online Education
                      </option>
                    </select>
                  </div>

                  {currentEducationStatus !== 'COMPLETED' && (
                    <div>
                      <FieldLabel
                        htmlFor="expectedCompletionYear"
                        label="Expected Completion Year"
                        optional
                      />
                      <input
                        id="expectedCompletionYear"
                        type="number"
                        value={expectedCompletionYear}
                        onChange={(e) =>
                          setExpectedCompletionYear(e.target.value)
                        }
                        placeholder="e.g. 2027"
                        className={`${inputBaseClass} border-[var(--color-border)]`}
                      />
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Step 4: Academic History */}
            {step === 4 && (
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-semibold text-[var(--color-text)]">
                      Step 4 — Academic History
                    </h2>
                    <p className="text-xs text-[var(--color-text-secondary)] mt-0.5">
                      Add your completed or ongoing academic qualifications.
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => {
                      resetEduForm();
                      setShowEduForm(true);
                    }}
                  >
                    <Plus className="h-4 w-4 mr-1" />
                    Add Academic Record
                  </Button>
                </div>

                <label className="flex items-center gap-2 text-sm text-[var(--color-text)] p-3 rounded-md bg-[var(--color-surface-secondary)]">
                  <input
                    type="checkbox"
                    checked={noPreviousAcademicRecords}
                    onChange={(e) =>
                      setNoPreviousAcademicRecords(e.target.checked)
                    }
                  />
                  <span>
                    Previous academic records are not applicable (currently
                    pursuing my first relevant qualification)
                  </span>
                </label>

                {errors.academicHistory && (
                  <p role="alert" className="text-xs text-red-600">
                    {errors.academicHistory}
                  </p>
                )}

                {showEduForm && (
                  <div className="p-4 rounded-md border border-[var(--color-border)] space-y-4 bg-[var(--color-surface-secondary)]/40">
                    <h3 className="text-sm font-semibold text-[var(--color-text)]">
                      {editingEduId
                        ? 'Edit Academic Record'
                        : 'New Academic Record'}
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <FieldLabel
                          htmlFor="eduLevelId"
                          label="Education Level / Qualification"
                          required
                        />
                        <select
                          id="eduLevelId"
                          value={eduLevelId}
                          onChange={(e) => setEduLevelId(e.target.value)}
                          className={`${inputBaseClass} border-[var(--color-border)]`}
                        >
                          <option value="">Select qualification</option>
                          {levelsQuery.data?.map((l) => (
                            <option key={l.id} value={l.id}>
                              {l.name}
                            </option>
                          ))}
                        </select>
                        <FieldError
                          id="eduLevelId-error"
                          message={eduErrors.eduLevelId}
                        />
                      </div>
                      <div>
                        <FieldLabel
                          htmlFor="eduInstitution"
                          label="School / College / Institution Name"
                          required
                        />
                        <input
                          id="eduInstitution"
                          type="text"
                          value={eduInstitution}
                          onChange={(e) => setEduInstitution(e.target.value)}
                          className={`${inputBaseClass} border-[var(--color-border)]`}
                        />
                        <FieldError
                          id="eduInstitution-error"
                          message={eduErrors.eduInstitution}
                        />
                      </div>
                      <div>
                        <FieldLabel
                          htmlFor="eduBoard"
                          label="Board / University"
                          optional
                        />
                        <input
                          id="eduBoard"
                          type="text"
                          value={eduBoard}
                          onChange={(e) => setEduBoard(e.target.value)}
                          className={`${inputBaseClass} border-[var(--color-border)]`}
                        />
                      </div>
                      <div>
                        <FieldLabel
                          htmlFor="eduCourse"
                          label="Course / Programme / Stream"
                          optional
                        />
                        <input
                          id="eduCourse"
                          type="text"
                          value={eduCourse}
                          onChange={(e) => setEduCourse(e.target.value)}
                          className={`${inputBaseClass} border-[var(--color-border)]`}
                        />
                      </div>
                      <div>
                        <FieldLabel
                          htmlFor="eduPassingYear"
                          label="Passing Year"
                          optional
                        />
                        <input
                          id="eduPassingYear"
                          type="number"
                          value={eduPassingYear}
                          onChange={(e) => setEduPassingYear(e.target.value)}
                          className={`${inputBaseClass} border-[var(--color-border)]`}
                        />
                        <FieldError
                          id="eduPassingYear-error"
                          message={eduErrors.eduPassingYear}
                        />
                      </div>
                      <div>
                        <FieldLabel
                          htmlFor="eduStatus"
                          label="Result Status"
                          optional
                        />
                        <select
                          id="eduStatus"
                          value={eduStatus}
                          onChange={(e) =>
                            setEduStatus(
                              e.target.value as AcademicRecordStatus,
                            )
                          }
                          className={`${inputBaseClass} border-[var(--color-border)]`}
                        >
                          <option value="COMPLETED">Completed</option>
                          <option value="IN_PROGRESS">Pursuing</option>
                        </select>
                      </div>
                      <div>
                        <FieldLabel
                          htmlFor="eduMarksObtained"
                          label="Marks Obtained"
                          optional
                        />
                        <input
                          id="eduMarksObtained"
                          type="number"
                          value={eduMarksObtained}
                          onChange={(e) => setEduMarksObtained(e.target.value)}
                          className={`${inputBaseClass} border-[var(--color-border)]`}
                        />
                        <FieldError
                          id="eduMarksObtained-error"
                          message={eduErrors.eduMarksObtained}
                        />
                      </div>
                      <div>
                        <FieldLabel
                          htmlFor="eduMaxMarks"
                          label="Maximum Marks"
                          optional
                        />
                        <input
                          id="eduMaxMarks"
                          type="number"
                          value={eduMaxMarks}
                          onChange={(e) => setEduMaxMarks(e.target.value)}
                          className={`${inputBaseClass} border-[var(--color-border)]`}
                        />
                        <FieldError
                          id="eduMaxMarks-error"
                          message={eduErrors.eduMaxMarks}
                        />
                      </div>
                      <div>
                        <FieldLabel
                          htmlFor="eduGradingScale"
                          label="Grading Scale"
                          optional
                        />
                        <select
                          id="eduGradingScale"
                          value={eduGradingScale}
                          onChange={(e) =>
                            setEduGradingScale(
                              e.target.value as GradingScaleType,
                            )
                          }
                          className={`${inputBaseClass} border-[var(--color-border)]`}
                        >
                          <option value="PERCENTAGE">Percentage</option>
                          <option value="CGPA_10">CGPA (10-point)</option>
                          <option value="CGPA_4">CGPA (4-point)</option>
                          <option value="LETTER_GRADE">Grade</option>
                        </select>
                      </div>
                      <div>
                        <FieldLabel
                          htmlFor="eduPercentage"
                          label="Percentage (%)"
                          optional
                        />
                        <input
                          id="eduPercentage"
                          type="number"
                          step="0.01"
                          value={eduPercentage}
                          onChange={(e) => setEduPercentage(e.target.value)}
                          className={`${inputBaseClass} border-[var(--color-border)]`}
                        />
                        <FieldError
                          id="eduPercentage-error"
                          message={eduErrors.eduPercentage}
                        />
                      </div>
                      {(eduGradingScale === 'CGPA_10' ||
                        eduGradingScale === 'CGPA_4') && (
                        <div>
                          <FieldLabel
                            htmlFor="eduCgpa"
                            label="CGPA"
                            optional
                          />
                          <input
                            id="eduCgpa"
                            type="number"
                            step="0.01"
                            value={eduCgpa}
                            onChange={(e) => setEduCgpa(e.target.value)}
                            className={`${inputBaseClass} border-[var(--color-border)]`}
                          />
                          <FieldError
                            id="eduCgpa-error"
                            message={eduErrors.eduCgpa}
                          />
                        </div>
                      )}
                      {eduGradingScale === 'LETTER_GRADE' && (
                        <div>
                          <FieldLabel
                            htmlFor="eduGrade"
                            label="Grade"
                            optional
                          />
                          <input
                            id="eduGrade"
                            type="text"
                            value={eduGrade}
                            onChange={(e) => setEduGrade(e.target.value)}
                            className={`${inputBaseClass} border-[var(--color-border)]`}
                          />
                        </div>
                      )}
                    </div>
                    <div className="flex justify-end gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          resetEduForm();
                          setShowEduForm(false);
                        }}
                      >
                        Cancel
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => void handleSaveEduRecord()}
                      >
                        Save Record
                      </Button>
                    </div>
                  </div>
                )}

                {/* Saved Academic Records List */}
                <div className="space-y-2">
                  {(educationListQuery.data ?? []).map(
                    (rec: StudentEducationRecord) => (
                      <div
                        key={rec.id}
                        className="p-3 rounded-md border border-[var(--color-border)] flex items-center justify-between gap-3"
                      >
                        <div>
                          <p className="text-sm font-medium text-[var(--color-text)]">
                            {rec.educationLevel?.name ?? 'Qualification'}{' '}
                            {rec.tradeOrCourseName
                              ? `— ${rec.tradeOrCourseName}`
                              : ''}
                          </p>
                          <p className="text-xs text-[var(--color-text-secondary)]">
                            {rec.customInstitutionName ?? 'Institution'} •{' '}
                            {rec.completionStatus}
                            {rec.completionYear
                              ? ` • ${rec.completionYear}`
                              : ''}
                            {rec.percentage != null
                              ? ` • ${rec.percentage}%`
                              : ''}
                            {rec.cgpa != null ? ` • CGPA ${rec.cgpa}` : ''}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setEditingEduId(rec.id);
                              setEduLevelId(rec.educationLevelId);
                              setEduInstitution(
                                rec.customInstitutionName ?? '',
                              );
                              setEduBoard(rec.customBoardName ?? '');
                              setEduCourse(rec.tradeOrCourseName ?? '');
                              setEduPassingYear(
                                rec.completionYear
                                  ? String(rec.completionYear)
                                  : '',
                              );
                              setEduStatus(rec.completionStatus);
                              setEduGradingScale(rec.gradingScale);
                              setEduPercentage(
                                rec.percentage != null
                                  ? String(rec.percentage)
                                  : '',
                              );
                              setEduCgpa(
                                rec.cgpa != null ? String(rec.cgpa) : '',
                              );
                              setEduGrade(rec.grade ?? '');
                              setShowEduForm(true);
                            }}
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => void handleDeleteEduRecord(rec.id)}
                          >
                            <Trash2 className="h-3.5 w-3.5 text-red-600" />
                          </Button>
                        </div>
                      </div>
                    ),
                  )}
                </div>
              </div>
            )}

            {/* Step 5: Examination Records */}
            {step === 5 && (
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-semibold text-[var(--color-text)]">
                      Step 5 — Entrance Examination Records
                    </h2>
                    <p className="text-xs text-[var(--color-text-secondary)] mt-0.5">
                      Supports Medical, Engineering, Management, Law,
                      Agriculture, University, and Professional exams.
                    </p>
                  </div>
                  {examParticipation !== 'NO' && (
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => {
                        resetExamForm();
                        setShowExamForm(true);
                      }}
                    >
                      <Plus className="h-4 w-4 mr-1" />
                      Add Examination Record
                    </Button>
                  )}
                </div>

                <div className="p-3.5 rounded-md border border-[var(--color-border)] bg-[var(--color-surface-secondary)]/30 space-y-2">
                  <p className="text-xs font-semibold text-[var(--color-text)]">
                    Have you appeared for any entrance examination?
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {[
                      { value: 'YES', label: 'Yes, I have appeared' },
                      {
                        value: 'PREPARING',
                        label: 'I am preparing for an upcoming exam',
                      },
                      {
                        value: 'NO',
                        label: 'I have not appeared for any exam yet',
                      },
                    ].map((opt) => (
                      <label
                        key={opt.value}
                        className={`flex items-center gap-2 p-2.5 rounded-md border text-xs cursor-pointer ${
                          examParticipation === opt.value
                            ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/5 font-medium text-[var(--color-text)]'
                            : 'border-[var(--color-border)] text-[var(--color-text-secondary)]'
                        }`}
                      >
                        <input
                          type="radio"
                          name="examParticipation"
                          checked={examParticipation === opt.value}
                          onChange={() => {
                            const val = opt.value as 'YES' | 'PREPARING' | 'NO';
                            setExamParticipation(val);
                            setNoEntranceExamsYet(
                              val === 'NO' || val === 'PREPARING',
                            );
                            setHasUnsavedChanges(true);
                            if (val === 'NO') setShowExamForm(false);
                          }}
                        />
                        <span>{opt.label}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {errors.examinationRecords && (
                  <p role="alert" className="text-xs text-red-600">
                    {errors.examinationRecords}
                  </p>
                )}

                {showExamForm && (
                  <div className="p-4 rounded-md border border-[var(--color-border)] space-y-4 bg-[var(--color-surface-secondary)]/40">
                    <h3 className="text-sm font-semibold text-[var(--color-text)]">
                      {editingExamId
                        ? 'Edit Examination Record'
                        : 'New Examination Record'}
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <FieldLabel
                          htmlFor="examCategoryId"
                          label="Examination Category"
                          optional
                        />
                        <select
                          id="examCategoryId"
                          value={examCategoryId}
                          onChange={(e) => {
                            setExamCategoryId(e.target.value);
                            setExamMasterId('');
                          }}
                          className={`${inputBaseClass} border-[var(--color-border)]`}
                        >
                          <option value="">All Categories</option>
                          {examCategoriesQuery.data?.map((cat) => (
                            <option key={cat.id} value={cat.id}>
                              {cat.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <FieldLabel
                          htmlFor="examMasterId"
                          label="Examination"
                          required
                        />
                        <select
                          id="examMasterId"
                          value={examMasterId}
                          onChange={(e) => setExamMasterId(e.target.value)}
                          className={`${inputBaseClass} border-[var(--color-border)]`}
                        >
                          <option value="">Other / Custom Examination</option>
                          {(examsMasterQuery.data ?? [])
                            .filter(
                              (ex) =>
                                !examCategoryId ||
                                ex.categoryId === examCategoryId,
                            )
                            .map((ex) => (
                              <option key={ex.id} value={ex.id}>
                                {ex.shortName
                                  ? `${ex.shortName} — ${ex.name}`
                                  : ex.name}
                              </option>
                            ))}
                        </select>
                        <FieldError
                          id="examMasterId-error"
                          message={examErrors.examMasterId}
                        />
                      </div>

                      {!examMasterId && (
                        <div>
                          <FieldLabel
                            htmlFor="customExamName"
                            label="Custom Examination Name"
                            required
                          />
                          <input
                            id="customExamName"
                            type="text"
                            value={customExamName}
                            onChange={(e) => setCustomExamName(e.target.value)}
                            className={`${inputBaseClass} border-[var(--color-border)]`}
                          />
                        </div>
                      )}

                      <div>
                        <FieldLabel
                          htmlFor="examYear"
                          label="Examination Year"
                          required
                        />
                        <input
                          id="examYear"
                          type="number"
                          value={examYear}
                          onChange={(e) => setExamYear(e.target.value)}
                          placeholder="e.g. 2026"
                          className={`${inputBaseClass} border-[var(--color-border)]`}
                        />
                        <FieldError
                          id="examYear-error"
                          message={examErrors.examYear}
                        />
                      </div>

                      <div>
                        <FieldLabel
                          htmlFor="examSession"
                          label="Session / Attempt"
                          optional
                        />
                        <input
                          id="examSession"
                          type="text"
                          value={examSession}
                          onChange={(e) => setExamSession(e.target.value)}
                          placeholder="e.g. Session 1 / Jan"
                          className={`${inputBaseClass} border-[var(--color-border)]`}
                        />
                      </div>

                      <div>
                        <FieldLabel
                          htmlFor="examPaper"
                          label="Paper / Subject"
                          optional
                        />
                        <input
                          id="examPaper"
                          type="text"
                          value={examPaper}
                          onChange={(e) => setExamPaper(e.target.value)}
                          placeholder="e.g. Paper 1 (B.E./B.Tech) / CS"
                          className={`${inputBaseClass} border-[var(--color-border)]`}
                        />
                      </div>

                      <div>
                        <FieldLabel
                          htmlFor="examRegNo"
                          label="Registration / Application Number"
                          optional
                        />
                        <input
                          id="examRegNo"
                          type="text"
                          value={examRegNo}
                          onChange={(e) => setExamRegNo(e.target.value)}
                          className={`${inputBaseClass} border-[var(--color-border)]`}
                        />
                      </div>

                      <div>
                        <FieldLabel
                          htmlFor="examParticipationStatus"
                          label="Examination Status"
                          required
                        />
                        <select
                          id="examParticipationStatus"
                          value={examParticipationStatus}
                          onChange={(e) =>
                            setExamParticipationStatus(
                              e.target.value as
                                | 'REGISTERED'
                                | 'APPEARED'
                                | 'AWAITING_RESULT'
                                | 'RESULT_DECLARED',
                            )
                          }
                          className={`${inputBaseClass} border-[var(--color-border)]`}
                        >
                          <option value="REGISTERED">Registered</option>
                          <option value="APPEARED">Appeared</option>
                          <option value="AWAITING_RESULT">
                            Awaiting Result
                          </option>
                          <option value="RESULT_DECLARED">
                            Result Declared
                          </option>
                        </select>
                      </div>

                      {examParticipationStatus === 'RESULT_DECLARED' && (
                        <>
                          <div>
                            <FieldLabel
                              htmlFor="examStatus"
                              label="Qualification Status"
                              optional
                            />
                            <select
                              id="examStatus"
                              value={examStatus}
                              onChange={(e) =>
                                setExamStatus(
                                  e.target.value as StudentExamQualificationStatus,
                                )
                              }
                              className={`${inputBaseClass} border-[var(--color-border)]`}
                            >
                              <option value="QUALIFIED">Qualified</option>
                              <option value="NOT_QUALIFIED">
                                Not Qualified
                              </option>
                              <option value="APPEARED">Not Applicable</option>
                            </select>
                          </div>

                          <div>
                            <FieldLabel
                              htmlFor="examScore"
                              label="Marks Obtained"
                              optional
                            />
                            <input
                              id="examScore"
                              type="number"
                              value={examScore}
                              onChange={(e) => setExamScore(e.target.value)}
                              className={`${inputBaseClass} border-[var(--color-border)]`}
                            />
                          </div>

                          <div>
                            <FieldLabel
                              htmlFor="examMaxScore"
                              label="Maximum Marks"
                              optional
                            />
                            <input
                              id="examMaxScore"
                              type="number"
                              value={examMaxScore}
                              onChange={(e) => setExamMaxScore(e.target.value)}
                              className={`${inputBaseClass} border-[var(--color-border)]`}
                            />
                          </div>

                          <div>
                            <FieldLabel
                              htmlFor="examPercentile"
                              label="Percentile"
                              optional
                            />
                            <input
                              id="examPercentile"
                              type="number"
                              step="0.01"
                              value={examPercentile}
                              onChange={(e) =>
                                setExamPercentile(e.target.value)
                              }
                              className={`${inputBaseClass} border-[var(--color-border)]`}
                            />
                            <FieldError
                              id="examPercentile-error"
                              message={examErrors.examPercentile}
                            />
                          </div>

                          <div>
                            <FieldLabel
                              htmlFor="examRank"
                              label="All India Rank (AIR)"
                              optional
                            />
                            <input
                              id="examRank"
                              type="number"
                              value={examRank}
                              onChange={(e) => setExamRank(e.target.value)}
                              className={`${inputBaseClass} border-[var(--color-border)]`}
                            />
                            <FieldError
                              id="examRank-error"
                              message={examErrors.examRank}
                            />
                          </div>

                          <div>
                            <FieldLabel
                              htmlFor="examStateRank"
                              label="State Rank"
                              optional
                            />
                            <input
                              id="examStateRank"
                              type="number"
                              value={examStateRank}
                              onChange={(e) => setExamStateRank(e.target.value)}
                              className={`${inputBaseClass} border-[var(--color-border)]`}
                            />
                          </div>

                          <div>
                            <FieldLabel
                              htmlFor="examCategoryRank"
                              label="Category Rank"
                              optional
                            />
                            <input
                              id="examCategoryRank"
                              type="number"
                              value={examCategoryRank}
                              onChange={(e) =>
                                setExamCategoryRank(e.target.value)
                              }
                              className={`${inputBaseClass} border-[var(--color-border)]`}
                            />
                          </div>
                        </>
                      )}
                    </div>
                    <div className="flex justify-end gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          resetExamForm();
                          setShowExamForm(false);
                        }}
                      >
                        Cancel
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => void handleSaveExamRecord()}
                      >
                        Save Record
                      </Button>
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  {(examListQuery.data ?? []).map(
                    (rec: StudentExaminationRecord) => (
                      <div
                        key={rec.id}
                        className="p-3 rounded-md border border-[var(--color-border)] flex items-center justify-between gap-3"
                      >
                        <div>
                          <p className="text-sm font-medium text-[var(--color-text)]">
                            {rec.customExaminationName ?? 'Entrance Examination'}{' '}
                            {rec.academicYear ? `(${rec.academicYear})` : ''}
                          </p>
                          <p className="text-xs text-[var(--color-text-secondary)]">
                            Status: {rec.qualificationStatus}
                            {rec.score != null ? ` • Score: ${rec.score}` : ''}
                            {rec.percentile != null
                              ? ` • ${rec.percentile}%ile`
                              : ''}
                            {rec.rank != null ? ` • Rank: ${rec.rank}` : ''}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setEditingExamId(rec.id);
                              setExamMasterId(rec.examinationId ?? '');
                              setCustomExamName(
                                rec.customExaminationName ?? '',
                              );
                              setExamYear(
                                rec.academicYear ? String(rec.academicYear) : '',
                              );
                              setExamScore(
                                rec.score != null ? String(rec.score) : '',
                              );
                              setExamMaxScore(
                                rec.maxScore != null ? String(rec.maxScore) : '',
                              );
                              setExamPercentile(
                                rec.percentile != null
                                  ? String(rec.percentile)
                                  : '',
                              );
                              setExamRank(
                                rec.rank != null ? String(rec.rank) : '',
                              );
                              setExamStatus(rec.qualificationStatus);
                              setShowExamForm(true);
                            }}
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => void handleDeleteExamRecord(rec.id)}
                          >
                            <Trash2 className="h-3.5 w-3.5 text-red-600" />
                          </Button>
                        </div>
                      </div>
                    ),
                  )}
                </div>
              </div>
            )}

            {/* Step 6: Education & Career Preferences */}
            {step === 6 && (
              <div className="space-y-5">
                <div>
                  <h2 className="text-base font-semibold text-[var(--color-text)]">
                    Step 6 — Education & Career Preferences
                  </h2>
                  <p className="text-xs text-[var(--color-text-secondary)] mt-0.5">
                    Select your preferred pathways, locations, and budget.
                    Undecided options are supported.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <FieldLabel
                      htmlFor="desiredEducationLevelId"
                      label="Preferred Education Level"
                      optional
                    />
                    <select
                      id="desiredEducationLevelId"
                      value={desiredEducationLevelId}
                      onChange={(e) =>
                        setDesiredEducationLevelId(e.target.value)
                      }
                      className={`${inputBaseClass} border-[var(--color-border)]`}
                    >
                      <option value="">Undecided / No Preference</option>
                      {levelsQuery.data?.map((l) => (
                        <option key={l.id} value={l.id}>
                          {l.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <FieldLabel
                      htmlFor="preferredCourse"
                      label="Preferred Course / Programme"
                      required
                    />
                    <input
                      id="preferredCourse"
                      type="text"
                      value={preferredCourse}
                      onChange={(e) => {
                        setPreferredCourse(e.target.value);
                        if (errors.preferredCourse)
                          setErrors((p) => ({ ...p, preferredCourse: '' }));
                      }}
                      placeholder="e.g. B.Tech CSE, MBBS, B.Com, or Undecided"
                      aria-invalid={Boolean(errors.preferredCourse)}
                      className={`${inputBaseClass} ${
                        errors.preferredCourse
                          ? 'border-red-500'
                          : 'border-[var(--color-border)]'
                      }`}
                    />
                    <FieldError
                      id="preferredCourse-error"
                      message={errors.preferredCourse}
                    />
                  </div>

                  <div>
                    <FieldLabel
                      htmlFor="preferredInstitutionType"
                      label="Preferred Institution Ownership"
                      optional
                    />
                    <select
                      id="preferredInstitutionType"
                      value={preferredInstitutionType}
                      onChange={(e) =>
                        setPreferredInstitutionType(e.target.value)
                      }
                      className={`${inputBaseClass} border-[var(--color-border)]`}
                    >
                      <option value="NO_PREFERENCE">No Preference</option>
                      <option value="GOVERNMENT">Government</option>
                      <option value="PRIVATE">Private</option>
                    </select>
                  </div>

                  <div>
                    <FieldLabel
                      htmlFor="intendedAdmissionYear"
                      label="Intended Admission Year"
                      required
                    />
                    <input
                      id="intendedAdmissionYear"
                      type="number"
                      value={intendedAdmissionYear}
                      onChange={(e) => {
                        setIntendedAdmissionYear(e.target.value);
                        if (errors.intendedAdmissionYear)
                          setErrors((p) => ({
                            ...p,
                            intendedAdmissionYear: '',
                          }));
                      }}
                      className={`${inputBaseClass} ${
                        errors.intendedAdmissionYear
                          ? 'border-red-500'
                          : 'border-[var(--color-border)]'
                      }`}
                    />
                    <FieldError
                      id="intendedAdmissionYear-error"
                      message={errors.intendedAdmissionYear}
                    />
                  </div>

                  <div>
                    <FieldLabel
                      htmlFor="minAnnualBudget"
                      label="Minimum Annual Budget (INR)"
                      optional
                    />
                    <input
                      id="minAnnualBudget"
                      type="number"
                      value={minAnnualBudget}
                      onChange={(e) => setMinAnnualBudget(e.target.value)}
                      className={`${inputBaseClass} border-[var(--color-border)]`}
                    />
                    <FieldError
                      id="minAnnualBudget-error"
                      message={errors.minAnnualBudget}
                    />
                  </div>

                  <div>
                    <FieldLabel
                      htmlFor="maxAnnualBudget"
                      label="Maximum Annual Budget (INR)"
                      optional
                    />
                    <input
                      id="maxAnnualBudget"
                      type="number"
                      value={maxAnnualBudget}
                      onChange={(e) => setMaxAnnualBudget(e.target.value)}
                      className={`${inputBaseClass} border-[var(--color-border)]`}
                    />
                    <FieldError
                      id="maxAnnualBudget-error"
                      message={errors.maxAnnualBudget}
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <FieldLabel
                      htmlFor="careerInterests"
                      label="Career Interests"
                      optional
                    />
                    <input
                      id="careerInterests"
                      type="text"
                      value={careerInterests}
                      onChange={(e) => setCareerInterests(e.target.value)}
                      placeholder="e.g. Software Engineering, Healthcare, Finance, or Undecided"
                      className={`${inputBaseClass} border-[var(--color-border)]`}
                    />
                  </div>
                </div>

                <div>
                  <FieldLabel label="Interested Streams" optional />
                  <div className="flex flex-wrap gap-2 mt-1">
                    {streamsQuery.data?.map((st) => {
                      const selected = preferredStreamIds.includes(st.id);
                      return (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() =>
                            setPreferredStreamIds((prev) =>
                              selected
                                ? prev.filter((id) => id !== st.id)
                                : [...prev, st.id],
                            )
                          }
                          className={`px-3 py-1.5 rounded-full text-xs border transition-colors ${
                            selected
                              ? 'bg-[var(--color-primary)] text-white border-[var(--color-primary)]'
                              : 'border-[var(--color-border)] text-[var(--color-text)]'
                          }`}
                        >
                          {st.name}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                  <label className="flex items-center gap-2 text-sm text-[var(--color-text)]">
                    <input
                      type="checkbox"
                      checked={hostelRequired}
                      onChange={(e) => setHostelRequired(e.target.checked)}
                    />
                    Hostel Required
                  </label>
                  <label className="flex items-center gap-2 text-sm text-[var(--color-text)]">
                    <input
                      type="checkbox"
                      checked={scholarshipInterest}
                      onChange={(e) => setScholarshipInterest(e.target.checked)}
                    />
                    Scholarship Interest
                  </label>
                  <label className="flex items-center gap-2 text-sm text-[var(--color-text)]">
                    <input
                      type="checkbox"
                      checked={counsellingInterest}
                      onChange={(e) => setCounsellingInterest(e.target.checked)}
                    />
                    Counselling Interest
                  </label>
                </div>
              </div>
            )}

            {/* Step 7: Review & Complete */}
            {step === 7 && (
              <div className="space-y-5">
                <div>
                  <h2 className="text-base font-semibold text-[var(--color-text)]">
                    Step 7 — Review & Complete Profile
                  </h2>
                  <p className="text-xs text-[var(--color-text-secondary)] mt-0.5">
                    Review your saved information. Click Edit on any section to
                    make changes.
                  </p>
                </div>

                {(completion?.pendingSections.length ?? 0) > 0 && (
                  <div className="p-3 rounded-md border border-amber-300 bg-amber-50 text-amber-900 text-xs flex items-start gap-2">
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold">
                        Pending required sections:
                      </p>
                      <p>{completion?.pendingSections.join(', ')}</p>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {[
                    {
                      stepId: 1,
                      title: 'Personal Information',
                      lines: [
                        `Name: ${fullName || 'Not set'}`,
                        `DOB: ${dateOfBirth || 'Not set'}`,
                        `Language: ${preferredLanguage}`,
                      ],
                    },
                    {
                      stepId: 2,
                      title: 'Location & Domicile',
                      lines: [
                        `PIN Code: ${postalCode || 'Not set'}`,
                        `Country/State: ${countryId ? 'Configured' : 'Not set'}`,
                      ],
                    },
                    {
                      stepId: 3,
                      title: 'Current Education',
                      lines: [
                        `Institution: ${currentInstitutionName || 'Not set'}`,
                        `Status: ${currentEducationStatus}`,
                      ],
                    },
                    {
                      stepId: 4,
                      title: 'Academic History',
                      lines: [
                        noPreviousAcademicRecords
                          ? 'Marked as Not Applicable'
                          : `${educationListQuery.data?.length ?? 0} record(s) saved`,
                      ],
                    },
                    {
                      stepId: 5,
                      title: 'Examination Records',
                      lines: [
                        noEntranceExamsYet
                          ? 'No entrance exams appeared yet'
                          : `${examListQuery.data?.length ?? 0} record(s) saved`,
                      ],
                    },
                    {
                      stepId: 6,
                      title: 'Education Preferences',
                      lines: [
                        `Course: ${preferredCourse || 'Not set'}`,
                        `Admission Year: ${intendedAdmissionYear || 'Not set'}`,
                      ],
                    },
                  ].map((sec) => (
                    <div
                      key={sec.stepId}
                      className="p-3.5 rounded-md border border-[var(--color-border)] flex flex-col justify-between gap-2"
                    >
                      <div>
                        <div className="flex items-center justify-between">
                          <h3 className="text-sm font-semibold text-[var(--color-text)]">
                            {sec.title}
                          </h3>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setStep(sec.stepId)}
                          >
                            Edit
                          </Button>
                        </div>
                        <ul className="mt-2 space-y-1 text-xs text-[var(--color-text-secondary)]">
                          {sec.lines.map((line) => (
                            <li key={line}>{line}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Consistent Footer */}
            <div className="mt-6 pt-4 border-t border-[var(--color-border)] flex flex-wrap items-center justify-between gap-3">
              <Button
                type="button"
                variant="outline"
                disabled={step === 1 || saving}
                onClick={() => {
                  setErrors({});
                  setStep((s) => Math.max(1, s - 1));
                }}
              >
                <ChevronLeft className="h-4 w-4 mr-1" />
                Previous
              </Button>

              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  loading={saving}
                  onClick={() => void handleSaveAsDraft()}
                >
                  <Save className="h-4 w-4 mr-1" />
                  Save as Draft
                </Button>

                {step < 7 ? (
                  <Button
                    type="button"
                    loading={saving}
                    onClick={() => void handleSaveAndNext()}
                  >
                    Save & Next
                    <ChevronRight className="h-4 w-4 ml-1" />
                  </Button>
                ) : percentage < 100 ? (
                  <Button
                    type="button"
                    loading={saving}
                    onClick={() => void handleCompleteProfile()}
                  >
                    <Sparkles className="h-4 w-4 mr-1" />
                    Complete Profile
                  </Button>
                ) : hasUnsavedChanges ? (
                  <Button
                    type="button"
                    loading={saving}
                    onClick={() => void handleSaveAsDraft()}
                  >
                    <Save className="h-4 w-4 mr-1" />
                    Save Changes
                  </Button>
                ) : (
                  <Button
                    type="button"
                    onClick={() => router.push('/student/dashboard')}
                  >
                    Back to Dashboard
                    <ChevronRight className="h-4 w-4 ml-1" />
                  </Button>
                )}
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
