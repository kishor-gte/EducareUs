'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowUpRight,
  Bot,
  ExternalLink,
  History,
  Loader2,
  MessageSquarePlus,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { AiDisclaimerBanner } from '@/components/careers/career-badges';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useAuth } from '@/providers/auth-provider';
import {
  careersService,
  type CareerGuidanceOutput,
} from '@/services/careers.service';

const STARTER_QUESTIONS = [
  'Which career is suitable for me after Class 10?',
  'What can I study after PUC Commerce?',
  'How can I become a software engineer?',
  'What are the career options after B.Com?',
  'Which courses can I pursue after completing a diploma?',
  'What are the career opportunities after B.Sc?',
  'Which entrance exams should I prepare for?',
  'What skills should I learn to become a data scientist?',
  'What are the alternatives to engineering?',
  'Which professional qualifications are suitable for my interests?',
];

export function CareerAssistantPanel({
  careerSlug,
}: {
  careerSlug?: string;
}) {
  const { isAuthenticated, user } = useAuth();
  const queryClient = useQueryClient();
  const isStudent = isAuthenticated && user?.role?.toUpperCase() === 'STUDENT';

  const [question, setQuestion] = useState('');
  const [activeConversationId, setActiveConversationId] = useState<
    string | undefined
  >(undefined);
  const [showHistory, setShowHistory] = useState(false);
  const [localMessages, setLocalMessages] = useState<
    Array<{
      role: 'user' | 'assistant';
      content: string;
      structured?: CareerGuidanceOutput | null;
      fallbackReason?: string;
    }>
  >([]);

  const conversationsQuery = useQuery({
    queryKey: ['student-career-conversations'],
    queryFn: () => careersService.listConversations(),
    enabled: isStudent,
  });

  const askMutation = useMutation({
    mutationFn: (q: string) =>
      careersService.askGuidance({
        question: q,
        conversationId: activeConversationId,
        careerSlug,
      }),
    onSuccess: (res) => {
      setActiveConversationId(res.conversationId);
      setLocalMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: res.guidance.answer,
          structured: res.guidance,
          fallbackReason: res.aiMeta.fallbackReason,
        },
      ]);
      void queryClient.invalidateQueries({
        queryKey: ['student-career-conversations'],
      });
    },
    onError: (err) => {
      toast.error(
        err instanceof Error
          ? err.message
          : 'Unable to reach AI Career Assistant. Please retry.',
      );
    },
  });

  const loadConversation = async (id: string) => {
    try {
      const conv = await careersService.getConversation(id);
      setActiveConversationId(conv.id);
      setLocalMessages(
        conv.messages.map((m) => ({
          role: m.role === 'user' ? 'user' : 'assistant',
          content: m.content,
          structured: m.structuredJson ?? null,
        })),
      );
      setShowHistory(false);
    } catch {
      toast.error('Failed to load conversation.');
    }
  };

  const deleteConversation = async (id: string) => {
    try {
      await careersService.deleteConversation(id);
      if (activeConversationId === id) {
        setActiveConversationId(undefined);
        setLocalMessages([]);
      }
      void queryClient.invalidateQueries({
        queryKey: ['student-career-conversations'],
      });
      toast.success('Conversation deleted.');
    } catch {
      toast.error('Failed to delete conversation.');
    }
  };

  const handleSubmit = (qText?: string) => {
    const trimmed = (qText ?? question).trim();
    if (!trimmed || askMutation.isPending) return;
    if (!isStudent) {
      toast.error('Please sign in as a student to use the AI Career Assistant.');
      return;
    }
    setLocalMessages((prev) => [...prev, { role: 'user', content: trimmed }]);
    if (!qText) setQuestion('');
    askMutation.mutate(trimmed);
  };

  const startNewChat = () => {
    setActiveConversationId(undefined);
    setLocalMessages([]);
  };

  return (
    <Card className="p-5 sm:p-6 space-y-5 border-[var(--color-border)] bg-[var(--color-surface)]">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[var(--color-border)] pb-4">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100">
            <Bot className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-base font-bold text-[var(--color-text)]">
                AI Career Guidance Assistant
              </h2>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
                <Sparkles className="h-3 w-3" />
                Powered by Gemini
              </span>
            </div>
            <p className="text-xs text-[var(--color-text-secondary)] mt-0.5">
              Specialised in Indian education pathways, entrance exams, courses,
              and career planning.
            </p>
          </div>
        </div>

        {isStudent && (
          <div className="flex items-center gap-2 shrink-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setShowHistory((v) => !v)}
            >
              <History className="h-3.5 w-3.5" />
              History ({conversationsQuery.data?.length ?? 0})
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={startNewChat}
            >
              <MessageSquarePlus className="h-3.5 w-3.5" />
              New Chat
            </Button>
          </div>
        )}
      </div>

      {!isStudent ? (
        <div className="rounded-xl border border-indigo-200/80 bg-indigo-50/60 p-5 text-center space-y-3">
          <p className="text-sm font-semibold text-slate-900">
            Sign in with your verified Student account for personalised AI career
            guidance
          </p>
          <p className="text-xs text-slate-600 max-w-xl mx-auto">
            Your questions, academic profile context, and guidance history are
            securely saved to your student account.
          </p>
          <div className="flex items-center justify-center gap-2.5">
            <Link href="/login">
              <Button size="sm">Sign In as Student</Button>
            </Link>
            <Link href="/register">
              <Button size="sm" variant="outline">
                Create Account
              </Button>
            </Link>
          </div>
        </div>
      ) : (
        <>
          {showHistory && (
            <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-3.5 space-y-2 max-h-56 overflow-y-auto">
              <p className="text-xs font-semibold text-[var(--color-text-secondary)]">
                Recent Conversations
              </p>
              {(conversationsQuery.data?.length ?? 0) === 0 ? (
                <p className="text-xs text-[var(--color-text-muted)]">
                  No saved conversations yet.
                </p>
              ) : (
                <div className="space-y-1.5">
                  {conversationsQuery.data?.map((c) => (
                    <div
                      key={c.id}
                      className="flex items-center justify-between gap-2 rounded-lg bg-white px-3 py-2 border border-[var(--color-border)]"
                    >
                      <button
                        type="button"
                        onClick={() => void loadConversation(c.id)}
                        className="text-left text-xs font-medium text-[var(--color-text)] hover:text-[var(--color-primary)] truncate flex-1"
                      >
                        {c.title}
                      </button>
                      <button
                        type="button"
                        aria-label="Delete conversation"
                        onClick={() => void deleteConversation(c.id)}
                        className="text-slate-400 hover:text-red-600 p-1"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {localMessages.length === 0 && (
            <div className="space-y-2.5">
              <p className="text-xs font-semibold text-[var(--color-text-secondary)]">
                Suggested Starter Questions
              </p>
              <div className="flex flex-wrap gap-2">
                {STARTER_QUESTIONS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => handleSubmit(q)}
                    className="text-left text-xs px-3 py-1.5 rounded-full border border-[var(--color-border)] bg-[var(--color-bg)] hover:border-[var(--color-primary)] hover:bg-[var(--color-primary-soft)] text-[var(--color-text)] transition-colors"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}

          {localMessages.length > 0 && (
            <div className="space-y-4 max-h-[460px] overflow-y-auto pr-1">
              {localMessages.map((msg, idx) => (
                <div
                  key={idx}
                  className={`flex ${
                    msg.role === 'user' ? 'justify-end' : 'justify-start'
                  }`}
                >
                  <div
                    className={`max-w-[92%] sm:max-w-[82%] rounded-2xl px-4 py-3 text-sm space-y-3 ${
                      msg.role === 'user'
                        ? 'bg-[var(--color-primary)] text-white'
                        : 'bg-[var(--color-bg)] border border-[var(--color-border)] text-[var(--color-text)]'
                    }`}
                  >
                    <p className="whitespace-pre-wrap leading-relaxed">
                      {msg.content}
                    </p>

                    {msg.structured && (
                      <div className="space-y-2.5 pt-2 border-t border-[var(--color-border)] text-xs">
                        {msg.structured.recommendedPathways.length > 0 && (
                          <div>
                            <p className="font-semibold text-slate-800 mb-1">
                              Recommended Pathways
                            </p>
                            <ul className="list-disc pl-4 space-y-0.5 text-slate-700">
                              {msg.structured.recommendedPathways.map((p, i) => (
                                <li key={i}>{p}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                        {msg.structured.suggestedProgrammes.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 items-center">
                            <span className="font-semibold text-slate-800">
                              Programmes:
                            </span>
                            {msg.structured.suggestedProgrammes.map((pr, i) => (
                              <span
                                key={i}
                                className="px-2 py-0.5 rounded-md bg-teal-50 text-teal-800 border border-teal-200"
                              >
                                {pr}
                              </span>
                            ))}
                          </div>
                        )}
                        {msg.structured.suggestedExams.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 items-center">
                            <span className="font-semibold text-slate-800">
                              Exams:
                            </span>
                            {msg.structured.suggestedExams.map((e, i) => (
                              <span
                                key={i}
                                className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200"
                              >
                                {e}
                              </span>
                            ))}
                          </div>
                        )}
                        {msg.structured.skillsToDevelop.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 items-center">
                            <span className="font-semibold text-slate-800">
                              Skills:
                            </span>
                            {msg.structured.skillsToDevelop.map((s, i) => (
                              <span
                                key={i}
                                className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-800 border border-indigo-200"
                              >
                                {s}
                              </span>
                            ))}
                          </div>
                        )}
                        {msg.structured.alternativeCareers.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 items-center">
                            <span className="font-semibold text-slate-800">
                              Alternatives:
                            </span>
                            {msg.structured.alternativeCareers.map((alt, i) => (
                              <span
                                key={i}
                                className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200"
                              >
                                {alt}
                              </span>
                            ))}
                          </div>
                        )}
                        {msg.structured.nextSteps.length > 0 && (
                          <div>
                            <p className="font-semibold text-slate-800 mb-1">
                              Recommended Next Steps
                            </p>
                            <ul className="list-disc pl-4 space-y-0.5 text-slate-700">
                              {msg.structured.nextSteps.map((n, i) => (
                                <li key={i}>{n}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                        {msg.structured.officialSources.length > 0 && (
                          <div className="flex flex-wrap gap-2 pt-1">
                            {msg.structured.officialSources.map((src, i) => (
                              <a
                                key={i}
                                href={src.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-[11px] font-medium text-indigo-600 hover:underline"
                              >
                                {src.name}
                                <ExternalLink className="h-3 w-3" />
                              </a>
                            ))}
                          </div>
                        )}
                        {(msg.structured.isEducationalScope !== false ||
                          Boolean(msg.fallbackReason)) && (
                          <AiDisclaimerBanner
                            text={msg.structured.disclaimer}
                            fallbackReason={msg.fallbackReason}
                          />
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))}

              {askMutation.isPending && (
                <div className="flex items-center gap-2 text-xs text-[var(--color-text-secondary)] px-2">
                  <Loader2 className="h-4 w-4 animate-spin text-[var(--color-primary)]" />
                  Analysing Indian education pathways with Gemini...
                </div>
              )}
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSubmit();
            }}
            className="flex flex-col sm:flex-row gap-2.5"
          >
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Ask about careers after 10th, 12th, diploma, B.Com, B.Sc, entrance exams..."
              className="flex-1 h-10 rounded-lg border border-[var(--color-border)] bg-white px-3.5 text-sm text-[var(--color-text)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
              maxLength={1000}
            />
            <Button
              type="submit"
              disabled={!question.trim() || askMutation.isPending}
              loading={askMutation.isPending}
            >
              <Send className="h-4 w-4" />
              Ask AI
            </Button>
          </form>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--color-text-secondary)]">
            <span>
              Want human admission or career counselling?
            </span>
            <Link
              href="/student/messages"
              className="inline-flex items-center gap-1 font-semibold text-[var(--color-primary)] hover:underline"
            >
              Message Your Assigned Counsellor
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </>
      )}
    </Card>
  );
}
