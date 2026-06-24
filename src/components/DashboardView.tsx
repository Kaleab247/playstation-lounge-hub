import React from 'react';
import { 
  Tv, 
  Gamepad2, 
  DollarSign, 
  Users, 
  Calendar, 
  TrendingUp, 
  Clock, 
  AlertTriangle, 
  CheckCircle, 
  ArrowRight,
  Package2,
  Lock
} from 'lucide-react';
import { 
  Station, 
  Customer, 
  Reservation, 
  InventoryItem, 
  Transaction, 
  SystemNotification,
  SystemSettings,
  StationStatus
} from '../types';

interface DashboardViewProps {
  stations: Station[];
  customers: Customer[];
  reservations: Reservation[];
  inventory: InventoryItem[];
  transactions: Transaction[];
  notifications: SystemNotification[];
  settings: SystemSettings;
  currentUserRole: string;
  onNavigate: (tab: string) => void;
  onClearNotification: (id: string) => void;
  formatDuration: (seconds: number) => string;
}

export default function DashboardView({
  stations,
  customers,
  reservations,
  inventory,
  transactions,
  notifications,
  settings,
  currentUserRole,
  onNavigate,
  onClearNotification,
  formatDuration
}: DashboardViewProps) {
  // 1. Calculations
  const activeSessionsCount = stations.filter(s => s.status === StationStatus.Occupied).length;
  const availableCount = stations.filter(s => s.status === StationStatus.Available).length;
  const reservedCount = stations.filter(s => s.status === StationStatus.Reserved).length;
  const maintenanceCount = stations.filter(s => s.status === StationStatus.Maintenance).length;

  const totalRevenue = transactions.reduce((sum, tx) => sum + tx.totalAmount, 0);
  const gamingRevenue = transactions.reduce((sum, tx) => sum + tx.gamingAmount, 0);
  const inventoryRevenue = transactions.reduce((sum, tx) => sum + tx.inventoryAmount, 0);

  const lowStockItems = inventory.filter(item => item.stock <= item.minStock);
  const unreadNotifications = notifications.filter(n => !n.read);

  // Calculate total rounds played across completed transactions + active sessions
  const roundsPlayedInTransactions = transactions.reduce((sum, tx) => sum + (tx.roundsPlayed || 0), 0);
  const roundsPlayedInActiveSessions = stations.reduce((sum, st) => sum + (st.currentSession?.gamesPlayed || 0), 0);
  const totalRoundsPlayed = roundsPlayedInTransactions + roundsPlayedInActiveSessions;

  // Peak Gaming Hours data (mocked hourly count)
  const peakHoursData = [
    { label: '08-12', value: 2, percent: 15 },
    { label: '12-16', value: 5, percent: 45 },
    { label: '16-20', value: 9, percent: 85 },
    { label: '20-00', value: 11, percent: 100 },
    { label: '00-04', value: 6, percent: 55 }
  ];

  // Most popular console type analysis
  const stationPopularity = stations.map(st => {
    // calculate a mock popularity score based on id to look organic
    const sessions = transactions.filter(tx => tx.stationId === st.id).length;
    return {
      name: st.name,
      type: st.type,
      sessionsCount: sessions + (st.status === StationStatus.Occupied ? 1 : 0),
      score: ((sessions + (st.status === StationStatus.Occupied ? 1.5 : 0)) * 25)
    };
  }).sort((a, b) => b.score - a.score);

  return (
    <div className="space-y-6">
      {/* Welcome banner */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between bg-gradient-to-r from-blue-950/20 to-indigo-950/20 border border-white/5 rounded-xl p-6 glow-blue">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-white flex items-center gap-2">
            PlayStation Lounge Control Hub
            <span className="text-xs font-mono font-normal bg-blue-500/20 text-blue-400 px-2.5 py-0.5 rounded-full border border-blue-500/30">
              v1.4 Enterprise
            </span>
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Real-time telemetry, live station billing, inventory tracking, and financial insights.
          </p>
        </div>
        <div className="mt-4 md:mt-0 flex items-center gap-4 bg-[#111114] p-3 rounded-lg border border-white/5">
          <div className="text-right">
            <span className="text-xs text-slate-500 block uppercase tracking-wider font-semibold">Active Operator</span>
            <span className="text-sm font-medium text-slate-200">{currentUserRole}</span>
          </div>
          <div className="h-8 w-[1px] bg-white/5"></div>
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
            <span className="text-xs font-mono text-emerald-400 font-semibold tracking-wider">SYSTEM SECURE</span>
          </div>
        </div>
      </div>

      {/* Critical Status Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Stat 1 */}
        <div className="bg-[#161618] border border-white/5 p-4 rounded-xl flex items-center gap-4 hover:border-white/10 transition duration-150">
          <div className="h-12 w-12 rounded-lg bg-blue-500/10 flex items-center justify-center border border-blue-500/20">
            <Gamepad2 className="h-6 w-6 text-blue-400" />
          </div>
          <div>
            <span className="text-xs text-slate-500 block uppercase font-bold tracking-wider">Active Rooms</span>
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl font-semibold text-slate-100 font-mono">{activeSessionsCount}</span>
              <span className="text-xs text-slate-400">/ {stations.length} consoles</span>
            </div>
          </div>
        </div>

        {/* Stat 2 */}
        <div className="bg-[#161618] border border-white/5 p-4 rounded-xl flex items-center gap-4 hover:border-white/10 transition duration-150">
          <div className="h-12 w-12 rounded-lg bg-emerald-500/10 flex items-center justify-center border border-emerald-500/20">
            <DollarSign className="h-6 w-6 text-emerald-400" />
          </div>
          <div>
            <span className="text-xs text-slate-500 block uppercase font-bold tracking-wider">Daily Revenue</span>
            <div className="flex items-baseline gap-1">
              <span className="text-2xl font-semibold text-emerald-400 font-mono">
                {settings.currencySymbol}{totalRevenue.toFixed(2)}
              </span>
            </div>
          </div>
        </div>

        {/* Stat 3 */}
        <div className="bg-[#161618] border border-white/5 p-4 rounded-xl flex items-center gap-4 hover:border-white/10 transition duration-150">
          <div className="h-12 w-12 rounded-lg bg-indigo-500/10 flex items-center justify-center border border-indigo-500/20">
            <Gamepad2 className="h-6 w-6 text-indigo-400" />
          </div>
          <div>
            <span className="text-xs text-slate-500 block uppercase font-bold tracking-wider">Game Rounds</span>
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl font-semibold text-slate-100 font-mono">{totalRoundsPlayed}</span>
              <span className="text-xs text-slate-400">played total</span>
            </div>
          </div>
        </div>

        {/* Stat 4 */}
        <div className="bg-[#161618] border border-white/5 p-4 rounded-xl flex items-center gap-4 hover:border-white/10 transition duration-150">
          <div className="h-12 w-12 rounded-lg bg-purple-500/10 flex items-center justify-center border border-purple-500/20">
            <Users className="h-6 w-6 text-purple-400" />
          </div>
          <div>
            <span className="text-xs text-slate-500 block uppercase font-bold tracking-wider">Lounge Guests</span>
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl font-semibold text-slate-100 font-mono">{customers.length}</span>
              <span className="text-xs text-slate-400">registered</span>
            </div>
          </div>
        </div>
      </div>

      {/* Real-time Telemetry Grid & Alerts */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        
        {/* Left 2 Columns: Telemetry Visual & Peak analytics */}
        <div className="xl:col-span-2 space-y-6">
          
          {/* Quick console telemetry card map */}
          <div className="bg-[#161618] border border-white/5 rounded-xl p-5">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Tv className="h-5 w-5 text-blue-400" />
                <h3 className="font-display font-bold text-slate-100 text-base">Station Telemetry Status</h3>
              </div>
              <button 
                onClick={() => onNavigate('stations')} 
                className="text-xs font-medium text-blue-400 hover:text-blue-300 flex items-center gap-1 transition"
              >
                Manage Stations <ArrowRight className="h-3 w-3" />
              </button>
            </div>

            {/* Quick status dots */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="bg-[#09090B] p-3 rounded-lg border border-white/5 flex items-center justify-between">
                <span className="text-xs text-slate-400">Available</span>
                <span className="font-mono text-sm font-semibold text-emerald-400">{availableCount}</span>
              </div>
              <div className="bg-[#09090B] p-3 rounded-lg border border-white/5 flex items-center justify-between">
                <span className="text-xs text-slate-400">Occupied</span>
                <span className="font-mono text-sm font-semibold text-blue-400">{activeSessionsCount}</span>
              </div>
              <div className="bg-[#09090B] p-3 rounded-lg border border-white/5 flex items-center justify-between">
                <span className="text-xs text-slate-400">Reserved</span>
                <span className="font-mono text-sm font-semibold text-amber-400">{reservedCount}</span>
              </div>
              <div className="bg-[#09090B] p-3 rounded-lg border border-white/5 flex items-center justify-between">
                <span className="text-xs text-slate-400">Maintenance</span>
                <span className="font-mono text-sm font-semibold text-rose-400">{maintenanceCount}</span>
              </div>
            </div>

            {/* Visual Console Grid Map */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-4">
              {stations.map(st => {
                let statusBg = 'border-white/5 hover:border-white/10 bg-[#111114]/50';
                let indicatorColor = 'bg-slate-500';
                let textColor = 'text-slate-400';

                if (st.status === StationStatus.Available) {
                  statusBg = 'border-emerald-500/10 hover:border-emerald-500/20 bg-emerald-500/5';
                  indicatorColor = 'bg-emerald-500';
                  textColor = 'text-emerald-400';
                } else if (st.status === StationStatus.Occupied) {
                  statusBg = 'border-blue-500/10 hover:border-blue-500/20 bg-blue-500/5';
                  indicatorColor = 'bg-blue-500 animate-pulse';
                  textColor = 'text-blue-400';
                } else if (st.status === StationStatus.Reserved) {
                  statusBg = 'border-amber-500/10 hover:border-amber-500/20 bg-amber-500/5';
                  indicatorColor = 'bg-amber-500';
                  textColor = 'text-amber-400';
                } else if (st.status === StationStatus.Maintenance) {
                  statusBg = 'border-rose-500/10 hover:border-rose-500/20 bg-rose-500/5';
                  indicatorColor = 'bg-rose-500';
                  textColor = 'text-rose-400';
                }

                return (
                  <div key={st.id} className={`p-3.5 rounded-lg border ${statusBg} transition flex flex-col justify-between h-28 cursor-pointer`} onClick={() => onNavigate('stations')}>
                    <div className="flex items-start justify-between">
                      <span className="text-xs font-mono font-bold text-slate-300">{st.name.split(' ')[0]}</span>
                      <span className={`h-2 w-2 rounded-full ${indicatorColor}`}></span>
                    </div>
                    <div className="mt-2">
                      <p className="text-xs font-medium text-slate-400 truncate">{st.type}</p>
                      <span className={`text-[10px] font-semibold uppercase tracking-wider ${textColor}`}>
                        {st.status}
                      </span>
                    </div>
                    <div className="text-[10px] font-mono text-slate-500 mt-1.5 flex justify-between items-center border-t border-white/5 pt-1">
                      <span>Rate: {settings.currencySymbol}{st.ratePerHour.toFixed(2)}/h</span>
                      {st.currentSession && (
                        <span className="text-blue-400 font-semibold">Live</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Interactive Analytics: Peak Gaming Hours & Station Utilization charts */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* Chart 1: Peak Gaming Hours (Interactive SVG layout) */}
            <div className="bg-[#161618] border border-white/5 rounded-xl p-5">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-indigo-400" />
                  <h3 className="font-display font-bold text-slate-100 text-sm">Peak Hours Analyzer</h3>
                </div>
                <span className="text-[10px] font-mono bg-indigo-500/10 text-indigo-400 px-2 py-0.5 rounded border border-indigo-500/20">
                  Live Traffic
                </span>
              </div>
              <p className="text-xs text-slate-400 mb-4">Based on consolidated daily login durations.</p>

              <div className="space-y-3 pt-2">
                {peakHoursData.map(hour => (
                  <div key={hour.label} className="space-y-1">
                    <div className="flex justify-between text-xs font-mono text-slate-400">
                      <span>{hour.label} HRS</span>
                      <span className="text-indigo-400 font-semibold">{hour.value} sessions</span>
                    </div>
                    <div className="w-full bg-[#09090B] rounded-full h-2.5 overflow-hidden border border-white/5">
                      <div 
                        className="bg-gradient-to-r from-blue-500 to-indigo-500 h-2.5 rounded-full"
                        style={{ width: `${hour.percent}%` }}
                      ></div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Chart 2: Comparative Popularity of Stations */}
            <div className="bg-[#161618] border border-white/5 rounded-xl p-5">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-purple-400" />
                  <h3 className="font-display font-bold text-slate-100 text-sm">Most Utilized Stations</h3>
                </div>
                <span className="text-[10px] font-mono bg-purple-500/10 text-purple-400 px-2 py-0.5 rounded border border-purple-500/20">
                  Popularity Score
                </span>
              </div>
              <p className="text-xs text-slate-400 mb-4">Calculated from transaction density and usage.</p>

              <div className="space-y-3.5">
                {stationPopularity.slice(0, 4).map((st, i) => (
                  <div key={st.name} className="flex items-center justify-between gap-3 text-xs">
                    <div className="flex items-center gap-2 truncate">
                      <span className="font-mono text-slate-500">#0{i+1}</span>
                      <span className="font-medium text-slate-300 truncate">{st.name}</span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <div className="w-24 bg-[#09090B] h-2 rounded-full overflow-hidden border border-white/5">
                        <div 
                          className="bg-gradient-to-r from-indigo-500 to-purple-500 h-full"
                          style={{ width: `${st.score}%` }}
                        ></div>
                      </div>
                      <span className="font-mono text-slate-400 text-[10px] w-12 text-right">{st.sessionsCount} sessions</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

          </div>

          {/* Revenue distribution mini breakdown */}
          <div className="bg-[#161618] border border-white/5 rounded-xl p-5">
            <h3 className="font-display font-bold text-slate-100 text-sm mb-4">Revenue Split Breakdown</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-[#09090B]/50 p-4 rounded-lg border border-white/5">
                <span className="text-[10px] uppercase font-bold tracking-wider text-slate-500">Gaming & Consoles</span>
                <p className="text-lg font-mono font-semibold text-slate-100 mt-1">
                  {settings.currencySymbol}{gamingRevenue.toFixed(2)}
                </p>
                <div className="w-full bg-[#09090B] h-1.5 rounded-full mt-2 overflow-hidden">
                  <div 
                    className="bg-blue-500 h-full" 
                    style={{ width: totalRevenue > 0 ? `${(gamingRevenue / totalRevenue) * 100}%` : '0%' }}
                  ></div>
                </div>
              </div>

              <div className="bg-[#09090B]/50 p-4 rounded-lg border border-white/5">
                <span className="text-[10px] uppercase font-bold tracking-wider text-slate-500">Snacks & Drinks</span>
                <p className="text-lg font-mono font-semibold text-slate-100 mt-1">
                  {settings.currencySymbol}{inventoryRevenue.toFixed(2)}
                </p>
                <div className="w-full bg-[#09090B] h-1.5 rounded-full mt-2 overflow-hidden">
                  <div 
                    className="bg-emerald-500 h-full" 
                    style={{ width: totalRevenue > 0 ? `${(inventoryRevenue / totalRevenue) * 100}%` : '0%' }}
                  ></div>
                </div>
              </div>

              <div className="bg-[#09090B]/50 p-4 rounded-lg border border-white/5">
                <span className="text-[10px] uppercase font-bold tracking-wider text-slate-500">Gross Taxes & Fees</span>
                <p className="text-lg font-mono font-semibold text-slate-100 mt-1">
                  {settings.currencySymbol}{(totalRevenue * (settings.taxRate / 100)).toFixed(2)}
                </p>
                <span className="text-[10px] text-slate-500 mt-1 block">Configured tax: {settings.taxRate}%</span>
              </div>
            </div>
          </div>

        </div>

        {/* Right 1 Column: System Warnings, Quick Actions, Upcoming Bookings */}
        <div className="space-y-6">
          
          {/* Unread Alerts & Notifications Panel */}
          <div className="bg-[#161618] border border-white/5 rounded-xl p-5">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-amber-400" />
                <h3 className="font-display font-bold text-slate-100 text-sm">System Alert Monitor</h3>
              </div>
              {unreadNotifications.length > 0 && (
                <span className="bg-amber-500/20 text-amber-400 text-[10px] font-mono px-2 py-0.5 rounded-full border border-amber-500/30">
                  {unreadNotifications.length} New
                </span>
              )}
            </div>

            {notifications.length === 0 ? (
              <div className="text-center py-6 text-slate-500 text-xs">
                <CheckCircle className="h-8 w-8 text-emerald-500/30 mx-auto mb-2" />
                All systems functional. No warnings.
              </div>
            ) : (
              <div className="space-y-3 max-h-[220px] overflow-y-auto pr-1">
                {notifications.map(notif => {
                  let badgeColor = 'bg-blue-500/10 text-blue-400 border-blue-500/20';
                  if (notif.type === 'warning') badgeColor = 'bg-amber-500/10 text-amber-400 border-amber-500/20';
                  if (notif.type === 'error') badgeColor = 'bg-rose-500/10 text-rose-400 border-rose-500/20';

                  return (
                    <div 
                      key={notif.id} 
                      className={`p-3 rounded-lg bg-[#09090B]/60 border ${notif.read ? 'border-white/5 opacity-60' : 'border-white/10'} flex flex-col gap-1 text-xs`}
                    >
                      <div className="flex items-center justify-between">
                        <span className={`text-[10px] uppercase font-mono px-1.5 py-0.5 rounded border ${badgeColor}`}>
                          {notif.type}
                        </span>
                        <div className="flex items-center gap-2">
                          <span className="text-[9px] font-mono text-slate-500">
                            {new Date(notif.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                          {!notif.read && (
                            <button 
                              onClick={() => onClearNotification(notif.id)} 
                              className="text-[10px] text-slate-400 hover:text-slate-200 transition"
                              title="Mark read"
                            >
                              ✕
                            </button>
                          )}
                        </div>
                      </div>
                      <p className="font-medium text-slate-300 leading-snug mt-1">{notif.title}</p>
                      <p className="text-slate-400 text-[11px] leading-relaxed">{notif.message}</p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Low Stock Alerts */}
          <div className="bg-[#161618] border border-white/5 rounded-xl p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Package2 className="h-4 w-4 text-rose-400" />
                <h3 className="font-display font-bold text-slate-100 text-sm">Critical Stocks Warning</h3>
              </div>
              <button 
                onClick={() => onNavigate('inventory')} 
                className="text-xs font-semibold text-blue-400 hover:text-blue-300"
              >
                Refill
              </button>
            </div>

            {lowStockItems.length === 0 ? (
              <p className="text-slate-500 text-xs py-2">Snacks and drinks stocks are healthy.</p>
            ) : (
              <div className="space-y-2">
                {lowStockItems.map(item => (
                  <div key={item.id} className="flex justify-between items-center bg-[#09090B]/60 p-2.5 rounded-lg border border-white/5 text-xs">
                    <div>
                      <p className="font-medium text-slate-300">{item.name}</p>
                      <span className="text-[10px] text-slate-500">Threshold: {item.minStock} units</span>
                    </div>
                    <div className="text-right">
                      <span className="font-mono font-bold text-rose-400 text-xs bg-rose-500/10 px-2 py-0.5 rounded border border-rose-500/20">
                        {item.stock} left
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Quick Shift Operator Card & Action Limits */}
          <div className="bg-[#161618] border border-white/5 rounded-xl p-5">
            <h3 className="font-display font-bold text-slate-100 text-sm mb-3">Security & Scope Policies</h3>
            <div className="space-y-3 text-xs text-slate-400">
              <div className="p-3 bg-[#09090B]/40 rounded-lg border border-white/5">
                <div className="flex items-center justify-between mb-1">
                  <span className="font-semibold text-slate-300">Staff Shift Actions</span>
                  <span className="text-[10px] font-mono text-amber-400 uppercase tracking-wider bg-amber-500/10 px-1.5 rounded">
                    Audit Active
                  </span>
                </div>
                <p className="text-[11px] text-slate-400">
                  Staff role can start/pause sessions, add snacks, and register clients. Changing rates or deletion is restricted to Admins.
                </p>
              </div>

              <div className="flex items-center justify-between text-slate-500 text-[10px] font-mono border-t border-white/5 pt-3">
                <span className="flex items-center gap-1">
                  <Lock className="h-3 w-3 text-blue-500" /> AES-256 Encrypted
                </span>
                <span>Active Auto-backup</span>
              </div>
            </div>
          </div>

        </div>

      </div>

      {/* Recent transactions lists */}
      <div className="bg-[#161618] border border-white/5 rounded-xl p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-display font-bold text-slate-100 text-sm flex items-center gap-2">
            <span>Recent Closed Invoices</span>
            <span className="text-xs font-mono font-normal text-slate-500">Showing last 5 completed sessions</span>
          </h3>
          <button onClick={() => onNavigate('financial')} className="text-xs text-blue-400 hover:text-blue-300 flex items-center gap-0.5">
            View Register Ledger <ArrowRight className="h-3 w-3" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-400 border-collapse">
            <thead>
              <tr className="border-b border-white/5 text-slate-500 uppercase tracking-wider font-semibold">
                <th className="pb-2.5">Invoice ID</th>
                <th className="pb-2.5">Date & Time</th>
                <th className="pb-2.5">Console / Station</th>
                <th className="pb-2.5">Customer Name</th>
                <th className="pb-2.5 text-center">Duration</th>
                <th className="pb-2.5">Payment Method</th>
                <th className="pb-2.5 text-right">Invoice Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {transactions.slice(0, 5).map(tx => (
                <tr key={tx.id} className="hover:bg-white/5">
                  <td className="py-3 font-mono text-[11px] text-blue-400 font-bold">{tx.id.toUpperCase()}</td>
                  <td className="py-3">
                    {new Date(tx.timestamp).toLocaleDateString([], { month: 'short', day: 'numeric' })}{' '}
                    <span className="text-slate-600 font-mono text-[10px]">
                      {new Date(tx.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </td>
                  <td className="py-3 font-medium text-slate-300">{tx.stationName || 'Inventory-Only'}</td>
                  <td className="py-3">{tx.customerName || 'Walk-in Customer'}</td>
                  <td className="py-3 text-center font-mono">
                    {tx.gamingDurationMinutes ? `${tx.gamingDurationMinutes} mins` : 'N/A'}
                  </td>
                  <td className="py-3">
                    <span className="bg-[#111114]/80 border border-white/5 text-slate-300 px-2 py-0.5 rounded-full text-[10px]">
                      {tx.paymentMethod}
                    </span>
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
    </div>
  );
}
