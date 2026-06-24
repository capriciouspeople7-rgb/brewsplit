import React, { useState } from "react";
import { useApp } from "../context/AppContext";
import { 
  FileText, Download, Printer, Archive, UserCheck, CreditCard, ChevronRight, 
  BarChart, Calendar, DollarSign, Beer
} from "lucide-react";

type ReportType = "inventory" | "consumption" | "ledger" | "settlement";

export const ReportsView: React.FC = () => {
  const { 
    purchases, consumptions, users, balances, suggestions, settlements, stockStatus, totalInventoryValue, totalExpenses 
  } = useApp();

  const [activeReport, setActiveReport] = useState<ReportType>("inventory");

  // Format date helper
  const formatDate = (isoString: string) => {
    return new Date(isoString).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
  };

  // CSV Exporters
  const downloadCSV = (type: ReportType) => {
    let headers: string[] = [];
    let rows: any[][] = [];
    let filename = `BrewSplit_${type}_Report_${new Date().toISOString().split("T")[0]}.csv`;

    if (type === "inventory") {
      headers = ["Batch ID", "Brand Name", "Drink Category", "Unit Price (₹)", "Initial Stock", "Consumed Stock", "Available Stock", "Stock Value (₹)"];
      rows = stockStatus.map(s => [
        s.batchId,
        `"${s.brandName.replace(/"/g, '""')}"`,
        s.drinkType,
        s.unitPrice,
        s.initialQuantity,
        s.consumedQuantity,
        s.availableQuantity,
        Math.round(s.availableQuantity * s.unitPrice)
      ]);
    } else if (type === "consumption") {
      headers = ["Date", "Member Name", "Batch ID", "Drink Name", "Quantity Consumed", "Unit Price (₹)", "Total Cost (₹)"];
      rows = consumptions.map(c => {
        const user = users.find(u => u.id === c.userId);
        const batch = purchases.find(p => p.batchId === c.batchId);
        return [
          formatDate(c.timestamp),
          `"${(user?.name || "Unknown").replace(/"/g, '""')}"`,
          c.batchId,
          `"${(batch?.brandName || "Drink").replace(/"/g, '""')}"`,
          c.quantityConsumed,
          c.costPerUnit,
          c.totalCost
        ];
      });
    } else if (type === "ledger") {
      headers = ["Member Name", "Role", "Total Paid (₹)", "Total Consumed (₹)", "Net Balance (₹)", "Financial Status"];
      rows = balances.map(b => [
        `"${b.user.name.replace(/"/g, '""')}"`,
        b.user.role,
        b.totalPaid,
        b.totalConsumed,
        b.netBalance,
        b.netBalance > 0.1 ? "Creditor (Owed)" : b.netBalance < -0.1 ? "Debtor (Owes)" : "Even"
      ]);
    } else if (type === "settlement") {
      headers = ["From User", "To User", "Amount (₹)", "Status", "Payment Date"];
      rows = settlements.map(s => {
        const from = users.find(u => u.id === s.fromUser);
        const to = users.find(u => u.id === s.toUser);
        return [
          `"${(from?.name || "Debtor").replace(/"/g, '""')}"`,
          `"${(to?.name || "Creditor").replace(/"/g, '""')}"`,
          s.amount,
          s.status,
          s.paymentDate ? formatDate(s.paymentDate) : "Unpaid"
        ];
      });
    }

    const csvContent = "data:text/csv;charset=utf-8," 
      + [headers.join(","), ...rows.map(e => e.join(","))].join("\n");
      
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6 print:bg-white print:text-black">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden">
        <div className="space-y-1">
          <h2 className="text-xl font-bold text-slate-100 tracking-tight">Reports & Ledger Audit</h2>
          <p className="text-slate-400 text-xs font-medium">Export financial breakdowns, consumption, and settlement ledgers.</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handlePrint}
            className="flex items-center gap-1.5 px-3 py-2 bg-slate-850 hover:bg-slate-800 text-slate-300 border border-slate-700/80 font-bold rounded-xl text-xs tracking-wide transition-all cursor-pointer"
          >
            <Printer className="h-3.5 w-3.5" /> PDF / Print
          </button>
          <button
            onClick={() => downloadCSV(activeReport)}
            className="flex items-center gap-1.5 px-4 py-2.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-bold rounded-xl text-xs tracking-wide shadow-md transition-all hover:scale-[1.02] cursor-pointer"
          >
            <Download className="h-4 w-4" /> Export CSV
          </button>
        </div>
      </div>

      {/* Tabs list */}
      <div className="flex flex-wrap gap-2 border-b border-slate-800 pb-3 print:hidden">
        <button
          onClick={() => setActiveReport("inventory")}
          className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all border cursor-pointer ${activeReport === "inventory" ? 'bg-amber-500 border-amber-500 text-slate-950' : 'bg-[#0F172A] border-slate-800 text-slate-400 hover:text-slate-200'}`}
        >
          <Archive className="h-4 w-4" /> Inventory Report
        </button>
        <button
          onClick={() => setActiveReport("consumption")}
          className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all border cursor-pointer ${activeReport === "consumption" ? 'bg-amber-500 border-amber-500 text-slate-950' : 'bg-[#0F172A] border-slate-800 text-slate-400 hover:text-slate-200'}`}
        >
          <BarChart className="h-4 w-4" /> Consumption Report
        </button>
        <button
          onClick={() => setActiveReport("ledger")}
          className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all border cursor-pointer ${activeReport === "ledger" ? 'bg-amber-500 border-amber-500 text-slate-950' : 'bg-[#0F172A] border-slate-800 text-slate-400 hover:text-slate-200'}`}
        >
          <UserCheck className="h-4 w-4" /> Crew Ledger
        </button>
        <button
          onClick={() => setActiveReport("settlement")}
          className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all border cursor-pointer ${activeReport === "settlement" ? 'bg-amber-500 border-amber-500 text-slate-950' : 'bg-[#0F172A] border-slate-800 text-slate-400 hover:text-slate-200'}`}
        >
          <CreditCard className="h-4 w-4" /> Settlement Log
        </button>
      </div>

      {/* Report Display Stage */}
      <div className="bg-[#0F172A] border border-slate-800 rounded-3xl p-6 shadow-xl relative overflow-hidden print:border-none print:bg-white">
        
        {/* Printable Header Info (Visible on printing only) */}
        <div className="hidden print:block mb-8 border-b border-gray-300 pb-4">
          <h1 className="text-3xl font-extrabold text-slate-900">BrewSplit Financial Statement</h1>
          <p className="text-sm text-slate-500 mt-1 uppercase tracking-wider font-semibold">
            {activeReport} report - Generated on {new Date().toLocaleDateString()}
          </p>
        </div>

        {/* 1. Inventory Report View */}
        {activeReport === "inventory" && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-950/40 p-4 border border-slate-900 rounded-2xl print:bg-gray-100">
              <div className="space-y-1">
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Unconsumed Inventory Valuation</h4>
                <p className="text-2xl font-extrabold text-amber-500 font-mono">₹{Math.round(totalInventoryValue).toLocaleString()}</p>
              </div>
              <div className="space-y-1 text-right sm:text-right text-left">
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Procurement Outlay</h4>
                <p className="text-md font-bold text-slate-200 font-mono">₹{totalExpenses.toLocaleString()}</p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs print:text-black">
                <thead>
                  <tr className="bg-slate-950 text-slate-400 font-bold border-b border-slate-800 print:bg-gray-100 print:text-gray-700">
                    <th className="py-3 px-4">Batch ID</th>
                    <th className="py-3 px-4">Brand / Item</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4 text-right">Unit Price</th>
                    <th className="py-3 px-4 text-right">Procured</th>
                    <th className="py-3 px-4 text-right">Consumed</th>
                    <th className="py-3 px-4 text-right">Stock Left</th>
                    <th className="py-3 px-4 text-right">Value</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 font-semibold text-slate-300 print:text-gray-900 print:divide-gray-300">
                  {stockStatus.map((s) => (
                    <tr key={s.batchId} className="hover:bg-slate-950/20">
                      <td className="py-3 px-4 font-mono text-slate-400 print:text-gray-500">{s.batchId}</td>
                      <td className="py-3 px-4 text-slate-100 font-bold print:text-black">{s.brandName}</td>
                      <td className="py-3 px-4 capitalize font-normal text-slate-400">{s.drinkType.replace("_", " ")}</td>
                      <td className="py-3 px-4 text-right font-mono">₹{s.unitPrice.toFixed(0)}</td>
                      <td className="py-3 px-4 text-right font-mono">{s.initialQuantity}</td>
                      <td className="py-3 px-4 text-right font-mono">{s.consumedQuantity.toFixed(1)}</td>
                      <td className="py-3 px-4 text-right font-mono text-slate-200 print:text-black">{s.availableQuantity.toFixed(1)}</td>
                      <td className="py-3 px-4 text-right text-amber-500 font-bold font-mono print:text-gray-900">
                        ₹{Math.round(s.availableQuantity * s.unitPrice).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 2. Consumption Report View */}
        {activeReport === "consumption" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between bg-slate-950/40 p-4 border border-slate-900 rounded-2xl print:bg-gray-100">
              <div className="space-y-1">
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total Consumed Value</h4>
                <p className="text-2xl font-extrabold text-amber-500 font-mono">
                  ₹{Math.round(consumptions.reduce((sum, c) => sum + c.totalCost, 0)).toLocaleString()}
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-950 text-slate-400 font-bold border-b border-slate-800 print:bg-gray-100 print:text-gray-700">
                    <th className="py-3 px-4">Serving Date</th>
                    <th className="py-3 px-4">Member Name</th>
                    <th className="py-3 px-4">Batch ID</th>
                    <th className="py-3 px-4">Drink Name</th>
                    <th className="py-3 px-4 text-right">Units</th>
                    <th className="py-3 px-4 text-right">Rate</th>
                    <th className="py-3 px-4 text-right">Cost</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 font-semibold text-slate-300 print:text-gray-900 print:divide-gray-300">
                  {consumptions.map((c) => {
                    const consumer = users.find(u => u.id === c.userId);
                    const batch = purchases.find(p => p.batchId === c.batchId);
                    return (
                      <tr key={c.id} className="hover:bg-slate-950/20">
                        <td className="py-3 px-4 font-normal text-slate-400">{formatDate(c.timestamp)}</td>
                        <td className="py-3 px-4 text-slate-100 font-bold print:text-black">{consumer?.name || "Crew Member"}</td>
                        <td className="py-3 px-4 font-mono text-slate-400">{c.batchId}</td>
                        <td className="py-3 px-4 text-slate-200">{batch?.brandName || "Drink"}</td>
                        <td className="py-3 px-4 text-right font-mono">{c.quantityConsumed}</td>
                        <td className="py-3 px-4 text-right font-mono">₹{c.costPerUnit}</td>
                        <td className="py-3 px-4 text-right text-amber-500 font-bold font-mono">₹{Math.round(c.totalCost)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 3. User Ledger View */}
        {activeReport === "ledger" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between bg-slate-950/40 p-4 border border-slate-900 rounded-2xl print:bg-gray-100">
              <div className="space-y-1">
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Crew Balances Audit</h4>
                <p className="text-2xl font-extrabold text-amber-500 font-mono">Total Members: {users.length}</p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-950 text-slate-400 font-bold border-b border-slate-800 print:bg-gray-100 print:text-gray-700">
                    <th className="py-3 px-4">Crew Member</th>
                    <th className="py-3 px-4">Role</th>
                    <th className="py-3 px-4 text-right">Total Out-of-pocket (Paid)</th>
                    <th className="py-3 px-4 text-right">Total Consumed Value</th>
                    <th className="py-3 px-4 text-right">Net Balance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 font-semibold text-slate-300 print:text-gray-900 print:divide-gray-300">
                  {balances.map((b) => (
                    <tr key={b.user.id} className="hover:bg-slate-950/20">
                      <td className="py-3 px-4 text-slate-100 font-bold print:text-black">{b.user.name}</td>
                      <td className="py-3 px-4 capitalize font-normal text-slate-500">{b.user.role}</td>
                      <td className="py-3 px-4 text-right font-mono">₹{Math.round(b.totalPaid).toLocaleString()}</td>
                      <td className="py-3 px-4 text-right font-mono">₹{Math.round(b.totalConsumed).toLocaleString()}</td>
                      <td className={`py-3 px-4 text-right font-bold font-mono ${b.netBalance > 0.1 ? 'text-emerald-500' : b.netBalance < -0.1 ? 'text-orange-500' : 'text-slate-500'}`}>
                        {b.netBalance > 0.1 ? `+₹${Math.round(b.netBalance).toLocaleString()}` : b.netBalance < -0.1 ? `-₹${Math.abs(Math.round(b.netBalance)).toLocaleString()}` : "Settled"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 4. Settlement View */}
        {activeReport === "settlement" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between bg-slate-950/40 p-4 border border-slate-900 rounded-2xl print:bg-gray-100">
              <div className="space-y-1">
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Settled & Outstanding Summary</h4>
                <p className="text-2xl font-extrabold text-amber-500 font-mono">
                  ₹{settlements.reduce((sum, s) => sum + s.amount, 0).toLocaleString()} Cleared/Pending
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-950 text-slate-400 font-bold border-b border-slate-800 print:bg-gray-100 print:text-gray-700">
                    <th className="py-3 px-4">Debtor (Owes)</th>
                    <th className="py-3 px-4">Creditor (Receives)</th>
                    <th className="py-3 px-4 text-right">Payment Amount</th>
                    <th className="py-3 px-4 text-center">Status</th>
                    <th className="py-3 px-4 text-right">Payment Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 font-semibold text-slate-300 print:text-gray-900 print:divide-gray-300">
                  {settlements.map((s) => {
                    const from = users.find(u => u.id === s.fromUser);
                    const to = users.find(u => u.id === s.toUser);
                    return (
                      <tr key={s.id} className="hover:bg-slate-950/20">
                        <td className="py-3 px-4 text-slate-100 font-bold print:text-black">{from?.name || "Debtor"}</td>
                        <td className="py-3 px-4 text-slate-100 font-bold print:text-black">{to?.name || "Creditor"}</td>
                        <td className="py-3 px-4 text-right font-mono font-bold text-amber-500">₹{s.amount}</td>
                        <td className="py-3 px-4 text-center">
                          <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase ${s.status === "paid" ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/15' : 'bg-orange-500/10 text-orange-400 border border-orange-500/15'}`}>
                            {s.status}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right font-normal text-slate-500">
                          {s.paymentDate ? formatDate(s.paymentDate) : "Outstanding"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
