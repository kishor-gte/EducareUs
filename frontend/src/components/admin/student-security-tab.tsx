'use client';

import React, { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge, Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/states';
import { ApiClientError } from '@/lib/api-client';
import { adminService } from '@/services/admin.service';
import type { AdminStudentDetail } from './student-types';

interface Props {
  student: AdminStudentDetail;
  onUpdated: () => Promise<void>;
}

export function StudentSecurityTab({ student, onUpdated }: Props) {
  const [revokingId, setRevokingId] = useState<string | null>(null);
  const [revokingAll, setRevokingAll] = useState(false);

  const handleRevokeOne = async (sessionId: string) => {
    setRevokingId(sessionId);
    try {
      await adminService.revokeStudentSession(student.userId, sessionId);
      toast.success('Session revoked.');
      await onUpdated();
    } catch (err) {
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : 'Failed to revoke session.',
      );
    } finally {
      setRevokingId(null);
    }
  };

  const handleRevokeAll = async () => {
    setRevokingAll(true);
    try {
      const res = await adminService.revokeStudentSessions(
        student.userId,
        'Revoked by administrator from student security tab',
      );
      toast.success(`Revoked ${res.revokedSessions} active session(s).`);
      await onUpdated();
    } catch (err) {
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : 'Failed to revoke sessions.',
      );
    } finally {
      setRevokingAll(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Sessions */}
      <Card className="p-5 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-[var(--color-text)]">
              User Sessions ({student.sessions.length})
            </h3>
            <p className="text-xs text-[var(--color-text-secondary)]">
              Active and recent login sessions for this student.
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            loading={revokingAll}
            onClick={() => void handleRevokeAll()}
          >
            Revoke All Active
          </Button>
        </div>

        {student.sessions.length === 0 ? (
          <EmptyState
            title="No sessions recorded"
            description="This student has no recorded login sessions."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[var(--color-border)] text-left text-[var(--color-text-secondary)]">
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2 pr-3">Device / Agent</th>
                  <th className="py-2 pr-3">Last Activity</th>
                  <th className="py-2 pr-3">Expires</th>
                  <th className="py-2 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border)]">
                {student.sessions.map((s) => (
                  <tr key={s.id}>
                    <td className="py-2 pr-3">
                      <Badge
                        variant={s.status === 'ACTIVE' ? 'success' : 'warning'}
                      >
                        {s.status}
                      </Badge>
                    </td>
                    <td className="py-2 pr-3 max-w-xs truncate">
                      {s.deviceName ?? s.userAgent ?? 'Unknown device'}
                      {s.revocationReason && (
                        <p className="text-[11px] text-[var(--color-text-muted)]">
                          {s.revocationReason}
                        </p>
                      )}
                    </td>
                    <td className="py-2 pr-3 whitespace-nowrap">
                      {new Date(s.lastActivityAt).toLocaleString()}
                    </td>
                    <td className="py-2 pr-3 whitespace-nowrap">
                      {new Date(s.expiresAt).toLocaleString()}
                    </td>
                    <td className="py-2 text-right">
                      {s.status === 'ACTIVE' ? (
                        <Button
                          variant="ghost"
                          size="sm"
                          loading={revokingId === s.id}
                          onClick={() => void handleRevokeOne(s.id)}
                        >
                          Revoke
                        </Button>
                      ) : (
                        <span className="text-[var(--color-text-muted)]">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Consents */}
      <Card className="p-5 space-y-3">
        <h3 className="text-sm font-semibold text-[var(--color-text)]">
          DPDPA Consents ({student.consents.length})
        </h3>
        {student.consents.length === 0 ? (
          <p className="text-xs text-[var(--color-text-secondary)]">
            No consent records found.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[var(--color-border)] text-left text-[var(--color-text-secondary)]">
                  <th className="py-2 pr-3">Type</th>
                  <th className="py-2 pr-3">Policy</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2 pr-3">Accepted At</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border)]">
                {student.consents.map((c, idx) => (
                  <tr key={`${c.consentType}-${idx}`}>
                    <td className="py-2 pr-3 font-medium">{c.consentType}</td>
                    <td className="py-2 pr-3">
                      {c.title} (v{c.version})
                    </td>
                    <td className="py-2 pr-3">
                      <Badge variant={c.isGranted ? 'success' : 'error'}>
                        {c.isGranted ? 'Granted' : 'Withdrawn'}
                      </Badge>
                    </td>
                    <td className="py-2 pr-3">
                      {c.acceptedAt
                        ? new Date(c.acceptedAt).toLocaleString()
                        : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Security Events */}
      <Card className="p-5 space-y-3">
        <h3 className="text-sm font-semibold text-[var(--color-text)]">
          Security Events ({student.securityEvents.length})
        </h3>
        {student.securityEvents.length === 0 ? (
          <p className="text-xs text-[var(--color-text-secondary)]">
            No security events recorded.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[var(--color-border)] text-left text-[var(--color-text-secondary)]">
                  <th className="py-2 pr-3">Event</th>
                  <th className="py-2 pr-3">Severity</th>
                  <th className="py-2 pr-3">Description</th>
                  <th className="py-2">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border)]">
                {student.securityEvents.map((ev) => (
                  <tr key={ev.id}>
                    <td className="py-2 pr-3 font-medium">{ev.eventType}</td>
                    <td className="py-2 pr-3">
                      <Badge
                        variant={
                          ev.severity === 'HIGH' || ev.severity === 'CRITICAL'
                            ? 'error'
                            : ev.severity === 'MEDIUM'
                              ? 'warning'
                              : 'neutral'
                        }
                      >
                        {ev.severity}
                      </Badge>
                    </td>
                    <td className="py-2 pr-3">{ev.description}</td>
                    <td className="py-2 whitespace-nowrap">
                      {new Date(ev.createdAt).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Audit Logs */}
      <Card className="p-5 space-y-3">
        <h3 className="text-sm font-semibold text-[var(--color-text)]">
          Recent Audit Trail ({student.auditLogs.length})
        </h3>
        {student.auditLogs.length === 0 ? (
          <p className="text-xs text-[var(--color-text-secondary)]">
            No audit logs recorded.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[var(--color-border)] text-left text-[var(--color-text-secondary)]">
                  <th className="py-2 pr-3">Action</th>
                  <th className="py-2 pr-3">Actor Role</th>
                  <th className="py-2 pr-3">Entity</th>
                  <th className="py-2 pr-3">Transition</th>
                  <th className="py-2">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border)]">
                {student.auditLogs.map((log) => (
                  <tr key={log.id}>
                    <td className="py-2 pr-3 font-mono text-[11px]">
                      {log.action}
                    </td>
                    <td className="py-2 pr-3">{log.actorRole ?? '—'}</td>
                    <td className="py-2 pr-3">{log.targetEntity}</td>
                    <td className="py-2 pr-3">
                      {log.statusBefore || log.statusAfter
                        ? `${log.statusBefore ?? '—'} → ${log.statusAfter ?? '—'}`
                        : '—'}
                    </td>
                    <td className="py-2 whitespace-nowrap">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
