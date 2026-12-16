import { Global, Module } from '@nestjs/common';
import { type ConfigType } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { ThrottlerModule } from '@nestjs/throttler';
import type { StringValue } from 'ms';
import { appConfig } from '../../config/app.config';
import { authConfig } from '../../config/auth.config';
import { AppThrottlerGuard } from './app-throttler.guard';
import { CryptoService } from './crypto.service';
import { PasswordService } from './password.service';
import { TotpService } from './totp.service';

@Global()
@Module({
  imports: [
    ThrottlerModule.forRootAsync({
      inject: [appConfig.KEY],
      useFactory: (cfg: ConfigType<typeof appConfig>) => ({
        throttlers: [
          {
            name: 'default',
            ttl: cfg.throttleTtl,
            limit: cfg.throttleLimit,
          },
        ],
      }),
    }),
    PassportModule.register({
      defaultStrategy: 'jwt',
    }),
    JwtModule.registerAsync({
      inject: [authConfig.KEY],
      useFactory: (cfg: ConfigType<typeof authConfig>) => ({
        secret: cfg.jwtAccessSecret,
        signOptions: {
          expiresIn: cfg.jwtAccessExpiry as StringValue,
          issuer: cfg.jwtIssuer,
          audience: cfg.jwtAudience,
        },
      }),
    }),
  ],
  providers: [
    CryptoService,
    PasswordService,
    TotpService,
    {
      provide: APP_GUARD,
      useClass: AppThrottlerGuard,
    },
  ],
  exports: [
    ThrottlerModule,
    PassportModule,
    JwtModule,
    CryptoService,
    PasswordService,
    TotpService,
  ],
})
export class SecurityModule {}
