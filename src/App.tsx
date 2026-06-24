import React, { useState, useEffect } from 'react';
import { 
  Tv, 
  Gamepad2, 
  Users, 
  Calendar, 
  Package, 
  Clock, 
  DollarSign, 
  Activity, 
  Settings, 
  Minimize2, 
  Square, 
  X, 
  Power, 
  Database,
  ArrowRight,
  ShieldCheck,
  Smartphone,
  User,
  LogOut,
  Moon,
  Sun
} from 'lucide-react';

// Import Types
import { 
  Station, 
  Customer, 
  Reservation, 
  InventoryItem, 
  Employee, 
  EmployeeRole,
  Transaction, 
  ActivityLog, 
  SystemNotification, 
  SystemSettings 
} from './types';

// Import Initial Mock Datasets
import { 
  initialStations, 
  initialCustomers, 
  initialReservations, 
  initialInventory, 
  initialEmployees, 
  initialTransactions, 
  initialNotifications, 
  initialActivityLogs, 
  initialSettings,
  demoStations,
  demoCustomers,
  demoReservations,
  demoInventory,
  demoEmployees
} from './initialData';

// Import Modular Tab Views
import DashboardView from './components/DashboardView';
import StationsView from './components/StationsView';
import CustomersView from './components/CustomersView';
import InventoryView from './components/InventoryView';
import EmployeesView from './components/EmployeesView';
import FinancialView from './components/FinancialView';
import SettingsView from './components/SettingsView';

export default function App() {
  // --- ONE-TIME FORCED CLEAN RESET TO PURGE PREVIOUS HARDCODED DEFAULT DATA ---
  if (localStorage.getItem('ps_clean_v4_reset') !== 'true') {
    localStorage.removeItem('ps_stations');
    localStorage.removeItem('ps_customers');
    localStorage.removeItem('ps_reservations');
    localStorage.removeItem('ps_inventory');
    localStorage.removeItem('ps_employees');
    localStorage.removeItem('ps_transactions');
    localStorage.removeItem('ps_notifications');
    localStorage.removeItem('ps_activity_logs');
    localStorage.removeItem('ps_expenses');
    localStorage.removeItem('ps_settings');
    localStorage.setItem('ps_clean_v4_reset', 'true');
  }

  // --- LOCALSTORAGE PERSISTENT STATES ---
  
  const [stations, setStations] = useState<Station[]>(() => {
    const saved = localStorage.getItem('ps_stations');
    return saved ? JSON.parse(saved) : initialStations;
  });

  const [customers, setCustomers] = useState<Customer[]>(() => {
    const saved = localStorage.getItem('ps_customers');
    return saved ? JSON.parse(saved) : initialCustomers;
  });

  const [reservations, setReservations] = useState<Reservation[]>(() => {
    const saved = localStorage.getItem('ps_reservations');
    return saved ? JSON.parse(saved) : initialReservations;
  });

  const [inventory, setInventory] = useState<InventoryItem[]>(() => {
    const saved = localStorage.getItem('ps_inventory');
    return saved ? JSON.parse(saved) : initialInventory;
  });

  const [employees, setEmployees] = useState<Employee[]>(() => {
    const saved = localStorage.getItem('ps_employees');
    return saved ? JSON.parse(saved) : initialEmployees;
  });

  const [transactions, setTransactions] = useState<Transaction[]>(() => {
    const saved = localStorage.getItem('ps_transactions');
    return saved ? JSON.parse(saved) : initialTransactions;
  });

  const [notifications, setNotifications] = useState<SystemNotification[]>(() => {
    const saved = localStorage.getItem('ps_notifications');
    return saved ? JSON.parse(saved) : initialNotifications;
  });

  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>(() => {
    const saved = localStorage.getItem('ps_activity_logs');
    return saved ? JSON.parse(saved) : initialActivityLogs;
  });

  const [settings, setSettings] = useState<SystemSettings>(() => {
    const saved = localStorage.getItem('ps_settings');
    return saved ? JSON.parse(saved) : initialSettings;
  });

  // --- GENERAL WINDOW STATE ---
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [currentUser, setCurrentUser] = useState<Employee>(() => initialEmployees[0]); // Start with James Rider (Admin)
  const [systemTime, setSystemTime] = useState(new Date());
  
  // Custom Close Confirmation Dialog modal
  const [showExitConfirm, setShowExitConfirm] = useState(false);

  // Sync to localStorage on state alterations
  useEffect(() => { localStorage.setItem('ps_stations', JSON.stringify(stations)); }, [stations]);
  useEffect(() => { localStorage.setItem('ps_customers', JSON.stringify(customers)); }, [customers]);
  useEffect(() => { localStorage.setItem('ps_reservations', JSON.stringify(reservations)); }, [reservations]);
  useEffect(() => { localStorage.setItem('ps_inventory', JSON.stringify(inventory)); }, [inventory]);
  useEffect(() => { localStorage.setItem('ps_employees', JSON.stringify(employees)); }, [employees]);
  useEffect(() => { localStorage.setItem('ps_transactions', JSON.stringify(transactions)); }, [transactions]);
  useEffect(() => { localStorage.setItem('ps_notifications', JSON.stringify(notifications)); }, [notifications]);
  useEffect(() => { localStorage.setItem('ps_activity_logs', JSON.stringify(activityLogs)); }, [activityLogs]);
  useEffect(() => { localStorage.setItem('ps_settings', JSON.stringify(settings)); }, [settings]);

  // Clock updating loop
  useEffect(() => {
    const interval = setInterval(() => {
      setSystemTime(new Date());
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  // --- SHARED ACTIONS ---

  const handleAddActivityLog = (
    action: string, 
    category: 'System' | 'Billing' | 'Stations' | 'Inventory' | 'Employees', 
    type: 'info' | 'warning' | 'security'
  ) => {
    const newLog: ActivityLog = {
      id: `log_${Date.now()}`,
      timestamp: new Date().toISOString(),
      actor: currentUser.name,
      role: currentUser.role,
      action,
      category,
      type
    };
    setActivityLogs(prev => [newLog, ...prev]);
  };

  const handleTriggerNotification = (
    title: string, 
    message: string, 
    type: 'info' | 'warning' | 'error' | 'success'
  ) => {
    const newNotif: SystemNotification = {
      id: `notif_${Date.now()}`,
      title,
      message,
      type,
      timestamp: new Date().toISOString(),
      read: false
    };
    setNotifications(prev => [newNotif, ...prev]);
  };

  const handleClearNotification = (id: string) => {
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
  };

  const handleClearDatabaseLogs = () => {
    setActivityLogs([]);
  };

  const handleWipeDatabase = () => {
    setStations([]);
    setCustomers([]);
    setReservations([]);
    setInventory([]);
    setTransactions([]);
    setNotifications([]);
    const defaultEmployees = [
      {
        id: "emp_1",
        name: "Lounge Administrator",
        role: EmployeeRole.Admin,
        phone: "",
        status: "Active" as const,
        attendanceCount: 1,
        rating: 5.0,
        shift: "All-Day Access"
      }
    ];
    setEmployees(defaultEmployees);
    setCurrentUser(defaultEmployees[0]);
    setActivityLogs([
      {
        id: `log_${Date.now()}`,
        timestamp: new Date().toISOString(),
        actor: "Lounge Administrator",
        role: "Administrator",
        action: "Database completely wiped. Currency configured to Birr.",
        category: "System",
        type: "warning"
      }
    ]);
    setSettings(initialSettings);
    handleTriggerNotification("Database Wiped", "All local data has been purged successfully.", "success");
  };

  const handleLoadDemoPresets = () => {
    setStations(demoStations);
    setCustomers(demoCustomers);
    setReservations(demoReservations);
    setInventory(demoInventory);
    setEmployees(demoEmployees);
    setTransactions([]);
    setNotifications([]);
    setActivityLogs([
      {
        id: `log_${Date.now()}`,
        timestamp: new Date().toISOString(),
        actor: "System",
        role: "Automated System",
        action: "Lounge Demo Presets successfully loaded into system registry.",
        category: "System",
        type: "info"
      }
    ]);
    setCurrentUser(demoEmployees[0]);
    handleTriggerNotification("Presets Loaded", "Lounge simulation preset database loaded successfully.", "success");
  };

  const formatDuration = (seconds: number): string => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    if (h > 0) return `${h}h ${m}m`;
    return `${m}m`;
  };

  // Switch operator shifts safely
  const handleSwitchOperator = (userId: string) => {
    const targeted = employees.find(e => e.id === userId);
    if (targeted) {
      setCurrentUser(targeted);
      handleAddActivityLog(`Shift changed: Active Operator logged as ${targeted.name}`, 'System', 'security');
      handleTriggerNotification("Shift Activated", `You are now logged as ${targeted.name} (${targeted.role}).`, "info");
    }
  };

  return (
    <div className={`min-h-screen bg-[#09090B] flex flex-col p-2 sm:p-4 text-slate-200 ${settings.isLightTheme ? 'light-scheme' : ''}`}>
      
      {/* High-Fidelity Windows .EXE Desktop Shell Frame */}
      <div className="flex-1 max-w-[1550px] w-full mx-auto bg-[#09090B] border border-white/5 rounded-xl shadow-2xl flex flex-col overflow-hidden">
        
        {/* WINDOW TITLEBAR */}
        <div className="bg-[#111114] px-4 py-2.5 flex items-center justify-between border-b border-white/5 select-none">
          <div className="flex items-center gap-2">
            {/* PlayStation iconic colors vector */}
            <div className="flex gap-1">
              <span className="h-2 w-2 rounded-full bg-blue-500"></span>
              <span className="h-2 w-2 rounded-full bg-rose-500"></span>
              <span className="h-2 w-2 rounded-full bg-emerald-500"></span>
              <span className="h-2 w-2 rounded-full bg-amber-500"></span>
            </div>
            <h1 className="text-[11px] font-mono font-bold tracking-wider text-slate-400 flex items-center gap-1.5 uppercase">
              🎮 PS_CONTROL_DESK_ADMIN.EXE
              <span className="text-slate-600">|</span>
              <span className="text-blue-500 font-sans font-bold">RETROSPHERE CO.</span>
            </h1>
          </div>

          {/* Windows Window Controls */}
          <div className="flex items-center gap-3">
            <button 
              onClick={() => alert("Application minimized to taskbar system tray.")}
              className="text-slate-500 hover:text-slate-300 transition"
              title="Minimize"
            >
              <Minimize2 className="h-3.5 w-3.5" />
            </button>
            <button 
              onClick={() => alert("Simulation already optimized for browser sizing.")}
              className="text-slate-500 hover:text-slate-300 transition"
              title="Maximize"
            >
              <Square className="h-3 w-3" />
            </button>
            <button 
              onClick={() => setShowExitConfirm(true)}
              className="text-slate-500 hover:text-rose-400 transition"
              title="Shutdown"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* SUB-HEADER: System status, Shift switch, Clock */}
        <div className="bg-[#0C0C0E]/80 border-b border-white/5 px-5 py-3 flex flex-col sm:flex-row items-center justify-between gap-4">
          {/* Active Operator Shift Selector */}
          <div className="flex items-center gap-3 bg-[#111114] p-1.5 rounded-lg border border-white/5 w-full sm:w-auto">
            <div className="bg-[#161618] p-2 rounded-md border border-white/5 shrink-0">
              <User className="h-4 w-4 text-purple-400" />
            </div>
            <div className="flex-1 sm:flex-initial">
              <span className="text-[9px] uppercase font-bold tracking-wider text-slate-500 block">Operator Shift</span>
              <select
                className="bg-transparent border-none text-xs font-semibold text-slate-200 focus:outline-none pr-3 cursor-pointer"
                value={currentUser.id}
                onChange={e => handleSwitchOperator(e.target.value)}
              >
                {employees.map(emp => (
                  <option key={emp.id} value={emp.id} className="bg-[#111114] text-slate-200">
                    {emp.name} ({emp.role})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Center: System Clock */}
          <div className="flex items-center gap-6 font-mono text-xs text-slate-400 shrink-0">
            <div className="text-right">
              <span className="text-slate-500 text-[10px] uppercase block tracking-wider font-semibold font-sans">Active Date</span>
              <span className="font-bold text-slate-300">
                {systemTime.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}
              </span>
            </div>
            <div className="h-6 w-[1px] bg-white/5"></div>
            <div>
              <span className="text-slate-500 text-[10px] uppercase block tracking-wider font-semibold font-sans">Control Clock</span>
              <span className="text-blue-400 font-bold tracking-widest text-sm">
                {systemTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
              </span>
            </div>
          </div>
        </div>

        {/* CORE INTERFACE COMPARTMENT */}
        <div className="flex-1 flex flex-col lg:flex-row min-h-[600px] overflow-hidden">
          
          {/* LEFT COLUMN: NAVIGATION SIDEBAR */}
          <nav className="w-full lg:w-64 bg-[#111114] border-r border-white/5 p-4 flex flex-col justify-between shrink-0">
            <div className="space-y-5">
              
              <div className="px-2.5">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-2.5">Lounge Management</span>
                <div className="space-y-1">
                  
                  {/* Tab: Dashboard */}
                  <button
                    onClick={() => setActiveTab('dashboard')}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                      activeTab === 'dashboard' 
                        ? 'bg-blue-600/10 text-blue-400 border-blue-500/20 font-bold shadow-[0_0_15px_rgba(59,130,246,0.05)]' 
                        : 'text-slate-400 hover:bg-white/5 hover:text-slate-200 border-transparent'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <Tv className="h-4 w-4" />
                      <span>Console Hub Overview</span>
                    </div>
                    {notifications.filter(n => !n.read).length > 0 && (
                      <span className="h-2 w-2 rounded-full bg-rose-500 animate-pulse"></span>
                    )}
                  </button>

                  {/* Tab: Stations Grid */}
                  <button
                    onClick={() => setActiveTab('stations')}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                      activeTab === 'stations' 
                        ? 'bg-blue-600/10 text-blue-400 border-blue-500/20 font-bold shadow-[0_0_15px_rgba(59,130,246,0.05)]' 
                        : 'text-slate-400 hover:bg-white/5 hover:text-slate-200 border-transparent'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <Gamepad2 className="h-4 w-4" />
                      <span>Gaming Station Grid</span>
                    </div>
                    <span className="text-[10px] font-mono bg-blue-500/10 text-blue-400 px-2 py-0.5 rounded-full border border-blue-500/20 font-bold">
                      {stations.filter(s => s.status === 'Occupied').length} live
                    </span>
                  </button>

                  {/* Tab: Customers */}
                  <button
                    onClick={() => setActiveTab('customers')}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                      activeTab === 'customers' 
                        ? 'bg-blue-600/10 text-blue-400 border-blue-500/20 font-bold shadow-[0_0_15px_rgba(59,130,246,0.05)]' 
                        : 'text-slate-400 hover:bg-white/5 hover:text-slate-200 border-transparent'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <Users className="h-4 w-4" />
                      <span>Customer Directory</span>
                    </div>
                    <span className="text-[10px] font-mono text-slate-500 font-bold">{customers.length}</span>
                  </button>



                </div>
              </div>

              <div className="px-2.5">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-2.5">Canteen & Assets</span>
                <div className="space-y-1">
                  
                  {/* Tab: Inventory */}
                  <button
                    onClick={() => setActiveTab('inventory')}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                      activeTab === 'inventory' 
                        ? 'bg-blue-600/10 text-blue-400 border-blue-500/20 font-bold shadow-[0_0_15px_rgba(59,130,246,0.05)]' 
                        : 'text-slate-400 hover:bg-white/5 hover:text-slate-200 border-transparent'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <Package className="h-4 w-4" />
                      <span>Snack & Bar Stock</span>
                    </div>
                    {inventory.filter(i => i.stock <= i.minStock).length > 0 && (
                      <span className="text-[9px] font-mono font-bold bg-rose-500/15 text-rose-400 px-1.5 rounded border border-rose-500/35">Alert</span>
                    )}
                  </button>

                  {/* Tab: Employees */}
                  <button
                    onClick={() => setActiveTab('employees')}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                      activeTab === 'employees' 
                        ? 'bg-blue-600/10 text-blue-400 border-blue-500/20 font-bold shadow-[0_0_15px_rgba(59,130,246,0.05)]' 
                        : 'text-slate-400 hover:bg-white/5 hover:text-slate-200 border-transparent'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <Clock className="h-4 w-4" />
                      <span>Roster & Shift Schedules</span>
                    </div>
                  </button>

                </div>
              </div>

              <div className="px-2.5">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-2.5">Finance & Logs</span>
                <div className="space-y-1">
                  
                  {/* Tab: Financial Ledger */}
                  <button
                    onClick={() => setActiveTab('financial')}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                      activeTab === 'financial' 
                        ? 'bg-blue-600/10 text-blue-400 border-blue-500/20 font-bold shadow-[0_0_15px_rgba(59,130,246,0.05)]' 
                        : 'text-slate-400 hover:bg-white/5 hover:text-slate-200 border-transparent'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <DollarSign className="h-4 w-4" />
                      <span>Financial Ledger Cash</span>
                    </div>
                  </button>

                  {/* Tab: System Logs */}
                  <button
                    onClick={() => setActiveTab('logs')}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                      activeTab === 'logs' 
                        ? 'bg-blue-600/10 text-blue-400 border-blue-500/20 font-bold shadow-[0_0_15px_rgba(59,130,246,0.05)]' 
                        : 'text-slate-400 hover:bg-white/5 hover:text-slate-200 border-transparent'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <Activity className="h-4 w-4" />
                      <span>System Audit Trail</span>
                    </div>
                    <span className="text-[10px] font-mono text-slate-600">{activityLogs.length} logs</span>
                  </button>

                  {/* Tab: Settings */}
                  <button
                    onClick={() => setActiveTab('settings')}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                      activeTab === 'settings' 
                        ? 'bg-blue-600/10 text-blue-400 border-blue-500/20 font-bold shadow-[0_0_15px_rgba(59,130,246,0.05)]' 
                        : 'text-slate-400 hover:bg-white/5 hover:text-slate-200 border-transparent'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <Settings className="h-4 w-4" />
                      <span>Control Margins Settings</span>
                    </div>
                  </button>

                </div>
              </div>

            </div>

            {/* PlayStation aesthetic footer panel */}
            <div className="mt-8 border-t border-white/5 pt-4 px-2 text-[10px] text-slate-500 leading-relaxed font-mono hidden lg:block">
              <p className="flex justify-between">
                <span>DATABASE STATUS:</span> <span className="text-emerald-400 font-bold">ONLINE</span>
              </p>
              <p className="flex justify-between mt-1">
                <span>AES-XTS ACCEL:</span> <span className="text-blue-500 font-bold">ACTIVE</span>
              </p>
              <p className="flex justify-between mt-1">
                <span>RECON BACKUP:</span> <span className="text-slate-400 font-bold">OK (12H)</span>
              </p>
            </div>
          </nav>

          {/* RIGHT COLUMN: MAIN INTERACTIVE VIEW STAGE */}
          <main className="flex-1 bg-[#09090B] p-4 sm:p-6 overflow-y-auto max-h-[calc(100vh-140px)]">
            
            {/* CONDITIONAL SUB-TAB MOUNT ROUTER */}
            {activeTab === 'dashboard' && (
              <DashboardView
                stations={stations}
                customers={customers}
                reservations={reservations}
                inventory={inventory}
                transactions={transactions}
                notifications={notifications}
                settings={settings}
                currentUserRole={currentUser.role}
                onNavigate={(tab) => setActiveTab(tab)}
                onClearNotification={handleClearNotification}
                formatDuration={formatDuration}
              />
            )}

            {activeTab === 'stations' && (
              <StationsView
                stations={stations}
                customers={customers}
                inventory={inventory}
                settings={settings}
                currentUserRole={currentUser.role}
                onUpdateStations={setStations}
                onAddTransaction={(tx) => setTransactions(prev => [tx, ...prev])}
                onAddActivityLog={handleAddActivityLog}
                onTriggerNotification={handleTriggerNotification}
              />
            )}

            {activeTab === 'customers' && (
              <CustomersView
                customers={customers}
                onUpdateCustomers={setCustomers}
                onAddActivityLog={handleAddActivityLog}
                onTriggerNotification={handleTriggerNotification}
                currentUserRole={currentUser.role}
              />
            )}



            {activeTab === 'inventory' && (
              <InventoryView
                inventory={inventory}
                settings={settings}
                currentUserRole={currentUser.role}
                onUpdateInventory={setInventory}
                onAddActivityLog={handleAddActivityLog}
                onTriggerNotification={handleTriggerNotification}
              />
            )}

            {activeTab === 'employees' && (
              <EmployeesView
                employees={employees}
                currentUserRole={currentUser.role}
                onUpdateEmployees={setEmployees}
                onAddActivityLog={handleAddActivityLog}
                onTriggerNotification={handleTriggerNotification}
              />
            )}

            {activeTab === 'financial' && (
              <FinancialView
                transactions={transactions}
                settings={settings}
                currentUserRole={currentUser.role}
                onAddActivityLog={handleAddActivityLog}
                onTriggerNotification={handleTriggerNotification}
              />
            )}

            {activeTab === 'settings' && (
              <SettingsView
                settings={settings}
                currentUserRole={currentUser.role}
                onUpdateSettings={setSettings}
                onAddActivityLog={handleAddActivityLog}
                onTriggerNotification={handleTriggerNotification}
                onClearDatabaseLogs={handleClearDatabaseLogs}
                onWipeDatabase={handleWipeDatabase}
                onLoadDemoPresets={handleLoadDemoPresets}
              />
            )}

            {/* TAB: System activity audit logs */}
            {activeTab === 'logs' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="font-display font-bold text-xl text-slate-100 flex items-center gap-2">
                      <Activity className="h-5 w-5 text-indigo-400" />
                      Unalterable System Activity Logs
                    </h2>
                    <p className="text-slate-400 text-xs mt-1">
                      A complete, sequential audit trail of security clearances, checkout payment closures, and telemetry modifications.
                    </p>
                  </div>
                  {currentUser.role === 'Administrator' && (
                    <button
                      onClick={handleClearDatabaseLogs}
                      className="px-3.5 py-1.5 border border-rose-500/25 text-rose-400 bg-rose-500/10 hover:bg-rose-500/20 rounded-lg text-xs font-semibold transition cursor-pointer"
                    >
                      Clear Audit Memory
                    </button>
                  )}
                </div>

                <div className="bg-[#161618] border border-white/5 rounded-xl p-5">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs text-slate-400 border-collapse">
                      <thead>
                        <tr className="border-b border-white/5 text-slate-500 uppercase font-semibold pb-3">
                          <th className="pb-3">Timestamp Clock</th>
                          <th className="pb-3">Executing Actor</th>
                          <th className="pb-3">System Scope</th>
                          <th className="pb-3">Logged Operation details</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5 font-mono text-[11px]">
                        {activityLogs.length === 0 ? (
                          <tr>
                            <td colSpan={4} className="py-8 text-center text-slate-500 italic font-sans text-xs">
                              Audit registry is clean. No logged operations in active session memory.
                            </td>
                          </tr>
                        ) : (
                          activityLogs.map(log => {
                            let logBadge = 'text-blue-400 bg-blue-500/10 border-blue-500/20 border';
                            if (log.type === 'warning') logBadge = 'text-amber-400 bg-amber-500/10 border-amber-500/20 border font-bold';
                            if (log.type === 'security') logBadge = 'text-rose-400 bg-rose-500/10 border-rose-500/20 border font-bold animate-pulse';

                            return (
                              <tr key={log.id} className="hover:bg-white/5">
                                <td className="py-3 text-slate-500">
                                  {new Date(log.timestamp).toLocaleDateString()}{' '}
                                  <span className="text-slate-400 font-bold">
                                    {new Date(log.timestamp).toLocaleTimeString()}
                                  </span>
                                </td>
                                <td className="py-3">
                                  <span className="font-bold text-slate-200">{log.actor}</span>{' '}
                                  <span className="text-slate-500 text-[10px]">({log.role})</span>
                                </td>
                                <td className="py-3">
                                  <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded border border-white/5 bg-[#09090B] text-slate-400">
                                    {log.category}
                                  </span>
                                </td>
                                <td className="py-3">
                                  <span className="text-slate-300 font-semibold">{log.action}</span>
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

          </main>
        </div>

      </div>

      {/* --- MODAL: WINDOW CLOSE SAFE SHUTDOWN SIMULATION --- */}
      {showExitConfirm && (
        <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-[#161618] border border-rose-900/30 w-full max-w-sm rounded-xl shadow-2xl p-6 text-center space-y-5 animate-in fade-in zoom-in-95 duration-150">
            <div className="h-12 w-12 rounded-full bg-rose-500/10 border border-rose-500/20 flex items-center justify-center mx-auto">
              <Power className="h-6 w-6 text-rose-500 animate-pulse" />
            </div>

            <div>
              <h3 className="font-display font-bold text-slate-100 text-sm">Disengage PlayStation Control Desk?</h3>
              <p className="text-slate-400 text-xs mt-1.5 leading-relaxed">
                Confirming shutdown will power down the telemetry listeners. Do you wish to backup active stations state to LocalStorage before shutdown?
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <button
                onClick={() => setShowExitConfirm(false)}
                className="py-2.5 bg-[#111114] hover:bg-white/5 text-slate-300 rounded-lg font-semibold border border-white/5 transition"
              >
                Go Back
              </button>
              <button
                onClick={() => {
                  setShowExitConfirm(false);
                  alert("Safe shutdown complete. Telemetry disengaged. You may close this tab.");
                }}
                className="py-2.5 bg-rose-600 hover:bg-rose-500 text-white rounded-lg font-bold transition"
              >
                Save & Disengage
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
