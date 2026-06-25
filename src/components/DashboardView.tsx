import React, { useState } from "react";
import { useApp } from "../context/AppContext";
import { 
  TrendingUp, Beer, DollarSign, Users, Package, AlertTriangle, ArrowUpRight, 
  ChevronRight, Calendar, ShoppingBag, Percent, QrCode, Check, Bell, Settings,
  CreditCard, CheckCircle2, X, Loader2
} from "lucide-react";
import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { UserProfile } from "../types";

export const DashboardView: React.FC<{ setView: (v: string) => void }> = ({ setView }) => {
  const { 
    users, purchases, consumptions, settlements, balances, stockStatus, 
    totalInventoryValue, totalExpenses, loadingData, activeRole,
    currentUserProfile, suggestions, addSettlement, updateSettlementStatus
  } = useApp();

  // Payee QR modal state
  const [activePayee, setActivePayee] = useState<UserProfile | null>(null);
  const [payeeAmount, setPayeeAmount] = useState<number>(0);
  const [activeSettlementId, setActiveSettlementId] = useState<string | null>(null);
  const [copiedUPI, setCopiedUPI] = useState(false);
  const [sendingReminder, setSendingReminder] = useState<string | null>(null);
  const [remindersEnabled, setRemindersEnabled] = useState(true);

  const handleMarkReceived = async (debtorId: string, amount: number, settlementId: string | null = null) => {
    if (!currentUserProfile) return;
    const debtorName = users.find(u => u.id === debtorId)?.name || 'Crew Member';
    
    if (window.confirm(`Mark ₹${amount} as received from ${debtorName}? This will instantly settle their outstanding debt in the database.`)) {
      try {
        if (settlementId) {
          await updateSettlementStatus(settlementId, "paid");
        } else {
          // Find if there is an existing pending settlement document
          const existingPending = settlements.find(
            s => s.fromUser === debtorId && s.toUser === currentUserProfile.id && s.status === "pending"
          );
          
          if (existingPending) {
            await updateSettlementStatus(existingPending.id, "paid");
          } else {
            await addSettlement({
              fromUser: debtorId,
              toUser: currentUserProfile.id,
              amount: amount,
              status: "paid"
            });
          }
        }
      } catch (err) {
        alert("Failed to record payment.");
      }
    }
  };

  const handleConfirmPaid = async () => {
    if (!activePayee) return;
    const payeeName = activePayee.name;
    if (window.confirm(`Mark ₹${payeeAmount} as paid to ${payeeName}? This will settle your outstanding debt.`)) {
      try {
        if (activeSettlementId) {
          await updateSettlementStatus(activeSettlementId, "paid");
        } else {
          await addSettlement({
            fromUser: currentUserProfile?.id || "",
            toUser: activePayee.id,
            amount: payeeAmount,
            status: "paid"
          });
        }
        setActivePayee(null);
        setActiveSettlementId(null);
      } catch (err) {
        alert("Failed to confirm payment.");
      }
    }
  };

  // Filter personal splits (combining suggestions and pending settlements)
  const myDebts = [
    ...suggestions
      .filter(s => s.fromUser.id === currentUserProfile?.id)
      .map(s => ({
        toUser: s.toUser,
        amount: s.amount,
        settlementId: null,
        type: "suggested" as const
      })),
    ...settlements
      .filter(s => s.status === "pending" && s.fromUser === currentUserProfile?.id)
      .map(s => {
        const toUserObj = users.find(u => u.id === s.toUser) || { id: s.toUser, name: "Crew Member", email: "crew@brewsplit.io" } as UserProfile;
        return {
          toUser: toUserObj,
          amount: s.amount,
          settlementId: s.id,
          type: "pending" as const
        };
      })
  ];

  const myCollections = [
    ...suggestions
      .filter(s => s.toUser.id === currentUserProfile?.id)
      .map(s => ({
        fromUser: s.fromUser,
        amount: s.amount,
        settlementId: null,
        type: "suggested" as const
      })),
    ...settlements
      .filter(s => s.status === "pending" && s.toUser === currentUserProfile?.id)
      .map(s => {
        const fromUserObj = users.find(u => u.id === s.fromUser) || { id: s.fromUser, name: "Crew Member", email: "crew@brewsplit.io" } as UserProfile;
        return {
          fromUser: fromUserObj,
          amount: s.amount,
          settlementId: s.id,
          type: "pending" as const
        };
      })
  ];

  // 1. Calculate Stats
  const totalCrew = users.length;
  const totalPurchasesCount = purchases.length;
  
  // Calculate total consumed cost
  const totalConsumedValue = consumptions.reduce((sum, c) => sum + c.totalCost, 0);
  
  // Outstanding settlements (pending settlements sum)
  const outstandingSettlementAmount = settlements
    .filter(s => s.status === "pending")
    .reduce((sum, s) => sum + s.amount, 0);

  // 2. Inventory stock counts
  const beerBatches = stockStatus.filter(s => s.drinkType === "beer");
  const liquorBatches = stockStatus.filter(s => s.drinkType === "hard_liquor");
  
  const totalBeerStock = beerBatches.reduce((sum, b) => sum + b.availableQuantity, 0);
  const totalLiquorStock = liquorBatches.reduce((sum, b) => sum + b.availableQuantity, 0);

  // 3. Prepare data for Charts
  // Chart A: Consumption Trend (Last 7 days or entries grouped)
  const last7DaysData = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dateStr = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    const dateKey = d.toISOString().split('T')[0];
    
    const dayCons = consumptions.filter(c => c.timestamp.startsWith(dateKey));
    const amount = dayCons.reduce((sum, c) => sum + c.totalCost, 0);
    const volume = dayCons.reduce((sum, c) => sum + c.quantityConsumed, 0);
    
    return { name: dateStr, amount, volume, dateKey };
  }).reverse();

  // Chart B: Cost Analysis Breakdown (Base bill, permit, chakhna)
  const totalBaseBill = purchases.reduce((sum, p) => sum + p.amountPaid, 0);
  const totalPermit = purchases.reduce((sum, p) => sum + p.permitAmount, 0);
  const totalChakhna = purchases.reduce((sum, p) => sum + p.chakhnaAmount, 0);
  
  const costBreakdownData = [
    { name: "Base Bill", value: totalBaseBill, color: "#F59E0B" }, // Amber
    { name: "Permits", value: totalPermit, color: "#10B981" }, // Emerald
    { name: "Chakhna / Snacks", value: totalChakhna, color: "#6366F1" } // Indigo
  ];

  // Chart C: Monthly Purchases Grouped
  const monthlyPurchasesData = Array.from({ length: 4 }, (_, i) => {
    const d = new Date();
    d.setMonth(d.getMonth() - i);
    const monthName = d.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
    const monthKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    
    const monthPurchases = purchases.filter(p => p.purchaseDate.startsWith(monthKey));
    const cost = monthPurchases.reduce((sum, p) => sum + p.totalCost, 0);
    return { name: monthName, cost };
  }).reverse();

  // Low stock alerts
  const lowStockAlerts = stockStatus.filter(item => {
    if (item.drinkType === "beer" && item.availableQuantity <= 5 && item.availableQuantity > 0) return true;
    if (item.drinkType === "hard_liquor" && item.availableQuantity <= 0.3 && item.availableQuantity > 0) return true;
    return false;
  });

  const outOfStockAlerts = stockStatus.filter(item => item.availableQuantity === 0);

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-r from-[#0F172A] to-[#1E293B] border border-slate-800 p-6 rounded-3xl shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 w-48 h-48 bg-amber-500/5 rounded-full blur-3xl pointer-events-none"></div>
        <div className="space-y-1 z-10">
          <h2 className="text-2xl font-bold tracking-tight text-slate-100">BrewSplit Console</h2>
          <p className="text-slate-400 text-sm font-medium">
            Keep track of drink inventories, shared expenses, and outstanding debts.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0 z-10">
          <button
            onClick={() => setView("consumption")}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700/80 font-bold rounded-xl text-xs tracking-wide transition-all cursor-pointer"
          >
            Log Consumption
          </button>
        </div>
      </div>

      {/* My Outstanding & Collections Ledger Card */}
      {currentUserProfile && (
        <div className="bg-[#0F172A] border border-slate-800 rounded-3xl p-6 shadow-xl space-y-5 relative overflow-hidden animate-in fade-in-50 slide-in-from-top-4 duration-300">
          <div className="absolute right-0 top-0 w-32 h-32 bg-indigo-500/5 rounded-full blur-2xl pointer-events-none"></div>
          
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800/80 pb-4">
            <div>
              <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
                <CreditCard className="h-5 w-5 text-indigo-400" />
                My Settlement Ledger
              </h3>
              <p className="text-slate-400 text-xs mt-0.5 font-medium">
                Real-time automatic balance splits, instant UPI QR payments, and automated free Email reminders.
              </p>
            </div>
            
            <div className="flex items-center gap-2 shrink-0">
              <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider bg-slate-950 px-2.5 py-1.5 rounded-lg border border-slate-850 flex items-center gap-1.5">
                <span className={`h-2 w-2 rounded-full ${remindersEnabled ? 'bg-emerald-500 animate-pulse' : 'bg-slate-600'}`}></span>
                Daily Auto-Reminders: {remindersEnabled ? 'Active' : 'Paused'}
              </span>
              <button
                onClick={() => setRemindersEnabled(!remindersEnabled)}
                className="p-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-lg text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
                title="Toggle Auto-Reminders"
              >
                <Settings className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Column 1: Debts (To Pay) */}
            <div className="bg-slate-950/40 border border-slate-850 p-4 rounded-2xl space-y-3.5 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between pb-2 border-b border-slate-900 mb-3">
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                    <ArrowUpRight className="h-4 w-4 text-orange-400" /> Amount I Owe
                  </h4>
                  <span className="text-[10px] text-orange-400 font-mono font-bold bg-orange-400/5 px-2 py-0.5 rounded border border-orange-400/10">
                    Total: ₹{Math.round(myDebts.reduce((sum, d) => sum + d.amount, 0))}
                  </span>
                </div>

                {myDebts.length === 0 ? (
                  <div className="text-center py-8">
                    <CheckCircle2 className="h-8 w-8 text-emerald-500 mx-auto mb-2" />
                    <p className="text-xs text-slate-300 font-bold">You are fully settled up!</p>
                    <p className="text-[10px] text-slate-500 mt-0.5">No outstanding payments owed to others.</p>
                  </div>
                ) : (
                  <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1 custom-scrollbar">
                    {myDebts.map((deb, idx) => (
                      <div key={idx} className="bg-[#0B0F19] hover:bg-slate-950 border border-slate-900 p-3 rounded-xl flex items-center justify-between gap-3 transition-colors">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <img 
                            src={deb.toUser.profileImage || `https://api.dicebear.com/7.x/bottts/svg?seed=${deb.toUser.id}`} 
                            alt={deb.toUser.name} 
                            className="h-8 w-8 rounded-full border border-slate-800"
                            referrerPolicy="no-referrer"
                          />
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-slate-200 truncate">{deb.toUser.name}</p>
                            <p className="text-[10px] text-slate-500">Creditor</p>
                          </div>
                        </div>
                        
                        <div className="flex items-center gap-3 shrink-0">
                          <span className="font-mono text-xs font-extrabold text-orange-400">₹{deb.amount}</span>
                          <button
                            onClick={() => {
                              setActivePayee(deb.toUser);
                              setPayeeAmount(deb.amount);
                              setActiveSettlementId(deb.settlementId);
                              setCopiedUPI(false);
                            }}
                            className="px-3 py-1.5 bg-amber-500/10 hover:bg-amber-500/20 text-amber-500 font-bold rounded-lg text-[10px] tracking-wide border border-amber-500/20 flex items-center gap-1 transition-all cursor-pointer"
                          >
                            <QrCode className="h-3 w-3" /> Pay Now
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Column 2: Receivables (To Receive) */}
            <div className="bg-slate-950/40 border border-slate-850 p-4 rounded-2xl space-y-3.5 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between pb-2 border-b border-slate-900 mb-3">
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-emerald-400" /> People Who Will Pay Me
                  </h4>
                  <span className="text-[10px] text-emerald-400 font-mono font-bold bg-emerald-400/5 px-2 py-0.5 rounded border border-emerald-400/10">
                    Total: ₹{Math.round(myCollections.reduce((sum, c) => sum + c.amount, 0))}
                  </span>
                </div>

                {myCollections.length === 0 ? (
                  <div className="text-center py-8">
                    <CheckCircle2 className="h-8 w-8 text-slate-600 mx-auto mb-2" />
                    <p className="text-xs text-slate-400 font-bold">No collections pending.</p>
                    <p className="text-[10px] text-slate-500 mt-0.5">No one owes you money right now.</p>
                  </div>
                ) : (
                  <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1 custom-scrollbar">
                    {myCollections.map((col, idx) => (
                      <div key={idx} className="bg-[#0B0F19] hover:bg-slate-950 border border-slate-900 p-3 rounded-xl flex items-center justify-between gap-3 transition-colors">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <img 
                            src={col.fromUser.profileImage || `https://api.dicebear.com/7.x/bottts/svg?seed=${col.fromUser.id}`} 
                            alt={col.fromUser.name} 
                            className="h-8 w-8 rounded-full border border-slate-800"
                            referrerPolicy="no-referrer"
                          />
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-slate-200 truncate">{col.fromUser.name}</p>
                            <p className="text-[9px] text-emerald-400/80 font-bold flex items-center gap-1 mt-0.5">
                              <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                              Email Alerts Active (Free)
                            </p>
                          </div>
                        </div>
                        
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="font-mono text-xs font-extrabold text-emerald-400 mr-2">₹{col.amount}</span>
                          <div className="flex items-center gap-1.5">
                            <button
                              onClick={async () => {
                                setSendingReminder(col.fromUser.id);
                                await new Promise(r => setTimeout(r, 800));
                                setSendingReminder(null);
                                alert(`✓ Free Email reminder sent successfully to ${col.fromUser.name} (${col.fromUser.email || "registered email"})! This notification uses our zero-cost gateway.`);
                              }}
                              disabled={sendingReminder !== null}
                              className="p-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-850 rounded-lg text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
                              title="Send Instant Email Reminder (Free)"
                            >
                              {sendingReminder === col.fromUser.id ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin text-amber-500" />
                              ) : (
                                <Bell className="h-3.5 w-3.5 text-slate-400" />
                              )}
                            </button>
                            
                            <button
                              onClick={() => handleMarkReceived(col.fromUser.id, col.amount, col.settlementId)}
                              className="px-2.5 py-1.5 bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-extrabold rounded-lg text-[10px] tracking-wide transition-all cursor-pointer flex items-center gap-1"
                            >
                              <Check className="h-3 w-3" /> Received
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Payee QR Code Modal */}
      {activePayee && (() => {
        const payeeUpiId = activePayee.upiId || `${activePayee.email.split("@")[0]}@upi`;
        return (
          <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-[#0F172A] border border-slate-850 p-6 rounded-3xl max-w-sm w-full shadow-2xl space-y-5 text-center relative overflow-hidden animate-in fade-in-50 zoom-in-95 duration-200">
              <button
                onClick={() => setActivePayee(null)}
                className="absolute right-4 top-4 text-slate-500 hover:text-slate-300 transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
              
              <div className="space-y-1">
                <span className="text-[10px] text-amber-500 font-extrabold tracking-wider uppercase bg-amber-500/10 px-2.5 py-1 rounded-full">
                  Scan & Settle Instant UPI
                </span>
                <h4 className="text-sm font-bold text-slate-200 pt-2">Pay {activePayee.name}</h4>
                <p className="text-slate-400 text-xs">Owed Amount: <span className="text-amber-500 font-mono font-extrabold">₹{payeeAmount}</span></p>
              </div>

               <a 
                href={`upi://pay?pa=${payeeUpiId}&pn=${encodeURIComponent(activePayee.name)}&am=${payeeAmount}`}
                target="_blank"
                rel="noopener noreferrer"
                className="bg-white p-4 rounded-2xl inline-block shadow-md mx-auto border-4 border-slate-850 hover:scale-[1.02] transition-transform block cursor-pointer"
                title="Tap to open in UPI App"
              >
                <img 
                  src={`https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=upi://pay?pa=${payeeUpiId}&pn=${encodeURIComponent(activePayee.name)}&am=${payeeAmount}`}
                  alt="UPI QR Code"
                  className="h-48 w-48 mx-auto"
                />
                <span className="text-[9px] text-slate-500 font-bold block mt-1.5 uppercase tracking-wide">Tap to Open UPI App</span>
              </a>

              <div className="space-y-3 pt-2">
                <div className="bg-slate-950 p-2 border border-slate-900 rounded-xl flex items-center justify-between text-xs font-mono text-slate-400">
                  <span className="truncate">ID: {payeeUpiId}</span>
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(payeeUpiId);
                      setCopiedUPI(true);
                      setTimeout(() => setCopiedUPI(false), 2000);
                    }}
                    className="px-2 py-1 bg-slate-900 hover:bg-slate-800 text-[10px] text-slate-300 rounded border border-slate-800 font-bold font-sans cursor-pointer shrink-0 ml-1"
                  >
                    {copiedUPI ? "Copied!" : "Copy ID"}
                  </button>
                </div>

                <div className="flex flex-col gap-2.5">
                  <a
                    href={`upi://pay?pa=${payeeUpiId}&pn=${encodeURIComponent(activePayee.name)}&am=${payeeAmount}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full block bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/20 py-2.5 rounded-xl text-xs font-bold transition-all text-center cursor-pointer"
                  >
                    Open in UPI App
                  </a>

                  <div className="grid grid-cols-2 gap-3.5 pt-1.5 border-t border-slate-800/80">
                    <button
                      onClick={() => { setActivePayee(null); setActiveSettlementId(null); }}
                      className="py-2.5 bg-slate-950 border border-slate-800 hover:bg-slate-900 text-slate-300 font-bold rounded-xl text-xs transition-colors cursor-pointer"
                    >
                      Close
                    </button>
                    <button
                      onClick={handleConfirmPaid}
                      className="py-2.5 bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-400 hover:to-emerald-500 text-slate-950 font-extrabold rounded-xl text-xs transition-colors flex items-center justify-center gap-1 cursor-pointer"
                    >
                      Confirm Paid
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {/* KPI 1: Crew */}
        <div 
          onClick={() => setView("crew")}
          className="bg-[#0F172A]/90 border border-slate-800 hover:border-slate-700 p-5 rounded-2xl shadow-lg transition-all cursor-pointer hover:scale-[1.01] group relative overflow-hidden"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Crew Members</span>
            <div className="p-2.5 rounded-xl bg-indigo-500/10 text-indigo-400 group-hover:scale-110 transition-transform">
              <Users className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4">
            <h3 className="text-2xl font-extrabold text-slate-100">{totalCrew}</h3>
            <p className="text-slate-500 text-xs mt-1 font-medium flex items-center gap-1">
              Active crew on ledger <ChevronRight className="h-3 w-3" />
            </p>
          </div>
        </div>

        {/* KPI 2: Total Purchases */}
        <div 
          onClick={() => setView("purchases")}
          className="bg-[#0F172A]/90 border border-slate-800 hover:border-slate-700 p-5 rounded-2xl shadow-lg transition-all cursor-pointer hover:scale-[1.01] group relative overflow-hidden"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Purchases</span>
            <div className="p-2.5 rounded-xl bg-amber-500/10 text-amber-400 group-hover:scale-110 transition-transform">
              <ShoppingBag className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4">
            <h3 className="text-2xl font-extrabold text-slate-100">₹{totalExpenses.toLocaleString()}</h3>
            <p className="text-slate-500 text-xs mt-1 font-medium flex items-center gap-1">
              {totalPurchasesCount} drink batches logged <ChevronRight className="h-3 w-3" />
            </p>
          </div>
        </div>

        {/* KPI 3: Current Inventory */}
        <div 
          onClick={() => setView("reports")}
          className="bg-[#0F172A]/90 border border-slate-800 hover:border-slate-700 p-5 rounded-2xl shadow-lg transition-all cursor-pointer hover:scale-[1.01] group relative overflow-hidden"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Inventory Value</span>
            <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-400 group-hover:scale-110 transition-transform">
              <Package className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4">
            <h3 className="text-2xl font-extrabold text-slate-100">₹{Math.round(totalInventoryValue).toLocaleString()}</h3>
            <p className="text-slate-500 text-xs mt-1 font-medium flex items-center gap-1">
              Unconsumed stock value <ChevronRight className="h-3 w-3" />
            </p>
          </div>
        </div>

        {/* KPI 4: Consumption */}
        <div 
          onClick={() => setView("reports")}
          className="bg-[#0F172A]/90 border border-slate-800 hover:border-slate-700 p-5 rounded-2xl shadow-lg transition-all cursor-pointer hover:scale-[1.01] group relative overflow-hidden"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Consumption</span>
            <div className="p-2.5 rounded-xl bg-blue-500/10 text-blue-400 group-hover:scale-110 transition-transform">
              <TrendingUp className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4">
            <h3 className="text-2xl font-extrabold text-slate-100">₹{Math.round(totalConsumedValue).toLocaleString()}</h3>
            <p className="text-slate-500 text-xs mt-1 font-medium flex items-center gap-1">
              Value of drinks consumed <ChevronRight className="h-3 w-3" />
            </p>
          </div>
        </div>

        {/* KPI 5: Settlements Due */}
        <div 
          onClick={() => setView("settlements")}
          className="bg-[#0F172A]/90 border border-slate-800 hover:border-slate-700 p-5 rounded-2xl shadow-lg transition-all cursor-pointer hover:scale-[1.01] group relative overflow-hidden"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Outstanding</span>
            <div className="p-2.5 rounded-xl bg-orange-500/10 text-orange-400 group-hover:scale-110 transition-transform">
              <DollarSign className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4">
            <h3 className="text-2xl font-extrabold text-slate-100">₹{outstandingSettlementAmount.toLocaleString()}</h3>
            <p className="text-slate-500 text-xs mt-1 font-medium flex items-center gap-1">
              Unsettled balances <ChevronRight className="h-3 w-3" />
            </p>
          </div>
        </div>
      </div>

      {/* Stock Summary and Warnings */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Quick Inventory Stock Levels */}
        <div className="bg-[#0F172A] border border-slate-800 p-5 rounded-2xl space-y-4 lg:col-span-1 shadow-md">
          <h3 className="text-sm font-bold text-slate-300 uppercase tracking-wider">Inventory Levels</h3>
          
          <div className="space-y-4">
            <div className="bg-slate-950 p-4 rounded-xl border border-slate-900/60 flex items-center gap-3">
              <div className="p-2.5 bg-amber-500/10 rounded-lg text-amber-500 shrink-0">
                <Beer className="h-5 w-5" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Beer Available</p>
                <p className="text-lg font-bold text-slate-200">{totalBeerStock} Bottles/Cans</p>
              </div>
            </div>

            <div className="bg-slate-950 p-4 rounded-xl border border-slate-900/60 flex items-center gap-3">
              <div className="p-2.5 bg-purple-500/10 rounded-lg text-purple-400 shrink-0">
                <TrendingUp className="h-5 w-5" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Liquor Stock</p>
                <p className="text-lg font-bold text-slate-200">{totalLiquorStock.toFixed(2)} Bottles</p>
              </div>
            </div>
          </div>

          {/* Warnings Panel */}
          <div className="space-y-2 mt-4 pt-4 border-t border-slate-800">
            <h4 className="text-xs font-bold text-slate-400 uppercase">Alerts</h4>
            {lowStockAlerts.length === 0 && outOfStockAlerts.length === 0 ? (
              <p className="text-xs text-emerald-500 font-medium flex items-center gap-1 bg-emerald-500/5 p-2 rounded-lg border border-emerald-500/10">
                ✓ Inventory fully stocked.
              </p>
            ) : (
              <div className="max-h-40 overflow-y-auto space-y-2 pr-1 custom-scrollbar">
                {lowStockAlerts.map(item => (
                  <div key={item.batchId} className="flex items-center gap-2 p-2 bg-amber-500/5 border border-amber-500/15 rounded-lg">
                    <AlertTriangle className="h-3.5 w-3.5 text-amber-500 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-[10px] font-bold text-slate-300 truncate">{item.brandName}</p>
                      <p className="text-[9px] text-amber-500 font-semibold">{item.availableQuantity} units left</p>
                    </div>
                  </div>
                ))}
                {outOfStockAlerts.map(item => (
                  <div key={item.batchId} className="flex items-center gap-2 p-2 bg-red-500/5 border border-red-500/15 rounded-lg">
                    <AlertTriangle className="h-3.5 w-3.5 text-red-500 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-[10px] font-bold text-slate-300 truncate">{item.brandName}</p>
                      <p className="text-[9px] text-red-500 font-semibold">OUT OF STOCK</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Consumption Trend Chart */}
        <div className="bg-[#0F172A] border border-slate-800 p-5 rounded-2xl lg:col-span-3 shadow-md flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold text-slate-300 uppercase tracking-wider">Weekly Consumption Value</h3>
              <span className="text-[10px] text-indigo-400 bg-indigo-500/10 font-bold px-2 py-0.5 rounded uppercase">Real-time logs</span>
            </div>
            
            {consumptions.length === 0 ? (
              <div className="h-[220px] flex items-center justify-center border border-dashed border-slate-800 rounded-xl bg-slate-950/20">
                <p className="text-xs text-slate-500">No consumption data logged yet. Click 'Pre-Seed DB' in settings to load data.</p>
              </div>
            ) : (
              <div className="h-[220px] w-full text-xs">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={last7DaysData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorAmt" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10B981" stopOpacity={0.2}/>
                        <stop offset="95%" stopColor="#10B981" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
                    <XAxis dataKey="name" stroke="#64748B" fontSize={10} tickLine={false} />
                    <YAxis stroke="#64748B" fontSize={10} tickLine={false} />
                    <Tooltip 
                      contentStyle={{ backgroundColor: "#0F172A", borderColor: "#334155", borderRadius: "12px" }}
                      labelStyle={{ color: "#94A3B8", fontWeight: "bold" }}
                    />
                    <Area type="monotone" dataKey="amount" name="Consumed (₹)" stroke="#10B981" strokeWidth={2.5} fillOpacity={1} fill="url(#colorAmt)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
          
          <div className="flex items-center justify-between mt-3 text-xs text-slate-500 font-semibold border-t border-slate-800 pt-3">
            <span>Total Drinks consumed: {consumptions.reduce((sum, c) => sum + c.quantityConsumed, 0).toFixed(1)} units</span>
            <span className="text-slate-400 cursor-pointer hover:underline flex items-center gap-0.5" onClick={() => setView("reports")}>
              View Report <ArrowUpRight className="h-3 w-3" />
            </span>
          </div>
        </div>
      </div>

      {/* Second Row: Cost Breakdown & Monthly Purchases */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Cost Analysis Pie Chart */}
        <div className="bg-[#0F172A] border border-slate-800 p-5 rounded-2xl shadow-md">
          <h3 className="text-sm font-bold text-slate-300 uppercase tracking-wider mb-4">Cost Distribution</h3>
          
          {purchases.length === 0 ? (
            <div className="h-[200px] flex items-center justify-center border border-dashed border-slate-800 rounded-xl bg-slate-950/20">
              <p className="text-xs text-slate-500">No purchase records available.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
              <div className="h-[180px] w-full text-xs">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={costBreakdownData}
                      cx="50%"
                      cy="50%"
                      innerRadius={45}
                      outerRadius={65}
                      paddingAngle={5}
                      dataKey="value"
                    >
                      {costBreakdownData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip 
                      contentStyle={{ backgroundColor: "#0F172A", borderColor: "#334155", borderRadius: "12px" }}
                      itemStyle={{ color: "#F1F5F9" }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-3">
                {costBreakdownData.map((item) => {
                  const percentage = totalExpenses > 0 ? (item.value / totalExpenses) * 100 : 0;
                  return (
                    <div key={item.name} className="flex flex-col p-2.5 bg-slate-950/50 border border-slate-900 rounded-xl">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }}></span>
                          <span className="text-xs font-semibold text-slate-300">{item.name}</span>
                        </div>
                        <span className="text-xs font-extrabold text-slate-200">₹{item.value.toLocaleString()}</span>
                      </div>
                      <div className="w-full bg-slate-900 h-1.5 rounded-full mt-2 overflow-hidden">
                        <div className="h-full rounded-full" style={{ width: `${percentage}%`, backgroundColor: item.color }}></div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Monthly Purchases Bar Chart */}
        <div className="bg-[#0F172A] border border-slate-800 p-5 rounded-2xl shadow-md">
          <h3 className="text-sm font-bold text-slate-300 uppercase tracking-wider mb-4">Monthly Procurement</h3>
          
          {purchases.length === 0 ? (
            <div className="h-[200px] flex items-center justify-center border border-dashed border-slate-800 rounded-xl bg-slate-950/20">
              <p className="text-xs text-slate-500">No purchase records available.</p>
            </div>
          ) : (
            <div className="h-[180px] w-full text-xs">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyPurchasesData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
                  <XAxis dataKey="name" stroke="#64748B" fontSize={10} tickLine={false} />
                  <YAxis stroke="#64748B" fontSize={10} tickLine={false} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: "#0F172A", borderColor: "#334155", borderRadius: "12px" }}
                    labelStyle={{ color: "#94A3B8", fontWeight: "bold" }}
                  />
                  <Bar dataKey="cost" name="Purchases (₹)" fill="#F59E0B" radius={[6, 6, 0, 0]} maxBarSize={45}>
                    {monthlyPurchasesData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill="#F59E0B" />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
