'use client';

import React from 'react';
import { CheckCircle2, Info, Sparkles } from 'lucide-react';

export function SourceTrustBadge({
  isVerifiedRecord,
}: {
  isVerifiedRecord: boolean;
}) {
  if (isVerifiedRecord) {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
        <CheckCircle2 className="h-3 w-3" />
        Verified Database Record
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
      <Sparkles className="h-3 w-3" />
      AI-Generated Exploratory Guidance
    </span>
  );
}

export function AiDisclaimerBanner({
  text,
  fallbackReason,
}: {
  text?: string;
  fallbackReason?: string;
}) {
  return (
    <div className="rounded-xl border border-amber-200/80 bg-amber-50/70 px-3.5 py-2.5 text-xs text-amber-900 flex items-start gap-2.5">
      <Info className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
      <div className="space-y-0.5">
        {fallbackReason && (
          <p className="font-semibold text-amber-950">{fallbackReason}</p>
        )}
        <p className="leading-relaxed">
          {text ||
            'AI-generated exploratory guidance based on the Indian education ecosystem. Always verify admission eligibility, deadlines, fees, and statutory licensing with official authorities.'}
        </p>
      </div>
    </div>
  );
}
