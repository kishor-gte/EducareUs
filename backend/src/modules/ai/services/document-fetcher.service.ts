import { createHash } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { extname, join, resolve } from 'node:path';
import { HttpStatus, Inject, Injectable } from '@nestjs/common';
import { type ConfigType } from '@nestjs/config';
import { AppException, ErrorCode } from '../../../common';
import { aiConfig } from '../../../config/ai.config';
import { UrlSecurityService } from './url-security.service';

export interface FetchedDocumentResult {
  buffer: Buffer;
  fileName: string;
  mimeType: string;
  fileSizeBytes: number;
  checksumSha256: string;
  storagePath: string;
  finalUrl?: string;
}

const ALLOWED_EXTENSIONS = new Set([
  '.pdf',
  '.xlsx',
  '.csv',
  '.png',
  '.jpg',
  '.jpeg',
  '.html',
]);

@Injectable()
export class DocumentFetcherService {
  private readonly storageRoot = resolve(
    process.cwd(),
    'storage',
    'ai-imports',
  );

  constructor(
    @Inject(aiConfig.KEY)
    private readonly cfg: ConfigType<typeof aiConfig>,
    private readonly urlSecurity: UrlSecurityService,
  ) {}

  private getMaxBytes(): number {
    return (this.cfg.maxDocumentSizeMb || 20) * 1024 * 1024;
  }

  validateFileSignature(
    buffer: Buffer,
    fileName: string,
    mimeType?: string,
  ): string {
    const ext = extname(fileName).toLowerCase();
    const maxBytes = this.getMaxBytes();

    if (buffer.byteLength === 0) {
      throw new AppException('Uploaded or downloaded document is empty', {
        statusCode: HttpStatus.BAD_REQUEST,
        code: ErrorCode.BAD_REQUEST,
      });
    }

    if (buffer.byteLength > maxBytes) {
      throw new AppException(
        `Document exceeds maximum allowed size of ${this.cfg.maxDocumentSizeMb} MB`,
        {
          statusCode: HttpStatus.PAYLOAD_TOO_LARGE,
          code: ErrorCode.BAD_REQUEST,
        },
      );
    }

    // Reject Windows PE executables (.exe/.dll) or ELF binaries
    if (
      (buffer[0] === 0x4d && buffer[1] === 0x5a) || // MZ
      (buffer[0] === 0x7f &&
        buffer[1] === 0x45 &&
        buffer[2] === 0x4c &&
        buffer[3] === 0x46)
    ) {
      throw new AppException('Executable files are strictly forbidden', {
        statusCode: HttpStatus.BAD_REQUEST,
        code: ErrorCode.BAD_REQUEST,
      });
    }

    if (ext === '.pdf' || mimeType?.includes('pdf')) {
      if (buffer.subarray(0, 4).toString('ascii') !== '%PDF') {
        throw new AppException('Invalid PDF file signature', {
          statusCode: HttpStatus.BAD_REQUEST,
          code: ErrorCode.BAD_REQUEST,
        });
      }
      return 'application/pdf';
    }

    if (ext === '.png' || mimeType === 'image/png') {
      if (
        buffer[0] !== 0x89 ||
        buffer[1] !== 0x50 ||
        buffer[2] !== 0x4e ||
        buffer[3] !== 0x47
      ) {
        throw new AppException('Invalid PNG file signature', {
          statusCode: HttpStatus.BAD_REQUEST,
          code: ErrorCode.BAD_REQUEST,
        });
      }
      return 'image/png';
    }

    if (ext === '.jpg' || ext === '.jpeg' || mimeType === 'image/jpeg') {
      if (buffer[0] !== 0xff || buffer[1] !== 0xd8 || buffer[2] !== 0xff) {
        throw new AppException('Invalid JPEG file signature', {
          statusCode: HttpStatus.BAD_REQUEST,
          code: ErrorCode.BAD_REQUEST,
        });
      }
      return 'image/jpeg';
    }

    if (ext === '.xlsx' || mimeType?.includes('spreadsheetml')) {
      // XLSX is a ZIP container (PK\x03\x04)
      if (buffer[0] !== 0x50 || buffer[1] !== 0x4b) {
        throw new AppException('Invalid XLSX file signature', {
          statusCode: HttpStatus.BAD_REQUEST,
          code: ErrorCode.BAD_REQUEST,
        });
      }
      return 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
    }

    if (ext === '.csv' || mimeType?.includes('csv')) {
      return 'text/csv';
    }

    if (mimeType?.includes('html') || ext === '.html' || ext === '.htm') {
      return 'text/html';
    }

    if (!ALLOWED_EXTENSIONS.has(ext) && !mimeType?.startsWith('text/')) {
      throw new AppException('Unsupported document file type', {
        statusCode: HttpStatus.BAD_REQUEST,
        code: ErrorCode.BAD_REQUEST,
      });
    }

    return mimeType || 'application/octet-stream';
  }

  async storeUploadedBuffer(params: {
    buffer: Buffer;
    fileName: string;
    mimeType?: string;
    batchId: string;
  }): Promise<FetchedDocumentResult> {
    const validatedMime = this.validateFileSignature(
      params.buffer,
      params.fileName,
      params.mimeType,
    );
    const checksum = createHash('sha256').update(params.buffer).digest('hex');
    const safeName = params.fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
    const dir = join(this.storageRoot, params.batchId);
    await mkdir(dir, { recursive: true });
    const storagePath = join(dir, `${checksum.slice(0, 12)}-${safeName}`);
    await writeFile(storagePath, params.buffer);

    return {
      buffer: params.buffer,
      fileName: safeName,
      mimeType: validatedMime,
      fileSizeBytes: params.buffer.byteLength,
      checksumSha256: checksum,
      storagePath,
    };
  }

  async fetchFromUrl(
    rawUrl: string,
    batchId: string,
  ): Promise<FetchedDocumentResult> {
    let currentUrl = await this.urlSecurity.assertSafePublicUrl(rawUrl);
    const maxRedirects = 5;
    let response: Response | null = null;

    for (let i = 0; i <= maxRedirects; i++) {
      response = await fetch(currentUrl.toString(), {
        method: 'GET',
        redirect: 'manual',
        signal: AbortSignal.timeout(Math.min(this.cfg.requestTimeoutMs, 45000)),
        headers: {
          'User-Agent': 'EducareUs-OfficialDataEngine/1.0',
          Accept:
            'application/pdf,text/html,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,*/*;q=0.8',
        },
      });

      if (response.status >= 300 && response.status < 400) {
        const location = response.headers.get('location');
        if (!location) {
          throw new AppException('Invalid redirect response from source URL', {
            statusCode: HttpStatus.BAD_GATEWAY,
            code: ErrorCode.BAD_REQUEST,
          });
        }
        const nextResolved = new URL(location, currentUrl).toString();
        currentUrl = await this.urlSecurity.assertSafePublicUrl(nextResolved);
        continue;
      }
      break;
    }

    if (!response || !response.ok) {
      throw new AppException(
        `Source URL returned HTTP ${response?.status ?? 'error'}`,
        {
          statusCode: HttpStatus.BAD_GATEWAY,
          code: ErrorCode.PROVIDER_UNAVAILABLE,
        },
      );
    }

    const contentLength = Number(response.headers.get('content-length') ?? 0);
    if (contentLength > this.getMaxBytes()) {
      throw new AppException(
        `Remote document exceeds maximum size of ${this.cfg.maxDocumentSizeMb} MB`,
        {
          statusCode: HttpStatus.PAYLOAD_TOO_LARGE,
          code: ErrorCode.BAD_REQUEST,
        },
      );
    }

    const arrayBuffer = await response.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const contentType = response.headers
      .get('content-type')
      ?.split(';')[0]
      ?.trim();
    const urlPathName = currentUrl.pathname.split('/').pop() || 'source.html';

    const stored = await this.storeUploadedBuffer({
      buffer,
      fileName: urlPathName,
      mimeType: contentType,
      batchId,
    });

    return {
      ...stored,
      finalUrl: currentUrl.toString(),
    };
  }
}
