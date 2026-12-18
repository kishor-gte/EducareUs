'use client';

import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import {
  Sparkles,
  Send,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Loader2,
  Database,
} from 'lucide-react';
import { adminService } from '@/services/admin.service';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  mode?: string;
  structuredData?: Record<string, unknown> | null;
  confirmationRequired?: {
    confirmationId: string;
    toolName: string;
    riskLevel: number;
    summary: string;
  } | null;
}

const SUGGESTIONS = [
  'Show platform overview',
  'Check data quality across all modules',
  'Import historical cutoff data for KCET',
];

export default function AdminAiAssistantPage() {
  const [input, setInput] = useState('');
  const [conversationId, setConversationId] = useState<string | undefined>(
    undefined,
  );
  const [messages, setMessages] = useState<ChatMessage[]>([]);

  const capabilitiesQuery = useQuery({
    queryKey: ['admin-ai-assistant-capabilities'],
    queryFn: () => adminService.getAssistantCapabilities(),
  });

  const sendMutation = useMutation({
    mutationFn: (text: string) =>
      adminService.sendAssistantMessage({
        message: text,
        conversationId,
      }),
    onSuccess: (data) => {
      setConversationId(data.conversationId);
      setMessages((prev) => [
        ...prev,
        {
          id: `${Date.now()}-assistant`,
          role: 'assistant',
          content: data.reply,
          mode: data.mode,
          structuredData: data.structuredData,
          confirmationRequired: data.confirmationRequired,
        },
      ]);
    },
  });

  const confirmMutation = useMutation({
    mutationFn: (payload: {
      confirmationId: string;
      decision: 'APPROVE' | 'REJECT';
    }) => adminService.confirmAssistantAction(payload),
    onSuccess: (data) => {
      setMessages((prev) => [
        ...prev,
        {
          id: `${Date.now()}-confirm`,
          role: 'assistant',
          content: `Action ${data.decision === 'APPROVE' ? 'approved and executed' : 'cancelled'} (status: ${data.status}).`,
        },
      ]);
    },
  });

  const handleSend = (text?: string) => {
    const msg = (text ?? input).trim();
    if (!msg || sendMutation.isPending) return;
    setMessages((prev) => [
      ...prev,
      { id: `${Date.now()}-user`, role: 'user', content: msg },
    ]);
    if (!text) setInput('');
    sendMutation.mutate(msg);
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200/90 bg-gradient-to-br from-[#F4F5FF] via-white to-indigo-50/50 p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[var(--color-text)]">
            Global AI Admin Assistant
          </h1>
          <p className="text-sm text-[var(--color-text-secondary)]">
            Manage educational information, analyze records, and automate workflows securely.
          </p>
        </div>
        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-indigo-50 text-indigo-700 text-xs font-medium">
          <ShieldCheck className="w-3.5 h-3.5" />
          RBAC + MFA Protected ({capabilitiesQuery.data?.tools.length ?? 0} tools)
        </div>
      </div>

      <div className="edu-card rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 space-y-4">
        {messages.length === 0 ? (
          <div className="py-8 text-center space-y-4">
            <div className="inline-flex p-3 rounded-2xl bg-indigo-50 text-indigo-600">
              <Sparkles className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-[var(--color-text)]">
                How can EduCare AI assist you today?
              </h2>
              <p className="text-xs text-[var(--color-text-secondary)] mt-1">
                Query PostgreSQL records, run data quality audits, or prepare import workflows.
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-2 pt-2">
              {SUGGESTIONS.map((s) => (
                <Button
                  key={s}
                  size="sm"
                  variant="outline"
                  onClick={() => handleSend(s)}
                >
                  <Database className="w-3.5 h-3.5 mr-1.5" />
                  {s}
                </Button>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`p-3 rounded-xl text-sm ${
                  m.role === 'user'
                    ? 'bg-indigo-600 text-white ml-auto max-w-[85%]'
                    : 'bg-[var(--color-background)] border border-[var(--color-border)] mr-auto max-w-[90%]'
                }`}
              >
                <p>{m.content}</p>
                {m.structuredData && (
                  <pre className="mt-2 p-2 rounded bg-white border border-[var(--color-border)] text-[11px] text-slate-700 overflow-x-auto">
                    {JSON.stringify(m.structuredData, null, 2)}
                  </pre>
                )}
                {m.confirmationRequired && (
                  <div className="mt-3 p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs space-y-2">
                    <p className="font-semibold text-amber-900">
                      Confirmation Required (Risk Level {m.confirmationRequired.riskLevel}):{' '}
                      {m.confirmationRequired.summary}
                    </p>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        disabled={confirmMutation.isPending}
                        onClick={() =>
                          confirmMutation.mutate({
                            confirmationId: m.confirmationRequired!.confirmationId,
                            decision: 'APPROVE',
                          })
                        }
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                        Confirm
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={confirmMutation.isPending}
                        onClick={() =>
                          confirmMutation.mutate({
                            confirmationId: m.confirmationRequired!.confirmationId,
                            decision: 'REJECT',
                          })
                        }
                      >
                        <XCircle className="w-3.5 h-3.5 mr-1" />
                        Cancel
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        <div className="flex gap-2 pt-2 border-t border-[var(--color-border)]">
          <div className="flex-1">
            <Input
              placeholder="Ask EduCare AI (e.g. Show platform overview, Check data quality)..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSend();
              }}
            />
          </div>
          <Button
            disabled={!input.trim() || sendMutation.isPending}
            onClick={() => handleSend()}
          >
            {sendMutation.isPending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
