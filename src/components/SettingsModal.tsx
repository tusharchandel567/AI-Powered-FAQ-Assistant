import React, { useState, useEffect } from 'react';
import { X, Key, Sparkles, Thermometer, Info, ExternalLink, Save, ShieldCheck } from 'lucide-react';
import { GeminiSettings, DEFAULT_SETTINGS, GEMINI_MODELS } from '../types';

interface Props {
  open: boolean;
  onClose: () => void;
  settings: GeminiSettings;
  onSave: (s: GeminiSettings) => void;
}

export const SettingsModal: React.FC<Props> = ({ open, onClose, settings, onSave }) => {
  const [local, setLocal] = useState<GeminiSettings>(settings);
  const [showKey, setShowKey] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (open) {
      setLocal(settings);
      setSaved(false);
    }
  }, [open, settings]);

  if (!open) return null;

  const handleSave = () => {
    onSave(local);
    setSaved(true);
    setTimeout(() => setSaved(false), 1500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-md" onClick={onClose} />
      <div className="relative w-full max-w-lg overflow-hidden rounded-3xl shadow-2xl rainbow-border">
        <div className="relative glass-strong rounded-3xl overflow-hidden">
          {/* Decorative orbs */}
          <div className="absolute -top-20 -right-20 w-60 h-60 rounded-full bg-gradient-to-br from-violet-500/30 to-fuchsia-500/30 blur-3xl pointer-events-none" />
          <div className="absolute -bottom-20 -left-20 w-60 h-60 rounded-full bg-gradient-to-br from-cyan-500/20 to-emerald-500/20 blur-3xl pointer-events-none" />

          {/* Header */}
          <div className="relative flex items-center justify-between px-6 py-5 border-b border-white/40 dark:border-white/5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-indigo-500 via-violet-500 to-fuchsia-500 flex items-center justify-center text-white brand-glow shadow-lg">
                <Sparkles size={18} />
              </div>
              <div>
                <h2 className="font-extrabold text-gray-900 dark:text-white text-gradient">Settings</h2>
                <p className="text-[11px] text-gray-500 dark:text-gray-400">Configure your AI assistant</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 rounded-xl glass hover:bg-white dark:hover:bg-white/10 text-gray-600 dark:text-gray-300 transition"
              aria-label="Close"
            >
              <X size={18} />
            </button>
          </div>

          {/* Body */}
          <div className="relative p-6 space-y-5 max-h-[70vh] overflow-y-auto">
            {/* API Key */}
            <div>
              <label className="flex items-center gap-1.5 text-sm font-bold text-gray-800 dark:text-gray-100 mb-1.5">
                <Key size={14} className="text-indigo-500" /> Gemini API Key
              </label>
              <div className="relative rainbow-border rounded-2xl">
                <div className="relative rounded-2xl glass">
                  <input
                    type={showKey ? 'text' : 'password'}
                    value={local.apiKey}
                    onChange={(e) => setLocal({ ...local, apiKey: e.target.value.trim() })}
                    placeholder="AIza..."
                    className="w-full px-4 py-3 text-sm rounded-2xl bg-transparent focus:outline-none text-gray-900 dark:text-gray-100 font-mono pr-20"
                  />
                  <button
                    type="button"
                    onClick={() => setShowKey((v) => !v)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-xs px-3 py-1.5 rounded-xl glass text-gray-600 dark:text-gray-300 hover:bg-white dark:hover:bg-white/10 transition font-semibold"
                  >
                    {showKey ? 'Hide' : 'Show'}
                  </button>
                </div>
              </div>
              <a
                href="https://aistudio.google.com/apikey"
                target="_blank"
                rel="noreferrer noopener"
                className="inline-flex items-center gap-1 text-xs text-indigo-600 dark:text-indigo-400 hover:underline mt-2 font-semibold"
              >
                Get a free API key from Google AI Studio <ExternalLink size={11} />
              </a>
            </div>

            {/* Model */}
            <div>
              <label className="flex items-center gap-1.5 text-sm font-bold text-gray-800 dark:text-gray-100 mb-1.5">
                <Sparkles size={14} className="text-fuchsia-500" /> Model
              </label>
              <select
                value={local.model}
                onChange={(e) => setLocal({ ...local, model: e.target.value })}
                className="w-full px-4 py-3 text-sm rounded-2xl glass focus:outline-none focus:ring-2 focus:ring-indigo-400/50 text-gray-900 dark:text-gray-100 font-semibold cursor-pointer"
              >
                {GEMINI_MODELS.map((m) => (
                  <option key={m} value={m} className="bg-white dark:bg-gray-900">
                    {m}
                  </option>
                ))}
              </select>
            </div>

            {/* Temperature */}
            <div>
              <label className="flex items-center justify-between text-sm font-bold text-gray-800 dark:text-gray-100 mb-2">
                <span className="flex items-center gap-1.5">
                  <Thermometer size={14} className="text-amber-500" /> Temperature
                </span>
                <span className="text-xs text-gradient font-extrabold">{local.temperature.toFixed(2)}</span>
              </label>
              <input
                type="range"
                min={0}
                max={2}
                step={0.05}
                value={local.temperature}
                onChange={(e) => setLocal({ ...local, temperature: parseFloat(e.target.value) })}
                className="w-full accent-fuchsia-500"
              />
              <div className="flex justify-between text-[10px] text-gray-500 dark:text-gray-400 mt-1 font-semibold">
                <span>🧊 Precise</span>
                <span>🔥 Creative</span>
              </div>
            </div>

            {/* System prompt */}
            <div>
              <label className="flex items-center gap-1.5 text-sm font-bold text-gray-800 dark:text-gray-100 mb-1.5">
                <Info size={14} className="text-cyan-500" /> System prompt
              </label>
              <textarea
                value={local.systemPrompt}
                onChange={(e) => setLocal({ ...local, systemPrompt: e.target.value })}
                rows={4}
                className="w-full px-4 py-3 text-sm rounded-2xl glass focus:outline-none focus:ring-2 focus:ring-indigo-400/50 text-gray-900 dark:text-gray-100 resize-none leading-relaxed"
              />
              <button
                onClick={() => setLocal({ ...local, systemPrompt: DEFAULT_SETTINGS.systemPrompt })}
                className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline mt-1.5 font-semibold"
              >
                Reset to default
              </button>
            </div>

            {/* Privacy note */}
            <div className="relative rounded-2xl p-4 overflow-hidden border border-emerald-200/60 dark:border-emerald-900/40 bg-gradient-to-br from-emerald-50/80 to-teal-50/80 dark:from-emerald-950/40 dark:to-teal-950/40">
              <div className="flex items-start gap-2.5 text-xs text-emerald-800 dark:text-emerald-300 leading-relaxed">
                <ShieldCheck size={16} className="flex-shrink-0 mt-0.5 text-emerald-500" />
                <div>
                  <strong className="font-bold">Privacy-first.</strong> Your API key is stored locally in your browser. In production, proxy through a <strong>Next.js Route Handler</strong> to keep keys server-side and enable rate limiting.
                </div>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="relative flex items-center justify-end gap-2 px-6 py-4 border-t border-white/40 dark:border-white/5 bg-white/30 dark:bg-white/5">
            <button
              onClick={onClose}
              className="px-4 py-2.5 text-sm rounded-xl glass text-gray-700 dark:text-gray-200 hover:bg-white dark:hover:bg-white/10 font-semibold transition"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              className="flex items-center gap-1.5 px-5 py-2.5 text-sm rounded-xl bg-gradient-to-r from-indigo-500 via-violet-500 to-fuchsia-500 text-white font-bold shadow-xl glow-pulse hover:brightness-110 transition"
            >
              {saved ? <>Saved ✓</> : <><Save size={14} /> Save</>}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
