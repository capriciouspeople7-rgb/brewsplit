import React, { useState, useEffect } from "react";
import { useApp } from "../context/AppContext";
import { 
  Beer, Plus, Check, AlertCircle, ShoppingCart, User, Archive, Calendar, Trash2, 
  HelpCircle, ArrowRight, Loader2, Sparkles, TrendingUp, Edit2, X
} from "lucide-react";
import { Consumption, Purchase, UserProfile } from "../types";

export const ConsumptionView: React.FC = () => {
  const { 
    consumptions, purchases, users, stockStatus, addConsumption, updateConsumption, deleteConsumption, activeRole, currentUserProfile 
  } = useApp();

  // Form states
  const [selectedUserId, setSelectedUserId] = useState("");
  const [selectedBatchId, setSelectedBatchId] = useState("");
  const [quantity, setQuantity] = useState<number>(1);
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [editingConsumption, setEditingConsumption] = useState<Consumption | null>(null);

  // Get details of selected batch
  const selectedBatchStock = stockStatus.find(s => s.batchId === selectedBatchId);
  const selectedBatchPurchase = purchases.find(p => p.batchId === selectedBatchId);

  // Auto computations
  const unitPrice = selectedBatchStock ? selectedBatchStock.unitPrice : 0;
  const rawAvailableStock = selectedBatchStock ? selectedBatchStock.availableQuantity : 0;
  const availableStock = rawAvailableStock + (editingConsumption && editingConsumption.batchId === selectedBatchId ? editingConsumption.quantityConsumed : 0);
  const calculatedCost = quantity * unitPrice;
  const remainingStockAfterSave = Math.max(0, availableStock - quantity);

  // Set default values when users/batches load
  useEffect(() => {
    if (users.length > 0 && !selectedUserId) {
      setSelectedUserId(users[0].id);
    }
    // Select first batch with stock available if possible
    if (stockStatus.length > 0 && !selectedBatchId) {
      const activeBatch = stockStatus.find(s => s.availableQuantity > 0);
      if (activeBatch) {
        setSelectedBatchId(activeBatch.batchId);
      } else {
        setSelectedBatchId(stockStatus[0].batchId);
      }
    }
  }, [users, stockStatus]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccessMsg("");
    setLoading(true);

    if (!selectedUserId) {
      setError("Please select a crew member.");
      setLoading(false);
      return;
    }
    if (!selectedBatchId) {
      setError("Please select a procurement batch.");
      setLoading(false);
      return;
    }
    if (quantity <= 0) {
      setError("Quantity consumed must be greater than zero.");
      setLoading(false);
      return;
    }
    if (quantity > availableStock) {
      setError(`Validation Error: Insufficient stock. Only ${availableStock} units remaining in this batch.`);
      setLoading(false);
      return;
    }

    try {
      if (editingConsumption) {
        await updateConsumption(editingConsumption.id, {
          userId: selectedUserId,
          batchId: selectedBatchId,
          quantityConsumed: Number(quantity),
          costPerUnit: unitPrice,
          totalCost: Number(calculatedCost)
        });
        setSuccessMsg("✓ Consumption record updated successfully.");
        setEditingConsumption(null);
      } else {
        await addConsumption({
          userId: selectedUserId,
          batchId: selectedBatchId,
          quantityConsumed: Number(quantity),
          costPerUnit: unitPrice,
          totalCost: Number(calculatedCost)
        });
        setSuccessMsg(`✓ Logged! ${quantity} units of ${selectedBatchStock?.brandName || "Drink"} charged successfully.`);
      }
      // Reset quantity
      setQuantity(1);
    } catch (err: any) {
      setError(err.message || "Failed to process consumption.");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm("Are you sure you want to delete this consumption log? Available stock will be restored!")) {
      try {
        await deleteConsumption(id);
        if (editingConsumption?.id === id) {
          setEditingConsumption(null);
          setQuantity(1);
        }
      } catch (err) {
        alert("Failed to delete record.");
      }
    }
  };

  const handleOpenEdit = (c: Consumption) => {
    setEditingConsumption(c);
    setSelectedUserId(c.userId);
    setSelectedBatchId(c.batchId);
    setQuantity(c.quantityConsumed);
    setError("");
    setSuccessMsg("");
  };

  const handleCancelEdit = () => {
    setEditingConsumption(null);
    setQuantity(1);
    setError("");
    setSuccessMsg("");
  };

  // Helper to format timestamps nicely
  const formatTime = (isoString: string) => {
    const d = new Date(isoString);
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric" }) + " " + d.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });
  };

  const isEditable = activeRole === "admin" || activeRole === "manager";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="space-y-1">
        <h2 className="text-xl font-bold text-slate-100 tracking-tight">Consumption Module</h2>
        <p className="text-slate-400 text-xs font-medium">Record drink consumption in real-time, deduct from inventory and divide expenses.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Logger Panel Form */}
        <div className="bg-[#0F172A] border border-slate-800 p-5 rounded-2xl lg:col-span-2 shadow-lg h-fit space-y-4">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <div className="p-1.5 bg-amber-500/10 text-amber-500 rounded-lg">
                <Sparkles className="h-4 w-4" />
              </div>
              <h3 className="text-sm font-bold text-slate-200 uppercase tracking-wider">
                {editingConsumption ? "Edit Drink Serving" : "Log Drink Servings"}
              </h3>
            </div>
            {editingConsumption && (
              <button
                type="button"
                onClick={handleCancelEdit}
                className="text-slate-500 hover:text-slate-200 text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                <X className="h-3 w-3" /> Cancel
              </button>
            )}
          </div>

          {error && (
            <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-400 text-xs rounded-lg font-medium flex items-start gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {successMsg && (
            <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs rounded-lg font-medium flex items-start gap-2">
              <Check className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{successMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* User Selection */}
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
                <User className="h-3 w-3" /> Member Drinking
              </label>
              <select
                value={selectedUserId}
                onChange={(e) => {
                  setSelectedUserId(e.target.value);
                  setSuccessMsg("");
                  setError("");
                }}
                className="w-full bg-slate-950 border border-slate-800/80 focus:border-amber-500/50 rounded-xl py-2.5 px-3 text-xs text-slate-300 focus:outline-none"
              >
                {users.map(u => (
                  <option key={u.id} value={u.id}>{u.name} ({u.role.toUpperCase()})</option>
                ))}
              </select>
            </div>

            {/* Batch Selection */}
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
                <Archive className="h-3 w-3" /> Select Procured Batch
              </label>
              <select
                value={selectedBatchId}
                onChange={(e) => {
                  setSelectedBatchId(e.target.value);
                  setSuccessMsg("");
                  setError("");
                }}
                className="w-full bg-slate-950 border border-slate-800/80 focus:border-amber-500/50 rounded-xl py-2.5 px-3 text-xs text-slate-300 focus:outline-none"
              >
                <option value="">-- Choose Batch --</option>
                {stockStatus.map(b => (
                  <option key={b.batchId} value={b.batchId} disabled={b.availableQuantity <= 0}>
                    {b.brandName} [{b.batchId}] ({b.availableQuantity.toFixed(1)} left)
                  </option>
                ))}
              </select>
            </div>

            {/* Batch Details Sidebar inside logger */}
            {selectedBatchStock && (
              <div className="bg-slate-950/60 p-4 rounded-xl border border-slate-850 space-y-3">
                <div className="flex items-center justify-between text-[11px] border-b border-slate-900 pb-2">
                  <span className="text-slate-400 font-bold uppercase">Batch Info:</span>
                  <span className="font-mono text-amber-500 font-extrabold">{selectedBatchStock.batchId}</span>
                </div>
                
                <div className="grid grid-cols-2 gap-3 text-xs font-semibold">
                  <div>
                    <span className="text-[10px] text-slate-500 uppercase block">Unit Price:</span>
                    <span className="text-slate-200 font-mono">₹{selectedBatchStock.unitPrice.toFixed(2)}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 uppercase block">Stock Left:</span>
                    <span className={`font-mono font-bold ${availableStock <= 3 ? 'text-red-400' : 'text-emerald-400'}`}>
                      {availableStock.toFixed(2)} units
                    </span>
                  </div>
                </div>

                {/* Live Cost Computation input */}
                <div className="space-y-2 pt-2 border-t border-slate-900">
                  <div className="flex items-center justify-between">
                    <label className="text-[10px] font-bold text-slate-400 uppercase">Quantity Consumed</label>
                    <span className="text-[10px] text-slate-500 font-medium">peg fractions supported</span>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      required
                      step="any"
                      min={0.01}
                      max={availableStock}
                      value={quantity}
                      onChange={(e) => {
                        setQuantity(Number(e.target.value));
                        setSuccessMsg("");
                        setError("");
                      }}
                      className="w-24 bg-slate-900 border border-slate-800 rounded-lg py-2 px-3 text-xs text-slate-100 font-mono text-center focus:outline-none"
                    />
                    
                    {/* Quick increment selectors */}
                    <div className="flex gap-1">
                      {[1, 2, 0.2, 0.5].map(val => (
                        <button
                          key={val}
                          type="button"
                          onClick={() => setQuantity(val)}
                          className={`text-[10px] font-bold px-2 py-1.5 rounded-lg border transition-all ${quantity === val ? 'bg-amber-500 border-amber-500 text-slate-950' : 'bg-slate-900 border-slate-800 hover:bg-slate-800 text-slate-300'}`}
                        >
                          {val === 0.2 ? "0.2 peg" : val === 0.5 ? "0.5 peg" : `+${val}`}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Remaining stock calculation */}
                <div className="bg-slate-900/60 p-2.5 rounded-lg text-[10px] text-slate-400 flex justify-between border border-slate-900/40">
                  <span>New remaining stock:</span>
                  <span className="font-mono text-slate-200 font-extrabold">{remainingStockAfterSave.toFixed(2)} units</span>
                </div>

                {/* Final Cost Charged */}
                <div className="pt-2 border-t border-slate-900 flex justify-between items-center text-sm font-extrabold">
                  <span className="text-slate-300">Total Charged:</span>
                  <span className="text-amber-500 font-mono">₹{Math.round(calculatedCost * 100) / 100}</span>
                </div>
              </div>
            )}

            <div className="flex gap-2">
              {editingConsumption && (
                <button
                  type="button"
                  onClick={handleCancelEdit}
                  className="flex-1 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 font-extrabold py-3 rounded-xl text-xs tracking-wider transition-all cursor-pointer flex items-center justify-center gap-1"
                >
                  <X className="h-3.5 w-3.5" /> Cancel
                </button>
              )}
              <button
                type="submit"
                disabled={loading || !selectedBatchId || availableStock <= 0}
                className={`${editingConsumption ? 'flex-[2]' : 'w-full'} bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-extrabold py-3 rounded-xl text-xs tracking-wider shadow-lg flex items-center justify-center gap-1.5 transition-all cursor-pointer disabled:opacity-40`}
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <>
                    {editingConsumption ? "Save Changes" : "Charge Member Portfolio"} <ArrowRight className="h-3.5 w-3.5" />
                  </>
                )}
              </button>
            </div>
          </form>
        </div>

        {/* Real-time consumption ledger list */}
        <div className="bg-[#0F172A] border border-slate-800 p-5 rounded-2xl lg:col-span-3 shadow-lg flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
              <h3 className="text-sm font-bold text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                <TrendingUp className="h-4 w-4 text-emerald-500" /> Live Servings Stream
              </h3>
              <span className="text-[10px] text-slate-500 font-mono">{consumptions.length} items logged</span>
            </div>

            {consumptions.length === 0 ? (
              <div className="text-center py-16">
                <Archive className="h-10 w-10 text-slate-600 mx-auto mb-3" />
                <p className="text-slate-400 text-sm font-semibold">No servings logged yet</p>
                <p className="text-slate-600 text-xs mt-1">Add a serving from the checkout panel to start</p>
              </div>
            ) : (
              <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1 custom-scrollbar">
                {consumptions.map((c) => {
                  const consumer = users.find(u => u.id === c.userId);
                  const batch = purchases.find(p => p.batchId === c.batchId);
                  const isOwnLog = c.userId === currentUserProfile?.id;
                  const canModify = isEditable || isOwnLog;
                  
                  return (
                    <div 
                      key={c.id} 
                      className="bg-slate-950/40 hover:bg-slate-950 border border-slate-850 p-3 rounded-xl flex items-center justify-between gap-3 group transition-all"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <img 
                          src={consumer?.profileImage || `https://api.dicebear.com/7.x/bottts/svg?seed=${c.userId}`} 
                          alt={consumer?.name} 
                          className="h-8 w-8 rounded-full border border-slate-850 shrink-0"
                          referrerPolicy="no-referrer"
                        />
                        <div className="min-w-0">
                          <p className="font-bold text-slate-200 text-xs truncate">
                            {consumer?.name || "Crew Member"}
                          </p>
                          <p className="text-[10px] text-slate-400 mt-0.5 truncate font-medium">
                            Consumed <span className="text-slate-200 font-bold">{c.quantityConsumed}x</span> {batch?.brandName || "Drink"}
                          </p>
                          <p className="text-[9px] text-slate-600 font-mono mt-1 flex items-center gap-1">
                            <Calendar className="h-2.5 w-2.5" /> {formatTime(c.timestamp)}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <div className="text-right">
                          <p className="text-xs font-extrabold text-amber-500">₹{Math.round(c.totalCost * 100) / 100}</p>
                          <p className="text-[9px] text-slate-600 font-mono">₹{c.costPerUnit}/unit</p>
                        </div>
                        {canModify && (
                          <div className="flex items-center gap-1">
                            <button 
                              onClick={() => handleOpenEdit(c)}
                              className="text-slate-400 hover:text-amber-500 p-1.5 bg-slate-900 border border-slate-800 rounded-lg transition-all cursor-pointer"
                              title="Edit Log"
                            >
                              <Edit2 className="h-3.5 w-3.5" />
                            </button>
                            <button 
                              onClick={() => handleDelete(c.id)}
                              className="text-slate-400 hover:text-red-500 p-1.5 bg-slate-900 border border-slate-800 rounded-lg transition-all cursor-pointer"
                              title="Delete Log"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
