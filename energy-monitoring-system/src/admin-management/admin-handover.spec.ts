import { BadRequestException, ConflictException, ForbiddenException } from '@nestjs/common';
import {
  AdminManagementService,
  DEFAULT_TERM_MONTHS,
  INACTIVE_DAYS,
  MAX_ADMIN_SLOTS,
} from './admin-management.service';

describe('AdminManagementService (2-Slot Cap & 8-Month Handover)', () => {
  let service: AdminManagementService;
  let mockUserModel: any;
  let mockAuthService: any;
  let mockEmailService: any;

  beforeEach(() => {
    mockUserModel = {
      countDocuments: jest.fn(),
      findOne: jest.fn(),
      findById: jest.fn(),
    };
    mockAuthService = {
      hashAccessCode: jest.fn().mockResolvedValue('hashed-code'),
      hashPassword: jest.fn().mockResolvedValue('hashed-pass'),
    };
    mockEmailService = {
      sendAccessCodeEmail: jest.fn().mockResolvedValue(true),
    };
    service = new AdminManagementService(
      mockUserModel,
      mockAuthService,
      mockEmailService,
    );
  });

  it('rejects creating a 3rd admin account when 2 slots are already filled', async () => {
    mockUserModel.countDocuments.mockReturnValue({
      exec: jest.fn().mockResolvedValue(MAX_ADMIN_SLOTS),
    });

    await expect(
      service.createAdmin({
        name: 'Third Officer',
        email: 'third@ctu.edu.ph',
        role: 'SYSTEM_ADMIN' as any,
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('hands over an admin slot, refreshes the access code, bumps tokenVersion, and sets an 8-month term', async () => {
    const slotDoc: any = {
      _id: 'slot-1',
      name: 'Outgoing Officer',
      email: 'outgoing@ctu.edu.ph',
      role: 'SYSTEM_ADMIN',
      isActive: true,
      tokenVersion: 2,
      save: jest.fn().mockResolvedValue(undefined),
    };

    mockUserModel.findById.mockReturnValue({
      exec: jest.fn().mockResolvedValue(slotDoc),
    });
    mockUserModel.findOne.mockReturnValue({
      exec: jest.fn().mockResolvedValue(null),
    });

    const before = Date.now();
    const result = await service.handoverAdministrator(
      'slot-1',
      {
        name: 'Incoming Officer',
        email: 'incoming@ctu.edu.ph',
      },
      'slot-1',
    );

    expect(result.previousOwner).toEqual({
      name: 'Outgoing Officer',
      email: 'outgoing@ctu.edu.ph',
    });
    expect(slotDoc.name).toBe('Incoming Officer');
    expect(slotDoc.email).toBe('incoming@ctu.edu.ph');
    expect(slotDoc.tokenVersion).toBe(3);
    expect(result.accessCode).toHaveLength(12);
    expect(result.emailSent).toBe(true);
    expect(slotDoc.termEndsAt.getTime()).toBeGreaterThan(
      before + 7 * 28 * 24 * 60 * 60 * 1000,
    );
    expect(DEFAULT_TERM_MONTHS).toBe(8);
  });

  it('rejects handover if incoming email is already assigned to the other slot', async () => {
    const slotDoc: any = {
      _id: 'slot-1',
      name: 'Outgoing Officer',
      email: 'outgoing@ctu.edu.ph',
      role: 'SYSTEM_ADMIN',
      isActive: true,
    };

    mockUserModel.findById.mockReturnValue({
      exec: jest.fn().mockResolvedValue(slotDoc),
    });
    mockUserModel.findOne.mockReturnValue({
      exec: jest.fn().mockResolvedValue({ _id: 'slot-2', email: 'slot2@ctu.edu.ph' }),
    });

    await expect(
      service.handoverAdministrator(
        'slot-1',
        {
          name: 'Duplicate',
          email: 'slot2@ctu.edu.ph',
        },
        'slot-1',
      ),
    ).rejects.toThrow(ConflictException);
  });

  it('blocks a co-admin from handing over an active slot (< 90 days inactive)', async () => {
    const tenDaysAgo = new Date(Date.now() - 10 * 24 * 60 * 60 * 1000);
    const slotDoc: any = {
      _id: 'slot-2',
      name: 'Active Co-Admin',
      email: 'coadmin@ctu.edu.ph',
      role: 'SYSTEM_ADMIN',
      isActive: true,
      lastLoginAt: tenDaysAgo,
      createdAt: tenDaysAgo,
      save: jest.fn().mockResolvedValue(undefined),
    };

    mockUserModel.findById.mockReturnValue({
      exec: jest.fn().mockResolvedValue(slotDoc),
    });

    await expect(
      service.handoverAdministrator(
        'slot-2',
        {
          name: 'Replacement',
          email: 'new@ctu.edu.ph',
        },
        'slot-1',
      ),
    ).rejects.toThrow(ForbiddenException);
  });

  it('allows a co-admin to hand over a slot inactive for >= 90 days', async () => {
    const ninetyFiveDaysAgo = new Date(
      Date.now() - (INACTIVE_DAYS + 5) * 24 * 60 * 60 * 1000,
    );
    const slotDoc: any = {
      _id: 'slot-2',
      name: 'Inactive Co-Admin',
      email: 'old@ctu.edu.ph',
      role: 'SYSTEM_ADMIN',
      isActive: true,
      tokenVersion: 1,
      lastLoginAt: ninetyFiveDaysAgo,
      createdAt: ninetyFiveDaysAgo,
      save: jest.fn().mockResolvedValue(undefined),
    };

    mockUserModel.findById.mockReturnValue({
      exec: jest.fn().mockResolvedValue(slotDoc),
    });
    mockUserModel.findOne.mockReturnValue({
      exec: jest.fn().mockResolvedValue(null),
    });

    const result = await service.handoverAdministrator(
      'slot-2',
      {
        name: 'New Officer',
        email: 'newofficer@ctu.edu.ph',
      },
      'slot-1',
    );

    expect(slotDoc.name).toBe('New Officer');
    expect(slotDoc.tokenVersion).toBe(2);
    expect(result.emailSent).toBe(true);
  });
});
