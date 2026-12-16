import type { AccountStatus } from '../../generated/prisma/client';

export interface AuthenticatedUser {
  userId: string;
  sessionId: string;
  role: 'STUDENT' | 'ADMIN' | 'COUNSELOR';
  accountStatus: AccountStatus;
  mobileVerified: boolean;
  emailVerified: boolean;
  mfaEnabled: boolean;
  mfaVerifiedInSession: boolean;
  permissions: string[];
}

export interface JwtAccessPayload {
  sub: string;
  sid: string;
  role: 'STUDENT' | 'ADMIN' | 'COUNSELOR';
  mfaVerified?: boolean;
  tokenType: 'access';
  iat?: number;
  exp?: number;
  iss?: string;
  aud?: string;
}
