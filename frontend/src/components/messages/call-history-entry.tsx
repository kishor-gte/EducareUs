'use client';

import React from 'react';
import {
  Phone,
  PhoneIncoming,
  PhoneMissed,
  PhoneOutgoing,
  Video,
} from 'lucide-react';
import type { CallSessionRecord } from '@/services/calls.service';

function formatCallDuration(seconds: number): string {
  const mins = String(Math.floor(seconds / 60)).padStart(2, '0');
  const secs = String(seconds % 60).padStart(2, '0');
  return `${mins}:${secs}`;
}

export function CallHistoryEntry({
  call,
  canCallBack,
  onCallBack,
}: {
  call: CallSessionRecord;
  canCallBack: boolean;
  onCallBack: (callType: 'VOICE' | 'VIDEO') => void;
}) {
  const isVideo = call.callType === 'VIDEO';
  const typeLabel = isVideo ? 'video call' : 'voice call';
  const directionLabel = call.isOutgoing ? 'Outgoing' : 'Incoming';

  let label: string;
  let toneClass =
    'bg-white border-[var(--color-border)] text-[var(--color-text-secondary)]';

  switch (call.status) {
    case 'ENDED':
    case 'DISCONNECTED':
    case 'CONNECTED':
      label =
        call.durationSeconds > 0
          ? `${directionLabel} ${typeLabel} — ${formatCallDuration(call.durationSeconds)}`
          : `${directionLabel} ${typeLabel}`;
      break;
    case 'MISSED':
      label = `Missed ${typeLabel}`;
      toneClass = 'bg-rose-50 border-rose-200 text-rose-700';
      break;
    case 'DECLINED':
      label = 'Call declined';
      toneClass = 'bg-rose-50 border-rose-200 text-rose-700';
      break;
    case 'CANCELLED':
      label = 'Call cancelled';
      break;
    case 'FAILED':
      label = 'Call failed';
      toneClass = 'bg-amber-50 border-amber-200 text-amber-800';
      break;
    default:
      label = `${directionLabel} ${typeLabel}`;
  }

  const Icon = isVideo
    ? Video
    : call.status === 'MISSED' || call.status === 'DECLINED'
      ? PhoneMissed
      : call.isOutgoing
        ? PhoneOutgoing
        : PhoneIncoming;

  return (
    <div className="flex justify-center">
      <div
        className={`inline-flex flex-wrap items-center gap-2 px-3 py-1.5 rounded-full text-xs border shadow-2xs ${toneClass}`}
      >
        <Icon className="h-3.5 w-3.5 shrink-0" />
        <span className="font-medium">{label}</span>
        <span className="text-[10px] opacity-75">
          {new Date(call.initiatedAt).toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          })}
        </span>
        {call.status === 'MISSED' && !call.isOutgoing && (
          <button
            type="button"
            disabled={!canCallBack}
            onClick={() => onCallBack(call.callType)}
            className="ml-1 inline-flex items-center gap-1 rounded-full bg-indigo-600 px-2 py-0.5 text-[10px] font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            <Phone className="h-2.5 w-2.5" />
            Call Back
          </button>
        )}
      </div>
    </div>
  );
}
