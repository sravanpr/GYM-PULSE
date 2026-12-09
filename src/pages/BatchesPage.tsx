import React, { useState } from 'react';
import { CalendarClock, Plus, Edit3, Trash2, Users } from 'lucide-react';
import { useGym } from '../context/GymContext';
import { Batch } from '../types/database';
import { Modal } from '../components/Modal';
import { StatusBadge } from '../components/StatusBadge';

export const BatchesPage: React.FC = () => {
  const { batches, enrichedMembers, saveBatch, deleteBatch, updateMember } = useGym();

  const [editing, setEditing] = useState<Partial<Batch> | null>(null);
  const [name, setName] = useState('');
  const [startTime, setStartTime] = useState('06:00');
  const [endTime, setEndTime] = useState('08:00');
  const [trainerName, setTrainerName] = useState('');
  const [capacity, setCapacity] = useState(30);
  const [busy, setBusy] = useState(false);

  const [rosterBatch, setRosterBatch] = useState<Batch | null>(null);

  const openCreate = () => {
    setEditing({});
    setName('');
    setStartTime('06:00');
    setEndTime('08:00');
    setTrainerName('');
    setCapacity(30);
  };

  const openEdit = (b: Batch) => {
    setEditing(b);
    setName(b.name);
    setStartTime(b.start_time);
    setEndTime(b.end_time);
    setTrainerName(b.trainer_name);
    setCapacity(b.capacity);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await saveBatch({
        id: editing?.id,
        name: name.trim(),
        start_time: startTime,
        end_time: endTime,
        trainer_name: trainerName.trim(),
        capacity: Number(capacity),
      });
      setEditing(null);
    } catch (err: any) {
      alert(err?.message || 'Failed to save batch');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Workout Batches & Schedules</h1>
          <p className="text-sm text-slate-500">
            Organize members into recurring floor slots and track trainer capacity
          </p>
        </div>
        <button
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-brand text-white text-sm font-semibold shadow-sm hover:opacity-95 transition"
        >
          <Plus className="w-4 h-4" />
          New Workout Batch
        </button>
      </div>

      {batches.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-12 text-center text-sm text-slate-400">
          No batches created yet. Create Morning & Evening batches to schedule your members.
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {batches.map((b) => {
            const assigned = enrichedMembers.filter((m) => m.batch_id === b.id);
            const activeInBatch = assigned.filter((m) => m.status !== 'EXPIRED').length;
            const pct = Math.min(100, Math.round((activeInBatch / Math.max(1, b.capacity)) * 100));

            return (
              <div
                key={b.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-bold text-base">{b.name}</h3>
                      <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1.5">
                        <CalendarClock className="w-3.5 h-3.5 text-brand" />
                        {b.start_time} – {b.end_time}
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => openEdit(b)}
                        className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500"
                        title="Edit Batch"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => {
                          if (confirm(`Delete batch "${b.name}"? Assigned members will become unassigned.`)) {
                            deleteBatch(b.id);
                          }
                        }}
                        className="p-1.5 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-500"
                        title="Delete Batch"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    Trainer: <strong>{b.trainer_name || 'General Floor'}</strong>
                  </p>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-500">Active Floor Occupancy</span>
                      <span className="font-semibold">
                        {activeInBatch} / {b.capacity} ({pct}%)
                      </span>
                    </div>
                    <div className="w-full h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-brand transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => setRosterBatch(b)}
                  className="w-full py-2 px-3 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold flex items-center justify-center gap-2 transition"
                >
                  <Users className="w-3.5 h-3.5 text-brand" />
                  View Roster ({assigned.length} members)
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Batch Modal */}
      <Modal
        open={Boolean(editing)}
        title={editing?.id ? 'Edit Workout Batch' : 'Create Workout Batch'}
        onClose={() => setEditing(null)}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-medium mb-1">Batch Name *</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Morning Cardio & Weights"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Start Time</label>
              <input
                type="time"
                required
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">End Time</label>
              <input
                type="time"
                required
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Trainer / Coach Name</label>
              <input
                type="text"
                value={trainerName}
                onChange={(e) => setTrainerName(e.target.value)}
                placeholder="Rahul"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Max Capacity</label>
              <input
                type="number"
                min={1}
                required
                value={capacity}
                onChange={(e) => setCapacity(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={busy}
            className="w-full py-2.5 rounded-xl bg-brand text-white text-sm font-semibold"
          >
            {busy ? 'Saving...' : 'Save Batch'}
          </button>
        </form>
      </Modal>

      {/* Roster Modal */}
      <Modal
        open={Boolean(rosterBatch)}
        title={`Batch Roster — ${rosterBatch?.name || ''}`}
        onClose={() => setRosterBatch(null)}
        maxWidth="max-w-xl"
      >
        <div className="space-y-3">
          {enrichedMembers.filter((m) => m.batch_id === rosterBatch?.id).length === 0 ? (
            <p className="text-sm text-slate-400 py-6 text-center">
              No members assigned to this batch yet.
            </p>
          ) : (
            enrichedMembers
              .filter((m) => m.batch_id === rosterBatch?.id)
              .map((m) => (
                <div
                  key={m.id}
                  className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200 dark:border-slate-800"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm">{m.full_name}</span>
                      <StatusBadge status={m.status} daysLeft={m.daysLeft} />
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">{m.phone}</p>
                  </div>
                  <select
                    value={m.batch_id || ''}
                    onChange={(e) => updateMember(m.id, { batch_id: e.target.value || null })}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                  >
                    <option value="">Unassign</option>
                    {batches.map((b) => (
                      <option key={b.id} value={b.id}>
                        Move → {b.name}
                      </option>
                    ))}
                  </select>
                </div>
              ))
          )}
        </div>
      </Modal>
    </div>
  );
};
