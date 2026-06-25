import React, { useState } from "react";
import { useApp } from "../context/AppContext";
import { 
  DollarSign, Sparkles, AlertCircle, ArrowRight, QrCode, CreditCard, CheckCircle, 
  ChevronRight, Calendar, Info, X, Check, Loader2, Award
} from "lucide-react";
import { Settlement, UserProfile } from "../types";

export const SettlementView: React.FC = () => {
  const { 
    settlements, users, suggestions, balances, addSettlement, updateSettlementStatus, deleteSettlement, activeRole, currentUserProfile 
  } = useApp();

  const [selectedSuggestion, setSelectedSuggestion] = useState<{
    fromUser: UserProfile;
    toUser: UserProfile;
    amount: number;
  } | null>(null);

  const [qrModalUser, setQrModalUser] = useState<UserProfile | null>(null);
  const [qrModalAmount, setQrModalAmount] = useState<number>(0);
  const [qrModalId, setQrModalId] = useState<string | null>(null);
  
  const [loading, setLoading] = useState(false);
  const [copiedUPI, setCopiedUPI] = useState(false);

  // Filter settlements
  const pendingSettlements = settlements.filter(s => s.status === "pending");
  const paidSettlements = settlements.filter(s => s.status === "paid");

  // Create standard settlement from suggestions
  const handleRecordSettlement = async (sug: typeof suggestions[0]) => {
    if (window.confirm(`Settle up: Record that ${sug.fromUser.name} owes ${sug.toUser.name} ₹${sug.amount}?`)) {
      setLoading(true);
      try {
        await addSettlement({
          fromUser: sug.fromUser.id,
          toUser: sug.toUser.id,
          amount: sug.amount,
          status: "pending"
        });
      } catch (err) {
        alert("Failed to record settlement.");
      } finally {
        setLoading(false);
      }
    }
  };

  const handlePayNow = (sett: Settlement) => {
    const debtor = users.find(u => u.id === sett.fromUser);
    const creditor = users.find(u => u.id === sett.toUser);
    
    if (creditor) {
      setQrModalUser(creditor);
      setQrModalAmount(sett.amount);
      setQrModalId(sett.id);
    }
  };

  const handleCompletePayment = async () => {
    if (qrModalId) {
      setLoading(true);
      try {
        await updateSettlementStatus(qrModalId, "paid");
        setQrModalUser(null);
        setQrModalId(null);
      } catch (err) {
        alert("Failed to update payment status.");
      } finally {
        setLoading(false);
      }
    }
  };

  const isEditable = activeRole === "admin" || activeRole === "manager";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="space-y-1">
        <h2 className="text-xl font-bold text-slate-100 tracking-tight">Fintech Settlement Engine</h2>
        <p className="text-slate-400 text-xs font-medium">Automatic balance splits, settlement suggestions, and instant UPI QR payments.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Ledger & suggestions */}
        <div className="space-y-5 lg:col-span-1">
          {/* Section: Suggested Settlements */}
          <div className="bg-[#0F172A] border border-slate-800 p-5 rounded-2xl shadow-lg space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-800 pb-2">
              <Sparkles className="h-4 w-4 text-amber-500" />
              <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider">Suggested Splits</h3>
            </div>

            {suggestions.length === 0 ? (
              <div className="text-center py-8 bg-slate-950/20 border border-slate-900 border-dashed rounded-xl">
                <CheckCircle className="h-8 w-8 text-emerald-500 mx-auto mb-2" />
                <p className="text-xs text-emerald-500 font-bold">Crew is fully settled!</p>
                <p className="text-[10px] text-slate-600 mt-0.5">No outstanding payments suggestion.</p>
              </div>
            ) : (
              <div className="space-y-2.5 max-h-[250px] overflow-y-auto pr-1 custom-scrollbar">
                {suggestions.map((sug, idx) => (
                  <div key={idx} className="bg-slate-950/40 p-3 rounded-xl border border-slate-900 flex flex-col gap-2">
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="text-slate-300 truncate font-bold">{sug.fromUser.name.split(" ")[0]}</span>
                        <ArrowRight className="h-3 w-3 text-slate-500 shrink-0" />
                        <span className="text-slate-200 truncate font-bold">{sug.toUser.name.split(" ")[0]}</span>
                      </div>
                      <span className="font-extrabold text-amber-500 shrink-0">₹{sug.amount}</span>
                    </div>

                    <button
                      onClick={() => handleRecordSettlement(sug)}
                      disabled={loading}
                      className="w-full text-center py-1 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-lg text-[10px] font-bold text-slate-300 transition-colors"
                    >
                      Record Outstanding
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Section: Individual balances overview */}
          <div className="bg-[#0F172A] border border-slate-800 p-5 rounded-2xl shadow-lg space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-800 pb-2">
              <CreditCard className="h-4 w-4 text-indigo-400" />
              <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider">Net Balance</h3>
            </div>

            <div className="space-y-2.5 max-h-[300px] overflow-y-auto pr-1 custom-scrollbar">
              {balances.map((b) => (
                <div key={b.user.id} className="flex items-center justify-between gap-3 p-2 bg-slate-950/20 rounded-xl border border-slate-900/40">
                  <div className="flex items-center gap-2 min-w-0">
                    <img 
                      src={b.user.profileImage || `https://api.dicebear.com/7.x/bottts/svg?seed=${b.user.id}`} 
                      alt={b.user.name} 
                      className="h-7 w-7 rounded-full border border-slate-800"
                      referrerPolicy="no-referrer"
                    />
                    <span className="text-xs text-slate-300 truncate font-bold">{b.user.name}</span>
                  </div>
                  
                  <div className="text-right shrink-0">
                    <p className={`text-xs font-extrabold ${b.netBalance > 0.1 ? 'text-emerald-400' : b.netBalance < -0.1 ? 'text-orange-400' : 'text-slate-500'}`}>
                      {b.netBalance > 0.1 ? `+₹${Math.round(b.netBalance)}` : b.netBalance < -0.1 ? `-₹${Math.abs(Math.round(b.netBalance))}` : "Settled"}
                    </p>
                    <p className="text-[8px] text-slate-600 font-bold uppercase tracking-wider">
                      {b.netBalance > 0.1 ? "Creditor" : b.netBalance < -0.1 ? "Debtor" : "Even"}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Outstanding and History Lists */}
        <div className="lg:col-span-2 space-y-5">
          {/* Outstanding Requests */}
          <div className="bg-[#0F172A] border border-slate-800 p-5 rounded-2xl shadow-lg space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <div className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 text-orange-400" />
                <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider">Outstanding Bills</h3>
              </div>
              <span className="text-[10px] text-orange-400 bg-orange-500/10 font-bold px-2 py-0.5 rounded uppercase">Pending</span>
            </div>

            {pendingSettlements.length === 0 ? (
              <div className="text-center py-12">
                <Award className="h-8 w-8 text-slate-600 mx-auto mb-2" />
                <p className="text-slate-400 text-sm font-semibold">No pending bills reported</p>
                <p className="text-slate-600 text-xs mt-0.5">Record suggestions from splits to track outstanding collections</p>
              </div>
            ) : (
              <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1 custom-scrollbar">
                {pendingSettlements.map((s) => {
                  const debtor = users.find(u => u.id === s.fromUser);
                  const creditor = users.find(u => u.id === s.toUser);
                  return (
                    <div key={s.id} className="bg-slate-950/40 border border-slate-900 p-3 rounded-xl flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="flex -space-x-2 shrink-0">
                          <img 
                            src={debtor?.profileImage || `https://api.dicebear.com/7.x/bottts/svg?seed=${s.fromUser}`} 
                            alt={debtor?.name} 
                            className="h-7 w-7 rounded-full border border-slate-800 bg-slate-900"
                            referrerPolicy="no-referrer"
                          />
                          <img 
                            src={creditor?.profileImage || `https://api.dicebear.com/7.x/bottts/svg?seed=${s.toUser}`} 
                            alt={creditor?.name} 
                            className="h-7 w-7 rounded-full border border-slate-800 bg-slate-900"
                            referrerPolicy="no-referrer"
                          />
                        </div>
                        <div className="min-w-0 text-xs font-semibold">
                          <p className="text-slate-200 truncate">
                            <span className="font-bold text-slate-100">{debtor?.name.split(" ")[0]}</span> owes <span className="font-bold text-slate-100">{creditor?.name.split(" ")[0]}</span>
                          </p>
                          <p className="text-[10px] text-slate-500 font-bold uppercase mt-0.5 tracking-wider flex items-center gap-1">
                            <QrCode className="h-3 w-3" /> UPI Available
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-sm font-extrabold text-orange-400 font-mono mr-1">₹{s.amount}</span>
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => handlePayNow(s)}
                            className="px-3 py-1.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-extrabold rounded-lg text-[10px] tracking-wide transition-colors cursor-pointer"
                          >
                            Pay Now
                          </button>
                          
                          {(currentUserProfile?.role === "admin" || activeRole === "admin" || currentUserProfile?.id === s.fromUser || currentUserProfile?.id === s.toUser) && (
                            <button
                              onClick={async () => {
                                if (window.confirm("Are you sure you want to delete/cancel this outstanding bill request?")) {
                                  try {
                                    await deleteSettlement(s.id);
                                  } catch (err) {
                                    alert("Failed to delete settlement.");
                                  }
                                }
                              }}
                              className="p-1.5 bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 text-red-500 rounded-lg transition-colors cursor-pointer"
                              title="Delete/Cancel Bill"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Paid History */}
          <div className="bg-[#0F172A] border border-slate-800 p-5 rounded-2xl shadow-lg space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <div className="flex items-center gap-2">
                <CheckCircle className="h-4 w-4 text-emerald-400" />
                <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider">Settlement History</h3>
              </div>
              <span className="text-[10px] text-emerald-400 bg-emerald-500/10 font-bold px-2 py-0.5 rounded uppercase">Cleared</span>
            </div>

            {paidSettlements.length === 0 ? (
              <div className="text-center py-10 text-slate-600 text-xs font-semibold italic">
                No past settlements cleared yet.
              </div>
            ) : (
              <div className="space-y-2.5 max-h-[220px] overflow-y-auto pr-1 custom-scrollbar">
                {paidSettlements.map((s) => {
                  const debtor = users.find(u => u.id === s.fromUser);
                  const creditor = users.find(u => u.id === s.toUser);
                  return (
                    <div key={s.id} className="bg-slate-950/20 border border-slate-900/60 p-2.5 rounded-xl flex items-center justify-between gap-3 text-xs font-semibold">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-slate-400">{debtor?.name.split(" ")[0]}</span>
                        <ArrowRight className="h-3 w-3 text-slate-700" />
                        <span className="text-slate-400">{creditor?.name.split(" ")[0]}</span>
                      </div>
                      
                      <div className="flex items-center gap-3 shrink-0">
                        <span className="font-mono text-emerald-500 font-extrabold">₹{s.amount}</span>
                        <div className="flex items-center gap-1.5">
                          <span className="text-[9px] text-slate-500 bg-slate-950 px-2 py-0.5 rounded flex items-center gap-0.5 font-bold uppercase tracking-wide">
                            <Check className="h-2.5 w-2.5 text-emerald-500" /> Cleared
                          </span>
                          {(currentUserProfile?.role === "admin" || activeRole === "admin") && (
                            <button
                              onClick={async () => {
                                if (window.confirm(`Revert this payment of ₹${s.amount} from ${debtor?.name} to ${creditor?.name} back to PENDING?`)) {
                                  try {
                                    await updateSettlementStatus(s.id, "pending");
                                  } catch (err) {
                                    alert("Failed to revert settlement status.");
                                  }
                                }
                              }}
                              className="px-2 py-0.5 bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/20 rounded text-[9px] font-extrabold uppercase tracking-wide transition-colors cursor-pointer"
                              title="Revert back to Pending"
                            >
                              Revert
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* UPI QR Payment Modal */}
      {qrModalUser && (() => {
        const modalUpiId = qrModalUser.upiId || `${qrModalUser.email.split("@")[0]}@upi`;
        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
            <div className="bg-[#0F172A] border border-slate-800 rounded-2xl w-full max-w-sm overflow-hidden shadow-2xl relative">
              <button 
                onClick={() => { setQrModalUser(null); setQrModalId(null); }}
                className="absolute right-4 top-4 text-slate-400 hover:text-slate-200 transition-colors"
              >
                <X className="h-5 w-5" />
              </button>

              <div className="p-6 flex flex-col items-center text-center space-y-4">
                <div className="p-2.5 bg-amber-500/10 text-amber-500 rounded-full">
                  <QrCode className="h-8 w-8" />
                </div>
                
                <div className="space-y-1">
                  <h3 className="font-bold text-slate-100 text-sm">UPI Payment Gateway</h3>
                  <p className="text-xs text-slate-400">Scan code to pay creditor portfolio directly</p>
                </div>

                {/* Amount Details card */}
                <div className="bg-slate-950 border border-slate-850 p-4 rounded-xl w-full text-center">
                  <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Amount Due</p>
                  <p className="text-2xl font-extrabold text-amber-500 font-mono mt-1">₹{qrModalAmount}</p>
                  <p className="text-[10px] text-slate-400 font-semibold mt-1">Paying: {qrModalUser.name}</p>
                </div>

                {/* QR Code image */}
                <a 
                  href={`upi://pay?pa=${modalUpiId}&pn=${encodeURIComponent(qrModalUser.name)}&am=${qrModalAmount}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-3 bg-white rounded-xl border border-slate-850 max-w-[200px] w-full block hover:scale-[1.02] transition-transform"
                  title="Tap to open in UPI App"
                >
                  <img 
                    src={`https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=upi://pay?pa=${modalUpiId}&pn=${encodeURIComponent(qrModalUser.name)}&am=${qrModalAmount}`} 
                    alt="UPI QR Code" 
                    className="w-full h-auto object-contain mx-auto"
                    referrerPolicy="no-referrer"
                  />
                  <span className="text-[9px] text-slate-500 font-bold block mt-1.5 uppercase tracking-wide">Tap to Open UPI App</span>
                </a>

                <div className="w-full space-y-2">
                  <div className="bg-slate-950 p-2 border border-slate-900 rounded-xl flex items-center justify-between text-xs font-mono text-slate-400">
                    <span className="truncate">ID: {modalUpiId}</span>
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(modalUpiId);
                        setCopiedUPI(true);
                        setTimeout(() => setCopiedUPI(false), 2000);
                      }}
                      className="px-2 py-1 bg-slate-900 hover:bg-slate-800 text-[10px] text-slate-300 rounded border border-slate-800 font-bold font-sans cursor-pointer shrink-0 ml-1"
                    >
                      {copiedUPI ? "Copied!" : "Copy ID"}
                    </button>
                  </div>

                  <a
                    href={`upi://pay?pa=${modalUpiId}&pn=${encodeURIComponent(qrModalUser.name)}&am=${qrModalAmount}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full block bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/20 py-2 rounded-xl text-xs font-bold transition-all text-center cursor-pointer"
                  >
                    Open in UPI App
                  </a>
                </div>

                <p className="text-[9px] text-slate-500 font-medium">
                  Uses standard Bharat UPI protocol. Transfer directly to UPI handle linked by {qrModalUser.name.split(" ")[0]}.
                </p>

              {/* Completion buttons */}
              <div className="w-full flex gap-3 border-t border-slate-800/80 pt-4 mt-2">
                <button
                  type="button"
                  onClick={() => { setQrModalUser(null); setQrModalId(null); }}
                  className="flex-1 py-2 bg-slate-950 border border-slate-800 hover:bg-slate-900 text-slate-300 font-bold rounded-xl text-xs transition-colors cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={handleCompletePayment}
                  disabled={loading}
                  className="flex-1 py-2 bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-400 hover:to-emerald-500 text-slate-950 font-extrabold rounded-xl text-xs transition-colors flex items-center justify-center gap-1 cursor-pointer"
                >
                  {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                  Confirm Paid
                </button>
              </div>
            </div>
          </div>
        </div>
      )})()}
    </div>
  );
};
