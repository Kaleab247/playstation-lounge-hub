import React, { useState } from 'react';
import { 
  Users, 
  Clock, 
  Award, 
  Plus, 
  X, 
  Briefcase, 
  CheckCircle, 
  Trash2, 
  ShieldAlert,
  PhoneCall
} from 'lucide-react';
import { Employee, EmployeeRole } from '../types';

interface EmployeesViewProps {
  employees: Employee[];
  currentUserRole: string;
  onUpdateEmployees: (updated: Employee[]) => void;
  onAddActivityLog: (action: string, category: 'System' | 'Billing' | 'Stations' | 'Inventory' | 'Employees', type: 'info' | 'warning' | 'security') => void;
  onTriggerNotification: (title: string, msg: string, type: 'info' | 'warning' | 'error' | 'success') => void;
}

export default function EmployeesView({
  employees,
  currentUserRole,
  onUpdateEmployees,
  onAddActivityLog,
  onTriggerNotification
}: EmployeesViewProps) {
  // --- STATE ---
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [empName, setEmpName] = useState('');
  const [empRole, setEmpRole] = useState<EmployeeRole>(EmployeeRole.Staff);
  const [empPhone, setEmpPhone] = useState('');
  const [empShift, setEmpShift] = useState('08:00 AM - 04:00 PM');

  // --- ACTIONS ---

  const handleAddEmployee = (e: React.FormEvent) => {
    e.preventDefault();
    if (!empName.trim() || !empPhone.trim()) return;

    if (currentUserRole !== 'Administrator') {
      onTriggerNotification("Unauthorised Action", "Only Administrators can hire or configure employee cards.", "error");
      return;
    }

    const newEmp: Employee = {
      id: `emp_${Date.now()}`,
      name: empName,
      role: empRole,
      phone: empPhone,
      status: 'Off-duty',
      attendanceCount: 0,
      rating: 5.0,
      shift: empShift
    };

    onUpdateEmployees([...employees, newEmp]);
    onAddActivityLog(`Enrolled new employee profile: ${empName} as ${empRole}`, 'Employees', 'info');
    onTriggerNotification("Employee Added", `${empName} configured under ${empRole} role.`, "success");

    // Reset
    setEmpName('');
    setEmpPhone('');
    setEmpRole(EmployeeRole.Staff);
    setIsAddOpen(false);
  };

  const handleToggleDutyStatus = (empId: string, currentStatus: string) => {
    const nextStatus = currentStatus === 'Active' ? 'Off-duty' : 'Active';
    
    const updated = employees.map(emp => {
      if (emp.id === empId) {
        let count = emp.attendanceCount;
        if (nextStatus === 'Active') {
          count += 1; // register attendance
        }
        return {
          ...emp,
          status: nextStatus as any,
          attendanceCount: count
        };
      }
      return emp;
    });

    onUpdateEmployees(updated);
    
    const targeted = employees.find(e => e.id === empId);
    if (targeted) {
      onAddActivityLog(`Toggled duty status for ${targeted.name} to ${nextStatus}`, 'Employees', 'info');
      onTriggerNotification("Shift Attendance", `${targeted.name} is now marked ${nextStatus}.`, "info");
    }
  };

  const handleRemoveEmployee = (empId: string, name: string) => {
    if (currentUserRole !== 'Administrator') {
      onTriggerNotification("Unauthorised Action", "Only Administrators are allowed to terminate profiles.", "error");
      return;
    }

    if (window.confirm(`Are you sure you want to permanently remove ${name} from the staff directories?`)) {
      const filtered = employees.filter(e => e.id !== empId);
      onUpdateEmployees(filtered);
      onAddActivityLog(`Terminated employee profile: ${name}`, 'Employees', 'warning');
      onTriggerNotification("Profile Purged", `${name} removed from roster system.`, "warning");
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="font-display font-bold text-xl text-slate-100 flex items-center gap-2">
            <Users className="h-5 w-5 text-purple-500" />
            Lounge Employee Roster & Timekeeping
          </h2>
          <p className="text-slate-400 text-xs mt-1">
            Track shifts, record attendance timesheets, review host feedback ratings, and manage security clearance roles.
          </p>
        </div>
        <div>
          {currentUserRole === 'Administrator' ? (
            <button
              onClick={() => setIsAddOpen(true)}
              className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-lg text-xs font-semibold flex items-center gap-2 shadow-lg shadow-purple-950/30 transition cursor-pointer"
            >
              <Plus className="h-4 w-4" /> Enroll Employee Card
            </button>
          ) : (
            <span className="text-[10px] font-mono bg-slate-900 border border-slate-800 text-slate-500 p-2 rounded-lg flex items-center gap-1.5 select-none">
              <ShieldAlert className="h-3 w-3" /> Enrollments restricted to Administrators
            </span>
          )}
        </div>
      </div>

      {/* Roster Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {employees.map(emp => {
          const isActive = emp.status === 'Active';
          let statusBadge = "border-slate-800 bg-slate-950 text-slate-500";
          if (isActive) statusBadge = "border-emerald-500/20 bg-emerald-500/10 text-emerald-400 font-bold animate-pulse";

          return (
            <div key={emp.id} className="bg-[#161618] border border-white/5 rounded-xl p-5 hover:border-white/10 transition flex flex-col justify-between h-[250px]">
              <div>
                <div className="flex justify-between items-start">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-[#09090B] border border-white/5 flex items-center justify-center font-bold text-purple-400 text-sm">
                      {emp.name.split(' ').map(n => n[0]).join('')}
                    </div>
                    <div>
                      <h3 className="font-display font-bold text-slate-100 text-sm tracking-tight">{emp.name}</h3>
                      <span className="text-[10px] text-slate-500 font-mono">STAFF CARD: {emp.id.toUpperCase()}</span>
                    </div>
                  </div>
                  
                  <span className={`text-[9px] uppercase px-2 py-0.5 rounded border ${statusBadge}`}>
                    {emp.status}
                  </span>
                </div>

                <div className="h-[1px] bg-white/5 my-4"></div>

                {/* Details list */}
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-500">System Permission:</span>
                    <span className="font-semibold text-slate-300 flex items-center gap-1.5">
                      <Briefcase className="h-3.5 w-3.5 text-purple-500/70" /> {emp.role}
                    </span>
                  </div>

                  <div className="flex justify-between">
                    <span className="text-slate-500">Assigned Shift:</span>
                    <span className="font-mono text-slate-400 flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 text-slate-600" /> {emp.shift}
                    </span>
                  </div>

                  <div className="flex justify-between">
                    <span className="text-slate-500">Contact Line:</span>
                    <span className="font-mono text-slate-400 flex items-center gap-1.5">
                      <PhoneCall className="h-3.5 w-3.5 text-slate-600" /> {emp.phone}
                    </span>
                  </div>

                  <div className="flex justify-between">
                    <span className="text-slate-500">Historic Roster Score:</span>
                    <span className="font-bold text-amber-400 flex items-center gap-1">
                      <Award className="h-3.5 w-3.5 text-amber-500" /> {emp.rating.toFixed(1)} / 5.0
                    </span>
                  </div>
                </div>
              </div>

              {/* Roster Controls */}
              <div className="border-t border-white/5 pt-4 mt-4 flex items-center justify-between">
                <span className="text-[10px] text-slate-500 font-mono">
                  Attendance: <span className="font-bold text-slate-300">{emp.attendanceCount} shifts</span>
                </span>

                <div className="flex gap-2">
                  <button
                    onClick={() => handleToggleDutyStatus(emp.id, emp.status)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition cursor-pointer ${
                      isActive 
                        ? 'bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border-rose-500/20' 
                        : 'bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border-emerald-500/20'
                    }`}
                  >
                    {isActive ? "Clock Out" : "Clock In"}
                  </button>
                  {currentUserRole === 'Administrator' && (
                    <button
                      onClick={() => handleRemoveEmployee(emp.id, emp.name)}
                      className="p-1.5 text-slate-500 hover:text-rose-400 border border-white/5 hover:border-rose-500/30 rounded-lg transition"
                      title="Decommission Staff Card"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* --- MODAL: ENROLL NEW EMPLOYEE --- */}
      {isAddOpen && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#161618] border border-white/5 w-full max-w-md rounded-xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="p-5 border-b border-white/5 flex items-center justify-between">
              <h3 className="font-display font-bold text-slate-100 text-sm">Enroll Lounge Employee Card</h3>
              <button onClick={() => setIsAddOpen(false)} className="text-slate-400 hover:text-slate-200">
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleAddEmployee} className="p-5 space-y-4">
              <div>
                <label className="text-xs text-slate-400 font-semibold block mb-1">Employee Full Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Donald Pink"
                  className="w-full bg-[#09090B] border border-white/5 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-purple-500"
                  value={empName}
                  onChange={e => setEmpName(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-slate-400 font-semibold block mb-1">Assigned Security Role</label>
                  <select
                    className="w-full bg-[#09090B] border border-white/5 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-purple-500"
                    value={empRole}
                    onChange={e => setEmpRole(e.target.value as any)}
                  >
                    <option value={EmployeeRole.Staff}>{EmployeeRole.Staff}</option>
                    <option value={EmployeeRole.Manager}>{EmployeeRole.Manager}</option>
                    <option value={EmployeeRole.Admin}>{EmployeeRole.Admin}</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs text-slate-400 font-semibold block mb-1">Mobile Hotline Phone</label>
                  <input
                    type="tel"
                    required
                    placeholder="e.g., +1 (555) 017-3333"
                    className="w-full bg-[#09090B] border border-white/5 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-purple-500 font-mono"
                    value={empPhone}
                    onChange={e => setEmpPhone(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label className="text-xs text-slate-400 font-semibold block mb-1">Shift Hours Assignment</label>
                <select
                  className="w-full bg-[#09090B] border border-white/5 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-purple-500 font-mono"
                  value={empShift}
                  onChange={e => setEmpShift(e.target.value)}
                >
                  <option value="08:00 AM - 04:00 PM">Morning Shift (08:00 AM - 04:00 PM)</option>
                  <option value="04:00 PM - 12:00 AM">Evening Shift (04:00 PM - 12:00 AM)</option>
                  <option value="12:00 AM - 08:00 AM">Night Owl Shift (12:00 AM - 08:00 AM)</option>
                </select>
                <span className="text-[10px] text-slate-500 block mt-1.5">
                  Shifts are tracked automatically when employees click 'Clock In' in their control box.
                </span>
              </div>

              <div className="pt-2 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsAddOpen(false)}
                  className="px-4 py-2 border border-white/5 hover:bg-white/5 text-slate-400 rounded-lg text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-lg text-xs font-semibold"
                >
                  Enroll Card
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
