'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import { LocationAutocomplete } from '@/components/ui/location-autocomplete';
import { useRouter, useSearchParams } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  BookOpen,
  Building2,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Compass,
  Edit3,
  FileCheck2,
  GraduationCap,
  Info,
  Mail,
  MapPin,
  Phone,
  Plus,
  Save,
  Search,
  ShieldCheck,
  Sparkles,
  Target,
  Trash2,
  Upload,
  User,
  Wallet,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ErrorState, Skeleton } from '@/components/ui/states';
import { ApiClientError } from '@/lib/api-client';
import { useAuthenticatedPhoto } from '@/hooks/use-authenticated-photo';
import { getApiOrigin } from '@/lib/env';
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
  {
    id: 1,
    key: 'basic_info',
    title: 'Personal & Contact',
    subtitle: 'Identity & verified contacts',
    icon: User,
  },
  {
    id: 2,
    key: 'location',
    title: 'Location & Domicile',
    subtitle: 'Residence & eligibility state',
    icon: MapPin,
  },
  {
    id: 3,
    key: 'current_education',
    title: 'Current Education',
    subtitle: 'Present level & institution',
    icon: GraduationCap,
  },
  {
    id: 4,
    key: 'academic_history',
    title: 'Academic History',
    subtitle: 'Past qualifications & marks',
    icon: BookOpen,
  },
  {
    id: 5,
    key: 'examination_records',
    title: 'Examination Records',
    subtitle: 'Entrance tests & scores',
    icon: FileCheck2,
  },
  {
    id: 6,
    key: 'education_preferences',
    title: 'Education Preferences',
    subtitle: 'Streams, budget & goals',
    icon: Compass,
  },
  {
    id: 7,
    key: 'review',
    title: 'Review & Complete',
    subtitle: 'Summary & readiness check',
    icon: ShieldCheck,
  },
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

const LANGUAGE_LABELS: Record<string, string> = {
  en: 'English',
  hi: 'Hindi',
  kn: 'Kannada',
  ta: 'Tamil',
  te: 'Telugu',
  mr: 'Marathi',
};

const GENDER_LABELS: Record<string, string> = {
  FEMALE: 'Female',
  MALE: 'Male',
  OTHER: 'Other',
};

const EDU_STATUS_LABELS: Record<string, string> = {
  PURSUING: 'Pursuing',
  COMPLETED: 'Completed',
  DISTANCE_ONLINE: 'Distance / Online Education',
};

const OWNERSHIP_LABELS: Record<string, string> = {
  NO_PREFERENCE: 'No Preference',
  GOVERNMENT: 'Government',
  PRIVATE: 'Private',
};

function formatDateDisplay(iso: string): string {
  if (!iso) return 'Not set';
  const parts = iso.slice(0, 10).split('-');
  if (parts.length !== 3) return iso;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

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
      className="block text-xs font-semibold text-slate-700 mb-1.5"
    >
      {label}
      {required && <span className="text-rose-600 ml-0.5">*</span>}
      {optional && (
        <span className="text-slate-400 font-normal ml-1.5">(Optional)</span>
      )}
    </label>
  );
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p
      id={id}
      role="alert"
      className="mt-1.5 text-xs font-medium text-rose-600 flex items-center gap-1"
    >
      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
      <span>{message}</span>
    </p>
  );
}

const inputBaseClass =
  'edu-input w-full h-11 px-3.5 text-sm rounded-xl border bg-white text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 disabled:bg-slate-50 disabled:text-slate-500 disabled:cursor-not-allowed';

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
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const pendingFocusFieldRef = useRef<string | null>(null);

  useEffect(() => {
    const fieldKey = pendingFocusFieldRef.current;
    if (!fieldKey) return;
    pendingFocusFieldRef.current = null;
    const timer = window.setTimeout(() => {
      const container = document.querySelector<HTMLElement>(
        `[data-field="${fieldKey}"], #${CSS.escape(fieldKey)}, [name="${CSS.escape(fieldKey)}"]`,
      );
      if (container) {
        container.scrollIntoView({ behavior: 'smooth', block: 'center' });
        const focusable =
          container.matches('input, select, textarea, button')
            ? container
            : container.querySelector<HTMLElement>(
                'input, select, textarea, button',
              );
        focusable?.focus({ preventScroll: true });
      }
    }, 120);
    return () => window.clearTimeout(timer);
  }, [step]);
  const [saving, setSaving] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<{
    type: 'edu' | 'exam';
    id: string;
    label: string;
  } | null>(null);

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
  const authenticatedPhotoUrl = useAuthenticatedPhoto(profileImageUrl);
  const displayPhotoUrl = photoPreview || authenticatedPhotoUrl;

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
  const [pinLookupResults, setPinLookupResults] = useState<
    Array<{
      Name: string;
      Block?: string;
      District?: string;
      State?: string;
    }>
  >([]);
  const [pinLookupLoading, setPinLookupLoading] = useState(false);
  const [pinLookupError, setPinLookupError] = useState<string | null>(null);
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
  const [streamSearch, setStreamSearch] = useState('');
  const [preferredStateIds, setPreferredStateIds] = useState<string[]>([]);
  const [preferredCourse, setPreferredCourse] = useState('');
  const [preferredInstitutionType, setPreferredInstitutionType] =
    useState('NO_PREFERENCE');
  const [minAnnualBudget, setMinAnnualBudget] = useState('');
  const [maxAnnualBudget, setMaxAnnualBudget] = useState('');
  const [hostelRequired, setHostelRequired] = useState(false);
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
    enabled: /^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(districtId),
  });
  const citiesQuery = useQuery({
    queryKey: ['master-cities', districtId],
    queryFn: () => studentService.listCities(districtId || undefined),
    enabled: /^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(districtId),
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
      const rawImg = String(
        up.profileImageUrl ||
          user?.profile?.profileImageUrl ||
          draftData.profileImageUrl ||
          '',
      );
      const apiOrigin = getApiOrigin();
      setProfileImageUrl(
        rawImg.startsWith('/api/') ? `${apiOrigin}${rawImg}` : rawImg,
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

  const validateAllSections = () => {
    const incompleteSections: Array<{
      stepId: number;
      stepTitle: string;
      errors: Record<string, string>;
      missingCount: number;
      firstFieldKey: string;
      firstErrorMessage: string;
    }> = [];
    let totalMissingCount = 0;

    for (let s = 1; s <= 6; s += 1) {
      const stepErrors = validateStep(s);
      const keys = Object.keys(stepErrors);
      if (keys.length > 0) {
        const stepMeta = STEPS.find((item) => item.id === s);
        totalMissingCount += keys.length;
        incompleteSections.push({
          stepId: s,
          stepTitle: stepMeta?.title ?? `Step ${s}`,
          errors: stepErrors,
          missingCount: keys.length,
          firstFieldKey: keys[0],
          firstErrorMessage: stepErrors[keys[0]],
        });
      }
    }

    return { incompleteSections, totalMissingCount };
  };

  const navigateToFixSection = (
    targetStep: number,
    fieldKey: string,
    stepErrors?: Record<string, string>,
  ) => {
    const resolvedErrors = stepErrors ?? validateStep(targetStep);
    setErrors(resolvedErrors);
    pendingFocusFieldRef.current = fieldKey;
    setStep(targetStep);
  };

  const handleCompleteProfile = async () => {
    if (saving) return;
    const { incompleteSections } = validateAllSections();
    if (incompleteSections.length > 0) {
      const first = incompleteSections[0];
      navigateToFixSection(first.stepId, first.firstFieldKey, first.errors);
      toast.error(
        `Please complete your ${first.stepTitle} — ${first.firstErrorMessage}`,
      );
      return;
    }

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
      percentage: eduPercentage !== '' ? Number(eduPercentage) : undefined,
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
    if (
      examRank !== '' &&
      (Number(examRank) <= 0 || !Number.isInteger(Number(examRank)))
    ) {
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

  const handleConfirmDelete = async () => {
    if (!confirmDelete) return;
    try {
      if (confirmDelete.type === 'edu') {
        await studentService.deleteEducation(confirmDelete.id);
        toast.success('Academic record deleted.');
      } else {
        await studentService.deleteExamination(confirmDelete.id);
        toast.success('Examination record deleted.');
      }
      setConfirmDelete(null);
      await invalidateAll();
    } catch (err) {
      toast.error(
        err instanceof ApiClientError ? err.message : 'Failed to delete record.',
      );
    }
  };

  const resolvedNames = useMemo(() => {
    const countryName =
      countriesQuery.data?.find((c) => c.id === countryId)?.name ?? 'Not set';
    const stateName =
      allStatesQuery.data?.find((s) => s.id === stateId)?.name ?? 'Not set';
    const districtName =
      districtsQuery.data?.find((d) => d.id === districtId)?.name ?? '';
    const domicileName =
      allStatesQuery.data?.find((s) => s.id === domicileStateId)?.name ??
      'Same as residential';
    const levelName =
      levelsQuery.data?.find((l) => l.id === currentEducationLevelId)?.name ??
      'Not set';
    const currentStreamName =
      streamsQuery.data?.find((s) => s.id === currentStreamId)?.name ?? '';
    const desiredLevelName =
      levelsQuery.data?.find((l) => l.id === desiredEducationLevelId)?.name ??
      'Undecided / No Preference';
    return {
      countryName,
      stateName,
      districtName,
      domicileName,
      levelName,
      currentStreamName,
      desiredLevelName,
    };
  }, [
    countriesQuery.data,
    countryId,
    allStatesQuery.data,
    stateId,
    districtsQuery.data,
    districtId,
    domicileStateId,
    levelsQuery.data,
    currentEducationLevelId,
    desiredEducationLevelId,
    streamsQuery.data,
    currentStreamId,
  ]);

  const filteredStreams = useMemo(() => {
    const all = streamsQuery.data ?? [];
    if (!streamSearch.trim()) return all;
    const q = streamSearch.trim().toLowerCase();
    return all.filter((s) => s.name.toLowerCase().includes(q));
  }, [streamsQuery.data, streamSearch]);

  if (profileQuery.isLoading || completionQuery.isLoading) {
    return (
      <div className="w-full max-w-[1440px] space-y-6">
        <Skeleton className="h-32 w-full rounded-2xl" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <Skeleton className="h-96 lg:col-span-3 rounded-2xl" />
          <Skeleton className="h-[520px] lg:col-span-9 rounded-2xl" />
        </div>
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
  const completedStepsCount = STEPS.slice(0, 6).filter((s) =>
    completedSet.has(s.key),
  ).length;
  const activeStepMeta = STEPS[step - 1];
  const ActiveStepIcon = activeStepMeta.icon;
  const initials = (fullName || user?.profile?.fullName || 'S')
    .trim()
    .split(/\s+/)
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  const ringRadius = 26;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset =
    ringCircumference - (percentage / 100) * ringCircumference;

  return (
    <div
      className="w-full max-w-[1440px] space-y-6"
      ref={formContainerRef}
    >
      {/* 1. Premium Dark Navy Profile Overview Header */}
      <section className="relative overflow-hidden rounded-3xl bg-[#17213C] p-5 sm:p-6 text-white shadow-md border border-[#17213C]">
        {/* Subtle Academic SVG Decorative Element */}
        <svg
          aria-hidden="true"
          viewBox="0 0 220 120"
          className="pointer-events-none absolute right-4 bottom-0 h-28 w-auto opacity-10 text-[#EDE9FE]"
          fill="currentColor"
        >
          <path d="M110 10L20 50L110 90L200 50L110 10Z" />
          <path d="M50 68V96C50 108 77 118 110 118C143 118 170 108 170 96V68L110 95L50 68Z" />
        </svg>
        <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="flex items-center gap-4 min-w-0">
            <div className="h-14 w-14 rounded-2xl overflow-hidden bg-white/10 border border-white/20 text-[#EDE9FE] flex items-center justify-center text-lg font-bold shrink-0">
              {displayPhotoUrl ? (
                <Image
                  src={displayPhotoUrl}
                  alt={fullName || 'Student'}
                  width={56}
                  height={56}
                  unoptimized
                  className="h-full w-full object-cover"
                />
              ) : (
                initials
              )}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg sm:text-xl font-bold tracking-tight text-white truncate">
                  {fullName || 'Student Profile'}
                </h1>
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                    user?.mobileVerified
                      ? 'bg-[#0D9488]/20 text-[#5EEAD4] border-[#0D9488]/40'
                      : 'bg-[#F59E0B]/20 text-[#FCD34D] border-[#F59E0B]/40'
                  }`}
                >
                  {user?.mobileVerified ? (
                    <ShieldCheck className="h-3 w-3" />
                  ) : (
                    <Sparkles className="h-3 w-3" />
                  )}
                  {user?.mobileVerified ? 'Verified' : 'Pending'}
                </span>
                {hasUnsavedChanges && (
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#F59E0B]/20 text-[#FCD34D] border border-[#F59E0B]/40">
                    Changes not yet saved
                  </span>
                )}
              </div>
              <p className="mt-1 text-xs sm:text-sm text-[#EDE9FE]/90">
                {percentage === 100
                  ? 'Your student profile is ready.'
                  : 'Complete your profile to unlock a more personalised education experience.'}
              </p>
              {lastSavedAt && (
                <p className="mt-1 text-[11px] text-[#EDE9FE]/70">
                  Last saved {new Date(lastSavedAt).toLocaleString()}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-4 rounded-2xl bg-white/10 border border-white/15 px-4 py-3 shrink-0 self-start md:self-center">
            <div className="relative h-16 w-16 flex items-center justify-center">
              <svg className="h-16 w-16 -rotate-90" viewBox="0 0 64 64">
                <circle
                  cx="32"
                  cy="32"
                  r={ringRadius}
                  fill="none"
                  stroke="rgba(255,255,255,0.2)"
                  strokeWidth="6"
                />
                <circle
                  cx="32"
                  cy="32"
                  r={ringRadius}
                  fill="none"
                  stroke={percentage === 100 ? '#0D9488' : '#EDE9FE'}
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  className="transition-all duration-500"
                />
              </svg>
              <span className="absolute text-sm font-bold text-white">
                {percentage}%
              </span>
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#EDE9FE]">
                {percentage}% Complete
              </p>
              <p className="text-sm font-bold text-white">
                {completion?.completionStatus ?? 'INCOMPLETE'}
              </p>
              <p className="text-[11px] text-[#EDE9FE]/80">
                {completedStepsCount} of 6 sections ready
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Mobile Compact Stepper + Expandable 7-Section Drawer */}
      <div className="lg:hidden">
        <div className="rounded-2xl bg-white border border-slate-200/90 p-3.5 shadow-2xs">
          <button
            type="button"
            onClick={() => setMobileNavOpen((o) => !o)}
            className="w-full flex items-center justify-between gap-3 text-left"
          >
            <div className="flex items-center gap-3 min-w-0">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                <ActiveStepIcon className="h-4.5 w-4.5" />
              </span>
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600">
                  Step {step} of {STEPS.length}
                </p>
                <p className="text-sm font-semibold text-slate-900 truncate">
                  {activeStepMeta.title}
                </p>
              </div>
            </div>
            <ChevronDown
              className={`h-4 w-4 text-slate-500 transition-transform ${
                mobileNavOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          {mobileNavOpen && (
            <div className="mt-3 pt-3 border-t border-slate-100 space-y-1">
              {STEPS.map((s) => {
                const Icon = s.icon;
                const isActive = step === s.id;
                const isDone =
                  s.id < 7 ? completedSet.has(s.key) : percentage === 100;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      setErrors({});
                      setStep(s.id);
                      setMobileNavOpen(false);
                    }}
                    className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl text-left text-xs transition-colors ${
                      isActive
                        ? 'bg-indigo-600 text-white font-semibold'
                        : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon className="h-4 w-4 shrink-0" />
                      <span className="truncate">
                        {s.id}. {s.title}
                      </span>
                    </span>
                    {isDone && (
                      <CheckCircle2
                        className={`h-4 w-4 shrink-0 ${
                          isActive ? 'text-white' : 'text-emerald-600'
                        }`}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Main Workspace: Sticky Vertical Journey Navigation + Active Section Content */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Desktop Vertical Progress Journey */}
        <aside className="hidden lg:block lg:col-span-3">
          <div className="rounded-2xl bg-white border border-slate-200/90 p-3 shadow-2xs sticky top-20">
            <div className="px-2.5 py-2 mb-1 border-b border-slate-100 flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Profile Journey
              </span>
              <span className="text-[11px] font-semibold text-indigo-600">
                Step {step}/7
              </span>
            </div>
            <div className="space-y-1.5">
              {STEPS.map((s, idx) => {
                const Icon = s.icon;
                const isActive = step === s.id;
                const isDone =
                  s.id < 7 ? completedSet.has(s.key) : percentage === 100;
                const stepAccent = [
                  'bg-[#EDE9FE]/70 text-[#4338CA]',
                  'bg-[#E0F5EF]/80 text-[#0D9488]',
                  'bg-[#E5F3FA]/80 text-[#2563EB]',
                  'bg-[#FFF3DB]/80 text-[#D97706]',
                  'bg-[#EDE9FE]/70 text-[#4338CA]',
                  'bg-[#E0F5EF]/80 text-[#0D9488]',
                  'bg-[#ECFDF5]/80 text-[#059669]',
                ][idx % 7];
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      setErrors({});
                      setStep(s.id);
                    }}
                    className={`group relative w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-all cursor-pointer ${
                      isActive
                        ? 'bg-[#4338CA] text-white shadow-sm'
                        : 'text-[#17213C] hover:bg-[#F5F7FC]'
                    }`}
                  >
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors ${
                        isActive
                          ? 'bg-white/20 text-white'
                          : stepAccent
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-xs truncate ${
                          isActive ? 'font-bold text-white' : 'font-semibold text-[#17213C]'
                        }`}
                      >
                        {s.id}. {s.title}
                      </p>
                      <p
                        className={`text-[11px] truncate ${
                          isActive ? 'text-[#EDE9FE]' : 'text-[#64748B]'
                        }`}
                      >
                        {s.subtitle}
                      </p>
                    </div>
                    {isDone ? (
                      <CheckCircle2
                        className={`h-4 w-4 shrink-0 ${
                          isActive ? 'text-[#5EEAD4]' : 'text-[#0D9488]'
                        }`}
                      />
                    ) : (
                      <span
                        className={`h-2 w-2 rounded-full shrink-0 ${
                          isActive ? 'bg-indigo-600' : 'bg-slate-300'
                        }`}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </aside>

        {/* Active Section Form Surface */}
        <div className="lg:col-span-9">
          <div className="rounded-2xl bg-white border border-slate-200/90 shadow-2xs overflow-hidden">
            {/* Section Header Strip */}
            <div className="px-6 py-5 border-b border-slate-100 bg-slate-50/50 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100">
                  <ActiveStepIcon className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600">
                    Section {step} of {STEPS.length}
                  </p>
                  <h2 className="text-base sm:text-lg font-bold text-slate-900">
                    {activeStepMeta.title}
                  </h2>
                </div>
              </div>
              {step < 7 && (
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${
                    completedSet.has(activeStepMeta.key)
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-amber-50 text-amber-700 border border-amber-200'
                  }`}
                >
                  {completedSet.has(activeStepMeta.key) ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Completed
                    </>
                  ) : (
                    'Pending'
                  )}
                </span>
              )}
            </div>

            <div className="p-6 space-y-6">
              {/* STEP 1: Personal & Contact */}
              {step === 1 && (
                <div className="space-y-6">
                  {/* Profile Photograph Card */}
                  <div className="rounded-2xl border border-slate-200/90 bg-slate-50/60 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <div className="relative h-20 w-20 rounded-full overflow-hidden bg-gradient-to-br from-indigo-100 to-violet-100 text-indigo-700 flex items-center justify-center font-bold text-xl shrink-0 border-2 border-white shadow-sm">
                        {displayPhotoUrl ? (
                          <Image
                            src={displayPhotoUrl}
                            alt="Profile photograph"
                            width={80}
                            height={80}
                            unoptimized
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <span>{initials}</span>
                        )}
                        <span className="absolute bottom-0 right-0 h-6 w-6 rounded-full bg-indigo-600 text-white flex items-center justify-center border-2 border-white">
                          <Camera className="h-3 w-3" />
                        </span>
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-slate-900">
                          Profile Photograph{' '}
                          <span className="text-xs font-normal text-slate-400">
                            (Optional)
                          </span>
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          JPG, JPEG, PNG or WebP. Maximum file size 5 MB.
                        </p>
                        {photoError && (
                          <p
                            role="alert"
                            className="mt-1.5 text-xs font-medium text-rose-600"
                          >
                            {photoError}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <label className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 transition-colors cursor-pointer shadow-xs">
                        <Upload className="h-3.5 w-3.5" />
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
                                await studentService.uploadProfilePhoto(file);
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
                      {(displayPhotoUrl) && (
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
                  </div>

                  {/* Personal Identity Group */}
                  <div className="space-y-4">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Personal Identity
                    </h3>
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
                            setHasUnsavedChanges(true);
                            if (errors.fullName)
                              setErrors((p) => ({ ...p, fullName: '' }));
                          }}
                          aria-invalid={Boolean(errors.fullName)}
                          aria-describedby="fullName-error"
                          className={`${inputBaseClass} ${
                            errors.fullName
                              ? 'border-rose-500 focus:ring-rose-500/20'
                              : 'border-slate-200'
                          }`}
                        />
                        <FieldError
                          id="fullName-error"
                          message={errors.fullName}
                        />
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
                            setHasUnsavedChanges(true);
                            if (errors.dateOfBirth)
                              setErrors((p) => ({ ...p, dateOfBirth: '' }));
                          }}
                          aria-invalid={Boolean(errors.dateOfBirth)}
                          aria-describedby="dateOfBirth-error"
                          className={`${inputBaseClass} ${
                            errors.dateOfBirth
                              ? 'border-rose-500 focus:ring-rose-500/20'
                              : 'border-slate-200'
                          }`}
                        />
                        <FieldError
                          id="dateOfBirth-error"
                          message={errors.dateOfBirth}
                        />
                      </div>

                      <div>
                        <FieldLabel htmlFor="gender" label="Gender" optional />
                        <select
                          id="gender"
                          value={gender}
                          onChange={(e) => {
                            setGender(e.target.value);
                            setHasUnsavedChanges(true);
                          }}
                          className={`${inputBaseClass} border-slate-200`}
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
                            setHasUnsavedChanges(true);
                            if (errors.preferredLanguage)
                              setErrors((p) => ({
                                ...p,
                                preferredLanguage: '',
                              }));
                          }}
                          aria-invalid={Boolean(errors.preferredLanguage)}
                          aria-describedby="preferredLanguage-error"
                          className={`${inputBaseClass} ${
                            errors.preferredLanguage
                              ? 'border-rose-500 focus:ring-rose-500/20'
                              : 'border-slate-200'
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
                          onChange={(e) => {
                            setNationality(e.target.value);
                            setHasUnsavedChanges(true);
                          }}
                          className={`${inputBaseClass} border-slate-200`}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Verified Contact Details Group */}
                  <div className="pt-4 border-t border-slate-100 space-y-4">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Contact &amp; Verification
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {/* Mobile */}
                      <div className="rounded-xl border border-slate-200/90 p-4 bg-slate-50/40 space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                            <Phone className="h-3.5 w-3.5 text-indigo-600" />
                            Registered Mobile Number
                          </span>
                          <div className="flex items-center gap-2">
                            <Badge
                              variant={
                                user?.mobileVerified ? 'success' : 'warning'
                              }
                            >
                              {user?.mobileVerified ? 'Verified' : 'Pending'}
                            </Badge>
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
                                className="text-xs font-semibold text-indigo-600 hover:underline cursor-pointer"
                              >
                                Edit
                              </button>
                            )}
                          </div>
                        </div>
                        {!editingMobile ? (
                          <p className="text-sm font-semibold text-slate-900">
                            {user?.mobileNumber ?? 'Not provided'}
                          </p>
                        ) : (
                          <div className="space-y-2.5">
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
                                    ? 'border-rose-500'
                                    : 'border-slate-200'
                                }`}
                              />
                              <Button
                                type="button"
                                size="sm"
                                loading={mobileBusy}
                                onClick={async () => {
                                  const digits = newMobile.replace(/\D/g, '');
                                  const ten =
                                    digits.length === 12 &&
                                    digits.startsWith('91')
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
                                  className={`${inputBaseClass} border-slate-200`}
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
                              <p role="alert" className="text-xs text-rose-600">
                                {mobileError}
                              </p>
                            )}
                            <button
                              type="button"
                              onClick={() => setEditingMobile(false)}
                              className="text-xs text-slate-500 hover:underline"
                            >
                              Cancel
                            </button>
                          </div>
                        )}
                      </div>

                      {/* Email */}
                      <div className="rounded-xl border border-slate-200/90 p-4 bg-slate-50/40 space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                            <Mail className="h-3.5 w-3.5 text-indigo-600" />
                            Registered Email Address
                          </span>
                          <div className="flex items-center gap-2">
                            {user?.email && (
                              <Badge
                                variant={
                                  user?.emailVerified ? 'success' : 'warning'
                                }
                              >
                                {user?.emailVerified ? 'Verified' : 'Pending'}
                              </Badge>
                            )}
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
                                className="text-xs font-semibold text-indigo-600 hover:underline cursor-pointer"
                              >
                                Edit
                              </button>
                            )}
                          </div>
                        </div>
                        {!editingEmail ? (
                          <p className="text-sm font-semibold text-slate-900 truncate">
                            {user?.email ?? 'Not provided'}
                          </p>
                        ) : (
                          <div className="space-y-2.5">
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
                                    ? 'border-rose-500'
                                    : 'border-slate-200'
                                }`}
                              />
                              <Button
                                type="button"
                                size="sm"
                                className="shrink-0 whitespace-nowrap"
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
                                      'Verification code sent to your email. Please check your inbox (and spam folder).',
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
                                  className={`${inputBaseClass} border-slate-200`}
                                />
                                <Button
                                  type="button"
                                  size="sm"
                                  className="shrink-0 whitespace-nowrap"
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
                              <p role="alert" className="text-xs text-rose-600">
                                {emailError}
                              </p>
                            )}
                            <button
                              type="button"
                              onClick={() => setEditingEmail(false)}
                              className="text-xs text-slate-500 hover:underline"
                            >
                              Cancel
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 2: Location & Domicile */}
              {step === 2 && (
                <div className="space-y-6">
                  <div className="rounded-xl bg-sky-50/70 border border-sky-200/80 px-4 py-3 flex items-start gap-2.5 text-xs text-sky-900">
                    <Info className="h-4 w-4 text-sky-600 shrink-0 mt-0.5" />
                    <p>
                      <strong>Residential Location</strong> is your current
                      living address, while <strong>Admission Domicile</strong>{' '}
                      determines state quota eligibility for counselling.
                    </p>
                  </div>

                  <div className="space-y-4">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Residential Location
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <FieldLabel
                          htmlFor="countryId"
                          label="Country"
                          required
                        />
                        <LocationAutocomplete
                          id="countryId"
                          level="country"
                          value={countryId}
                          options={countriesQuery.data ?? []}
                          isLoadingOptions={countriesQuery.isLoading}
                          optionsError={countriesQuery.isError}
                          onRetryOptions={() => countriesQuery.refetch()}
                          placeholder="Search country (e.g. India)..."
                          ariaInvalid={Boolean(errors.countryId)}
                          ariaDescribedBy={
                            errors.countryId ? 'countryId-error' : undefined
                          }
                          onChange={(nextId) => {
                            setCountryId(nextId);
                            setStateId('');
                            setDistrictId('');
                            setSubDistrictId('');
                            setCityId('');
                            setHasUnsavedChanges(true);
                            if (errors.countryId)
                              setErrors((p) => ({ ...p, countryId: '' }));
                          }}
                        />
                        <FieldError
                          id="countryId-error"
                          message={errors.countryId}
                        />
                      </div>

                      <div>
                        <FieldLabel
                          htmlFor="stateId"
                          label="State / Union Territory"
                          required
                        />
                        <LocationAutocomplete
                          id="stateId"
                          level="state"
                          value={stateId}
                          options={statesQuery.data ?? []}
                          disabled={!countryId}
                          isLoadingOptions={statesQuery.isLoading}
                          optionsError={statesQuery.isError}
                          onRetryOptions={() => statesQuery.refetch()}
                          countryCode={
                            countriesQuery.data?.find((c) => c.id === countryId)
                              ?.iso2 ?? 'IN'
                          }
                          parentContext={
                            countriesQuery.data?.find((c) => c.id === countryId)
                              ?.name
                          }
                          placeholder={
                            countryId
                              ? 'Search state (e.g. Karnataka)...'
                              : 'Select country first'
                          }
                          ariaInvalid={Boolean(errors.stateId)}
                          ariaDescribedBy={
                            errors.stateId ? 'stateId-error' : undefined
                          }
                          onChange={(nextId) => {
                            setStateId(nextId);
                            setDistrictId('');
                            setSubDistrictId('');
                            setCityId('');
                            setHasUnsavedChanges(true);
                            if (errors.stateId)
                              setErrors((p) => ({ ...p, stateId: '' }));
                          }}
                        />
                        <FieldError
                          id="stateId-error"
                          message={errors.stateId}
                        />
                      </div>

                      <div>
                        <FieldLabel
                          htmlFor="districtId"
                          label="District"
                          required={(districtsQuery.data?.length ?? 0) > 0}
                          optional={(districtsQuery.data?.length ?? 0) === 0}
                        />
                        <LocationAutocomplete
                          id="districtId"
                          level="district"
                          value={districtId}
                          displayText={districtId}
                          options={districtsQuery.data ?? []}
                          disabled={!stateId || districtsQuery.isLoading}
                          isLoadingOptions={districtsQuery.isLoading}
                          optionsError={districtsQuery.isError}
                          onRetryOptions={() => districtsQuery.refetch()}
                          countryCode={
                            countriesQuery.data?.find((c) => c.id === countryId)
                              ?.iso2 ?? 'IN'
                          }
                          parentContext={
                            statesQuery.data?.find((s) => s.id === stateId)?.name
                          }
                          placeholder={
                            !stateId
                              ? 'Select state first'
                              : 'Search district (e.g. Mysuru)...'
                          }
                          ariaInvalid={Boolean(errors.districtId)}
                          ariaDescribedBy={
                            errors.districtId ? 'districtId-error' : undefined
                          }
                          onChange={(nextId) => {
                            setDistrictId(nextId);
                            setSubDistrictId('');
                            setCityId('');
                            setHasUnsavedChanges(true);
                            if (errors.districtId)
                              setErrors((p) => ({ ...p, districtId: '' }));
                          }}
                        />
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
                        <LocationAutocomplete
                          id="subDistrictId"
                          level="taluk"
                          value={subDistrictId}
                          displayText={subDistrictId}
                          options={subDistrictsQuery.data ?? []}
                          disabled={!stateId}
                          isLoadingOptions={subDistrictsQuery.isLoading}
                          optionsError={subDistrictsQuery.isError}
                          onRetryOptions={() => subDistrictsQuery.refetch()}
                          countryCode={
                            countriesQuery.data?.find((c) => c.id === countryId)
                              ?.iso2 ?? 'IN'
                          }
                          parentContext={
                            districtsQuery.data?.find((d) => d.id === districtId)
                              ?.name ??
                            statesQuery.data?.find((s) => s.id === stateId)?.name
                          }
                          placeholder={
                            stateId
                              ? 'Search taluk / sub-district (e.g. Nanjangud)...'
                              : 'Select state first'
                          }
                          onChange={(nextId) => {
                            setSubDistrictId(nextId);
                            setHasUnsavedChanges(true);
                          }}
                        />
                      </div>

                      <div>
                        <FieldLabel
                          htmlFor="cityId"
                          label="City / Town / Village"
                          required={(citiesQuery.data?.length ?? 0) > 0}
                          optional={(citiesQuery.data?.length ?? 0) === 0}
                        />
                        <LocationAutocomplete
                          id="cityId"
                          level="city"
                          value={cityId}
                          displayText={cityId}
                          options={citiesQuery.data ?? []}
                          disabled={!stateId}
                          isLoadingOptions={citiesQuery.isLoading}
                          optionsError={citiesQuery.isError}
                          onRetryOptions={() => citiesQuery.refetch()}
                          countryCode={
                            countriesQuery.data?.find((c) => c.id === countryId)
                              ?.iso2 ?? 'IN'
                          }
                          parentContext={
                            districtsQuery.data?.find((d) => d.id === districtId)
                              ?.name
                          }
                          placeholder={
                            districtId
                              ? 'Search city / town (e.g. Bengaluru)...'
                              : 'Select district first'
                          }
                          ariaInvalid={Boolean(errors.cityId)}
                          ariaDescribedBy={
                            errors.cityId ? 'cityId-error' : undefined
                          }
                          onChange={(nextId) => {
                            setCityId(nextId);
                            setHasUnsavedChanges(true);
                            if (errors.cityId)
                              setErrors((p) => ({ ...p, cityId: '' }));
                          }}
                        />
                        <FieldError
                          id="cityId-error"
                          message={errors.cityId}
                        />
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
                          inputMode="numeric"
                          maxLength={6}
                          value={postalCode}
                          onChange={async (e) => {
                            const digits = e.target.value
                              .replace(/\D/g, '')
                              .slice(0, 6);
                            setPostalCode(digits);
                            setHasUnsavedChanges(true);
                            setPinLookupError(null);
                            if (errors.postalCode)
                              setErrors((p) => ({ ...p, postalCode: '' }));

                            if (digits.length === 6) {
                              setPinLookupLoading(true);
                              try {
                                const resp = await fetch(
                                  `https://api.postalpincode.in/pincode/${digits}`,
                                );
                                const json = (await resp.json()) as Array<{
                                  Status?: string;
                                  PostOffice?: Array<{
                                    Name: string;
                                    Block?: string;
                                    District?: string;
                                    State?: string;
                                  }>;
                                }>;
                                const first = json?.[0];
                                if (
                                  first?.Status === 'Success' &&
                                  first.PostOffice?.length
                                ) {
                                  setPinLookupResults(first.PostOffice);
                                } else {
                                  setPinLookupResults([]);
                                  setPinLookupError(
                                    'No postal areas found for this PIN code.',
                                  );
                                }
                              } catch {
                                setPinLookupResults([]);
                              } finally {
                                setPinLookupLoading(false);
                              }
                            } else {
                              setPinLookupResults([]);
                            }
                          }}
                          placeholder="e.g. 571301"
                          aria-invalid={Boolean(errors.postalCode)}
                          className={`${inputBaseClass} ${
                            errors.postalCode
                              ? 'border-rose-500'
                              : 'border-slate-200'
                          }`}
                        />
                        {pinLookupLoading && (
                          <p className="mt-1 text-[11px] text-slate-500">
                            Looking up postal areas...
                          </p>
                        )}
                        {pinLookupError && (
                          <p className="mt-1 text-[11px] text-amber-600">
                            {pinLookupError}
                          </p>
                        )}
                        {pinLookupResults.length > 0 && (
                          <div className="mt-1.5 max-h-40 overflow-y-auto rounded-md border border-slate-200 bg-white p-1 shadow-sm">
                            <p className="px-2 py-1 text-[10px] font-medium uppercase tracking-wider text-slate-400">
                              Matching Postal Areas ({pinLookupResults.length})
                            </p>
                            {pinLookupResults.map((po) => (
                              <button
                                key={`${po.Name}-${po.Block ?? ''}`}
                                type="button"
                                onClick={() => {
                                  if (po.State && statesQuery.data) {
                                    const matchedState = statesQuery.data.find(
                                      (s) =>
                                        s.name.toLowerCase() ===
                                        po.State?.toLowerCase(),
                                    );
                                    if (matchedState) setStateId(matchedState.id);
                                  }
                                  if (po.District) setDistrictId(po.District);
                                  if (po.Block && po.Block !== 'NA') {
                                    setSubDistrictId(po.Block);
                                  }
                                  setPinLookupResults([]);
                                  setHasUnsavedChanges(true);
                                }}
                                className="flex w-full items-center justify-between rounded px-2 py-1.5 text-left text-xs hover:bg-slate-50"
                              >
                                <span className="font-medium text-slate-700">
                                  {po.Name}
                                </span>
                                <span className="text-[11px] text-slate-500">
                                  {[po.Block, po.District, po.State]
                                    .filter((v) => v && v !== 'NA')
                                    .join(', ')}
                                </span>
                              </button>
                            ))}
                          </div>
                        )}
                        <FieldError
                          id="postalCode-error"
                          message={errors.postalCode}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-slate-100 space-y-4">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Admission Eligibility Information
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div>
                        <FieldLabel
                          htmlFor="domicileStateId"
                          label="Domicile State"
                          optional
                        />
                        <select
                          id="domicileStateId"
                          value={domicileStateId}
                          onChange={(e) => {
                            setDomicileStateId(e.target.value);
                            setHasUnsavedChanges(true);
                          }}
                          className={`${inputBaseClass} border-slate-200`}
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
                          label="Reservation Category"
                          optional
                        />
                        <select
                          id="reservationCategory"
                          value={reservationCategory}
                          onChange={(e) => {
                            setReservationCategory(e.target.value);
                            setHasUnsavedChanges(true);
                          }}
                          className={`${inputBaseClass} border-slate-200`}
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
                          onChange={(e) => {
                            setPwdStatus(e.target.value);
                            setHasUnsavedChanges(true);
                          }}
                          className={`${inputBaseClass} border-slate-200`}
                        >
                          <option value="NO">No</option>
                          <option value="YES">Yes</option>
                        </select>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 3: Current Education */}
              {step === 3 && (
                <div className="space-y-6">
                  <div className="space-y-4">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Educational Background
                    </h3>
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
                            setHasUnsavedChanges(true);
                            if (errors.currentEducationLevelId)
                              setErrors((p) => ({
                                ...p,
                                currentEducationLevelId: '',
                              }));
                          }}
                          aria-invalid={Boolean(errors.currentEducationLevelId)}
                          className={`${inputBaseClass} ${
                            errors.currentEducationLevelId
                              ? 'border-rose-500'
                              : 'border-slate-200'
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
                            onChange={(e) => {
                              setHighestQualificationId(e.target.value);
                              setHasUnsavedChanges(true);
                            }}
                            className={`${inputBaseClass} border-slate-200`}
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
                            setHasUnsavedChanges(true);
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
                              ? 'border-rose-500'
                              : 'border-slate-200'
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
                          onChange={(e) => {
                            setCurrentBoardOrUniversity(e.target.value);
                            setHasUnsavedChanges(true);
                          }}
                          placeholder={
                            isSchoolLevel
                              ? 'e.g. CBSE / ICSE / State Board'
                              : 'e.g. VTU / Delhi University'
                          }
                          className={`${inputBaseClass} border-slate-200`}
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
                            onChange={(e) => {
                              setCurrentStreamId(e.target.value);
                              setHasUnsavedChanges(true);
                            }}
                            className={`${inputBaseClass} border-slate-200`}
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
                    </div>
                  </div>

                  <div className="pt-4 border-t border-slate-100 space-y-4">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Academic Timeline &amp; Status
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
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
                          onChange={(e) => {
                            setCurrentClassYearSemester(e.target.value);
                            setHasUnsavedChanges(true);
                          }}
                          placeholder={
                            isSchoolLevel
                              ? 'e.g. Class 10 / 2nd PUC'
                              : 'e.g. 2nd Year / Semester 4'
                          }
                          className={`${inputBaseClass} border-slate-200`}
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
                          onChange={(e) => {
                            setCurrentAcademicYear(e.target.value);
                            setHasUnsavedChanges(true);
                          }}
                          placeholder="e.g. 2026-27"
                          className={`${inputBaseClass} border-slate-200`}
                        />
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
                            onChange={(e) => {
                              setExpectedCompletionYear(e.target.value);
                              setHasUnsavedChanges(true);
                            }}
                            placeholder="e.g. 2027"
                            className={`${inputBaseClass} border-slate-200`}
                          />
                        </div>
                      )}
                    </div>

                    <div>
                      <FieldLabel label="Education Status" optional />
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        {[
                          { value: 'PURSUING', label: 'Pursuing' },
                          { value: 'COMPLETED', label: 'Completed' },
                          {
                            value: 'DISTANCE_ONLINE',
                            label: 'Distance / Online',
                          },
                        ].map((opt) => {
                          const active = currentEducationStatus === opt.value;
                          return (
                            <button
                              key={opt.value}
                              type="button"
                              onClick={() => {
                                setCurrentEducationStatus(opt.value);
                                setHasUnsavedChanges(true);
                              }}
                              className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                                active
                                  ? 'border-indigo-600 bg-indigo-50 text-indigo-800 ring-1 ring-indigo-200'
                                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                              }`}
                            >
                              <span>{opt.label}</span>
                              {active && (
                                <Check className="h-3.5 w-3.5 text-indigo-600" />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 4: Academic History */}
              {step === 4 && (
                <div className="space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <p className="text-xs text-slate-500">
                      Add your completed or ongoing academic qualifications,
                      marksheets, and grading scales.
                    </p>
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => {
                        setNoPreviousAcademicRecords(false);
                        resetEduForm();
                        setShowEduForm(true);
                      }}
                    >
                      <Plus className="h-4 w-4 mr-1" />
                      Add Academic Record
                    </Button>
                  </div>

                  {/* Selectable Not Applicable Card */}
                  <button
                    type="button"
                    onClick={() => {
                      const next = !noPreviousAcademicRecords;
                      setNoPreviousAcademicRecords(next);
                      setHasUnsavedChanges(true);
                      if (next) setShowEduForm(false);
                    }}
                    className={`w-full flex items-center justify-between gap-3 p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                      noPreviousAcademicRecords
                        ? 'border-indigo-600 bg-indigo-50/70 ring-1 ring-indigo-200'
                        : 'border-slate-200 bg-slate-50/50 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                          noPreviousAcademicRecords
                            ? 'bg-indigo-600 text-white'
                            : 'bg-white text-slate-500 border border-slate-200'
                        }`}
                      >
                        <BookOpen className="h-4 w-4" />
                      </span>
                      <div>
                        <p className="text-xs font-semibold text-slate-900">
                          Previous academic records are not applicable
                        </p>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          Select this if you are currently pursuing your first
                          relevant qualification.
                        </p>
                      </div>
                    </div>
                    <span
                      className={`h-5 w-5 rounded-full flex items-center justify-center border ${
                        noPreviousAcademicRecords
                          ? 'bg-indigo-600 border-indigo-600 text-white'
                          : 'border-slate-300 bg-white'
                      }`}
                    >
                      {noPreviousAcademicRecords && (
                        <Check className="h-3 w-3" />
                      )}
                    </span>
                  </button>

                  {errors.academicHistory && (
                    <p
                      role="alert"
                      className="text-xs font-medium text-rose-600 flex items-center gap-1"
                    >
                      <AlertCircle className="h-3.5 w-3.5" />
                      {errors.academicHistory}
                    </p>
                  )}

                  {showEduForm && (
                    <div className="p-5 rounded-2xl border border-indigo-200 bg-indigo-50/30 space-y-4">
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-bold text-slate-900">
                          {editingEduId
                            ? 'Edit Academic Record'
                            : 'New Academic Record'}
                        </h3>
                        <button
                          type="button"
                          onClick={() => {
                            resetEduForm();
                            setShowEduForm(false);
                          }}
                          className="p-1 rounded-lg hover:bg-white text-slate-500"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                            className={`${inputBaseClass} border-slate-200`}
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
                            className={`${inputBaseClass} border-slate-200`}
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
                            className={`${inputBaseClass} border-slate-200`}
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
                            className={`${inputBaseClass} border-slate-200`}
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
                            className={`${inputBaseClass} border-slate-200`}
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
                            className={`${inputBaseClass} border-slate-200`}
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
                            onChange={(e) =>
                              setEduMarksObtained(e.target.value)
                            }
                            className={`${inputBaseClass} border-slate-200`}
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
                            className={`${inputBaseClass} border-slate-200`}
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
                            className={`${inputBaseClass} border-slate-200`}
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
                            className={`${inputBaseClass} border-slate-200`}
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
                              className={`${inputBaseClass} border-slate-200`}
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
                              className={`${inputBaseClass} border-slate-200`}
                            />
                          </div>
                        )}
                      </div>
                      <div className="flex justify-end gap-2 pt-2">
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
                  <div className="space-y-3">
                    {(educationListQuery.data ?? []).map(
                      (rec: StudentEducationRecord) => (
                        <div
                          key={rec.id}
                          className="p-4 rounded-xl border border-slate-200/90 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:border-indigo-200 transition-colors"
                        >
                          <div className="flex items-start gap-3">
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600 border border-sky-100">
                              <GraduationCap className="h-5 w-5" />
                            </span>
                            <div>
                              <p className="text-sm font-semibold text-slate-900">
                                {rec.educationLevel?.name ?? 'Qualification'}{' '}
                                {rec.tradeOrCourseName
                                  ? `— ${rec.tradeOrCourseName}`
                                  : ''}
                              </p>
                              <p className="text-xs text-slate-500 mt-0.5">
                                {rec.customInstitutionName ?? 'Institution'}
                                {rec.customBoardName
                                  ? ` • ${rec.customBoardName}`
                                  : ''}
                                {rec.completionYear
                                  ? ` • ${rec.completionYear}`
                                  : ''}
                              </p>
                              <div className="flex flex-wrap gap-1.5 mt-2">
                                <Badge variant="success">
                                  {rec.completionStatus}
                                </Badge>
                                {rec.percentage != null && (
                                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700">
                                    {rec.percentage}%
                                  </span>
                                )}
                                {rec.cgpa != null && (
                                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700">
                                    CGPA {rec.cgpa}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 self-end sm:self-center">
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
                              <Edit3 className="h-3.5 w-3.5 mr-1" />
                              Edit
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() =>
                                setConfirmDelete({
                                  type: 'edu',
                                  id: rec.id,
                                  label:
                                    rec.educationLevel?.name ??
                                    'this academic record',
                                })
                              }
                            >
                              <Trash2 className="h-3.5 w-3.5 text-rose-600" />
                            </Button>
                          </div>
                        </div>
                      ),
                    )}
                  </div>
                </div>
              )}

              {/* STEP 5: Entrance Examination Records */}
              {step === 5 && (
                <div className="space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <p className="text-xs text-slate-500">
                      Supports Medical, Engineering, Management, Law,
                      Agriculture, University, and Professional exams.
                    </p>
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

                  {/* Premium 3-Option Participation Cards */}
                  <div className="space-y-2.5">
                    <p className="text-xs font-semibold text-slate-800">
                      Have you appeared for any entrance examination?
                    </p>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      {[
                        {
                          value: 'YES' as const,
                          title: 'Yes, I have appeared',
                          desc: 'Add completed or awaiting-result entrance exams.',
                          icon: FileCheck2,
                        },
                        {
                          value: 'PREPARING' as const,
                          title: 'I am preparing for an upcoming exam',
                          desc: 'Track target exams without marks or ranks.',
                          icon: Target,
                        },
                        {
                          value: 'NO' as const,
                          title: 'I have not appeared for any exam yet',
                          desc: 'Continue profile setup without entrance records.',
                          icon: GraduationCap,
                        },
                      ].map((opt) => {
                        const Icon = opt.icon;
                        const selected = examParticipation === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => {
                              setExamParticipation(opt.value);
                              setNoEntranceExamsYet(
                                opt.value === 'NO' ||
                                  opt.value === 'PREPARING',
                              );
                              setHasUnsavedChanges(true);
                              if (opt.value === 'NO') setShowExamForm(false);
                            }}
                            className={`p-4 rounded-2xl border text-left transition-all flex flex-col justify-between gap-3 cursor-pointer ${
                              selected
                                ? 'border-indigo-600 bg-indigo-50/70 ring-1 ring-indigo-200 shadow-2xs'
                                : 'border-slate-200 bg-white hover:border-slate-300'
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <span
                                className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                                  selected
                                    ? 'bg-indigo-600 text-white'
                                    : 'bg-slate-100 text-slate-600'
                                }`}
                              >
                                <Icon className="h-4.5 w-4.5" />
                              </span>
                              <span
                                className={`h-5 w-5 rounded-full flex items-center justify-center border ${
                                  selected
                                    ? 'bg-indigo-600 border-indigo-600 text-white'
                                    : 'border-slate-300 bg-white'
                                }`}
                              >
                                {selected && <Check className="h-3 w-3" />}
                              </span>
                            </div>
                            <div>
                              <p className="text-xs font-bold text-slate-900">
                                {opt.title}
                              </p>
                              <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
                                {opt.desc}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {examParticipation === 'NO' && (
                    <div className="rounded-xl bg-emerald-50/70 border border-emerald-200 px-4 py-3.5 flex items-start gap-2.5 text-xs text-emerald-900">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                      <p>
                        No entrance examination records are required. Click{' '}
                        <strong>Save &amp; Next</strong> to persist this choice
                        and continue.
                      </p>
                    </div>
                  )}

                  {examParticipation === 'PREPARING' && (
                    <div className="rounded-xl bg-amber-50/70 border border-amber-200 px-4 py-3.5 flex items-start gap-2.5 text-xs text-amber-900">
                      <Target className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                      <p>
                        You can optionally add your upcoming target examination
                        or proceed directly with <strong>Save &amp; Next</strong>
                        —no marks or ranks are required.
                      </p>
                    </div>
                  )}

                  {errors.examinationRecords && (
                    <p
                      role="alert"
                      className="text-xs font-medium text-rose-600 flex items-center gap-1"
                    >
                      <AlertCircle className="h-3.5 w-3.5" />
                      {errors.examinationRecords}
                    </p>
                  )}

                  {showExamForm && (
                    <div className="p-5 rounded-2xl border border-indigo-200 bg-indigo-50/30 space-y-4">
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-bold text-slate-900">
                          {editingExamId
                            ? 'Edit Examination Record'
                            : 'New Examination Record'}
                        </h3>
                        <button
                          type="button"
                          onClick={() => {
                            resetExamForm();
                            setShowExamForm(false);
                          }}
                          className="p-1 rounded-lg hover:bg-white text-slate-500"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                            className={`${inputBaseClass} border-slate-200`}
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
                            className={`${inputBaseClass} border-slate-200`}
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
                              onChange={(e) =>
                                setCustomExamName(e.target.value)
                              }
                              className={`${inputBaseClass} border-slate-200`}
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
                            className={`${inputBaseClass} border-slate-200`}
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
                            className={`${inputBaseClass} border-slate-200`}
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
                            className={`${inputBaseClass} border-slate-200`}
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
                            className={`${inputBaseClass} border-slate-200`}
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
                            className={`${inputBaseClass} border-slate-200`}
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
                                    e.target
                                      .value as StudentExamQualificationStatus,
                                  )
                                }
                                className={`${inputBaseClass} border-slate-200`}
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
                                className={`${inputBaseClass} border-slate-200`}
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
                                onChange={(e) =>
                                  setExamMaxScore(e.target.value)
                                }
                                className={`${inputBaseClass} border-slate-200`}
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
                                className={`${inputBaseClass} border-slate-200`}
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
                                className={`${inputBaseClass} border-slate-200`}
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
                                onChange={(e) =>
                                  setExamStateRank(e.target.value)
                                }
                                className={`${inputBaseClass} border-slate-200`}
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
                                className={`${inputBaseClass} border-slate-200`}
                              />
                            </div>
                          </>
                        )}
                      </div>
                      <div className="flex justify-end gap-2 pt-2">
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

                  {/* Saved Examination Records */}
                  <div className="space-y-3">
                    {(examListQuery.data ?? []).map(
                      (rec: StudentExaminationRecord) => (
                        <div
                          key={rec.id}
                          className="p-4 rounded-xl border border-slate-200/90 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="flex items-start gap-3">
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-100">
                              <FileCheck2 className="h-5 w-5" />
                            </span>
                            <div>
                              <p className="text-sm font-semibold text-slate-900">
                                {rec.customExaminationName ??
                                  'Entrance Examination'}{' '}
                                {rec.academicYear ? `(${rec.academicYear})` : ''}
                              </p>
                              <p className="text-xs text-slate-500 mt-0.5">
                                Status: {rec.qualificationStatus}
                                {rec.score != null
                                  ? ` • Score: ${rec.score}`
                                  : ''}
                                {rec.percentile != null
                                  ? ` • ${rec.percentile}%ile`
                                  : ''}
                                {rec.rank != null
                                  ? ` • Rank: ${rec.rank}`
                                  : ''}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 self-end sm:self-center">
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
                                  rec.academicYear
                                    ? String(rec.academicYear)
                                    : '',
                                );
                                setExamScore(
                                  rec.score != null ? String(rec.score) : '',
                                );
                                setExamMaxScore(
                                  rec.maxScore != null
                                    ? String(rec.maxScore)
                                    : '',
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
                              <Edit3 className="h-3.5 w-3.5 mr-1" />
                              Edit
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() =>
                                setConfirmDelete({
                                  type: 'exam',
                                  id: rec.id,
                                  label:
                                    rec.customExaminationName ??
                                    'this examination record',
                                })
                              }
                            >
                              <Trash2 className="h-3.5 w-3.5 text-rose-600" />
                            </Button>
                          </div>
                        </div>
                      ),
                    )}
                  </div>
                </div>
              )}

              {/* STEP 6: Education & Career Preferences */}
              {step === 6 && (
                <div className="space-y-6">
                  {/* Education Goals */}
                  <div className="space-y-4">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Education Goals
                    </h3>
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
                          onChange={(e) => {
                            setDesiredEducationLevelId(e.target.value);
                            setHasUnsavedChanges(true);
                          }}
                          className={`${inputBaseClass} border-slate-200`}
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
                            setHasUnsavedChanges(true);
                            if (errors.preferredCourse)
                              setErrors((p) => ({
                                ...p,
                                preferredCourse: '',
                              }));
                          }}
                          placeholder="e.g. B.Tech CSE, MBBS, B.Com, or Undecided"
                          aria-invalid={Boolean(errors.preferredCourse)}
                          className={`${inputBaseClass} ${
                            errors.preferredCourse
                              ? 'border-rose-500'
                              : 'border-slate-200'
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
                          onChange={(e) => {
                            setPreferredInstitutionType(e.target.value);
                            setHasUnsavedChanges(true);
                          }}
                          className={`${inputBaseClass} border-slate-200`}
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
                            setHasUnsavedChanges(true);
                            if (errors.intendedAdmissionYear)
                              setErrors((p) => ({
                                ...p,
                                intendedAdmissionYear: '',
                              }));
                          }}
                          className={`${inputBaseClass} ${
                            errors.intendedAdmissionYear
                              ? 'border-rose-500'
                              : 'border-slate-200'
                          }`}
                        />
                        <FieldError
                          id="intendedAdmissionYear-error"
                          message={errors.intendedAdmissionYear}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Budget & Career */}
                  <div className="pt-4 border-t border-slate-100 space-y-4">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Budget &amp; Career Interests
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <FieldLabel
                          htmlFor="minAnnualBudget"
                          label="Minimum Annual Budget (INR)"
                          optional
                        />
                        <div className="relative">
                          <span className="absolute left-3.5 top-3 text-sm font-semibold text-slate-400">
                            ₹
                          </span>
                          <input
                            id="minAnnualBudget"
                            type="number"
                            value={minAnnualBudget}
                            onChange={(e) => {
                              setMinAnnualBudget(e.target.value);
                              setHasUnsavedChanges(true);
                            }}
                            className={`${inputBaseClass} pl-8 border-slate-200`}
                          />
                        </div>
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
                        <div className="relative">
                          <span className="absolute left-3.5 top-3 text-sm font-semibold text-slate-400">
                            ₹
                          </span>
                          <input
                            id="maxAnnualBudget"
                            type="number"
                            value={maxAnnualBudget}
                            onChange={(e) => {
                              setMaxAnnualBudget(e.target.value);
                              setHasUnsavedChanges(true);
                            }}
                            className={`${inputBaseClass} pl-8 border-slate-200`}
                          />
                        </div>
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
                          onChange={(e) => {
                            setCareerInterests(e.target.value);
                            setHasUnsavedChanges(true);
                          }}
                          placeholder="e.g. Software Engineering, Healthcare, Finance, or Undecided"
                          className={`${inputBaseClass} border-slate-200`}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Interested Streams */}
                  <div className="pt-4 border-t border-slate-100 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                          Interested Streams ({preferredStreamIds.length}{' '}
                          selected)
                        </h3>
                      </div>
                      <div className="relative w-full sm:w-64">
                        <Search className="h-3.5 w-3.5 absolute left-3 top-3 text-slate-400" />
                        <input
                          type="text"
                          value={streamSearch}
                          onChange={(e) => setStreamSearch(e.target.value)}
                          placeholder="Filter streams..."
                          className="w-full h-9 pl-8 pr-3 text-xs rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:border-indigo-500"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5 max-h-60 overflow-y-auto pr-1">
                      {filteredStreams.map((st) => {
                        const selected = preferredStreamIds.includes(st.id);
                        return (
                          <button
                            key={st.id}
                            type="button"
                            onClick={() => {
                              setHasUnsavedChanges(true);
                              setPreferredStreamIds((prev) =>
                                selected
                                  ? prev.filter((id) => id !== st.id)
                                  : [...prev, st.id],
                              );
                            }}
                            className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border text-left text-xs transition-all cursor-pointer ${
                              selected
                                ? 'bg-indigo-50 border-indigo-500 text-indigo-900 font-semibold ring-1 ring-indigo-200'
                                : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                            }`}
                          >
                            <span className="leading-snug">{st.name}</span>
                            <span
                              className={`h-4 w-4 rounded flex items-center justify-center shrink-0 border ${
                                selected
                                  ? 'bg-indigo-600 border-indigo-600 text-white'
                                  : 'border-slate-300 bg-white'
                              }`}
                            >
                              {selected && <Check className="h-3 w-3" />}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Additional Support Cards */}
                  <div className="pt-4 border-t border-slate-100 space-y-3">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Support &amp; Campus Preferences
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {[
                        {
                          label: 'Hostel Required',
                          desc: 'Show residential campus options',
                          checked: hostelRequired,
                          toggle: () => {
                            setHostelRequired((v) => !v);
                            setHasUnsavedChanges(true);
                          },
                          icon: Building2,
                        },
                        {
                          label: 'Counselling Interest',
                          desc: 'Receive admission round guidance',
                          checked: counsellingInterest,
                          toggle: () => {
                            setCounsellingInterest((v) => !v);
                            setHasUnsavedChanges(true);
                          },
                          icon: Compass,
                        },
                      ].map((pref) => {
                        const Icon = pref.icon;
                        return (
                          <button
                            key={pref.label}
                            type="button"
                            onClick={pref.toggle}
                            className={`p-3.5 rounded-xl border text-left transition-all flex items-start justify-between gap-2 cursor-pointer ${
                              pref.checked
                                ? 'border-indigo-500 bg-indigo-50/60 ring-1 ring-indigo-200'
                                : 'border-slate-200 bg-white hover:border-slate-300'
                            }`}
                          >
                            <div className="flex items-start gap-2.5">
                              <Icon
                                className={`h-4 w-4 mt-0.5 shrink-0 ${
                                  pref.checked
                                    ? 'text-indigo-600'
                                    : 'text-slate-400'
                                }`}
                              />
                              <div>
                                <p className="text-xs font-semibold text-slate-900">
                                  {pref.label}
                                </p>
                                <p className="text-[11px] text-slate-500 mt-0.5">
                                  {pref.desc}
                                </p>
                              </div>
                            </div>
                            <span
                              className={`h-4 w-4 rounded flex items-center justify-center shrink-0 border mt-0.5 ${
                                pref.checked
                                  ? 'bg-indigo-600 border-indigo-600 text-white'
                                  : 'border-slate-300 bg-white'
                              }`}
                            >
                              {pref.checked && <Check className="h-3 w-3" />}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 7: Review & Complete */}
              {step === 7 && (
                <div className="space-y-4">
                  {/* Compact Readiness Strip */}
                  <div
                    className={`rounded-xl px-4 py-3 border flex items-center justify-between gap-3 ${
                      percentage === 100 &&
                      validateAllSections().incompleteSections.length === 0
                        ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
                        : 'bg-amber-50/70 border-amber-200 text-amber-950'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      {percentage === 100 &&
                      validateAllSections().incompleteSections.length === 0 ? (
                        <ShieldCheck className="h-4.5 w-4.5 text-emerald-600 shrink-0" />
                      ) : (
                        <AlertCircle className="h-4.5 w-4.5 text-amber-600 shrink-0" />
                      )}
                      <p className="text-xs sm:text-sm font-medium truncate">
                        {percentage === 100 &&
                        validateAllSections().incompleteSections.length ===
                          0 ? (
                          <>
                            <span className="font-semibold">
                              Your profile is complete
                            </span>{' '}
                            — all {completedStepsCount} sections are saved and
                            ready.
                          </>
                        ) : (
                          <>
                            <span className="font-semibold">
                              {validateAllSections().totalMissingCount} required
                              field(s) remaining across{' '}
                              {validateAllSections().incompleteSections
                                .length ||
                                (completion?.pendingSections.length ?? 0)}{' '}
                              section(s)
                            </span>
                          </>
                        )}
                      </p>
                    </div>
                  </div>

                  {validateAllSections().incompleteSections.length > 0 && (
                    <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-4 space-y-3">
                      <p className="text-xs font-bold uppercase tracking-wider text-amber-900">
                        Incomplete Sections &amp; Missing Fields
                      </p>
                      <div className="space-y-2">
                        {validateAllSections().incompleteSections.map((sec) => (
                          <div
                            key={sec.stepId}
                            className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl border border-amber-200/80 bg-white px-3.5 py-2.5"
                          >
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-slate-900">
                                {sec.stepId}. {sec.stepTitle}{' '}
                                <span className="text-amber-700 font-medium">
                                  ({sec.missingCount} remaining)
                                </span>
                              </p>
                              <p className="text-xs text-slate-600 truncate">
                                {Object.values(sec.errors).join(' · ')}
                              </p>
                            </div>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() =>
                                navigateToFixSection(
                                  sec.stepId,
                                  sec.firstFieldKey,
                                  sec.errors,
                                )
                              }
                              className="shrink-0 border-indigo-200 text-indigo-700 hover:bg-indigo-50"
                            >
                              Fix Now
                            </Button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Unified Compact Profile Summary Panel */}
                  <div className="rounded-2xl border border-slate-200/90 bg-white divide-y divide-slate-100">
                    {/* 1. Personal Information */}
                    <div className="px-5 py-4 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <User className="h-4 w-4 text-indigo-600" />
                          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                            Personal Information
                          </h3>
                        </div>
                        <button
                          type="button"
                          onClick={() => setStep(1)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700 hover:underline cursor-pointer"
                        >
                          <Edit3 className="h-3 w-3" />
                          Edit
                        </button>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-6 gap-y-2">
                        <div>
                          <p className="text-[11px] text-slate-400">
                            Full Name
                          </p>
                          <p className="text-xs font-semibold text-slate-900">
                            {fullName || 'Not Set'}
                          </p>
                        </div>
                        <div>
                          <p className="text-[11px] text-slate-400">
                            Date of Birth
                          </p>
                          <p className="text-xs font-semibold text-slate-900">
                            {formatDateDisplay(dateOfBirth)}
                          </p>
                        </div>
                        <div>
                          <p className="text-[11px] text-slate-400">Gender</p>
                          <p className="text-xs font-semibold text-slate-900">
                            {GENDER_LABELS[gender] ?? 'Prefer not to say'}
                          </p>
                        </div>
                        <div>
                          <p className="text-[11px] text-slate-400">
                            Preferred Language
                          </p>
                          <p className="text-xs font-semibold text-slate-900">
                            {LANGUAGE_LABELS[preferredLanguage] ??
                              preferredLanguage}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* 2. Location & Domicile */}
                    <div className="px-5 py-4 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <MapPin className="h-4 w-4 text-indigo-600" />
                          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                            Location &amp; Domicile
                          </h3>
                        </div>
                        <button
                          type="button"
                          onClick={() => setStep(2)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700 hover:underline cursor-pointer"
                        >
                          <Edit3 className="h-3 w-3" />
                          Edit
                        </button>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-6 gap-y-2">
                        <div>
                          <p className="text-[11px] text-slate-400">Country</p>
                          <p className="text-xs font-semibold text-slate-900">
                            {resolvedNames.countryName}
                          </p>
                        </div>
                        <div>
                          <p className="text-[11px] text-slate-400">
                            Residential State
                          </p>
                          <p className="text-xs font-semibold text-slate-900">
                            {resolvedNames.stateName}
                          </p>
                        </div>
                        <div>
                          <p className="text-[11px] text-slate-400">
                            Admission Domicile
                          </p>
                          <p className="text-xs font-semibold text-slate-900">
                            {resolvedNames.domicileName}
                          </p>
                        </div>
                        <div>
                          <p className="text-[11px] text-slate-400">PIN Code</p>
                          <p className="text-xs font-semibold text-slate-900">
                            {postalCode || 'Not Set'}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* 3. Current Education */}
                    <div className="px-5 py-4 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <GraduationCap className="h-4 w-4 text-indigo-600" />
                          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                            Current Education
                          </h3>
                        </div>
                        <button
                          type="button"
                          onClick={() => setStep(3)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700 hover:underline cursor-pointer"
                        >
                          <Edit3 className="h-3 w-3" />
                          Edit
                        </button>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-6 gap-y-2">
                        <div>
                          <p className="text-[11px] text-slate-400">
                            Education Level
                          </p>
                          <p className="text-xs font-semibold text-slate-900">
                            {resolvedNames.levelName}
                          </p>
                        </div>
                        <div>
                          <p className="text-[11px] text-slate-400">
                            Institution
                          </p>
                          <p className="text-xs font-semibold text-slate-900">
                            {currentInstitutionName || 'Not Set'}
                          </p>
                        </div>
                        <div>
                          <p className="text-[11px] text-slate-400">
                            Academic Year
                          </p>
                          <p className="text-xs font-semibold text-slate-900">
                            {currentAcademicYear || 'Not Set'}
                          </p>
                        </div>
                        <div>
                          <p className="text-[11px] text-slate-400">Status</p>
                          <p className="text-xs font-semibold text-slate-900">
                            {EDU_STATUS_LABELS[currentEducationStatus] ??
                              currentEducationStatus}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* 4. Academic History */}
                    <div className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <BookOpen className="h-4 w-4 text-indigo-600 shrink-0" />
                        <div className="min-w-0">
                          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                            Academic History
                          </h3>
                          <p className="text-xs text-slate-600 mt-0.5">
                            {noPreviousAcademicRecords
                              ? 'Previous academic records are not applicable.'
                              : `${educationListQuery.data?.length ?? 0} academic record(s) saved.`}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setStep(4)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700 hover:underline cursor-pointer shrink-0"
                      >
                        <Edit3 className="h-3 w-3" />
                        Edit
                      </button>
                    </div>

                    {/* 5. Examination Records */}
                    <div className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <FileCheck2 className="h-4 w-4 text-indigo-600 shrink-0" />
                        <div className="min-w-0">
                          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                            Examination Records
                          </h3>
                          <p className="text-xs text-slate-600 mt-0.5">
                            {examParticipation === 'NO' || noEntranceExamsYet
                              ? 'No entrance examinations appeared yet.'
                              : examParticipation === 'PREPARING'
                                ? 'Preparing for an upcoming entrance examination.'
                                : `${examListQuery.data?.length ?? 0} examination record(s) saved.`}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setStep(5)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700 hover:underline cursor-pointer shrink-0"
                      >
                        <Edit3 className="h-3 w-3" />
                        Edit
                      </button>
                    </div>

                    {/* 6. Education Preferences */}
                    <div className="px-5 py-4 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Compass className="h-4 w-4 text-indigo-600" />
                          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                            Education Preferences
                          </h3>
                        </div>
                        <button
                          type="button"
                          onClick={() => setStep(6)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700 hover:underline cursor-pointer"
                        >
                          <Edit3 className="h-3 w-3" />
                          Edit
                        </button>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-6 gap-y-2">
                        <div>
                          <p className="text-[11px] text-slate-400">
                            Target Level
                          </p>
                          <p className="text-xs font-semibold text-slate-900">
                            {resolvedNames.desiredLevelName}
                          </p>
                        </div>
                        <div>
                          <p className="text-[11px] text-slate-400">
                            Target Course
                          </p>
                          <p className="text-xs font-semibold text-slate-900">
                            {preferredCourse || 'Not Set'}
                          </p>
                        </div>
                        <div>
                          <p className="text-[11px] text-slate-400">
                            Ownership
                          </p>
                          <p className="text-xs font-semibold text-slate-900">
                            {OWNERSHIP_LABELS[preferredInstitutionType] ??
                              preferredInstitutionType}
                          </p>
                        </div>
                        <div>
                          <p className="text-[11px] text-slate-400">
                            Admission Year
                          </p>
                          <p className="text-xs font-semibold text-slate-900">
                            {intendedAdmissionYear || 'Not Set'}
                          </p>
                        </div>
                      </div>
                      {preferredStreamIds.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {(streamsQuery.data ?? [])
                            .filter((s) => preferredStreamIds.includes(s.id))
                            .map((s) => (
                              <span
                                key={s.id}
                                className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-indigo-50 text-indigo-700 border border-indigo-200/70"
                              >
                                {s.name}
                              </span>
                            ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Consistent Sticky Action Footer */}
            <div className="sticky bottom-0 z-10 px-4 sm:px-6 py-3 sm:py-4 border-t border-slate-200/90 bg-white/95 backdrop-blur-sm flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
              <div className="flex items-center gap-3">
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
                <span className="hidden sm:inline text-xs font-medium text-slate-400">
                  Step {step} of {STEPS.length}
                </span>
              </div>

              <div className="flex items-center gap-2.5">
                <Button
                  type="button"
                  variant="outline"
                  loading={saving}
                  onClick={() => void handleSaveAsDraft()}
                >
                  <Save className="h-4 w-4 mr-1.5" />
                  Save as Draft
                </Button>

                {step < 7 ? (
                  <Button
                    type="button"
                    loading={saving}
                    onClick={() => void handleSaveAndNext()}
                  >
                    Save &amp; Next
                    <ChevronRight className="h-4 w-4 ml-1" />
                  </Button>
                ) : percentage < 100 ? (
                  <Button
                    type="button"
                    loading={saving}
                    onClick={() => void handleCompleteProfile()}
                  >
                    <Sparkles className="h-4 w-4 mr-1.5" />
                    Complete Profile
                  </Button>
                ) : hasUnsavedChanges ? (
                  <Button
                    type="button"
                    loading={saving}
                    onClick={() => void handleSaveAsDraft()}
                  >
                    <Save className="h-4 w-4 mr-1.5" />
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
          </div>
        </div>
      </div>

      {/* Accessible Delete Confirmation Modal */}
      {confirmDelete && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 p-6 shadow-xl space-y-4">
            <h3 className="text-base font-bold text-slate-900">
              Confirm Deletion
            </h3>
            <p className="text-sm text-slate-600">
              Are you sure you want to delete{' '}
              <span className="font-semibold text-slate-900">
                {confirmDelete.label}
              </span>
              ? This action cannot be undone.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setConfirmDelete(null)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={() => void handleConfirmDelete()}
                className="bg-rose-600 hover:bg-rose-700 text-white"
              >
                Delete
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
