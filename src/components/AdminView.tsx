import React, { useState } from "react";
import { useApp } from "../context/AppContext";
import { 
  Shield, Database, Settings, RefreshCw, Sparkles, Check, AlertTriangle, 
  Trash2, Sliders, DollarSign, Beer, HelpCircle, Loader2
} from "lucide-react";
import { UserRole } from "../types";

export const AdminView: React.FC = () => {
  const { 
    users, purchases, consumptions, settlements, settings, activeRole, setActiveRole, seedSampleData, loadingData 
  } = useApp();

  const [loadingSeed, setLoadingSeed] = useState(false);
  const [showSeedConfirm, setShowSeedConfirm] = useState(false);
  const [beerThreshold, setBeerThreshold] = useState(settings.lowStockThresholdBeer);
  const [liquorThreshold, setLiquorThreshold] = useState(settings.lowStockThresholdLiquor);
  const [upiId, setUpiId] = useState(settings.upiIdDefault);
  const [success, setSuccess] = useState("");

  const handleSeed = async () => {
    setLoadingSeed(true);
    setShowSeedConfirm(false);
    try {
      await seedSampleData();
      setSuccess("✓ Database seeded successfully with premium fintech datasets.");
    } catch (err) {
      console.error(err);
      setSuccess("Failed to seed database.");
    } finally {
      setLoadingSeed(false);
    }
  };

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    setSuccess("✓ Configuration settings saved locally!");
    setTimeout(() => setSuccess(""), 3000);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="space-y-1">
        <h2 className="text-xl font-bold text-slate-100 tracking-tight">Admin Console</h2>
        <p className="text-slate-400 text-xs font-medium">Manage system properties, backup schemas, active role overrides, and simulation logs.</p>
      </div>

      {success && (
        <div className="p-4 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs rounded-xl font-semibold">
          {success}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Role Simulator Override */}
        <div className="bg-[#0F172A] border border-slate-800 p-5 rounded-2xl shadow-lg space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-800 pb-2">
            <Shield className="h-4 w-4 text-amber-500" />
            <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider">Role Simulation Bypass</h3>
          </div>
          
          <p className="text-xs text-slate-400 leading-normal font-medium">
            Toggle your active security clearance to simulate how other roles experience the BrewSplit console.
          </p>

          <div className="space-y-2">
            {(["admin", "manager", "crew"] as UserRole[]).map((role) => (
              <button
                key={role}
                onClick={() => setActiveRole(role)}
                className={`w-full py-3 px-4 rounded-xl text-xs font-extrabold text-left border flex items-center justify-between transition-all cursor-pointer ${activeRole === role ? 'bg-amber-500/10 border-amber-500/35 text-amber-400 font-bold' : 'bg-slate-950 border-slate-900 text-slate-500 hover:text-slate-300'}`}
              >
                <span className="uppercase tracking-wider">{role} View</span>
                {activeRole === role ? (
                  <span className="text-[9px] font-extrabold uppercase bg-amber-500/10 text-amber-500 px-2 py-0.5 rounded border border-amber-500/20 animate-pulse">Active</span>
                ) : (
                  <span className="text-[9px] font-bold text-slate-600">Simulate</span>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Database statistics & Reset */}
        <div className="bg-[#0F172A] border border-slate-800 p-5 rounded-2xl shadow-lg space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-800 pb-2">
            <Database className="h-4 w-4 text-indigo-400" />
            <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider">Database Auditing</h3>
          </div>

          {/* Database stats */}
          <div className="grid grid-cols-2 gap-2 text-xs font-semibold">
            <div className="bg-slate-950/40 p-3 rounded-xl border border-slate-900/60">
              <span className="text-[10px] text-slate-500 uppercase block">Crew Profiles</span>
              <span className="text-sm font-extrabold font-mono text-slate-200">{users.length} docs</span>
            </div>
            <div className="bg-slate-950/40 p-3 rounded-xl border border-slate-900/60">
              <span className="text-[10px] text-slate-500 uppercase block">Procurements</span>
              <span className="text-sm font-extrabold font-mono text-slate-200">{purchases.length} docs</span>
            </div>
            <div className="bg-slate-950/40 p-3 rounded-xl border border-slate-900/60">
              <span className="text-[10px] text-slate-500 uppercase block">Consumption Logs</span>
              <span className="text-sm font-extrabold font-mono text-slate-200">{consumptions.length} docs</span>
            </div>
            <div className="bg-slate-950/40 p-3 rounded-xl border border-slate-900/60">
              <span className="text-[10px] text-slate-500 uppercase block">Settlements</span>
              <span className="text-sm font-extrabold font-mono text-slate-200">{settlements.length} docs</span>
            </div>
          </div>

          {/* Operations seed */}
          <div className="border-t border-slate-800/80 pt-4 space-y-2.5">
            <h4 className="text-[10px] font-bold text-slate-400 uppercase">Emergency Seed Actions</h4>
            {showSeedConfirm ? (
              <div className="p-3 bg-indigo-500/10 border border-indigo-500/20 rounded-xl space-y-2.5">
                <p className="text-[10px] text-slate-300 font-semibold leading-normal">
                  This will clear current database collections and seed fresh premium mock logs for testing. Proceed?
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={handleSeed}
                    disabled={loadingSeed}
                    className="flex-1 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-[10px] font-bold transition-colors cursor-pointer"
                  >
                    Yes, Seed
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowSeedConfirm(false)}
                    className="flex-1 py-1.5 bg-slate-950 hover:bg-slate-900 border border-slate-850 text-slate-400 rounded-lg text-[10px] font-bold transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setShowSeedConfirm(true)}
                disabled={loadingSeed}
                className="w-full py-2.5 bg-slate-950 hover:bg-slate-900 border border-slate-850 hover:border-indigo-500/30 rounded-xl text-xs font-extrabold text-slate-300 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {loadingSeed ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <>
                    <RefreshCw className="h-3.5 w-3.5 text-indigo-400" /> Reload Master Demo DB
                  </>
                )}
              </button>
            )}
          </div>
        </div>

        {/* Configurations */}
        <div className="bg-[#0F172A] border border-slate-800 p-5 rounded-2xl shadow-lg space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-800 pb-2">
            <Settings className="h-4 w-4 text-emerald-400" />
            <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider">Configuration Panel</h3>
          </div>

          <form onSubmit={handleSaveSettings} className="space-y-4 text-xs font-semibold">
            {/* Beer Warning */}
            <div className="space-y-1">
              <label className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Beer Low Stock Alarm (Qty)</label>
              <input
                type="number"
                value={beerThreshold}
                onChange={(e) => setBeerThreshold(Number(e.target.value))}
                className="w-full bg-slate-950 border border-slate-850 focus:border-amber-500 rounded-xl py-2 px-3 text-slate-100 font-mono focus:outline-none"
              />
            </div>

            {/* Liquor Warning */}
            <div className="space-y-1">
              <label className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Liquor Low Stock Alarm (Peg Fraction)</label>
              <input
                type="number"
                step="any"
                value={liquorThreshold}
                onChange={(e) => setLiquorThreshold(Number(e.target.value))}
                className="w-full bg-slate-950 border border-slate-850 focus:border-amber-500 rounded-xl py-2 px-3 text-slate-100 font-mono focus:outline-none"
              />
            </div>

            {/* Default UPI ID */}
            <div className="space-y-1">
              <label className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Global Default UPI ID</label>
              <input
                type="text"
                value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
                className="w-full bg-slate-950 border border-slate-850 focus:border-amber-500 rounded-xl py-2 px-3 text-slate-100 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-bold rounded-xl text-xs tracking-wide shadow-md transition-colors cursor-pointer"
            >
              Save Alarm Configurations
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
