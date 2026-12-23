'use client';

import React, { useCallback, useMemo, useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery } from '@tanstack/react-query';
import {
  AlertCircle,
  ArrowUpDown,
  Bookmark,
  BookmarkCheck,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Clock,
  ExternalLink,
  Filter,
  GitCompare,
  GraduationCap,
  History,
  Info,
  Loader2,
  MapPin,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { CutoffTrendChart } from '@/components/predictors/cutoff-trend-chart';
import { useAuth } from '@/providers/auth-provider';
import { useComparison } from '@/providers/comparison-provider';
import {
  type AdmissionChance,
  type CreatePredictionPayload,
  type DynamicPredictorField,
  type PredictorResultItem,
  type SupportedProgrammeCode,
  predictorsService,
} from '@/services/predictors.service';

const DOMAIN_LABELS: Record<string, string> = {
  MEDICAL: 'Medical',
  DENTAL: 'Dental',
  HOMOEOPATHY: 'Homoeopathy',
  AYURVEDA: 'Ayurveda',
  MANAGEMENT: 'Management',
  ENGINEERING: 'Engineering',
  COMPUTER_APPLICATIONS: 'Computer Applications',
};

const CHANCE_BADGE_MAP: Record<
  AdmissionChance,
  { label: string; className: string }
> = {
  HIGH: {
    label: 'High Chance',
    className:
      'bg-[var(--color-success-soft)] text-[var(--color-success)] border-green-200',
  },
  MODERATE: {
    label: 'Moderate Chance',
    className:
      'bg-[var(--color-warning-soft)] text-[var(--color-warning)] border-amber-200',
  },
  LOW: {
    label: 'Low Chance',
    className:
      'bg-[var(--color-error-soft)] text-[var(--color-error)] border-red-200',
  },
  INSUFFICIENT_DATA: {
    label: 'Insufficient Data',
    className:
      'bg-[var(--color-surface-secondary)] text-[var(--color-text-secondary)] border-[var(--color-border)]',
  },
  NOT_ELIGIBLE: {
    label: 'Not Eligible',
    className: 'bg-red-100 text-red-800 border-red-300',
  },
};

const CONFIDENCE_BADGE_MAP: Record<string, string> = {
  HIGH: 'High Confidence',
  MEDIUM: 'Medium Confidence',
  LOW: 'Low Confidence',
  INSUFFICIENT: 'Insufficient Evidence',
};

const STAGE_STEPS = [
  { key: 'CHECKING_ELIGIBILITY', label: 'Checking eligibility' },
  { key: 'RESEARCHING_SOURCES', label: 'Retrieving latest admission information' },
  { key: 'ANALYSING_CUTOFFS', label: 'Analysing historical cutoffs' },
  { key: 'PREPARING_RESULTS', label: 'Preparing college recommendations' },
];

export function CollegePredictorClient() {
  const { isAuthenticated, user } = useAuth();
  const isStudent = isAuthenticated && user?.role === 'STUDENT';
  const { addItem: addCompareItem, items: compareItems } = useComparison();

  // 1. Supported programmes
  const { data: programmesData, isLoading: loadingProgrammes } = useQuery({
    queryKey: ['predictor-programmes'],
    queryFn: () => predictorsService.getProgrammes(),
    staleTime: 10 * 60 * 1000,
  });

  const programmes = useMemo(
    () => programmesData?.programmes ?? [],
    [programmesData],
  );

  // Core form state
  const [programmeCode, setProgrammeCode] =
    useState<SupportedProgrammeCode>('MBBS');
  const [admissionYear, setAdmissionYear] = useState<number>(2027);
  const [examinationCode, setExaminationCode] = useState<string>('NEET_UG');
  const [examinationYear, setExaminationYear] = useState<number>(2026);
  const [score, setScore] = useState<string>('');
  const [maxScore, setMaxScore] = useState<string>('');
  const [allIndiaRank, setAllIndiaRank] = useState<string>('');
  const [stateRank, setStateRank] = useState<string>('');
  const [categoryRank, setCategoryRank] = useState<string>('');
  const [percentile, setPercentile] = useState<string>('');
  const [category, setCategory] = useState<string>('GEN');
  const [subcategory, setSubcategory] = useState<string>('');
  const [pwdReservation, setPwdReservation] = useState<boolean>(false);
  const [counsellingAuthority, setCounsellingAuthority] = useState<string>('');
  const [quota, setQuota] = useState<string>('');
  const [counsellingRound, setCounsellingRound] = useState<string>('');

  // Course-specific academic fields
  const [class12Percentage, setClass12Percentage] = useState<string>('');
  const [class12Board, setClass12Board] = useState<string>('');
  const [class12Stream, setClass12Stream] = useState<string>('');
  const [pcmPercentage, setPcmPercentage] = useState<string>('');
  const [pcbPercentage, setPcbPercentage] = useState<string>('');
  const [subjectsStudied, setSubjectsStudied] = useState<string>('');
  const [graduationQualification, setGraduationQualification] =
    useState<string>('');
  const [graduationPercentage, setGraduationPercentage] = useState<string>('');
  const [graduationCgpa, setGraduationCgpa] = useState<string>('');
  const [hasMathEligibility, setHasMathEligibility] = useState<boolean>(true);
  const [workExperienceMonths, setWorkExperienceMonths] = useState<string>('');
  const [gatePaper, setGatePaper] = useState<string>('');

  // Admission preferences
  const [domicileStateCode, setDomicileStateCode] = useState<string>('');
  const [locationScope, setLocationScope] = useState<
    'ALL_INDIA' | 'STATES' | 'DISTRICTS' | 'NO_PREFERENCE'
  >('ALL_INDIA');
  const [preferredStates, setPreferredStates] = useState<string[]>([]);
  const [preferredCitiesInput, setPreferredCitiesInput] = useState<string>('');
  const [selectedOwnerships, setSelectedOwnerships] = useState<string[]>([]);
  const [maxAnnualTuitionFee, setMaxAnnualTuitionFee] = useState<string>('');
  const [preferredSpecialization, setPreferredSpecialization] =
    useState<string>('');
  const [willingToRelocate, setWillingToRelocate] = useState<boolean>(true);
  const [stateEligibilityType, setStateEligibilityType] = useState<
    'HOME_STATE' | 'OTHER_STATE' | 'ALL_INDIA'
  >('ALL_INDIA');
  const [customFieldValues, setCustomFieldValues] = useState<
    Record<string, string | number | boolean>
  >({});

  // Job & results state
  const [activeJobId, setActiveJobId] = useState<string | null>(null);
  const [completedRequestId, setCompletedRequestId] = useState<string | null>(
    null,
  );
  const [formError, setFormError] = useState<string | null>(null);
  const [expandedChartIds, setExpandedChartIds] = useState<Set<string>>(
    new Set(),
  );
  const [showHistoryPanel, setShowHistoryPanel] = useState<boolean>(false);

  // Result filters & sorting
  const [filterChance, setFilterChance] = useState<string>('ALL');
  const [filterOwnership, setFilterOwnership] = useState<string>('ALL');
  const [filterState, setFilterState] = useState<string>('ALL');
  const [filterVerifiedOnly, setFilterVerifiedOnly] = useState<boolean>(false);
  const [sortBy, setSortBy] = useState<
    'BEST_MATCH' | 'CONFIDENCE' | 'LOWEST_FEE' | 'RECENT_CUTOFF' | 'NAME'
  >('BEST_MATCH');

  // 2. Dynamic filters for selected programme + exam + authority
  const { data: dynamicFilters, isFetching: loadingFilters } = useQuery({
    queryKey: [
      'predictor-filters',
      programmeCode,
      examinationCode,
      counsellingAuthority,
    ],
    queryFn: () =>
      predictorsService.getFilters({
        programmeCode,
        examinationCode: examinationCode || undefined,
        counsellingAuthority: counsellingAuthority || undefined,
      }),
    enabled: Boolean(programmeCode),
    staleTime: 0,
    refetchOnWindowFocus: true,
  });

  // Derived effective selections from dynamicFilters (avoids setState in useEffect)
  const effectiveExaminationCode = useMemo(() => {
    if (!dynamicFilters) return examinationCode;
    return dynamicFilters.examinations.some((e) => e.code === examinationCode)
      ? examinationCode
      : dynamicFilters.selectedExamination.code;
  }, [dynamicFilters, examinationCode]);

  const effectiveAuthority = useMemo(() => {
    if (!dynamicFilters) return counsellingAuthority;
    return dynamicFilters.counsellingAuthorities.some(
      (a) => a.code === counsellingAuthority,
    )
      ? counsellingAuthority
      : dynamicFilters.selectedAuthority.code;
  }, [dynamicFilters, counsellingAuthority]);

  const effectiveQuota = useMemo(() => {
    if (!dynamicFilters) return quota;
    if (quota && dynamicFilters.quotas.some((q) => q.code === quota)) {
      return quota;
    }
    return dynamicFilters.quotas[0]?.code ?? '';
  }, [dynamicFilters, quota]);

  const effectiveCategory = useMemo(() => {
    if (!dynamicFilters) return category;
    return dynamicFilters.categories.some((c) => c.code === category)
      ? category
      : dynamicFilters.categories[0]?.code ?? 'GEN';
  }, [dynamicFilters, category]);

  // 3. Student profile prefill (non-mutating)
  const [prefillApplied, setPrefillApplied] = useState(false);

  const applyProfilePrefillData = useCallback(
    (prefill: Awaited<ReturnType<typeof predictorsService.getProfilePrefill>>, force = false) => {
      if (!prefill?.hasProfile) return;
      if (prefillApplied && !force) return;

      if (prefill.domicileStateCode) {
        setDomicileStateCode(prefill.domicileStateCode);
      }
      if (prefill.academicDetails.class12Percentage !== undefined) {
        setClass12Percentage(
          String(prefill.academicDetails.class12Percentage),
        );
      }
      if (prefill.academicDetails.class12Board) {
        setClass12Board(prefill.academicDetails.class12Board);
      }
      if (prefill.academicDetails.class12Stream) {
        setClass12Stream(prefill.academicDetails.class12Stream);
      }
      if (prefill.academicDetails.graduationPercentage !== undefined) {
        setGraduationPercentage(
          String(prefill.academicDetails.graduationPercentage),
        );
      }
      if (prefill.academicDetails.graduationCgpa !== undefined) {
        setGraduationCgpa(String(prefill.academicDetails.graduationCgpa));
      }
      if (prefill.academicDetails.graduationQualification) {
        setGraduationQualification(
          prefill.academicDetails.graduationQualification,
        );
      }
      if (prefill.preferences.maxAnnualTuitionFee !== undefined) {
        setMaxAnnualTuitionFee(
          String(prefill.preferences.maxAnnualTuitionFee),
        );
      }
      if (
        prefill.preferences.preferredStates &&
        prefill.preferences.preferredStates.length > 0
      ) {
        setLocationScope('STATES');
        setPreferredStates(prefill.preferences.preferredStates);
      }
      const matchingExam = prefill.examinationRecords.find(
        (r) =>
          r.examinationCode &&
          r.examinationCode.toUpperCase() ===
            effectiveExaminationCode.toUpperCase(),
      );
      if (matchingExam) {
        if (matchingExam.score !== null) setScore(String(matchingExam.score));
        if (matchingExam.rank !== null)
          setAllIndiaRank(String(matchingExam.rank));
        if (matchingExam.percentile !== null)
          setPercentile(String(matchingExam.percentile));
        if (matchingExam.academicYear)
          setExaminationYear(matchingExam.academicYear);
      }
      setPrefillApplied(true);
      if (force) {
        toast.success('Profile details auto-filled into predictor form.');
      }
    },
    [prefillApplied, effectiveExaminationCode],
  );

  const { data: profilePrefill } = useQuery({
    queryKey: ['predictor-profile-prefill'],
    queryFn: async () => {
      const data = await predictorsService.getProfilePrefill();
      if (data.hasProfile && !prefillApplied) {
        queueMicrotask(() => applyProfilePrefillData(data, false));
      }
      return data;
    },
    enabled: isStudent,
    staleTime: 5 * 60 * 1000,
  });

  // 4. Poll active job status
  const { data: jobStatusData } = useQuery({
    queryKey: ['predictor-job', activeJobId],
    queryFn: async () => {
      const status = await predictorsService.getJobStatus(activeJobId!);
      if (status.jobStatus === 'COMPLETED') {
        queueMicrotask(() => {
          setCompletedRequestId(status.id);
          setActiveJobId(null);
        });
      } else if (status.jobStatus === 'FAILED') {
        queueMicrotask(() => {
          setFormError(
            status.errorMessage ??
              'Prediction job failed. Please review your inputs and try again.',
          );
          setActiveJobId(null);
        });
      }
      return status;
    },
    enabled: Boolean(activeJobId),
    refetchInterval: (query) => {
      const status = query.state.data?.jobStatus;
      if (status === 'COMPLETED' || status === 'FAILED') return false;
      return 1200;
    },
  });

  // 5. Fetch completed results
  const { data: resultsData, isLoading: loadingResults } = useQuery({
    queryKey: ['predictor-results', completedRequestId],
    queryFn: () => predictorsService.getResults(completedRequestId!),
    enabled: Boolean(completedRequestId),
  });

  // 6. History for authenticated students
  const {
    data: historyData,
    refetch: refetchHistory,
  } = useQuery({
    queryKey: ['predictor-history'],
    queryFn: () => predictorsService.getHistory(1, 10),
    enabled: isStudent && showHistoryPanel,
  });

  const predictMutation = useMutation({
    mutationFn: (payload: CreatePredictionPayload) =>
      predictorsService.startPrediction(payload),
    onSuccess: (res) => {
      setFormError(null);
      if (res.jobStatus === 'COMPLETED') {
        setCompletedRequestId(res.requestId);
        setActiveJobId(null);
      } else {
        setCompletedRequestId(null);
        setActiveJobId(res.requestId);
      }
    },
    onError: (err: Error) => {
      setFormError(err.message || 'Unable to start prediction.');
    },
  });

  const saveMutation = useMutation({
    mutationFn: (resultId: string) => predictorsService.saveResult(resultId),
    onSuccess: () => {
      toast.success('College saved to your shortlist.');
    },
    onError: (err: Error) => {
      toast.error(err.message || 'Please log in as a student to save colleges.');
    },
  });

  const deleteHistoryMutation = useMutation({
    mutationFn: (id: string) => predictorsService.deleteHistory(id),
    onSuccess: () => {
      toast.success('Prediction history removed.');
      refetchHistory();
    },
  });

  const handleProgrammeChange = (nextCode: SupportedProgrammeCode) => {
    setProgrammeCode(nextCode);
    const prog = programmes.find((p) => p.code === nextCode);
    if (prog) {
      setExaminationCode(prog.defaultExamination);
    }
    setScore('');
    setAllIndiaRank('');
    setStateRank('');
    setCategoryRank('');
    setPercentile('');
    setCounsellingAuthority('');
    setQuota('');
    setPreferredSpecialization('');
    setFormError(null);
  };

  const handlePredictSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const parsedScore = score.trim() !== '' ? Number(score) : undefined;
    const parsedMaxScore =
      maxScore.trim() !== '' ? Number(maxScore) : undefined;
    const parsedAir =
      allIndiaRank.trim() !== '' ? parseInt(allIndiaRank, 10) : undefined;
    const parsedStateRank =
      stateRank.trim() !== '' ? parseInt(stateRank, 10) : undefined;
    const parsedCatRank =
      categoryRank.trim() !== '' ? parseInt(categoryRank, 10) : undefined;
    const parsedPct =
      percentile.trim() !== '' ? Number(percentile) : undefined;
    const parsedClass12 =
      class12Percentage.trim() !== '' ? Number(class12Percentage) : undefined;
    const parsedGradPct =
      graduationPercentage.trim() !== ''
        ? Number(graduationPercentage)
        : undefined;

    if (
      parsedScore === undefined &&
      parsedAir === undefined &&
      parsedStateRank === undefined &&
      parsedCatRank === undefined &&
      parsedPct === undefined &&
      parsedClass12 === undefined &&
      parsedGradPct === undefined
    ) {
      setFormError(
        'Please enter at least one score, rank, percentile, or qualifying percentage.',
      );
      return;
    }

    if (parsedPct !== undefined && (parsedPct < 0 || parsedPct > 100)) {
      setFormError('Percentile must be between 0 and 100.');
      return;
    }

    const selectedExam = dynamicFilters?.selectedExamination;
    if (
      parsedScore !== undefined &&
      selectedExam &&
      selectedExam.maxScore !== null &&
      parsedScore > (parsedMaxScore ?? selectedExam.maxScore)
    ) {
      setFormError(
        `Score cannot exceed maximum score (${parsedMaxScore ?? selectedExam.maxScore}) for ${selectedExam.shortName}.`,
      );
      return;
    }

    for (const df of dynamicFilters?.dynamicFields ?? []) {
      const val = customFieldValues[df.fieldKey];
      const isEmpty = val === undefined || val === null || val === '';
      if (df.isRequired && isEmpty) {
        setFormError(`"${df.label}" is required.`);
        return;
      }
    }

    const domicileStateObj = dynamicFilters?.states.find(
      (s) => s.code === domicileStateCode,
    );

    const payload: CreatePredictionPayload = {
      programmeCode,
      admissionYear,
      examinationCode: effectiveExaminationCode,
      examinationYear,
      ...(parsedScore !== undefined ? { score: parsedScore } : {}),
      ...(parsedMaxScore !== undefined ? { maxScore: parsedMaxScore } : {}),
      ...(parsedAir !== undefined ? { allIndiaRank: parsedAir } : {}),
      ...(parsedStateRank !== undefined ? { stateRank: parsedStateRank } : {}),
      ...(parsedCatRank !== undefined ? { categoryRank: parsedCatRank } : {}),
      ...(parsedPct !== undefined ? { percentile: parsedPct } : {}),
      category: effectiveCategory,
      ...(subcategory.trim() ? { subcategory: subcategory.trim() } : {}),
      pwdReservation,
      ...(effectiveAuthority ? { counsellingAuthority: effectiveAuthority } : {}),
      ...(effectiveQuota ? { quota: effectiveQuota } : {}),
      ...(counsellingRound ? { counsellingRound } : {}),
      academicDetails: {
        ...(parsedClass12 !== undefined ? { class12Percentage: parsedClass12 } : {}),
        ...(class12Board.trim() ? { class12Board: class12Board.trim() } : {}),
        ...(class12Stream.trim() ? { class12Stream: class12Stream.trim() } : {}),
        ...(pcmPercentage.trim() !== ''
          ? { pcmPercentage: Number(pcmPercentage) }
          : {}),
        ...(pcbPercentage.trim() !== ''
          ? { pcbPercentage: Number(pcbPercentage) }
          : {}),
        ...(subjectsStudied.trim()
          ? {
              subjectsStudied: subjectsStudied
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean),
            }
          : {}),
        ...(graduationQualification.trim()
          ? { graduationQualification: graduationQualification.trim() }
          : {}),
        ...(parsedGradPct !== undefined
          ? { graduationPercentage: parsedGradPct }
          : {}),
        ...(graduationCgpa.trim() !== ''
          ? { graduationCgpa: Number(graduationCgpa) }
          : {}),
        ...(selectedProg?.requiresMathEligibility
          ? { hasMathematicsEligibility: hasMathEligibility }
          : {}),
        ...(workExperienceMonths.trim() !== ''
          ? { workExperienceMonths: parseInt(workExperienceMonths, 10) }
          : {}),
        ...(gatePaper.trim() ? { gatePaper: gatePaper.trim() } : {}),
      },
      preferences: {
        ...(domicileStateCode ? { domicileStateCode } : {}),
        ...(domicileStateObj ? { domicileStateName: domicileStateObj.name } : {}),
        locationScope,
        ...(locationScope === 'STATES' && preferredStates.length > 0
          ? { preferredStates }
          : {}),
        ...(locationScope === 'DISTRICTS' && preferredCitiesInput.trim()
          ? {
              preferredDistrictsOrCities: preferredCitiesInput
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean),
            }
          : {}),
        ...(selectedOwnerships.length > 0
          ? { ownershipTypes: selectedOwnerships }
          : {}),
        ...(maxAnnualTuitionFee.trim() !== ''
          ? { maxAnnualTuitionFee: Number(maxAnnualTuitionFee) }
          : {}),
        ...(preferredSpecialization
          ? { preferredSpecialization }
          : {}),
        willingToRelocate,
        stateEligibilityType,
      },
      ...(Object.keys(customFieldValues).length > 0
        ? { customFields: customFieldValues }
        : {}),
    };

    predictMutation.mutate(payload);
  };

  const selectedProg = dynamicFilters?.programme;
  const selectedExam = dynamicFilters?.selectedExamination;

  const groupedProgrammes = useMemo(() => {
    const groups: Record<string, typeof programmes> = {};
    for (const p of programmes) {
      const label = DOMAIN_LABELS[p.category] ?? p.category;
      groups[label] = groups[label] ?? [];
      groups[label].push(p);
    }
    return groups;
  }, [programmes]);

  // Filtered & sorted results
  const filteredResults = useMemo(() => {
    const list = resultsData?.results ?? [];
    const filtered = list.filter((item) => {
      if (filterChance !== 'ALL' && item.admissionChance !== filterChance) {
        return false;
      }
      if (
        filterOwnership !== 'ALL' &&
        !(item.ownershipType ?? '')
          .toLowerCase()
          .includes(filterOwnership.toLowerCase())
      ) {
        return false;
      }
      if (
        filterState !== 'ALL' &&
        (item.state ?? '').toLowerCase() !== filterState.toLowerCase()
      ) {
        return false;
      }
      if (filterVerifiedOnly && item.needsAdminVerification) {
        return false;
      }
      return true;
    });

    const sorted = [...filtered];
    sorted.sort((a, b) => {
      if (sortBy === 'CONFIDENCE') {
        const order = { HIGH: 1, MEDIUM: 2, LOW: 3, INSUFFICIENT: 4 };
        return order[a.dataConfidence] - order[b.dataConfidence];
      }
      if (sortBy === 'LOWEST_FEE') {
        return (a.annualTuitionFee ?? 1e9) - (b.annualTuitionFee ?? 1e9);
      }
      if (sortBy === 'RECENT_CUTOFF') {
        return (b.latestCutoffYear ?? 0) - (a.latestCutoffYear ?? 0);
      }
      if (sortBy === 'NAME') {
        return a.institutionName.localeCompare(b.institutionName);
      }
      return b.rankScore - a.rankScore;
    });

    return sorted;
  }, [
    resultsData,
    filterChance,
    filterOwnership,
    filterState,
    filterVerifiedOnly,
    sortBy,
  ]);

  const resultStates = useMemo(() => {
    const set = new Set<string>();
    for (const r of resultsData?.results ?? []) {
      if (r.state) set.add(r.state);
    }
    return Array.from(set).sort();
  }, [resultsData]);

  const toggleChart = (id: string) => {
    setExpandedChartIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleCompareCollege = (item: PredictorResultItem) => {
    if (!item.institutionId) {
      toast.info(
        'This newly discovered college is awaiting admin verification before it can be compared in the directory.',
      );
      return;
    }
    const alreadyAdded = compareItems.some((c) => c.id === item.institutionId);
    if (alreadyAdded) {
      toast.info(`${item.institutionName} is already in your comparison tray.`);
      return;
    }
    addCompareItem('INSTITUTION', {
      id: item.institutionId,
      label: item.institutionName,
      sublabel: [item.city, item.state].filter(Boolean).join(', '),
    });
  };

  const isRunningJob =
    predictMutation.isPending ||
    Boolean(
      activeJobId &&
        jobStatusData?.jobStatus !== 'COMPLETED' &&
        jobStatusData?.jobStatus !== 'FAILED',
    );

  const renderDynamicField = (df: DynamicPredictorField) => {
    const val = customFieldValues[df.fieldKey];
    const labelText = df.isRequired ? `${df.label} *` : df.label;

    if (df.fieldType === 'BOOLEAN') {
      return (
        <div key={df.id} className="space-y-1 pt-5">
          <label className="flex items-center gap-2 text-xs font-medium text-[var(--color-text)] cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(val)}
              onChange={(e) =>
                setCustomFieldValues((prev) => ({
                  ...prev,
                  [df.fieldKey]: e.target.checked,
                }))
              }
              className="h-4 w-4 rounded border-[var(--color-border-strong)] text-[var(--color-primary)]"
            />
            {labelText}
          </label>
          {df.helpText && (
            <p className="text-[11px] text-[var(--color-text-secondary)]">
              {df.helpText}
            </p>
          )}
        </div>
      );
    }

    if (df.fieldType === 'SELECT') {
      return (
        <div key={df.id} className="space-y-1">
          <Select
            label={labelText}
            value={val !== undefined ? String(val) : ''}
            onChange={(e) =>
              setCustomFieldValues((prev) => ({
                ...prev,
                [df.fieldKey]: e.target.value,
              }))
            }
          >
            <option value="">
              {df.placeholder || `Select ${df.label}`}
            </option>
            {(df.options ?? []).map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </Select>
          {df.helpText && (
            <p className="text-[11px] text-[var(--color-text-secondary)]">
              {df.helpText}
            </p>
          )}
        </div>
      );
    }

    return (
      <div key={df.id} className="space-y-1">
        <Input
          label={labelText}
          type={df.fieldType === 'NUMBER' ? 'number' : 'text'}
          step={df.fieldType === 'NUMBER' ? 'any' : undefined}
          min={df.minValue ?? undefined}
          max={df.maxValue ?? undefined}
          placeholder={df.placeholder ?? ''}
          value={val !== undefined ? String(val) : ''}
          onChange={(e) =>
            setCustomFieldValues((prev) => ({
              ...prev,
              [df.fieldKey]:
                df.fieldType === 'NUMBER' && e.target.value !== ''
                  ? Number(e.target.value)
                  : e.target.value,
            }))
          }
        />
        {df.helpText && (
          <p className="text-[11px] text-[var(--color-text-secondary)]">
            {df.helpText}
          </p>
        )}
      </div>
    );
  };

  const academicDynamicFields = (dynamicFilters?.dynamicFields ?? []).filter(
    (f) => f.section === 'ACADEMIC_EXAM',
  );
  const preferenceDynamicFields = (dynamicFilters?.dynamicFields ?? []).filter(
    (f) => f.section === 'PREFERENCES',
  );

  return (
    <div className="edu-enhanced edu-page-enter min-h-screen w-full bg-[#F7F8FC]">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        {/* Breadcrumb & Premium Header Card */}
        <div
          className="rounded-2xl border border-[#E2E8F0] p-5 sm:p-7 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
          style={{
            background:
              'linear-gradient(135deg, #EEEDFF 0%, #EAF2FF 55%, #FFFFFF 100%)',
          }}
        >
          <div className="space-y-1.5">
            <nav
              aria-label="Breadcrumb"
              className="flex items-center gap-1.5 text-xs text-[#64748B]"
            >
              <Link href="/" className="hover:text-[#4338CA]">
                Home
              </Link>
              <ChevronRight className="h-3.5 w-3.5" />
              <span className="font-semibold text-[#14213D]">
                AI College Predictor
              </span>
            </nav>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#14213D] tracking-tight">
              AI College <span className="text-[#4338CA]">Predictor</span>
            </h1>
            <p className="text-sm text-[#64748B] max-w-2xl leading-relaxed">
              Discover colleges that match your scores, eligibility and admission
              preferences using the latest available admission data.
            </p>
          </div>

        <div className="flex flex-wrap items-center gap-2">
          {isStudent && profilePrefill?.hasProfile && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() =>
                profilePrefill && applyProfilePrefillData(profilePrefill, true)
              }
            >
              <Sparkles className="h-3.5 w-3.5" />
              Auto-fill from Profile
            </Button>
          )}
          {isStudent && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowHistoryPanel((v) => !v)}
            >
              <History className="h-3.5 w-3.5" />
              {showHistoryPanel ? 'Hide History' : 'Prediction History'}
            </Button>
          )}
        </div>
      </div>

      {/* Student History Drawer */}
      {isStudent && showHistoryPanel && (
        <Card className="p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[var(--color-text)]">
              Recent Predictions
            </h2>
            <span className="text-xs text-[var(--color-text-secondary)]">
              Saved to your EducareUs account
            </span>
          </div>
          {historyData?.data && historyData.data.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {historyData.data.map((h) => (
                <div
                  key={h.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] p-3 text-xs"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setCompletedRequestId(h.id);
                      setShowHistoryPanel(false);
                    }}
                    className="text-left space-y-0.5 flex-1 min-w-0 cursor-pointer"
                  >
                    <p className="font-semibold text-[var(--color-text)] truncate">
                      {h.programmeCode} • {h.examinationCode} ({h.admissionYear})
                    </p>
                    <p className="text-[var(--color-text-secondary)]">
                      {h._count.results} colleges •{' '}
                      {new Date(h.createdAt).toLocaleDateString('en-IN')}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteHistoryMutation.mutate(h.id)}
                    aria-label="Delete prediction history"
                    className="p-1.5 text-[var(--color-text-muted)] hover:text-[var(--color-error)] cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-[var(--color-text-secondary)]">
              No saved prediction runs yet.
            </p>
          )}
        </Card>
      )}

      {/* Main Predictor Form */}
      <form onSubmit={handlePredictSubmit} className="space-y-5">
        {/* SECTION 1: Course Selection */}
        <Card className="p-4 sm:p-5 space-y-3">
          <div className="flex items-center gap-2">
            <GraduationCap className="h-4 w-4 text-[var(--color-primary)]" />
            <h2 className="text-sm font-semibold text-[var(--color-text)]">
              1. Course Selection
            </h2>
            {loadingProgrammes && (
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--color-text-muted)]" />
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
            <div className="md:col-span-6">
              <Select
                label="Programme / Course"
                value={programmeCode}
                onChange={(e) =>
                  handleProgrammeChange(e.target.value as SupportedProgrammeCode)
                }
              >
                {Object.entries(groupedProgrammes).map(([groupName, items]) => (
                  <optgroup key={groupName} label={groupName}>
                    {items.map((p) => (
                      <option key={p.code} value={p.code}>
                        {p.shortName} — {p.name}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </Select>
            </div>

            <div className="md:col-span-3">
              <Select
                label="Target Admission Year"
                value={String(admissionYear)}
                onChange={(e) => setAdmissionYear(Number(e.target.value))}
              >
                <option value="2027">2027 (Forecast / Latest Cycles)</option>
                <option value="2026">2026</option>
                <option value="2025">2025</option>
              </Select>
            </div>

            <div className="md:col-span-3">
              <Select
                label="Entrance Examination / Route"
                value={effectiveExaminationCode}
                onChange={(e) => setExaminationCode(e.target.value)}
                disabled={loadingFilters}
              >
                {(dynamicFilters?.examinations ?? []).map((ex) => (
                  <option key={ex.code} value={ex.code}>
                    {ex.shortName}
                  </option>
                ))}
              </Select>
            </div>
          </div>
        </Card>

        {/* SECTION 2: Academic & Examination Details */}
        <Card className="p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[var(--color-primary)]" />
              <h2 className="text-sm font-semibold text-[var(--color-text)]">
                2. Academic and Examination Details
              </h2>
            </div>
            {selectedExam && (
              <span className="text-[11px] font-medium text-[var(--color-text-secondary)]">
                {selectedExam.name}
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <Select
              label="Examination Year"
              value={String(examinationYear)}
              onChange={(e) => setExaminationYear(Number(e.target.value))}
            >
              <option value="2027">2027</option>
              <option value="2026">2026</option>
              <option value="2025">2025</option>
              <option value="2024">2024</option>
            </Select>

            {selectedExam?.supportsScore && (
              <Input
                label={
                  selectedExam.maxScore
                    ? `Score / Marks (Max ${selectedExam.maxScore})`
                    : 'Score / Marks'
                }
                type="number"
                step="any"
                placeholder="e.g. 615"
                value={score}
                onChange={(e) => setScore(e.target.value)}
              />
            )}

            {selectedExam?.code === 'UNIVERSITY_ENTRANCE' && (
              <Input
                label="Maximum Marks"
                type="number"
                placeholder="e.g. 400"
                value={maxScore}
                onChange={(e) => setMaxScore(e.target.value)}
              />
            )}

            {selectedExam?.supportsRank && (
              <Input
                label="All India Rank (AIR)"
                type="number"
                min={1}
                placeholder="e.g. 14500"
                value={allIndiaRank}
                onChange={(e) => setAllIndiaRank(e.target.value)}
              />
            )}

            {selectedExam?.supportsStateRank && (
              <Input
                label="State Rank (Optional)"
                type="number"
                min={1}
                placeholder="e.g. 1250"
                value={stateRank}
                onChange={(e) => setStateRank(e.target.value)}
              />
            )}

            {selectedExam?.supportsCategoryRank && (
              <Input
                label="Category Rank (Optional)"
                type="number"
                min={1}
                placeholder="e.g. 3400"
                value={categoryRank}
                onChange={(e) => setCategoryRank(e.target.value)}
              />
            )}

            {selectedExam?.supportsPercentile && (
              <Input
                label="Percentile (0 - 100)"
                type="number"
                step="0.01"
                min={0}
                max={100}
                placeholder="e.g. 96.45"
                value={percentile}
                onChange={(e) => setPercentile(e.target.value)}
              />
            )}

            <Select
              label="Reservation Category"
              value={effectiveCategory}
              onChange={(e) => setCategory(e.target.value)}
            >
              {(dynamicFilters?.categories ?? []).map((cat) => (
                <option key={cat.code} value={cat.code}>
                  {cat.name}
                </option>
              ))}
            </Select>

            <Input
              label="Subcategory (Optional)"
              placeholder="e.g. Female / Defence"
              value={subcategory}
              onChange={(e) => setSubcategory(e.target.value)}
            />
          </div>

          {/* Course-Specific Academic Eligibility Fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2 border-t border-[var(--color-border)]">
            {selectedProg?.requiresClass12 && (
              <>
                <Input
                  label="Class 12 Percentage (%)"
                  type="number"
                  step="0.01"
                  min={0}
                  max={100}
                  placeholder="e.g. 88.5"
                  value={class12Percentage}
                  onChange={(e) => setClass12Percentage(e.target.value)}
                />
                {(programmeCode === 'MBBS' ||
                  programmeCode === 'BDS' ||
                  programmeCode === 'BAMS' ||
                  programmeCode === 'BHMS') && (
                  <Input
                    label="PCB Aggregate (%)"
                    type="number"
                    step="0.01"
                    min={0}
                    max={100}
                    placeholder="Physics + Chem + Bio %"
                    value={pcbPercentage}
                    onChange={(e) => setPcbPercentage(e.target.value)}
                  />
                )}
                {programmeCode === 'BE_BTECH' && (
                  <Input
                    label="PCM Aggregate (%)"
                    type="number"
                    step="0.01"
                    min={0}
                    max={100}
                    placeholder="Physics + Chem + Maths %"
                    value={pcmPercentage}
                    onChange={(e) => setPcmPercentage(e.target.value)}
                  />
                )}
                {selectedProg.supportsClass12Stream && (
                  <>
                    <Input
                      label="Class 12 Board"
                      placeholder="e.g. CBSE / ISC / State"
                      value={class12Board}
                      onChange={(e) => setClass12Board(e.target.value)}
                    />
                    <Input
                      label="Class 12 Stream"
                      placeholder="e.g. Science / Commerce"
                      value={class12Stream}
                      onChange={(e) => setClass12Stream(e.target.value)}
                    />
                  </>
                )}
                {selectedProg.supportsSubjectMarks && (
                  <Input
                    label="Key Subjects Studied"
                    placeholder="e.g. Mathematics, CS, Accounts"
                    value={subjectsStudied}
                    onChange={(e) => setSubjectsStudied(e.target.value)}
                  />
                )}
              </>
            )}

            {selectedProg?.requiresGraduation && (
              <>
                <Input
                  label={
                    programmeCode === 'MD_MEDICAL'
                      ? 'MBBS Qualification'
                      : programmeCode === 'MDS'
                        ? 'BDS Qualification'
                        : programmeCode === 'MTECH'
                          ? 'BE / B.Tech Specialization'
                          : 'Graduation Degree'
                  }
                  placeholder={
                    programmeCode === 'MD_MEDICAL'
                      ? 'e.g. MBBS (NMC Recognized)'
                      : programmeCode === 'MTECH'
                        ? 'e.g. Computer Science & Engg'
                        : 'e.g. B.Tech / B.Sc / B.Com'
                  }
                  value={graduationQualification}
                  onChange={(e) => setGraduationQualification(e.target.value)}
                />
                <Input
                  label="Graduation Percentage (%)"
                  type="number"
                  step="0.01"
                  min={0}
                  max={100}
                  placeholder="e.g. 74.5"
                  value={graduationPercentage}
                  onChange={(e) => setGraduationPercentage(e.target.value)}
                />
                <Input
                  label="Graduation CGPA (Optional)"
                  type="number"
                  step="0.01"
                  min={0}
                  max={10}
                  placeholder="e.g. 8.2"
                  value={graduationCgpa}
                  onChange={(e) => setGraduationCgpa(e.target.value)}
                />
              </>
            )}

            {selectedProg?.supportsGatePaper && (
              <Input
                label="GATE Paper Code"
                placeholder="e.g. CS, EC, ME, EE"
                value={gatePaper}
                onChange={(e) => setGatePaper(e.target.value)}
              />
            )}

            {selectedProg?.supportsWorkExperience && (
              <Input
                label="Work Experience (Months)"
                type="number"
                min={0}
                placeholder="e.g. 24"
                value={workExperienceMonths}
                onChange={(e) => setWorkExperienceMonths(e.target.value)}
              />
            )}

            {programmeCode === 'MCA' && (
              <div className="flex items-end pb-2">
                <label className="flex items-center gap-2 text-xs font-medium text-[var(--color-text)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={hasMathEligibility}
                    onChange={(e) => setHasMathEligibility(e.target.checked)}
                    className="h-4 w-4 rounded border-[var(--color-border-strong)] text-[var(--color-primary)]"
                  />
                  Studied Mathematics at 10+2 or Graduation
                </label>
              </div>
            )}

            <div className="flex items-end pb-2">
              <label className="flex items-center gap-2 text-xs font-medium text-[var(--color-text)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={pwdReservation}
                  onChange={(e) => setPwdReservation(e.target.checked)}
                  className="h-4 w-4 rounded border-[var(--color-border-strong)] text-[var(--color-primary)]"
                />
                PwD / PwBD Reservation Applicable
              </label>
            </div>

            {academicDynamicFields.map(renderDynamicField)}
          </div>
        </Card>

        {/* SECTION 3: Admission Preferences */}
        <Card className="p-4 sm:p-5 space-y-4">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-[var(--color-secondary)]" />
            <h2 className="text-sm font-semibold text-[var(--color-text)]">
              3. Admission Preferences & Counselling
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <Select
              label="Counselling Authority"
              value={effectiveAuthority}
              onChange={(e) => setCounsellingAuthority(e.target.value)}
            >
              {(dynamicFilters?.counsellingAuthorities ?? []).map((auth) => (
                <option key={auth.code} value={auth.code}>
                  {auth.name}
                </option>
              ))}
            </Select>

            <Select
              label="Admission Quota"
              value={effectiveQuota}
              onChange={(e) => setQuota(e.target.value)}
            >
              {(dynamicFilters?.quotas ?? []).map((q) => (
                <option key={q.code} value={q.code}>
                  {q.name}
                </option>
              ))}
            </Select>

            <Select
              label="Counselling Round (Optional)"
              value={counsellingRound}
              onChange={(e) => setCounsellingRound(e.target.value)}
            >
              <option value="">All / Latest Available Round</option>
              {(dynamicFilters?.rounds ?? []).map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </Select>

            <Select
              label="Domicile State / UT"
              value={domicileStateCode}
              onChange={(e) => setDomicileStateCode(e.target.value)}
            >
              <option value="">Select Domicile State</option>
              {(dynamicFilters?.states ?? []).map((st) => (
                <option key={st.id} value={st.code}>
                  {st.name}
                </option>
              ))}
            </Select>

            <Select
              label="Location Preference Scope"
              value={locationScope}
              onChange={(e) =>
                setLocationScope(
                  e.target.value as
                    | 'ALL_INDIA'
                    | 'STATES'
                    | 'DISTRICTS'
                    | 'NO_PREFERENCE',
                )
              }
            >
              <option value="ALL_INDIA">All India</option>
              <option value="STATES">Multiple Preferred States</option>
              <option value="DISTRICTS">Specific Districts / Cities</option>
              <option value="NO_PREFERENCE">No Location Preference</option>
            </Select>

            {locationScope === 'STATES' && (
              <div className="sm:col-span-2 lg:col-span-4 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-[var(--color-text)]">
                    Select Preferred States ({preferredStates.length} selected)
                  </label>
                  {preferredStates.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setPreferredStates([])}
                      className="text-[11px] text-[var(--color-primary)] hover:underline cursor-pointer"
                    >
                      Clear all
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
                  {(dynamicFilters?.states ?? []).map((st) => {
                    const selected = preferredStates.includes(st.name);
                    return (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() =>
                          setPreferredStates((prev) =>
                            selected
                              ? prev.filter((s) => s !== st.name)
                              : [...prev, st.name],
                          )
                        }
                        className={`px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors cursor-pointer ${
                          selected
                            ? 'bg-[var(--color-primary)] text-white border-[var(--color-primary)]'
                            : 'bg-white text-[var(--color-text-secondary)] border-[var(--color-border-strong)] hover:border-[var(--color-primary)]'
                        }`}
                      >
                        {st.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {locationScope === 'DISTRICTS' && (
              <Input
                label="Preferred Cities / Districts"
                placeholder="e.g. Bengaluru, Pune, Chennai"
                value={preferredCitiesInput}
                onChange={(e) => setPreferredCitiesInput(e.target.value)}
              />
            )}

            <Select
              label="Institution Ownership"
              value={selectedOwnerships[0] ?? ''}
              onChange={(e) =>
                setSelectedOwnerships(e.target.value ? [e.target.value] : [])
              }
            >
              <option value="">All Ownerships</option>
              {(dynamicFilters?.ownerships?.length
                ? dynamicFilters.ownerships
                : [
                    { id: 'gov', code: 'GOV', name: 'Government' },
                    { id: 'pvt', code: 'PVT', name: 'Private' },
                    { id: 'deemed', code: 'DEEMED', name: 'Deemed University' },
                  ]
              ).map((own) => (
                <option key={own.id} value={own.name}>
                  {own.name}
                </option>
              ))}
            </Select>

            <Input
              label="Max Annual Tuition Fee (INR)"
              type="number"
              min={0}
              placeholder="e.g. 500000"
              value={maxAnnualTuitionFee}
              onChange={(e) => setMaxAnnualTuitionFee(e.target.value)}
            />

            {selectedProg?.supportsSpecialization && (
              <div>
                <Input
                  label="Preferred Specialization / Branch"
                  list="verified-specializations-list"
                  placeholder="e.g. Computer Science, General Medicine"
                  value={preferredSpecialization}
                  onChange={(e) => setPreferredSpecialization(e.target.value)}
                />
                <datalist id="verified-specializations-list">
                  {(dynamicFilters?.verifiedSpecializations ?? []).map((sp) => (
                    <option key={sp} value={sp} />
                  ))}
                </datalist>
              </div>
            )}

            {selectedProg?.supportsHomeStateEligibility && (
              <Select
                label="Home-State / All-India Eligibility"
                value={stateEligibilityType}
                onChange={(e) =>
                  setStateEligibilityType(
                    e.target.value as 'HOME_STATE' | 'OTHER_STATE' | 'ALL_INDIA',
                  )
                }
              >
                <option value="ALL_INDIA">All India + State Eligible</option>
                <option value="HOME_STATE">Home State Quota Eligible</option>
                <option value="OTHER_STATE">Other State (OS) Only</option>
              </Select>
            )}

            {preferenceDynamicFields.map(renderDynamicField)}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--color-border)]">
            <label className="flex items-center gap-2 text-xs font-medium text-[var(--color-text)] cursor-pointer">
              <input
                type="checkbox"
                checked={willingToRelocate}
                onChange={(e) => setWillingToRelocate(e.target.checked)}
                className="h-4 w-4 rounded border-[var(--color-border-strong)] text-[var(--color-primary)]"
              />
              Willing to relocate across India for better college matches
            </label>

            {/* SECTION 4: Predict Colleges Button */}
            <Button
              type="submit"
              size="lg"
              loading={isRunningJob}
              disabled={isRunningJob || loadingFilters}
              className="w-full sm:w-auto"
            >
              <Sparkles className="h-4 w-4" />
              {isRunningJob ? 'Predicting Colleges...' : 'Predict Colleges'}
            </Button>
          </div>
        </Card>
      </form>

      {/* Validation / API Error Banner */}
      {formError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-[var(--color-error-soft)] p-3.5 text-sm text-[var(--color-error)]"
        >
          <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
          <span>{formError}</span>
        </div>
      )}

      {/* Meaningful Loading / Backend Job Progress */}
      {isRunningJob && (
        <Card className="p-5 space-y-3 border-[var(--color-primary)]/30">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Loader2 className="h-4 w-4 animate-spin text-[var(--color-primary)]" />
              <p className="text-sm font-semibold text-[var(--color-text)]">
                {jobStatusData?.progressStage ?? 'Starting prediction pipeline...'}
              </p>
            </div>
            <span className="text-xs font-semibold text-[var(--color-primary)]">
              {jobStatusData?.progressPercent ?? 10}%
            </span>
          </div>

          <div className="h-2 w-full rounded-full bg-[var(--color-surface-secondary)] overflow-hidden">
            <div
              className="h-full bg-[var(--color-primary)] transition-all duration-300"
              style={{ width: `${jobStatusData?.progressPercent ?? 10}%` }}
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
            {STAGE_STEPS.map((st, idx) => {
              const currentIdx = STAGE_STEPS.findIndex(
                (s) => s.key === jobStatusData?.jobStatus,
              );
              const done = currentIdx > idx;
              const active = currentIdx === idx;
              return (
                <div
                  key={st.key}
                  className={`flex items-center gap-1.5 text-xs ${
                    done
                      ? 'text-[var(--color-success)] font-medium'
                      : active
                        ? 'text-[var(--color-primary)] font-semibold'
                        : 'text-[var(--color-text-muted)]'
                  }`}
                >
                  {done ? (
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                  ) : active ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" />
                  ) : (
                    <Clock className="h-3.5 w-3.5 shrink-0" />
                  )}
                  <span className="truncate">{st.label}</span>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {/* SECTION 5: Prediction Results */}
      {loadingResults && completedRequestId && (
        <Card className="p-6 flex items-center justify-center gap-2 text-sm text-[var(--color-text-secondary)]">
          <Loader2 className="h-4 w-4 animate-spin" />
          Loading verified prediction results...
        </Card>
      )}

      {resultsData && !isRunningJob && (
        <div className="space-y-4">
          {/* Summary Strip */}
          <Card className="p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-[var(--color-text)]">
                  Prediction Summary — {resultsData.request.programmeCode} (
                  {resultsData.request.examinationCode})
                </h2>
                <p className="text-xs text-[var(--color-text-secondary)]">
                  Target Cycle: {resultsData.request.admissionYear} • Methodology{' '}
                  {resultsData.request.methodologyVersion} •{' '}
                  {resultsData.request.geminiUsed
                    ? 'Gemini Google Search Grounded'
                    : 'Verified Database Records'}
                  {resultsData.request.dataFreshnessAt &&
                    ` • Verified ${new Date(
                      resultsData.request.dataFreshnessAt,
                    ).toLocaleString('en-IN')}`}
                </p>
              </div>
              {resultsData.request.summary?.cacheHit && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-[var(--color-info-soft)] text-[var(--color-info)]">
                  Cached Verified Dataset
                </span>
              )}
            </div>

            {resultsData.request.summary && (
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] p-2.5">
                  <p className="text-[11px] text-[var(--color-text-secondary)]">
                    Total Eligible
                  </p>
                  <p className="text-lg font-bold text-[var(--color-text)]">
                    {resultsData.request.summary.totalEligibleInstitutions}
                  </p>
                </div>
                <div className="rounded-lg border border-green-200 bg-[var(--color-success-soft)] p-2.5">
                  <p className="text-[11px] text-[var(--color-success)]">
                    High Chance
                  </p>
                  <p className="text-lg font-bold text-[var(--color-success)]">
                    {resultsData.request.summary.highChanceCount}
                  </p>
                </div>
                <div className="rounded-lg border border-amber-200 bg-[var(--color-warning-soft)] p-2.5">
                  <p className="text-[11px] text-[var(--color-warning)]">
                    Moderate Chance
                  </p>
                  <p className="text-lg font-bold text-[var(--color-warning)]">
                    {resultsData.request.summary.moderateChanceCount}
                  </p>
                </div>
                <div className="rounded-lg border border-red-200 bg-[var(--color-error-soft)] p-2.5">
                  <p className="text-[11px] text-[var(--color-error)]">
                    Low Chance
                  </p>
                  <p className="text-lg font-bold text-[var(--color-error)]">
                    {resultsData.request.summary.lowChanceCount}
                  </p>
                </div>
                <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-secondary)] p-2.5">
                  <p className="text-[11px] text-[var(--color-text-secondary)]">
                    Insufficient Data
                  </p>
                  <p className="text-lg font-bold text-[var(--color-text)]">
                    {resultsData.request.summary.insufficientDataCount}
                  </p>
                </div>
              </div>
            )}

            {/* Eligibility / Fallback / Research Warnings */}
            {resultsData.request.summary?.eligibilityWarnings?.map((w, i) => (
              <div
                key={i}
                className="flex items-start gap-2 rounded-md bg-[var(--color-warning-soft)] border border-amber-200 p-2.5 text-xs text-[var(--color-warning)]"
              >
                <Info className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{w}</span>
              </div>
            ))}
            {resultsData.request.summary?.researchNote && (
              <div className="flex items-start gap-2 rounded-md bg-[var(--color-info-soft)] border border-blue-200 p-2.5 text-xs text-[var(--color-info)]">
                <Info className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{resultsData.request.summary.researchNote}</span>
              </div>
            )}
          </Card>

          {/* Result Filters & Sorting */}
          {resultsData.results.length > 0 && (
            <Card className="p-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <Filter className="h-3.5 w-3.5 text-[var(--color-text-secondary)]" />
                <select
                  aria-label="Filter by admission chance"
                  value={filterChance}
                  onChange={(e) => setFilterChance(e.target.value)}
                  className="edu-select h-8 px-2.5 text-xs bg-white border border-[var(--color-border-strong)] rounded-lg"
                >
                  <option value="ALL">All Chances</option>
                  <option value="HIGH">High Chance</option>
                  <option value="MODERATE">Moderate Chance</option>
                  <option value="LOW">Low Chance</option>
                  <option value="INSUFFICIENT_DATA">Insufficient Data</option>
                </select>

                <select
                  aria-label="Filter by ownership"
                  value={filterOwnership}
                  onChange={(e) => setFilterOwnership(e.target.value)}
                  className="edu-select h-8 px-2.5 text-xs bg-white border border-[var(--color-border-strong)] rounded-lg"
                >
                  <option value="ALL">All Ownerships</option>
                  <option value="Government">Government</option>
                  <option value="Private">Private</option>
                  <option value="Deemed">Deemed</option>
                </select>

                <select
                  aria-label="Filter by state"
                  value={filterState}
                  onChange={(e) => setFilterState(e.target.value)}
                  className="h-8 px-2.5 text-xs bg-white border border-[var(--color-border-strong)] rounded-md"
                >
                  <option value="ALL">All States</option>
                  {resultStates.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>

                <label className="flex items-center gap-1.5 text-xs text-[var(--color-text-secondary)] cursor-pointer pl-1">
                  <input
                    type="checkbox"
                    checked={filterVerifiedOnly}
                    onChange={(e) => setFilterVerifiedOnly(e.target.checked)}
                    className="h-3.5 w-3.5 rounded"
                  />
                  Directory Verified Only
                </label>
              </div>

              <div className="flex items-center gap-2">
                <ArrowUpDown className="h-3.5 w-3.5 text-[var(--color-text-secondary)]" />
                <select
                  aria-label="Sort results"
                  value={sortBy}
                  onChange={(e) =>
                    setSortBy(
                      e.target.value as
                        | 'BEST_MATCH'
                        | 'CONFIDENCE'
                        | 'LOWEST_FEE'
                        | 'RECENT_CUTOFF'
                        | 'NAME',
                    )
                  }
                  className="h-8 px-2.5 text-xs bg-white border border-[var(--color-border-strong)] rounded-md"
                >
                  <option value="BEST_MATCH">Sort: Best Admission Match</option>
                  <option value="CONFIDENCE">Sort: Highest Confidence</option>
                  <option value="LOWEST_FEE">Sort: Lowest Annual Fee</option>
                  <option value="RECENT_CUTOFF">
                    Sort: Most Recent Verified Cutoff
                  </option>
                  <option value="NAME">Sort: Institution Name</option>
                </select>
              </div>
            </Card>
          )}

          {/* Insufficient Data Empty State */}
          {filteredResults.length === 0 && (
            <Card className="p-6 text-center space-y-2">
              <AlertCircle className="h-6 w-6 text-[var(--color-warning)] mx-auto" />
              <p className="text-sm font-semibold text-[var(--color-text)]">
                {resultsData.request.summary?.insufficientDataMessage ??
                  'Insufficient verified admission data to generate a reliable prediction for these filters.'}
              </p>
              <p className="text-xs text-[var(--color-text-secondary)] max-w-lg mx-auto">
                EducareUs never fabricates cutoff ranks or admission chances. Try
                broadening your location or fee filters, or check back after the
                official counselling authority publishes updated cutoffs.
              </p>
            </Card>
          )}

          {/* College Result Cards */}
          <div className="edu-stagger space-y-3">
            {filteredResults.map((item) => {
              const chanceBadge = CHANCE_BADGE_MAP[item.admissionChance];
              const isExpanded = expandedChartIds.has(item.id);
              const studentRankVal =
                (resultsData.request.normalizedInputs?.allIndiaRank as
                  | number
                  | null) ??
                (resultsData.request.normalizedInputs?.stateRank as
                  | number
                  | null) ??
                null;
              const studentScoreVal =
                (resultsData.request.normalizedInputs?.score as number | null) ??
                null;
              const studentPctVal =
                (resultsData.request.normalizedInputs?.percentile as
                  | number
                  | null) ?? null;

              return (
                <Card key={item.id} interactive className="p-4 sm:p-5 space-y-3">
                  <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-bold text-[var(--color-text)]">
                          {item.institutionName}
                        </h3>
                        {!item.needsAdminVerification ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-[var(--color-primary-soft)] text-[var(--color-primary)]">
                            <ShieldCheck className="h-3 w-3" />
                            Verified Directory
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-amber-50 text-amber-700 border border-amber-200">
                            Discovered (Pending Admin Verification)
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--color-text-secondary)]">
                        {(item.city || item.state) && (
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5" />
                            {[item.city, item.state].filter(Boolean).join(', ')}
                          </span>
                        )}
                        {(item.institutionType || item.ownershipType) && (
                          <span className="inline-flex items-center gap-1">
                            <Building2 className="h-3.5 w-3.5" />
                            {[item.ownershipType, item.institutionType]
                              .filter(Boolean)
                              .join(' • ')}
                          </span>
                        )}
                        <span>
                          {item.programmeName}
                          {item.specialization
                            ? ` — ${item.specialization}`
                            : ''}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <span
                        className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold border ${chanceBadge.className}`}
                      >
                        {chanceBadge.label}
                      </span>
                      <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-[var(--color-surface-secondary)] text-[var(--color-text-secondary)]">
                        {CONFIDENCE_BADGE_MAP[item.dataConfidence] ??
                          item.dataConfidence}
                      </span>
                    </div>
                  </div>

                  {/* Key Metrics Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 rounded-lg bg-[var(--color-bg)] border border-[var(--color-border)] p-3 text-xs">
                    <div>
                      <p className="text-[11px] text-[var(--color-text-secondary)]">
                        Latest Comparable Cutoff
                      </p>
                      <p className="font-semibold text-[var(--color-text)]">
                        {item.latestCutoffRank !== null
                          ? `Rank ${item.latestCutoffRank.toLocaleString('en-IN')}`
                          : item.latestCutoffPercentile !== null
                            ? `${item.latestCutoffPercentile}%ile`
                            : item.latestCutoffScore !== null
                              ? `Score ${item.latestCutoffScore}`
                              : 'Not Available'}
                        {item.latestCutoffYear
                          ? ` (${item.latestCutoffYear})`
                          : ''}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-[var(--color-text-secondary)]">
                        Quota & Category
                      </p>
                      <p className="font-semibold text-[var(--color-text)]">
                        {item.quota ?? 'Open'} • {item.category ?? 'GEN'}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-[var(--color-text-secondary)]">
                        Verified Annual Fee
                      </p>
                      <p className="font-semibold text-[var(--color-text)]">
                        {item.annualTuitionFee !== null
                          ? `₹${item.annualTuitionFee.toLocaleString('en-IN')}`
                          : 'Not Published'}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-[var(--color-text-secondary)]">
                        Counselling Authority
                      </p>
                      <p className="font-semibold text-[var(--color-text)]">
                        {item.counsellingAuthority ?? item.examinationCode}
                      </p>
                    </div>
                  </div>

                  {/* AI Explanation */}
                  {item.aiExplanation && (
                    <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
                      {item.aiExplanation}
                    </p>
                  )}

                  {/* Action Buttons */}
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {item.institutionSlug && (
                      <Link href={`/colleges/${item.institutionSlug}`}>
                        <Button variant="outline" size="sm">
                          View College
                        </Button>
                      </Link>
                    )}
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => toggleChart(item.id)}
                    >
                      {isExpanded ? (
                        <>
                          <ChevronUp className="h-3.5 w-3.5" />
                          Hide Cutoff Trends
                        </>
                      ) : (
                        <>
                          <ChevronDown className="h-3.5 w-3.5" />
                          View Cutoff Trends
                        </>
                      )}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleCompareCollege(item)}
                    >
                      <GitCompare className="h-3.5 w-3.5" />
                      Compare
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => saveMutation.mutate(item.id)}
                      disabled={saveMutation.isPending}
                    >
                      {item.isSaved ? (
                        <>
                          <BookmarkCheck className="h-3.5 w-3.5 text-[var(--color-success)]" />
                          Saved
                        </>
                      ) : (
                        <>
                          <Bookmark className="h-3.5 w-3.5" />
                          Save College
                        </>
                      )}
                    </Button>
                    {item.sourceUrl && (
                      <a
                        href={item.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <Button variant="ghost" size="sm">
                          View Official Source
                          <ExternalLink className="h-3.5 w-3.5" />
                        </Button>
                      </a>
                    )}
                  </div>

                  {/* Expandable Cutoff Chart */}
                  {isExpanded && (
                    <CutoffTrendChart
                      institutionName={item.institutionName}
                      historicalCutoffs={item.historicalCutoffs ?? []}
                      forecastRange={item.forecastRange}
                      studentRank={studentRankVal}
                      studentScore={studentScoreVal}
                      studentPercentile={studentPctVal}
                    />
                  )}
                </Card>
              );
            })}
          </div>

          {/* Grounded Sources Footer */}
          {resultsData.sources.length > 0 && (
            <Card className="p-4 space-y-2">
              <p className="text-xs font-semibold text-[var(--color-text)]">
                Supporting Official & Grounded Sources ({resultsData.sources.length})
              </p>
              <ul className="grid grid-cols-1 md:grid-cols-2 gap-1.5 text-xs">
                {resultsData.sources.map((src) => (
                  <li key={src.id} className="flex items-center gap-2 truncate">
                    <span
                      className={`h-2 w-2 rounded-full shrink-0 ${
                        src.isOfficial
                          ? 'bg-[var(--color-success)]'
                          : 'bg-[var(--color-warning)]'
                      }`}
                    />
                    <a
                      href={src.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[var(--color-primary)] hover:underline truncate"
                    >
                      {src.title || src.domain}
                    </a>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>
      )}
      </div>
    </div>
  );
}
