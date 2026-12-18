'use client';

import { use, useMemo, useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowLeft,
  Award,
  BookOpen,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronRight,
  ExternalLink,
  Globe,
  GraduationCap,
  HelpCircle,
  IndianRupee,
  Info,
  Landmark,
  Mail,
  MapPin,
  Phone,
  Search,
  ShieldCheck,
  TrendingUp,
  Users,
} from 'lucide-react';
import { CompareToggleButton } from '@/components/compare/compare-toggle-button';
import { SaveBookmarkButton } from '@/components/shortlist/save-bookmark-button';
import { Badge, Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ErrorState, Skeleton } from '@/components/ui/states';
import { discoveryService } from '@/services/discovery.service';

interface NamedEntity {
  id?: string;
  name?: string;
  shortName?: string | null;
  code?: string;
  slug?: string;
}

interface ProgrammeOfferingDetail {
  id: string;
  intakeCapacity?: number | null;
  programme?: {
    id: string;
    name: string;
    shortName?: string | null;
    educationLevel?: NamedEntity | null;
    stream?: NamedEntity | null;
    discipline?: NamedEntity | null;
    qualification?: NamedEntity | null;
    branch?: NamedEntity | null;
    specialisation?: NamedEntity | null;
  } | null;
  studyMode?: NamedEntity | null;
  admissionMethod?: NamedEntity | null;
  feeStructures?: Array<{
    id: string;
    totalAnnualAmount?: number | string | null;
    totalProgrammeAmount?: number | string | null;
    academicSession?: NamedEntity | null;
    quota?: NamedEntity | null;
    reservationCategory?: NamedEntity | null;
  }>;
  seatMatrices?: Array<{
    id: string;
    totalApprovedSeats: number;
    academicSession?: NamedEntity | null;
    admissionCycle?: {
      id: string;
      cycleName: string;
      authority?: NamedEntity | null;
    } | null;
    availabilities?: Array<{
      id: string;
      totalSeats: number;
      availableSeats: number;
      quota?: NamedEntity | null;
      reservationCategory?: NamedEntity | null;
      counsellingRound?: { id: string; roundName: string } | null;
    }>;
  }>;
  historicalCutoffs?: Array<{
    id: string;
    cutoffType: string;
    openingRank?: number | null;
    closingRank?: number | null;
    examination?: NamedEntity | null;
    academicSession?: NamedEntity | null;
    quota?: NamedEntity | null;
    reservationCategory?: NamedEntity | null;
    counsellingRound?: { id: string; roundName: string } | null;
  }>;
  eligibilityRules?: Array<{
    id: string;
    ruleDescription: string;
    minPercentage?: number | string | null;
    entryQualificationLevel?: NamedEntity | null;
  }>;
}

function formatINR(value: number | string | null | undefined): string {
  if (value === null || value === undefined || value === '') return '—';
  const num = Number(value);
  if (Number.isNaN(num)) return String(value);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(num);
}

function getInitials(name: string): string {
  const words = name
    .replace(/[^a-zA-Z0-9\s]/g, '')
    .split(/\s+/)
    .filter((w) => w.length > 2 || w === w.toUpperCase());
  if (words.length === 0) return name.slice(0, 2).toUpperCase();
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}

export default function InstitutionDetailsPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);
  const [progSearch, setProgSearch] = useState('');
  const [progLevel, setProgLevel] = useState('');
  const [progStream, setProgStream] = useState('');

  const detailQuery = useQuery({
    queryKey: ['public-institution-detail', slug],
    queryFn: () => discoveryService.getInstitutionBySlug(slug),
  });

  const inst = (detailQuery.data ?? {}) as Record<string, unknown>;
  const offerings = useMemo(
    () => (inst.programmeOfferings as ProgrammeOfferingDetail[]) ?? [],
    [inst.programmeOfferings],
  );

  const programmeLevels = useMemo(() => {
    const map = new Map<string, string>();
    offerings.forEach((o) => {
      if (o.programme?.educationLevel?.id && o.programme.educationLevel.name) {
        map.set(o.programme.educationLevel.id, o.programme.educationLevel.name);
      }
    });
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [offerings]);

  const programmeStreams = useMemo(() => {
    const map = new Map<string, string>();
    offerings.forEach((o) => {
      if (o.programme?.stream?.id && o.programme.stream.name) {
        map.set(o.programme.stream.id, o.programme.stream.name);
      }
    });
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [offerings]);

  const filteredOfferings = useMemo(() => {
    return offerings.filter((o) => {
      const name = o.programme?.name ?? '';
      if (
        progSearch.trim() &&
        !name.toLowerCase().includes(progSearch.trim().toLowerCase())
      ) {
        return false;
      }
      if (progLevel && o.programme?.educationLevel?.id !== progLevel) {
        return false;
      }
      if (progStream && o.programme?.stream?.id !== progStream) {
        return false;
      }
      return true;
    });
  }, [offerings, progSearch, progLevel, progStream]);

  if (detailQuery.isLoading) {
    return (
      <div className="mx-auto max-w-7xl space-y-4 px-4 py-8 sm:px-6 lg:px-8">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-44 w-full rounded-2xl" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <Skeleton className="h-96 rounded-2xl lg:col-span-2" />
          <Skeleton className="h-72 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (detailQuery.isError || !detailQuery.data) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <Link
          href="/colleges"
          className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-indigo-600 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Colleges &amp; Institutions
        </Link>
        <ErrorState
          title="Institution not found or unavailable"
          message="This institution may not be published yet or could not be loaded."
          onRetry={() => void detailQuery.refetch()}
        />
      </div>
    );
  }

  const canonicalName = String(inst.canonicalName ?? 'Institution');
  const shortName = inst.shortName ? String(inst.shortName) : null;
  const description = inst.description ? String(inst.description) : null;
  const establishedYear = inst.establishedYear
    ? Number(inst.establishedYear)
    : null;
  const isINI = Boolean(inst.isInstituteOfNationalImportance);
  const state = inst.state as NamedEntity | null;
  const district = inst.district as NamedEntity | null;
  const instType = inst.institutionType as NamedEntity | null;
  const ownership = inst.ownership as NamedEntity | null;
  const parentUniversity = inst.parentUniversity as NamedEntity | null;
  const websites =
    (inst.websites as Array<{ url: string; isPrimary?: boolean }>) ?? [];
  const primaryWebsite =
    websites.find((w) => w.isPrimary)?.url ?? websites[0]?.url;
  const contacts =
    (inst.contacts as Array<{
      id: string;
      email?: string | null;
      phone?: string | null;
      contactType?: string | null;
    }>) ?? [];
  const addresses =
    (inst.addresses as Array<{
      id: string;
      addressLine1?: string | null;
      city?: string | null;
      pincode?: string | null;
    }>) ?? [];
  const approvals =
    (inst.approvals as Array<{
      id: string;
      authority?: NamedEntity | null;
      approvalStatus?: string | null;
    }>) ?? [];
  const recognitions =
    (inst.recognitions as Array<{
      id: string;
      recognitionType?: string | null;
      authority?: NamedEntity | null;
    }>) ?? [];
  const boardAffiliations =
    (inst.boardAffiliations as Array<{
      id: string;
      affiliationCode?: string | null;
      board?: NamedEntity | null;
    }>) ?? [];
  const accreditations =
    (inst.accreditations as Array<{
      id: string;
      accreditingBody?: string | null;
      accreditationBody?: string | null;
      gradeOrStatus?: string | null;
      grade?: string | null;
    }>) ?? [];
  const rankings =
    (inst.rankings as Array<{
      id: string;
      rankingAgency?: string | null;
      rankingOrganisation?: string | null;
      rankPosition?: number | null;
      rankValue?: number | null;
      rankBand?: string | null;
      academicYear?: number | null;
      year?: number | null;
    }>) ?? [];
  const facilities =
    (inst.facilities as Array<{
      id: string;
      facilityCode?: string | null;
      facilityName?: string | null;
      facilityType?: string | null;
      details?: string | null;
      description?: string | null;
    }>) ?? [];
  const seatMatrices = offerings.flatMap((o) =>
    (o.seatMatrices ?? []).map((sm) => ({
      ...sm,
      programmeName: o.programme?.name ?? 'Programme',
    })),
  );
  const historicalCutoffs = offerings.flatMap((o) =>
    (o.historicalCutoffs ?? []).map((c) => ({
      ...c,
      programmeName: o.programme?.name ?? 'Programme',
    })),
  );
  const eligibilityRules = offerings.flatMap((o) =>
    (o.eligibilityRules ?? []).map((er) => ({
      ...er,
      programmeName: o.programme?.name ?? 'Programme',
      admissionMethodName: o.admissionMethod?.name ?? null,
    })),
  );
  const placementStats =
    ((inst.placementStats ?? inst.placementStatistics) as Array<{
      id: string;
      eligibleStudents?: number | null;
      placedStudents?: number | null;
      medianCtc?: number | string | null;
      highestCtc?: number | string | null;
      averageCtc?: number | string | null;
      placementPercentage?: number | null;
      medianSalary?: number | string | null;
      programme?: NamedEntity | null;
      offering?: { programme?: NamedEntity | null } | null;
      academicSession?: NamedEntity | null;
    }>) ?? [];

  const allFees = offerings.flatMap((o) =>
    (o.feeStructures ?? []).map((f) => ({
      ...f,
      programmeName: o.programme?.name ?? 'Programme',
    })),
  );

  const locationStr = [
    addresses[0]?.city,
    district?.name,
    state?.name,
  ]
    .filter(Boolean)
    .join(', ');

  const sectionTabs = [
    { id: 'overview', label: 'Overview' },
    { id: 'programmes', label: `Courses (${offerings.length})` },
    { id: 'fees', label: 'Fees' },
    { id: 'admissions', label: 'Admissions' },
    { id: 'cutoffs', label: 'Cutoffs' },
    { id: 'seats', label: 'Seats & Intake' },
    { id: 'accreditation', label: 'Accreditation' },
    { id: 'facilities', label: 'Facilities' },
    { id: 'placements', label: 'Placements' },
    { id: 'contact', label: 'Contact' },
    { id: 'faqs', label: 'FAQs' },
  ];

  return (
    <div className="edu-enhanced edu-page-enter min-h-screen bg-slate-50/60 pb-16">
      {/* Breadcrumb & Premium Hero Band */}
      <div className="edu-hero-band">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <nav
            aria-label="Breadcrumb"
            className="mb-4 flex flex-wrap items-center gap-1.5 text-xs text-slate-500"
          >
            <Link href="/" className="hover:text-indigo-600">
              Home
            </Link>
            <ChevronRight className="h-3.5 w-3.5" />
            <Link href="/colleges" className="hover:text-indigo-600">
              Colleges &amp; Institutions
            </Link>
            <ChevronRight className="h-3.5 w-3.5" />
            <span className="font-medium text-slate-800">{canonicalName}</span>
          </nav>

          {/* Institution Hero Header */}
          <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
            <div className="flex items-start gap-4">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 to-purple-600 text-lg font-bold text-white shadow-sm">
                {getInitials(shortName || canonicalName)}
              </div>

              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="success" className="gap-1">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Verified &amp; Published
                  </Badge>
                  {isINI && (
                    <Badge variant="info" className="gap-1">
                      <Award className="h-3.5 w-3.5" />
                      Institute of National Importance
                    </Badge>
                  )}
                  {establishedYear && (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                      <Calendar className="h-3.5 w-3.5" />
                      Est. {establishedYear}
                    </span>
                  )}
                </div>

                <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                  {canonicalName}
                  {shortName && shortName !== canonicalName && (
                    <span className="ml-2 text-lg font-medium text-slate-500">
                      ({shortName})
                    </span>
                  )}
                </h1>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-slate-600">
                  {locationStr && (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-4 w-4 text-slate-400" />
                      {locationStr}
                    </span>
                  )}
                  {instType?.name && (
                    <span className="inline-flex items-center gap-1">
                      <Building2 className="h-4 w-4 text-slate-400" />
                      {instType.name}
                    </span>
                  )}
                  {ownership?.name && (
                    <span className="inline-flex items-center gap-1">
                      <Landmark className="h-4 w-4 text-slate-400" />
                      {ownership.name}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Header Actions */}
            <div className="flex flex-wrap items-center gap-2">
              {primaryWebsite && (
                <a
                  href={primaryWebsite}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Button size="sm" className="gap-1.5">
                    Official Website
                    <ExternalLink className="h-3.5 w-3.5" />
                  </Button>
                </a>
              )}
              <SaveBookmarkButton
                entityType="INSTITUTION"
                entityId={String(inst.id)}
                label={shortName || canonicalName}
                variant="button"
                stopPropagation={false}
              />
              <CompareToggleButton
                mode="INSTITUTION"
                item={{
                  id: String(inst.id),
                  label: shortName || canonicalName,
                  sublabel: locationStr || null,
                }}
                variant="button"
                stopPropagation={false}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Sticky Section Anchor Tabs */}
      <div className="sticky top-[57px] z-20 border-b border-slate-200 bg-slate-50/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-4 py-2 sm:px-6 lg:px-8">
          {sectionTabs.map((tab) => (
            <a
              key={tab.id}
              href={`#${tab.id}`}
              className="shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-white hover:text-indigo-700 hover:shadow-xs"
            >
              {tab.label}
            </a>
          ))}
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="mx-auto mt-6 grid max-w-7xl grid-cols-1 gap-6 px-4 sm:px-6 lg:grid-cols-3 lg:px-8">
        {/* Left 2 Columns: Detailed Sections */}
        <div className="space-y-6 lg:col-span-2">
          {/* 1. Overview */}
          <section id="overview" className="scroll-mt-24"><Card className="p-6">
            <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
              <Info className="h-5 w-5 text-indigo-600" />
              Overview
            </h2>
            {description ? (
              <p className="mt-3 text-sm leading-relaxed text-slate-700">
                {description}
              </p>
            ) : (
              <p className="mt-3 text-sm text-slate-600">
                {canonicalName} is a verified{' '}
                {ownership?.name?.toLowerCase() ?? ''}{' '}
                {instType?.name?.toLowerCase() ?? 'educational institution'}
                {locationStr ? ` located in ${locationStr}` : ''}.
                {establishedYear
                  ? ` Established in ${establishedYear}.`
                  : ''}
              </p>
            )}

            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
                <p className="text-xs font-medium text-slate-500">
                  Institution Type
                </p>
                <p className="mt-0.5 text-sm font-semibold text-slate-900">
                  {instType?.name ?? 'Not specified'}
                </p>
              </div>
              <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
                <p className="text-xs font-medium text-slate-500">Ownership</p>
                <p className="mt-0.5 text-sm font-semibold text-slate-900">
                  {ownership?.name ?? 'Not specified'}
                </p>
              </div>
              {parentUniversity?.name && (
                <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
                  <p className="text-xs font-medium text-slate-500">
                    Affiliated University
                  </p>
                  <p className="mt-0.5 text-sm font-semibold text-slate-900">
                    {parentUniversity.name}
                  </p>
                </div>
              )}
              <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
                <p className="text-xs font-medium text-slate-500">
                  Active Programmes
                </p>
                <p className="mt-0.5 text-sm font-semibold text-slate-900">
                  {offerings.length > 0
                    ? `${offerings.length} published`
                    : 'Not published yet'}
                </p>
              </div>
            </div>
          </Card></section>

          {/* 2. Courses & Programmes */}
          <section id="programmes" className="scroll-mt-24"><Card className="p-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
                <GraduationCap className="h-5 w-5 text-indigo-600" />
                Courses &amp; Programmes
              </h2>
              {offerings.length > 0 && (
                <span className="text-xs font-medium text-slate-500">
                  Showing {filteredOfferings.length} of {offerings.length}
                </span>
              )}
            </div>

            {offerings.length === 0 ? (
              <div className="mt-4 rounded-xl border border-dashed border-slate-200 bg-slate-50/50 p-6 text-center">
                <BookOpen className="mx-auto h-8 w-8 text-slate-300" />
                <p className="mt-2 text-sm font-medium text-slate-700">
                  Programme information has not been published for this
                  institution yet.
                </p>
              </div>
            ) : (
              <>
                <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                  <div className="relative flex-1">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={progSearch}
                      onChange={(e) => setProgSearch(e.target.value)}
                      placeholder="Search programmes..."
                      className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                  {programmeLevels.length > 0 && (
                    <select
                      value={progLevel}
                      onChange={(e) => setProgLevel(e.target.value)}
                      className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-sm text-slate-700"
                    >
                      <option value="">All Levels</option>
                      {programmeLevels.map((l) => (
                        <option key={l.id} value={l.id}>
                          {l.name}
                        </option>
                      ))}
                    </select>
                  )}
                  {programmeStreams.length > 0 && (
                    <select
                      value={progStream}
                      onChange={(e) => setProgStream(e.target.value)}
                      className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-sm text-slate-700"
                    >
                      <option value="">All Streams</option>
                      {programmeStreams.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                <div className="mt-4 space-y-2.5">
                  {filteredOfferings.map((o) => (
                    <div
                      key={o.id}
                      className="flex flex-col justify-between gap-2 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center"
                    >
                      <div>
                        <p className="text-sm font-semibold text-slate-900">
                          {o.programme?.name ?? 'Programme'}
                        </p>
                        <div className="mt-1 flex flex-wrap gap-1.5 text-xs text-slate-500">
                          {o.programme?.educationLevel?.name && (
                            <span className="rounded bg-slate-100 px-1.5 py-0.5">
                              {o.programme.educationLevel.name}
                            </span>
                          )}
                          {o.programme?.stream?.name && (
                            <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-indigo-700">
                              {o.programme.stream.name}
                            </span>
                          )}
                          {o.studyMode?.name && (
                            <span className="rounded bg-slate-100 px-1.5 py-0.5">
                              {o.studyMode.name}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {o.intakeCapacity && (
                          <span className="text-xs font-medium text-slate-600">
                            Intake: {o.intakeCapacity}
                          </span>
                        )}
                        <CompareToggleButton
                          mode="PROGRAMME_OFFERING"
                          item={{
                            id: o.id,
                            label: `${o.programme?.shortName ?? o.programme?.name ?? 'Programme'} — ${shortName || canonicalName}`,
                            sublabel: o.studyMode?.name ?? null,
                          }}
                          variant="pill"
                        />
                        <SaveBookmarkButton
                          entityType="PROGRAMME_OFFERING"
                          entityId={o.id}
                          label={`${o.programme?.shortName ?? o.programme?.name ?? 'Programme'} — ${shortName || canonicalName}`}
                          variant="pill"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </Card></section>

          {/* 3. Fees & Financial Information */}
          <section id="fees" className="scroll-mt-24"><Card className="p-6">
            <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
              <IndianRupee className="h-5 w-5 text-indigo-600" />
              Fees &amp; Financial Information
            </h2>
            {allFees.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500">
                Verified fee structure information has not been published for
                this institution yet.
              </p>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                      <th className="py-2 pr-4">Programme</th>
                      <th className="py-2 pr-4">Session &amp; Quota</th>
                      <th className="py-2 pr-4">Annual Amount</th>
                      <th className="py-2">Total Programme</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {allFees.map((f) => (
                      <tr key={f.id}>
                        <td className="py-2.5 pr-4 font-medium text-slate-900">
                          {f.programmeName}
                        </td>
                        <td className="py-2.5 pr-4 text-xs text-slate-600">
                          <div>{f.academicSession?.name ?? '—'}</div>
                          {(f.quota?.name || f.reservationCategory?.name) && (
                            <div className="text-slate-400">
                              {[f.quota?.name, f.reservationCategory?.name]
                                .filter(Boolean)
                                .join(' • ')}
                            </div>
                          )}
                        </td>
                        <td className="py-2.5 pr-4 font-semibold text-slate-900">
                          {formatINR(f.totalAnnualAmount)}
                        </td>
                        <td className="py-2.5 text-slate-600">
                          {formatINR(f.totalProgrammeAmount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card></section>

          {/* 4. Admissions & Eligibility */}
          <section id="admissions" className="scroll-mt-24"><Card className="p-6">
            <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
              <GraduationCap className="h-5 w-5 text-indigo-600" />
              Admissions &amp; Eligibility
            </h2>
            {eligibilityRules.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500">
                Admission cycle and eligibility details have not been published
                yet.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {eligibilityRules.map((er) => (
                  <div
                    key={er.id}
                    className="rounded-xl border border-slate-200 p-4 text-sm"
                  >
                    <p className="font-semibold text-slate-900">
                      {er.programmeName}
                      {er.admissionMethodName
                        ? ` (${er.admissionMethodName})`
                        : ''}
                    </p>
                    <p className="mt-1 text-xs text-slate-700">
                      {er.ruleDescription}
                    </p>
                    {er.minPercentage && (
                      <p className="mt-1 text-xs font-medium text-indigo-700">
                        Minimum Marks: {er.minPercentage}%
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </Card></section>

          {/* 5. Historical Cutoffs */}
          <section id="cutoffs" className="scroll-mt-24"><Card className="p-6">
            <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
              <TrendingUp className="h-5 w-5 text-indigo-600" />
              Historical Cutoffs
            </h2>
            {historicalCutoffs.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500">
                Historical cutoff records are not available for this
                institution.
              </p>
            ) : (
              <>
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                        <th className="py-2 pr-3">Exam &amp; Session</th>
                        <th className="py-2 pr-3">Programme</th>
                        <th className="py-2 pr-3">Quota &amp; Category</th>
                        <th className="py-2 pr-3">Opening</th>
                        <th className="py-2">Closing</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {historicalCutoffs.map((c) => (
                        <tr key={c.id}>
                          <td className="py-2 pr-3 font-medium">
                            {c.examination?.shortName ||
                              c.examination?.name ||
                              '—'}
                            {c.academicSession?.name
                              ? ` (${c.academicSession.name})`
                              : ''}
                          </td>
                          <td className="py-2 pr-3">{c.programmeName}</td>
                          <td className="py-2 pr-3 text-xs text-slate-600">
                            {[c.quota?.name, c.reservationCategory?.name]
                              .filter(Boolean)
                              .join(' • ') || '—'}
                          </td>
                          <td className="py-2 pr-3">{c.openingRank ?? '—'}</td>
                          <td className="py-2 font-semibold text-indigo-700">
                            {c.closingRank ?? '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                  <span>
                    Historical cutoffs are provided for reference and do not
                    guarantee future admission.
                  </span>
                  <Link
                    href="/cutoffs"
                    className="font-medium text-indigo-600 hover:underline"
                  >
                    Open Cutoffs Explorer →
                  </Link>
                </div>
              </>
            )}
          </Card></section>

          {/* 6. Seats & Intake */}
          <section id="seats" className="scroll-mt-24"><Card className="p-6">
            <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
              <Users className="h-5 w-5 text-indigo-600" />
              Seats &amp; Sanctioned Intake
            </h2>
            {seatMatrices.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500">
                Seat matrix and sanctioned intake records have not been
                published yet.
              </p>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                      <th className="py-2 pr-3">Programme</th>
                      <th className="py-2 pr-3">Session &amp; Cycle</th>
                      <th className="py-2">Sanctioned Intake</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {seatMatrices.map((s) => (
                      <tr key={s.id}>
                        <td className="py-2 pr-3 font-medium">
                          {s.programmeName}
                        </td>
                        <td className="py-2 pr-3 text-xs text-slate-600">
                          {s.academicSession?.name ?? '—'}
                          {s.admissionCycle?.cycleName
                            ? ` • ${s.admissionCycle.cycleName}`
                            : ''}
                        </td>
                        <td className="py-2 font-semibold">
                          {s.totalApprovedSeats}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card></section>

          {/* 7. Accreditation & Rankings */}
          <section id="accreditation" className="scroll-mt-24"><Card className="p-6">
            <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
              <ShieldCheck className="h-5 w-5 text-indigo-600" />
              Accreditation, Approvals &amp; Rankings
            </h2>
            {approvals.length === 0 &&
            recognitions.length === 0 &&
            boardAffiliations.length === 0 &&
            accreditations.length === 0 &&
            rankings.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500">
                Accreditation and ranking records have not been published yet.
              </p>
            ) : (
              <div className="mt-4 flex flex-wrap gap-2">
                {approvals.map((a) => (
                  <Badge key={a.id} variant="success">
                    Approved by {a.authority?.code || a.authority?.name}
                  </Badge>
                ))}
                {recognitions.map((rec) => (
                  <Badge key={rec.id} variant="success">
                    {rec.recognitionType || 'Recognised'} by{' '}
                    {rec.authority?.code || rec.authority?.name}
                  </Badge>
                ))}
                {boardAffiliations.map((ba) => (
                  <Badge key={ba.id} variant="info">
                    Affiliated to {ba.board?.shortName || ba.board?.name || 'Board'}
                    {ba.affiliationCode ? ` (${ba.affiliationCode})` : ''}
                  </Badge>
                ))}
                {accreditations.map((acc) => {
                  const body = acc.accreditingBody ?? acc.accreditationBody ?? 'Accredited';
                  const grade = acc.gradeOrStatus ?? acc.grade;
                  return (
                    <Badge key={acc.id} variant="info">
                      {body}
                      {grade ? ` (${grade})` : ''}
                    </Badge>
                  );
                })}
                {rankings.map((r) => {
                  const agency = r.rankingAgency ?? r.rankingOrganisation ?? 'Ranked';
                  const pos = r.rankPosition ?? r.rankValue;
                  const yr = r.academicYear ?? r.year;
                  return (
                    <Badge key={r.id} variant="info">
                      {agency}
                      {pos ? ` #${pos}` : r.rankBand ? ` (${r.rankBand})` : ''}
                      {yr ? ` (${yr})` : ''}
                    </Badge>
                  );
                })}
              </div>
            )}
          </Card></section>

          {/* 8. Campus Facilities */}
          <section id="facilities" className="scroll-mt-24"><Card className="p-6">
            <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
              <Building2 className="h-5 w-5 text-indigo-600" />
              Campus &amp; Facilities
            </h2>
            {facilities.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500">
                Campus infrastructure and facility details have not been
                published yet.
              </p>
            ) : (
              <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {facilities.map((fac) => {
                  const detailText = fac.details ?? fac.description;
                  return (
                    <div
                      key={fac.id}
                      className="rounded-xl border border-slate-100 bg-slate-50/70 p-3 text-sm"
                    >
                      <p className="font-medium text-slate-900">
                        {fac.facilityName || fac.facilityType || fac.facilityCode || 'Facility'}
                      </p>
                      {detailText && (
                        <p className="mt-0.5 text-xs text-slate-600">
                          {detailText}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </Card></section>

          {/* 9. Placements */}
          <section id="placements" className="scroll-mt-24"><Card className="p-6">
            <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
              <Award className="h-5 w-5 text-indigo-600" />
              Placements &amp; Career Outcomes
            </h2>
            {placementStats.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500">
                Placement statistics are not available or not applicable for
                this institution.
              </p>
            ) : (
              <div className="mt-4 space-y-2.5">
                {placementStats.map((ps) => {
                  const computedPct =
                    ps.placementPercentage ??
                    (ps.eligibleStudents &&
                    ps.eligibleStudents > 0 &&
                    ps.placedStudents !== null &&
                    ps.placedStudents !== undefined
                      ? Math.round((ps.placedStudents / ps.eligibleStudents) * 100)
                      : null);
                  const median = ps.medianCtc ?? ps.medianSalary;
                  return (
                    <div
                      key={ps.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 p-3 text-sm"
                    >
                      <span className="font-medium text-slate-900">
                        {ps.offering?.programme?.name ??
                          ps.programme?.name ??
                          'Overall'}{' '}
                        {ps.academicSession?.name
                          ? `(${ps.academicSession.name})`
                          : ''}
                      </span>
                      <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
                        {computedPct !== null && computedPct !== undefined && (
                          <span>Placed: {computedPct}%</span>
                        )}
                        {ps.placedStudents !== null &&
                          ps.placedStudents !== undefined && (
                            <span>Students Placed: {ps.placedStudents}</span>
                          )}
                        {median && <span>Median CTC: {formatINR(median)}</span>}
                        {ps.highestCtc && (
                          <span>Highest CTC: {formatINR(ps.highestCtc)}</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card></section>

          {/* 10. Contact & Location */}
          <section id="contact" className="scroll-mt-24"><Card className="p-6">
            <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
              <MapPin className="h-5 w-5 text-indigo-600" />
              Contact &amp; Location
            </h2>
            <div className="mt-4 space-y-2.5 text-sm text-slate-700">
              {locationStr && (
                <p className="flex items-start gap-2">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                  <span>
                    {addresses[0]?.addressLine1
                      ? `${addresses[0].addressLine1}, `
                      : ''}
                    {locationStr}
                    {addresses[0]?.pincode ? ` - ${addresses[0].pincode}` : ''}
                  </span>
                </p>
              )}
              {primaryWebsite && (
                <p className="flex items-center gap-2">
                  <Globe className="h-4 w-4 shrink-0 text-slate-400" />
                  <a
                    href={primaryWebsite}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-indigo-600 hover:underline"
                  >
                    {primaryWebsite}
                  </a>
                </p>
              )}
              {contacts[0]?.email && (
                <p className="flex items-center gap-2">
                  <Mail className="h-4 w-4 shrink-0 text-slate-400" />
                  <span>{contacts[0].email}</span>
                </p>
              )}
              {contacts[0]?.phone && (
                <p className="flex items-center gap-2">
                  <Phone className="h-4 w-4 shrink-0 text-slate-400" />
                  <span>{contacts[0].phone}</span>
                </p>
              )}
            </div>
          </Card></section>

          {/* 11. FAQs */}
          <section id="faqs" className="scroll-mt-24"><Card className="p-6">
            <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
              <HelpCircle className="h-5 w-5 text-indigo-600" />
              Frequently Asked Questions
            </h2>
            <p className="mt-3 text-sm text-slate-500">
              Institution-specific FAQs have not been published yet. Refer to
              the verified sections above for courses, fees, and admission
              details.
            </p>
          </Card></section>
        </div>

        {/* Right Column: Sticky At-a-Glance Sidebar */}
        <aside className="space-y-4">
          <Card className="sticky top-20 p-5 space-y-4">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
              At a Glance
            </h3>
            <dl className="space-y-2.5 text-sm">
              <div className="flex justify-between gap-2 border-b border-slate-100 pb-2">
                <dt className="text-slate-500">Type</dt>
                <dd className="text-right font-medium text-slate-900">
                  {instType?.name ?? '—'}
                </dd>
              </div>
              <div className="flex justify-between gap-2 border-b border-slate-100 pb-2">
                <dt className="text-slate-500">Ownership</dt>
                <dd className="text-right font-medium text-slate-900">
                  {ownership?.name ?? '—'}
                </dd>
              </div>
              <div className="flex justify-between gap-2 border-b border-slate-100 pb-2">
                <dt className="text-slate-500">State</dt>
                <dd className="text-right font-medium text-slate-900">
                  {state?.name ?? '—'}
                </dd>
              </div>
              <div className="flex justify-between gap-2 border-b border-slate-100 pb-2">
                <dt className="text-slate-500">Established</dt>
                <dd className="text-right font-medium text-slate-900">
                  {establishedYear ?? '—'}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Programmes</dt>
                <dd className="text-right font-medium text-slate-900">
                  {offerings.length}
                </dd>
              </div>
            </dl>

            <div className="space-y-2 pt-2">
              <Link href="/colleges" className="block">
                <Button variant="outline" className="w-full gap-1.5" size="sm">
                  <ArrowLeft className="h-4 w-4" />
                  Back to Directory
                </Button>
              </Link>
            </div>
          </Card>
        </aside>
      </div>
    </div>
  );
}
