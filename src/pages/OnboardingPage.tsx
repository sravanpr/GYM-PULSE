import React, { useState } from 'react';
import { Dumbbell, Upload, Check } from 'lucide-react';
import { useGym } from '../context/GymContext';
import { THEME_PRESETS, applyGymTheme } from '../lib/theme';

const CURRENCIES = ['₹', '$', '€', '£', 'AED'];

export const OnboardingPage: React.FC = () => {
  const { createGymOnboarding, signOut } = useGym();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [currency, setCurrency] = useState('₹');
  const [themeColor, setThemeColor] = useState('#10B981');
  const [darkMode, setDarkMode] = useState(false);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const handleColorChange = (hex: string) => {
    setThemeColor(hex);
    applyGymTheme(hex, darkMode);
  };

  const handleDarkToggle = (dark: boolean) => {
    setDarkMode(dark);
    applyGymTheme(themeColor, dark);
  };

  const handleLogoPick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setLogoFile(f);
    setLogoPreview(URL.createObjectURL(f));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    try {
      await createGymOnboarding({
        name: name.trim(),
        phone: phone.trim(),
        currency,
        theme_color: themeColor,
        dark_mode: darkMode,
        logoFile,
      });
    } catch (error: any) {
      setErr(error?.message || 'Failed to set up gym profile');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-slate-50 dark:bg-slate-950">
      <div className="w-full max-w-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-lg p-6 sm:p-8 space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            {logoPreview ? (
              <img src={logoPreview} alt="Preview" className="w-12 h-12 rounded-xl object-cover border" />
            ) : (
              <div className="w-12 h-12 rounded-xl bg-brand flex items-center justify-center text-white shadow">
                <Dumbbell className="w-6 h-6" />
              </div>
            )}
            <div>
              <h1 className="text-xl font-bold text-slate-900 dark:text-white">
                Brand Your Gym Workspace
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                60-second setup • You can customize everything later in Settings
              </p>
            </div>
          </div>
          <button onClick={signOut} className="text-xs text-slate-400 hover:text-rose-500">
            Sign out
          </button>
        </div>

        {err && (
          <div className="p-3 rounded-xl bg-rose-50 text-rose-700 text-xs border border-rose-200">
            {err}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">Gym Name *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. IronCore Fitness"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Gym Contact / WhatsApp</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98765 43210"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">Currency Symbol</label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              >
                {CURRENCIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">Gym Logo (Auto-compressed WebP)</label>
              <label className="flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 hover:border-brand cursor-pointer text-xs font-medium text-slate-600 dark:text-slate-300">
                <Upload className="w-4 h-4 text-brand" />
                <span>{logoFile ? logoFile.name : 'Upload Square Logo'}</span>
                <input type="file" accept="image/*" onChange={handleLogoPick} className="hidden" />
              </label>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium mb-2">Brand Theme Color</label>
            <div className="flex flex-wrap items-center gap-2.5">
              {THEME_PRESETS.map((preset) => (
                <button
                  key={preset.hex}
                  type="button"
                  onClick={() => handleColorChange(preset.hex)}
                  className="w-9 h-9 rounded-xl flex items-center justify-center text-white shadow-sm transition transform hover:scale-105"
                  style={{ backgroundColor: preset.hex }}
                  title={preset.name}
                >
                  {themeColor.toLowerCase() === preset.hex.toLowerCase() && <Check className="w-4 h-4" />}
                </button>
              ))}
              <label className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs cursor-pointer">
                <input
                  type="color"
                  value={themeColor}
                  onChange={(e) => handleColorChange(e.target.value)}
                  className="w-5 h-5 border-0 bg-transparent cursor-pointer"
                />
                <span>Custom Hex</span>
              </label>
            </div>
          </div>

          <div className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800">
            <div>
              <p className="text-sm font-medium">Dark Mode Dashboard</p>
              <p className="text-xs text-slate-500">Sleek high-contrast dark theme for gym desks</p>
            </div>
            <input
              type="checkbox"
              checked={darkMode}
              onChange={(e) => handleDarkToggle(e.target.checked)}
              className="w-4 h-4 accent-emerald-600"
            />
          </div>

          <button
            type="submit"
            disabled={busy || !name.trim()}
            className="w-full py-3 rounded-xl bg-brand text-white font-semibold text-sm shadow-sm hover:opacity-95 disabled:opacity-50 transition"
          >
            {busy ? 'Creating Your Gym Workspace...' : 'Launch My Gym Dashboard →'}
          </button>
        </form>
      </div>
    </div>
  );
};
