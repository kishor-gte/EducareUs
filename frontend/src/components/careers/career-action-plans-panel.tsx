'use client';

import React from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Circle, ListChecks, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useAuth } from '@/providers/auth-provider';
import {
  careersService,
  type CareerActionTaskStatus,
} from '@/services/careers.service';

export function CareerActionPlansPanel() {
  const { isAuthenticated, user } = useAuth();
  const queryClient = useQueryClient();
  const isStudent = isAuthenticated && user?.role?.toUpperCase() === 'STUDENT';

  const plansQuery = useQuery({
    queryKey: ['student-career-action-plans'],
    queryFn: () => careersService.listActionPlans(),
    enabled: isStudent,
  });

  const updateTaskMutation = useMutation({
    mutationFn: (vars: {
      planId: string;
      taskId: string;
      status?: CareerActionTaskStatus;
      targetDate?: string | null;
    }) =>
      careersService.updateActionTask(vars.planId, vars.taskId, {
        status: vars.status,
        targetDate: vars.targetDate,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ['student-career-action-plans'],
      });
    },
    onError: () => toast.error('Could not update task.'),
  });

  const deletePlanMutation = useMutation({
    mutationFn: (planId: string) => careersService.deleteActionPlan(planId),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ['student-career-action-plans'],
      });
      toast.success('Action plan removed.');
    },
  });

  if (!isStudent) {
    return null;
  }

  const plans = plansQuery.data ?? [];

  return (
    <Card className="p-5 sm:p-6 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-bold text-[var(--color-text)] flex items-center gap-2">
            <ListChecks className="h-4 w-4 text-teal-600" />
            Personal Career Action Plans
          </h3>
          <p className="text-xs text-[var(--color-text-secondary)]">
            Track self-reported milestones and target dates. Student-completed
            tasks are personal progress indicators, separate from verified
            qualifications.
          </p>
        </div>
      </div>

      {plans.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[var(--color-border-strong)] bg-[var(--color-bg)] p-5 text-center text-xs text-[var(--color-text-secondary)]">
          Generate a Career Roadmap above and click &ldquo;Convert to Action
          Plan&rdquo; to track your personalised milestones.
        </div>
      ) : (
        <div className="space-y-4">
          {plans.map((plan) => {
            const completedCount = plan.tasks.filter(
              (t) => t.status === 'COMPLETED',
            ).length;
            const pct =
              plan.tasks.length > 0
                ? Math.round((completedCount / plan.tasks.length) * 100)
                : 0;

            return (
              <div
                key={plan.id}
                className="rounded-xl border border-[var(--color-border)] bg-white p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <h4 className="text-sm font-bold text-slate-900">
                      {plan.title}
                    </h4>
                    <p className="text-xs text-slate-500">
                      {completedCount} of {plan.tasks.length} tasks completed (
                      {pct}%)
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Link href="/student/messages">
                      <Button size="sm" variant="outline">
                        Discuss with Counsellor
                      </Button>
                    </Link>
                    <button
                      type="button"
                      aria-label="Delete action plan"
                      onClick={() => deletePlanMutation.mutate(plan.id)}
                      className="p-1.5 text-slate-400 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full bg-teal-600 transition-all"
                    style={{ width: `${pct}%` }}
                  />
                </div>

                <ul className="space-y-2">
                  {plan.tasks.map((task) => {
                    const isDone = task.status === 'COMPLETED';
                    return (
                      <li
                        key={task.id}
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2.5"
                      >
                        <button
                          type="button"
                          onClick={() =>
                            updateTaskMutation.mutate({
                              planId: plan.id,
                              taskId: task.id,
                              status: isDone ? 'PENDING' : 'COMPLETED',
                            })
                          }
                          className="flex items-start gap-2.5 text-left flex-1 min-w-0"
                        >
                          {isDone ? (
                            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                          ) : (
                            <Circle className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
                          )}
                          <div className="min-w-0">
                            <p
                              className={`text-xs font-semibold ${
                                isDone
                                  ? 'line-through text-slate-400'
                                  : 'text-slate-900'
                              }`}
                            >
                              {task.title}
                            </p>
                            {task.description && (
                              <p className="text-[11px] text-slate-500 mt-0.5">
                                {task.description}
                              </p>
                            )}
                          </div>
                        </button>

                        <div className="flex items-center gap-2 shrink-0 pl-6 sm:pl-0">
                          <input
                            type="date"
                            aria-label="Target date"
                            value={
                              task.targetDate
                                ? task.targetDate.slice(0, 10)
                                : ''
                            }
                            onChange={(e) =>
                              updateTaskMutation.mutate({
                                planId: plan.id,
                                taskId: task.id,
                                targetDate: e.target.value || null,
                              })
                            }
                            className="h-8 rounded border border-[var(--color-border)] bg-white px-2 text-[11px]"
                          />
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}
