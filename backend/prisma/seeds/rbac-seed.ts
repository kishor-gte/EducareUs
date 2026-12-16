import {
  ConsentType,
  type PrismaClient,
} from '../../src/generated/prisma/client';

export const SYSTEM_ROLES = [
  {
    code: 'STUDENT',
    name: 'Student',
    description:
      'Authenticated student user with self-service profile, academic, preference, exam, consent, and session permissions',
    isSystemRole: true,
  },
  {
    code: 'ADMIN',
    name: 'Administrator',
    description:
      'Platform administrator with user, security, audit, and governance permissions',
    isSystemRole: true,
  },
  {
    code: 'COUNSELOR',
    name: 'Counselor',
    description:
      'Platform counselor who guides students on academic pathways, admissions, and examinations',
    isSystemRole: true,
  },
] as const;

export const PERMISSION_DEFINITIONS = [
  // Student / Own-resource permissions
  { code: 'profile.read_own', name: 'Read Own Profile', module: 'profiles' },
  {
    code: 'profile.update_own',
    name: 'Update Own Profile',
    module: 'profiles',
  },
  {
    code: 'students.read_own',
    name: 'Read Own Student Profile',
    module: 'students',
  },
  {
    code: 'students.update_own',
    name: 'Update Own Student Profile',
    module: 'students',
  },
  {
    code: 'students.education.manage_own',
    name: 'Manage Own Education History',
    module: 'students',
  },
  {
    code: 'students.preferences.manage_own',
    name: 'Manage Own Education Preferences',
    module: 'students',
  },
  {
    code: 'students.examinations.manage_own',
    name: 'Manage Own Examination Records',
    module: 'students',
  },
  { code: 'sessions.read_own', name: 'Read Own Sessions', module: 'sessions' },
  {
    code: 'sessions.revoke_own',
    name: 'Revoke Own Sessions',
    module: 'sessions',
  },
  {
    code: 'consent.manage_own',
    name: 'Manage Own Consent & Preferences',
    module: 'consent',
  },
  {
    code: 'account.deletion.request_own',
    name: 'Request Own Account Deletion',
    module: 'users',
  },

  // Administrative & future-module governance permissions
  { code: 'users.read', name: 'Read Users & Students', module: 'users' },
  { code: 'users.update', name: 'Update User Accounts', module: 'users' },
  { code: 'users.suspend', name: 'Suspend User Accounts', module: 'users' },
  {
    code: 'users.reactivate',
    name: 'Reactivate User Accounts',
    module: 'users',
  },
  {
    code: 'users.revoke_sessions',
    name: 'Revoke User Sessions',
    module: 'sessions',
  },
  { code: 'roles.read', name: 'Read Roles', module: 'roles' },
  { code: 'permissions.read', name: 'Read Permissions', module: 'permissions' },
  {
    code: 'institutions.read',
    name: 'Read Institutions',
    module: 'institutions',
  },
  {
    code: 'institutions.create',
    name: 'Create Institutions',
    module: 'institutions',
  },
  {
    code: 'institutions.update',
    name: 'Update Institutions',
    module: 'institutions',
  },
  {
    code: 'institutions.verify',
    name: 'Verify Institutions',
    module: 'institutions',
  },
  {
    code: 'institutions.publish',
    name: 'Publish Institutions',
    module: 'institutions',
  },
  {
    code: 'institutions.archive',
    name: 'Archive Institutions',
    module: 'institutions',
  },
  {
    code: 'universities.manage',
    name: 'Manage Universities',
    module: 'universities',
  },
  { code: 'programmes.read', name: 'Read Programmes', module: 'programmes' },
  {
    code: 'programmes.create',
    name: 'Create Programmes',
    module: 'programmes',
  },
  {
    code: 'programmes.update',
    name: 'Update Programmes',
    module: 'programmes',
  },
  {
    code: 'programmes.verify',
    name: 'Verify Programmes',
    module: 'programmes',
  },
  {
    code: 'programmes.publish',
    name: 'Publish Programmes',
    module: 'programmes',
  },
  {
    code: 'examinations.read',
    name: 'Read Examinations',
    module: 'examinations',
  },
  {
    code: 'examinations.create',
    name: 'Create Examinations',
    module: 'examinations',
  },
  {
    code: 'examinations.update',
    name: 'Update Examinations',
    module: 'examinations',
  },
  {
    code: 'examinations.verify',
    name: 'Verify Examinations',
    module: 'examinations',
  },
  {
    code: 'examinations.publish',
    name: 'Publish Examinations',
    module: 'examinations',
  },
  {
    code: 'imports.create',
    name: 'Create Bulk Import Batches',
    module: 'imports',
  },
  { code: 'imports.read', name: 'Read Bulk Import Batches', module: 'imports' },
  {
    code: 'imports.approve',
    name: 'Approve Bulk Import Batches',
    module: 'imports',
  },
  { code: 'cms.manage', name: 'Manage Content & Policies', module: 'cms' },
  {
    code: 'reports.read',
    name: 'Read Platform Statistics & Reports',
    module: 'reports',
  },
  {
    code: 'audit_logs.read',
    name: 'Read Audit Logs & Security Events',
    module: 'audit_logs',
  },
  {
    code: 'settings.manage',
    name: 'Manage System Settings',
    module: 'settings',
  },
] as const;

export const STUDENT_PERMISSION_CODES: readonly string[] = [
  'profile.read_own',
  'profile.update_own',
  'students.read_own',
  'students.update_own',
  'students.education.manage_own',
  'students.preferences.manage_own',
  'students.examinations.manage_own',
  'sessions.read_own',
  'sessions.revoke_own',
  'consent.manage_own',
  'account.deletion.request_own',
];

export const ADMIN_PERMISSION_CODES: readonly string[] = [
  'profile.read_own',
  'profile.update_own',
  'sessions.read_own',
  'sessions.revoke_own',
  'users.read',
  'users.update',
  'users.suspend',
  'users.reactivate',
  'users.revoke_sessions',
  'roles.read',
  'permissions.read',
  'institutions.read',
  'institutions.create',
  'institutions.update',
  'institutions.verify',
  'institutions.publish',
  'institutions.archive',
  'universities.manage',
  'programmes.read',
  'programmes.create',
  'programmes.update',
  'programmes.verify',
  'programmes.publish',
  'examinations.read',
  'examinations.create',
  'examinations.update',
  'examinations.verify',
  'examinations.publish',
  'imports.create',
  'imports.read',
  'imports.approve',
  'cms.manage',
  'reports.read',
  'audit_logs.read',
  'settings.manage',
];

export const CONSENT_POLICY_SEEDS = [
  {
    consentType: ConsentType.TERMS_OF_SERVICE,
    version: '1.0.0',
    title: 'EducareUs Terms of Service',
    summary:
      'Governs platform usage for educational discovery, exam tracking, and student account services.',
    documentUrl: 'https://educareus.in/legal/terms-v1',
    isMandatory: true,
    isActive: true,
    effectiveFrom: new Date('2026-01-01T00:00:00.000Z'),
  },
  {
    consentType: ConsentType.PRIVACY_POLICY,
    version: '1.0.0',
    title: 'EducareUs Privacy Policy',
    summary:
      'Describes personal, academic, and security data processing, retention, and deletion rights.',
    documentUrl: 'https://educareus.in/legal/privacy-v1',
    isMandatory: true,
    isActive: true,
    effectiveFrom: new Date('2026-01-01T00:00:00.000Z'),
  },
  {
    consentType: ConsentType.DATA_PROCESSING,
    version: '1.0.0',
    title: 'Educational Profile Processing Consent',
    summary:
      'Consent to store and process academic history, educational preferences, and examination scores for personalised guidance.',
    documentUrl: 'https://educareus.in/legal/data-processing-v1',
    isMandatory: true,
    isActive: true,
    effectiveFrom: new Date('2026-01-01T00:00:00.000Z'),
  },
  {
    consentType: ConsentType.MARKETING_COMMUNICATION,
    version: '1.0.0',
    title: 'Optional Admission & Scholarship Updates',
    summary:
      'Optional consent to receive non-essential admission alerts, exam reminders, and scholarship updates.',
    documentUrl: 'https://educareus.in/legal/marketing-v1',
    isMandatory: false,
    isActive: true,
    effectiveFrom: new Date('2026-01-01T00:00:00.000Z'),
  },
] as const;

export interface RbacSeedSummary {
  roles: number;
  permissions: number;
  studentRolePermissions: number;
  adminRolePermissions: number;
  consentPolicies: number;
}

export async function seedRbacAndConsents(
  prisma: PrismaClient,
): Promise<RbacSeedSummary> {
  const roleMap = new Map<string, string>();
  for (const roleDef of SYSTEM_ROLES) {
    const role = await prisma.role.upsert({
      where: { code: roleDef.code },
      update: {
        name: roleDef.name,
        description: roleDef.description,
        isSystemRole: roleDef.isSystemRole,
      },
      create: roleDef,
    });
    roleMap.set(role.code, role.id);
  }

  const permissionMap = new Map<string, string>();
  for (const permDef of PERMISSION_DEFINITIONS) {
    const perm = await prisma.permission.upsert({
      where: { code: permDef.code },
      update: {
        name: permDef.name,
        module: permDef.module,
      },
      create: permDef,
    });
    permissionMap.set(perm.code, perm.id);
  }

  const studentRoleId = roleMap.get('STUDENT')!;
  const adminRoleId = roleMap.get('ADMIN')!;
  const counselorRoleId = roleMap.get('COUNSELOR')!;

  const syncRolePermissions = async (
    roleId: string,
    permissionCodes: readonly string[],
  ): Promise<number> => {
    const targetPermissionIds = permissionCodes
      .map((code) => permissionMap.get(code))
      .filter((id): id is string => Boolean(id));

    await prisma.rolePermission.deleteMany({
      where: {
        roleId,
        permissionId: { notIn: targetPermissionIds },
      },
    });

    for (const permissionId of targetPermissionIds) {
      await prisma.rolePermission.upsert({
        where: {
          roleId_permissionId: { roleId, permissionId },
        },
        update: {},
        create: { roleId, permissionId },
      });
    }

    return targetPermissionIds.length;
  };

  const studentRolePermissions = await syncRolePermissions(
    studentRoleId,
    STUDENT_PERMISSION_CODES,
  );
  const adminRolePermissions = await syncRolePermissions(
    adminRoleId,
    ADMIN_PERMISSION_CODES,
  );
  await syncRolePermissions(counselorRoleId, [
    'profile.read_own',
    'profile.update_own',
    'sessions.read_own',
    'sessions.revoke_own',
  ]);

  for (const policy of CONSENT_POLICY_SEEDS) {
    await prisma.consentPolicyVersion.upsert({
      where: {
        consentType_version: {
          consentType: policy.consentType,
          version: policy.version,
        },
      },
      update: {
        title: policy.title,
        summary: policy.summary,
        documentUrl: policy.documentUrl,
        isMandatory: policy.isMandatory,
        isActive: policy.isActive,
      },
      create: policy,
    });
  }

  return {
    roles: SYSTEM_ROLES.length,
    permissions: PERMISSION_DEFINITIONS.length,
    studentRolePermissions,
    adminRolePermissions,
    consentPolicies: CONSENT_POLICY_SEEDS.length,
  };
}
