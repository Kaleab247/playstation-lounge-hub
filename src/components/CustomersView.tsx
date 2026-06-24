import React, { useState } from 'react';
import { 
  Users, 
  Search, 
  UserPlus, 
  Phone, 
  Mail, 
  Award, 
  History, 
  Edit, 
  X, 
  Gift, 
  Filter,
  CheckCircle2,
  Trash2
} from 'lucide-react';
import { Customer, MembershipType } from '../types';

interface CustomersViewProps {
  customers: Customer[];
  onUpdateCustomers: (updated: Customer[]) => void;
  onAddActivityLog: (action: string, category: 'System' | 'Billing' | 'Stations' | 'Inventory' | 'Employees', type: 'info' | 'warning' | 'security') => void;
  onTriggerNotification: (title: string, msg: string, type: 'info' | 'warning' | 'error' | 'success') => void;
  currentUserRole: string; // Add currentUserRole prop
}

export default function CustomersView({
  customers,
  onUpdateCustomers,
  onAddActivityLog,
  onTriggerNotification,
  currentUserRole
}: CustomersViewProps) {
  // --- STATE ---
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMembership, setFilterMembership] = useState<string>('All');
  const [isRegisterOpen, setIsRegisterOpen] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);

  // Form states
  const [regName, setRegName] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regMembership, setRegMembership] = useState<MembershipType>(MembershipType.Regular);

  // Rewards redemption states
  const [rewardMsg, setRewardMsg] = useState('');

  // --- ACTIONS ---

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!regName.trim() || !regPhone.trim()) return;

    // Check if phone or email already registered
    const exists = customers.some(c => c.phone === regPhone || (regEmail && c.email === regEmail));
    if (exists) {
      onTriggerNotification("Duplicate Entry", "Customer with this phone or email already registered.", "warning");
      return;
    }

    const newCust: Customer = {
      id: `cust_${Date.now()}`,
      name: regName,
      phone: regPhone,
      email: regEmail || "no-email@gaming.com",
      membership: regMembership,
      loyaltyPoints: regMembership === MembershipType.Gold ? 500 : regMembership === MembershipType.VIP ? 200 : 50,
      sessionCount: 0,
      totalSpent: 0,
      joinedDate: new Date().toISOString().split('T')[0]
    };

    onUpdateCustomers([newCust, ...customers]);
    onAddActivityLog(`Registered new customer: ${regName} (${regMembership})`, 'System', 'info');
    onTriggerNotification("Customer Registered", `${regName} is now in the database.`, "success");

    // Reset Form
    setRegName('');
    setRegPhone('');
    setRegEmail('');
    setRegMembership(MembershipType.Regular);
    setIsRegisterOpen(false);
  };

  const handleRedeemPoints = (custId: string, pointsNeeded: number, prize: string) => {
    const updated = customers.map(c => {
      if (c.id === custId) {
        if (c.loyaltyPoints < pointsNeeded) {
          onTriggerNotification("Insufficient Points", "Customer does not have enough loyalty points.", "warning");
          return c;
        }

        const nextPoints = c.loyaltyPoints - pointsNeeded;
        onAddActivityLog(`Redeemed ${pointsNeeded} points for ${c.name} for: ${prize}`, 'System', 'info');
        onTriggerNotification("Points Redeemed", `${prize} awarded to ${c.name}!`, "success");
        setRewardMsg(`Successfully awarded "${prize}". Remaining points: ${nextPoints}`);

        return {
          ...c,
          loyaltyPoints: nextPoints
        };
      }
      return c;
    });

    onUpdateCustomers(updated);
    // Refresh selected item to keep state aligned
    const updatedCust = updated.find(c => c.id === custId);
    if (updatedCust) setSelectedCustomer(updatedCust);
  };

  const handleUpgradeTier = (custId: string, targetTier: MembershipType) => {
    const updated = customers.map(c => {
      if (c.id === custId) {
        onAddActivityLog(`Upgraded ${c.name} membership level to ${targetTier}`, 'System', 'info');
        onTriggerNotification("Membership Upgraded", `${c.name} is now a ${targetTier} tier occupant.`, "success");
        return {
          ...c,
          membership: targetTier
        };
      }
      return c;
    });
    onUpdateCustomers(updated);
    
    const updatedCust = updated.find(c => c.id === custId);
    if (updatedCust) setSelectedCustomer(updatedCust);
  };

  const handleDeleteCustomer = (customerId: string, name: string) => {
    if (currentUserRole !== 'Administrator') {
      onTriggerNotification("Unauthorised Action", "Only Administrators are authorized to purge registered client directories.", "error");
      return;
    }

    if (window.confirm(`Are you absolutely certain you want to permanently purge customer profile "${name}"? This will clear their loyalty balances and session history logs.`)) {
      const updated = customers.filter(c => c.id !== customerId);
      onUpdateCustomers(updated);
      setSelectedCustomer(null);
      onAddActivityLog(`Purged customer profile: ${name}`, 'System', 'warning');
      onTriggerNotification("Customer Purged", `${name} removed from registry.`, "warning");
    }
  };

  // --- FILTER MATH ---
  const filteredCustomers = customers.filter(c => {
    const matchesSearch = 
      c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.phone.includes(searchQuery) ||
      c.email.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesFilter = 
      filterMembership === 'All' || 
      c.membership === filterMembership;

    return matchesSearch && matchesFilter;
  });

  return (
    <div className="space-y-6">
      {/* Header section */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="font-display font-bold text-xl text-slate-100 flex items-center gap-2">
            <Users className="h-5 w-5 text-indigo-500" />
            Lounge Membership Registry
          </h2>
          <p className="text-slate-400 text-xs mt-1">
            Browse registered gamers, award loyalty point packages, upgrade VIP credentials, and monitor historic gaming trends.
          </p>
        </div>
        <div>
          <button
            onClick={() => setIsRegisterOpen(true)}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-semibold flex items-center gap-2 shadow-lg shadow-indigo-900/30 transition cursor-pointer"
          >
            <UserPlus className="h-4 w-4" /> Register New Gamer
          </button>
        </div>
      </div>

      {/* Query Filters */}
      <div className="flex flex-col md:flex-row gap-3">
        {/* Search Input */}
        <div className="flex-1 relative">
          <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search className="h-4 w-4 text-slate-500" />
          </span>
          <input
            type="text"
            placeholder="Search database by name, email, or telephone contact..."
            className="w-full bg-[#09090B] border border-white/5 rounded-lg pl-9 pr-4 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500 placeholder-slate-500 font-medium"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
          />
        </div>

        {/* Filter Dropdown */}
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-xs text-slate-500 flex items-center gap-1">
            <Filter className="h-3 w-3" /> Tier Filter:
          </span>
          <select
            className="bg-[#09090B] border border-white/5 text-xs text-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:border-indigo-500"
            value={filterMembership}
            onChange={e => setFilterMembership(e.target.value)}
          >
            <option value="All">All Gaming Tiers</option>
            <option value={MembershipType.Regular}>{MembershipType.Regular}</option>
            <option value={MembershipType.VIP}>{MembershipType.VIP}</option>
            <option value={MembershipType.Gold}>{MembershipType.Gold}</option>
          </select>
        </div>
      </div>

      {/* Core split: left table of customers, right detail panel */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left: Customers list table */}
        <div className="lg:col-span-2 bg-[#161618] border border-white/5 rounded-xl p-5">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-400 border-collapse">
              <thead>
                <tr className="border-b border-white/5 text-slate-500 uppercase tracking-wider font-semibold pb-3">
                  <th className="pb-3">Gamer Name</th>
                  <th className="pb-3">Contact</th>
                  <th className="pb-3">Tier Level</th>
                  <th className="pb-3 text-center">Sessions</th>
                  <th className="pb-3 text-right">Loyalty Points</th>
                  <th className="pb-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {filteredCustomers.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-500 italic">
                      No records matched the active filter criteria.
                    </td>
                  </tr>
                ) : (
                  filteredCustomers.map(cust => {
                    let membershipBadge = 'bg-slate-800 text-slate-400';
                    if (cust.membership === MembershipType.VIP) {
                      membershipBadge = 'bg-blue-500/10 text-blue-400 border-blue-500/25 border';
                    } else if (cust.membership === MembershipType.Gold) {
                      membershipBadge = 'bg-amber-500/15 text-amber-400 border-amber-500/25 border font-semibold';
                    }

                    return (
                      <tr 
                        key={cust.id} 
                        className={`hover:bg-white/5 cursor-pointer ${selectedCustomer?.id === cust.id ? 'bg-indigo-950/20 text-slate-100' : ''}`}
                        onClick={() => {
                          setSelectedCustomer(cust);
                          setRewardMsg('');
                        }}
                      >
                        <td className="py-3 font-semibold text-slate-200 flex items-center gap-2">
                          <div className="h-8 w-8 rounded-full bg-[#09090B] border border-white/5 flex items-center justify-center font-bold text-indigo-400 text-xs uppercase">
                            {cust.name.substring(0, 2)}
                          </div>
                          <div>
                            <span>{cust.name}</span>
                            <span className="text-[10px] text-slate-500 block font-normal font-mono">ID: {cust.id.toUpperCase()}</span>
                          </div>
                        </td>
                        <td className="py-3 font-mono text-[11px]">
                          <div>{cust.phone}</div>
                          <div className="text-slate-500 text-[10px]">{cust.email}</div>
                        </td>
                        <td className="py-3">
                          <span className={`text-[9px] uppercase px-2 py-0.5 rounded-full ${membershipBadge}`}>
                            {cust.membership}
                          </span>
                        </td>
                        <td className="py-3 text-center font-mono font-medium text-slate-300">
                          {cust.sessionCount} sessions
                        </td>
                        <td className="py-3 text-right font-mono font-bold text-slate-100">
                          {cust.loyaltyPoints} pts
                        </td>
                        <td className="py-3 text-right" onClick={(e) => e.stopPropagation()}>
                          <button
                            onClick={() => {
                              setSelectedCustomer(cust);
                              setRewardMsg('');
                            }}
                            className="text-xs font-semibold text-indigo-400 hover:text-indigo-300 bg-indigo-500/10 hover:bg-indigo-500/20 px-2.5 py-1.5 rounded transition"
                          >
                            Inspect Profile
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right: Quick inspection & loyalty rewards panels */}
        <div className="space-y-6">
          {selectedCustomer ? (
            <div className="bg-[#161618] border border-white/5 rounded-xl p-5 space-y-6">
              {/* Profile Card Summary */}
              <div>
                <div className="flex items-start justify-between">
                  <h3 className="font-display font-bold text-slate-100 text-sm">Gamer Inspector Summary</h3>
                  <button 
                    onClick={() => setSelectedCustomer(null)} 
                    className="text-slate-500 hover:text-slate-300"
                  >
                    ✕
                  </button>
                </div>

                <div className="flex items-center gap-3 mt-4">
                  <div className="h-12 w-12 rounded-full bg-indigo-500/10 border border-indigo-500/30 flex items-center justify-center font-bold text-indigo-400 text-sm uppercase">
                    {selectedCustomer.name.substring(0, 2)}
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-200">{selectedCustomer.name}</h4>
                    <span className="text-[10px] text-slate-500 font-mono block">MEMBER SINCE {selectedCustomer.joinedDate}</span>
                  </div>
                </div>

                {/* Grid details */}
                <div className="grid grid-cols-2 gap-3 mt-4">
                  <div className="bg-[#09090B] p-2.5 rounded-lg border border-white/5 text-xs">
                    <span className="text-[10px] text-slate-500 uppercase block font-semibold">Total Revenue Spent</span>
                    <span className="font-mono font-bold text-slate-200 text-sm">${selectedCustomer.totalSpent.toFixed(2)}</span>
                  </div>
                  <div className="bg-[#09090B] p-2.5 rounded-lg border border-white/5 text-xs">
                    <span className="text-[10px] text-slate-500 uppercase block font-semibold">Reward Points Available</span>
                    <span className="font-mono font-bold text-amber-400 text-sm">{selectedCustomer.loyaltyPoints} Pts</span>
                  </div>
                </div>
              </div>

              {/* Loyalty Reward Redemptions */}
              <div className="border-t border-white/5 pt-4">
                <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5 mb-3">
                  <Gift className="h-4 w-4 text-amber-400" /> Redeeming Lounge Bonuses
                </h4>

                {rewardMsg && (
                  <div className="p-2.5 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[11px] rounded mb-3 flex items-start gap-1.5">
                    <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>{rewardMsg}</span>
                  </div>
                )}

                <div className="space-y-2">
                  <button
                    onClick={() => handleRedeemPoints(selectedCustomer.id, 300, "Free 1 Hour PlayStation Gaming voucher")}
                    disabled={selectedCustomer.loyaltyPoints < 300}
                    className="w-full bg-[#09090B] border border-white/5 p-3 rounded-lg text-left text-xs hover:border-white/10 transition flex items-center justify-between disabled:opacity-50 disabled:pointer-events-none cursor-pointer"
                  >
                    <div>
                      <span className="font-bold text-slate-200 block">Voucher: Free 1 Game Hour</span>
                      <span className="text-[10px] text-slate-500 block">Requires 300 loyalty points</span>
                    </div>
                    <span className="text-amber-400 font-bold bg-amber-400/5 px-2 py-0.5 rounded border border-amber-400/15">Redeem</span>
                  </button>

                  <button
                    onClick={() => handleRedeemPoints(selectedCustomer.id, 600, "Complementary Energy Drink and Snack Bundle")}
                    disabled={selectedCustomer.loyaltyPoints < 600}
                    className="w-full bg-[#09090B] border border-white/5 p-3 rounded-lg text-left text-xs hover:border-white/10 transition flex items-center justify-between disabled:opacity-50 disabled:pointer-events-none cursor-pointer"
                  >
                    <div>
                      <span className="font-bold text-slate-200 block">Refreshments Combo Bundle</span>
                      <span className="text-[10px] text-slate-500 block">Requires 600 loyalty points</span>
                    </div>
                    <span className="text-amber-400 font-bold bg-amber-400/5 px-2 py-0.5 rounded border border-amber-400/15">Redeem</span>
                  </button>

                  <button
                    onClick={() => handleRedeemPoints(selectedCustomer.id, 1000, "VIP Tournament Seat for EA FC24 weekend")}
                    disabled={selectedCustomer.loyaltyPoints < 1000}
                    className="w-full bg-[#09090B] border border-white/5 p-3 rounded-lg text-left text-xs hover:border-white/10 transition flex items-center justify-between disabled:opacity-50 disabled:pointer-events-none cursor-pointer"
                  >
                    <div>
                      <span className="font-bold text-slate-200 block">VIP Tournament Entry pass</span>
                      <span className="text-[10px] text-slate-500 block">Requires 1000 loyalty points</span>
                    </div>
                    <span className="text-amber-400 font-bold bg-amber-400/5 px-2 py-0.5 rounded border border-amber-400/15">Redeem</span>
                  </button>
                </div>
              </div>

              {/* Adjust Loyalty Levels */}
              <div className="border-t border-white/5 pt-4 space-y-2">
                <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-2">Configure Account Tier</h4>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  {selectedCustomer.membership !== MembershipType.VIP && (
                    <button
                      onClick={() => handleUpgradeTier(selectedCustomer.id, MembershipType.VIP)}
                      className="py-1.5 bg-blue-600/10 hover:bg-blue-600/20 text-blue-400 border border-blue-500/20 rounded font-semibold text-[11px] transition"
                    >
                      Promote to VIP Silver
                    </button>
                  )}
                  {selectedCustomer.membership !== MembershipType.Gold && (
                    <button
                      onClick={() => handleUpgradeTier(selectedCustomer.id, MembershipType.Gold)}
                      className="py-1.5 bg-amber-600/10 hover:bg-amber-600/20 text-amber-400 border border-amber-500/20 rounded font-semibold text-[11px] transition"
                    >
                      Promote to VIP Gold
                    </button>
                  )}
                  {(selectedCustomer.membership === MembershipType.VIP || selectedCustomer.membership === MembershipType.Gold) && (
                    <button
                      onClick={() => handleUpgradeTier(selectedCustomer.id, MembershipType.Regular)}
                      className="col-span-2 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-400 border border-slate-700 rounded text-[11px]"
                    >
                      Reset back to Regular Tier
                    </button>
                  )}
                </div>
              </div>

              {/* Contact information details */}
              <div className="border-t border-white/5 pt-4 space-y-2 text-xs text-slate-400">
                <h4 className="font-bold text-slate-300 uppercase text-[10px] tracking-wider mb-1">Registered Coordinates</h4>
                <div className="flex items-center gap-2">
                  <Phone className="h-3.5 w-3.5 text-slate-500" />
                  <span className="font-mono text-slate-300">{selectedCustomer.phone}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Mail className="h-3.5 w-3.5 text-slate-500" />
                  <span className="font-mono text-slate-300">{selectedCustomer.email}</span>
                </div>
              </div>

              {/* Purge / Delete Gamer profile */}
              {currentUserRole === 'Administrator' && (
                <div className="border-t border-white/5 pt-4">
                  <button
                    onClick={() => handleDeleteCustomer(selectedCustomer.id, selectedCustomer.name)}
                    className="w-full py-2 bg-rose-950/20 hover:bg-rose-950/40 border border-rose-900/30 hover:border-rose-500/30 text-rose-400 font-bold text-xs rounded-lg flex items-center justify-center gap-1.5 transition cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Purge Gamer Card from Registry
                  </button>
                </div>
              )}

            </div>
          ) : (
            <div className="bg-[#161618] border border-white/5 rounded-xl p-6 text-center text-slate-500 text-xs h-[300px] flex flex-col justify-center items-center">
              <Users className="h-10 w-10 text-indigo-500/20 mb-2" />
              <span>Gamer inspector is inactive.</span>
              <span className="text-[10px] text-slate-600 block mt-1">Select any registered client on the left column to award rewards or upgrade accounts.</span>
            </div>
          )}
        </div>

      </div>

      {/* --- MODAL: REGISTER NEW CUSTOMER --- */}
      {isRegisterOpen && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#161618] border border-white/5 w-full max-w-md rounded-xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="p-5 border-b border-white/5 flex items-center justify-between">
              <h3 className="font-display font-bold text-slate-100 text-sm">Register Lounge Member</h3>
              <button onClick={() => setIsRegisterOpen(false)} className="text-slate-400 hover:text-slate-200">
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleRegisterSubmit} className="p-5 space-y-4">
              <div>
                <label className="text-xs text-slate-400 font-semibold block mb-1">Gamer Full Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Jane Cooper"
                  className="w-full bg-[#09090B] border border-white/5 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                  value={regName}
                  onChange={e => setRegName(e.target.value)}
                />
              </div>

              <div>
                <label className="text-xs text-slate-400 font-semibold block mb-1">Mobile Telephone Contact</label>
                <input
                  type="tel"
                  required
                  placeholder="e.g., +1 (555) 012-3456"
                  className="w-full bg-[#09090B] border border-white/5 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500 font-mono"
                  value={regPhone}
                  onChange={e => setRegPhone(e.target.value)}
                />
              </div>

              <div>
                <label className="text-xs text-slate-400 font-semibold block mb-1">Email Coordinates (Optional)</label>
                <input
                  type="email"
                  placeholder="e.g., jane@cooper.com"
                  className="w-full bg-[#09090B] border border-white/5 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500 font-mono"
                  value={regEmail}
                  onChange={e => setRegEmail(e.target.value)}
                />
              </div>

              <div>
                <label className="text-xs text-slate-400 font-semibold block mb-1">Default Membership Tier</label>
                <select
                  className="w-full bg-[#09090B] border border-white/5 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                  value={regMembership}
                  onChange={e => setRegMembership(e.target.value as MembershipType)}
                >
                  <option value={MembershipType.Regular}>{MembershipType.Regular} (Standard Rate)</option>
                  <option value={MembershipType.VIP}>{MembershipType.VIP} (15% Gaming Discount)</option>
                  <option value={MembershipType.Gold}>{MembershipType.Gold} (25% Gaming Discount)</option>
                </select>
                <span className="text-[10px] text-slate-500 block mt-1.5">
                  Promoted memberships automatically enjoy discounted billing calculations during checkout.
                </span>
              </div>

              <div className="pt-2 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsRegisterOpen(false)}
                  className="px-4 py-2 border border-white/5 hover:bg-white/5 text-slate-400 rounded-lg text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-semibold"
                >
                  Confirm Registration
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
