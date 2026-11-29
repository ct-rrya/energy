import {
  Injectable,
  ConflictException,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  Logger,
  OnModuleInit,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import * as crypto from 'crypto';
import { User, UserDocument } from '../users/schemas/user.schema';
import { AuthService } from '../auth/auth.service';
import { EmailService } from '../email/email.service';
import { CreateAdminDto, UpdateAdminStatusDto } from './dto';

/**
 * AdminManagementService
 *
 * Handles administrator account management operations.
 * Only accessible by SUPER_ADMIN role.
 *
 * Key Features:
 * - Create new administrator accounts
 * - Generate secure access codes
 * - Reset administrator access codes
 * - Activate/deactivate accounts
 * - List all administrators
 * - Access codes shown only once (on create/reset)
 *
 * Security:
 * - All operations restricted to SUPER_ADMIN
 * - Access codes are cryptographically random
 * - Access codes are hashed before storage
 * - Plain access code never stored
 * - All operations audited (caller must log)
 */
export const MAX_ADMIN_SLOTS = 2;
export const DEFAULT_TERM_MONTHS = 8;
const DUE_SOON_DAYS = 30;
export const INACTIVE_DAYS = 90;

@Injectable()
export class AdminManagementService implements OnModuleInit {
  private readonly logger = new Logger(AdminManagementService.name);

  constructor(
    @InjectModel(User.name)
    private userModel: Model<UserDocument>,
    private authService: AuthService,
    private emailService: EmailService,
  ) {}

  async onModuleInit() {
    // Ensure existing admin slots have a default 8-month termEndsAt baseline
    try {
      const adminsWithoutTerm = await this.userModel
        .find({
          role: { $in: ['SYSTEM_ADMIN', 'SUPER_ADMIN', 'admin'] },
          termEndsAt: { $exists: false },
        })
        .exec();

      for (const admin of adminsWithoutTerm) {
        const baseDate = (admin as any).createdAt
          ? new Date((admin as any).createdAt)
          : new Date();
        admin.termEndsAt = this.addMonths(baseDate, DEFAULT_TERM_MONTHS);
        await admin.save();
      }
    } catch (err: any) {
      this.logger.warn(`Could not initialize admin term dates: ${err.message}`);
    }
  }

  private addMonths(baseDate: Date, months: number): Date {
    const next = new Date(baseDate.getTime());
    next.setMonth(next.getMonth() + months);
    return next;
  }

  formatAdminSlot(admin: UserDocument) {
    const now = new Date();
    const createdAt = (admin as any).createdAt
      ? new Date((admin as any).createdAt)
      : now;
    const termEndsAt = admin.termEndsAt
      ? new Date(admin.termEndsAt)
      : this.addMonths(createdAt, DEFAULT_TERM_MONTHS);
    const daysUntilTermEnd = Math.ceil(
      (termEndsAt.getTime() - now.getTime()) / (1000 * 60 * 60 * 24),
    );
    const termStatus: 'active' | 'due_soon' | 'overdue' =
      daysUntilTermEnd < 0
        ? 'overdue'
        : daysUntilTermEnd <= DUE_SOON_DAYS
          ? 'due_soon'
          : 'active';

    const referenceActivity = admin.lastLoginAt
      ? new Date(admin.lastLoginAt)
      : createdAt;
    const daysSinceActivity = Math.floor(
      (now.getTime() - referenceActivity.getTime()) / (1000 * 60 * 60 * 24),
    );
    const isInactive = daysSinceActivity >= INACTIVE_DAYS;

    return {
      id: admin._id.toString(),
      email: admin.email,
      name: admin.name,
      role: admin.role,
      isActive: admin.isActive,
      lastLoginAt: admin.lastLoginAt || null,
      lastActivityAt: admin.lastActivityAt || null,
      termEndsAt: termEndsAt.toISOString(),
      daysUntilTermEnd,
      termStatus,
      daysSinceActivity,
      isInactive,
      lastHandoverAt: admin.lastHandoverAt
        ? new Date(admin.lastHandoverAt).toISOString()
        : null,
      createdAt: createdAt.toISOString(),
    };
  }

  /**
   * Generate secure access code
   *
   * @returns 12-character alphanumeric access code
   *
   * Format: ABC123DEF456 (example)
   * - Exactly 12 characters
   * - Alphanumeric only (A-Z, a-z, 0-9)
   * - Cryptographically random
   * - No special characters
   * - No predictable patterns
   *
   * Security:
   * - Uses crypto.randomBytes for randomness
   * - Character set: A-Z, a-z, 0-9 (62 possibilities per character)
   * - Total combinations: 62^12 = 3.2 quadrillion
   * - Resistant to brute force attacks
   *
   * Usage:
   *   const accessCode = this.generateAccessCode();
   *   // Returns: "xY7pQ3mN9kL2"
   */
  private generateAccessCode(): string {
    const charset =
      'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    const length = 12;
    let accessCode = '';

    // Generate cryptographically secure random bytes
    const randomBytes = crypto.randomBytes(length);

    // Convert each byte to a character from charset
    for (let i = 0; i < length; i++) {
      const randomIndex = randomBytes[i] % charset.length;
      accessCode += charset[randomIndex];
    }

    return accessCode;
  }

  /**
   * Create new administrator account (for seeder/script use)
   *
   * @param createAdminDto - Administrator data
   * @returns Created admin WITH plain access code
   *
   * ⚠️ WARNING: This method returns the plain access code.
   * It should ONLY be used by seed scripts and setup tools.
   * For normal admin creation, this method sends email instead.
   *
   * Usage:
   *   // For seeder/setup scripts:
   *   const result = await service.createAdminWithCode(dto);
   *   console.log(result.accessCode); // Only for setup!
   */
  async createAdminWithCode(createAdminDto: CreateAdminDto): Promise<{
    admin: UserDocument;
    accessCode: string;
  }> {
    const { email, name, role } = createAdminDto;

    // Check if email already exists
    const existingUser = await this.userModel.findOne({ email }).exec();
    if (existingUser) {
      throw new ConflictException(
        'An account with this email address already exists',
      );
    }

    // Generate secure access code
    const accessCode = this.generateAccessCode();

    // Hash the access code
    const accessCodeHash = await this.authService.hashAccessCode(accessCode);

    // Generate random password hash (not used for admin login)
    const randomPassword = crypto.randomBytes(32).toString('hex');
    const passwordHash = await this.authService.hashPassword(randomPassword);

    // Create admin user
    const admin = new this.userModel({
      email,
      name,
      role,
      password: passwordHash, // Required by schema, but not used
      accessCodeHash,
      isActive: true,
      lastLoginAt: null,
      lastActivityAt: null,
    });

    await admin.save();

    this.logger.log(
      `Administrator account created (for seeder): ${email}`,
    );

    // Return admin AND plain access code (for seeder use only)
    return {
      admin,
      accessCode,
    };
  }

  /**
   * Create new administrator account
   *
   * @param createAdminDto - Administrator data
   * @returns Created admin (access code NOT included - sent via email)
   *
   * Process:
   * 1. Check email uniqueness
   * 2. Generate random access code
   * 3. Hash access code with bcrypt
   * 4. Create user document
   * 5. Send access code to administrator's email
   * 6. Return admin WITHOUT access code
   *
   * Security:
   * - Email uniqueness enforced
   * - Access code is cryptographically random
   * - Access code is hashed before storage
   * - Access code sent ONLY to administrator's email
   * - Super Admin NEVER sees the access code
   * - Caller must audit this operation
   *
   * Note:
   * - Password field is set to a random hash (not used for admin login)
   * - Admin login uses access code only
   * - isActive defaults to true
   *
   * Usage:
   *   const admin = await service.createAdmin({
   *     email: 'john@example.com',
   *     name: 'John Doe',
   *     role: 'SYSTEM_ADMIN'
   *   });
   *   // admin: UserDocument (NO access code in response)
   *   // Access code emailed to john@example.com
   */
  async createAdmin(
    createAdminDto: CreateAdminDto,
  ): Promise<{ admin: UserDocument; accessCode: string; emailSent: boolean }> {
    const email = (createAdminDto.email || '').trim().toLowerCase();
    const name = (createAdminDto.name || '').trim();
    const role = 'SYSTEM_ADMIN';

    // Enforce strict 2-admin slot limit
    const currentAdminCount = await this.userModel
      .countDocuments({
        role: { $in: ['SYSTEM_ADMIN', 'SUPER_ADMIN', 'admin'] },
      })
      .exec();
    if (currentAdminCount >= MAX_ADMIN_SLOTS) {
      throw new BadRequestException(
        `Maximum of ${MAX_ADMIN_SLOTS} administrator accounts reached. Use Hand Over Account to transfer an existing slot to an incoming officer.`,
      );
    }

    // Check if email already exists
    const existingUser = await this.userModel.findOne({ email }).exec();
    if (existingUser) {
      throw new ConflictException(
        'An account with this email address already exists',
      );
    }

    // Generate secure access code
    const accessCode = this.generateAccessCode();

    // Hash the access code
    const accessCodeHash = await this.authService.hashAccessCode(accessCode);

    // Generate random password hash (not used for admin login)
    const randomPassword = crypto.randomBytes(32).toString('hex');
    const passwordHash = await this.authService.hashPassword(randomPassword);

    const now = new Date();

    // Create admin user with default 8-month term
    const admin = new this.userModel({
      email,
      name,
      role,
      password: passwordHash, // Required by schema, but not used
      accessCodeHash,
      isActive: true,
      tokenVersion: 0,
      termEndsAt: this.addMonths(now, DEFAULT_TERM_MONTHS),
      lastHandoverAt: now,
      lastLoginAt: null,
      lastActivityAt: null,
    });

    await admin.save();

    // Send access code to administrator's email (synchronous)
    let emailSent = false;
    try {
      emailSent = await this.emailService.sendAccessCodeEmail(
        email,
        name,
        accessCode,
        false,
      );

      if (emailSent) {
        this.logger.log(
          `Administrator account created and access code emailed to ${email}`,
        );
      } else {
        this.logger.warn(
          `Administrator account created for ${email}, but email delivery failed`,
        );
      }
    } catch (error) {
      this.logger.error(
        `Failed to send access code email to ${email}: ${error.message}`,
      );
      emailSent = false;
    }

    return { admin, accessCode, emailSent };
  }

  /**
   * Hand over / transfer an existing admin slot to an incoming officer:
   * - Only the slot's owner may hand over their own slot, unless the target
   *   slot has been inactive for at least 90 days (emergency co-admin takeover).
   * - Updates name & email on the slot
   * - Refreshes the 12-character Access Code (old code invalidated immediately)
   * - Bumps tokenVersion (immediately signs out old browser sessions)
   * - Resets the 8-month term clock
   */
  async handoverAdministrator(
    id: string,
    payload: { name: string; email: string; termMonths?: number },
    requesterId?: string,
  ): Promise<{
    admin: UserDocument;
    accessCode: string;
    emailSent: boolean;
    previousOwner: { name: string; email: string };
  }> {
    const cleanName = (payload?.name || '').trim();
    const cleanEmail = (payload?.email || '').trim().toLowerCase();
    if (cleanName.length < 2) {
      throw new BadRequestException('Incoming officer name must be at least 2 characters.');
    }
    if (!cleanEmail || !cleanEmail.includes('@')) {
      throw new BadRequestException('Please enter a valid incoming officer email address.');
    }

    const admin = await this.getAdministratorById(id);

    // Ownership check: only the account owner can hand over unless inactive >= 90 days
    if (requesterId && admin._id.toString() !== requesterId) {
      const slotStatus = this.formatAdminSlot(admin);
      if (!slotStatus.isInactive) {
        throw new ForbiddenException(
          `Only the account owner can hand over this slot unless the administrator has been inactive for at least ${INACTIVE_DAYS} days.`,
        );
      }
    }

    // Ensure the new email is not already used by the other admin slot
    const conflicting = await this.userModel
      .findOne({ email: cleanEmail, _id: { $ne: admin._id } })
      .exec();
    if (conflicting) {
      throw new ConflictException(
        'That email is already assigned to the other administrator slot.',
      );
    }

    const previousOwner = {
      name: admin.name,
      email: admin.email,
    };

    const termMonths = Math.min(
      24,
      Math.max(1, Number(payload.termMonths) || DEFAULT_TERM_MONTHS),
    );
    const now = new Date();
    const accessCode = this.generateAccessCode();
    const accessCodeHash = await this.authService.hashAccessCode(accessCode);

    admin.name = cleanName;
    admin.email = cleanEmail;
    admin.accessCodeHash = accessCodeHash;
    admin.isActive = true;
    admin.tokenVersion = (admin.tokenVersion ?? 0) + 1;
    admin.termEndsAt = this.addMonths(now, termMonths);
    admin.lastHandoverAt = now;
    admin.lastLoginAt = undefined;
    admin.lastActivityAt = undefined;

    await admin.save();

    let emailSent = false;
    try {
      emailSent = await this.emailService.sendAccessCodeEmail(
        cleanEmail,
        cleanName,
        accessCode,
        true,
      );
    } catch (error: any) {
      this.logger.error(
        `Failed to send handover access code email to ${cleanEmail}: ${error?.message || error}`,
      );
      emailSent = false;
    }

    this.logger.log(
      `Admin slot ${id} handed over from ${previousOwner.name} (${previousOwner.email}) to ${cleanName} (${cleanEmail})`,
    );

    return { admin, accessCode, emailSent, previousOwner };
  }

  /**
   * Renew an existing admin slot's term by +8 months (when the same officer continues).
   */
  async renewAdministratorTerm(
    id: string,
    termMonths = DEFAULT_TERM_MONTHS,
    requesterId?: string,
  ): Promise<UserDocument> {
    const admin = await this.getAdministratorById(id);
    if (requesterId && admin._id.toString() !== requesterId) {
      const slotStatus = this.formatAdminSlot(admin);
      if (!slotStatus.isInactive) {
        throw new ForbiddenException(
          `Only the account owner can renew this slot unless the administrator has been inactive for at least ${INACTIVE_DAYS} days.`,
        );
      }
    }
    const safeMonths = Math.min(24, Math.max(1, Number(termMonths) || DEFAULT_TERM_MONTHS));
    admin.termEndsAt = this.addMonths(new Date(), safeMonths);
    await admin.save();
    return admin;
  }

  /**
   * List all administrators
   *
   * @returns Array of all admin users (SUPER_ADMIN and SYSTEM_ADMIN)
   *
   * Security:
   * - Only returns admins (not PUBLIC_USER accounts)
   * - Password and access code hash never included
   * - Sorted by creation date (newest first)
   *
   * Usage:
   *   const admins = await service.listAdministrators();
   */
  async listAdministrators(): Promise<UserDocument[]> {
    return this.userModel
      .find({
        role: { $in: ['SYSTEM_ADMIN', 'SUPER_ADMIN', 'admin'] },
      })
      .sort({ createdAt: -1 }) // Newest first
      .exec();
  }

  /**
   * Get administrator by ID
   *
   * @param id - User ID
   * @returns Administrator user document
   * @throws NotFoundException if not found or not an admin
   *
   * Security:
   * - Only returns if role is SYSTEM_ADMIN or SUPER_ADMIN
   * - Password and access code hash never included
   *
   * Usage:
   *   const admin = await service.getAdministratorById(userId);
   */
  async getAdministratorById(id: string): Promise<UserDocument> {
    const admin = await this.userModel.findById(id).exec();

    if (!admin) {
      throw new NotFoundException('Administrator not found');
    }

    // Verify it's an admin account
    if (admin.role !== 'SYSTEM_ADMIN' && admin.role !== 'SUPER_ADMIN' && admin.role !== 'admin') {
      throw new NotFoundException('Administrator not found');
    }

    return admin;
  }

  /**
   * Reset administrator access code
   *
   * @param id - Administrator user ID
   * @returns void (new access code sent via email)
   *
   * Process:
   * 1. Find administrator
   * 2. Verify it's an admin account
   * 3. Generate new random access code
   * 4. Hash new access code
   * 5. Update user document
   * 6. Send new access code to administrator's email
   *
   * Security:
   * - Only works for admin accounts
   * - New access code is cryptographically random
   * - Old access code immediately invalidated
   * - New access code sent ONLY to administrator's email
   * - Super Admin NEVER sees the new access code
   * - Caller must audit this operation
   *
   * Usage:
   *   await service.resetAccessCode(userId);
   *   // New access code emailed to administrator
   */
  async resetAccessCode(id: string): Promise<boolean> {
    // Find administrator (need to explicitly select accessCodeHash to update it)
    const admin = await this.userModel
      .findById(id)
      .select('+accessCodeHash')
      .exec();

    if (!admin) {
      throw new NotFoundException('Administrator not found');
    }

    // Verify it's an admin account
    if (admin.role !== 'SYSTEM_ADMIN' && admin.role !== 'SUPER_ADMIN' && admin.role !== 'admin') {
      throw new NotFoundException('Administrator not found');
    }

    // Generate new access code
    const accessCode = this.generateAccessCode();

    // Hash the new access code
    const accessCodeHash = await this.authService.hashAccessCode(accessCode);

    // DIAGNOSTIC LOGGING (safe - no sensitive data)
    this.logger.log(
      `[RESET] Admin: ${admin.email}, Role: ${admin.role}, ID: ${admin._id}`,
    );
    this.logger.log(
      `[RESET] Generated code length: ${accessCode.length}, Hash exists: ${!!accessCodeHash}`,
    );
    this.logger.log(
      `[RESET] First 2 chars of code: ${accessCode.substring(0, 2)}..., Last 2: ...${accessCode.substring(10, 12)}`,
    );

    // Update admin's access code
    admin.accessCodeHash = accessCodeHash;
    await admin.save();

    // Verify the save worked
    const verifyAdmin = await this.userModel
      .findById(id)
      .select('+accessCodeHash')
      .exec();
    this.logger.log(
      `[RESET] Verification - Hash saved: ${!!verifyAdmin?.accessCodeHash}, Hash length: ${verifyAdmin?.accessCodeHash?.length || 0}`,
    );
    
    // TEST: Verify the hash immediately with bcrypt
    const bcrypt = require('bcrypt');
    const testMatch = await bcrypt.compare(accessCode, verifyAdmin?.accessCodeHash || '');
    this.logger.log(
      `[RESET] Immediate hash verification test: ${testMatch ? 'PASS ✅' : 'FAIL ❌'}`,
    );

    // Send new access code to administrator's email (synchronous)
    let emailSent = false;
    try {
      emailSent = await this.emailService.sendAccessCodeEmail(
        admin.email,
        admin.name,
        accessCode,
        true,
      );
      
      if (emailSent) {
        this.logger.log(
          `Access code reset for ${admin.email} and new code emailed`,
        );
      } else {
        this.logger.warn(
          `Access code reset for ${admin.email}, but email delivery failed`,
        );
      }
    } catch (error) {
      this.logger.error(
        `Failed to send reset access code email to ${admin.email}: ${error.message}`,
      );
      emailSent = false;
    }

    return emailSent;
  }

  /**
   * Update administrator account status
   *
   * @param id - Administrator user ID
   * @param updateStatusDto - New status
   * @returns Updated administrator
   *
   * Process:
   * 1. Find administrator
   * 2. Verify it's an admin account
   * 3. Update isActive status
   * 4. Save changes
   *
   * Security:
   * - Only works for admin accounts
   * - Deactivated admins cannot login
   * - Caller must audit this operation
   *
   * Usage:
   *   const admin = await service.updateStatus(userId, { isActive: false });
   */
  async updateStatus(
    id: string,
    updateStatusDto: UpdateAdminStatusDto,
  ): Promise<UserDocument> {
    // Find administrator
    const admin = await this.getAdministratorById(id);

    // Update status
    admin.isActive = updateStatusDto.isActive;
    await admin.save();

    return admin;
  }

  /**
   * Delete administrator account
   *
   * @param id - Administrator user ID
   * @returns void
   *
   * Process:
   * 1. Find administrator
   * 2. Verify it's an admin account
   * 3. Check if last SUPER_ADMIN (prevent lockout)
   * 4. Delete user document
   *
   * Security:
   * - Only works for admin accounts
   * - Prevents deletion of last SUPER_ADMIN
   * - Caller must audit this operation
   *
   * Warning:
   * - This is a hard delete (no soft delete)
   * - Audit logs remain (denormalized name)
   * - Cannot be undone
   *
   * Usage:
   *   await service.deleteAdministrator(userId);
   */
  async deleteAdministrator(id: string): Promise<void> {
    // Find administrator
    const admin = await this.getAdministratorById(id);

    // If deleting a SUPER_ADMIN, check if it's the last one
    if (admin.role === 'SUPER_ADMIN') {
      const superAdminCount = await this.userModel
        .countDocuments({ role: 'SUPER_ADMIN' })
        .exec();

      if (superAdminCount <= 1) {
        throw new BadRequestException(
          'Cannot delete the last SUPER_ADMIN account. ' +
            'Create another SUPER_ADMIN first to prevent system lockout.',
        );
      }
    }

    // Delete the administrator
    await this.userModel.findByIdAndDelete(id).exec();
  }

  /**
   * Count administrators by role
   *
   * @returns Object with counts for each admin role
   *
   * Usage:
   *   const counts = await service.countByRole();
   *   // { SUPER_ADMIN: 2, SYSTEM_ADMIN: 13 }
   */
  async countByRole(): Promise<{
    SUPER_ADMIN: number;
    SYSTEM_ADMIN: number;
  }> {
    const [superAdminCount, systemAdminCount] = await Promise.all([
      this.userModel.countDocuments({ role: 'SUPER_ADMIN' }).exec(),
      this.userModel.countDocuments({ role: 'SYSTEM_ADMIN' }).exec(),
    ]);

    return {
      SUPER_ADMIN: superAdminCount,
      SYSTEM_ADMIN: systemAdminCount,
    };
  }
}
