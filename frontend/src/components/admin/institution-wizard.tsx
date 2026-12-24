'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  ArrowLeft,
  Award,
  BookOpen,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  FileCheck2,
  Globe2,
  GraduationCap,
  History,
  IndianRupee,
  Link2,
  Loader2,
  MapPin,
  MoreVertical,
  Plus,
  Save,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { ErrorState } from '@/components/ui/states';
import { adminService } from '@/services/admin.service';

const WIZARD_STEPS = [
  {
    id: 1,
    key: 'basic_info',
    title: 'Basic Information',
    subtitle: 'Identity, type & governance',
    icon: Building2,
  },
  {
    id: 2,
    key: 'contact_location',
    title: 'Contact & Location',
    subtitle: 'Address, website & contacts',
    icon: MapPin,
  },
  {
    id: 3,
    key: 'programmes',
    title: 'Programme Offerings',
    subtitle: 'Canonical courses & intake',
    icon: GraduationCap,
  },
  {
    id: 4,
    key: 'affiliation',
    title: 'University Affiliation',
    subtitle: 'Parent / affiliating university',
    icon: Link2,
  },
  {
    id: 5,
    key: 'recognition',
    title: 'Recognition & Rankings',
    subtitle: 'NAAC, approvals & NIRF',
    icon: Award,
  },
  {
    id: 6,
    key: 'fees_sources',
    title: 'Fees & Sources',
    subtitle: 'Fee structures & official links',
    icon: IndianRupee,
  },
  {
    id: 7,
    key: 'facilities_placements',
    title: 'Facilities & Placements',
    subtitle: 'Campus amenities & CTC stats',
    icon: Sparkles,
  },
  {
    id: 8,
    key: 'review_publish',
    title: 'Review & Publish',
    subtitle: 'Verify & publish institution',
    icon: FileCheck2,
  },
] as const;

interface InstitutionWizardProps {
  institutionId?: string;
  initialStep?: number;
}

export function InstitutionWizard({
  institutionId,
  initialStep = 1,
}: InstitutionWizardProps) {
  const router = useRouter();
  const qc = useQueryClient();
  const [step, setStep] = useState(
    initialStep >= 1 && initialStep <= WIZARD_STEPS.length ? initialStep : 1,
  );
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [moreActionsOpen, setMoreActionsOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const pendingFocusFieldRef = useRef<string | null>(null);
  const hydratedRef = useRef(false);

  const isNew = !institutionId;

  const { data: lookups } = useQuery({
    queryKey: ['admin-institution-lookups'],
    queryFn: () => adminService.getInstitutionLookups(),
  });

  const { data: academicLookups } = useQuery({
    queryKey: ['admin-academic-lookups'],
    queryFn: () => adminService.getAcademicLookups(),
  });

  const {
    data: detail,
    isLoading: detailLoading,
    isError: detailError,
    error: detailErrObj,
    refetch: refetchDetail,
  } = useQuery({
    queryKey: ['admin-institution-detail', institutionId],
    queryFn: () => adminService.getInstitutionDetail(institutionId!),
    enabled: Boolean(institutionId),
  });

  useEffect(() => {
    hydratedRef.current = false;
  }, [institutionId]);

  // Step 1 & 2 form state
  const [form, setForm] = useState({
    canonicalName: '',
    shortName: '',
    institutionTypeId: '',
    ownershipId: '',
    universityStatus: 'NON_UNIVERSITY',
    autonomyStatus: 'NON_AUTONOMOUS',
    isInstituteOfNationalImportance: false,
    establishedYear: '',
    aisheCode: '',
    description: '',
    countryId: '',
    stateId: '',
    districtId: '',
    addressLine1: '',
    addressLine2: '',
    landmark: '',
    pincode: '',
    websiteUrl: '',
    officialEmail: '',
    officialPhone: '',
    contactPerson: '',
  });

  // Step 3: Programme form & inline canonical creation
  const [progPickerQuery, setProgPickerQuery] = useState('');
  const [createProgMode, setCreateProgMode] = useState(false);
  const [qualPickerQuery, setQualPickerQuery] = useState('');
  const [showAllQuals, setShowAllQuals] = useState(false);
  const [createQualMode, setCreateQualMode] = useState(false);
  const [progForm, setProgForm] = useState({
    programmeId: '',
    academicSessionId: '',
    studyModeId: '',
    learningModeId: '',
    totalIntake: '',
  });
  const [newProgForm, setNewProgForm] = useState({
    name: '',
    code: '',
    shortName: '',
    educationLevelId: '',
    qualificationId: '',
    streamId: '',
    disciplineId: '',
  });
  const [newQualForm, setNewQualForm] = useState({
    name: '',
    code: '',
    shortName: '',
    educationLevelId: '',
    qualificationCategoryId: '',
  });

  // Step 4: Affiliation
  const [affiliationApplicable, setAffiliationApplicable] = useState(true);
  const [univPickerQuery, setUnivPickerQuery] = useState('');
  const [createUnivMode, setCreateUnivMode] = useState(false);
  const [affForm, setAffForm] = useState({
    universityId: '',
    affiliationType: 'AFFILIATED',
    referenceNumber: '',
  });
  const [newUnivForm, setNewUnivForm] = useState({
    name: '',
    shortName: '',
    universityCategory: 'STATE_PUBLIC',
  });

  // Step 5: Accreditation & Recognition
  const [accForm, setAccForm] = useState({
    accreditingBody: 'NAAC',
    gradeOrStatus: '',
    score: '',
  });
  const [recForm, setRecForm] = useState({
    authorityId: '',
    recognitionType: 'STATUTORY_APPROVAL',
    referenceNumber: '',
  });
  const [rankForm, setRankForm] = useState({
    rankingAgency: 'NIRF',
    rankingCategory: 'Overall',
    rankPosition: '',
    academicYear: String(new Date().getFullYear()),
  });

  // Step 8: Facilities & Placements
  const [facilityForm, setFacilityForm] = useState({
    facilityCode: 'LIBRARY',
    facilityName: '',
    details: '',
  });
  const [placementForm, setPlacementForm] = useState({
    academicSessionId: '',
    eligibleStudents: '',
    placedStudents: '',
    medianCtc: '',
    highestCtc: '',
  });

  // Step 6: Fees & Official Sources
  const [feeForm, setFeeForm] = useState({
    offeringId: '',
    academicSessionId: '',
    totalAnnualAmount: '',
    totalProgrammeAmount: '',
  });
  const [sourceForm, setSourceForm] = useState({
    websiteType: 'OFFICIAL',
    url: '',
  });

  // Hydrate default lookups for new institutions
  useEffect(() => {
    if (!lookups) return;
    queueMicrotask(() => {
      setForm((prev) => ({
        ...prev,
        institutionTypeId:
          prev.institutionTypeId || lookups.institutionTypes[0]?.id || '',
        ownershipId: prev.ownershipId || lookups.ownerships[0]?.id || '',
        countryId:
          prev.countryId ||
          lookups.countries.find((c) => c.iso2 === 'IN')?.id ||
          lookups.countries[0]?.id ||
          '',
      }));
      setProgForm((prev) => ({
        ...prev,
        academicSessionId:
          prev.academicSessionId ||
          lookups.academicSessions.find((s) => s.isCurrent)?.id ||
          lookups.academicSessions[0]?.id ||
          '',
        studyModeId: prev.studyModeId || lookups.studyModes[0]?.id || '',
        learningModeId:
          prev.learningModeId || lookups.learningModes[0]?.id || '',
      }));
      setAffForm((prev) => ({
        ...prev,
        universityId: prev.universityId || lookups.universities[0]?.id || '',
      }));
      setFeeForm((prev) => ({
        ...prev,
        academicSessionId:
          prev.academicSessionId ||
          lookups.academicSessions.find((s) => s.isCurrent)?.id ||
          lookups.academicSessions[0]?.id ||
          '',
      }));
      setPlacementForm((prev) => ({
        ...prev,
        academicSessionId:
          prev.academicSessionId ||
          lookups.academicSessions.find((s) => s.isCurrent)?.id ||
          lookups.academicSessions[0]?.id ||
          '',
      }));
    });
  }, [lookups]);

  // Hydrate existing institution detail
  useEffect(() => {
    if (!detail || hydratedRef.current) return;
    hydratedRef.current = true;
    const d = detail as Record<string, unknown>;
    const addresses = (d.addresses as Array<Record<string, unknown>>) ?? [];
    const contacts = (d.contacts as Array<Record<string, unknown>>) ?? [];
    const websites = (d.websites as Array<Record<string, unknown>>) ?? [];
    const identifiers = (d.identifiers as Array<Record<string, unknown>>) ?? [];
    const primaryAddr = addresses[0];
    const primaryContact = contacts[0];
    const primaryWebsite = websites.find((w) => w.isPrimary) ?? websites[0];
    const aishe = identifiers.find((i) => i.identifierType === 'AISHE');

    setForm({
      canonicalName: String(d.canonicalName ?? ''),
      shortName: String(d.shortName ?? ''),
      institutionTypeId: String(d.institutionTypeId ?? ''),
      ownershipId: String(d.ownershipId ?? ''),
      universityStatus: String(d.universityStatus ?? 'NON_UNIVERSITY'),
      autonomyStatus: String(d.autonomyStatus ?? 'NON_AUTONOMOUS'),
      isInstituteOfNationalImportance: Boolean(
        d.isInstituteOfNationalImportance,
      ),
      establishedYear: d.establishedYear ? String(d.establishedYear) : '',
      aisheCode: String(aishe?.identifierValue ?? ''),
      description: String(d.description ?? ''),
      countryId: String(d.countryId ?? ''),
      stateId: String(d.stateId ?? ''),
      districtId: String(d.districtId ?? ''),
      addressLine1: String(primaryAddr?.addressLine1 ?? ''),
      addressLine2: String(primaryAddr?.addressLine2 ?? ''),
      landmark: String(primaryAddr?.landmark ?? ''),
      pincode: String(primaryAddr?.pincode ?? ''),
      websiteUrl: String(primaryWebsite?.url ?? ''),
      officialEmail: String(primaryContact?.email ?? ''),
      officialPhone: String(primaryContact?.phone ?? ''),
      contactPerson: String(primaryContact?.contactPerson ?? ''),
    });
    const uStatus = String(d.universityStatus ?? 'NON_UNIVERSITY');
    if (
      Boolean(d.isInstituteOfNationalImportance) ||
      uStatus === 'INDEPENDENT_DEGREE_AWARDING' ||
      uStatus === 'UNIVERSITY_AUTONOMOUS'
    ) {
      queueMicrotask(() => {
        setAffiliationApplicable(false);
      });
    }
  }, [detail]);

  // Smooth scroll & focus on Fix Now / validation redirect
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
        const focusable = container.matches('input, select, textarea, button')
          ? container
          : container.querySelector<HTMLElement>(
              'input, select, textarea, button',
            );
        focusable?.focus({ preventScroll: true });
      }
    }, 120);
    return () => window.clearTimeout(timer);
  }, [step]);

  const d = (detail ?? {}) as Record<string, unknown>;
  const offerings =
    (d.programmeOfferings as Array<Record<string, unknown>>) ?? [];
  const affiliations = (d.affiliations as Array<Record<string, unknown>>) ?? [];
  const accreditations =
    (d.accreditations as Array<Record<string, unknown>>) ?? [];
  const recognitions = (d.recognitions as Array<Record<string, unknown>>) ?? [];
  const approvals = (d.approvals as Array<Record<string, unknown>>) ?? [];
  const rankings = (d.rankings as Array<Record<string, unknown>>) ?? [];
  const facilities = (d.facilities as Array<Record<string, unknown>>) ?? [];
  const placementStats =
    ((d.placementStats ?? d.placementStatistics) as Array<
      Record<string, unknown>
    >) ?? [];
  const websites = (d.websites as Array<Record<string, unknown>>) ?? [];

  const history =
    (d.verificationHistory as Array<Record<string, unknown>>) ?? [];
  const instType = d.institutionType as { name?: string } | undefined;
  const ownership = d.ownership as { name?: string } | undefined;
  const stateObj = d.state as { name?: string } | undefined;
  const isVerified = d.verificationStatus === 'VERIFIED';
  const isPublished = d.publicationStatus === 'PUBLISHED';

  const enrichAiMutation = useMutation({
    mutationFn: () => adminService.enrichInstitution(institutionId!),
    onSuccess: (res) => {
      toast.success(`Generated ${res.proposalsCreated} AI enrichment proposal(s)`);
      setMoreActionsOpen(false);
      void invalidateDetail();
    },
    onError: (e: Error) => toast.error(e.message || 'AI enrichment failed'),
  });

  const verifyAiMutation = useMutation({
    mutationFn: () => adminService.verifyInstitutionOfficialInfo(institutionId!),
    onSuccess: (res) => {
      toast.success(
        `Verified against ${res.groundingSources?.length ?? 0} official source(s)`,
      );
      setMoreActionsOpen(false);
      void invalidateDetail();
    },
    onError: (e: Error) =>
      toast.error(e.message || 'Official verification failed'),
  });

  const unpublishMutation = useMutation({
    mutationFn: () =>
      adminService.updateInstitution(institutionId!, {
        publicationStatus: 'DRAFT',
      }),
    onSuccess: () => {
      toast.success('Institution unpublished (moved to Draft)');
      setMoreActionsOpen(false);
      void invalidateDetail();
    },
    onError: (e: Error) => toast.error(e.message || 'Failed to unpublish'),
  });

  const feeRows = useMemo(() => {
    const rows: Array<{
      id: string;
      programmeName: string;
      totalAnnualAmount: string | number;
      totalProgrammeAmount?: string | number | null;
    }> = [];
    for (const off of offerings) {
      const p = off.programme as { name?: string } | undefined;
      const fs = (off.feeStructures as Array<Record<string, unknown>>) ?? [];
      for (const f of fs) {
        rows.push({
          id: String(f.id),
          programmeName: String(p?.name ?? 'Programme'),
          totalAnnualAmount: f.totalAnnualAmount as string | number,
          totalProgrammeAmount: f.totalProgrammeAmount as
            | string
            | number
            | null
            | undefined,
        });
      }
    }
    return rows;
  }, [offerings]);

  const {
    data: geoDistricts = [],
    isFetching: isLoadingGeoDistricts,
  } = useQuery({
    queryKey: ['admin-geo-districts', form.stateId],
    queryFn: () => adminService.getGeoDistricts(form.stateId),
    enabled: Boolean(form.stateId),
    staleTime: 1000 * 60 * 30,
  });

  const filteredDistricts = useMemo(() => {
    if (!form.stateId) return [];
    if (geoDistricts.length > 0) return geoDistricts;
    if (!lookups?.districts) return [];
    return lookups.districts.filter((dist) => dist.stateId === form.stateId);
  }, [geoDistricts, lookups, form.stateId]);

  const selectedStateName = useMemo(
    () => lookups?.states.find((s) => s.id === form.stateId)?.name ?? '',
    [lookups, form.stateId],
  );

  const selectedDistrictName = useMemo(
    () => filteredDistricts.find((d) => d.id === form.districtId)?.name ?? '',
    [filteredDistricts, form.districtId],
  );

  const {
    data: geoCities = [],
    isFetching: isLoadingGeoCities,
  } = useQuery({
    queryKey: ['admin-geo-cities', form.stateId, form.districtId],
    queryFn: () =>
      adminService.getGeoCities({
        stateId: form.stateId || undefined,
        districtId: form.districtId || undefined,
      }),
    enabled: Boolean(form.stateId),
    staleTime: 1000 * 60 * 30,
  });

  const [cityDropdownOpen, setCityDropdownOpen] = useState(false);
  const [cityQuery, setCityQuery] = useState('');
  const [isLookingUpPincode, setIsLookingUpPincode] = useState(false);
  const cityContainerRef = useRef<HTMLDivElement>(null);

  const [addressDropdownOpen, setAddressDropdownOpen] = useState(false);
  const [addressSuggestions, setAddressSuggestions] = useState<
    Array<{
      displayName: string;
      addressLine1: string;
      city: string | null;
      district: string | null;
      state: string | null;
      pincode: string | null;
      lat: number;
      lon: number;
    }>
  >([]);
  const [isSearchingAddress, setIsSearchingAddress] = useState(false);
  const addressContainerRef = useRef<HTMLDivElement>(null);
  const addressSelectedRef = useRef(false);

  useEffect(() => {
    const onDocMouseDown = (event: MouseEvent) => {
      if (
        cityContainerRef.current &&
        !cityContainerRef.current.contains(event.target as Node)
      ) {
        setCityDropdownOpen(false);
      }
      if (
        addressContainerRef.current &&
        !addressContainerRef.current.contains(event.target as Node)
      ) {
        setAddressDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocMouseDown);
    return () => document.removeEventListener('mousedown', onDocMouseDown);
  }, []);

  const filteredGeoCities = useMemo(() => {
    const q = cityQuery.trim().toLowerCase();
    if (!q) return geoCities;
    return geoCities.filter((c) => c.name.toLowerCase().includes(q));
  }, [geoCities, cityQuery]);

  useEffect(() => {
    if (step !== 2 || !addressDropdownOpen) return;
    if (addressSelectedRef.current) {
      addressSelectedRef.current = false;
      return;
    }
    const q = form.addressLine1.trim();
    if (q.length < 3) {
      const clearTimer = setTimeout(() => {
        setAddressSuggestions([]);
        setIsSearchingAddress(false);
      }, 0);
      return () => clearTimeout(clearTimer);
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      if (cancelled) return;
      setIsSearchingAddress(true);
      try {
        const res = await adminService.autocompleteGeoAddress({
          q,
          state: selectedStateName || undefined,
          district: selectedDistrictName || undefined,
          city: form.landmark.trim() || undefined,
        });
        if (!cancelled) setAddressSuggestions(res);
      } catch {
        if (!cancelled) setAddressSuggestions([]);
      } finally {
        if (!cancelled) setIsSearchingAddress(false);
      }
    }, 350);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [
    step,
    addressDropdownOpen,
    form.addressLine1,
    selectedStateName,
    selectedDistrictName,
    form.landmark,
  ]);

  const handleCitySelect = async (cityItem: {
    name: string;
    pincode: string | null;
    district: string | null;
  }) => {
    setForm((f) => ({
      ...f,
      landmark: cityItem.name,
      ...(cityItem.pincode ? { pincode: cityItem.pincode } : {}),
    }));
    setCityQuery(cityItem.name);
    setCityDropdownOpen(false);
    if (errors.pincode && cityItem.pincode) {
      setErrors((prev) => ({ ...prev, pincode: '' }));
    }

    if (!cityItem.pincode) {
      setIsLookingUpPincode(true);
      try {
        const res = await adminService.lookupGeoPincode({
          city: cityItem.name,
          state: selectedStateName || undefined,
          district: selectedDistrictName || cityItem.district || undefined,
        });
        if (res.pincode) {
          setForm((f) => ({ ...f, pincode: res.pincode! }));
          if (errors.pincode) {
            setErrors((prev) => ({ ...prev, pincode: '' }));
          }
        }
      } catch {
        // Leave pincode untouched if external lookup fails
      } finally {
        setIsLookingUpPincode(false);
      }
    }
  };

  const handleAddressSelect = async (suggestion: {
    displayName: string;
    addressLine1: string;
    city: string | null;
    district: string | null;
    state: string | null;
    pincode: string | null;
  }) => {
    addressSelectedRef.current = true;
    setAddressDropdownOpen(false);
    setAddressSuggestions([]);

    const matchedState = suggestion.state
      ? lookups?.states.find(
          (st) =>
            st.name.toLowerCase() === suggestion.state!.toLowerCase() ||
            st.name.toLowerCase().includes(suggestion.state!.toLowerCase()) ||
            suggestion.state!.toLowerCase().includes(st.name.toLowerCase()),
        )
      : undefined;

    const nextStateId = matchedState?.id ?? form.stateId;
    let nextDistrictId = form.districtId;

    if (nextStateId && suggestion.district) {
      try {
        const dists =
          nextStateId === form.stateId && filteredDistricts.length > 0
            ? filteredDistricts
            : await adminService.getGeoDistricts(nextStateId);
        const norm = (s: string) =>
          s
            .toLowerCase()
            .replace(/\b(district)\b/g, '')
            .replace(/[^a-z0-9\s]/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();
        const target = norm(suggestion.district);
        const matchedDist = dists.find(
          (d) =>
            norm(d.name) === target ||
            norm(d.name).includes(target) ||
            target.includes(norm(d.name)),
        );
        if (matchedDist) nextDistrictId = matchedDist.id;
      } catch {
        // Ignore district resolution error
      }
    }

    setForm((f) => ({
      ...f,
      addressLine1: suggestion.addressLine1 || suggestion.displayName,
      landmark: suggestion.city || f.landmark,
      pincode: suggestion.pincode || f.pincode,
      stateId: nextStateId,
      districtId: nextDistrictId,
    }));
    if (suggestion.city) setCityQuery(suggestion.city);
    if (errors.stateId && nextStateId) {
      setErrors((prev) => ({ ...prev, stateId: '' }));
    }
    if (errors.pincode && suggestion.pincode) {
      setErrors((prev) => ({ ...prev, pincode: '' }));
    }
  };

  const invalidateDetail = async () => {
    if (!institutionId) return;
    await qc.invalidateQueries({
      queryKey: ['admin-institution-detail', institutionId],
    });
  };

  const validateStep = (targetStep: number): Record<string, string> => {
    const next: Record<string, string> = {};
    if (targetStep === 1) {
      if (!form.canonicalName.trim()) {
        next.canonicalName = 'Official institution name is required.';
      }
      if (!form.institutionTypeId) {
        next.institutionTypeId = 'Please select an institution type.';
      }
      if (!form.ownershipId) {
        next.ownershipId = 'Please select ownership category.';
      }
      if (!form.establishedYear.trim()) {
        next.establishedYear = 'Established year is required for publication.';
      } else {
        const yr = Number(form.establishedYear);
        if (Number.isNaN(yr) || yr < 1700 || yr > 2100) {
          next.establishedYear = 'Enter a valid year between 1700 and 2100.';
        }
      }
    } else if (targetStep === 2) {
      if (!form.countryId) next.countryId = 'Country is required.';
      if (!form.stateId) next.stateId = 'State / Union Territory is required.';
      if (!form.websiteUrl.trim() && !form.officialEmail.trim()) {
        next.websiteUrl =
          'Provide at least an official website URL or official email.';
      }
      if (form.pincode.trim() && !/^\d{6}$/.test(form.pincode.trim())) {
        next.pincode = 'PIN code must be 6 digits.';
      }
    }
    return next;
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

    for (const s of [1, 2]) {
      const stepErrors = validateStep(s);
      const keys = Object.keys(stepErrors);
      if (keys.length > 0) {
        const meta = WIZARD_STEPS.find((item) => item.id === s);
        totalMissingCount += keys.length;
        incompleteSections.push({
          stepId: s,
          stepTitle: meta?.title ?? `Step ${s}`,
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
    setErrors(stepErrors ?? validateStep(targetStep));
    pendingFocusFieldRef.current = fieldKey;
    setStep(targetStep);
  };

  const persistBasicAndContact = async (nextStep?: number) => {
    setSaving(true);
    try {
      if (isNew) {
        const created = await adminService.createInstitution({
          canonicalName: form.canonicalName.trim(),
          shortName: form.shortName.trim() || undefined,
          institutionTypeId: form.institutionTypeId,
          ownershipId: form.ownershipId,
          countryId: form.countryId,
          stateId: form.stateId || undefined,
          establishedYear: form.establishedYear
            ? Number(form.establishedYear)
            : undefined,
          universityStatus: form.universityStatus,
          isInstituteOfNationalImportance: form.isInstituteOfNationalImportance,
          description: form.description.trim() || undefined,
        });
        const newId = String(created.id);
        await adminService.updateInstitution(newId, {
          autonomyStatus: form.autonomyStatus,
          aisheCode: form.aisheCode.trim() || undefined,
          districtId: form.districtId || undefined,
          addressLine1: form.addressLine1.trim() || undefined,
          addressLine2: form.addressLine2.trim() || undefined,
          landmark: form.landmark.trim() || undefined,
          pincode: form.pincode.trim() || undefined,
          websiteUrl: form.websiteUrl.trim() || undefined,
          officialEmail: form.officialEmail.trim() || undefined,
          officialPhone: form.officialPhone.trim() || undefined,
          contactPerson: form.contactPerson.trim() || undefined,
        });
        toast.success('Institution draft created');
        router.replace(
          `/admin/institutions/${newId}?mode=wizard&step=${nextStep ?? step}`,
        );
        return;
      }

      await adminService.updateInstitution(institutionId!, {
        canonicalName: form.canonicalName.trim(),
        shortName: form.shortName.trim() || undefined,
        institutionTypeId: form.institutionTypeId || undefined,
        ownershipId: form.ownershipId || undefined,
        countryId: form.countryId || undefined,
        stateId: form.stateId || undefined,
        districtId: form.districtId || undefined,
        universityStatus: form.universityStatus,
        autonomyStatus: form.autonomyStatus,
        isInstituteOfNationalImportance: form.isInstituteOfNationalImportance,
        establishedYear: form.establishedYear
          ? Number(form.establishedYear)
          : undefined,
        aisheCode: form.aisheCode.trim(),
        description: form.description.trim(),
        addressLine1: form.addressLine1.trim(),
        addressLine2: form.addressLine2.trim(),
        landmark: form.landmark.trim(),
        pincode: form.pincode.trim(),
        websiteUrl: form.websiteUrl.trim(),
        officialEmail: form.officialEmail.trim(),
        officialPhone: form.officialPhone.trim(),
        contactPerson: form.contactPerson.trim(),
      });
      await invalidateDetail();
      if (nextStep) {
        setStep(nextStep);
        toast.success('Section saved');
      } else {
        toast.success('Draft saved');
      }
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to save institution',
      );
    } finally {
      setSaving(false);
    }
  };

  const persistPendingSubForm = async () => {
    if (!institutionId) return;
    if (step === 3 && progForm.programmeId) {
      const alreadyMapped = offerings.some((o) => {
        const p = o.programme as { id?: string } | undefined;
        return (p?.id ?? o.programmeId) === progForm.programmeId;
      });
      if (!alreadyMapped) {
        await addOfferingMutation.mutateAsync();
      }
    }
    if (step === 4) {
      await adminService.updateInstitution(institutionId, {
        universityStatus: affiliationApplicable
          ? 'NON_UNIVERSITY'
          : 'INDEPENDENT_DEGREE_AWARDING',
      });
      if (
        affiliationApplicable &&
        affForm.universityId &&
        affForm.referenceNumber.trim()
      ) {
        await addAffiliationMutation.mutateAsync();
      }
      await invalidateDetail();
    }
    if (step === 5) {
      if (accForm.gradeOrStatus.trim()) {
        await addAccreditationMutation.mutateAsync();
      }
      if (recForm.authorityId) {
        await addRecognitionMutation.mutateAsync();
      }
      if (rankForm.rankPosition.trim()) {
        await addRankingMutation.mutateAsync();
      }
    }
    if (step === 6) {
      if (feeForm.totalAnnualAmount.trim() && offerings.length > 0) {
        await addFeeMutation.mutateAsync();
      }
      if (sourceForm.url.trim()) {
        await addSourceMutation.mutateAsync();
      }
    }
    if (step === 7) {
      if (facilityForm.facilityName.trim()) {
        await addFacilityMutation.mutateAsync();
      }
      if (placementForm.placedStudents.trim() || placementForm.medianCtc.trim()) {
        await addPlacementMutation.mutateAsync();
      }
    }
  };

  const handleSaveAndContinue = async () => {
    if (step === 1 || step === 2) {
      const stepErrors = validateStep(step);
      if (Object.keys(stepErrors).length > 0) {
        const firstKey = Object.keys(stepErrors)[0];
        setErrors(stepErrors);
        pendingFocusFieldRef.current = firstKey;
        toast.error(stepErrors[firstKey]);
        return;
      }
      setErrors({});
      await persistBasicAndContact(step + 1);
      return;
    }

    setSaving(true);
    try {
      await persistPendingSubForm();
      if (step < 9) {
        setStep(step + 1);
      }
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to save section data',
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSaveDraft = async () => {
    if (isNew && !form.canonicalName.trim()) {
      setErrors({ canonicalName: 'Enter an institution name to save a draft.' });
      pendingFocusFieldRef.current = 'canonicalName';
      setStep(1);
      return;
    }
    if (step === 1 || step === 2 || isNew) {
      await persistBasicAndContact();
      return;
    }
    setSaving(true);
    try {
      await persistPendingSubForm();
      toast.success('Section saved as draft');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save draft');
    } finally {
      setSaving(false);
    }
  };

  // Sub-resource mutations
  const createQualMutation = useMutation({
    mutationFn: () => {
      const code =
        newQualForm.code.trim() ||
        newQualForm.name
          .trim()
          .toUpperCase()
          .replace(/[^A-Z0-9]+/g, '_')
          .replace(/^_+|_+$/g, '')
          .slice(0, 64);
      return adminService.createAcademicItem('qualifications', {
        name: newQualForm.name.trim(),
        code,
        shortName: newQualForm.shortName.trim() || undefined,
        educationLevelId: newQualForm.educationLevelId,
        qualificationCategoryId: newQualForm.qualificationCategoryId,
      });
    },
    onSuccess: async (created) => {
      const createdId = String(created.id ?? '');
      await qc.invalidateQueries({ queryKey: ['admin-academic-lookups'] });
      if (createdId) {
        setNewProgForm((f) => ({
          ...f,
          qualificationId: createdId,
          educationLevelId: newQualForm.educationLevelId || f.educationLevelId,
        }));
      }
      setCreateQualMode(false);
      setQualPickerQuery(newQualForm.name.trim());
      toast.success('Qualification created and selected');
    },
    onError: (e: Error) =>
      toast.error(e.message || 'Failed to create qualification'),
  });

  const createProgMutation = useMutation({
    mutationFn: () => {
      const code =
        newProgForm.code.trim() ||
        newProgForm.name
          .trim()
          .toUpperCase()
          .replace(/[^A-Z0-9]+/g, '_')
          .replace(/^_+|_+$/g, '')
          .slice(0, 64);
      return adminService.createAcademicItem('programmes', {
        name: newProgForm.name.trim(),
        code,
        shortName: newProgForm.shortName.trim() || undefined,
        educationLevelId: newProgForm.educationLevelId,
        qualificationId: newProgForm.qualificationId,
        streamId: newProgForm.streamId || undefined,
        disciplineId: newProgForm.disciplineId || undefined,
      });
    },
    onSuccess: async (created) => {
      const createdId = String(created.id ?? '');
      await qc.invalidateQueries({ queryKey: ['admin-institution-lookups'] });
      if (createdId) {
        setProgForm((f) => ({ ...f, programmeId: createdId }));
      }
      setCreateProgMode(false);
      setProgPickerQuery(newProgForm.name.trim());
      toast.success('Canonical programme created and selected');
    },
    onError: (e: Error) =>
      toast.error(e.message || 'Failed to create canonical programme'),
  });

  const addOfferingMutation = useMutation({
    mutationFn: () =>
      adminService.addInstitutionProgramme(institutionId!, {
        programmeId: progForm.programmeId,
        academicSessionId: progForm.academicSessionId,
        studyModeId: progForm.studyModeId,
        learningModeId: progForm.learningModeId,
        totalIntake: progForm.totalIntake
          ? Number(progForm.totalIntake)
          : undefined,
      }),
    onSuccess: () => {
      toast.success('Programme offering added');
      setProgForm((f) => ({ ...f, totalIntake: '' }));
      void invalidateDetail();
    },
    onError: (e: Error) => toast.error(e.message || 'Failed to add offering'),
  });

  const deleteOfferingMutation = useMutation({
    mutationFn: (id: string) =>
      adminService.deleteInstitutionProgramme(institutionId!, id),
    onSuccess: () => {
      toast.success('Programme offering removed');
      void invalidateDetail();
    },
    onError: (e: Error) =>
      toast.error(e.message || 'Failed to remove offering'),
  });

  const addAffiliationMutation = useMutation({
    mutationFn: () =>
      adminService.addInstitutionAffiliation(institutionId!, affForm),
    onSuccess: () => {
      toast.success('Affiliation added');
      setAffForm((f) => ({ ...f, referenceNumber: '' }));
      void invalidateDetail();
    },
    onError: (e: Error) =>
      toast.error(e.message || 'Failed to add affiliation'),
  });

  const createUniversityMutation = useMutation({
    mutationFn: () =>
      adminService.createUniversity({
        name: newUnivForm.name.trim(),
        shortName: newUnivForm.shortName.trim() || undefined,
        universityCategory: newUnivForm.universityCategory,
        countryId: form.countryId || undefined,
        stateId: form.stateId || undefined,
      }),
    onSuccess: async (created) => {
      const createdId = String(created.id ?? '');
      await qc.invalidateQueries({ queryKey: ['admin-institution-lookups'] });
      if (createdId) {
        setAffForm((f) => ({ ...f, universityId: createdId }));
      }
      setCreateUnivMode(false);
      setUnivPickerQuery(newUnivForm.name.trim());
      toast.success('University created and selected');
    },
    onError: (e: Error) =>
      toast.error(e.message || 'Failed to create university'),
  });

  const deleteAffiliationMutation = useMutation({
    mutationFn: (id: string) =>
      adminService.deleteInstitutionAffiliation(institutionId!, id),
    onSuccess: () => {
      toast.success('Affiliation removed');
      void invalidateDetail();
    },
  });

  const addAccreditationMutation = useMutation({
    mutationFn: () =>
      adminService.addInstitutionAccreditation(institutionId!, {
        accreditingBody: accForm.accreditingBody,
        gradeOrStatus: accForm.gradeOrStatus,
        score: accForm.score ? Number(accForm.score) : undefined,
      }),
    onSuccess: () => {
      toast.success('Accreditation added');
      setAccForm((f) => ({ ...f, gradeOrStatus: '', score: '' }));
      void invalidateDetail();
    },
    onError: (e: Error) =>
      toast.error(e.message || 'Failed to add accreditation'),
  });

  const deleteAccreditationMutation = useMutation({
    mutationFn: (id: string) =>
      adminService.deleteInstitutionAccreditation(institutionId!, id),
    onSuccess: () => {
      toast.success('Accreditation removed');
      void invalidateDetail();
    },
  });

  const addRecognitionMutation = useMutation({
    mutationFn: () =>
      adminService.addInstitutionRecognition(institutionId!, recForm),
    onSuccess: () => {
      toast.success('Recognition added');
      setRecForm((f) => ({ ...f, referenceNumber: '' }));
      void invalidateDetail();
    },
    onError: (e: Error) =>
      toast.error(e.message || 'Failed to add recognition'),
  });

  const deleteRecognitionMutation = useMutation({
    mutationFn: (id: string) =>
      adminService.deleteInstitutionRecognition(institutionId!, id),
    onSuccess: () => {
      toast.success('Recognition removed');
      void invalidateDetail();
    },
  });

  const addFeeMutation = useMutation({
    mutationFn: () =>
      adminService.addInstitutionFee(institutionId!, {
        offeringId: feeForm.offeringId || String(offerings[0]?.id ?? ''),
        academicSessionId: feeForm.academicSessionId,
        totalAnnualAmount: Number(feeForm.totalAnnualAmount),
        totalProgrammeAmount: feeForm.totalProgrammeAmount
          ? Number(feeForm.totalProgrammeAmount)
          : undefined,
      }),
    onSuccess: () => {
      toast.success('Fee structure added');
      setFeeForm((f) => ({
        ...f,
        totalAnnualAmount: '',
        totalProgrammeAmount: '',
      }));
      void invalidateDetail();
    },
    onError: (e: Error) => toast.error(e.message || 'Failed to add fee'),
  });

  const deleteFeeMutation = useMutation({
    mutationFn: (id: string) =>
      adminService.deleteInstitutionFee(institutionId!, id),
    onSuccess: () => {
      toast.success('Fee structure removed');
      void invalidateDetail();
    },
  });

  const addSourceMutation = useMutation({
    mutationFn: () =>
      adminService.addInstitutionWebsite(institutionId!, {
        websiteType: sourceForm.websiteType,
        url: sourceForm.url,
        isVerified: true,
      }),
    onSuccess: () => {
      toast.success('Official source added');
      setSourceForm((f) => ({ ...f, url: '' }));
      void invalidateDetail();
    },
    onError: (e: Error) => toast.error(e.message || 'Failed to add source'),
  });

  const deleteSourceMutation = useMutation({
    mutationFn: (id: string) =>
      adminService.deleteInstitutionWebsite(institutionId!, id),
    onSuccess: () => {
      toast.success('Official source removed');
      void invalidateDetail();
    },
  });

  const addRankingMutation = useMutation({
    mutationFn: () =>
      adminService.addInstitutionRanking(institutionId!, {
        rankingAgency: rankForm.rankingAgency,
        rankingCategory: rankForm.rankingCategory,
        rankPosition: rankForm.rankPosition
          ? Number(rankForm.rankPosition)
          : undefined,
        academicYear: Number(rankForm.academicYear),
      }),
    onSuccess: () => {
      toast.success('Ranking added');
      setRankForm((f) => ({ ...f, rankPosition: '' }));
      void invalidateDetail();
    },
    onError: (e: Error) => toast.error(e.message || 'Failed to add ranking'),
  });

  const deleteRankingMutation = useMutation({
    mutationFn: (id: string) =>
      adminService.deleteInstitutionRanking(institutionId!, id),
    onSuccess: () => {
      toast.success('Ranking removed');
      void invalidateDetail();
    },
  });

  const addFacilityMutation = useMutation({
    mutationFn: () =>
      adminService.addInstitutionFacility(institutionId!, facilityForm),
    onSuccess: () => {
      toast.success('Facility added');
      setFacilityForm((f) => ({ ...f, facilityName: '', details: '' }));
      void invalidateDetail();
    },
    onError: (e: Error) => toast.error(e.message || 'Failed to add facility'),
  });

  const deleteFacilityMutation = useMutation({
    mutationFn: (id: string) =>
      adminService.deleteInstitutionFacility(institutionId!, id),
    onSuccess: () => {
      toast.success('Facility removed');
      void invalidateDetail();
    },
  });

  const addPlacementMutation = useMutation({
    mutationFn: () =>
      adminService.addInstitutionPlacement(institutionId!, {
        academicSessionId: placementForm.academicSessionId,
        eligibleStudents: placementForm.eligibleStudents
          ? Number(placementForm.eligibleStudents)
          : undefined,
        placedStudents: placementForm.placedStudents
          ? Number(placementForm.placedStudents)
          : undefined,
        medianCtc: placementForm.medianCtc
          ? Number(placementForm.medianCtc)
          : undefined,
        highestCtc: placementForm.highestCtc
          ? Number(placementForm.highestCtc)
          : undefined,
      }),
    onSuccess: () => {
      toast.success('Placement statistics added');
      setPlacementForm((f) => ({
        ...f,
        eligibleStudents: '',
        placedStudents: '',
        medianCtc: '',
        highestCtc: '',
      }));
      void invalidateDetail();
    },
    onError: (e: Error) =>
      toast.error(e.message || 'Failed to add placement statistics'),
  });

  const deletePlacementMutation = useMutation({
    mutationFn: (id: string) =>
      adminService.deleteInstitutionPlacement(institutionId!, id),
    onSuccess: () => {
      toast.success('Placement record removed');
      void invalidateDetail();
    },
  });

  const handleVerifyAndPublish = async () => {
    const { incompleteSections } = validateAllSections();
    if (incompleteSections.length > 0) {
      const first = incompleteSections[0];
      navigateToFixSection(first.stepId, first.firstFieldKey, first.errors);
      toast.error(
        `Please complete ${first.stepTitle} — ${first.firstErrorMessage}`,
      );
      return;
    }
    if (!institutionId) return;

    setSaving(true);
    try {
      await adminService.manualVerifyInstitution(institutionId, {
        sourceAuthority: 'Administrator Onboarding Review',
        notes: 'Verified via Institution Creation Wizard',
        status: 'VERIFIED',
      });
      await adminService.updateInstitution(institutionId, {
        publicationStatus: 'PUBLISHED',
      });
      await invalidateDetail();
      toast.success('Institution verified and published!');
      router.push(`/admin/institutions/${institutionId}`);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to publish institution',
      );
    } finally {
      setSaving(false);
    }
  };

  if (institutionId && detailLoading) {
    return (
      <div className="space-y-4 p-6">
        <div className="h-24 animate-pulse rounded-2xl bg-slate-200" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-3 h-80 animate-pulse rounded-2xl bg-slate-200" />
          <div className="lg:col-span-9 h-80 animate-pulse rounded-2xl bg-slate-200" />
        </div>
      </div>
    );
  }

  if (institutionId && (detailError || !detail)) {
    return (
      <div className="p-6">
        <ErrorState
          title="Unable to load institution"
          message={
            detailErrObj instanceof Error
              ? detailErrObj.message
              : 'Failed to retrieve institution details.'
          }
          onRetry={() => void refetchDetail()}
        />
      </div>
    );
  }

  const completedCount = WIZARD_STEPS.filter((s) => {
    if (s.id === 1) return Object.keys(validateStep(1)).length === 0;
    if (s.id === 2) return Object.keys(validateStep(2)).length === 0;
    if (s.id === 3) return offerings.length > 0;
    if (s.id === 4) return !affiliationApplicable || affiliations.length > 0;
    if (s.id === 5)
      return (
        accreditations.length > 0 ||
        recognitions.length > 0 ||
        rankings.length > 0
      );
    if (s.id === 6) return feeRows.length > 0 || websites.length > 0;
    if (s.id === 7) return facilities.length > 0 || placementStats.length > 0;
    return d.publicationStatus === 'PUBLISHED';
  }).length;
  const pct = Math.round((completedCount / WIZARD_STEPS.length) * 100);

  return (
    <div className="space-y-5">
      {/* Compact Header */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              href={
                institutionId
                  ? `/admin/institutions/${institutionId}`
                  : '/admin/institutions'
              }
            >
              <Button variant="outline" size="sm">
                <ArrowLeft className="h-4 w-4" />
              </Button>
            </Link>
            <div>
              <h1 className="text-lg font-bold text-slate-900">
                {institutionId
                  ? String(d.canonicalName ?? form.canonicalName)
                  : form.canonicalName.trim() || 'New Institution Setup'}
              </h1>
              <p className="text-xs text-slate-500">
                {institutionId
                  ? [
                      instType?.name,
                      ownership?.name,
                      stateObj?.name,
                      `${completedCount} of ${WIZARD_STEPS.length} sections ready`,
                    ]
                      .filter(Boolean)
                      .join(' · ')
                  : `Guided institution onboarding · ${completedCount} of ${WIZARD_STEPS.length} sections ready`}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {institutionId && (
              <>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${
                    isVerified
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-amber-50 text-amber-700'
                  }`}
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  {String(d.verificationStatus ?? 'UNVERIFIED')}
                </span>
                <span
                  className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                    isPublished
                      ? 'bg-indigo-50 text-indigo-700'
                      : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {String(d.publicationStatus ?? 'DRAFT')}
                </span>
              </>
            )}
            <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
              {pct}% Complete
            </span>
            {institutionId && (
              <div className="relative">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setMoreActionsOpen((o) => !o)}
                >
                  <MoreVertical className="mr-1 h-3.5 w-3.5" />
                  More Actions
                </Button>
                {moreActionsOpen && (
                  <div className="absolute right-0 z-20 mt-1.5 w-48 rounded-xl border border-slate-200 bg-white py-1 shadow-lg text-xs">
                    <button
                      type="button"
                      disabled={enrichAiMutation.isPending}
                      onClick={() => enrichAiMutation.mutate()}
                      className="w-full flex items-center gap-2 px-3 py-2 text-left text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      <Sparkles className="h-3.5 w-3.5 text-indigo-600" />
                      Complete with AI
                    </button>
                    <button
                      type="button"
                      disabled={verifyAiMutation.isPending}
                      onClick={() => verifyAiMutation.mutate()}
                      className="w-full flex items-center gap-2 px-3 py-2 text-left text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      <Globe2 className="h-3.5 w-3.5 text-indigo-600" />
                      Verify with AI
                    </button>
                    {isPublished && (
                      <button
                        type="button"
                        disabled={unpublishMutation.isPending}
                        onClick={() => unpublishMutation.mutate()}
                        className="w-full flex items-center gap-2 px-3 py-2 text-left text-rose-600 hover:bg-rose-50 cursor-pointer"
                      >
                        Unpublish Institution
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full bg-indigo-600 transition-all duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>

        {/* Mobile Step Drawer */}
        <div className="lg:hidden">
          <button
            type="button"
            onClick={() => setMobileNavOpen((o) => !o)}
            className="w-full flex items-center justify-between rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-800"
          >
            <span>
              Step {step} of {WIZARD_STEPS.length}:{' '}
              {WIZARD_STEPS.find((s) => s.id === step)?.title}
            </span>
            <ChevronDown
              className={`h-4 w-4 transition-transform ${mobileNavOpen ? 'rotate-180' : ''}`}
            />
          </button>
          {mobileNavOpen && (
            <div className="mt-2 space-y-1 border-t border-slate-100 pt-2">
              {WIZARD_STEPS.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    setStep(s.id);
                    setMobileNavOpen(false);
                  }}
                  className={`w-full rounded-lg px-3 py-2 text-left text-xs font-medium ${
                    step === s.id
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {s.id}. {s.title}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Main Layout: Vertical Step Sidebar + Active Form */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <aside className="hidden lg:block lg:col-span-3 rounded-2xl border border-slate-200 bg-white p-3 space-y-1 sticky top-4">
          {WIZARD_STEPS.map((s) => {
            const Icon = s.icon;
            const active = step === s.id;
            const stepHasErr =
              (s.id === 1 || s.id === 2) &&
              Object.keys(validateStep(s.id)).length > 0;
            const isDone =
              (s.id === 1 && Object.keys(validateStep(1)).length === 0) ||
              (s.id === 2 && Object.keys(validateStep(2)).length === 0) ||
              (s.id === 3 && offerings.length > 0) ||
              (s.id === 4 &&
                (!affiliationApplicable || affiliations.length > 0)) ||
              (s.id === 5 &&
                (accreditations.length > 0 ||
                  recognitions.length > 0 ||
                  rankings.length > 0)) ||
              (s.id === 6 && (feeRows.length > 0 || websites.length > 0)) ||
              (s.id === 7 &&
                (facilities.length > 0 || placementStats.length > 0)) ||
              (s.id === 8 && d.publicationStatus === 'PUBLISHED');

            return (
              <button
                key={s.id}
                type="button"
                disabled={isNew && s.id > 2}
                onClick={() => setStep(s.id)}
                className={`w-full flex items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                  active
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="min-w-0">
                    <span className="block text-xs font-semibold truncate">
                      {s.id}. {s.title}
                    </span>
                    <span
                      className={`block text-[10px] truncate ${
                        active ? 'text-indigo-100' : 'text-slate-400'
                      }`}
                    >
                      {s.subtitle}
                    </span>
                  </span>
                </span>
                {isDone ? (
                  <CheckCircle2
                    className={`h-4 w-4 shrink-0 ${
                      active ? 'text-white' : 'text-emerald-600'
                    }`}
                  />
                ) : stepHasErr ? (
                  <AlertCircle
                    className={`h-4 w-4 shrink-0 ${
                      active ? 'text-white' : 'text-amber-500'
                    }`}
                  />
                ) : null}
              </button>
            );
          })}
        </aside>

        <div className="lg:col-span-9 space-y-4">
          <Card className="p-5 space-y-4">
            {/* Step 1: Basic Information */}
            {step === 1 && (
              <div className="space-y-4">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    1. Basic Institution Information
                  </h2>
                  <p className="text-xs text-slate-500">
                    Enter official identity, classification, and governance
                    details.
                  </p>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="sm:col-span-2" data-field="canonicalName">
                    <Input
                      id="canonicalName"
                      label="Official Institution Name *"
                      placeholder="e.g. National Institute of Mental Health and Neurosciences"
                      value={form.canonicalName}
                      error={errors.canonicalName}
                      onChange={(e) => {
                        setForm((f) => ({
                          ...f,
                          canonicalName: e.target.value,
                        }));
                        if (errors.canonicalName) {
                          setErrors((prev) => ({ ...prev, canonicalName: '' }));
                        }
                      }}
                    />
                  </div>
                  <Input
                    label="Short Name / Abbreviation"
                    placeholder="e.g. NIMHANS"
                    value={form.shortName}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, shortName: e.target.value }))
                    }
                  />
                  <div data-field="establishedYear">
                    <Input
                      id="establishedYear"
                      label="Established Year *"
                      type="number"
                      placeholder="e.g. 1974"
                      value={form.establishedYear}
                      error={errors.establishedYear}
                      onChange={(e) => {
                        setForm((f) => ({
                          ...f,
                          establishedYear: e.target.value,
                        }));
                        if (errors.establishedYear) {
                          setErrors((prev) => ({
                            ...prev,
                            establishedYear: '',
                          }));
                        }
                      }}
                    />
                  </div>
                  <div data-field="institutionTypeId">
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Institution Type *
                    </label>
                    <select
                      id="institutionTypeId"
                      value={form.institutionTypeId}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          institutionTypeId: e.target.value,
                        }))
                      }
                      className="w-full h-9 rounded-lg border border-slate-200 px-2.5 text-xs"
                    >
                      {lookups?.institutionTypes.map((it) => (
                        <option key={it.id} value={it.id}>
                          {it.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div data-field="ownershipId">
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Ownership *
                    </label>
                    <select
                      id="ownershipId"
                      value={form.ownershipId}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, ownershipId: e.target.value }))
                      }
                      className="w-full h-9 rounded-lg border border-slate-200 px-2.5 text-xs"
                    >
                      {lookups?.ownerships.map((ow) => (
                        <option key={ow.id} value={ow.id}>
                          {ow.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <Input
                    label="AISHE Code (Optional)"
                    placeholder="e.g. U-0238"
                    value={form.aisheCode}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, aisheCode: e.target.value }))
                    }
                  />
                  <div className="flex items-end pb-2">
                    <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={form.isInstituteOfNationalImportance}
                        onChange={(e) =>
                          setForm((f) => ({
                            ...f,
                            isInstituteOfNationalImportance: e.target.checked,
                          }))
                        }
                        className="rounded border-slate-300"
                      />
                      Institute of National Importance (INI)
                    </label>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Institution Description
                    </label>
                    <textarea
                      rows={3}
                      value={form.description}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, description: e.target.value }))
                      }
                      placeholder="Brief verified overview of the institution..."
                      className="w-full rounded-lg border border-slate-200 p-2.5 text-xs focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Step 2: Contact & Location */}
            {step === 2 && (
              <div className="space-y-4">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    2. Contact &amp; Location
                  </h2>
                  <p className="text-xs text-slate-500">
                    Campus location, official website, and verified contact
                    channels.
                  </p>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div data-field="stateId">
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      State / Union Territory *
                    </label>
                    <select
                      id="stateId"
                      value={form.stateId}
                      onChange={(e) => {
                        setForm((f) => ({
                          ...f,
                          stateId: e.target.value,
                          districtId: '',
                          landmark: '',
                          pincode: '',
                        }));
                        setCityQuery('');
                        setCityDropdownOpen(false);
                        if (errors.stateId) {
                          setErrors((prev) => ({ ...prev, stateId: '' }));
                        }
                      }}
                      className={`w-full h-9 rounded-lg border px-2.5 text-xs ${
                        errors.stateId ? 'border-rose-500' : 'border-slate-200'
                      }`}
                    >
                      <option value="">Select State</option>
                      {lookups?.states.map((st) => (
                        <option key={st.id} value={st.id}>
                          {st.name}
                        </option>
                      ))}
                    </select>
                    {errors.stateId && (
                      <p className="mt-1 text-xs text-rose-600">
                        {errors.stateId}
                      </p>
                    )}
                  </div>
                  <div>
                    <label className="flex items-center justify-between text-xs font-medium text-slate-700 mb-1">
                      <span>District</span>
                      {isLoadingGeoDistricts && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-normal text-indigo-600">
                          <Loader2 className="h-3 w-3 animate-spin" />
                          Loading...
                        </span>
                      )}
                    </label>
                    <select
                      id="districtId"
                      value={form.districtId}
                      disabled={!form.stateId || isLoadingGeoDistricts}
                      onChange={(e) => {
                        setForm((f) => ({
                          ...f,
                          districtId: e.target.value,
                          landmark: '',
                          pincode: '',
                        }));
                        setCityQuery('');
                        setCityDropdownOpen(false);
                      }}
                      className="w-full h-9 rounded-lg border border-slate-200 px-2.5 text-xs disabled:bg-slate-50 disabled:text-slate-400"
                    >
                      <option value="">
                        {!form.stateId
                          ? 'Select State first'
                          : isLoadingGeoDistricts
                            ? 'Loading districts...'
                            : filteredDistricts.length === 0
                              ? 'No districts found'
                              : 'Select District'}
                      </option>
                      {filteredDistricts.map((dist) => (
                        <option key={dist.id} value={dist.id}>
                          {dist.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="sm:col-span-2 relative" ref={addressContainerRef}>
                    <label className="flex items-center justify-between text-xs font-medium text-slate-700 mb-1">
                      <span>Campus Address Line 1</span>
                      {isSearchingAddress && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-normal text-indigo-600">
                          <Loader2 className="h-3 w-3 animate-spin" />
                          Searching addresses...
                        </span>
                      )}
                    </label>
                    <div className="relative">
                      <MapPin className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        placeholder="Start typing campus address to autocomplete..."
                        value={form.addressLine1}
                        onFocus={() => setAddressDropdownOpen(true)}
                        onChange={(e) => {
                          setForm((f) => ({ ...f, addressLine1: e.target.value }));
                          setAddressDropdownOpen(true);
                        }}
                        className="w-full h-9 rounded-lg border border-slate-200 bg-white pl-8 pr-3 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none"
                      />
                    </div>
                    {addressDropdownOpen && form.addressLine1.trim().length >= 3 && (
                      <div className="absolute z-40 mt-1 max-h-60 w-full overflow-y-auto rounded-lg border border-slate-200 bg-white py-1 shadow-lg">
                        {isSearchingAddress ? (
                          <div className="px-3 py-2 text-xs text-slate-500">
                            Searching live addresses...
                          </div>
                        ) : addressSuggestions.length === 0 ? (
                          <div className="px-3 py-2 text-xs text-slate-500">
                            No matching addresses found.
                          </div>
                        ) : (
                          addressSuggestions.map((s, idx) => (
                            <button
                              key={`${s.displayName}-${idx}`}
                              type="button"
                              onMouseDown={(e) => {
                                e.preventDefault();
                                void handleAddressSelect(s);
                              }}
                              className="flex w-full items-start gap-2 px-3 py-2 text-left text-xs hover:bg-indigo-50"
                            >
                              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-indigo-500" />
                              <div className="min-w-0">
                                <div className="font-medium text-slate-900 truncate">
                                  {s.addressLine1}
                                </div>
                                <div className="text-[11px] text-slate-500 line-clamp-1">
                                  {s.displayName}
                                </div>
                              </div>
                            </button>
                          ))
                        )}
                      </div>
                    )}
                  </div>
                  <div className="relative" ref={cityContainerRef}>
                    <label className="flex items-center justify-between text-xs font-medium text-slate-700 mb-1">
                      <span>City / Landmark</span>
                      {isLoadingGeoCities && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-normal text-indigo-600">
                          <Loader2 className="h-3 w-3 animate-spin" />
                          Loading...
                        </span>
                      )}
                    </label>
                    <div className="relative">
                      <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        placeholder={
                          form.stateId
                            ? 'Click to select or search city...'
                            : 'Select State first'
                        }
                        value={cityDropdownOpen ? cityQuery : form.landmark}
                        onFocus={() => {
                          setCityQuery(form.landmark);
                          setCityDropdownOpen(true);
                        }}
                        onChange={(e) => {
                          const val = e.target.value;
                          setCityQuery(val);
                          setForm((f) => ({ ...f, landmark: val }));
                          setCityDropdownOpen(true);
                        }}
                        className="w-full h-9 rounded-lg border border-slate-200 bg-white pl-8 pr-8 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none"
                      />
                      <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                    </div>
                    {cityDropdownOpen && (
                      <div className="absolute z-40 mt-1 max-h-60 w-full overflow-y-auto rounded-lg border border-slate-200 bg-white py-1 shadow-lg">
                        {!form.stateId ? (
                          <div className="px-3 py-2 text-xs text-slate-500">
                            Please select a State / Union Territory first.
                          </div>
                        ) : isLoadingGeoCities ? (
                          <div className="px-3 py-2 text-xs text-slate-500">
                            Loading cities from API...
                          </div>
                        ) : filteredGeoCities.length === 0 ? (
                          <div className="px-3 py-2 text-xs text-slate-500">
                            No matching cities found.
                          </div>
                        ) : (
                          filteredGeoCities.slice(0, 100).map((c) => (
                            <button
                              key={`${c.name}-${c.pincode ?? ''}-${c.source}`}
                              type="button"
                              onMouseDown={(e) => {
                                e.preventDefault();
                                void handleCitySelect(c);
                              }}
                              className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs hover:bg-indigo-50"
                            >
                              <span className="truncate font-medium text-slate-800">
                                {c.name}
                              </span>
                              {c.pincode && (
                                <span className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                                  {c.pincode}
                                </span>
                              )}
                            </button>
                          ))
                        )}
                      </div>
                    )}
                  </div>
                  <div data-field="pincode">
                    <label className="flex items-center justify-between text-xs font-medium text-slate-700 mb-1">
                      <span>PIN Code</span>
                      {isLookingUpPincode && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-normal text-indigo-600">
                          <Loader2 className="h-3 w-3 animate-spin" />
                          Fetching PIN...
                        </span>
                      )}
                    </label>
                    <Input
                      id="pincode"
                      placeholder="Auto-filled from city or enter 6-digit PIN"
                      value={form.pincode}
                      error={errors.pincode}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, pincode: e.target.value }))
                      }
                    />
                  </div>
                  <div data-field="websiteUrl">
                    <Input
                      id="websiteUrl"
                      label="Official Website URL *"
                      placeholder="https://..."
                      value={form.websiteUrl}
                      error={errors.websiteUrl}
                      onChange={(e) => {
                        setForm((f) => ({ ...f, websiteUrl: e.target.value }));
                        if (errors.websiteUrl) {
                          setErrors((prev) => ({ ...prev, websiteUrl: '' }));
                        }
                      }}
                    />
                  </div>
                  <Input
                    label="Official Email"
                    placeholder="admissions@institution.edu.in"
                    value={form.officialEmail}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, officialEmail: e.target.value }))
                    }
                  />
                  <Input
                    label="Official Phone"
                    placeholder="+91 ..."
                    value={form.officialPhone}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, officialPhone: e.target.value }))
                    }
                  />
                </div>
              </div>
            )}

            {/* Step 3: Programme Offerings */}
            {step === 3 && (
              <div className="space-y-4">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    3. Programme Offerings ({offerings.length})
                  </h2>
                  <p className="text-xs text-slate-500">
                    Map canonical programmes directly or create missing
                    qualifications and programmes inline.
                  </p>
                </div>

                {createProgMode ? (
                  <div className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-4 space-y-3">
                    <p className="text-xs font-semibold text-indigo-950">
                      Create Canonical Academic Programme
                    </p>
                    <Input
                      label="Programme Name"
                      placeholder="e.g. MD Psychiatry"
                      value={newProgForm.name}
                      onChange={(e) =>
                        setNewProgForm((f) => ({ ...f, name: e.target.value }))
                      }
                    />
                    <div className="grid sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Education Level
                        </label>
                        <select
                          value={newProgForm.educationLevelId}
                          onChange={(e) =>
                            setNewProgForm((f) => ({
                              ...f,
                              educationLevelId: e.target.value,
                              qualificationId: '',
                            }))
                          }
                          className="w-full h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs"
                        >
                          <option value="">Select Level</option>
                          {academicLookups?.educationLevels.map((lvl) => (
                            <option key={lvl.id} value={lvl.id}>
                              {lvl.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="block text-xs font-medium text-slate-700">
                            Qualification
                          </label>
                          <div className="flex items-center gap-2">
                            <label className="inline-flex items-center gap-1 text-[11px] text-slate-600 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={showAllQuals}
                                onChange={(e) =>
                                  setShowAllQuals(e.target.checked)
                                }
                              />
                              Show All
                            </label>
                            <button
                              type="button"
                              onClick={() => {
                                setNewQualForm({
                                  name: qualPickerQuery.trim(),
                                  code: '',
                                  shortName: '',
                                  educationLevelId:
                                    newProgForm.educationLevelId ||
                                    academicLookups?.educationLevels[0]?.id ||
                                    '',
                                  qualificationCategoryId:
                                    academicLookups?.qualificationCategories[0]
                                      ?.id ?? '',
                                });
                                setCreateQualMode(true);
                              }}
                              className="text-[11px] font-semibold text-indigo-600 hover:underline cursor-pointer"
                            >
                              + Create Missing Qualification
                            </button>
                          </div>
                        </div>
                        {createQualMode ? (
                          <div className="rounded-lg border border-indigo-200 bg-white p-2.5 space-y-2">
                            <Input
                              label="Qualification Name"
                              value={newQualForm.name}
                              onChange={(e) =>
                                setNewQualForm((f) => ({
                                  ...f,
                                  name: e.target.value,
                                }))
                              }
                            />
                            <div className="flex justify-end gap-2">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => setCreateQualMode(false)}
                              >
                                Cancel
                              </Button>
                              <Button
                                size="sm"
                                disabled={
                                  createQualMutation.isPending ||
                                  !newQualForm.name.trim()
                                }
                                onClick={() => createQualMutation.mutate()}
                              >
                                Save &amp; Select
                              </Button>
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-1">
                            <input
                              value={qualPickerQuery}
                              onChange={(e) =>
                                setQualPickerQuery(e.target.value)
                              }
                              placeholder="Search qualifications..."
                              className="w-full h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs"
                            />
                            <div className="max-h-28 overflow-y-auto rounded-lg border border-slate-200 bg-white divide-y divide-slate-100">
                              {(academicLookups?.qualifications ?? [])
                                .filter((item) => {
                                  if (
                                    !showAllQuals &&
                                    newProgForm.educationLevelId &&
                                    item.educationLevelId !==
                                      newProgForm.educationLevelId
                                  ) {
                                    return false;
                                  }
                                  const q = qualPickerQuery
                                    .trim()
                                    .toLowerCase();
                                  if (!q) return true;
                                  return (
                                    item.name.toLowerCase().includes(q) ||
                                    item.code.toLowerCase().includes(q) ||
                                    (item.shortName ?? '')
                                      .toLowerCase()
                                      .includes(q)
                                  );
                                })
                                .map((item) => (
                                  <button
                                    key={item.id}
                                    type="button"
                                    onClick={() =>
                                      setNewProgForm((f) => ({
                                        ...f,
                                        qualificationId: item.id,
                                        educationLevelId: item.educationLevelId,
                                      }))
                                    }
                                    className={`w-full px-2.5 py-1.5 text-left text-xs cursor-pointer ${
                                      newProgForm.qualificationId === item.id
                                        ? 'bg-indigo-50 font-semibold text-indigo-950'
                                        : 'hover:bg-slate-50'
                                    }`}
                                  >
                                    {item.name}
                                    {item.shortName
                                      ? ` (${item.shortName})`
                                      : ''}
                                  </button>
                                ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="flex justify-end gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setCreateProgMode(false)}
                      >
                        Back
                      </Button>
                      <Button
                        size="sm"
                        disabled={
                          createProgMutation.isPending ||
                          !newProgForm.name.trim() ||
                          !newProgForm.educationLevelId ||
                          !newProgForm.qualificationId
                        }
                        onClick={() => createProgMutation.mutate()}
                      >
                        Create &amp; Select Programme
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-xl border border-slate-200 p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-semibold text-slate-800">
                        Select Canonical Programme
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setNewProgForm({
                            name: progPickerQuery.trim(),
                            code: '',
                            shortName: '',
                            educationLevelId:
                              academicLookups?.educationLevels[0]?.id ?? '',
                            qualificationId: '',
                            streamId: academicLookups?.streams[0]?.id ?? '',
                            disciplineId: '',
                          });
                          setCreateProgMode(true);
                        }}
                        className="text-xs font-semibold text-indigo-600 hover:underline cursor-pointer"
                      >
                        + Create Missing Programme
                      </button>
                    </div>
                    <div className="relative">
                      <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
                      <input
                        value={progPickerQuery}
                        onChange={(e) => setProgPickerQuery(e.target.value)}
                        placeholder="Search programmes by name, level, or stream..."
                        className="w-full h-8 rounded-lg border border-slate-200 pl-8 pr-3 text-xs"
                      />
                    </div>
                    <div className="max-h-36 overflow-y-auto rounded-lg border border-slate-200 divide-y divide-slate-100">
                      {(lookups?.programmes ?? [])
                        .filter((p) => {
                          const q = progPickerQuery.trim().toLowerCase();
                          if (!q) return true;
                          return (
                            p.name.toLowerCase().includes(q) ||
                            p.code.toLowerCase().includes(q)
                          );
                        })
                        .map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() =>
                              setProgForm((f) => ({ ...f, programmeId: p.id }))
                            }
                            className={`w-full px-3 py-2 text-left text-xs cursor-pointer ${
                              progForm.programmeId === p.id
                                ? 'bg-indigo-50 font-semibold text-indigo-950'
                                : 'hover:bg-slate-50'
                            }`}
                          >
                            {p.name}{' '}
                            <span className="text-[11px] text-slate-500">
                              ({p.educationLevel?.name ?? p.code})
                            </span>
                          </button>
                        ))}
                    </div>
                    <div className="grid sm:grid-cols-3 gap-3">
                      <select
                        value={progForm.academicSessionId}
                        onChange={(e) =>
                          setProgForm((f) => ({
                            ...f,
                            academicSessionId: e.target.value,
                          }))
                        }
                        className="h-9 rounded-lg border border-slate-200 px-2.5 text-xs"
                      >
                        {lookups?.academicSessions.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name}
                          </option>
                        ))}
                      </select>
                      <select
                        value={progForm.studyModeId}
                        onChange={(e) =>
                          setProgForm((f) => ({
                            ...f,
                            studyModeId: e.target.value,
                          }))
                        }
                        className="h-9 rounded-lg border border-slate-200 px-2.5 text-xs"
                      >
                        {lookups?.studyModes.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.name}
                          </option>
                        ))}
                      </select>
                      <Input
                        placeholder="Intake (optional)"
                        type="number"
                        value={progForm.totalIntake}
                        onChange={(e) =>
                          setProgForm((f) => ({
                            ...f,
                            totalIntake: e.target.value,
                          }))
                        }
                      />
                    </div>
                    <div className="flex justify-end">
                      <Button
                        size="sm"
                        disabled={
                          addOfferingMutation.isPending || !progForm.programmeId
                        }
                        onClick={() => addOfferingMutation.mutate()}
                      >
                        <Plus className="mr-1.5 h-3.5 w-3.5" /> Add Programme
                        Offering
                      </Button>
                    </div>
                  </div>
                )}

                {offerings.length > 0 && (
                  <div className="space-y-2">
                    {offerings.map((off) => {
                      const p = off.programme as { name?: string } | undefined;
                      return (
                        <div
                          key={String(off.id)}
                          className="flex items-center justify-between rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs"
                        >
                          <span className="font-medium text-slate-900">
                            {String(p?.name ?? 'Programme')}
                            {off.totalIntake
                              ? ` · Intake: ${String(off.totalIntake)}`
                              : ''}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              deleteOfferingMutation.mutate(String(off.id))
                            }
                            className="text-rose-600 hover:underline cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Step 4: University Affiliation */}
            {step === 4 && (
              <div className="space-y-4">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    4. University Affiliation
                  </h2>
                  <p className="text-xs text-slate-500">
                    Optional. Link an affiliating/parent university or mark this
                    institution as independent.
                  </p>
                </div>

                <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={!affiliationApplicable}
                    onChange={(e) => setAffiliationApplicable(!e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                  />
                  Independent / Degree-Awarding (Not affiliated to another university)
                </label>

                {affiliationApplicable && (
                  <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-3">
                    <div className="grid sm:grid-cols-3 gap-3">
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          University
                        </label>
                        <select
                          value={affForm.universityId}
                          onChange={(e) =>
                            setAffForm((f) => ({
                              ...f,
                              universityId: e.target.value,
                            }))
                          }
                          className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-sm text-slate-800"
                        >
                          <option value="">Select university...</option>
                          {(lookups?.universities ?? []).map((u) => (
                            <option key={u.id} value={u.id}>
                              {u.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Affiliation Type
                        </label>
                        <select
                          value={affForm.affiliationType}
                          onChange={(e) =>
                            setAffForm((f) => ({
                              ...f,
                              affiliationType: e.target.value,
                            }))
                          }
                          className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-sm text-slate-800"
                        >
                          <option value="AFFILIATED">Affiliated</option>
                          <option value="CONSTITUENT">Constituent</option>
                          <option value="OFF_CAMPUS">Off-Campus</option>
                          <option value="RECOGNISED_CENTRE">Recognised Centre</option>
                        </select>
                      </div>
                    </div>
                    <div className="grid sm:grid-cols-3 gap-3 items-end">
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Reference Number (optional)
                        </label>
                        <Input
                          value={affForm.referenceNumber}
                          onChange={(e) =>
                            setAffForm((f) => ({
                              ...f,
                              referenceNumber: e.target.value,
                            }))
                          }
                          placeholder="e.g. VTU/AFF/2026-27/123"
                        />
                      </div>
                      <Button
                        size="sm"
                        disabled={
                          !institutionId ||
                          !affForm.universityId ||
                          addAffiliationMutation.isPending
                        }
                        onClick={() => addAffiliationMutation.mutate()}
                      >
                        <Plus className="mr-1 h-4 w-4" />
                        Add Affiliation
                      </Button>
                    </div>
                  </div>
                )}

                {affiliations.length > 0 && (
                  <div className="space-y-2">
                    {affiliations.map((a) => {
                      const u = a.university as { name?: string } | undefined;
                      return (
                        <div
                          key={String(a.id)}
                          className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm"
                        >
                          <div>
                            <p className="font-semibold text-slate-900">
                              {u?.name ?? 'University'}
                            </p>
                            <p className="text-xs text-slate-500">
                              {String(a.affiliationType)}
                              {a.referenceNumber
                                ? ` · Ref: ${String(a.referenceNumber)}`
                                : ''}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              deleteAffiliationMutation.mutate(String(a.id))
                            }
                            aria-label="Remove affiliation"
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Step 5: Recognition, Accreditation & Rankings */}
            {step === 5 && (
              <div className="space-y-5">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    5. Recognition, Accreditation &amp; Rankings
                  </h2>
                  <p className="text-xs text-slate-500">
                    Optional. Record NAAC/NBA accreditations, statutory approvals
                    (AICTE/UGC/etc.), and agency rankings.
                  </p>
                </div>

                {/* Accreditations */}
                <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    Accreditations ({accreditations.length})
                  </h3>
                  <div className="grid sm:grid-cols-4 gap-3 items-end">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Body
                      </label>
                      <select
                        value={accForm.accreditingBody}
                        onChange={(e) =>
                          setAccForm((f) => ({
                            ...f,
                            accreditingBody: e.target.value,
                          }))
                        }
                        className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-sm text-slate-800"
                      >
                        <option value="NAAC">NAAC</option>
                        <option value="NBA">NBA</option>
                        <option value="NABL">NABL</option>
                        <option value="AACSB">AACSB</option>
                        <option value="OTHER">Other</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Grade / Status
                      </label>
                      <Input
                        value={accForm.gradeOrStatus}
                        onChange={(e) =>
                          setAccForm((f) => ({
                            ...f,
                            gradeOrStatus: e.target.value,
                          }))
                        }
                        placeholder="e.g. A++"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Score / CGPA (optional)
                      </label>
                      <Input
                        type="number"
                        step="0.01"
                        value={accForm.score}
                        onChange={(e) =>
                          setAccForm((f) => ({ ...f, score: e.target.value }))
                        }
                        placeholder="e.g. 3.65"
                      />
                    </div>
                    <Button
                      size="sm"
                      disabled={
                        !institutionId ||
                        !accForm.gradeOrStatus.trim() ||
                        addAccreditationMutation.isPending
                      }
                      onClick={() => addAccreditationMutation.mutate()}
                    >
                      <Plus className="mr-1 h-4 w-4" />
                      Add
                    </Button>
                  </div>
                  {accreditations.length > 0 && (
                    <div className="space-y-1.5">
                      {accreditations.map((acc) => (
                        <div
                          key={String(acc.id)}
                          className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
                        >
                          <span className="font-medium text-slate-800">
                            {String(acc.accreditingBody)} —{' '}
                            {String(acc.gradeOrStatus)}
                            {acc.score ? ` (Score: ${String(acc.score)})` : ''}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              deleteAccreditationMutation.mutate(String(acc.id))
                            }
                            aria-label="Remove accreditation"
                            className="text-slate-400 hover:text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Regulatory Recognitions */}
                <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    Regulatory Recognitions ({recognitions.length})
                  </h3>
                  <div className="grid sm:grid-cols-4 gap-3 items-end">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Authority
                      </label>
                      <select
                        value={recForm.authorityId}
                        onChange={(e) =>
                          setRecForm((f) => ({
                            ...f,
                            authorityId: e.target.value,
                          }))
                        }
                        className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-sm text-slate-800"
                      >
                        <option value="">Select authority...</option>
                        {(lookups?.authorities ?? []).map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.code ? `${a.code} — ${a.name}` : a.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Type
                      </label>
                      <select
                        value={recForm.recognitionType}
                        onChange={(e) =>
                          setRecForm((f) => ({
                            ...f,
                            recognitionType: e.target.value,
                          }))
                        }
                        className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-sm text-slate-800"
                      >
                        <option value="STATUTORY_APPROVAL">Statutory Approval</option>
                        <option value="RECOGNITION">Recognition</option>
                        <option value="AUTONOMOUS">Autonomous</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Ref. Number (optional)
                      </label>
                      <Input
                        value={recForm.referenceNumber}
                        onChange={(e) =>
                          setRecForm((f) => ({
                            ...f,
                            referenceNumber: e.target.value,
                          }))
                        }
                        placeholder="e.g. AICTE-123"
                      />
                    </div>
                    <Button
                      size="sm"
                      disabled={
                        !institutionId ||
                        !recForm.authorityId ||
                        addRecognitionMutation.isPending
                      }
                      onClick={() => addRecognitionMutation.mutate()}
                    >
                      <Plus className="mr-1 h-4 w-4" />
                      Add
                    </Button>
                  </div>
                  {recognitions.length > 0 && (
                    <div className="space-y-1.5">
                      {recognitions.map((rec) => {
                        const auth = rec.authority as
                          | { shortName?: string; name?: string }
                          | undefined;
                        return (
                          <div
                            key={String(rec.id)}
                            className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
                          >
                            <span className="font-medium text-slate-800">
                              {auth?.shortName ?? auth?.name ?? 'Authority'} —{' '}
                              {String(rec.recognitionType)}
                              {rec.referenceNumber
                                ? ` (${String(rec.referenceNumber)})`
                                : ''}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                deleteRecognitionMutation.mutate(String(rec.id))
                              }
                              aria-label="Remove recognition"
                              className="text-slate-400 hover:text-rose-600 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Rankings */}
                <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    Rankings ({rankings.length})
                  </h3>
                  <div className="grid sm:grid-cols-5 gap-3 items-end">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Agency
                      </label>
                      <Input
                        value={rankForm.rankingAgency}
                        onChange={(e) =>
                          setRankForm((f) => ({
                            ...f,
                            rankingAgency: e.target.value,
                          }))
                        }
                        placeholder="NIRF"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Category
                      </label>
                      <Input
                        value={rankForm.rankingCategory}
                        onChange={(e) =>
                          setRankForm((f) => ({
                            ...f,
                            rankingCategory: e.target.value,
                          }))
                        }
                        placeholder="Engineering"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Rank
                      </label>
                      <Input
                        type="number"
                        value={rankForm.rankPosition}
                        onChange={(e) =>
                          setRankForm((f) => ({
                            ...f,
                            rankPosition: e.target.value,
                          }))
                        }
                        placeholder="e.g. 42"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Year
                      </label>
                      <Input
                        type="number"
                        value={rankForm.academicYear}
                        onChange={(e) =>
                          setRankForm((f) => ({
                            ...f,
                            academicYear: e.target.value,
                          }))
                        }
                      />
                    </div>
                    <Button
                      size="sm"
                      disabled={
                        !institutionId ||
                        !rankForm.rankPosition.trim() ||
                        addRankingMutation.isPending
                      }
                      onClick={() => addRankingMutation.mutate()}
                    >
                      <Plus className="mr-1 h-4 w-4" />
                      Add
                    </Button>
                  </div>
                  {rankings.length > 0 && (
                    <div className="space-y-1.5">
                      {rankings.map((rk) => (
                        <div
                          key={String(rk.id)}
                          className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
                        >
                          <span className="font-medium text-slate-800">
                            {String(rk.rankingAgency)} ({String(rk.academicYear)}
                            ) · {String(rk.rankingCategory)} — Rank #
                            {String(rk.rankPosition ?? '—')}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              deleteRankingMutation.mutate(String(rk.id))
                            }
                            aria-label="Remove ranking"
                            className="text-slate-400 hover:text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Step 6: Fees & Official Sources */}
            {step === 6 && (
              <div className="space-y-5">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    6. Fees &amp; Official Sources
                  </h2>
                  <p className="text-xs text-slate-500">
                    Optional. Add annual/total fee structures per programme
                    offering and verified official source URLs.
                  </p>
                </div>

                {/* Fees */}
                <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    Fee Structures ({feeRows.length})
                  </h3>
                  {offerings.length === 0 ? (
                    <p className="text-xs text-amber-700">
                      Add at least one Programme Offering in Step 3 before adding
                      fee structures.
                    </p>
                  ) : (
                    <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
                      <div className="lg:col-span-2">
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Programme Offering
                        </label>
                        <select
                          value={feeForm.offeringId || String(offerings[0]?.id ?? '')}
                          onChange={(e) =>
                            setFeeForm((f) => ({
                              ...f,
                              offeringId: e.target.value,
                            }))
                          }
                          className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-sm text-slate-800"
                        >
                          {offerings.map((off) => {
                            const p = off.programme as
                              | { name?: string }
                              | undefined;
                            return (
                              <option key={String(off.id)} value={String(off.id)}>
                                {String(p?.name ?? 'Programme')}
                              </option>
                            );
                          })}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Session
                        </label>
                        <select
                          value={feeForm.academicSessionId}
                          onChange={(e) =>
                            setFeeForm((f) => ({
                              ...f,
                              academicSessionId: e.target.value,
                            }))
                          }
                          className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-sm text-slate-800"
                        >
                          <option value="">Select session...</option>
                          {(lookups?.academicSessions ?? []).map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Annual Fee (INR)
                        </label>
                        <Input
                          type="number"
                          value={feeForm.totalAnnualAmount}
                          onChange={(e) =>
                            setFeeForm((f) => ({
                              ...f,
                              totalAnnualAmount: e.target.value,
                            }))
                          }
                          placeholder="e.g. 120000"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Total Fee (optional)
                        </label>
                        <Input
                          type="number"
                          value={feeForm.totalProgrammeAmount}
                          onChange={(e) =>
                            setFeeForm((f) => ({
                              ...f,
                              totalProgrammeAmount: e.target.value,
                            }))
                          }
                          placeholder="e.g. 480000"
                        />
                      </div>
                      <div className="sm:col-span-2 lg:col-span-5 flex justify-end">
                        <Button
                          size="sm"
                          disabled={
                            !institutionId ||
                            !feeForm.academicSessionId ||
                            !feeForm.totalAnnualAmount.trim() ||
                            addFeeMutation.isPending
                          }
                          onClick={() => addFeeMutation.mutate()}
                        >
                          <Plus className="mr-1 h-4 w-4" />
                          Add Fee Structure
                        </Button>
                      </div>
                    </div>
                  )}

                  {feeRows.length > 0 && (
                    <div className="space-y-1.5">
                      {feeRows.map((fr) => (
                        <div
                          key={String(fr.id)}
                          className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
                        >
                          <span className="font-medium text-slate-800">
                            {String(fr.programmeName ?? 'Programme')} — ₹
                            {Number(fr.totalAnnualAmount ?? 0).toLocaleString(
                              'en-IN',
                            )}
                            /yr
                            {fr.totalProgrammeAmount
                              ? ` (Total: ₹${Number(fr.totalProgrammeAmount).toLocaleString('en-IN')})`
                              : ''}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              deleteFeeMutation.mutate(String(fr.id))
                            }
                            aria-label="Remove fee structure"
                            className="text-slate-400 hover:text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Official Sources */}
                <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    Official Sources &amp; Links ({websites.length})
                  </h3>
                  <div className="grid sm:grid-cols-4 gap-3 items-end">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Type
                      </label>
                      <select
                        value={sourceForm.websiteType}
                        onChange={(e) =>
                          setSourceForm((f) => ({
                            ...f,
                            websiteType: e.target.value,
                          }))
                        }
                        className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-sm text-slate-800"
                      >
                        <option value="OFFICIAL">Official Website</option>
                        <option value="ADMISSIONS">Admissions Portal</option>
                        <option value="FEES">Fee Brochure</option>
                        <option value="PLACEMENTS">Placements Page</option>
                      </select>
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        URL
                      </label>
                      <Input
                        type="url"
                        value={sourceForm.url}
                        onChange={(e) =>
                          setSourceForm((f) => ({ ...f, url: e.target.value }))
                        }
                        placeholder="https://example.edu.in"
                      />
                    </div>
                    <Button
                      size="sm"
                      disabled={
                        !institutionId ||
                        !sourceForm.url.trim() ||
                        addSourceMutation.isPending
                      }
                      onClick={() => addSourceMutation.mutate()}
                    >
                      <Plus className="mr-1 h-4 w-4" />
                      Add Source
                    </Button>
                  </div>
                  {websites.length > 0 && (
                    <div className="space-y-1.5">
                      {websites.map((w) => (
                        <div
                          key={String(w.id)}
                          className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
                        >
                          <span className="truncate font-medium text-indigo-700">
                            {String(w.websiteType ?? 'LINK')}: {String(w.url)}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              deleteSourceMutation.mutate(String(w.id))
                            }
                            aria-label="Remove source"
                            className="ml-2 shrink-0 text-slate-400 hover:text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Step 7: Facilities & Placements */}
            {step === 7 && (
              <div className="space-y-5">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    7. Facilities &amp; Placements
                  </h2>
                  <p className="text-xs text-slate-500">
                    Optional. Record campus infrastructure and annual placement
                    statistics.
                  </p>
                </div>

                {/* Facilities */}
                <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    Campus Facilities ({facilities.length})
                  </h3>
                  <div className="grid sm:grid-cols-4 gap-3 items-end">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Category
                      </label>
                      <select
                        value={facilityForm.facilityCode}
                        onChange={(e) =>
                          setFacilityForm((f) => ({
                            ...f,
                            facilityCode: e.target.value,
                          }))
                        }
                        className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-sm text-slate-800"
                      >
                        <option value="LIBRARY">Library</option>
                        <option value="HOSTEL">Hostel</option>
                        <option value="LAB">Laboratory</option>
                        <option value="SPORTS">Sports</option>
                        <option value="WIFI">Wi-Fi Campus</option>
                        <option value="CAFETERIA">Cafeteria</option>
                        <option value="OTHER">Other</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Facility Name
                      </label>
                      <Input
                        value={facilityForm.facilityName}
                        onChange={(e) =>
                          setFacilityForm((f) => ({
                            ...f,
                            facilityName: e.target.value,
                          }))
                        }
                        placeholder="e.g. Central Library"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Details (optional)
                      </label>
                      <Input
                        value={facilityForm.details}
                        onChange={(e) =>
                          setFacilityForm((f) => ({
                            ...f,
                            details: e.target.value,
                          }))
                        }
                        placeholder="e.g. 50,000+ books"
                      />
                    </div>
                    <Button
                      size="sm"
                      disabled={
                        !institutionId ||
                        !facilityForm.facilityName.trim() ||
                        addFacilityMutation.isPending
                      }
                      onClick={() => addFacilityMutation.mutate()}
                    >
                      <Plus className="mr-1 h-4 w-4" />
                      Add
                    </Button>
                  </div>
                  {facilities.length > 0 && (
                    <div className="space-y-1.5">
                      {facilities.map((fac) => (
                        <div
                          key={String(fac.id)}
                          className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
                        >
                          <span className="font-medium text-slate-800">
                            {String(fac.facilityName)} (
                            {String(fac.facilityCode)})
                            {fac.details ? ` — ${String(fac.details)}` : ''}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              deleteFacilityMutation.mutate(String(fac.id))
                            }
                            aria-label="Remove facility"
                            className="text-slate-400 hover:text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Placements */}
                <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    Placement Statistics ({placementStats.length})
                  </h3>
                  <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Session
                      </label>
                      <select
                        value={placementForm.academicSessionId}
                        onChange={(e) =>
                          setPlacementForm((f) => ({
                            ...f,
                            academicSessionId: e.target.value,
                          }))
                        }
                        className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-sm text-slate-800"
                      >
                        <option value="">Select session...</option>
                        {(lookups?.academicSessions ?? []).map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Eligible
                      </label>
                      <Input
                        type="number"
                        value={placementForm.eligibleStudents}
                        onChange={(e) =>
                          setPlacementForm((f) => ({
                            ...f,
                            eligibleStudents: e.target.value,
                          }))
                        }
                        placeholder="e.g. 200"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Placed
                      </label>
                      <Input
                        type="number"
                        value={placementForm.placedStudents}
                        onChange={(e) =>
                          setPlacementForm((f) => ({
                            ...f,
                            placedStudents: e.target.value,
                          }))
                        }
                        placeholder="e.g. 175"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Median CTC
                      </label>
                      <Input
                        type="number"
                        value={placementForm.medianCtc}
                        onChange={(e) =>
                          setPlacementForm((f) => ({
                            ...f,
                            medianCtc: e.target.value,
                          }))
                        }
                        placeholder="e.g. 650000"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Highest CTC
                      </label>
                      <Input
                        type="number"
                        value={placementForm.highestCtc}
                        onChange={(e) =>
                          setPlacementForm((f) => ({
                            ...f,
                            highestCtc: e.target.value,
                          }))
                        }
                        placeholder="e.g. 1800000"
                      />
                    </div>
                    <div className="sm:col-span-2 lg:col-span-5 flex justify-end">
                      <Button
                        size="sm"
                        disabled={
                          !institutionId ||
                          !placementForm.academicSessionId ||
                          addPlacementMutation.isPending
                        }
                        onClick={() => addPlacementMutation.mutate()}
                      >
                        <Plus className="mr-1 h-4 w-4" />
                        Add Placement Record
                      </Button>
                    </div>
                  </div>
                  {placementStats.length > 0 && (
                    <div className="space-y-1.5">
                      {placementStats.map((ps) => (
                        <div
                          key={String(ps.id)}
                          className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
                        >
                          <span className="font-medium text-slate-800">
                            Placed: {String(ps.placedStudents ?? '—')} /{' '}
                            {String(ps.eligibleStudents ?? '—')} · Median CTC:{' '}
                            {ps.medianCtc ? `₹${Number(ps.medianCtc).toLocaleString('en-IN')}` : '—'}{' '}
                            · Highest:{' '}
                            {ps.highestCtc ? `₹${Number(ps.highestCtc).toLocaleString('en-IN')}` : '—'}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              deletePlacementMutation.mutate(String(ps.id))
                            }
                            aria-label="Remove placement record"
                            className="text-slate-400 hover:text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Step 8: Review, Verify & Publish */}
            {step === 8 && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-semibold text-slate-900">
                      8. Review, Verify &amp; Publish
                    </h2>
                    <p className="text-xs text-slate-500">
                      Review all saved institution details before verifying and
                      publishing to the student directory.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 text-xs">
                    <span className="rounded-full bg-slate-100 px-2.5 py-1 font-semibold text-slate-700">
                      {completedCount} of {WIZARD_STEPS.length} sections ready (
                      {pct}%)
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-1 font-semibold ${
                        d.publicationStatus === 'PUBLISHED'
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      {String(d.publicationStatus ?? 'DRAFT')}
                    </span>
                  </div>
                </div>

                {validateAllSections().incompleteSections.length > 0 ? (
                  <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 space-y-2">
                    <p className="text-xs font-semibold text-amber-900">
                      {validateAllSections().totalMissingCount} mandatory
                      field(s) remaining before publication:
                    </p>
                    {validateAllSections().incompleteSections.map((sec) => (
                      <div
                        key={sec.stepId}
                        className="flex items-center justify-between rounded-lg border border-amber-200 bg-white px-3 py-2 text-xs"
                      >
                        <span>
                          <strong>
                            {sec.stepId}. {sec.stepTitle}:
                          </strong>{' '}
                          {Object.values(sec.errors).join(' · ')}
                        </span>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            navigateToFixSection(
                              sec.stepId,
                              sec.firstFieldKey,
                              sec.errors,
                            )
                          }
                        >
                          Fix Now
                        </Button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 flex items-center justify-between gap-2 text-xs font-medium text-emerald-900">
                    <span className="flex items-center gap-2">
                      <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
                      All mandatory requirements are satisfied (eligible for
                      publication). Optional sections can be enriched anytime.
                    </span>
                  </div>
                )}

                {/* Comprehensive Section-by-Section Review Panel */}
                <div className="rounded-2xl border border-slate-200 bg-white divide-y divide-slate-100">
                  {/* 1. Basic Information */}
                  <div className="p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                        1. Basic Information
                      </h3>
                      <button
                        type="button"
                        onClick={() => setStep(1)}
                        className="text-xs font-semibold text-indigo-600 hover:underline cursor-pointer"
                      >
                        Edit
                      </button>
                    </div>
                    <div className="grid sm:grid-cols-4 gap-3 text-xs">
                      <div>
                        <p className="text-slate-400">Official Name</p>
                        <p className="font-semibold text-slate-900">
                          {form.canonicalName || 'Not Set'}
                        </p>
                      </div>
                      <div>
                        <p className="text-slate-400">Short Name</p>
                        <p className="font-semibold text-slate-900">
                          {form.shortName || 'Not Set'}
                        </p>
                      </div>
                      <div>
                        <p className="text-slate-400">Established Year</p>
                        <p className="font-semibold text-slate-900">
                          {form.establishedYear || 'Not Set'}
                        </p>
                      </div>
                      <div>
                        <p className="text-slate-400">AISHE / INI</p>
                        <p className="font-semibold text-slate-900">
                          {form.aisheCode || '—'}{' '}
                          {form.isInstituteOfNationalImportance ? '· INI' : ''}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* 2. Contact & Location */}
                  <div className="p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                        2. Contact &amp; Location
                      </h3>
                      <button
                        type="button"
                        onClick={() => setStep(2)}
                        className="text-xs font-semibold text-indigo-600 hover:underline cursor-pointer"
                      >
                        Edit
                      </button>
                    </div>
                    <div className="grid sm:grid-cols-3 gap-3 text-xs">
                      <div>
                        <p className="text-slate-400">Location</p>
                        <p className="font-semibold text-slate-900">
                          {[
                            form.addressLine1,
                            form.landmark,
                            lookups?.states.find((s) => s.id === form.stateId)
                              ?.name,
                            form.pincode,
                          ]
                            .filter(Boolean)
                            .join(', ') || 'Not Set'}
                        </p>
                      </div>
                      <div>
                        <p className="text-slate-400">Official Website</p>
                        <p className="font-semibold text-indigo-700 truncate">
                          {form.websiteUrl || 'Not Set'}
                        </p>
                      </div>
                      <div>
                        <p className="text-slate-400">Email &amp; Phone</p>
                        <p className="font-semibold text-slate-900">
                          {[form.officialEmail, form.officialPhone]
                            .filter(Boolean)
                            .join(' · ') || 'Not Set'}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* 3. Programme Offerings */}
                  <div className="p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                        3. Programme Offerings ({offerings.length})
                      </h3>
                      <button
                        type="button"
                        onClick={() => setStep(3)}
                        className="text-xs font-semibold text-indigo-600 hover:underline cursor-pointer"
                      >
                        Edit
                      </button>
                    </div>
                    {offerings.length === 0 ? (
                      <p className="text-xs text-slate-500">
                        No programme offerings mapped yet (optional).
                      </p>
                    ) : (
                      <div className="flex flex-wrap gap-1.5">
                        {offerings.map((off) => {
                          const p = off.programme as
                            | { name?: string }
                            | undefined;
                          return (
                            <span
                              key={String(off.id)}
                              className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-800"
                            >
                              {String(p?.name ?? 'Programme')}
                              {off.totalIntake
                                ? ` (${String(off.totalIntake)} seats)`
                                : ''}
                            </span>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Optional Section Review Cards with working Edit links */}
                  <div className="p-4 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                        4. University Affiliation
                      </h3>
                      <button
                        type="button"
                        onClick={() => setStep(4)}
                        className="text-xs font-semibold text-indigo-600 hover:underline cursor-pointer"
                      >
                        Edit
                      </button>
                    </div>
                    <p className="text-xs text-slate-700">
                      {!affiliationApplicable
                        ? 'Independent / Degree-Awarding (Not Applicable)'
                        : affiliations.length > 0
                          ? affiliations
                              .map((a) => {
                                const u = a.university as
                                  | { name?: string }
                                  | undefined;
                                return `${u?.name ?? 'University'} (${String(a.affiliationType)})`;
                              })
                              .join(', ')
                          : 'No university affiliation added yet (optional).'}
                    </p>
                  </div>

                  <div className="p-4 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                        5. Recognition, Accreditation &amp; Rankings (
                        {accreditations.length +
                          recognitions.length +
                          rankings.length}
                        )
                      </h3>
                      <button
                        type="button"
                        onClick={() => setStep(5)}
                        className="text-xs font-semibold text-indigo-600 hover:underline cursor-pointer"
                      >
                        Edit
                      </button>
                    </div>
                    {accreditations.length === 0 &&
                    recognitions.length === 0 &&
                    rankings.length === 0 ? (
                      <p className="text-xs text-slate-500">
                        No accreditations, recognitions, or rankings recorded yet
                        (optional).
                      </p>
                    ) : (
                      <div className="flex flex-wrap gap-1.5">
                        {accreditations.map((acc) => (
                          <span
                            key={String(acc.id)}
                            className="rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800"
                          >
                            {String(acc.accreditingBody)} —{' '}
                            {String(acc.gradeOrStatus)}
                          </span>
                        ))}
                        {recognitions.map((rec) => {
                          const auth = rec.authority as
                            | { shortName?: string; name?: string }
                            | undefined;
                          return (
                            <span
                              key={String(rec.id)}
                              className="rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-800"
                            >
                              {auth?.shortName ?? auth?.name ?? 'Authority'} —{' '}
                              {String(rec.recognitionType)}
                            </span>
                          );
                        })}
                        {rankings.map((rk) => (
                          <span
                            key={String(rk.id)}
                            className="rounded-lg bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800"
                          >
                            {String(rk.rankingAgency)} #{String(rk.rankPosition ?? '—')} ({String(rk.academicYear)})
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="p-4 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                        6. Fees &amp; Official Sources ({feeRows.length} fees ·{' '}
                        {websites.length} sources)
                      </h3>
                      <button
                        type="button"
                        onClick={() => setStep(6)}
                        className="text-xs font-semibold text-indigo-600 hover:underline cursor-pointer"
                      >
                        Edit
                      </button>
                    </div>
                    <p className="text-xs text-slate-700">
                      {websites.length > 0
                        ? websites.map((w) => String(w.url)).join(' · ')
                        : feeRows.length > 0
                          ? `${feeRows.length} fee structure(s) recorded.`
                          : 'No fees or official sources added yet (optional).'}
                    </p>
                  </div>

                  <div className="p-4 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                        7. Facilities &amp; Placements ({facilities.length}{' '}
                        facilities · {placementStats.length} placement records)
                      </h3>
                      <button
                        type="button"
                        onClick={() => setStep(7)}
                        className="text-xs font-semibold text-indigo-600 hover:underline cursor-pointer"
                      >
                        Edit
                      </button>
                    </div>
                    <p className="text-xs text-slate-700">
                      {facilities.length > 0
                        ? facilities
                            .map((f) => String(f.facilityName))
                            .join(', ')
                        : placementStats.length > 0
                          ? `${placementStats.length} placement record(s) recorded.`
                          : 'No facilities or placement records added yet (optional).'}
                    </p>
                  </div>
                </div>

                {/* Read-Only Verification History */}
                <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                    <History className="h-3.5 w-3.5 text-indigo-600" />
                    Verification Audit History ({history.length})
                  </h3>
                  {history.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      Automatically recorded when verified or published.
                    </p>
                  ) : (
                    <div className="space-y-1.5">
                      {history.slice(0, 5).map((h) => (
                        <div
                          key={String(h.id)}
                          className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-1.5 text-xs"
                        >
                          <span className="font-medium text-slate-800">
                            {String(h.verificationType)} — {String(h.status)}
                          </span>
                          <span className="text-slate-500">
                            {new Date(String(h.createdAt)).toLocaleDateString()}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </Card>

          {/* Bottom Wizard Action Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-3.5">
            <Button
              variant="outline"
              size="sm"
              disabled={step === 1 || saving}
              onClick={() => setStep((s) => Math.max(1, s - 1))}
            >
              <ChevronLeft className="mr-1 h-4 w-4" />
              Previous
            </Button>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={saving}
                onClick={() => void handleSaveDraft()}
              >
                <Save className="mr-1.5 h-3.5 w-3.5" />
                Save Draft
              </Button>
              {step < WIZARD_STEPS.length ? (
                <Button
                  size="sm"
                  disabled={saving}
                  onClick={() => void handleSaveAndContinue()}
                >
                  Save &amp; Continue
                  <ChevronRight className="ml-1 h-4 w-4" />
                </Button>
              ) : (
                <Button
                  size="sm"
                  disabled={saving}
                  onClick={() => void handleVerifyAndPublish()}
                >
                  <Globe2 className="mr-1.5 h-3.5 w-3.5" />
                  Verify &amp; Publish
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
