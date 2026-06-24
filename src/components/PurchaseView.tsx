import React, { useState } from "react";
import { useApp } from "../context/AppContext";
import { 
  Plus, Search, Filter, Beer, DollarSign, Calendar, X, Calendar as CalendarIcon, 
  Tag, Download, ArrowUpRight, ShoppingCart, User, Loader2, Trash2, Edit2
} from "lucide-react";
import { Purchase, UserProfile } from "../types";

export const PurchaseView: React.FC = () => {
  const { 
    purchases, users, addPurchase, updatePurchase, deletePurchase, activeRole 
  } = useApp();

  const [search, setSearch] = useState("");
  const [drinkTypeFilter, setDrinkTypeFilter] = useState("all");
  const [purchasedByFilter, setPurchasedByFilter] = useState("all");
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingPurchase, setEditingPurchase] = useState<Purchase | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  // Add Form states
  const [drinkType, setDrinkType] = useState<"beer" | "hard_liquor" | "other">("beer");
  const [brandName, setBrandName] = useState("");
  const [purchaseDate, setPurchaseDate] = useState(new Date().toISOString().split("T")[0]);
  const [quantity, setQuantity] = useState<number>(1);
  const [amountPaid, setAmountPaid] = useState<number>(0);
  const [permitAmount, setPermitAmount] = useState<number>(0);
  const [chakhnaAmount, setChakhnaAmount] = useState<number>(0);
  const [purchasedBy, setPurchasedBy] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const isEditable = activeRole === "admin" || activeRole === "manager";

  // Automated computations
  const totalCost = Number(amountPaid) + Number(permitAmount) + Number(chakhnaAmount);
  const unitPrice = quantity > 0 ? totalCost / quantity : 0;

  const handleOpenAdd = () => {
    setEditingPurchase(null);
    setDrinkType("beer");
    setBrandName("");
    setPurchaseDate(new Date().toISOString().split("T")[0]);
    setQuantity(12);
    setAmountPaid(2000);
    setPermitAmount(200);
    setChakhnaAmount(300);
    // Set purchaser to current user if available, otherwise first user
    setPurchasedBy(users[0]?.id || "");
    setError("");
    setShowAddModal(true);
  };

  const handleOpenEdit = (p: Purchase) => {
    setEditingPurchase(p);
    setDrinkType(p.drinkType);
    setBrandName(p.brandName);
    setPurchaseDate(p.purchaseDate);
    setQuantity(p.quantity);
    setAmountPaid(p.amountPaid);
    setPermitAmount(p.permitAmount);
    setChakhnaAmount(p.chakhnaAmount);
    setPurchasedBy(p.purchasedBy);
    setError("");
    setShowAddModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    if (!brandName) {
      setError("Please specify the brand name.");
      setLoading(false);
      return;
    }
    if (quantity <= 0) {
      setError("Quantity must be greater than zero.");
      setLoading(false);
      return;
    }
    if (!purchasedBy) {
      setError("Please select who made the purchase.");
      setLoading(false);
      return;
    }

    try {
      if (editingPurchase) {
        // Edit mode
        const totalCost = Number(amountPaid) + Number(permitAmount) + Number(chakhnaAmount);
        const unitPrice = quantity > 0 ? totalCost / quantity : 0;

        await updatePurchase(editingPurchase.id, {
          drinkType,
          brandName,
          purchaseDate,
          quantity: Number(quantity),
          amountPaid: Number(amountPaid),
          permitAmount: Number(permitAmount),
          chakhnaAmount: Number(chakhnaAmount),
          purchasedBy,
          totalCost,
          unitPrice
        });
      } else {
        // Create mode
        // Auto-generate Batch ID based on type prefix + timestamp hash
        const prefix = drinkType === "beer" ? "B" : drinkType === "hard_liquor" ? "L" : "O";
        const randomSuffix = Math.floor(100 + Math.random() * 900); // 3 digit code
        const batchId = `BATCH-${prefix}${randomSuffix}`;

        await addPurchase({
          batchId,
          drinkType,
          brandName,
          purchaseDate,
          quantity: Number(quantity),
          amountPaid: Number(amountPaid),
          permitAmount: Number(permitAmount),
          chakhnaAmount: Number(chakhnaAmount),
          purchasedBy
        });
      }

      setShowAddModal(false);
    } catch (err: any) {
      setError(err.message || "Failed to log purchase.");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm("Are you sure you want to delete this purchase? This will update calculated ledgers!")) {
      try {
        await deletePurchase(id);
      } catch (err) {
        alert("Failed to delete purchase.");
      }
    }
  };

  // Filters & Search
  const filteredPurchases = purchases.filter((p) => {
    const matchesSearch = p.brandName.toLowerCase().includes(search.toLowerCase()) || 
                          p.batchId.toLowerCase().includes(search.toLowerCase());
    const matchesType = drinkTypeFilter === "all" || p.drinkType === drinkTypeFilter;
    const matchesBuyer = purchasedByFilter === "all" || p.purchasedBy === purchasedByFilter;
    return matchesSearch && matchesType && matchesBuyer;
  });

  // Export to CSV helper
  const exportToCSV = () => {
    if (filteredPurchases.length === 0) return;
    
    const headers = ["Batch ID", "Drink Type", "Brand Name", "Purchase Date", "Quantity", "Base Paid", "Permit Paid", "Chakhna Paid", "Total Cost", "Unit Price", "Purchased By ID", "Purchased By Name"];
    
    const rows = filteredPurchases.map(p => {
      const purchaserName = users.find(u => u.id === p.purchasedBy)?.name || "Unknown";
      return [
        p.batchId,
        p.drinkType,
        `"${p.brandName.replace(/"/g, '""')}"`,
        p.purchaseDate,
        p.quantity,
        p.amountPaid,
        p.permitAmount,
        p.chakhnaAmount,
        p.totalCost,
        p.unitPrice,
        p.purchasedBy,
        `"${purchaserName.replace(/"/g, '""')}"`
      ];
    });

    const csvContent = "data:text/csv;charset=utf-8," 
      + [headers.join(","), ...rows.map(e => e.join(","))].join("\n");
      
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `BrewSplit_Purchases_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-xl font-bold text-slate-100 tracking-tight">Procurement Ledger</h2>
          <p className="text-slate-400 text-xs font-medium">Log and split drink procurements, taxes, and chakhna bills.</p>
        </div>
        <div className="flex items-center gap-2">
          {filteredPurchases.length > 0 && (
            <button
              onClick={exportToCSV}
              className="flex items-center gap-1.5 px-3 py-2 bg-slate-850 hover:bg-slate-800 text-slate-300 border border-slate-700/80 font-bold rounded-xl text-xs tracking-wide transition-all cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" /> Export CSV
            </button>
          )}
          {isEditable && (
            <button
              onClick={handleOpenAdd}
              className="flex items-center gap-1.5 px-4 py-2.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-bold rounded-xl text-xs tracking-wide shadow-md transition-all hover:scale-[1.02] cursor-pointer"
            >
              <Plus className="h-4 w-4" /> Add Drink Purchase
            </button>
          )}
        </div>
      </div>

      {/* Filters Bar */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 bg-[#0F172A] border border-slate-800 p-4 rounded-2xl shadow-md">
        {/* Search */}
        <div className="relative w-full">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
          <input
            type="text"
            placeholder="Search by Brand Name or Batch ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800/80 focus:border-amber-500/50 rounded-xl py-2 pl-11 pr-4 text-xs text-slate-200 placeholder:text-slate-600 focus:outline-none focus:ring-1 focus:ring-amber-500/30 transition-all"
          />
        </div>

        {/* Drink Type Filter */}
        <div className="flex items-center gap-2 w-full">
          <Filter className="h-4 w-4 text-slate-500 shrink-0" />
          <select
            value={drinkTypeFilter}
            onChange={(e) => setDrinkTypeFilter(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800/80 focus:border-amber-500/50 rounded-xl py-2 px-3 text-xs text-slate-300 focus:outline-none focus:ring-1 focus:ring-amber-500/30 transition-all"
          >
            <option value="all">All Drinks</option>
            <option value="beer">Beer</option>
            <option value="hard_liquor">Hard Liquor</option>
            <option value="other">Other / Soft Drinks</option>
          </select>
        </div>

        {/* Purchaser Filter */}
        <div className="flex items-center gap-2 w-full">
          <User className="h-4 w-4 text-slate-500 shrink-0" />
          <select
            value={purchasedByFilter}
            onChange={(e) => setPurchasedByFilter(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800/80 focus:border-amber-500/50 rounded-xl py-2 px-3 text-xs text-slate-300 focus:outline-none focus:ring-1 focus:ring-amber-500/30 transition-all"
          >
            <option value="all">All Purchasers</option>
            {users.map(u => (
              <option key={u.id} value={u.id}>{u.name}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Grid or Table Display */}
      {filteredPurchases.length === 0 ? (
        <div className="text-center py-12 bg-[#0F172A] border border-slate-800 border-dashed rounded-2xl">
          <ShoppingCart className="h-10 w-10 text-slate-600 mx-auto mb-3" />
          <p className="text-slate-400 text-sm font-semibold">No purchase records found</p>
          <p className="text-slate-600 text-xs mt-1">Try resetting search filters or add a purchase</p>
        </div>
      ) : (
        <div className="bg-[#0F172A] border border-slate-800/80 rounded-2xl overflow-hidden shadow-lg">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-950 text-slate-400 font-bold border-b border-slate-800 uppercase tracking-wider">
                  <th className="py-4 px-5">Batch details</th>
                  <th className="py-4 px-4">Purchase Date</th>
                  <th className="py-4 px-4">Quantity</th>
                  <th className="py-4 px-4">Split Breakdowns</th>
                  <th className="py-4 px-4">Total Paid</th>
                  <th className="py-4 px-4">Purchased By</th>
                  {isEditable && <th className="py-4 px-5 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 font-semibold text-slate-300">
                {filteredPurchases.map((p) => {
                  const purchaser = users.find(u => u.id === p.purchasedBy);
                  return (
                    <tr key={p.id} className="hover:bg-slate-950/40 transition-colors">
                      {/* Batch Details */}
                      <td className="py-3 px-5">
                        <div>
                          <p className="font-bold text-slate-200 text-sm">{p.brandName}</p>
                          <div className="flex items-center gap-1.5 mt-1 text-[10px] text-slate-500">
                            <span className="font-mono bg-slate-950 border border-slate-800 px-1.5 py-0.5 rounded text-amber-500 font-bold">
                              {p.batchId}
                            </span>
                            <span className="capitalize font-semibold">{p.drinkType.replace("_", " ")}</span>
                          </div>
                        </div>
                      </td>

                      {/* Date */}
                      <td className="py-3 px-4 font-normal text-slate-400">
                        <div className="flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5 text-slate-600 shrink-0" />
                          <span>{new Date(p.purchaseDate).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}</span>
                        </div>
                      </td>

                      {/* Quantity */}
                      <td className="py-3 px-4 font-mono">
                        <span className="text-slate-100 font-bold">{p.quantity}</span> units
                      </td>

                      {/* Calculations breakdown */}
                      <td className="py-3 px-4">
                        <div className="space-y-0.5 text-[10px] text-slate-500 font-semibold">
                          <div className="flex justify-between max-w-[150px]">
                            <span>Bill:</span>
                            <span className="text-slate-400">₹{p.amountPaid}</span>
                          </div>
                          <div className="flex justify-between max-w-[150px]">
                            <span>Permit:</span>
                            <span className="text-slate-400">₹{p.permitAmount}</span>
                          </div>
                          <div className="flex justify-between max-w-[150px]">
                            <span>Chakhna:</span>
                            <span className="text-slate-400">₹{p.chakhnaAmount}</span>
                          </div>
                        </div>
                      </td>

                      {/* Total cost */}
                      <td className="py-3 px-4">
                        <div>
                          <p className="text-sm font-extrabold text-amber-500">₹{p.totalCost.toLocaleString()}</p>
                          <p className="text-[10px] text-slate-500 font-mono">₹{Math.round(p.unitPrice * 100) / 100}/unit</p>
                        </div>
                      </td>

                      {/* Buyer */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <img 
                            src={purchaser?.profileImage || `https://api.dicebear.com/7.x/bottts/svg?seed=${p.purchasedBy}`} 
                            alt={purchaser?.name} 
                            className="h-7 w-7 rounded-full border border-slate-800 shrink-0"
                            referrerPolicy="no-referrer"
                          />
                          <span className="text-slate-300 font-bold truncate max-w-[100px]">{purchaser?.name || "Unknown"}</span>
                        </div>
                      </td>

                      {/* Actions */}
                      {isEditable && (
                        <td className="py-3 px-5 text-right">
                          <div className="flex items-center justify-end gap-1.5 text-slate-400">
                            <button 
                              onClick={() => handleOpenEdit(p)}
                              className="hover:text-amber-500 p-1.5 bg-slate-950/40 rounded-lg hover:bg-slate-950 border border-transparent hover:border-slate-800 transition-colors cursor-pointer"
                              title="Edit Entry"
                            >
                              <Edit2 className="h-3.5 w-3.5" />
                            </button>
                            
                            {activeRole === "admin" && (
                              deleteConfirmId === p.id ? (
                                <div className="flex items-center gap-1.5 bg-red-500/10 border border-red-500/20 px-2 py-0.5 rounded-lg animate-fade-in text-left">
                                  <button
                                    onClick={async () => {
                                      try {
                                        await deletePurchase(p.id);
                                      } catch (err) {
                                        console.error(err);
                                      } finally {
                                        setDeleteConfirmId(null);
                                      }
                                    }}
                                    className="text-[10px] text-red-400 font-extrabold hover:text-red-300 transition-colors cursor-pointer animate-pulse"
                                  >
                                    Delete
                                  </button>
                                  <span className="text-[10px] text-slate-600 font-bold">|</span>
                                  <button
                                    onClick={() => setDeleteConfirmId(null)}
                                    className="text-[10px] text-slate-400 font-extrabold hover:text-slate-300 transition-colors cursor-pointer"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              ) : (
                                <button 
                                  onClick={() => setDeleteConfirmId(p.id)}
                                  className="hover:text-red-500 p-1.5 bg-slate-950/40 rounded-lg hover:bg-slate-950 border border-transparent hover:border-slate-800 transition-colors cursor-pointer"
                                  title="Delete Entry"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              )
                            )}
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add Purchase Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-[#0F172A] border border-slate-800 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-800 p-4">
              <h3 className="font-bold text-slate-100 text-sm tracking-wide flex items-center gap-1.5">
                <ShoppingCart className="h-4 w-4 text-amber-500" /> {editingPurchase ? "Edit Procurement Batch" : "Log Procurement Batch"}
              </h3>
              <button 
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 hover:text-slate-200 transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSubmit} className="p-5 space-y-4 max-h-[80vh] overflow-y-auto custom-scrollbar">
              {error && (
                <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-400 text-xs rounded-lg font-medium">
                  {error}
                </div>
              )}

              {/* Form Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Drink Type */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Drink Category</label>
                  <select
                    value={drinkType}
                    onChange={(e) => setDrinkType(e.target.value as "beer" | "hard_liquor" | "other")}
                    className="w-full bg-slate-950 border border-slate-800/80 focus:border-amber-500/50 rounded-xl py-2.5 px-3 text-xs text-slate-300 focus:outline-none"
                  >
                    <option value="beer">Beer (Bottle/Can)</option>
                    <option value="hard_liquor">Hard Liquor (Scotch/Vodka/Gin)</option>
                    <option value="other">Other / Soda / Chasers</option>
                  </select>
                </div>

                {/* Brand Name */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Brand / Item Name *</label>
                  <input
                    type="text"
                    required
                    value={brandName}
                    onChange={(e) => setBrandName(e.target.value)}
                    placeholder="e.g. Corona Extra / Jameson"
                    className="w-full bg-slate-950 border border-slate-800/80 focus:border-amber-500/50 rounded-xl py-2.5 px-3 text-xs text-slate-200 focus:outline-none"
                  />
                </div>

                {/* Quantity */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Quantity Procured</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={quantity}
                    onChange={(e) => setQuantity(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-800/80 focus:border-amber-500/50 rounded-xl py-2.5 px-3 text-xs text-slate-200 focus:outline-none"
                  />
                </div>

                {/* Purchase Date */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Purchase Date</label>
                  <input
                    type="date"
                    required
                    value={purchaseDate}
                    onChange={(e) => setPurchaseDate(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800/80 focus:border-amber-500/50 rounded-xl py-2.5 px-3 text-xs text-slate-200 focus:outline-none"
                  />
                </div>
              </div>

              {/* Financial calculations */}
              <div className="bg-slate-950/60 p-4 rounded-xl border border-slate-800/80 space-y-3.5">
                <h4 className="text-[10px] font-bold text-amber-500 uppercase tracking-wider">Cost Split Details (Rupees)</h4>
                
                <div className="grid grid-cols-3 gap-2">
                  <div className="space-y-1">
                    <label className="text-[9px] font-bold text-slate-500 uppercase">Drink Bill *</label>
                    <input
                      type="number"
                      required
                      min={0}
                      value={amountPaid}
                      onChange={(e) => setAmountPaid(Number(e.target.value))}
                      className="w-full bg-slate-900 border border-slate-800 rounded-lg py-2 px-2.5 text-xs text-slate-100 font-mono focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[9px] font-bold text-slate-500 uppercase">Permit / Tax</label>
                    <input
                      type="number"
                      min={0}
                      value={permitAmount}
                      onChange={(e) => setPermitAmount(Number(e.target.value))}
                      className="w-full bg-slate-900 border border-slate-800 rounded-lg py-2 px-2.5 text-xs text-slate-100 font-mono focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[9px] font-bold text-slate-500 uppercase">Chakhna Bill</label>
                    <input
                      type="number"
                      min={0}
                      value={chakhnaAmount}
                      onChange={(e) => setChakhnaAmount(Number(e.target.value))}
                      className="w-full bg-slate-900 border border-slate-800 rounded-lg py-2 px-2.5 text-xs text-slate-100 font-mono focus:outline-none"
                    />
                  </div>
                </div>

                {/* Calculated previews */}
                <div className="border-t border-slate-800/80 pt-3 flex justify-between items-center">
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 block uppercase">Estimated unit price</span>
                    <span className="text-xs font-bold font-mono text-slate-200">₹{unitPrice.toFixed(2)}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] font-bold text-slate-400 block uppercase">Total Cost</span>
                    <span className="text-sm font-extrabold font-mono text-amber-500">₹{totalCost.toLocaleString()}</span>
                  </div>
                </div>
              </div>

              {/* Who paid */}
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Purchased By (Ledger Credit)</label>
                <select
                  value={purchasedBy}
                  onChange={(e) => setPurchasedBy(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800/80 focus:border-amber-500/50 rounded-xl py-2.5 px-3 text-xs text-slate-300 focus:outline-none"
                >
                  <option value="">Select Purchaser</option>
                  {users.map(u => (
                    <option key={u.id} value={u.id}>{u.name} ({u.role.toUpperCase()})</option>
                  ))}
                </select>
              </div>

              {/* Actions Footer */}
              <div className="border-t border-slate-800/80 pt-4 flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="flex-1 py-2 bg-slate-950 border border-slate-800 hover:bg-slate-900 text-slate-300 font-bold rounded-xl text-xs transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 py-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-bold rounded-xl text-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer shadow-lg shadow-amber-500/5 disabled:opacity-50"
                >
                  {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                  {editingPurchase ? "Save Changes" : "Log Procurement"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
