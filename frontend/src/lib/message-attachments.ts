import { ApiClientError, getAccessToken } from '@/lib/api-client';
import { getApiBaseUrl } from '@/lib/env';
import type { ApiErrorResponse, ApiSuccessResponse } from '@/types/api';

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const idx = Math.min(
    units.length - 1,
    Math.floor(Math.log(bytes) / Math.log(1024)),
  );
  const value = bytes / Math.pow(1024, idx);
  return `${value >= 10 || idx === 0 ? value.toFixed(0) : value.toFixed(1)} ${units[idx]}`;
}

export function uploadMessageAttachment<T>(
  path: string,
  file: File,
  options?: {
    body?: string;
    replyToMessageId?: string;
    onProgress?: (percent: number) => void;
  },
): Promise<T> {
  return new Promise((resolve, reject) => {
    const formData = new FormData();
    formData.append('file', file);
    if (options?.body?.trim()) {
      formData.append('body', options.body.trim());
    }
    if (options?.replyToMessageId) {
      formData.append('replyToMessageId', options.replyToMessageId);
    }

    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${getApiBaseUrl()}${path}`, true);
    xhr.withCredentials = true;

    const token = getAccessToken();
    if (token) {
      xhr.setRequestHeader('Authorization', `Bearer ${token}`);
    }

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && options?.onProgress) {
        options.onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };

    xhr.onload = () => {
      try {
        const parsed = JSON.parse(xhr.responseText || '{}') as
          | ApiSuccessResponse<T>
          | ApiErrorResponse;
        if (xhr.status >= 200 && xhr.status < 300) {
          if (
            parsed &&
            typeof parsed === 'object' &&
            'success' in parsed &&
            parsed.success
          ) {
            resolve(parsed.data);
          } else {
            resolve(parsed as unknown as T);
          }
          return;
        }
        if (parsed && 'message' in parsed) {
          reject(new ApiClientError(parsed as ApiErrorResponse));
        } else {
          reject(new Error(`Upload failed with status ${xhr.status}`));
        }
      } catch {
        reject(new Error(`Upload failed with status ${xhr.status}`));
      }
    };

    xhr.onerror = () => {
      reject(new Error('Network error while uploading file.'));
    };

    xhr.send(formData);
  });
}

export async function fetchAttachmentBlobUrl(path: string): Promise<string> {
  const token = getAccessToken();
  const res = await fetch(`${getApiBaseUrl()}${path}`, {
    credentials: 'include',
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });
  if (!res.ok) {
    throw new Error(`Failed to load attachment (${res.status})`);
  }
  const blob = await res.blob();
  return URL.createObjectURL(blob);
}

export async function downloadAttachmentFile(
  path: string,
  fileName: string,
): Promise<void> {
  const sep = path.includes('?') ? '&' : '?';
  const url = await fetchAttachmentBlobUrl(`${path}${sep}download=1`);
  try {
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }
}
