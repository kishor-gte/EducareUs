import {
  IsBoolean,
  IsIn,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';

export class CallInitiateDto {
  @IsUUID()
  targetUserId!: string;

  @IsIn(['VOICE', 'VIDEO'])
  callType!: 'VOICE' | 'VIDEO';
}

export class CallIdDto {
  @IsUUID()
  callId!: string;
}

export class CallTerminateDto {
  @IsUUID()
  callId!: string;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  reason?: string;
}

export class CallOfferDto {
  @IsUUID()
  callId!: string;

  @IsObject()
  sdp!: Record<string, unknown>;
}

export class CallAnswerDto {
  @IsUUID()
  callId!: string;

  @IsObject()
  sdp!: Record<string, unknown>;
}

export class CallIceCandidateDto {
  @IsUUID()
  callId!: string;

  @IsObject()
  candidate!: Record<string, unknown>;
}

export class CallMediaStateDto {
  @IsUUID()
  callId!: string;

  @IsOptional()
  @IsBoolean()
  muted?: boolean;

  @IsOptional()
  @IsBoolean()
  cameraOff?: boolean;
}
