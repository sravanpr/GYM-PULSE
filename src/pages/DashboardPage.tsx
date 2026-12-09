import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  AlertTriangle,
  Wallet,
  TrendingUp,
  MessageCircle,
  ArrowRight,
  CalendarClock,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { useGym } from '../context/GymContext';
import { buildWhatsAppLink, formatDateShort, formatMoney } from '../lib/utils';
import { StatusBadge } from '../components/StatusBadge';

export const DashboardPage: React.FC = () => {
  const { gym, enrichedMembers, transactions, batches } = useGym();
  const currency = gym?.currency || '₹';

  const stats = useMemo(() => {
    const activeCount = enrichedMembers.filter((m) => m.status === 'ACTIVE').length;
    const expiringSoon = enrichedMembers.filter((m) => m.status === 'EXPIRING_SOON');
    const expired = enrichedMembers.filter((m) => m.status === 'EXPIRED');
    const totalPendingDues = enrichedMembers.reduce((sum, m) => sum + m.totalBalanceDue, 0);

    const now = new Date();
    const ymPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

    let monthIncome = 0;
    let monthExpense = 0;
    for (const tx of transactions) {
      if (tx.transaction_date.startsWith(ymPrefix)) {
        if (tx.type === 'INCOME') monthIncome += Number(tx.amount);
        else monthExpense += Number(tx.amount);
      }
    }

    return {
      activeCount,
      expiringCount: expiringSoon.length,
      expiredCount: expired.length,
      totalPendingDues,
      monthIncome,
      monthExpense,
      monthNet: monthIncome - monthExpense,
      actionList: [...expiringSoon, ...expired].sort(
        (a, b) => (a.daysLeft ?? -999) - (b.daysLeft ?? -999)
      ),
    };
  }, [enrichedMembers, transactions]);

  const chartData = useMemo(() => {
    const months: { key: string; label: string; Income: number; Expense: number }[] = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleDateString('en-US', { month: 'short' });
      months.push({ key, label, Income: 0, Expense: 0 });
    }
    const map = new Map(months.map((m) => [m.key, m]));
    for (const tx of transactions) {
      const k = tx.transaction_date.slice(0, 7);
      const bucket = map.get(k);
      if (bucket) {
        if (tx.type === 'INCOME') bucket.Income += Number(tx.amount);
        else bucket.Expense += Number(tx.amount);
      }
    }
    return months;
  }, [transactions]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Command Dashboard
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Live snapshot of {gym?.name}'s memberships, schedule occupancy, and monthly profit
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Link
            to="/members"
            className="px-4 py-2 rounded-xl bg-brand text-white text-xs sm:text-sm font-semibold shadow-sm hover:opacity-95 transition"
          >
            + Add / Renew Member
          </Link>
          <Link
            to="/finance"
            className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs sm:text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-800 transition"
          >
            + Log Expense
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-medium">
            <span>Active Members</span>
            <Users className="w-4 h-4 text-brand" />
          </div>
          <p className="text-2xl sm:text-3xl font-bold mt-2">{stats.activeCount}</p>
          <p className="text-xs text-slate-400 mt-1">
            Out of {enrichedMembers.length} total enrolled
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-medium">
            <span>Expiring / Expired</span>
            <AlertTriangle className="w-4 h-4 text-amber-500" />
          </div>
          <p className="text-2xl sm:text-3xl font-bold mt-2 text-amber-600 dark:text-amber-400">
            {stats.expiringCount}{' '}
            <span className="text-sm font-normal text-rose-500">/ {stats.expiredCount} exp</span>
          </p>
          <p className="text-xs text-slate-400 mt-1">Within next 5 days / overdue</p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-medium">
            <span>Pending Balance Dues</span>
            <Wallet className="w-4 h-4 text-rose-500" />
          </div>
          <p className="text-2xl sm:text-3xl font-bold mt-2">
            {formatMoney(stats.totalPendingDues, currency)}
          </p>
          <p className="text-xs text-slate-400 mt-1">Unpaid partial membership fees</p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-medium">
            <span>This Month Net Profit</span>
            <TrendingUp className="w-4 h-4 text-emerald-500" />
          </div>
          <p
            className={`text-2xl sm:text-3xl font-bold mt-2 ${
              stats.monthNet >= 0
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {formatMoney(stats.monthNet, currency)}
          </p>
          <p className="text-xs text-slate-400 mt-1">
            In: {formatMoney(stats.monthIncome, currency)} • Out:{' '}
            {formatMoney(stats.monthExpense, currency)}
          </p>
        </div>
      </div>

      {/* Urgent Renewals + WhatsApp Alerts */}
      <div className="grid lg:grid-cols-5 gap-6">
        <div className="lg:col-span-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold">Renewal & Expiry Alerts</h2>
              <p className="text-xs text-slate-500">
                1-tap free WhatsApp reminders pre-filled with your gym template
              </p>
            </div>
            <Link
              to="/members"
              className="text-xs font-semibold text-brand flex items-center gap-1 hover:underline"
            >
              View all <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {stats.actionList.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-400">
              All memberships are healthy! No upcoming expirations in the next 5 days.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {stats.actionList.slice(0, 6).map((m) => {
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
                    className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-semibold text-sm truncate">{m.full_name}</p>
                        <StatusBadge status={m.status} daysLeft={m.daysLeft} />
                        {m.totalBalanceDue > 0 && (
                          <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">
                            Due: {formatMoney(m.totalBalanceDue, currency)}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {m.latestSub?.plan_name || 'No plan'} • Ends{' '}
                        {formatDateShort(m.latestSub?.end_date)}
                        {m.batchName ? ` • ${m.batchName}` : ''}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium transition"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        WhatsApp
                      </a>
                      <Link
                        to="/members"
                        className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800 transition"
                      >
                        Renew
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* 6-Month Cashflow Chart */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col">
          <div className="mb-4">
            <h2 className="text-base font-bold">6-Month Cashflow</h2>
            <p className="text-xs text-slate-500">Monthly Income vs. Expenses ({currency})</p>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.15} />
                <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 11 }} width={48} />
                <Tooltip
                  formatter={(value: any) => formatMoney(Number(value), currency)}
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid rgba(148,163,184,0.2)',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="Income" fill={gym?.theme_color || '#10B981'} radius={[6, 6, 0, 0]} />
                <Bar dataKey="Expense" fill="#F43F5E" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Batch Capacity Strip */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <CalendarClock className="w-4 h-4 text-brand" />
            <h2 className="text-base font-bold">Workout Batch Occupancy</h2>
          </div>
          <Link to="/batches" className="text-xs font-semibold text-brand hover:underline">
            Manage Batches →
          </Link>
        </div>

        {batches.length === 0 ? (
          <p className="text-xs text-slate-400">No batches created yet.</p>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {batches.map((b) => {
              const count = enrichedMembers.filter(
                (m) => m.batch_id === b.id && m.status !== 'EXPIRED'
              ).length;
              const pct = Math.min(100, Math.round((count / Math.max(1, b.capacity)) * 100));
              return (
                <div
                  key={b.id}
                  className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <p className="font-semibold text-sm truncate">{b.name}</p>
                    <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                      {count}/{b.capacity}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">
                    {b.start_time} – {b.end_time}
                    {b.trainer_name ? ` • Coach ${b.trainer_name}` : ''}
                  </p>
                  <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-brand transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
