import { useEffect, useState, useCallback } from 'react';
import {
  Users,
  ArrowRightLeft,
  CalendarClock,
  Plus,
  AlertTriangle,
  ShieldCheck,
  Mail,
  Lock,
} from 'lucide-react';
import apiClient from '@/api/client';
import { useAuth } from '@/contexts/AuthContext';
import { Dialog } from '@/components/ui/Dialog';
import { showToast } from '@/components/common/Toast';

interface AdminSlot {
  id: string;
  name: string;
  email: string;
  role: string;
  isActive: boolean;
  lastLoginAt: string | null;
  termEndsAt: string;
  daysUntilTermEnd: number;
  termStatus: 'active' | 'due_soon' | 'overdue';
  daysSinceActivity: number;
  isInactive: boolean;
  lastHandoverAt: string | null;
  createdAt: string;
}

function formatDate(iso?: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function AdminHandoverPanel() {
  const { user, logout } = useAuth();
  const [slots, setSlots] = useState<AdminSlot[]>([]);
  const [maxSlots, setMaxSlots] = useState(2);
  const [defaultTermMonths, setDefaultTermMonths] = useState(8);
  const [loading, setLoading] = useState(true);

  // Handover / Add modal state
  const [handoverTarget, setHandoverTarget] = useState<AdminSlot | null>(null);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [incomingName, setIncomingName] = useState('');
  const [incomingEmail, setIncomingEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [renewingId, setRenewingId] = useState<string | null>(null);

  // Handover / Creation confirmation dialog (never displays the plain access code)
  const [completionInfo, setCompletionInfo] = useState<{
    name: string;
    email: string;
    emailSent: boolean;
    selfHandover: boolean;
    action: 'handover' | 'create';
  } | null>(null);

  const loadSlots = useCallback(async () => {
    try {
      const res = await apiClient.get<{
        data?: {
          maxSlots?: number;
          defaultTermMonths?: number;
          administrators?: AdminSlot[];
        };
      }>('/admin-management/administrators');
      const payload = res.data?.data;
      setSlots(payload?.administrators || []);
      if (payload?.maxSlots) setMaxSlots(payload.maxSlots);
      if (payload?.defaultTermMonths) setDefaultTermMonths(payload.defaultTermMonths);
    } catch {
      // Non-fatal
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSlots();
  }, [loadSlots]);

  const currentUserId = user?._id || (user as any)?.id || '';

  const openHandover = (slot: AdminSlot) => {
    setHandoverTarget(slot);
    setIncomingName('');
    setIncomingEmail('');
  };

  const handleConfirmHandover = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!handoverTarget) return;
    setSubmitting(true);
    try {
      const res = await apiClient.post<{
        emailSent: boolean;
        administrator: AdminSlot;
      }>(`/admin-management/administrators/${handoverTarget.id}/handover`, {
        name: incomingName.trim(),
        email: incomingEmail.trim(),
        termMonths: defaultTermMonths,
      });

      const isSelf = handoverTarget.id === currentUserId;
      setHandoverTarget(null);
      setCompletionInfo({
        name: res.data.administrator.name,
        email: res.data.administrator.email,
        emailSent: res.data.emailSent,
        selfHandover: isSelf,
        action: 'handover',
      });
      if (!isSelf) {
        await loadSlots();
      }
      showToast('Admin slot handed over and access code sent to incoming officer.', 'success');
    } catch (err: any) {
      const msg = err?.response?.data?.message || 'Could not hand over admin slot.';
      showToast(Array.isArray(msg) ? msg.join(', ') : String(msg), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateSecondAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await apiClient.post<{
        emailSent: boolean;
        administrator: AdminSlot;
      }>('/admin-management/administrators', {
        name: incomingName.trim(),
        email: incomingEmail.trim(),
        role: 'SYSTEM_ADMIN',
      });
      setAddModalOpen(false);
      setIncomingName('');
      setIncomingEmail('');
      setCompletionInfo({
        name: res.data.administrator.name,
        email: res.data.administrator.email,
        emailSent: res.data.emailSent,
        selfHandover: false,
        action: 'create',
      });
      await loadSlots();
      showToast('Second admin slot created and access code emailed.', 'success');
    } catch (err: any) {
      const msg = err?.response?.data?.message || 'Could not create admin account.';
      showToast(Array.isArray(msg) ? msg.join(', ') : String(msg), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRenewTerm = async (slot: AdminSlot) => {
    setRenewingId(slot.id);
    try {
      await apiClient.post(`/admin-management/administrators/${slot.id}/renew-term`, {
        termMonths: defaultTermMonths,
      });
      await loadSlots();
      showToast(`Renewed ${slot.name}'s term for +${defaultTermMonths} months.`, 'success');
    } catch {
      showToast('Could not renew admin term right now.', 'error');
    } finally {
      setRenewingId(null);
    }
  };

  const handleCloseCompletion = async () => {
    const shouldSignOut = Boolean(completionInfo?.selfHandover);
    setCompletionInfo(null);
    if (shouldSignOut) {
      await logout();
    }
  };

  return (
    <section className="py-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--acc)] mb-1">
            <Users className="h-3.5 w-3.5" />
            <span>Admin Continuity &amp; Handover</span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold normal-case tracking-normal bg-emerald-500/15 text-[#19D46A]">
              {slots.length} / {maxSlots} Slots
            </span>
          </div>
          <h2 className="text-base font-semibold text-[var(--t)] m-0">
            CODETech Admin Slots ({defaultTermMonths}-Month Term)
          </h2>
          <p className="text-xs sm:text-sm text-[var(--mu)] mt-1 mb-0 max-w-2xl">
            EcoStep is capped at {maxSlots} universal admin accounts. Each officer hands over their own slot during turnover so the incoming officer inherits it with a fresh 12-character access code. A co-admin can only hand over the other slot if it has been inactive for 90+ days.
          </p>
        </div>

        {!loading && slots.length < maxSlots && (
          <button
            type="button"
            onClick={() => {
              setIncomingName('');
              setIncomingEmail('');
              setAddModalOpen(true);
            }}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold shrink-0 cursor-pointer hover:opacity-90"
            style={{ backgroundColor: '#19D46A', color: '#0D1B14' }}
          >
            <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>Add 2nd Admin</span>
          </button>
        )}
      </div>

      {loading ? (
        <div className="py-4 text-xs text-[var(--mu)]">Loading admin slots...</div>
      ) : (
        <div className="divide-y divide-[var(--line)] border-y border-[var(--line)]">
          {slots.map((slot, index) => {
            const isSelf = slot.id === currentUserId;
            const canManageSlot = isSelf || slot.isInactive;
            const needsAttention =
              slot.termStatus === 'overdue' ||
              slot.termStatus === 'due_soon' ||
              slot.isInactive;

            return (
              <div
                key={slot.id}
                className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--mu)]">
                      Slot {index + 1}
                    </span>
                    <span className="text-sm font-semibold text-[var(--t)] truncate">
                      {slot.name}
                    </span>
                    {isSelf && (
                      <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-emerald-500/15 text-[#19D46A]">
                        You
                      </span>
                    )}
                    {slot.termStatus === 'overdue' && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-red-500/15 text-red-400">
                        <AlertTriangle className="w-3 h-3" />
                        Handover Due
                      </span>
                    )}
                    {slot.termStatus === 'due_soon' && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-400">
                        <CalendarClock className="w-3 h-3" />
                        Due in {slot.daysUntilTermEnd}d
                      </span>
                    )}
                    {slot.isInactive && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-400">
                        Inactive {slot.daysSinceActivity}d
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-[var(--mu)] flex flex-wrap items-center gap-x-3 gap-y-0.5">
                    <span>{slot.email}</span>
                    <span>·</span>
                    <span>Term ends {formatDate(slot.termEndsAt)}</span>
                    {slot.lastLoginAt && (
                      <>
                        <span>·</span>
                        <span>Last login {formatDate(slot.lastLoginAt)}</span>
                      </>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {canManageSlot ? (
                    <>
                      {needsAttention && (
                        <button
                          type="button"
                          disabled={renewingId === slot.id}
                          onClick={() => handleRenewTerm(slot)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-[var(--line)] bg-transparent text-[var(--t)] hover:border-[var(--acc)] hover:text-[var(--acc)] transition-colors cursor-pointer disabled:opacity-50"
                        >
                          <CalendarClock className="w-3.5 h-3.5" />
                          <span>
                            {renewingId === slot.id ? 'Renewing...' : `Renew +${defaultTermMonths}mo`}
                          </span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => openHandover(slot)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-[var(--line)] bg-[var(--soft)] text-[var(--t)] hover:border-[var(--acc)] hover:text-[var(--acc)] transition-colors cursor-pointer"
                      >
                        <ArrowRightLeft className="w-3.5 h-3.5" />
                        <span>Hand Over</span>
                      </button>
                    </>
                  ) : (
                    <span
                      title="Only the account owner can hand over this slot unless inactive for 90+ days"
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-[var(--mu)] border border-[var(--line)] select-none"
                    >
                      <Lock className="w-3 h-3" />
                      <span>Owner only</span>
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Hand Over Slot Modal */}
      <Dialog
        open={Boolean(handoverTarget)}
        onClose={() => {
          if (!submitting) setHandoverTarget(null);
        }}
        title={`Hand Over Admin Account`}
        size="sm"
      >
        <form onSubmit={handleConfirmHandover} className="space-y-4">
          <p className="text-xs sm:text-sm text-[var(--mu)] m-0 leading-relaxed">
            Transfer <strong className="text-[var(--t)]">{handoverTarget?.name}</strong>&apos;s
            slot to an incoming CODETech officer. A brand-new 12-character Access Code will be
            generated for a fresh <strong className="text-[var(--t)]">{defaultTermMonths}-month</strong>{' '}
            term, and the previous officer&apos;s code and active session will be revoked immediately.
          </p>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--mu)] mb-1">
              Incoming Officer Full Name
            </label>
            <input
              type="text"
              required
              minLength={2}
              maxLength={80}
              value={incomingName}
              onChange={(e) => setIncomingName(e.target.value)}
              placeholder="e.g., Juan Dela Cruz"
              className="w-full px-3 py-2 text-sm rounded-lg border border-[var(--line)] bg-[var(--soft)] text-[var(--t)] focus:outline-none focus:border-[#19D46A]"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--mu)] mb-1">
              Incoming Officer Email
            </label>
            <input
              type="email"
              required
              value={incomingEmail}
              onChange={(e) => setIncomingEmail(e.target.value)}
              placeholder="e.g., juan@ctu.edu.ph"
              className="w-full px-3 py-2 text-sm rounded-lg border border-[var(--line)] bg-[var(--soft)] text-[var(--t)] focus:outline-none focus:border-[#19D46A]"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setHandoverTarget(null)}
              disabled={submitting}
              className="px-3.5 py-2 rounded-lg text-xs font-medium text-[var(--mu)] hover:text-[var(--t)] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || incomingName.trim().length < 2 || !incomingEmail.includes('@')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer disabled:opacity-50"
              style={{ backgroundColor: '#19D46A', color: '#0D1B14' }}
            >
              <ArrowRightLeft className="w-3.5 h-3.5" />
              <span>{submitting ? 'Transferring...' : 'Confirm Handover'}</span>
            </button>
          </div>
        </form>
      </Dialog>

      {/* Add 2nd Admin Modal (only available when < 2 slots used) */}
      <Dialog
        open={addModalOpen}
        onClose={() => {
          if (!submitting) setAddModalOpen(false);
        }}
        title="Add 2nd CODETech Admin"
        size="sm"
      >
        <form onSubmit={handleCreateSecondAdmin} className="space-y-4">
          <p className="text-xs sm:text-sm text-[var(--mu)] m-0 leading-relaxed">
            Assign the second universal admin slot for backup continuity ({defaultTermMonths}-month term).
          </p>
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--mu)] mb-1">
              Officer Full Name
            </label>
            <input
              type="text"
              required
              minLength={2}
              maxLength={80}
              value={incomingName}
              onChange={(e) => setIncomingName(e.target.value)}
              placeholder="e.g., Maria Santos"
              className="w-full px-3 py-2 text-sm rounded-lg border border-[var(--line)] bg-[var(--soft)] text-[var(--t)] focus:outline-none focus:border-[#19D46A]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--mu)] mb-1">
              Officer Email
            </label>
            <input
              type="email"
              required
              value={incomingEmail}
              onChange={(e) => setIncomingEmail(e.target.value)}
              placeholder="e.g., maria@ctu.edu.ph"
              className="w-full px-3 py-2 text-sm rounded-lg border border-[var(--line)] bg-[var(--soft)] text-[var(--t)] focus:outline-none focus:border-[#19D46A]"
            />
          </div>
          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setAddModalOpen(false)}
              disabled={submitting}
              className="px-3.5 py-2 rounded-lg text-xs font-medium text-[var(--mu)] hover:text-[var(--t)] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || incomingName.trim().length < 2 || !incomingEmail.includes('@')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer disabled:opacity-50"
              style={{ backgroundColor: '#19D46A', color: '#0D1B14' }}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{submitting ? 'Creating...' : 'Create Admin'}</span>
            </button>
          </div>
        </form>
      </Dialog>

      {/* Confirmation Dialog — Access Code is sent privately via email only */}
      <Dialog
        open={Boolean(completionInfo)}
        onClose={handleCloseCompletion}
        title={completionInfo?.action === 'create' ? '2nd Admin Created' : 'Handover Complete'}
        size="sm"
      >
        {completionInfo && (
          <div className="space-y-4">
            <div className="flex items-start gap-2.5 text-xs sm:text-sm text-[var(--mu)]">
              <ShieldCheck className="w-4 h-4 text-[#19D46A] shrink-0 mt-0.5" />
              <p className="m-0 leading-relaxed">
                {completionInfo.emailSent ? (
                  <>
                    A fresh 12-character access code has been emailed directly to{' '}
                    <strong className="text-[var(--t)]">{completionInfo.name}</strong> (
                    <strong className="text-[var(--t)]">{completionInfo.email}</strong>).
                  </>
                ) : (
                  <>
                    The slot was updated for <strong className="text-[var(--t)]">{completionInfo.name}</strong>,
                    but email delivery failed. Please verify Resend email settings in <code>.env</code> and retry.
                  </>
                )}
              </p>
            </div>

            <div className="p-3 rounded-xl border border-[var(--line)] bg-[var(--soft)] flex items-start gap-2 text-xs text-[var(--mu)]">
              <Mail className="w-4 h-4 text-[var(--acc)] shrink-0 mt-0.5" />
              <span>
                For security, the new access code is <strong className="text-[var(--t)]">never shown on screen</strong> to the outgoing or initiating admin — only the recipient can view it in their inbox.
              </span>
            </div>

            {completionInfo.selfHandover && (
              <p className="text-xs text-amber-400 m-0">
                Because you handed over your own slot, closing this dialog will sign you out immediately.
              </p>
            )}

            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={handleCloseCompletion}
                className="px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer"
                style={{ backgroundColor: '#19D46A', color: '#0D1B14' }}
              >
                {completionInfo.selfHandover ? 'Done & Sign Out' : 'Done'}
              </button>
            </div>
          </div>
        )}
      </Dialog>
    </section>
  );
}
