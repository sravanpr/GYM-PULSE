import React, { useMemo, useState } from 'react';
import {
  Search,
  UserPlus,
  MessageCircle,
  RefreshCw,
  IndianRupee,
  Edit3,
  Trash2,
} from 'lucide-react';
import { useGym } from '../context/GymContext';
import { EnrichedMember, PaymentMode } from '../types/database';
import {
  addDaysISO,
  buildWhatsAppLink,
  formatDateShort,
  formatMoney,
  todayISO,
} from '../lib/utils';
import { StatusBadge } from '../components/StatusBadge';
import { Modal } from '../components/Modal';

type FilterTab = 'ALL' | 'ACTIVE' | 'EXPIRING_SOON' | 'EXPIRED' | 'DUES';

const PAYMENT_MODES: PaymentMode[] = ['UPI', 'CASH', 'CARD', 'BANK'];

export const MembersPage: React.FC = () => {
  const {
    gym,
    batches,
    plans,
    enrichedMembers,
    createMemberWithSubscription,
    updateMember,
    deleteMember,
    renewOrAddSubscription,
    collectBalanceDue,
  } = useGym();

  const currency = gym?.currency || '₹';

  const [query, setQuery] = useState('');
  const [tab, setTab] = useState<FilterTab>('ALL');
  const [batchFilter, setBatchFilter] = useState<string>('ALL');

  // Add Member Modal State
  const [showAdd, setShowAdd] = useState(false);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [batchId, setBatchId] = useState('');
  const [notes, setNotes] = useState('');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [selectedPlanId, setSelectedPlanId] = useState('');
  const [startDate, setStartDate] = useState(todayISO());
  const [endDate, setEndDate] = useState(addDaysISO(todayISO(), 30));
  const [planPrice, setPlanPrice] = useState(1000);
  const [discount, setDiscount] = useState(0);
  const [amountPaidNow, setAmountPaidNow] = useState(1000);
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('UPI');
  const [busy, setBusy] = useState(false);

  // Renew Modal State
  const [renewTarget, setRenewTarget] = useState<EnrichedMember | null>(null);

  // Edit Member Modal State
  const [editTarget, setEditTarget] = useState<EnrichedMember | null>(null);

  // Collect Balance Modal State
  const [dueTarget, setDueTarget] = useState<EnrichedMember | null>(null);
  const [duePayAmount, setDuePayAmount] = useState(0);

  const openAddModal = () => {
    const defaultPlan = plans.find((p) => p.is_active) || plans[0];
    const start = todayISO();
    const dur = defaultPlan ? defaultPlan.duration_days : 30;
    const price = defaultPlan ? Number(defaultPlan.price) : 1000;
    setFullName('');
    setPhone('');
    setBatchId(batches[0]?.id || '');
    setNotes('');
    setPhotoFile(null);
    setSelectedPlanId(defaultPlan?.id || '');
    setStartDate(start);
    setEndDate(addDaysISO(start, dur));
    setPlanPrice(price);
    setDiscount(0);
    setAmountPaidNow(price);
    setPaymentMode('UPI');
    setShowAdd(true);
  };

  const handlePlanSelectChange = (pId: string, baseStart: string) => {
    setSelectedPlanId(pId);
    const p = plans.find((x) => x.id === pId);
    if (p) {
      const nextEnd = addDaysISO(baseStart, p.duration_days);
      setEndDate(nextEnd);
      setPlanPrice(Number(p.price));
      setDiscount(0);
      setAmountPaidNow(Number(p.price));
    }
  };

  const openRenewModal = (member: EnrichedMember) => {
    const defaultPlan = plans.find((p) => p.is_active) || plans[0];
    // Smart renewal start date: if still active, continue from previous expiry; if expired, start today
    const baseStart =
      member.latestSub && (member.daysLeft ?? -1) >= 0
        ? addDaysISO(member.latestSub.end_date, 1)
        : todayISO();
    const dur = defaultPlan ? defaultPlan.duration_days : 30;
    const price = defaultPlan ? Number(defaultPlan.price) : 1000;

    setSelectedPlanId(defaultPlan?.id || '');
    setStartDate(baseStart);
    setEndDate(addDaysISO(baseStart, dur));
    setPlanPrice(price);
    setDiscount(0);
    setAmountPaidNow(price);
    setPaymentMode('UPI');
    setRenewTarget(member);
  };

  const handleCreateMember = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const chosenPlan = plans.find((p) => p.id === selectedPlanId);
      await createMemberWithSubscription({
        fullName: fullName.trim(),
        phone: phone.trim(),
        batchId: batchId || null,
        joinDate: startDate,
        notes: notes.trim(),
        photoFile,
        planId: chosenPlan?.id || null,
        planName: chosenPlan?.name || 'Custom Plan',
        startDate,
        endDate,
        planPrice: Number(planPrice),
        discount: Number(discount),
        amountPaidNow: Number(amountPaidNow),
        paymentMode,
      });
      setShowAdd(false);
    } catch (err: any) {
      alert(err?.message || 'Could not create member');
    } finally {
      setBusy(false);
    }
  };

  const handleRenewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!renewTarget) return;
    setBusy(true);
    try {
      const chosenPlan = plans.find((p) => p.id === selectedPlanId);
      await renewOrAddSubscription({
        memberId: renewTarget.id,
        planId: chosenPlan?.id || null,
        planName: chosenPlan?.name || 'Custom Renewal',
        startDate,
        endDate,
        planPrice: Number(planPrice),
        discount: Number(discount),
        amountPaidNow: Number(amountPaidNow),
        paymentMode,
      });
      setRenewTarget(null);
    } catch (err: any) {
      alert(err?.message || 'Renewal failed');
    } finally {
      setBusy(false);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget) return;
    setBusy(true);
    try {
      await updateMember(
        editTarget.id,
        {
          full_name: fullName.trim(),
          phone: phone.trim(),
          batch_id: batchId || null,
          notes: notes.trim(),
        },
        photoFile
      );
      setEditTarget(null);
    } catch (err: any) {
      alert(err?.message || 'Update failed');
    } finally {
      setBusy(false);
    }
  };

  const handleCollectDue = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dueTarget?.latestSub) return;
    setBusy(true);
    try {
      await collectBalanceDue(dueTarget.latestSub.id, Number(duePayAmount), paymentMode);
      setDueTarget(null);
    } catch (err: any) {
      alert(err?.message || 'Failed to record payment');
    } finally {
      setBusy(false);
    }
  };

  const filtered = useMemo(() => {
    return enrichedMembers.filter((m) => {
      if (tab === 'ACTIVE' && m.status !== 'ACTIVE') return false;
      if (tab === 'EXPIRING_SOON' && m.status !== 'EXPIRING_SOON') return false;
      if (tab === 'EXPIRED' && m.status !== 'EXPIRED') return false;
      if (tab === 'DUES' && m.totalBalanceDue <= 0) return false;
      if (batchFilter !== 'ALL' && m.batch_id !== batchFilter) return false;

      if (query.trim()) {
        const q = query.toLowerCase();
        return (
          m.full_name.toLowerCase().includes(q) ||
          m.phone.toLowerCase().includes(q) ||
          (m.batchName || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [enrichedMembers, tab, batchFilter, query]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Members & Renewals</h1>
          <p className="text-sm text-slate-500">
            Track expiry dates, partial balance dues, workout batches, and 1-tap WhatsApp reminders
          </p>
        </div>
        <button
          onClick={openAddModal}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-brand text-white text-sm font-semibold shadow-sm hover:opacity-95 transition"
        >
          <UserPlus className="w-4 h-4" />
          Enroll New Member
        </button>
      </div>

      {/* Filters & Search */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search member by name, phone, or batch..."
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-brand"
            />
          </div>
          <select
            value={batchFilter}
            onChange={(e) => setBatchFilter(e.target.value)}
            className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
          >
            <option value="ALL">All Workout Batches</option>
            {batches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ['ALL', `All (${enrichedMembers.length})`],
              ['ACTIVE', 'Active'],
              ['EXPIRING_SOON', 'Expiring ≤5d'],
              ['EXPIRED', 'Expired'],
              ['DUES', 'Has Balance Due'],
            ] as [FilterTab, string][]
          ).map(([key, label]) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                tab === key
                  ? 'bg-brand text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Member Cards / List */}
      {filtered.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-12 text-center text-sm text-slate-400">
          No members match your current filter.
        </div>
      ) : (
        <div className="grid gap-3">
          {filtered.map((m) => {
            const waUrl = buildWhatsAppLink({
              phone: m.phone,
              template: gym?.whatsapp_template || '',
              memberName: m.full_name,
              gymName: gym?.name || 'our gym',
              expiryDate: formatDateShort(m.latestSub?.end_date),
              balanceDueFormatted: formatMoney(m.totalBalanceDue, currency),
            });

            return (
              <div
                key={m.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:border-brand/40 transition"
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  {m.photo_url ? (
                    <img
                      src={m.photo_url}
                      alt={m.full_name}
                      className="w-12 h-12 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-xl bg-brand/15 text-brand font-bold flex items-center justify-center shrink-0">
                      {m.full_name.slice(0, 2).toUpperCase()}
                    </div>
                  )}

                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-bold text-sm sm:text-base">{m.full_name}</h3>
                      <StatusBadge status={m.status} daysLeft={m.daysLeft} />
                      {m.totalBalanceDue > 0 && (
                        <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300 border border-rose-200 dark:border-rose-800">
                          Balance Due: {formatMoney(m.totalBalanceDue, currency)}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      📞 {m.phone} • {m.batchName ? `🕒 ${m.batchName}` : 'Unassigned Batch'}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Plan: <strong className="text-slate-700 dark:text-slate-200">{m.latestSub?.plan_name || '—'}</strong> • Valid till:{' '}
                      <strong className="text-slate-700 dark:text-slate-200">
                        {formatDateShort(m.latestSub?.end_date)}
                      </strong>
                      {m.notes ? ` • Note: ${m.notes}` : ''}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium transition"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    WhatsApp
                  </a>

                  <button
                    onClick={() => openRenewModal(m)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-brand text-white text-xs font-semibold hover:opacity-95 transition"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Renew
                  </button>

                  {m.totalBalanceDue > 0 && m.latestSub && (
                    <button
                      onClick={() => {
                        setDueTarget(m);
                        setDuePayAmount(m.totalBalanceDue);
                        setPaymentMode('UPI');
                      }}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-semibold transition"
                    >
                      <IndianRupee className="w-3.5 h-3.5" />
                      Collect Due
                    </button>
                  )}

                  <button
                    onClick={() => {
                      setFullName(m.full_name);
                      setPhone(m.phone);
                      setBatchId(m.batch_id || '');
                      setNotes(m.notes || '');
                      setPhotoFile(null);
                      setEditTarget(m);
                    }}
                    className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
                    title="Edit Member"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>

                  <button
                    onClick={() => {
                      if (confirm(`Remove ${m.full_name} and their subscription records?`)) {
                        deleteMember(m.id);
                      }
                    }}
                    className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-500"
                    title="Delete Member"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Enroll New Member Modal */}
      <Modal
        open={showAdd}
        title="Enroll New Member & First Payment"
        onClose={() => setShowAdd(false)}
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleCreateMember} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-medium mb-1">Full Name *</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Arjun Nair"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">WhatsApp Phone *</label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 9876543210"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-medium mb-1">Assigned Workout Batch</label>
              <select
                value={batchId}
                onChange={(e) => setBatchId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              >
                <option value="">— No Specific Batch —</option>
                {batches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} ({b.start_time}–{b.end_time})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Member Photo (Optional)</label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setPhotoFile(e.target.files?.[0] || null)}
                className="w-full text-xs file:mr-3 file:px-3 file:py-1.5 file:rounded-lg file:border-0 file:bg-brand/15 file:text-brand file:font-semibold"
              />
            </div>
          </div>

          <hr className="border-slate-100 dark:border-slate-800" />

          <div className="grid sm:grid-cols-3 gap-3.5">
            <div>
              <label className="block text-xs font-medium mb-1">Membership Plan</label>
              <select
                value={selectedPlanId}
                onChange={(e) => handlePlanSelectChange(e.target.value, startDate)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              >
                {plans.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.duration_days}d - {formatMoney(p.price, currency)})
                  </option>
                ))}
                <option value="">Custom Plan</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Start Date</label>
              <input
                type="date"
                required
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  const p = plans.find((x) => x.id === selectedPlanId);
                  if (p) setEndDate(addDaysISO(e.target.value, p.duration_days));
                }}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Expiry Date</label>
              <input
                type="date"
                required
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Plan Fee ({currency})</label>
              <input
                type="number"
                min={0}
                value={planPrice}
                onChange={(e) => setPlanPrice(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Discount ({currency})</label>
              <input
                type="number"
                min={0}
                value={discount}
                onChange={(e) => {
                  const d = Number(e.target.value);
                  setDiscount(d);
                  setAmountPaidNow(Math.max(0, planPrice - d));
                }}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Paid Today ({currency})</label>
              <input
                type="number"
                min={0}
                value={amountPaidNow}
                onChange={(e) => setAmountPaidNow(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-semibold"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Payment Mode</label>
              <select
                value={paymentMode}
                onChange={(e) => setPaymentMode(e.target.value as PaymentMode)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              >
                {PAYMENT_MODES.map((pm) => (
                  <option key={pm} value={pm}>
                    {pm}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Health / Goal Notes</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional trainer notes, injuries, or locker number"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            />
          </div>

          <div className="flex items-center justify-between pt-2">
            <span className="text-xs text-slate-500">
              Pending Balance:{' '}
              <strong>
                {formatMoney(Math.max(0, planPrice - discount - amountPaidNow), currency)}
              </strong>
            </span>
            <button
              type="submit"
              disabled={busy}
              className="px-5 py-2.5 rounded-xl bg-brand text-white text-sm font-semibold shadow-sm hover:opacity-95 disabled:opacity-50"
            >
              {busy ? 'Saving...' : 'Enroll & Record Income'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Renew Membership Modal */}
      <Modal
        open={Boolean(renewTarget)}
        title={`Renew Membership — ${renewTarget?.full_name || ''}`}
        onClose={() => setRenewTarget(null)}
      >
        <form onSubmit={handleRenewSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium mb-1">Select Plan</label>
            <select
              value={selectedPlanId}
              onChange={(e) => handlePlanSelectChange(e.target.value, startDate)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            >
              {plans.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.duration_days}d - {formatMoney(p.price, currency)})
                </option>
              ))}
              <option value="">Custom Plan</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">New Start Date</label>
              <input
                type="date"
                required
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  const p = plans.find((x) => x.id === selectedPlanId);
                  if (p) setEndDate(addDaysISO(e.target.value, p.duration_days));
                }}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">New Expiry Date</label>
              <input
                type="date"
                required
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Plan Fee ({currency})</label>
              <input
                type="number"
                min={0}
                value={planPrice}
                onChange={(e) => setPlanPrice(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Discount ({currency})</label>
              <input
                type="number"
                min={0}
                value={discount}
                onChange={(e) => {
                  const d = Number(e.target.value);
                  setDiscount(d);
                  setAmountPaidNow(Math.max(0, planPrice - d));
                }}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Amount Paid Now ({currency})</label>
              <input
                type="number"
                min={0}
                value={amountPaidNow}
                onChange={(e) => setAmountPaidNow(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-semibold"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Payment Mode</label>
              <select
                value={paymentMode}
                onChange={(e) => setPaymentMode(e.target.value as PaymentMode)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              >
                {PAYMENT_MODES.map((pm) => (
                  <option key={pm} value={pm}>
                    {pm}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={busy}
            className="w-full py-2.5 rounded-xl bg-brand text-white text-sm font-semibold hover:opacity-95 disabled:opacity-50"
          >
            {busy ? 'Recording Renewal...' : 'Confirm Renewal & Log Income'}
          </button>
        </form>
      </Modal>

      {/* Edit Member Profile Modal */}
      <Modal
        open={Boolean(editTarget)}
        title={`Edit Member — ${editTarget?.full_name || ''}`}
        onClose={() => setEditTarget(null)}
      >
        <form onSubmit={handleEditSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium mb-1">Full Name</label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Phone</label>
            <input
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Workout Batch</label>
            <select
              value={batchId}
              onChange={(e) => setBatchId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            >
              <option value="">— Unassigned —</option>
              {batches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Update Photo</label>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setPhotoFile(e.target.files?.[0] || null)}
              className="w-full text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Notes</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={busy}
            className="w-full py-2.5 rounded-xl bg-brand text-white text-sm font-semibold"
          >
            {busy ? 'Saving...' : 'Save Changes'}
          </button>
        </form>
      </Modal>

      {/* Collect Pending Due Modal */}
      <Modal
        open={Boolean(dueTarget)}
        title={`Collect Balance Due — ${dueTarget?.full_name || ''}`}
        onClose={() => setDueTarget(null)}
      >
        <form onSubmit={handleCollectDue} className="space-y-4">
          <p className="text-xs text-slate-500">
            Total pending balance:{' '}
            <strong className="text-rose-600">
              {formatMoney(dueTarget?.totalBalanceDue || 0, currency)}
            </strong>
          </p>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Amount Collected ({currency})</label>
              <input
                type="number"
                min={1}
                max={dueTarget?.totalBalanceDue || undefined}
                required
                value={duePayAmount}
                onChange={(e) => setDuePayAmount(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-semibold"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Payment Mode</label>
              <select
                value={paymentMode}
                onChange={(e) => setPaymentMode(e.target.value as PaymentMode)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              >
                {PAYMENT_MODES.map((pm) => (
                  <option key={pm} value={pm}>
                    {pm}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <button
            type="submit"
            disabled={busy}
            className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold"
          >
            {busy ? 'Recording...' : 'Record Due Collection'}
          </button>
        </form>
      </Modal>
    </div>
  );
};
