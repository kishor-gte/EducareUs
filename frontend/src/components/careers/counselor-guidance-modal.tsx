'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery } from '@tanstack/react-query';
import { MessageSquare, ShieldCheck, UserCheck, X } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/providers/auth-provider';
import { careersService } from '@/services/careers.service';
import { studentService } from '@/services/student.service';

export function CounselorGuidanceModal({
  open,
  onClose,
  careerSlug,
  careerTitle,
  shareRoadmapId,
}: {
  open: boolean;
  onClose: () => void;
  careerSlug: string;
  careerTitle: string;
  shareRoadmapId?: string;
}) {
  const { isAuthenticated, user } = useAuth();
  const isStudent = isAuthenticated && user?.role?.toUpperCase() === 'STUDENT';

  const [consentConfirmed, setConsentConfirmed] = useState(false);
  const [note, setNote] = useState('');

  const counselorQuery = useQuery({
    queryKey: ['student-assigned-counselor'],
    queryFn: () => studentService.getAssignedCounselor(),
    enabled: open && isStudent,
  });

  const sendMutation = useMutation({
    mutationFn: () =>
      careersService.requestCounselorGuidance({
        careerSlug,
        careerTitle,
        shareRoadmapId,
        message: note.trim() || undefined,
        consentConfirmed,
      }),
    onSuccess: () => {
      toast.success(
        'Career guidance request sent to your assigned counsellor!',
      );
      onClose();
    },
    onError: (err) => {
      toast.error(
        err instanceof Error
          ? err.message
          : 'Could not send request to counsellor.',
      );
    },
  });

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
    >
      <div className="w-full max-w-lg rounded-2xl bg-white border border-[var(--color-border)] shadow-xl p-5 sm:p-6 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <UserCheck className="h-5 w-5" />
            </span>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Expert Career &amp; Admission Counselling
              </h3>
              <p className="text-xs text-slate-500">
                Topic: {careerTitle}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1 text-slate-400 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {!isStudent ? (
          <div className="rounded-xl bg-[var(--color-bg)] p-4 text-center space-y-3">
            <p className="text-xs text-slate-600">
              Sign in as a verified student to connect with your assigned
              EducareUs counsellor.
            </p>
            <Link href="/login">
              <Button size="sm">Sign In</Button>
            </Link>
          </div>
        ) : (
          <>
            {counselorQuery.data && (
              <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-3.5 flex items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase text-slate-500">
                    Your Assigned Counsellor
                  </p>
                  <p className="text-sm font-bold text-slate-900">
                    {counselorQuery.data.fullName}
                  </p>
                </div>
                <Link href="/student/messages">
                  <Button size="sm" variant="outline">
                    <MessageSquare className="h-3.5 w-3.5" />
                    Open Chat
                  </Button>
                </Link>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Message for Counsellor (optional)
              </label>
              <textarea
                rows={3}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Share your questions about courses, admission eligibility, or next steps..."
                className="w-full rounded-lg border border-[var(--color-border)] p-2.5 text-xs"
                maxLength={1000}
              />
            </div>

            <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={consentConfirmed}
                onChange={(e) => setConsentConfirmed(e.target.checked)}
                className="mt-0.5 rounded border-slate-300 text-indigo-600"
              />
              <span>
                <ShieldCheck className="inline h-3.5 w-3.5 text-emerald-600 mr-1" />
                I consent to sharing this career interest
                {shareRoadmapId ? ' and my selected roadmap' : ''} with my
                assigned counsellor for personalised admission and career
                guidance.
              </span>
            </label>

            <div className="flex items-center justify-end gap-2 pt-2">
              <Button type="button" variant="outline" size="sm" onClick={onClose}>
                Cancel
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={!consentConfirmed || sendMutation.isPending}
                loading={sendMutation.isPending}
                onClick={() => sendMutation.mutate()}
              >
                Send to Counsellor
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
