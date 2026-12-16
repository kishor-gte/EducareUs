import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import { OtpPurpose } from '../../../common/enums/error-code.enum';

export class RegisterStudentDto {
  @ApiProperty({ example: 'Aarav Sharma', minLength: 2, maxLength: 160 })
  @IsString()
  @IsNotEmpty()
  @MinLength(2)
  @MaxLength(160)
  fullName!: string;

  @ApiProperty({
    description: '10-digit Indian mobile number or E.164 +91 number',
    example: '9876543210',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(20)
  mobileNumber!: string;

  @ApiPropertyOptional({ example: 'aarav.sharma@example.com' })
  @IsOptional()
  @IsEmail()
  @MaxLength(255)
  email?: string;

  @ApiProperty({
    description:
      '8-128 chars with uppercase, lowercase, numeric, and special characters',
    example: 'Educare@2026!',
  })
  @IsString()
  @IsNotEmpty()
  @MinLength(8)
  @MaxLength(128)
  password!: string;

  @ApiProperty({ example: 'Educare@2026!' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(128)
  confirmPassword!: string;

  @ApiProperty({ example: true })
  @IsBoolean()
  termsAccepted!: boolean;

  @ApiProperty({ example: true })
  @IsBoolean()
  privacyAccepted!: boolean;

  @ApiPropertyOptional({
    description: 'Optional marketing consent (never preselected)',
    default: false,
  })
  @IsOptional()
  @IsBoolean()
  marketingOptIn?: boolean;
}

export class SendOtpDto {
  @ApiProperty({ example: '9876543210' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(20)
  mobileNumber!: string;

  @ApiProperty({ enum: OtpPurpose, example: OtpPurpose.LOGIN })
  @IsEnum(OtpPurpose)
  purpose!: OtpPurpose;
}

export class VerifyOtpDto {
  @ApiProperty({ example: '9876543210' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(20)
  mobileNumber!: string;

  @ApiProperty({ example: '123456' })
  @IsString()
  @Matches(/^\d{6}$/, { message: 'OTP must be a 6-digit numeric code' })
  otp!: string;

  @ApiProperty({
    enum: [
      OtpPurpose.REGISTRATION,
      OtpPurpose.MOBILE_VERIFICATION,
      OtpPurpose.RECOVERY,
    ],
    example: OtpPurpose.REGISTRATION,
  })
  @IsEnum(OtpPurpose)
  purpose!: OtpPurpose;

  @ApiPropertyOptional({ example: 'Chrome on Windows' })
  @IsOptional()
  @IsString()
  @MaxLength(128)
  deviceName?: string;
}

export class StudentLoginDto {
  @ApiPropertyOptional({ example: 'aarav.sharma@example.com' })
  @IsOptional()
  @IsEmail()
  @MaxLength(255)
  email?: string;

  @ApiPropertyOptional({ example: '9876543210' })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  mobileNumber?: string;

  @ApiProperty({ example: 'Educare@2026!' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(128)
  password!: string;

  @ApiPropertyOptional({ example: 'Chrome on Windows' })
  @IsOptional()
  @IsString()
  @MaxLength(128)
  deviceName?: string;
}

export class StudentOtpLoginDto {
  @ApiProperty({ example: '9876543210' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(20)
  mobileNumber!: string;

  @ApiProperty({ example: '123456' })
  @IsString()
  @Matches(/^\d{6}$/, { message: 'OTP must be a 6-digit numeric code' })
  otp!: string;

  @ApiPropertyOptional({ example: 'Android Mobile' })
  @IsOptional()
  @IsString()
  @MaxLength(128)
  deviceName?: string;
}

export class AdminLoginDto {
  @ApiProperty({ example: 'admin@educareus.in' })
  @IsEmail()
  @MaxLength(255)
  email!: string;

  @ApiProperty({ example: 'StrongAdminPass@2026!' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(128)
  password!: string;

  @ApiPropertyOptional({ example: 'Admin Workstation' })
  @IsOptional()
  @IsString()
  @MaxLength(128)
  deviceName?: string;
}

export class CounselorLoginDto {
  @ApiProperty({ example: 'counselor@educareus.in' })
  @IsEmail()
  @MaxLength(255)
  email!: string;

  @ApiProperty({ example: 'CounselorPass@2026!' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(128)
  password!: string;

  @ApiPropertyOptional({ example: 'EducareUs Web' })
  @IsOptional()
  @IsString()
  @MaxLength(128)
  deviceName?: string;
}

export class AdminMfaVerifyDto {
  @ApiProperty({
    description: 'Short-lived MFA challenge token from admin login',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(256)
  challengeToken!: string;

  @ApiPropertyOptional({ example: '654321' })
  @IsOptional()
  @IsString()
  @Matches(/^\d{6}$/, { message: 'TOTP code must be 6 digits' })
  totpCode?: string;

  @ApiPropertyOptional({ example: 'A1B2C-3D4E5' })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  recoveryCode?: string;

  @ApiPropertyOptional({ example: 'Admin Workstation' })
  @IsOptional()
  @IsString()
  @MaxLength(128)
  deviceName?: string;
}

export class AdminMfaConfirmDto {
  @ApiProperty({ example: '654321' })
  @IsString()
  @Matches(/^\d{6}$/, { message: 'TOTP code must be 6 digits' })
  totpCode!: string;
}

export class RefreshTokenDto {
  @ApiPropertyOptional({
    description:
      'Refresh token (optional if transmitted via HttpOnly refresh cookie)',
  })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  refreshToken?: string;
}

export class VerifyEmailDto {
  @ApiProperty({ description: 'Single-use email verification token' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(256)
  token!: string;
}

export class ForgotPasswordDto {
  @ApiProperty({ example: 'aarav.sharma@example.com' })
  @IsEmail()
  @MaxLength(255)
  email!: string;
}

export class ResetPasswordDto {
  @ApiProperty({ description: 'Single-use password reset token' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(256)
  token!: string;

  @ApiProperty({ example: 'NewStrongPass@2026!' })
  @IsString()
  @IsNotEmpty()
  @MinLength(8)
  @MaxLength(128)
  newPassword!: string;

  @ApiProperty({ example: 'NewStrongPass@2026!' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(128)
  confirmPassword!: string;
}

export class ChangePasswordDto {
  @ApiProperty({ example: 'Educare@2026!' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(128)
  currentPassword!: string;

  @ApiProperty({ example: 'NewStrongPass@2026!' })
  @IsString()
  @IsNotEmpty()
  @MinLength(8)
  @MaxLength(128)
  newPassword!: string;

  @ApiProperty({ example: 'NewStrongPass@2026!' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(128)
  confirmPassword!: string;
}
