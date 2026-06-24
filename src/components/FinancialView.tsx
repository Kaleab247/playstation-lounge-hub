import React, { useState } from 'react';
import { 
  TrendingUp, 
  ArrowDownCircle, 
  Plus, 
  Calendar, 
  Download, 
  DollarSign, 
  CreditCard, 
  Tag, 
  Search, 
  FileSpreadsheet, 
  FileText,
  X,
  Trash2
} from 'lucide-react';
import { Transaction, SystemSettings } from '../types';

interface Expense {
  id: string;
  name: string;
  category: 'Overheads' | 'Restocking' | 'Repairs' | 'Salaries' | 'Other';
  amount: number;
  date: string;
}

interface FinancialViewProps {
  transactions: Transaction[];
  settings: SystemSettings;
  currentUserRole: string;
  onAddActivityLog: (action: string, category: 'System' | 'Billing' | 'Stations' | 'Inventory' | 'Employees', type: 'info' | 'warning' | 'security') => void;
  onTriggerNotification: (title: string, msg: string, type: 'info' | 'warning' | 'error' | 'success') => void;
}

export default function FinancialView({
  transactions,
  settings,
  currentUserRole,
  onAddActivityLog,
  onTriggerNotification
}: FinancialViewProps) {
  // --- STATE ---
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<string>('All');
  const [isExpenseOpen, setIsExpenseOpen] = useState(false);
  const [exportingType, setExportingType] = useState<string | null>(null);

  // Form Fields
  const [expName, setExpName] = useState('');
  const [expCategory, setExpCategory] = useState<'Overheads' | 'Restocking' | 'Repairs' | 'Salaries' | 'Other'>('Overheads');
  const [expAmount, setExpAmount] = useState(45.00);

  // Persistent expense list defaulting to []
  const [expenses, setExpenses] = useState<Expense[]>(() => {
    const saved = localStorage.getItem('ps_expenses');
    return saved ? JSON.parse(saved) : [];
  });

  React.useEffect(() => {
    localStorage.setItem('ps_expenses', JSON.stringify(expenses));
  }, [expenses]);

  // --- ACTIONS ---

  const handleAddExpense = (e: React.FormEvent) => {
    e.preventDefault();
    if (!expName.trim() || !expAmount) return;

    if (currentUserRole !== 'Administrator') {
      onTriggerNotification("Unauthorised Action", "Only Administrators can authorize payout logs.", "error");
      return;
    }

    const newExp: Expense = {
      id: `exp_${Date.now()}`,
      name: expName,
      category: expCategory,
      amount: Number(expAmount),
      date: new Date().toISOString().split('T')[0]
    };

    setExpenses([newExp, ...expenses]);
    onAddActivityLog(`Authorized overhead payout: ${expName} ($${expAmount})`, 'Billing', 'warning');
    onTriggerNotification("Expense Recorded", `Logged overhead expenditure of ${settings.currencySymbol}${expAmount}.`, "success");

    // Reset
    setExpName('');
    setExpCategory('Overheads');
    setExpAmount(45.00);
    setIsExpenseOpen(false);
  };

  const handleDeleteExpense = (expId: string, name: string) => {
    if (currentUserRole !== 'Administrator') {
      onTriggerNotification("Restricted Access", "Only Administrators are allowed to purge financial overhead logs.", "error");
      return;
    }

    if (window.confirm(`Are you sure you want to permanently discard the expense log for ${name}?`)) {
      setExpenses(expenses.filter(e => e.id !== expId));
      onAddActivityLog(`Purged expense log: ${name}`, 'Billing', 'warning');
      onTriggerNotification("Log Purged", `Overhead log discarded.`, "warning");
    }
  };

  // --- REPORT EXPORT ENGINE ---
  // Triggers a formatted CSV data download to simulate standard PDF/Excel triggers
  const triggerExportSimulate = (format: 'PDF' | 'Excel') => {
    setExportingType(format);

    setTimeout(() => {
      // 1. Generate text CSV string
      let csvContent = `INVOICE ID,TIMESTAMP,STATION,CUSTOMER NAME,GAMING AMOUNT,INVENTORY AMOUNT,DISCOUNT APPLIED,TAX CHARGED,GRAND TOTAL,PAYMENT METHOD\r\n`;
      transactions.forEach(tx => {
        csvContent += `"${tx.id.toUpperCase()}","${tx.timestamp}","${tx.stationName || 'Canteen'}","${tx.customerName || 'Walk-in'}",${tx.gamingAmount},${tx.inventoryAmount},${tx.discountAmount},${tx.taxAmount},${tx.totalAmount},"${tx.paymentMethod}"\r\n`;
      });

      // 2. Download trigger
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.setAttribute("href", url);
      link.setAttribute("download", `RETROSPHERE_FINANCIALS_${new Date().toISOString().split('T')[0]}_EXPORT.${format === 'Excel' ? 'csv' : 'txt'}`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      setExportingType(null);
      onAddActivityLog(`Dispatched compiled accounting ledger spreadsheet to ${format} file`, 'Billing', 'info');
      onTriggerNotification("Export Dispatched", `A financial ${format} sheet has been generated and downloaded.`, "success");
    }, 1200);
  };

  // --- CALCULATIONS ---
  const grossGamingRevenue = transactions.reduce((sum, tx) => sum + tx.gamingAmount, 0);
  const grossCanteenRevenue = transactions.reduce((sum, tx) => sum + tx.inventoryAmount, 0);
  const grossTaxCollected = transactions.reduce((sum, tx) => sum + tx.taxAmount, 0);
  const totalRevenue = transactions.reduce((sum, tx) => sum + tx.totalAmount, 0);

  const totalExpenses = expenses.reduce((sum, exp) => sum + exp.amount, 0);
  const netProfit = totalRevenue - totalExpenses;

  // --- FILTER MATH ---
  const filteredTransactions = transactions.filter(tx => {
    const matchesSearch = 
      (tx.customerName || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (tx.stationName || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      tx.id.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesType = 
      filterType === 'All' || 
      tx.type === filterType;

    return matchesSearch && matchesType;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="font-display font-bold text-xl text-slate-100 flex items-center gap-2">
            <DollarSign className="h-5 w-5 text-emerald-500" />
            Financial Management & Daily Ledger
          </h2>
          <p className="text-slate-400 text-xs mt-1">
            Audit daily cash flows, record structural utility and wage bills, calculate net profit, and download formal reports.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setIsExpenseOpen(true)}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 rounded-lg text-xs font-semibold flex items-center gap-2 transition cursor-pointer"
          >
            <Plus className="h-4 w-4" /> Record Overhead Payout
          </button>
          
          <button
            onClick={() => triggerExportSimulate('Excel')}
            disabled={exportingType !== null}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold flex items-center gap-2 shadow-lg shadow-emerald-950/30 transition disabled:opacity-50 cursor-pointer"
          >
            {exportingType === 'Excel' ? (
              <span className="animate-spin h-3.5 w-3.5 border-2 border-white border-t-transparent rounded-full"></span>
            ) : (
              <FileSpreadsheet className="h-4 w-4" />
            )}
            Export Ledger to Excel (CSV)
          </button>
        </div>
      </div>

      {/* Financial Core stats row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Card 1: Revenue */}
        <div className="bg-[#161618] border border-white/5 p-5 rounded-xl">
          <div className="flex justify-between items-center text-slate-500 text-xs font-bold uppercase tracking-wider">
            <span>Gross Revenue Inflow</span>
            <TrendingUp className="h-5 w-5 text-emerald-500" />
          </div>
          <span className="text-3xl font-mono font-bold text-emerald-400 mt-2 block">
            {settings.currencySymbol}{totalRevenue.toFixed(2)}
          </span>
          <div className="grid grid-cols-2 gap-2 mt-4 text-[11px] text-slate-400 border-t border-white/5 pt-3">
            <div>
              <span className="text-slate-500">Gaming Fees:</span>
              <p className="font-mono font-bold text-slate-200">{settings.currencySymbol}{grossGamingRevenue.toFixed(2)}</p>
            </div>
            <div>
              <span className="text-slate-500">Snack Bar:</span>
              <p className="font-mono font-bold text-slate-200">{settings.currencySymbol}{grossCanteenRevenue.toFixed(2)}</p>
            </div>
          </div>
        </div>

        {/* Card 2: Expenses */}
        <div className="bg-[#161618] border border-white/5 p-5 rounded-xl">
          <div className="flex justify-between items-center text-slate-500 text-xs font-bold uppercase tracking-wider">
            <span>Structural Expenses</span>
            <ArrowDownCircle className="h-5 w-5 text-rose-500" />
          </div>
          <span className="text-3xl font-mono font-bold text-slate-100 mt-2 block">
            {settings.currencySymbol}{totalExpenses.toFixed(2)}
          </span>
          <div className="grid grid-cols-2 gap-2 mt-4 text-[11px] text-slate-400 border-t border-white/5 pt-3">
            <div>
              <span className="text-slate-500">Overheads & Utility:</span>
              <p className="font-mono font-bold text-slate-200">
                {settings.currencySymbol}{expenses.filter(e => e.category === 'Overheads').reduce((s, e) => s + e.amount, 0).toFixed(2)}
              </p>
            </div>
            <div>
              <span className="text-slate-500">Restocking Canteen:</span>
              <p className="font-mono font-bold text-slate-200">
                {settings.currencySymbol}{expenses.filter(e => e.category === 'Restocking').reduce((s, e) => s + e.amount, 0).toFixed(2)}
              </p>
            </div>
          </div>
        </div>

        {/* Card 3: Net Profit Margin */}
        <div className="bg-[#161618] border border-white/5 p-5 rounded-xl relative overflow-hidden">
          {/* Subtle glow background */}
          <div className={`absolute -right-6 -bottom-6 w-24 h-24 rounded-full blur-2xl opacity-20 ${netProfit >= 0 ? 'bg-emerald-500' : 'bg-rose-500'}`}></div>

          <div className="flex justify-between items-center text-slate-500 text-xs font-bold uppercase tracking-wider">
            <span>Net Operating Margin</span>
            <DollarSign className="h-5 w-5 text-indigo-500" />
          </div>
          <span className={`text-3xl font-mono font-bold mt-2 block ${netProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
            {settings.currencySymbol}{netProfit.toFixed(2)}
          </span>
          <p className="text-[10px] text-slate-500 mt-4 border-t border-white/5 pt-3 font-medium leading-relaxed">
            {netProfit >= 0 
              ? "Lounge is performing in a healthy surplus state." 
              : "Deficit warning. Review active tariff pricing."
            }
          </p>
        </div>

      </div>

      {/* Financial Split: Left closed invoices list, right Overhead logs */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left: Transaction Ledger list */}
        <div className="lg:col-span-2 bg-[#161618] border border-white/5 rounded-xl p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <h3 className="font-display font-bold text-slate-100 text-sm">Canteen & Gaming Receipts Ledger</h3>

            <div className="flex gap-2">
              <select
                className="bg-[#09090B] border border-white/5 text-xs text-slate-300 rounded px-2.5 py-1"
                value={filterType}
                onChange={e => setFilterType(e.target.value)}
              >
                <option value="All">All Transactions</option>
                <option value="Gaming">Gaming Tariffs</option>
                <option value="Combined">Gaming + Food Combos</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-400 border-collapse">
              <thead>
                <tr className="border-b border-white/5 text-slate-500 uppercase tracking-wider font-semibold pb-2.5">
                  <th className="pb-2.5">Invoice ID</th>
                  <th className="pb-2.5">Date & Time</th>
                  <th className="pb-2.5">Client Assigned</th>
                  <th className="pb-2.5">Console Tariff</th>
                  <th className="pb-2.5 text-right">Loyalty disc</th>
                  <th className="pb-2.5 text-right font-bold">Inflow Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {filteredTransactions.map(tx => (
                  <tr key={tx.id} className="hover:bg-white/5">
                    <td className="py-3 font-mono font-bold text-[11px] text-blue-400">{tx.id.toUpperCase()}</td>
                    <td className="py-3">
                      {new Date(tx.timestamp).toLocaleDateString()}{' '}
                      <span className="text-[10px] text-slate-500 font-mono">
                        {new Date(tx.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </td>
                    <td className="py-3 font-semibold text-slate-300">{tx.customerName || 'Walk-in Guest'}</td>
                    <td className="py-3">
                      {tx.stationName || 'Canteen Item Only'}{' '}
                      {tx.gamingDurationMinutes && (
                        <span className="text-[10px] font-mono text-slate-500">({tx.gamingDurationMinutes}m)</span>
                      )}
                    </td>
                    <td className="py-3 text-right font-mono text-amber-500">
                      {tx.discountAmount > 0 ? `-${settings.currencySymbol}${tx.discountAmount.toFixed(2)}` : '—'}
                    </td>
                    <td className="py-3 text-right font-mono font-bold text-slate-100">
                      {settings.currencySymbol}{tx.totalAmount.toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right: Overhead expenses tracker */}
        <div className="bg-[#161618] border border-white/5 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-bold text-slate-100 text-sm">Overhead Log Book</h3>
            <span className="text-[10px] font-mono bg-rose-500/10 text-rose-400 px-2 rounded border border-rose-500/20 font-bold">
              {expenses.length} logs
            </span>
          </div>

          <div className="space-y-3 max-h-[350px] overflow-y-auto pr-1">
            {expenses.map(exp => {
              let catBadge = "bg-slate-800 text-slate-400";
              if (exp.category === 'Overheads') catBadge = "bg-blue-500/10 text-blue-400 border border-blue-500/20";
              if (exp.category === 'Restocking') catBadge = "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20";
              if (exp.category === 'Repairs') catBadge = "bg-amber-500/10 text-amber-400 border border-amber-500/20";

              return (
                <div key={exp.id} className="p-3 bg-[#09090B] rounded-lg border border-white/5 flex items-center justify-between text-xs">
                  <div>
                    <span className={`text-[9px] uppercase font-bold tracking-wider px-1.5 rounded border ${catBadge}`}>
                      {exp.category}
                    </span>
                    <h4 className="font-semibold text-slate-200 mt-1.5">{exp.name}</h4>
                    <span className="text-[10px] text-slate-500 font-mono">{exp.date}</span>
                  </div>

                  <div className="text-right flex flex-col items-end gap-2" onClick={(e) => e.stopPropagation()}>
                    <span className="font-mono font-bold text-slate-100 bg-[#161618] px-2 py-0.5 rounded border border-white/5 block">
                      {settings.currencySymbol}{exp.amount.toFixed(2)}
                    </span>
                    {currentUserRole === 'Administrator' && (
                      <button
                        onClick={() => handleDeleteExpense(exp.id, exp.name)}
                        className="p-1 text-slate-500 hover:text-rose-400 transition"
                        title="Delete record"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

      </div>

      {/* --- MODAL: PAYOUT SLIP LOG --- */}
      {isExpenseOpen && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#161618] border border-white/5 w-full max-w-sm rounded-xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="p-5 border-b border-white/5 flex items-center justify-between">
              <h3 className="font-display font-bold text-slate-100 text-sm">Log Overhead Expenditure</h3>
              <button onClick={() => setIsExpenseOpen(false)} className="text-slate-400 hover:text-slate-200">
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleAddExpense} className="p-5 space-y-4">
              <div>
                <label className="text-xs text-slate-400 font-semibold block mb-1">Receipt Descriptor Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Replacement TV wall-bracket"
                  className="w-full bg-[#09090B] border border-white/5 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-emerald-500"
                  value={expName}
                  onChange={e => setExpName(e.target.value)}
                />
              </div>

              <div>
                <label className="text-xs text-slate-400 font-semibold block mb-1">Expense Classification</label>
                <select
                  className="w-full bg-[#09090B] border border-white/5 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-emerald-500"
                  value={expCategory}
                  onChange={e => setExpCategory(e.target.value as any)}
                >
                  <option value="Overheads">Overhead utility grids</option>
                  <option value="Restocking">Restocking canteen snacks</option>
                  <option value="Repairs">Hardware diagnostics & repairs</option>
                  <option value="Salaries">Staff / Shift wages</option>
                  <option value="Other">Other general expenses</option>
                </select>
              </div>

              <div>
                <label className="text-xs text-slate-400 font-semibold block mb-1">Payout Amount ({settings.currencySymbol})</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  min="0.5"
                  className="w-full bg-[#09090B] border border-white/5 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-emerald-500 font-mono"
                  value={expAmount}
                  onChange={e => setExpAmount(Number(e.target.value))}
                />
              </div>

              <div className="pt-2 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsExpenseOpen(false)}
                  className="px-4 py-2 border border-white/5 hover:bg-white/5 text-slate-400 rounded-lg text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold"
                >
                  Log Payout
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
