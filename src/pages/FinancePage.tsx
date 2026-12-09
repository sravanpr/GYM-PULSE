import React, { useMemo, useState } from 'react';
import {
  TrendingUp,
  TrendingDown,
  Wallet,
  Plus,
  Download,
  Trash2,
} from 'lucide-react';
import { useGym } from '../context/GymContext';
import { PaymentMode, TransactionType } from '../types/database';
import { downloadFile, formatDateShort, formatMoney, todayISO } from '../lib/utils';
import { Modal } from '../components/Modal';

const INCOME_CATEGORIES = ['MEMBERSHIP', 'PERSONAL_TRAINING', 'SUPPLEMENTS', 'DAY_PASS', 'OTHER_INCOME'];
const EXPENSE_CATEGORIES = ['RENT', 'SALARY', 'UTILITIES', 'EQUIPMENT', 'MAINTENANCE', 'MARKETING', 'OTHER_EXPENSE'];
const PAYMENT_MODES: PaymentMode[] = ['UPI', 'CASH', 'CARD', 'BANK'];

export const FinancePage: React.FC = () => {
  const { gym, transactions, addTransaction, deleteTransaction } = useGym();
  const currency = gym?.currency || '₹';

  const now = new Date();
  const defaultMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const [selectedMonth, setSelectedMonth] = useState(defaultMonth);
  const [typeFilter, setTypeFilter] = useState<'ALL' | TransactionType>('ALL');

  const [modalType, setModalType] = useState<TransactionType | null>(null);
  const [category, setCategory] = useState('RENT');
  const [amount, setAmount] = useState('');
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('UPI');
  const [txDate, setTxDate] = useState(todayISO());
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);

  const openModal = (type: TransactionType) => {
    setModalType(type);
    setCategory(type === 'EXPENSE' ? 'RENT' : 'SUPPLEMENTS');
    setAmount('');
    setPaymentMode('UPI');
    setTxDate(todayISO());
    setNotes('');
  };

  const monthFiltered = useMemo(() => {
    return transactions.filter((t) => {
      if (selectedMonth && !t.transaction_date.startsWith(selectedMonth)) return false;
      if (typeFilter !== 'ALL' && t.type !== typeFilter) return false;
      return true;
    });
  }, [transactions, selectedMonth, typeFilter]);

  const summary = useMemo(() => {
    let income = 0;
    let expense = 0;
    for (const t of transactions) {
      if (!selectedMonth || t.transaction_date.startsWith(selectedMonth)) {
        if (t.type === 'INCOME') income += Number(t.amount);
        else expense += Number(t.amount);
      }
    }
    return { income, expense, net: income - expense };
  }, [transactions, selectedMonth]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalType) return;
    setBusy(true);
    try {
      await addTransaction({
        type: modalType,
        category,
        amount: Number(amount),
        payment_mode: paymentMode,
        transaction_date: txDate,
        notes: notes.trim(),
      });
      setModalType(null);
    } catch (err: any) {
      alert(err?.message || 'Could not save transaction');
    } finally {
      setBusy(false);
    }
  };

  const exportCsv = () => {
    const header = 'Date,Type,Category,Amount,PaymentMode,Notes';
    const rows = monthFiltered.map(
      (t) =>
        `${t.transaction_date},${t.type},${t.category},${t.amount},${t.payment_mode},"${(
          t.notes || ''
        ).replace(/"/g, '""')}"`
    );
    downloadFile(
      [header, ...rows].join('\n'),
      `${gym?.name || 'gym'}-ledger-${selectedMonth || 'all'}.csv`,
      'text/csv;charset=utf-8;'
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Income & Expense Ledger</h1>
          <p className="text-sm text-slate-500">
            Membership payments auto-post here; log studio expenses or extra income anytime
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => openModal('INCOME')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold transition"
          >
            <Plus className="w-4 h-4" />
            Extra Income
          </button>
          <button
            onClick={() => openModal('EXPENSE')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs sm:text-sm font-semibold transition"
          >
            <Plus className="w-4 h-4" />
            Log Expense
          </button>
          <button
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs sm:text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-800 transition"
          >
            <Download className="w-4 h-4" />
            CSV
          </button>
        </div>
      </div>

      {/* Month Selector & Summary */}
      <div className="grid sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Total Income</span>
            <TrendingUp className="w-4 h-4 text-emerald-500" />
          </div>
          <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">
            {formatMoney(summary.income, currency)}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Total Expenses</span>
            <TrendingDown className="w-4 h-4 text-rose-500" />
          </div>
          <p className="text-2xl font-bold text-rose-600 dark:text-rose-400 mt-1">
            {formatMoney(summary.expense, currency)}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Net Profit</span>
            <Wallet className="w-4 h-4 text-brand" />
          </div>
          <p
            className={`text-2xl font-bold mt-1 ${
              summary.net >= 0
                ? 'text-slate-900 dark:text-white'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {formatMoney(summary.net, currency)}
          </p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <label className="text-xs font-medium text-slate-500">Filter Month:</label>
          <input
            type="month"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
          />
          {selectedMonth && (
            <button
              onClick={() => setSelectedMonth('')}
              className="text-xs text-brand font-medium hover:underline"
            >
              All Time
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {(['ALL', 'INCOME', 'EXPENSE'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTypeFilter(t)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                typeFilter === t
                  ? 'bg-brand text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              {t === 'ALL' ? 'All Entries' : t === 'INCOME' ? 'Income Only' : 'Expenses Only'}
            </button>
          ))}
        </div>
      </div>

      {/* Ledger Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
        {monthFiltered.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-400">
            No transactions recorded for this period.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800/70 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Notes</th>
                  <th className="px-4 py-3">Mode</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {monthFiltered.map((tx) => (
                  <tr key={tx.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3 whitespace-nowrap text-xs text-slate-500">
                      {formatDateShort(tx.transaction_date)}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span
                        className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                          tx.type === 'INCOME'
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                            : 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300'
                        }`}
                      >
                        {tx.category}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300 max-w-xs truncate">
                      {tx.notes || '—'}
                    </td>
                    <td className="px-4 py-3 text-xs font-medium text-slate-500">
                      {tx.payment_mode}
                    </td>
                    <td
                      className={`px-4 py-3 text-right font-bold whitespace-nowrap ${
                        tx.type === 'INCOME'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {tx.type === 'INCOME' ? '+' : '-'}
                      {formatMoney(tx.amount, currency)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => {
                          if (confirm('Delete this ledger entry?')) deleteTransaction(tx.id);
                        }}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500"
                        title="Delete Transaction"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Income / Expense Modal */}
      <Modal
        open={Boolean(modalType)}
        title={modalType === 'EXPENSE' ? 'Log Gym Expense' : 'Record Extra Income'}
        onClose={() => setModalType(null)}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              >
                {(modalType === 'EXPENSE' ? EXPENSE_CATEGORIES : INCOME_CATEGORIES).map((c) => (
                  <option key={c} value={c}>
                    {c.replace('_', ' ')}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Amount ({currency}) *</label>
              <input
                type="number"
                min={1}
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="1500"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-semibold"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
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
            <div>
              <label className="block text-xs font-medium mb-1">Date</label>
              <input
                type="date"
                required
                value={txDate}
                onChange={(e) => setTxDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Description / Notes</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={
                modalType === 'EXPENSE'
                  ? 'e.g. Monthly electricity bill / Dumbbell rack repair'
                  : 'e.g. Walk-in day pass / Protein bar sale'
              }
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={busy}
            className={`w-full py-2.5 rounded-xl text-white text-sm font-semibold ${
              modalType === 'EXPENSE'
                ? 'bg-rose-600 hover:bg-rose-700'
                : 'bg-emerald-600 hover:bg-emerald-700'
            }`}
          >
            {busy ? 'Saving...' : modalType === 'EXPENSE' ? 'Save Expense' : 'Save Income'}
          </button>
        </form>
      </Modal>
    </div>
  );
};
