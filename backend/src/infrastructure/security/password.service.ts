import { HttpStatus, Injectable } from '@nestjs/common';
import * as argon2 from 'argon2';
import { ErrorCode } from '../../common/enums/error-code.enum';
import { AppException } from '../../common/exceptions/app.exception';
import { validatePasswordPolicy } from '../../common/utils/normalization.util';

@Injectable()
export class PasswordService {
  async hash(password: string): Promise<string> {
    validatePasswordPolicy(password);
    return argon2.hash(password, {
      type: argon2.argon2id,
      memoryCost: 65536,
      timeCost: 3,
      parallelism: 4,
    });
  }

  async verify(passwordHash: string, plainPassword: string): Promise<boolean> {
    if (
      typeof plainPassword !== 'string' ||
      plainPassword.length === 0 ||
      plainPassword.length > 128
    ) {
      if (typeof plainPassword === 'string' && plainPassword.length > 128) {
        throw new AppException('Password exceeds maximum allowed length', {
          statusCode: HttpStatus.BAD_REQUEST,
          code: ErrorCode.VALIDATION_ERROR,
        });
      }
      return false;
    }

    try {
      return await argon2.verify(passwordHash, plainPassword);
    } catch {
      return false;
    }
  }
}
