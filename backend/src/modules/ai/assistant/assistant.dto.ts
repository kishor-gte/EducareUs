import { IsOptional, IsString, IsObject } from 'class-validator';

export class AssistantMessageDto {
  @IsString()
  message!: string;

  @IsOptional()
  @IsString()
  conversationId?: string;

  @IsOptional()
  @IsObject()
  context?: {
    module?: string;
    recordId?: string;
  };
}

export class ConfirmAssistantActionDto {
  @IsString()
  confirmationId!: string;

  @IsString()
  decision!: 'APPROVE' | 'REJECT';
}
