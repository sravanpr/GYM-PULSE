import React, { useEffect, useState } from 'react';
import {
  Palette,
  Upload,
  Check,
  Plus,
  Trash2,
  Download,
  MessageCircle,
  Package,
} from 'lucide-react';
import { useGym } from '../context/GymContext';
import { THEME_PRESETS, applyGymTheme } from '../lib/theme';
import { DEFAULT_WELCOME_TEMPLATE, downloadFile, formatMoney, todayISO } from '../lib/utils';
import { Modal } from '../components/Modal';

const CURRENCIES = ['₹', '$', '€', '£', 'AED'];

export const SettingsPage: React.FC = () => {
  const {
    gym,
    plans,
    batches,
    members,
    subscriptions,
    transactions,
    updateGymSettings,
    savePlan,
    deletePlan,
  } = useGym();

  const [name, setName] = useState(gym?.name || '');
  const [phone, setPhone] = useState(gym?.phone || '');
  const [currency, setCurrency] = useState(gym?.currency || '₹');
  const [themeColor, setThemeColor] = useState(gym?.theme_color || '#10B981');
  const [darkMode, setDarkMode] = useState(gym?.dark_mode || false);
  const [waTemplate, setWaTemplate] = useState(gym?.whatsapp_template || '');
  const [welcomeWaTemplate, setWelcomeWaTemplate] = useState(
    gym?.welcome_whatsapp_template || DEFAULT_WELCOME_TEMPLATE
  );
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [savingBrand, setSavingBrand] = useState(false);
  const [savedToast, setSavedToast] = useState(false);

  const [showPlanModal, setShowPlanModal] = useState(false);
  const [planId, setPlanId] = useState<string | undefined>(undefined);
  const [planName, setPlanName] = useState('');
  const [durationDays, setDurationDays] = useState(30);
  const [planPrice, setPlanPrice] = useState(1200);

  useEffect(() => {
    if (gym) {
      setName(gym.name);
      setPhone(gym.phone || '');
      setCurrency(gym.currency);
      setThemeColor(gym.theme_color);
      setDarkMode(gym.dark_mode);
      setWaTemplate(gym.whatsapp_template);
      setWelcomeWaTemplate(gym.welcome_whatsapp_template || DEFAULT_WELCOME_TEMPLATE);
    }
  }, [gym]);

  const handleSaveBranding = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingBrand(true);
    try {
      await updateGymSettings(
        {
          name: name.trim(),
          phone: phone.trim(),
          currency,
          theme_color: themeColor,
          dark_mode: darkMode,
          whatsapp_template: waTemplate,
          welcome_whatsapp_template: welcomeWaTemplate,
        },
        logoFile
      );
      setLogoFile(null);
      setSavedToast(true);
      setTimeout(() => setSavedToast(false), 2500);
    } catch (err: any) {
      alert(err?.message || 'Could not update settings');
    } finally {
      setSavingBrand(false);
    }
  };

  const handleSavePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    await savePlan({
      id: planId,
      name: planName.trim(),
      duration_days: Number(durationDays),
      price: Number(planPrice),
    });
    setShowPlanModal(false);
  };

  const exportFullBackupJson = () => {
    const payload = {
      exported_at: new Date().toISOString(),
      gym,
      batches,
      plans,
      members,
      subscriptions,
      transactions,
    };
    downloadFile(
      JSON.stringify(payload, null, 2),
      `${gym?.name || 'gympulse'}-full-backup-${todayISO()}.json`,
      'application/json'
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Branding, Plans & Backup</h1>
        <p className="text-sm text-slate-500">
          Customize your gym's white-label theme, membership packages, WhatsApp templates, and offline backups
        </p>
      </div>

      {/* White-Label Branding & WhatsApp Templates */}
      <form
        onSubmit={handleSaveBranding}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-5"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Palette className="w-5 h-5 text-brand" />
            <h2 className="text-base font-bold">White-Label Logo & Color Theme</h2>
          </div>
          {savedToast && (
            <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
              ✓ Settings Saved!
            </span>
          )}
        </div>

        <div className="grid sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium mb-1">Gym Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Gym Contact Phone</label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Currency Symbol</label>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            >
              {CURRENCIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4 items-center">
          <div>
            <label className="block text-xs font-medium mb-2">Primary Brand Color</label>
            <div className="flex flex-wrap items-center gap-2.5">
              {THEME_PRESETS.map((preset) => (
                <button
                  key={preset.hex}
                  type="button"
                  onClick={() => {
                    setThemeColor(preset.hex);
                    applyGymTheme(preset.hex, darkMode);
                  }}
                  className="w-9 h-9 rounded-xl flex items-center justify-center text-white shadow-sm transition transform hover:scale-105"
                  style={{ backgroundColor: preset.hex }}
                  title={preset.name}
                >
                  {themeColor.toLowerCase() === preset.hex.toLowerCase() && (
                    <Check className="w-4 h-4" />
                  )}
                </button>
              ))}
              <label className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs cursor-pointer">
                <input
                  type="color"
                  value={themeColor}
                  onChange={(e) => {
                    setThemeColor(e.target.value);
                    applyGymTheme(e.target.value, darkMode);
                  }}
                  className="w-5 h-5 border-0 bg-transparent cursor-pointer"
                />
                <span>{themeColor}</span>
              </label>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium mb-2">
              Custom Gym Logo (Auto-compressed WebP &lt; 40 KB)
            </label>
            <label className="flex items-center gap-3 px-4 py-2.5 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 hover:border-brand cursor-pointer text-xs">
              <Upload className="w-4 h-4 text-brand shrink-0" />
              <span className="truncate">
                {logoFile ? logoFile.name : 'Click to upload new square gym logo'}
              </span>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setLogoFile(e.target.files?.[0] || null)}
                className="hidden"
              />
            </label>
          </div>
        </div>

        {/* Welcome WhatsApp Receipt Template */}
        <div className="pt-2">
          <div className="flex items-center gap-2 mb-1.5">
            <MessageCircle className="w-4 h-4 text-brand" />
            <label className="text-xs font-semibold">
              WhatsApp Welcome & Enrollment Receipt Template
            </label>
          </div>
          <textarea
            rows={3}
            value={welcomeWaTemplate}
            onChange={(e) => setWelcomeWaTemplate(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs sm:text-sm"
          />
          <p className="text-[11px] text-slate-400 mt-1">
            Available tags: <code>{'{member_name}'}</code>, <code>{'{gym_name}'}</code>,{' '}
            <code>{'{training_type}'}</code>, <code>{'{plan_name}'}</code>,{' '}
            <code>{'{membership_fee}'}</code>, <code>{'{training_fee}'}</code>,{' '}
            <code>{'{amount_paid}'}</code>, <code>{'{balance_due}'}</code>,{' '}
            <code>{'{expiry_date}'}</code>
          </p>
        </div>

        {/* Expiry Reminder WhatsApp Template */}
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <MessageCircle className="w-4 h-4 text-emerald-500" />
            <label className="text-xs font-semibold">WhatsApp Expiry Reminder Template</label>
          </div>
          <textarea
            rows={2}
            value={waTemplate}
            onChange={(e) => setWaTemplate(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs sm:text-sm"
          />
          <p className="text-[11px] text-slate-400 mt-1">
            Available tags: <code>{'{member_name}'}</code>, <code>{'{gym_name}'}</code>,{' '}
            <code>{'{training_type}'}</code>, <code>{'{expiry_date}'}</code>,{' '}
            <code>{'{balance_due}'}</code>
          </p>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={savingBrand}
            className="px-5 py-2.5 rounded-xl bg-brand text-white text-sm font-semibold shadow-sm hover:opacity-95 disabled:opacity-50"
          >
            {savingBrand ? 'Saving...' : 'Save Branding & Templates'}
          </button>
        </div>
      </form>

      {/* Membership Plans */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Package className="w-5 h-5 text-brand" />
            <div>
              <h2 className="text-base font-bold">Training Plans & Pricing</h2>
              <p className="text-xs text-slate-500">
                Templates used during 1-click member enrollment and renewals
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              setPlanId(undefined);
              setPlanName('');
              setDurationDays(30);
              setPlanPrice(1200);
              setShowPlanModal(true);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-brand text-white text-xs font-semibold"
          >
            <Plus className="w-4 h-4" />
            Add Plan
          </button>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {plans.map((p) => (
            <div
              key={p.id}
              className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between"
            >
              <div>
                <h3 className="font-bold text-sm">{p.name}</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {p.duration_days} Days •{' '}
                  <strong className="text-slate-800 dark:text-slate-100">
                    {formatMoney(p.price, currency)}
                  </strong>
                </p>
              </div>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => {
                    setPlanId(p.id);
                    setPlanName(p.name);
                    setDurationDays(p.duration_days);
                    setPlanPrice(Number(p.price));
                    setShowPlanModal(true);
                  }}
                  className="px-2.5 py-1 rounded-lg text-xs border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Edit
                </button>
                <button
                  onClick={() => {
                    if (confirm(`Delete plan "${p.name}"?`)) deletePlan(p.id);
                  }}
                  className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Free Tier 1-Click Full Backup */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold">1-Click Offline Data Backup ($0 Tier Safety)</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Download a complete snapshot of your members, subscriptions, batches, and financial ledger anytime.
          </p>
        </div>
        <button
          onClick={exportFullBackupJson}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs sm:text-sm font-semibold shrink-0"
        >
          <Download className="w-4 h-4 text-brand" />
          Download Full JSON Backup
        </button>
      </div>

      {/* Plan Modal */}
      <Modal
        open={showPlanModal}
        title={planId ? 'Edit Training Plan' : 'New Training Plan'}
        onClose={() => setShowPlanModal(false)}
      >
        <form onSubmit={handleSavePlan} className="space-y-4">
          <div>
            <label className="block text-xs font-medium mb-1">Plan Name *</label>
            <input
              type="text"
              required
              value={planName}
              onChange={(e) => setPlanName(e.target.value)}
              placeholder="Quarterly Cardio + Weights"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Duration (Days) *</label>
              <input
                type="number"
                min={1}
                required
                value={durationDays}
                onChange={(e) => setDurationDays(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Training Fee ({currency}) *</label>
              <input
                type="number"
                min={0}
                required
                value={planPrice}
                onChange={(e) => setPlanPrice(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
            </div>
          </div>
          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-brand text-white text-sm font-semibold"
          >
            Save Plan
          </button>
        </form>
      </Modal>
    </div>
  );
};
