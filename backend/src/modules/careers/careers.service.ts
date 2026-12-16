import { HttpStatus, Injectable } from '@nestjs/common';
import { AppException, ErrorCode } from '../../common';
import {
  CareerActionTaskStatus,
  Prisma,
  PublicationStatus,
} from '../../generated/prisma/client';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { StudentsService } from '../students/students.service';
import { CareersAiService } from './careers-ai.service';
import { VERIFIED_INDIAN_PORTALS } from './careers-portals.constants';
import {
  CareerAiGuidanceDto,
  CareerAssessmentDto,
  CareerRecommendationsDto,
  CareerRoadmapDto,
  CompareCareersDto,
  CreateActionPlanDto,
  ListCareersQueryDto,
  RequestCounselorGuidanceDto,
  SaveCareerDto,
  UpdateActionTaskDto,
} from './dto/careers.dto';

function slugToTitle(slug: string): string {
  return slug
    .split('-')
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

@Injectable()
export class CareersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly careersAi: CareersAiService,
    private readonly studentsService: StudentsService,
  ) {}

  // =========================================================================
  // PUBLIC DISCOVERY & REFERENCE DATA
  // =========================================================================

  async getOverview() {
    const [
      categories,
      streams,
      educationLevels,
      entryQualificationLevels,
      skillsCount,
      certificationsCount,
      careersCount,
      programmesCount,
      examinationsCount,
      institutionsCount,
      universitiesCount,
      internshipsCount,
      skills,
      certifications,
      internships,
    ] = await Promise.all([
      this.prisma.careerCategory.findMany({
        where: { isActive: true },
        orderBy: { name: 'asc' },
        select: {
          id: true,
          code: true,
          name: true,
          slug: true,
          description: true,
          _count: { select: { careerRoles: true } },
        },
      }),
      this.prisma.stream.findMany({
        where: { isActive: true },
        orderBy: { name: 'asc' },
        select: { id: true, code: true, name: true, slug: true },
      }),
      this.prisma.educationLevel.findMany({
        where: { isActive: true },
        orderBy: { name: 'asc' },
        select: { id: true, code: true, name: true },
      }),
      this.prisma.entryQualificationLevel.findMany({
        where: { isActive: true },
        orderBy: { name: 'asc' },
        select: { id: true, code: true, name: true },
      }),
      this.prisma.skill.count({ where: { isActive: true } }),
      this.prisma.professionalCertification.count({
        where: { isActive: true },
      }),
      this.prisma.careerRole.count({ where: { isActive: true } }),
      this.prisma.programme.count({ where: { isActive: true } }),
      this.prisma.examination.count({
        where: { publicationStatus: PublicationStatus.PUBLISHED },
      }),
      this.prisma.educationalInstitution.count({
        where: { publicationStatus: PublicationStatus.PUBLISHED },
      }),
      this.prisma.university.count({
        where: { publicationStatus: PublicationStatus.PUBLISHED },
      }),
      this.prisma.internshipOpportunity.count(),
      this.prisma.skill.findMany({
        where: { isActive: true },
        take: 24,
        orderBy: { name: 'asc' },
        select: {
          id: true,
          code: true,
          name: true,
          slug: true,
          skillType: true,
        },
      }),
      this.prisma.professionalCertification.findMany({
        where: { isActive: true },
        take: 24,
        orderBy: { name: 'asc' },
        select: {
          id: true,
          code: true,
          name: true,
          shortName: true,
          issuingBody: true,
          officialUrl: true,
          description: true,
        },
      }),
      this.prisma.internshipOpportunity.findMany({
        take: 12,
        orderBy: { createdAt: 'desc' },
        include: {
          institution: { select: { canonicalName: true, slug: true } },
          programme: { select: { name: true, slug: true } },
        },
      }),
    ]);

    return {
      counts: {
        careers: careersCount,
        categories: categories.length,
        streams: streams.length,
        educationLevels: educationLevels.length,
        entryQualificationLevels: entryQualificationLevels.length,
        skills: skillsCount,
        certifications: certificationsCount,
        programmes: programmesCount,
        examinations: examinationsCount,
        institutions: institutionsCount,
        universities: universitiesCount,
        internships: internshipsCount,
      },
      categories,
      streams,
      educationLevels,
      entryQualificationLevels,
      skills,
      certifications,
      internships,
      officialPortals: VERIFIED_INDIAN_PORTALS,
    };
  }

  async listCareers(query: ListCareersQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 12;
    const skip = (page - 1) * limit;
    const search = query.search?.trim();

    const where: Prisma.CareerRoleWhereInput = {
      isActive: true,
      ...(query.categoryId ? { categoryId: query.categoryId } : {}),
      ...(search
        ? {
            OR: [
              { title: { contains: search, mode: 'insensitive' } },
              { summary: { contains: search, mode: 'insensitive' } },
              {
                category: {
                  name: { contains: search, mode: 'insensitive' },
                },
              },
            ],
          }
        : {}),
      ...(query.streamId || query.educationLevelId || query.skillId
        ? {
            programmeMappings: {
              some: {
                programme: {
                  ...(query.streamId ? { streamId: query.streamId } : {}),
                  ...(query.educationLevelId
                    ? { educationLevelId: query.educationLevelId }
                    : {}),
                  ...(query.skillId
                    ? { skillMappings: { some: { skillId: query.skillId } } }
                    : {}),
                },
              },
            },
          }
        : {}),
      ...(query.entryQualificationLevelId
        ? {
            pathways: {
              some: {
                entryQualificationLevelId: query.entryQualificationLevelId,
              },
            },
          }
        : {}),
    };

    const [total, items] = await Promise.all([
      this.prisma.careerRole.count({ where }),
      this.prisma.careerRole.findMany({
        where,
        skip,
        take: limit,
        orderBy: { title: 'asc' },
        include: {
          category: { select: { id: true, name: true, slug: true } },
          pathways: {
            take: 3,
            include: {
              entryQualificationLevel: { select: { id: true, name: true } },
            },
          },
          programmeMappings: {
            take: 4,
            include: {
              programme: {
                select: {
                  id: true,
                  name: true,
                  slug: true,
                  stream: { select: { id: true, name: true, slug: true } },
                },
              },
            },
          },
        },
      }),
    ]);

    let aiSearchIntent: {
      interpretedIntent: string;
      keywords: string[];
      suggestedStreams: string[];
      suggestedRoles: Array<{
        title: string;
        slug: string;
        stream: string;
        summary: string;
      }>;
      aiStatus: string;
    } | null = null;

    if (search && search.length >= 3 && items.length === 0) {
      const streams = await this.prisma.stream.findMany({
        where: { isActive: true },
        select: { name: true },
      });
      const intentRes = await this.careersAi.interpretSearchIntent({
        query: search,
        availableStreams: streams.map((s) => s.name),
      });
      aiSearchIntent = {
        ...intentRes.data,
        aiStatus: intentRes.meta.aiStatus,
      };
    }

    return {
      items: items.map((role) => ({
        ...role,
        isVerifiedRecord: true,
      })),
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
      aiSearchIntent,
    };
  }

  async getCareerBySlug(slug: string, titleHint?: string) {
    const cleanSlug = slug.trim().toLowerCase();
    const role = await this.prisma.careerRole.findUnique({
      where: { slug: cleanSlug },
      include: {
        category: true,
        pathways: {
          include: {
            entryQualificationLevel: true,
          },
        },
        programmeMappings: {
          include: {
            programme: {
              include: {
                stream: true,
                educationLevel: true,
                skillMappings: { include: { skill: true } },
                examMappings: {
                  include: {
                    examination: {
                      select: {
                        id: true,
                        name: true,
                        slug: true,
                        code: true,
                        publicationStatus: true,
                      },
                    },
                  },
                },
                offerings: {
                  take: 6,
                  include: {
                    institution: {
                      select: {
                        id: true,
                        canonicalName: true,
                        slug: true,
                        publicationStatus: true,
                        state: { select: { name: true } },
                        parentUniversity: {
                          select: { id: true, name: true, slug: true },
                        },
                      },
                    },
                  },
                },
                internships: { take: 6 },
              },
            },
          },
        },
      },
    });

    if (role) {
      const relatedProgrammes = role.programmeMappings.map((pm) => ({
        id: pm.programme.id,
        name: pm.programme.name,
        slug: pm.programme.slug,
        code: pm.programme.code,
        stream: pm.programme.stream?.name ?? null,
        educationLevel: pm.programme.educationLevel?.name ?? null,
        relevanceLevel: pm.relevanceLevel,
      }));

      const skillsMap = new Map<
        string,
        {
          id: string;
          name: string;
          slug: string;
          skillType: string;
          isCore: boolean;
        }
      >();
      const examsMap = new Map<
        string,
        { id: string; name: string; slug: string; code: string }
      >();
      const institutionsMap = new Map<
        string,
        {
          id: string;
          canonicalName: string;
          slug: string;
          state: string | null;
          university: { id: string; name: string; slug: string } | null;
        }
      >();

      for (const pm of role.programmeMappings) {
        for (const sm of pm.programme.skillMappings) {
          skillsMap.set(sm.skill.id, {
            id: sm.skill.id,
            name: sm.skill.name,
            slug: sm.skill.slug,
            skillType: sm.skill.skillType,
            isCore: sm.isCore,
          });
        }
        for (const em of pm.programme.examMappings) {
          if (
            em.examination.publicationStatus === PublicationStatus.PUBLISHED
          ) {
            examsMap.set(em.examination.id, {
              id: em.examination.id,
              name: em.examination.name,
              slug: em.examination.slug,
              code: em.examination.code,
            });
          }
        }
        for (const off of pm.programme.offerings) {
          if (
            off.institution.publicationStatus === PublicationStatus.PUBLISHED
          ) {
            institutionsMap.set(off.institution.id, {
              id: off.institution.id,
              canonicalName: off.institution.canonicalName,
              slug: off.institution.slug,
              state: off.institution.state?.name ?? null,
              university: off.institution.parentUniversity ?? null,
            });
          }
        }
      }

      return {
        isVerifiedRecord: true,
        isAiExploratory: false,
        career: {
          id: role.id,
          slug: role.slug,
          title: role.title,
          summary: role.summary,
          category: role.category,
          pathways: role.pathways,
        },
        relatedProgrammes,
        relatedExaminations: Array.from(examsMap.values()),
        relatedInstitutions: Array.from(institutionsMap.values()),
        skills: Array.from(skillsMap.values()),
        certifications: [],
        officialPortals: VERIFIED_INDIAN_PORTALS,
        aiExploratoryProfile: null,
      };
    }

    // No verified CareerRole in PostgreSQL: provide AI-generated exploratory profile
    // while strictly cross-referencing real PostgreSQL programmes/exams/institutions!
    const displayTitle = titleHint?.trim() || slugToTitle(cleanSlug);
    const words = displayTitle
      .split(/\s+/)
      .filter((w) => w.length >= 3)
      .slice(0, 3);

    const [aiRes, matchedProgrammes, matchedExams, matchedInstitutions] =
      await Promise.all([
        this.careersAi.exploreCareerProfile({
          slug: cleanSlug,
          titleHint: displayTitle,
        }),
        words.length > 0
          ? this.prisma.programme.findMany({
              where: {
                isActive: true,
                OR: words.map((w) => ({
                  name: { contains: w, mode: 'insensitive' },
                })),
              },
              take: 6,
              select: {
                id: true,
                name: true,
                slug: true,
                code: true,
                stream: { select: { name: true } },
                educationLevel: { select: { name: true } },
              },
            })
          : Promise.resolve(
              [] as Array<{
                id: string;
                name: string;
                slug: string;
                code: string;
                stream: { name: string } | null;
                educationLevel: { name: string } | null;
              }>,
            ),
        words.length > 0
          ? this.prisma.examination.findMany({
              where: {
                publicationStatus: PublicationStatus.PUBLISHED,
                OR: words.map((w) => ({
                  name: { contains: w, mode: 'insensitive' },
                })),
              },
              take: 6,
              select: { id: true, name: true, slug: true, code: true },
            })
          : Promise.resolve(
              [] as Array<{
                id: string;
                name: string;
                slug: string;
                code: string;
              }>,
            ),
        this.prisma.educationalInstitution.findMany({
          where: { publicationStatus: PublicationStatus.PUBLISHED },
          take: 4,
          select: {
            id: true,
            canonicalName: true,
            slug: true,
            state: { select: { name: true } },
            parentUniversity: {
              select: { id: true, name: true, slug: true },
            },
          },
        }),
      ]);

    return {
      isVerifiedRecord: false,
      isAiExploratory: true,
      aiMeta: aiRes.meta,
      career: {
        id: null,
        slug: cleanSlug,
        title: aiRes.data.careerTitle || displayTitle,
        summary: aiRes.data.overview,
        category: { name: aiRes.data.categoryName },
        pathways: [],
      },
      relatedProgrammes: matchedProgrammes.map((p) => ({
        id: p.id,
        name: p.name,
        slug: p.slug,
        code: p.code,
        stream: p.stream?.name ?? null,
        educationLevel: p.educationLevel?.name ?? null,
        relevanceLevel: 'MATCHED',
      })),
      relatedExaminations: matchedExams,
      relatedInstitutions: matchedInstitutions.map((inst) => ({
        id: inst.id,
        canonicalName: inst.canonicalName,
        slug: inst.slug,
        state: inst.state?.name ?? null,
        university: inst.parentUniversity ?? null,
      })),
      skills: [],
      certifications: [],
      officialPortals: VERIFIED_INDIAN_PORTALS,
      aiExploratoryProfile: aiRes.data,
    };
  }

  async getCareerRoadmapPublic(slug: string, currentStage = 'Class 12 / PUC') {
    const cleanSlug = slug.trim().toLowerCase();
    const role = await this.prisma.careerRole.findUnique({
      where: { slug: cleanSlug },
      select: { id: true, title: true, slug: true },
    });
    const title = role?.title ?? slugToTitle(cleanSlug);
    const res = await this.careersAi.generateRoadmap({
      careerSlug: cleanSlug,
      careerTitle: title,
      currentStage,
    });
    return {
      isVerifiedRecord: Boolean(role),
      careerSlug: cleanSlug,
      careerTitle: title,
      roadmap: res.data,
      aiMeta: res.meta,
    };
  }

  async getCareerProgrammes(slug: string) {
    const details = await this.getCareerBySlug(slug);
    return {
      careerSlug: slug,
      isVerifiedRecord: details.isVerifiedRecord,
      programmes: details.relatedProgrammes,
    };
  }

  async getCareerSkillsAndCertifications(slug: string) {
    const [details, allSkills, allCerts] = await Promise.all([
      this.getCareerBySlug(slug),
      this.prisma.skill.findMany({ where: { isActive: true }, take: 30 }),
      this.prisma.professionalCertification.findMany({
        where: { isActive: true },
        take: 30,
      }),
    ]);

    return {
      careerSlug: slug,
      isVerifiedRecord: details.isVerifiedRecord,
      verifiedSkills: details.skills.length > 0 ? details.skills : allSkills,
      verifiedCertifications: allCerts,
      aiSuggestedSkills: details.aiExploratoryProfile?.requiredSkills ?? [],
      aiSuggestedCertifications:
        details.aiExploratoryProfile?.professionalCertifications ?? [],
      officialPortals: VERIFIED_INDIAN_PORTALS.filter(
        (p) =>
          p.category === 'SKILLS_QUALIFICATIONS' || p.category === 'REGULATOR',
      ),
    };
  }

  async getCareerOpportunities(slug: string) {
    const internships = await this.prisma.internshipOpportunity.findMany({
      take: 20,
      orderBy: { createdAt: 'desc' },
      include: {
        institution: { select: { canonicalName: true, slug: true } },
        programme: { select: { name: true, slug: true } },
      },
    });

    return {
      careerSlug: slug,
      verifiedInternships: internships,
      officialPortals: VERIFIED_INDIAN_PORTALS,
      notice:
        internships.length === 0
          ? 'No live vacancy records are stored in the verified database yet. Use the official Government of India and statutory portals below for verified apprenticeships, fellowships, and opportunities.'
          : null,
    };
  }

  async compareCareers(dto: CompareCareersDto, userId?: string) {
    const uniqueSlugs = Array.from(
      new Set(dto.careerSlugs.map((s) => s.trim().toLowerCase())),
    ).slice(0, 3);

    if (uniqueSlugs.length < 2) {
      throw new AppException('Select at least 2 distinct careers to compare.', {
        statusCode: HttpStatus.BAD_REQUEST,
        code: ErrorCode.BAD_REQUEST,
      });
    }

    const dbRoles = await this.prisma.careerRole.findMany({
      where: { slug: { in: uniqueSlugs } },
      include: {
        category: true,
        pathways: { include: { entryQualificationLevel: true } },
        programmeMappings: {
          include: { programme: { select: { name: true, slug: true } } },
        },
      },
    });

    const roleBySlug = new Map(dbRoles.map((r) => [r.slug, r]));
    const careersInput = uniqueSlugs.map((slug, idx) => {
      const db = roleBySlug.get(slug);
      const titleHint = dto.careerTitles?.[idx];
      return {
        slug,
        title: db?.title ?? titleHint ?? slugToTitle(slug),
        dbRecord: db ?? null,
      };
    });

    const studentContext = userId
      ? await this.buildStudentContext(userId).catch(() => undefined)
      : undefined;

    const aiRes = await this.careersAi.compareCareers({
      userId,
      careers: careersInput,
      studentContext,
    });

    return {
      careersCompared: careersInput.map((c) => ({
        slug: c.slug,
        title: c.title,
        isVerifiedRecord: Boolean(c.dbRecord),
      })),
      comparison: aiRes.data,
      aiMeta: aiRes.meta,
    };
  }

  // =========================================================================
  // STUDENT-SCOPED AI & PERSISTENCE
  // =========================================================================

  private async getStudentProfileOrThrow(userId: string) {
    const profile = await this.prisma.studentProfile.findUnique({
      where: { userId },
      include: {
        currentEducationLevel: { select: { id: true, name: true, code: true } },
        highestQualification: { select: { id: true, name: true, code: true } },
        currentStream: { select: { id: true, name: true, code: true } },
        state: { select: { id: true, name: true } },
        educationHistories: {
          include: {
            educationLevel: { select: { name: true } },
            stream: { select: { name: true } },
          },
          take: 5,
        },
        examinationRecords: {
          include: {
            examination: { select: { name: true, code: true } },
          },
          take: 5,
        },
        educationPreference: {
          include: {
            desiredEducationLevel: { select: { name: true } },
            preferredStreams: {
              include: { stream: { select: { name: true } } },
            },
            preferredStates: { include: { state: { select: { name: true } } } },
          },
        },
      },
    });

    if (!profile) {
      throw new AppException('Student profile not found.', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }
    return profile;
  }

  private async buildStudentContext(
    userId: string,
  ): Promise<Record<string, unknown>> {
    const p = await this.getStudentProfileOrThrow(userId);
    return {
      completionStatus: p.completionStatus,
      completionPercentage: p.completionPercentage,
      currentEducationLevel: p.currentEducationLevel?.name ?? null,
      highestQualification: p.highestQualification?.name ?? null,
      currentStream: p.currentStream?.name ?? null,
      state: p.state?.name ?? null,
      academicHistory: p.educationHistories.map((h) => ({
        level: h.educationLevel?.name ?? null,
        stream: h.stream?.name ?? null,
        course: h.tradeOrCourseName ?? null,
        status: h.completionStatus,
        percentage: h.percentage ? Number(h.percentage) : null,
      })),
      examinations: p.examinationRecords.map((e) => ({
        name: e.examination?.name ?? e.customExaminationName ?? null,
        status: e.qualificationStatus,
        percentile: e.percentile ? Number(e.percentile) : null,
        rank: e.rank,
      })),
      preferences: p.educationPreference
        ? {
            desiredLevel:
              p.educationPreference.desiredEducationLevel?.name ?? null,
            preferredStreams: p.educationPreference.preferredStreams.map(
              (s) => s.stream.name,
            ),
            preferredStates: p.educationPreference.preferredStates.map(
              (s) => s.state.name,
            ),
            scholarshipInterest: p.educationPreference.scholarshipInterest,
            hostelRequired: p.educationPreference.hostelRequired,
            notes: p.educationPreference.notes ?? null,
          }
        : null,
    };
  }

  private async getVerifiedDbContextSummary() {
    const [streams, levels, programmes, exams] = await Promise.all([
      this.prisma.stream.findMany({
        where: { isActive: true },
        select: { name: true },
      }),
      this.prisma.educationLevel.findMany({
        where: { isActive: true },
        select: { name: true },
      }),
      this.prisma.programme.findMany({
        where: { isActive: true },
        take: 15,
        select: { name: true, slug: true },
      }),
      this.prisma.examination.findMany({
        where: { publicationStatus: PublicationStatus.PUBLISHED },
        take: 15,
        select: { name: true, slug: true },
      }),
    ]);

    return {
      streams: streams.map((s) => s.name),
      educationLevels: levels.map((l) => l.name),
      availableProgrammes: programmes,
      availableExaminations: exams,
    };
  }

  async askCareerGuidance(userId: string, dto: CareerAiGuidanceDto) {
    const profile = await this.getStudentProfileOrThrow(userId);
    const cleanQuestion = this.careersAi.sanitizeUntrustedInput(
      dto.question,
      1000,
    );

    let conversation = dto.conversationId
      ? await this.prisma.studentCareerConversation.findFirst({
          where: { id: dto.conversationId, studentProfileId: profile.id },
          include: {
            messages: { orderBy: { createdAt: 'asc' }, take: 20 },
          },
        })
      : null;

    if (dto.conversationId && !conversation) {
      throw new AppException('Career conversation not found.', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }

    if (!conversation) {
      conversation = await this.prisma.studentCareerConversation.create({
        data: {
          studentProfileId: profile.id,
          title: cleanQuestion.slice(0, 120),
          careerSlug: dto.careerSlug ?? null,
        },
        include: { messages: true },
      });
    }

    const userMsg = await this.prisma.studentCareerMessage.create({
      data: {
        conversationId: conversation.id,
        role: 'user',
        content: cleanQuestion,
        isAiGenerated: false,
      },
    });

    const [studentContext, verifiedDbContext] = await Promise.all([
      this.buildStudentContext(userId),
      this.getVerifiedDbContextSummary(),
    ]);

    const aiRes = await this.careersAi.generateCareerGuidance({
      userId,
      question: cleanQuestion,
      history: conversation.messages.map((m) => ({
        role: m.role,
        content: m.content,
      })),
      studentContext,
      verifiedDbContext,
      careerSlug: dto.careerSlug,
    });

    const assistantMsg = await this.prisma.studentCareerMessage.create({
      data: {
        conversationId: conversation.id,
        role: 'assistant',
        content: aiRes.data.answer,
        structuredJson: aiRes.data as unknown as Prisma.InputJsonValue,
        model: aiRes.meta.model,
        isAiGenerated: true,
      },
    });

    await this.prisma.studentCareerConversation.update({
      where: { id: conversation.id },
      data: { updatedAt: new Date() },
    });

    return {
      conversationId: conversation.id,
      userMessage: userMsg,
      assistantMessage: assistantMsg,
      guidance: aiRes.data,
      aiMeta: aiRes.meta,
    };
  }

  async listConversations(userId: string) {
    const profile = await this.getStudentProfileOrThrow(userId);
    return this.prisma.studentCareerConversation.findMany({
      where: { studentProfileId: profile.id },
      orderBy: { updatedAt: 'desc' },
      take: 30,
      include: {
        messages: {
          orderBy: { createdAt: 'desc' },
          take: 1,
          select: { content: true, role: true, createdAt: true },
        },
      },
    });
  }

  async getConversation(userId: string, conversationId: string) {
    const profile = await this.getStudentProfileOrThrow(userId);
    const conv = await this.prisma.studentCareerConversation.findFirst({
      where: { id: conversationId, studentProfileId: profile.id },
      include: { messages: { orderBy: { createdAt: 'asc' } } },
    });
    if (!conv) {
      throw new AppException('Career conversation not found.', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }
    return conv;
  }

  async deleteConversation(userId: string, conversationId: string) {
    const profile = await this.getStudentProfileOrThrow(userId);
    const existing = await this.prisma.studentCareerConversation.findFirst({
      where: { id: conversationId, studentProfileId: profile.id },
    });
    if (!existing) {
      throw new AppException('Career conversation not found.', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }
    await this.prisma.studentCareerConversation.delete({
      where: { id: existing.id },
    });
    return { deleted: true };
  }

  async getLatestRecommendations(userId: string) {
    const profile = await this.getStudentProfileOrThrow(userId);
    const latest = await this.prisma.studentCareerRecommendation.findFirst({
      where: { studentProfileId: profile.id },
      orderBy: { createdAt: 'desc' },
    });

    if (!latest) {
      return {
        recommendation: null,
        isStale: false,
        profileCompletionPercentage: profile.completionPercentage,
      };
    }

    const isStale =
      latest.isStale ||
      (profile.lastProfileUpdatedAt != null &&
        latest.profileVersionAt != null &&
        profile.lastProfileUpdatedAt > latest.profileVersionAt);

    return {
      recommendation: latest,
      isStale,
      profileCompletionPercentage: profile.completionPercentage,
    };
  }

  async generateRecommendations(userId: string, dto: CareerRecommendationsDto) {
    const profile = await this.getStudentProfileOrThrow(userId);

    if (!dto.forceRegenerate) {
      const existing = await this.getLatestRecommendations(userId);
      if (existing.recommendation && !existing.isStale) {
        return {
          ...existing,
          aiMeta: { aiStatus: 'CACHED', model: existing.recommendation.model },
        };
      }
    }

    const [studentContext, verifiedDbContext] = await Promise.all([
      this.buildStudentContext(userId),
      this.getVerifiedDbContextSummary(),
    ]);

    const aiRes = await this.careersAi.generateRecommendations({
      userId,
      studentContext,
      verifiedDbContext,
    });

    const saved = await this.prisma.studentCareerRecommendation.create({
      data: {
        studentProfileId: profile.id,
        profileVersionAt: profile.lastProfileUpdatedAt ?? profile.updatedAt,
        recommendationJson: aiRes.data as unknown as Prisma.InputJsonValue,
        model: aiRes.meta.model,
        isStale: false,
      },
    });

    return {
      recommendation: saved,
      isStale: false,
      profileCompletionPercentage: profile.completionPercentage,
      aiMeta: aiRes.meta,
    };
  }

  async getLatestAssessment(userId: string) {
    const profile = await this.getStudentProfileOrThrow(userId);
    const latest = await this.prisma.studentCareerAssessment.findFirst({
      where: { studentProfileId: profile.id },
      orderBy: { createdAt: 'desc' },
    });
    return { assessment: latest };
  }

  async submitAssessment(userId: string, dto: CareerAssessmentDto) {
    const profile = await this.getStudentProfileOrThrow(userId);
    const studentContext = await this.buildStudentContext(userId);

    const answers = {
      interests: dto.interests,
      preferredSubjects: dto.preferredSubjects,
      strengths: dto.strengths,
      preferredActivities: dto.preferredActivities,
      workStyle: dto.workStyle,
      educationGoal: dto.educationGoal,
      additionalNotes: dto.additionalNotes ?? null,
    };

    const aiRes = await this.careersAi.analyzeAssessment({
      userId,
      answers,
      studentContext,
    });

    const saved = await this.prisma.studentCareerAssessment.create({
      data: {
        studentProfileId: profile.id,
        answersJson: answers,
        resultJson: aiRes.data as unknown as Prisma.InputJsonValue,
        model: aiRes.meta.model,
        profileVersionAt: profile.lastProfileUpdatedAt ?? profile.updatedAt,
      },
    });

    return {
      assessment: saved,
      aiMeta: aiRes.meta,
    };
  }

  async generateAndSaveRoadmap(userId: string, dto: CareerRoadmapDto) {
    const profile = await this.getStudentProfileOrThrow(userId);
    const studentContext = await this.buildStudentContext(userId);
    const cleanSlug = dto.careerSlug.trim().toLowerCase();
    const currentStage =
      dto.currentStage?.trim() ||
      profile.currentEducationLevel?.name ||
      'Class 12 / PUC';

    const role = await this.prisma.careerRole.findUnique({
      where: { slug: cleanSlug },
      select: { id: true },
    });

    const aiRes = await this.careersAi.generateRoadmap({
      userId,
      careerSlug: cleanSlug,
      careerTitle: dto.careerTitle.trim(),
      currentStage,
      preferredStream:
        dto.preferredStream?.trim() || profile.currentStream?.name || undefined,
      studentContext,
    });

    let savedRoadmap = null;
    if (dto.save !== false) {
      savedRoadmap = await this.prisma.studentCareerRoadmap.create({
        data: {
          studentProfileId: profile.id,
          careerRoleId: role?.id ?? null,
          careerSlug: cleanSlug,
          careerTitle: dto.careerTitle.trim(),
          currentStage,
          roadmapJson: aiRes.data as unknown as Prisma.InputJsonValue,
          model: aiRes.meta.model,
          isSaved: true,
        },
      });
    }

    return {
      roadmap: savedRoadmap,
      roadmapData: aiRes.data,
      aiMeta: aiRes.meta,
    };
  }

  async listRoadmaps(userId: string) {
    const profile = await this.getStudentProfileOrThrow(userId);
    return this.prisma.studentCareerRoadmap.findMany({
      where: { studentProfileId: profile.id },
      orderBy: { updatedAt: 'desc' },
    });
  }

  async deleteRoadmap(userId: string, roadmapId: string) {
    const profile = await this.getStudentProfileOrThrow(userId);
    const existing = await this.prisma.studentCareerRoadmap.findFirst({
      where: { id: roadmapId, studentProfileId: profile.id },
    });
    if (!existing) {
      throw new AppException('Roadmap not found.', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }
    await this.prisma.studentCareerRoadmap.delete({
      where: { id: existing.id },
    });
    return { deleted: true };
  }

  async listSavedCareers(userId: string) {
    const profile = await this.getStudentProfileOrThrow(userId);
    return this.prisma.studentSavedCareer.findMany({
      where: { studentProfileId: profile.id },
      orderBy: { savedAt: 'desc' },
      include: {
        careerRole: {
          select: { id: true, slug: true, title: true, summary: true },
        },
      },
    });
  }

  async saveCareer(userId: string, dto: SaveCareerDto) {
    const profile = await this.getStudentProfileOrThrow(userId);
    const cleanSlug = dto.careerSlug.trim().toLowerCase();
    const role = await this.prisma.careerRole.findUnique({
      where: { slug: cleanSlug },
      select: { id: true, title: true, category: { select: { name: true } } },
    });

    return this.prisma.studentSavedCareer.upsert({
      where: {
        studentProfileId_careerSlug: {
          studentProfileId: profile.id,
          careerSlug: cleanSlug,
        },
      },
      create: {
        studentProfileId: profile.id,
        careerRoleId: role?.id ?? null,
        careerSlug: cleanSlug,
        careerTitle: role?.title ?? dto.careerTitle.trim(),
        categoryName: role?.category?.name ?? dto.categoryName?.trim() ?? null,
        isVerifiedRecord: Boolean(role),
        snapshotJson: (dto.snapshotJson ?? undefined) as
          Prisma.InputJsonValue | undefined,
        notes: dto.notes?.trim() ?? null,
      },
      update: {
        careerTitle: role?.title ?? dto.careerTitle.trim(),
        categoryName: role?.category?.name ?? dto.categoryName?.trim() ?? null,
        notes: dto.notes?.trim() ?? null,
      },
    });
  }

  async unsaveCareer(userId: string, slugOrId: string) {
    const profile = await this.getStudentProfileOrThrow(userId);
    const existing = await this.prisma.studentSavedCareer.findFirst({
      where: {
        studentProfileId: profile.id,
        OR: [{ id: slugOrId }, { careerSlug: slugOrId.trim().toLowerCase() }],
      },
    });
    if (!existing) {
      throw new AppException('Saved career not found.', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }
    await this.prisma.studentSavedCareer.delete({ where: { id: existing.id } });
    return { deleted: true, careerSlug: existing.careerSlug };
  }

  async listActionPlans(userId: string) {
    const profile = await this.getStudentProfileOrThrow(userId);
    return this.prisma.studentCareerActionPlan.findMany({
      where: { studentProfileId: profile.id },
      orderBy: { updatedAt: 'desc' },
      include: {
        tasks: { orderBy: { sortOrder: 'asc' } },
      },
    });
  }

  async createActionPlan(userId: string, dto: CreateActionPlanDto) {
    const profile = await this.getStudentProfileOrThrow(userId);
    const cleanSlug = dto.careerSlug.trim().toLowerCase();

    if (dto.roadmapId) {
      const roadmap = await this.prisma.studentCareerRoadmap.findFirst({
        where: { id: dto.roadmapId, studentProfileId: profile.id },
      });
      if (!roadmap) {
        throw new AppException('Referenced roadmap not found.', {
          statusCode: HttpStatus.NOT_FOUND,
          code: ErrorCode.NOT_FOUND,
        });
      }
    }

    const role = await this.prisma.careerRole.findUnique({
      where: { slug: cleanSlug },
      select: { id: true },
    });

    return this.prisma.studentCareerActionPlan.create({
      data: {
        studentProfileId: profile.id,
        roadmapId: dto.roadmapId ?? null,
        careerRoleId: role?.id ?? null,
        careerSlug: cleanSlug,
        title: dto.title.trim(),
        tasks: {
          create: dto.tasks.map((t, idx) => ({
            title: t.title.trim(),
            category: t.category.trim(),
            description: t.description?.trim() ?? null,
            targetDate: t.targetDate ? new Date(t.targetDate) : null,
            sortOrder: idx,
          })),
        },
      },
      include: {
        tasks: { orderBy: { sortOrder: 'asc' } },
      },
    });
  }

  async updateActionTask(
    userId: string,
    planId: string,
    taskId: string,
    dto: UpdateActionTaskDto,
  ) {
    const profile = await this.getStudentProfileOrThrow(userId);
    const task = await this.prisma.studentCareerActionTask.findFirst({
      where: {
        id: taskId,
        actionPlanId: planId,
        actionPlan: { studentProfileId: profile.id },
      },
    });
    if (!task) {
      throw new AppException('Action plan task not found.', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }

    const nextStatus = dto.status ?? task.status;
    return this.prisma.studentCareerActionTask.update({
      where: { id: task.id },
      data: {
        status: nextStatus,
        completedAt:
          nextStatus === CareerActionTaskStatus.COMPLETED
            ? (task.completedAt ?? new Date())
            : null,
        ...(dto.targetDate !== undefined
          ? { targetDate: dto.targetDate ? new Date(dto.targetDate) : null }
          : {}),
      },
    });
  }

  async deleteActionPlan(userId: string, planId: string) {
    const profile = await this.getStudentProfileOrThrow(userId);
    const plan = await this.prisma.studentCareerActionPlan.findFirst({
      where: { id: planId, studentProfileId: profile.id },
    });
    if (!plan) {
      throw new AppException('Action plan not found.', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }
    await this.prisma.studentCareerActionPlan.delete({
      where: { id: plan.id },
    });
    return { deleted: true };
  }

  async requestCounselorGuidance(
    userId: string,
    dto: RequestCounselorGuidanceDto,
  ) {
    if (!dto.consentConfirmed) {
      throw new AppException(
        'Explicit consent is required before sharing your career preferences or roadmap with a counsellor.',
        {
          statusCode: HttpStatus.BAD_REQUEST,
          code: ErrorCode.BAD_REQUEST,
        },
      );
    }

    const profile = await this.getStudentProfileOrThrow(userId);
    const counselor = await this.studentsService.getOrAssignCounselor(userId);

    const lines: string[] = [
      `[Career Guidance Request] Career: ${dto.careerTitle.trim()} (${dto.careerSlug.trim()})`,
    ];

    if (dto.shareRoadmapId) {
      const roadmap = await this.prisma.studentCareerRoadmap.findFirst({
        where: { id: dto.shareRoadmapId, studentProfileId: profile.id },
        select: { careerTitle: true, currentStage: true },
      });
      if (roadmap) {
        lines.push(
          `Shared Personalised Roadmap: ${roadmap.careerTitle} (Starting Stage: ${roadmap.currentStage})`,
        );
      }
    }

    if (dto.shareRecommendationId) {
      const reco = await this.prisma.studentCareerRecommendation.findFirst({
        where: { id: dto.shareRecommendationId, studentProfileId: profile.id },
        select: { id: true, createdAt: true },
      });
      if (reco) {
        lines.push(`Shared AI Career Recommendation Snapshot (ID: ${reco.id})`);
      }
    }

    if (dto.message?.trim()) {
      lines.push(`Student Note: ${dto.message.trim()}`);
    }

    const sentMessage = await this.studentsService.sendMyMessage(
      userId,
      lines.join('\n'),
    );

    return {
      counselor,
      sentMessage,
      redirectUrl: '/student/messages',
    };
  }
}
