'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, CheckCircle2, Trophy } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge, Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { ErrorState, Skeleton } from '@/components/ui/states';
import { ApiClientError } from '@/lib/api-client';
import {
  formatINR,
  scholarshipExamsService,
} from '@/services/scholarship-exams.service';

export default function StudentExamResultPage() {
  const params = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const examId = params.id;

  const [claimForm, setClaimForm] = useState({
    beneficiaryName: '',
    bankAccountNumber: '',
    ifscCode: '',
    upiId: '',
    verificationDocUrl: '',
    isMinor: false,
    guardianName: '',
    guardianRelation: '',
    guardianConsentGiven: false,
  });

  const resultQuery = useQuery({
    queryKey: ['student-scholarship-result', examId],
    queryFn: () => scholarshipExamsService.getStudentResult(examId),
  });

  const claimMut = useMutation({
    mutationFn: () => scholarshipExamsService.submitClaim(examId, claimForm),
    onSuccess: () => {
      toast.success('Scholarship claim submitted securely! Payout details are encrypted.');
      void queryClient.invalidateQueries({ queryKey: ['student-scholarship-result', examId] });
    },
    onError: (err) => toast.error(err instanceof ApiClientError ? err.message : 'Claim failed'),
  });

  if (resultQuery.isLoading) {
    return <Skeleton className="h-72 w-full rounded-xl" />;
  }
  if (resultQuery.isError || !resultQuery.data) {
    return <ErrorState message="Unable to load result." onRetry={() => void resultQuery.refetch()} />;
  }

  const data = resultQuery.data;

  return (
    <div className="w-full min-w-0 max-w-4xl space-y-5">
      <Link href="/student/scholarship-exams" className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 hover:underline">
        <ArrowLeft className="h-4 w-4" /> My Scholarship Exams
      </Link>

      {!data.published ? (
        <Card className="p-8 text-center space-y-2">
          <CheckCircle2 className="h-10 w-10 text-emerald-600 mx-auto" />
          <h1 className="text-xl font-bold">{data.examTitle}</h1>
          <p className="text-sm text-slate-600">{data.message}</p>
        </Card>
      ) : (
        <>
          <Card className="p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h1 className="text-xl font-extrabold text-[#14254C]">{data.exam?.title}</h1>
              <Badge variant={data.result?.passed ? 'success' : 'error'}>
                {data.result?.passed ? 'PASSED' : 'NOT QUALIFIED'}
              </Badge>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
              <div className="p-3 rounded-xl bg-indigo-50 border border-indigo-200">
                <p className="text-xl font-extrabold text-indigo-900">{data.result?.finalScore} / {data.result?.totalMarks}</p>
                <p className="text-xs text-indigo-700">Score</p>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border">
                <p className="text-xl font-extrabold">#{data.result?.rank ?? '—'}</p>
                <p className="text-xs text-slate-600">Rank</p>
              </div>
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
                <p className="text-xl font-extrabold text-emerald-900">{data.result?.percentage}%</p>
                <p className="text-xs text-emerald-700">Percentage</p>
              </div>
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200">
                <p className="text-xl font-extrabold text-amber-900">{data.result?.accuracy}%</p>
                <p className="text-xs text-amber-700">Accuracy</p>
              </div>
            </div>
          </Card>

          {data.winner && (
            <Card className="p-6 space-y-4 border-amber-300 bg-amber-50/40">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <h2 className="text-base font-extrabold text-amber-950 flex items-center gap-2">
                  <Trophy className="h-5 w-5 text-amber-600" />
                  Congratulations! Rank #{data.winner.rankNumber} Winner — {formatINR(data.winner.amountInr)}
                </h2>
                <Badge variant="success">
                  {data.winner.claim?.status.replace(/_/g, ' ') ?? 'WINNER SELECTED'}
                </Badge>
              </div>

              {data.winner.claim ? (
                <div className="text-xs space-y-1 text-amber-950 bg-white rounded-xl p-4 border">
                  <p><strong>Bank:</strong> {data.winner.claim.bankAccountMasked ?? '—'} • <strong>IFSC:</strong> {data.winner.claim.ifscMasked ?? '—'}</p>
                  <p><strong>UPI:</strong> {data.winner.claim.upiIdMasked ?? '—'}</p>
                  {data.winner.claim.payouts.length > 0 && (
                    <div className="pt-2 border-t mt-2">
                      {data.winner.claim.payouts.map((p) => (
                        <p key={p.id}>
                          <strong>{p.status}</strong> • Ref: {p.transactionRef ?? 'Pending'} • Receipt: {p.receiptNumber ?? 'Pending'}
                        </p>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-3 bg-white rounded-xl p-4 border">
                  <p className="text-xs text-slate-600">
                    Submit your payout details to claim your scholarship. All financial fields are encrypted at rest with AES-256-GCM.
                  </p>
                  <div className="grid sm:grid-cols-2 gap-3">
                    <Input
                      value={claimForm.beneficiaryName}
                      onChange={(e) => setClaimForm((f) => ({ ...f, beneficiaryName: e.target.value }))}
                      placeholder="Beneficiary Full Name *"
                    />
                    <Input
                      value={claimForm.bankAccountNumber}
                      onChange={(e) => setClaimForm((f) => ({ ...f, bankAccountNumber: e.target.value }))}
                      placeholder="Bank Account Number"
                    />
                    <Input
                      value={claimForm.ifscCode}
                      onChange={(e) => setClaimForm((f) => ({ ...f, ifscCode: e.target.value }))}
                      placeholder="IFSC Code"
                    />
                    <Input
                      value={claimForm.upiId}
                      onChange={(e) => setClaimForm((f) => ({ ...f, upiId: e.target.value }))}
                      placeholder="UPI ID (optional)"
                    />
                  </div>
                  <label className="flex items-center gap-2 text-xs">
                    <input
                      type="checkbox"
                      checked={claimForm.isMinor}
                      onChange={(e) => setClaimForm((f) => ({ ...f, isMinor: e.target.checked }))}
                    />
                    <span>I am under 18 (minor claimant)</span>
                  </label>
                  {claimForm.isMinor && (
                    <div className="grid sm:grid-cols-2 gap-3">
                      <Input
                        value={claimForm.guardianName}
                        onChange={(e) => setClaimForm((f) => ({ ...f, guardianName: e.target.value }))}
                        placeholder="Guardian Name *"
                      />
                      <label className="flex items-center gap-2 text-xs">
                        <input
                          type="checkbox"
                          checked={claimForm.guardianConsentGiven}
                          onChange={(e) => setClaimForm((f) => ({ ...f, guardianConsentGiven: e.target.checked }))}
                        />
                        <span>Guardian consent confirmed</span>
                      </label>
                    </div>
                  )}
                  <Button
                    size="sm"
                    loading={claimMut.isPending}
                    disabled={!claimForm.beneficiaryName.trim()}
                    onClick={() => claimMut.mutate()}
                  >
                    Claim Scholarship
                  </Button>
                </div>
              )}
            </Card>
          )}
        </>
      )}
    </div>
  );
}
