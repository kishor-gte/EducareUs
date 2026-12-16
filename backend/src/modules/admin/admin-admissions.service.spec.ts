import { SortOrder } from '../../common';
import { AdminAdmissionsService } from './admin-admissions.service';
import type { PrismaService } from '../../infrastructure/database/prisma.service';
import type { AuditLogsService } from '../audit-logs/audit-logs.service';

describe('AdminAdmissionsService (Phase 4.1 CRUD)', () => {
  let service: AdminAdmissionsService;
  let prisma: {
    historicalCutoff: { update: jest.Mock };
    seatMatrix: { update: jest.Mock };
    feeStructure: {
      count: jest.Mock;
      findMany: jest.Mock;
      create: jest.Mock;
      update: jest.Mock;
    };
  };
  let auditLogsService: { recordAudit: jest.Mock };

  beforeEach(() => {
    prisma = {
      historicalCutoff: {
        update: jest.fn().mockResolvedValue({
          id: 'cut-1',
          openingRank: 100,
          closingRank: 500,
        }),
      },
      seatMatrix: {
        update: jest.fn().mockResolvedValue({
          id: 'seat-1',
          totalApprovedSeats: 150,
          intakeNotes: 'Updated intake',
        }),
      },
      feeStructure: {
        count: jest.fn().mockResolvedValue(1),
        findMany: jest
          .fn()
          .mockResolvedValue([{ id: 'fee-1', totalAnnualAmount: 225000 }]),
        create: jest.fn().mockResolvedValue({
          id: 'fee-new',
          offeringId: 'off-1',
          totalAnnualAmount: 200000,
          totalProgrammeAmount: 800000,
        }),
        update: jest.fn().mockResolvedValue({
          id: 'fee-1',
          totalAnnualAmount: 225000,
          totalProgrammeAmount: 900000,
        }),
      },
    };
    auditLogsService = {
      recordAudit: jest.fn().mockResolvedValue(undefined),
    };
    service = new AdminAdmissionsService(
      prisma as unknown as PrismaService,
      auditLogsService as unknown as AuditLogsService,
    );
  });

  it('updates a historical cutoff and records an audit log', async () => {
    const res = await service.updateCutoff(
      'cut-1',
      {
        openingRank: 100,
        closingRank: 500,
        sourceUrl: ' https://josaa.nic.in ',
      },
      'admin-1',
      'corr-1',
    );
    expect(res.closingRank).toBe(500);
    expect(prisma.historicalCutoff.update).toHaveBeenCalledWith({
      where: { id: 'cut-1' },
      data: {
        openingRank: 100,
        closingRank: 500,
        sourceUrl: 'https://josaa.nic.in',
      },
    });
    expect(auditLogsService.recordAudit).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'admin.cutoff.updated',
        targetRecordId: 'cut-1',
      }),
    );
  });

  it('updates a seat matrix intake and records an audit log', async () => {
    const res = await service.updateSeatMatrix(
      'seat-1',
      { totalApprovedSeats: 150, intakeNotes: ' Updated intake ' },
      'admin-1',
    );
    expect(res.totalApprovedSeats).toBe(150);
    expect(prisma.seatMatrix.update).toHaveBeenCalledWith({
      where: { id: 'seat-1' },
      data: { totalApprovedSeats: 150, intakeNotes: 'Updated intake' },
    });
    expect(auditLogsService.recordAudit).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'admin.seat_matrix.updated',
        targetRecordId: 'seat-1',
      }),
    );
  });

  it('creates, lists, and updates fee structures with audit logging', async () => {
    const created = await service.createFeeStructure(
      {
        offeringId: 'off-1',
        academicSessionId: 'sess-1',
        totalAnnualAmount: 200000,
        totalProgrammeAmount: 800000,
        notes: ' Official circular ',
      },
      'admin-1',
    );
    expect(created.id).toBe('fee-new');
    expect(prisma.feeStructure.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        offeringId: 'off-1',
        academicSessionId: 'sess-1',
        totalAnnualAmount: 200000,
        totalProgrammeAmount: 800000,
        notes: 'Official circular',
      }) as Record<string, unknown>,
    });

    const list = await service.listFeeStructures({
      page: 1,
      limit: 20,
      sortOrder: SortOrder.DESC,
    });
    expect(list.data).toHaveLength(1);
    expect(list.meta.total).toBe(1);

    const updated = await service.updateFeeStructure(
      'fee-1',
      { totalAnnualAmount: 225000, totalProgrammeAmount: 900000 },
      'admin-1',
    );
    expect(updated.totalAnnualAmount).toBe(225000);
    expect(auditLogsService.recordAudit).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'admin.fee_structure.updated',
        targetRecordId: 'fee-1',
      }),
    );
  });
});
