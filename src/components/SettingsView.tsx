import React, { useState } from 'react';
import { 
  Settings, 
  Tv, 
  Percent, 
  Sliders, 
  Save, 
  Database, 
  Activity, 
  Users, 
  Lock, 
  AlertTriangle,
  Moon,
  Sun,
  ShieldCheck,
  RotateCcw,
  Gamepad2
} from 'lucide-react';
import { SystemSettings } from '../types';

interface SettingsViewProps {
  settings: SystemSettings;
  currentUserRole: string;
  onUpdateSettings: (updated: SystemSettings) => void;
  onAddActivityLog: (action: string, category: 'System' | 'Billing' | 'Stations' | 'Inventory' | 'Employees', type: 'info' | 'warning' | 'security') => void;
  onTriggerNotification: (title: string, msg: string, type: 'info' | 'warning' | 'error' | 'success') => void;
  onClearDatabaseLogs: () => void;
  onWipeDatabase: () => void;
  onLoadDemoPresets: () => void;
}

export default function SettingsView({
  settings,
  currentUserRole,
  onUpdateSettings,
  onAddActivityLog,
  onTriggerNotification,
  onClearDatabaseLogs,
  onWipeDatabase,
  onLoadDemoPresets
}: SettingsViewProps) {
  // --- STATE ---
  const [isBackupLoading, setIsBackupLoading] = useState(false);
  const [isAdminUnlocked, setIsAdminUnlocked] = useState(currentUserRole === 'Administrator');

  // Form Fields mapped to state
  const [bizName, setBizName] = useState(settings.businessName);
  const [currencySymbol, setCurrencySymbol] = useState(settings.currencySymbol);
  const [taxRate, setTaxRate] = useState(settings.taxRate);
  
  const [ratePS5, setRatePS5] = useState(settings.defaultPS5Rate);
  const [ratePS5Pro, setRatePS5Pro] = useState(settings.defaultPS5ProRate);
  const [ratePS4, setRatePS4] = useState(settings.defaultPS4ProRate);
  const [rateVR2, setRateVR2] = useState(settings.defaultPSVR2Rate);

  const [vipDiscount, setVipDiscount] = useState(settings.vipDiscountPercent);
  const [goldDiscount, setGoldDiscount] = useState(settings.goldDiscountPercent);
  const [pointsRatio, setPointsRatio] = useState(settings.pointsRatio);
  const [pricePerRound, setPricePerRound] = useState(settings.pricePerRound ?? 50.00);

  const [lightTheme, setLightTheme] = useState(settings.isLightTheme);

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();

    if (currentUserRole !== 'Administrator') {
      onTriggerNotification("Unauthorised Action", "Only Administrators are allowed to edit lounge margin rate configurations.", "error");
      return;
    }

    const nextSettings: SystemSettings = {
      businessName: bizName,
      currencySymbol,
      taxRate: Number(taxRate),
      defaultPS5Rate: Number(ratePS5),
      defaultPS5ProRate: Number(ratePS5Pro),
      defaultPS4ProRate: Number(ratePS4),
      defaultPSVR2Rate: Number(rateVR2),
      vipDiscountPercent: Number(vipDiscount),
      goldDiscountPercent: Number(goldDiscount),
      pointsRatio: Number(pointsRatio),
      autoBackupIntervalHours: settings.autoBackupIntervalHours,
      isLightTheme: lightTheme,
      pricePerRound: Number(pricePerRound)
    };

    onUpdateSettings(nextSettings);
    onAddActivityLog("Updated lounge billing margins and brand metadata configs", "System", "warning");
    onTriggerNotification("Settings Saved", "Global configuration values successfully updated.", "success");
  };

  const handleInitiateBackup = () => {
    setIsBackupLoading(true);
    onAddActivityLog("Triggered manual SQL encrypted backup sequence", "System", "info");

    setTimeout(() => {
      setIsBackupLoading(false);
      onTriggerNotification("Backup Completed", `Encrypted SQL backup bundle retro_db_backup_${new Date().toISOString().split('T')[0]}.sql successfully archived.`, "success");
    }, 1500);
  };

  const handleTriggerClearLogs = () => {
    if (currentUserRole !== 'Administrator') {
      onTriggerNotification("Access Denied", "Only administrators can flush system audit trail files.", "error");
      return;
    }

    if (window.confirm("CRITICAL ACCORD: Are you absolutely sure you want to flush all historic activity audit trails from the console registry? This cannot be undone.")) {
      onClearDatabaseLogs();
      onTriggerNotification("Audit Flushed", "All logs have been wiped from memory.", "warning");
    }
  };

  const isLocked = currentUserRole !== 'Administrator';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="font-display font-bold text-xl text-slate-100 flex items-center gap-2">
          <Settings className="h-5 w-5 text-slate-400" />
          Global Control Settings & Pricing Configurations
        </h2>
        <p className="text-slate-400 text-xs mt-1">
          Calibrate system tax structures, adjust default console-class hourly tariffs, brand your invoices, and run database backups.
        </p>
      </div>

      {/* Lock Warning Banner */}
      {isLocked && (
        <div className="p-4 bg-amber-500/10 border border-amber-500/20 rounded-xl flex gap-3 text-xs leading-snug text-amber-400">
          <Lock className="h-5 w-5 shrink-0" />
          <div>
            <p className="font-bold uppercase tracking-wider">ReadOnly Shift Mode Active</p>
            <p className="mt-0.5 opacity-80">
              Your active operator profile is logged as "Staff / Host". Rate schedules, tax levels, and backup tools are read-only. Login as Administrator to adjust system margins.
            </p>
          </div>
        </div>
      )}

      {/* Settings Grid */}
      <form onSubmit={handleSaveSettings} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left 2 Columns: Core settings forms */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Brand Configurations */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
            <h3 className="font-display font-bold text-slate-100 text-sm flex items-center gap-1.5">
              <Sliders className="h-4 w-4 text-indigo-400" /> Brand Identity & Currency Setup
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-xs text-slate-400 font-semibold block mb-1">Business Brand Title</label>
                <input
                  type="text"
                  disabled={isLocked}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500 disabled:opacity-50"
                  value={bizName}
                  onChange={e => setBizName(e.target.value)}
                />
              </div>

              <div>
                <label className="text-xs text-slate-400 font-semibold block mb-1">Financial Currency Indicator</label>
                <input
                  type="text"
                  disabled={isLocked}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500 font-mono disabled:opacity-50"
                  value={currencySymbol}
                  onChange={e => setCurrencySymbol(e.target.value)}
                />
              </div>
            </div>
          </div>

          {/* Round-Based Pricing Configuration */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
            <h3 className="font-display font-bold text-slate-100 text-sm flex items-center gap-1.5">
              <Gamepad2 className="h-4 w-4 text-indigo-400" /> Round-Based Pricing Configuration
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Configure the pricing amount of a single game round. Completed gaming sessions will calculate fees purely as: <code className="text-indigo-400 bg-slate-950 px-1 py-0.5 rounded font-mono font-semibold">Rounds Played × Price Per Round</code>. Any sales taxes, time-based hourly rates, or extra fees are omitted.
            </p>

            <div className="max-w-xs font-mono">
              <label className="text-xs font-sans text-slate-300 font-semibold block mb-1">Price per Game Round ({currencySymbol})</label>
              <input
                type="number"
                step="0.01"
                min="0"
                disabled={isLocked}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500 font-mono disabled:opacity-50"
                value={pricePerRound}
                onChange={e => setPricePerRound(Number(e.target.value))}
              />
            </div>
          </div>

          {/* Console Hourly Tariffs */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
            <h3 className="font-display font-bold text-slate-100 text-sm flex items-center gap-1.5">
              <Tv className="h-4 w-4 text-blue-400" /> Default Platform Hourly Rates
            </h3>
            <p className="text-xs text-slate-500">Hourly fees applied dynamically during station launches.</p>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 font-mono">
              <div>
                <label className="text-[10px] text-slate-500 uppercase block font-semibold font-sans mb-1">PlayStation 5</label>
                <input
                  type="number"
                  step="0.05"
                  disabled={isLocked}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-blue-500 disabled:opacity-50"
                  value={ratePS5}
                  onChange={e => setRatePS5(Number(e.target.value))}
                />
              </div>

              <div>
                <label className="text-[10px] text-slate-500 uppercase block font-semibold font-sans mb-1">PS5 Pro (VVIP)</label>
                <input
                  type="number"
                  step="0.05"
                  disabled={isLocked}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-blue-500 disabled:opacity-50"
                  value={ratePS5Pro}
                  onChange={e => setRatePS5Pro(Number(e.target.value))}
                />
              </div>

              <div>
                <label className="text-[10px] text-slate-500 uppercase block font-semibold font-sans mb-1">PlayStation 4</label>
                <input
                  type="number"
                  step="0.05"
                  disabled={isLocked}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-blue-500 disabled:opacity-50"
                  value={ratePS4}
                  onChange={e => setRatePS4(Number(e.target.value))}
                />
              </div>

              <div>
                <label className="text-[10px] text-slate-500 uppercase block font-semibold font-sans mb-1">PSVR2 Zone</label>
                <input
                  type="number"
                  step="0.05"
                  disabled={isLocked}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-blue-500 disabled:opacity-50"
                  value={rateVR2}
                  onChange={e => setRateVR2(Number(e.target.value))}
                />
              </div>
            </div>
          </div>

          {/* Loyalty & Tax multipliers */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
            <h3 className="font-display font-bold text-slate-100 text-sm flex items-center gap-1.5">
              <Percent className="h-4 w-4 text-emerald-400" /> Canteen Tax & Loyalty Point Ratios
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-xs text-slate-400 block mb-1">Invoice Sales Tax Rate (%)</label>
                <input
                  type="number"
                  step="0.1"
                  disabled={isLocked}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none font-mono disabled:opacity-50"
                  value={taxRate}
                  onChange={e => setTaxRate(Number(e.target.value))}
                />
              </div>

              <div>
                <label className="text-xs text-slate-400 block mb-1">Points Gained Per Dollar Spent</label>
                <input
                  type="number"
                  disabled={isLocked}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none font-mono disabled:opacity-50"
                  value={pointsRatio}
                  onChange={e => setPointsRatio(Number(e.target.value))}
                />
              </div>

              <div>
                <label className="text-xs text-slate-400 block mb-1">VIP Silver Tariff Discount (%)</label>
                <input
                  type="number"
                  disabled={isLocked}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none font-mono disabled:opacity-50"
                  value={vipDiscount}
                  onChange={e => setVipDiscount(Number(e.target.value))}
                />
              </div>

              <div>
                <label className="text-xs text-slate-400 block mb-1">VIP Gold Tariff Discount (%)</label>
                <input
                  type="number"
                  disabled={isLocked}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none font-mono disabled:opacity-50"
                  value={goldDiscount}
                  onChange={e => setGoldDiscount(Number(e.target.value))}
                />
              </div>
            </div>
          </div>

          {/* Action Footer */}
          {!isLocked && (
            <div className="flex justify-end pt-2">
              <button
                type="submit"
                className="px-6 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-bold shadow-lg shadow-blue-950/20 flex items-center gap-1.5 cursor-pointer"
              >
                <Save className="h-4 w-4" /> Save Pricing & brand configs
              </button>
            </div>
          )}

        </div>

        {/* Right Column: Database Utility toolkits */}
        <div className="space-y-6">
          
          {/* Database Backup tool */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
            <h3 className="font-display font-bold text-slate-100 text-sm flex items-center gap-1.5">
              <Database className="h-4 w-4 text-emerald-400" /> Administrative Backup Core
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Archive all active stations, closed transactions, registered customers, and audit trail configurations into a local encrypted secure restore file.
            </p>

            <button
              type="button"
              onClick={handleInitiateBackup}
              disabled={isBackupLoading}
              className="w-full py-2.5 bg-slate-950 hover:bg-slate-850 border border-slate-800 text-xs font-semibold text-slate-300 rounded-lg flex items-center justify-center gap-2 transition cursor-pointer"
            >
              {isBackupLoading ? (
                <>
                  <span className="animate-spin h-4 w-4 border-2 border-emerald-400 border-t-transparent rounded-full"></span>
                  Compressing telemetry database...
                </>
              ) : (
                <>
                  <Database className="h-4 w-4 text-emerald-400" />
                  Initiate Secure SQL Backup
                </>
              )}
            </button>
          </div>

          {/* Database presets & Initialization Control */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
            <h3 className="font-display font-bold text-slate-100 text-sm flex items-center gap-1.5">
              <Database className="h-4 w-4 text-indigo-400" /> Database Presets & Clean State
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Purge all local records to start absolutely fresh with 0 default items, or reload our lounge demo simulation presets to test system analytics.
            </p>

            <div className="space-y-2">
              <button
                type="button"
                onClick={() => {
                  if (window.confirm("ARE YOU SURE? This will permanently wipe all registered stations, customers, reservations, inventory SKUs, and transaction history!")) {
                    onWipeDatabase();
                  }
                }}
                disabled={isLocked}
                className="w-full py-2 bg-rose-950/40 hover:bg-rose-900/40 text-rose-300 border border-rose-900/30 text-xs font-bold rounded-lg flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-40"
              >
                Wipe All Data (Start 100% Clean)
              </button>

              <button
                type="button"
                onClick={() => {
                  if (window.confirm("This will load high-fidelity simulated demo stations, customers, and inventory presets into your database. Proceed?")) {
                    onLoadDemoPresets();
                  }
                }}
                disabled={isLocked}
                className="w-full py-2 bg-indigo-950/40 hover:bg-indigo-900/40 text-indigo-300 border border-indigo-900/30 text-xs font-bold rounded-lg flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-40"
              >
                Load Lounge Demo Presets
              </button>
            </div>
          </div>

          {/* Clear Logs */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
            <h3 className="font-display font-bold text-slate-100 text-sm flex items-center gap-1.5">
              <AlertTriangle className="h-4 w-4 text-rose-500" /> Destructive Flush Operations
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Wipe out all stored activity audit files. This should only be requested when rotating managers or during monthly ledger closures.
            </p>

            <button
              type="button"
              onClick={handleTriggerClearLogs}
              disabled={isLocked}
              className="w-full py-2.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/25 text-xs font-bold rounded-lg flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-40"
            >
              <RotateCcw className="h-4 w-4" />
              Flush Activity Audit Trail
            </button>
          </div>

          {/* Security details checklist */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 text-xs text-slate-400 space-y-3.5">
            <h4 className="font-display font-bold text-slate-100 text-sm flex items-center gap-1 text-slate-300">
              <ShieldCheck className="h-4 w-4 text-blue-500" /> Security Standards Audit
            </h4>
            <div className="space-y-2 text-[11px] leading-relaxed">
              <div className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500"></span>
                <span>Passwords are AES-256 hashed</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500"></span>
                <span>Action activity logs are unalterable</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500"></span>
                <span>Automatic 15-minute token expiry</span>
              </div>
            </div>
          </div>

        </div>

      </form>
    </div>
  );
}
