'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowRight,
  Award,
  Bookmark,
  BookOpen,
  Bot,
  Briefcase,
  Building2,
  Compass,
  ExternalLink,
  FileCheck2,
  GitCompare,
  GraduationCap,
  Layers,
  Route,
  Search,
  Sparkles,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { CareerActionPlansPanel } from '@/components/careers/career-action-plans-panel';
import { CareerAssessmentPanel } from '@/components/careers/career-assessment-panel';
import { CareerAssistantPanel } from '@/components/careers/career-assistant-panel';
import { SourceTrustBadge } from '@/components/careers/career-badges';
import { CareerComparisonPanel } from '@/components/careers/career-comparison-panel';
import { CareerRecommendationsPanel } from '@/components/careers/career-recommendations-panel';
import { CareerRoadmapViewer } from '@/components/careers/career-roadmap-viewer';
import { CounselorGuidanceModal } from '@/components/careers/counselor-guidance-modal';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/states';
import { useAuth } from '@/providers/auth-provider';
import {
  careersService,
  type SavedRoadmapItem,
} from '@/services/careers.service';

type CareersTab =
  | 'explore'
  | 'assistant'
  | 'personalised'
  | 'roadmaps'
  | 'compare'
  | 'opportunities';

export default function CareersPage() {
  const { isAuthenticated, user } = useAuth();
  const queryClient = useQueryClient();
  const isStudent = isAuthenticated && user?.role?.toUpperCase() === 'STUDENT';

  const [activeTab, setActiveTab] = useState<CareersTab>('explore');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedStreamId, setSelectedStreamId] = useState('');
  const [selectedLevelId, setSelectedLevelId] = useState('');
  const [selectedEntryId, setSelectedEntryId] = useState('');
  const [page, setPage] = useState(1);

  const [roadmapSeed, setRoadmapSeed] = useState<{
    slug: string;
    title: string;
  }>({ slug: '', title: '' });
  const [counselorModal, setCounselorModal] = useState<{
    open: boolean;
    slug: string;
    title: string;
    roadmapId?: string;
  }>({
    open: false,
    slug: 'general-career-guidance',
    title: 'Career Pathways & Admission Guidance',
  });

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const overviewQuery = useQuery({
    queryKey: ['careers-overview'],
    queryFn: () => careersService.getOverview(),
  });

  const careersQuery = useQuery({
    queryKey: [
      'careers-list',
      debouncedSearch,
      selectedStreamId,
      selectedLevelId,
      selectedEntryId,
      page,
    ],
    queryFn: () =>
      careersService.listCareers({
        search: debouncedSearch || undefined,
        streamId: selectedStreamId || undefined,
        educationLevelId: selectedLevelId || undefined,
        entryQualificationLevelId: selectedEntryId || undefined,
        page,
        limit: 12,
      }),
  });

  const savedCareersQuery = useQuery({
    queryKey: ['student-saved-careers'],
    queryFn: () => careersService.listSavedCareers(),
    enabled: isStudent,
  });

  const saveMutation = useMutation({
    mutationFn: (payload: {
      careerSlug: string;
      careerTitle: string;
      categoryName?: string;
    }) => careersService.saveCareer(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ['student-saved-careers'],
      });
      toast.success('Career saved to your profile.');
    },
    onError: () => toast.error('Sign in as a student to save careers.'),
  });

  const unsaveMutation = useMutation({
    mutationFn: (slugOrId: string) => careersService.unsaveCareer(slugOrId),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ['student-saved-careers'],
      });
      toast.success('Removed from saved careers.');
    },
  });

  const clearFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setSelectedStreamId('');
    setSelectedLevelId('');
    setSelectedEntryId('');
    setPage(1);
  };

  const overview = overviewQuery.data;
  const savedSlugs = new Set(
    (savedCareersQuery.data ?? []).map((s) => s.careerSlug),
  );

  const TABS: Array<{ id: CareersTab; label: string; icon: React.ElementType }> =
    [
      { id: 'explore', label: 'Explore & Search', icon: Compass },
      { id: 'assistant', label: 'AI Career Assistant', icon: Bot },
      {
        id: 'personalised',
        label: 'Recommendations & Assessment',
        icon: Sparkles,
      },
      { id: 'roadmaps', label: 'Roadmaps & Action Plans', icon: Route },
      {
        id: 'compare',
        label: `Compare & Saved (${savedCareersQuery.data?.length ?? 0})`,
        icon: GitCompare,
      },
      {
        id: 'opportunities',
        label: 'Skills, Higher Ed & Portals',
        icon: Briefcase,
      },
    ];

  return (
    <div className="edu-enhanced edu-page-enter mx-auto max-w-[1440px] px-4 lg:px-8 py-6 space-y-6">
      {/* Premium Careers Hero */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-700 via-indigo-600 to-teal-700 p-6 sm:p-8 text-white shadow-xl">
        <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2.5 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-white/15 border border-white/20">
              <Sparkles className="h-3.5 w-3.5 text-amber-300" />
              Career Pathways &amp; Opportunities • India
            </span>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Discover your future. Build the right career path.
            </h1>
            <p className="text-xs sm:text-sm text-indigo-100/95 leading-relaxed">
              Explore careers, discover suitable educational pathways, develop
              relevant skills and receive personalised AI-powered guidance.
            </p>
          </div>

          <div className="w-full lg:w-[440px] space-y-2.5">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setActiveTab('explore');
              }}
              className="flex items-center gap-2 bg-white rounded-xl p-1.5 shadow-sm"
            >
              <Search className="h-4 w-4 text-slate-400 ml-2 shrink-0" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search careers, e.g. careers without maths, B.Com..."
                className="flex-1 bg-transparent text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none px-1"
              />
              <Button type="submit" size="sm">
                Explore
              </Button>
            </form>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveTab('assistant')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-xs font-semibold transition-colors"
              >
                <Bot className="h-3.5 w-3.5" />
                AI Career Guidance
              </button>
              <button
                type="button"
                onClick={() =>
                  setCounselorModal({
                    open: true,
                    slug: 'general-career-guidance',
                    title: 'Personalised Career & Admission Counselling',
                  })
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-500/25 hover:bg-teal-500/35 border border-white/20 text-xs font-semibold transition-colors"
              >
                <UserCheck className="h-3.5 w-3.5" />
                Expert Counselling
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Navigation Tabs */}
      <nav
        aria-label="Career intelligence sections"
        className="flex items-center gap-2 overflow-x-auto pb-1"
      >
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap border transition-all cursor-pointer ${
                active
                  ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                  : 'bg-white text-slate-700 border-[var(--color-border)] hover:border-indigo-300 hover:bg-indigo-50/40'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
            </button>
          );
        })}
      </nav>

      {/* TAB 1: EXPLORE & SEARCH */}
      {activeTab === 'explore' && (
        <div className="space-y-6">
          {/* Explore by Education Stage */}
          {overview && (
            <Card className="p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-[var(--color-text)] flex items-center gap-2">
                  <GraduationCap className="h-4 w-4 text-indigo-600" />
                  Explore by Educational Qualification
                </h2>
                {selectedEntryId && (
                  <button
                    type="button"
                    onClick={() => setSelectedEntryId('')}
                    className="text-xs font-semibold text-indigo-600 hover:underline"
                  >
                    Clear stage
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {overview.entryQualificationLevels.map((lvl) => {
                  const active = selectedEntryId === lvl.id;
                  return (
                    <button
                      key={lvl.id}
                      type="button"
                      onClick={() =>
                        setSelectedEntryId(active ? '' : lvl.id)
                      }
                      className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                        active
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-[var(--color-bg)] text-slate-700 border-[var(--color-border)] hover:border-indigo-300'
                      }`}
                    >
                      {lvl.name}
                    </button>
                  );
                })}
              </div>
            </Card>
          )}

          {/* Filters + Results */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <Card className="lg:col-span-3 p-4 space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Dynamic Filters
                </p>
                {(debouncedSearch ||
                  selectedStreamId ||
                  selectedLevelId ||
                  selectedEntryId) && (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline"
                  >
                    <X className="h-3 w-3" />
                    Reset
                  </button>
                )}
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Academic Stream ({overview?.streams.length ?? 0})
                  </label>
                  <select
                    value={selectedStreamId}
                    onChange={(e) => {
                      setSelectedStreamId(e.target.value);
                      setPage(1);
                    }}
                    className="w-full h-9 rounded-lg border border-[var(--color-border)] bg-white px-2.5 text-xs"
                  >
                    <option value="">All Streams</option>
                    {overview?.streams.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Education Level ({overview?.educationLevels.length ?? 0})
                  </label>
                  <select
                    value={selectedLevelId}
                    onChange={(e) => {
                      setSelectedLevelId(e.target.value);
                      setPage(1);
                    }}
                    className="w-full h-9 rounded-lg border border-[var(--color-border)] bg-white px-2.5 text-xs"
                  >
                    <option value="">All Levels</option>
                    {overview?.educationLevels.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </Card>

            <div className="lg:col-span-9 space-y-4">
              {careersQuery.isLoading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Skeleton className="h-36 rounded-2xl" />
                  <Skeleton className="h-36 rounded-2xl" />
                </div>
              ) : careersQuery.isError ? (
                <Card className="p-6 text-center space-y-2">
                  <p className="text-sm font-semibold text-red-600">
                    Could not load career directory.
                  </p>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => void careersQuery.refetch()}
                  >
                    Retry
                  </Button>
                </Card>
              ) : (
                <>
                  <div className="flex items-center justify-between text-xs text-[var(--color-text-secondary)]">
                    <span>
                      {careersQuery.data?.total ?? 0} verified career records
                      found
                    </span>
                  </div>

                  {(careersQuery.data?.items.length ?? 0) > 0 && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {careersQuery.data?.items.map((role) => (
                        <Card
                          key={role.id}
                          className="p-4 flex flex-col justify-between gap-3 hover:border-indigo-300 transition-colors"
                        >
                          <div className="space-y-2">
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <SourceTrustBadge isVerifiedRecord={true} />
                                <h3 className="text-sm font-bold text-slate-900 mt-1.5">
                                  {role.title}
                                </h3>
                                <p className="text-[11px] text-indigo-600 font-medium">
                                  {role.category.name}
                                </p>
                              </div>
                              {isStudent && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    savedSlugs.has(role.slug)
                                      ? unsaveMutation.mutate(role.slug)
                                      : saveMutation.mutate({
                                          careerSlug: role.slug,
                                          careerTitle: role.title,
                                          categoryName: role.category.name,
                                        })
                                  }
                                  className={`p-1.5 rounded-lg border ${
                                    savedSlugs.has(role.slug)
                                      ? 'bg-indigo-50 border-indigo-300 text-indigo-700'
                                      : 'border-[var(--color-border)] text-slate-400 hover:text-indigo-600'
                                  }`}
                                  title="Save career"
                                >
                                  <Bookmark className="h-4 w-4" />
                                </button>
                              )}
                            </div>
                            {role.summary && (
                              <p className="text-xs text-slate-600 line-clamp-2">
                                {role.summary}
                              </p>
                            )}
                          </div>
                          <Link
                            href={`/careers/${encodeURIComponent(role.slug)}`}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline"
                          >
                            View Career Profile &amp; Roadmap
                            <ArrowRight className="h-3.5 w-3.5" />
                          </Link>
                        </Card>
                      ))}
                    </div>
                  )}

                  {/* AI Search Intent Matches when DB has 0 verified records */}
                  {careersQuery.data?.aiSearchIntent &&
                    careersQuery.data.aiSearchIntent.suggestedRoles.length >
                      0 && (
                      <Card className="p-5 space-y-3 border-indigo-200 bg-indigo-50/40">
                        <div className="flex items-center justify-between flex-wrap gap-2">
                          <div className="flex items-center gap-2">
                            <Sparkles className="h-4 w-4 text-indigo-600" />
                            <h3 className="text-sm font-bold text-slate-900">
                              AI-Interpreted Career Matches for &ldquo;
                              {debouncedSearch}&rdquo;
                            </h3>
                          </div>
                          <SourceTrustBadge isVerifiedRecord={false} />
                        </div>
                        <p className="text-xs text-slate-600">
                          {careersQuery.data.aiSearchIntent.interpretedIntent}
                        </p>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {careersQuery.data.aiSearchIntent.suggestedRoles.map(
                            (sr) => (
                              <div
                                key={sr.slug}
                                className="rounded-xl border border-indigo-200/80 bg-white p-3.5 space-y-2"
                              >
                                <span className="text-[11px] font-semibold text-indigo-600">
                                  {sr.stream}
                                </span>
                                <h4 className="text-sm font-bold text-slate-900">
                                  {sr.title}
                                </h4>
                                <p className="text-xs text-slate-600">
                                  {sr.summary}
                                </p>
                                <Link
                                  href={`/careers/${encodeURIComponent(sr.slug)}?title=${encodeURIComponent(sr.title)}`}
                                  className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline"
                                >
                                  Explore AI Profile &amp; Roadmap
                                  <ArrowRight className="h-3.5 w-3.5" />
                                </Link>
                              </div>
                            ),
                          )}
                        </div>
                      </Card>
                    )}

                  {(careersQuery.data?.items.length ?? 0) === 0 &&
                    !careersQuery.data?.aiSearchIntent && (
                      <Card className="p-6 text-center space-y-3">
                        <Compass className="h-8 w-8 text-indigo-500 mx-auto" />
                        <h3 className="text-sm font-bold text-slate-900">
                          No verified career records match this filter yet
                        </h3>
                        <p className="text-xs text-slate-600 max-w-lg mx-auto">
                          Verified career master records are published after
                          official dataset review. In the meantime, search any
                          career title above (e.g. &ldquo;Software Engineer&rdquo;,
                          &ldquo;Doctor&rdquo;, &ldquo;Chartered Accountant&rdquo;),
                          browse the 21 Indian academic streams below, or ask our
                          Gemini AI Career Assistant.
                        </p>
                        <div className="flex flex-wrap justify-center gap-2">
                          <Button
                            size="sm"
                            onClick={() => setActiveTab('assistant')}
                          >
                            <Bot className="h-3.5 w-3.5" />
                            Ask AI Career Assistant
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setActiveTab('personalised')}
                          >
                            <Sparkles className="h-3.5 w-3.5" />
                            Get Personalised Recommendations
                          </Button>
                        </div>
                      </Card>
                    )}
                </>
              )}
            </div>
          </div>

          {/* Explore by Academic Stream */}
          {overview && overview.streams.length > 0 && (
            <Card className="p-5 space-y-3">
              <h2 className="text-sm font-bold text-[var(--color-text)] flex items-center gap-2">
                <Layers className="h-4 w-4 text-teal-600" />
                Explore by Academic Stream ({overview.streams.length} Verified
                Indian Streams)
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5">
                {overview.streams.map((st) => (
                  <Link
                    key={st.id}
                    href={`/courses?streamId=${encodeURIComponent(st.id)}`}
                    className="group rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] hover:bg-white hover:border-indigo-300 px-3.5 py-2.5 flex items-center justify-between gap-2 transition-colors"
                  >
                    <span className="text-xs font-semibold text-slate-800 group-hover:text-indigo-700 truncate">
                      {st.name}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 text-slate-400 group-hover:text-indigo-600 shrink-0" />
                  </Link>
                ))}
              </div>
            </Card>
          )}
        </div>
      )}

      {/* TAB 2: AI CAREER ASSISTANT */}
      {activeTab === 'assistant' && <CareerAssistantPanel />}

      {/* TAB 3: PERSONALISED RECOMMENDATIONS & ASSESSMENT */}
      {activeTab === 'personalised' && (
        <div className="space-y-6">
          <CareerRecommendationsPanel
            onSelectRoadmapCareer={(slug, title) => {
              setRoadmapSeed({ slug, title });
              setActiveTab('roadmaps');
            }}
          />
          <CareerAssessmentPanel />
        </div>
      )}

      {/* TAB 4: ROADMAPS & ACTION PLANS */}
      {activeTab === 'roadmaps' && (
        <div className="space-y-6">
          <CareerRoadmapViewer
            initialSlug={roadmapSeed.slug}
            initialTitle={roadmapSeed.title}
            onDiscussCounselor={(rm: SavedRoadmapItem) =>
              setCounselorModal({
                open: true,
                slug: rm.careerSlug,
                title: rm.careerTitle,
                roadmapId: rm.id,
              })
            }
          />
          <CareerActionPlansPanel />
        </div>
      )}

      {/* TAB 5: COMPARE & SAVED CAREERS */}
      {activeTab === 'compare' && (
        <div className="space-y-6">
          <CareerComparisonPanel />

          <Card className="p-5 sm:p-6 space-y-4">
            <h3 className="text-base font-bold text-[var(--color-text)] flex items-center gap-2">
              <Bookmark className="h-4 w-4 text-indigo-600" />
              Saved Careers ({savedCareersQuery.data?.length ?? 0})
            </h3>
            {!isStudent ? (
              <p className="text-xs text-[var(--color-text-secondary)]">
                Sign in as a student to save and manage preferred careers across
                devices.
              </p>
            ) : (savedCareersQuery.data?.length ?? 0) === 0 ? (
              <p className="text-xs text-[var(--color-text-secondary)]">
                You have not saved any careers yet. Save careers from Search,
                Recommendations, or Career Profiles.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {savedCareersQuery.data?.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-3.5 flex items-start justify-between gap-2"
                  >
                    <div className="min-w-0 space-y-1">
                      <SourceTrustBadge
                        isVerifiedRecord={item.isVerifiedRecord}
                      />
                      <Link
                        href={`/careers/${encodeURIComponent(item.careerSlug)}?title=${encodeURIComponent(item.careerTitle)}`}
                        className="block text-sm font-bold text-slate-900 hover:text-indigo-700 truncate pt-1"
                      >
                        {item.careerTitle}
                      </Link>
                      {item.categoryName && (
                        <p className="text-[11px] text-slate-500">
                          {item.categoryName}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      aria-label="Remove saved career"
                      onClick={() => unsaveMutation.mutate(item.careerSlug)}
                      className="p-1.5 text-slate-400 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      {/* TAB 6: SKILLS, HIGHER ED, OPPORTUNITIES & COUNSELLING */}
      {activeTab === 'opportunities' && (
        <div className="space-y-6">
          {/* Higher Education Pathways */}
          <Card className="p-5 sm:p-6 space-y-4">
            <h3 className="text-base font-bold text-[var(--color-text)]">
              Higher Education &amp; Institutional Discovery
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Link
                href="/courses"
                className="rounded-xl border border-[var(--color-border)] p-4 hover:border-indigo-300 flex items-center gap-3"
              >
                <BookOpen className="h-5 w-5 text-indigo-600 shrink-0" />
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    Academic Programmes
                  </p>
                  <p className="text-xs text-slate-500">
                    {overview?.counts.programmes ?? 0} active courses
                  </p>
                </div>
              </Link>
              <Link
                href="/colleges"
                className="rounded-xl border border-[var(--color-border)] p-4 hover:border-indigo-300 flex items-center gap-3"
              >
                <Building2 className="h-5 w-5 text-teal-600 shrink-0" />
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    Verified Colleges
                  </p>
                  <p className="text-xs text-slate-500">
                    {overview?.counts.institutions ?? 0} institutions
                  </p>
                </div>
              </Link>
              <Link
                href="/exams"
                className="rounded-xl border border-[var(--color-border)] p-4 hover:border-indigo-300 flex items-center gap-3"
              >
                <FileCheck2 className="h-5 w-5 text-emerald-600 shrink-0" />
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    Entrance Examinations
                  </p>
                  <p className="text-xs text-slate-500">
                    {overview?.counts.examinations ?? 0} published exams
                  </p>
                </div>
              </Link>
            </div>
          </Card>

          {/* Verified Skills & Certifications */}
          <Card className="p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h3 className="text-base font-bold text-[var(--color-text)] flex items-center gap-2">
                <Award className="h-4 w-4 text-amber-600" />
                Skills &amp; Professional Certifications
              </h3>
              <SourceTrustBadge isVerifiedRecord={true} />
            </div>
            {(overview?.certifications.length ?? 0) === 0 &&
            (overview?.skills.length ?? 0) === 0 ? (
              <p className="text-xs text-[var(--color-text-secondary)]">
                Verified skill and certification records will appear here as
                official NQR / Skill India / regulator datasets are published.
                Use the official portals below for verified credentials.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {overview?.certifications.map((cert) => (
                  <div
                    key={cert.id}
                    className="rounded-xl border border-[var(--color-border)] p-3.5 space-y-1"
                  >
                    <p className="text-sm font-bold text-slate-900">
                      {cert.name}
                    </p>
                    <p className="text-xs text-slate-600">
                      Issuing Body: {cert.issuingBody}
                    </p>
                    {cert.officialUrl && (
                      <a
                        href={cert.officialUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline"
                      >
                        Official Website
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* Official Indian Career, Skill & Apprenticeship Portals */}
          <Card className="p-5 sm:p-6 space-y-4">
            <div>
              <h3 className="text-base font-bold text-[var(--color-text)]">
                Verified Official Indian Career &amp; Opportunity Portals
              </h3>
              <p className="text-xs text-[var(--color-text-secondary)] mt-0.5">
                Access government-backed portals for apprenticeships, skills,
                fellowships, and regulatory verification.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {overview?.officialPortals.map((portal) => (
                <a
                  key={portal.id}
                  href={portal.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] hover:bg-white hover:border-indigo-300 p-4 flex items-start justify-between gap-3 transition-colors"
                >
                  <div className="space-y-1">
                    <p className="text-sm font-bold text-slate-900 group-hover:text-indigo-700">
                      {portal.name}
                    </p>
                    <p className="text-xs text-slate-600">
                      {portal.description}
                    </p>
                  </div>
                  <ExternalLink className="h-4 w-4 text-slate-400 group-hover:text-indigo-600 shrink-0 mt-0.5" />
                </a>
              ))}
            </div>
          </Card>

          {/* Expert Career Counselling */}
          <Card className="p-5 sm:p-6 bg-gradient-to-r from-indigo-50 to-teal-50 border-indigo-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <h3 className="text-base font-bold text-slate-900">
                Need Personalised Career &amp; Admission Counselling?
              </h3>
              <p className="text-xs text-slate-600 max-w-xl">
                Connect with your assigned EducareUs counsellor to discuss your
                career roadmap, entrance exam strategy, and college shortlisting.
              </p>
            </div>
            <Button
              onClick={() =>
                setCounselorModal({
                  open: true,
                  slug: 'general-career-guidance',
                  title: 'Personalised Career & Admission Counselling',
                })
              }
            >
              <UserCheck className="h-4 w-4" />
              Request Expert Guidance
            </Button>
          </Card>
        </div>
      )}

      <CounselorGuidanceModal
        open={counselorModal.open}
        onClose={() => setCounselorModal((m) => ({ ...m, open: false }))}
        careerSlug={counselorModal.slug}
        careerTitle={counselorModal.title}
        shareRoadmapId={counselorModal.roadmapId}
      />
    </div>
  );
}
