import React, { useState } from 'react';
import { 
  Calendar, 
  Clock, 
  Plus, 
  Trash2, 
  Check, 
  X, 
  Search, 
  Filter, 
  AlertCircle,
  Tv,
  Phone
} from 'lucide-react';
import { Reservation, Station, Customer } from '../types';

interface ReservationsViewProps {
  reservations: Reservation[];
  stations: Station[];
  customers: Customer[];
  onUpdateReservations: (updated: Reservation[]) => void;
  onUpdateStations: (updated: Station[]) => void;
  onAddActivityLog: (action: string, category: 'System' | 'Billing' | 'Stations' | 'Inventory' | 'Employees', type: 'info' | 'warning' | 'security') => void;
  onTriggerNotification: (title: string, msg: string, type: 'info' | 'warning' | 'error' | 'success') => void;
  currentUserRole: string; // Add currentUserRole prop
}

export default function ReservationsView({
  reservations,
  stations,
  customers,
  onUpdateReservations,
  onUpdateStations,
  onAddActivityLog,
  onTriggerNotification,
  currentUserRole
}: ReservationsViewProps) {
  // --- STATE ---
  const [isBookOpen, setIsBookOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterDate, setFilterDate] = useState<'All' | 'Today' | 'Tomorrow' | 'Past'>('All');

  // Form Fields
  const [bookCustomerId, setBookCustomerId] = useState('');
  const [bookGuestName, setBookGuestName] = useState('');
  const [bookGuestPhone, setBookGuestPhone] = useState('');
  const [bookStationId, setBookStationId] = useState('');
  const [bookDate, setBookDate] = useState(new Date().toISOString().split('T')[0]);
  const [bookStartTime, setBookStartTime] = useState('18:00');
  const [bookEndTime, setBookEndTime] = useState('20:00');
  const [bookNotes, setBookNotes] = useState('');

  // Conflict Detection Alert state
  const [conflictAlert, setConflictAlert] = useState<string | null>(null);

  // --- CONFLICT ENGINE ---
  // Returns true if there is an overlap for the same station on the same date
  const checkForConflict = (stationId: string, date: string, startStr: string, endStr: string): Reservation | null => {
    const start = convertToMinutes(startStr);
    const end = convertToMinutes(endStr);

    for (const res of reservations) {
      if (res.stationId === stationId && res.date === date && res.status !== 'Cancelled') {
        const resStart = convertToMinutes(res.startTime);
        const resEnd = convertToMinutes(res.endTime);

        // Check if there is an overlapping interval
        const overlap = Math.max(start, resStart) < Math.min(end, resEnd);
        if (overlap) {
          return res;
        }
      }
    }
    return null;
  };

  const convertToMinutes = (timeStr: string): number => {
    const [h, m] = timeStr.split(':').map(Number);
    return h * 60 + m;
  };

  const handleStationOrTimeChange = (stationId: string, date: string, start: string, end: string) => {
    if (!stationId || !date || !start || !end) {
      setConflictAlert(null);
      return;
    }

    const conflict = checkForConflict(stationId, date, start, end);
    if (conflict) {
      setConflictAlert(`SCHEDULING CLASH DETECTED: This station is already booked by "${conflict.customerName}" from ${conflict.startTime} to ${conflict.endTime} on this day.`);
    } else {
      setConflictAlert(null);
    }
  };

  // --- ACTIONS ---

  const handleAddReservation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookStationId || !bookDate || !bookStartTime || !bookEndTime) return;

    // Run active clash detection one last time
    const conflict = checkForConflict(bookStationId, bookDate, bookStartTime, bookEndTime);
    if (conflict) {
      onTriggerNotification("Clash Blocked", "Cannot book this time block due to booking conflicts.", "error");
      return;
    }

    let custName = bookGuestName || "Anonymous Guest";
    let custPhone = bookGuestPhone || "N/A";

    if (bookCustomerId) {
      const reg = customers.find(c => c.id === bookCustomerId);
      if (reg) {
        custName = reg.name;
        custPhone = reg.phone;
      }
    }

    const selectedSt = stations.find(s => s.id === bookStationId);
    if (!selectedSt) return;

    const newRes: Reservation = {
      id: `res_${Date.now()}`,
      stationId: bookStationId,
      stationName: selectedSt.name,
      customerId: bookCustomerId || "walk_in",
      customerName: custName,
      customerPhone: custPhone,
      date: bookDate,
      startTime: bookStartTime,
      endTime: bookEndTime,
      status: "Confirmed",
      notes: bookNotes
    };

    onUpdateReservations([newRes, ...reservations]);
    
    // Automatically set station status to 'Reserved' if the reservation is for today!
    const todayStr = new Date().toISOString().split('T')[0];
    if (bookDate === todayStr) {
      const updatedStations = stations.map(s => {
        if (s.id === bookStationId && s.status === 'Available') {
          return { ...s, status: 'Reserved' as any };
        }
        return s;
      });
      onUpdateStations(updatedStations);
    }

    onAddActivityLog(`Scheduled advanced reservation on ${selectedSt.name} for ${custName}`, 'System', 'info');
    onTriggerNotification("Booking Confirmed", `Reservation saved for ${custName}.`, "success");

    // Reset Form
    setBookCustomerId('');
    setBookGuestName('');
    setBookGuestPhone('');
    setBookStationId('');
    setBookNotes('');
    setConflictAlert(null);
    setIsBookOpen(false);
  };

  const handleToggleStatus = (resId: string, nextStatus: 'Confirmed' | 'Completed' | 'Cancelled') => {
    const updated = reservations.map(r => {
      if (r.id === resId) {
        onAddActivityLog(`Updated Reservation ${resId} status to ${nextStatus}`, 'System', 'info');
        return {
          ...r,
          status: nextStatus
        };
      }
      return r;
    });

    onUpdateReservations(updated);
    onTriggerNotification("Status Updated", `Booking updated to ${nextStatus}.`, "info");
  };

  const handleDeleteReservation = (resId: string, name: string) => {
    if (currentUserRole !== 'Administrator') {
      onTriggerNotification("Unauthorised Action", "Only Administrators can delete scheduled slots.", "error");
      return;
    }

    if (window.confirm(`Are you absolutely sure you want to permanently cancel and purge the reservation slot for "${name}"?`)) {
      const updated = reservations.filter(r => r.id !== resId);
      onUpdateReservations(updated);
      onAddActivityLog(`Purged reservation booking: ${name}`, 'System', 'warning');
      onTriggerNotification("Booking Purged", `Reservation slot has been deleted.`, "warning");
    }
  };

  // --- FILTER MATH ---
  const todayStr = new Date().toISOString().split('T')[0];
  const tomorrowStr = new Date();
  tomorrowStr.setDate(tomorrowStr.getDate() + 1);
  const tomorrowFormatted = tomorrowStr.toISOString().split('T')[0];

  const filteredReservations = reservations.filter(res => {
    const matchesSearch = 
      res.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      res.stationName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      res.customerPhone.includes(searchQuery);

    let matchesDate = true;
    if (filterDate === 'Today') {
      matchesDate = res.date === todayStr;
    } else if (filterDate === 'Tomorrow') {
      matchesDate = res.date === tomorrowFormatted;
    } else if (filterDate === 'Past') {
      matchesDate = res.date < todayStr;
    }

    return matchesSearch && matchesDate;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="font-display font-bold text-xl text-slate-100 flex items-center gap-2">
            <Calendar className="h-5 w-5 text-amber-500" />
            Lounge Reservation Calendar & Schedules
          </h2>
          <p className="text-slate-400 text-xs mt-1">
            Pre-book stations, resolve scheduling overlaps with automatic collision barriers, and manage checkout logs.
          </p>
        </div>
        <div>
          <button
            onClick={() => setIsBookOpen(true)}
            className="px-4 py-2 bg-amber-600 hover:bg-amber-500 text-white rounded-lg text-xs font-semibold flex items-center gap-2 shadow-lg shadow-amber-900/30 transition cursor-pointer"
          >
            <Plus className="h-4 w-4" /> Book Station Slot
          </button>
        </div>
      </div>

      {/* Query Filter Area */}
      <div className="flex flex-col md:flex-row gap-3">
        <div className="flex-1 relative">
          <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search className="h-4 w-4 text-slate-500" />
          </span>
          <input
            type="text"
            placeholder="Search booking schedules by customer, phone, or console station..."
            className="w-full bg-[#09090B] border border-white/5 rounded-lg pl-9 pr-4 py-2 text-xs text-slate-200 focus:outline-none focus:border-amber-500 font-medium placeholder-slate-500"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
          />
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="text-xs text-slate-500">Date Range Filter:</span>
          <div className="flex bg-[#09090B] border border-white/5 rounded-lg p-0.5 text-xs font-semibold">
            {(['All', 'Today', 'Tomorrow', 'Past'] as const).map(tab => (
              <button
                key={tab}
                onClick={() => setFilterDate(tab)}
                className={`px-3 py-1.5 rounded-md transition ${filterDate === tab ? 'bg-amber-500/15 text-amber-400 border border-amber-500/20' : 'text-slate-400 hover:text-slate-200'}`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Schedule Table */}
      <div className="bg-[#161618] border border-white/5 rounded-xl p-5">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-400 border-collapse">
            <thead>
              <tr className="border-b border-white/5 text-slate-500 uppercase tracking-wider font-semibold pb-3">
                <th className="pb-3">Customer Coord</th>
                <th className="pb-3">PlayStation Station</th>
                <th className="pb-3 text-center">Reservation Date</th>
                <th className="pb-3 text-center">Time Interval</th>
                <th className="pb-3">Notes / Requests</th>
                <th className="pb-3">Status</th>
                <th className="pb-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {filteredReservations.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-500 italic">
                    No active bookings found for current query.
                  </td>
                </tr>
              ) : (
                filteredReservations.map(res => {
                  let statusBadge = "bg-slate-800 text-slate-400";
                  if (res.status === 'Confirmed') statusBadge = "bg-blue-500/10 text-blue-400 border border-blue-500/20";
                  if (res.status === 'Completed') statusBadge = "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20";
                  if (res.status === 'Cancelled') statusBadge = "bg-rose-500/10 text-rose-400 border border-rose-500/20 line-through opacity-50";

                  return (
                    <tr key={res.id} className="hover:bg-white/5">
                      <td className="py-3.5 font-semibold text-slate-200">
                        <div>{res.customerName}</div>
                        <div className="text-[10px] text-slate-500 font-mono flex items-center gap-1 mt-0.5">
                          <Phone className="h-3 w-3 text-slate-600" />
                          {res.customerPhone}
                        </div>
                      </td>
                      <td className="py-3.5 font-medium text-slate-300">
                        <div className="flex items-center gap-1.5">
                          <Tv className="h-3.5 w-3.5 text-blue-400" />
                          {res.stationName}
                        </div>
                      </td>
                      <td className="py-3.5 text-center font-mono font-bold text-slate-300">
                        {res.date}
                        {res.date === todayStr && (
                          <span className="text-[9px] font-bold text-amber-400 bg-amber-500/10 border border-amber-500/25 px-1.5 rounded ml-1.5 uppercase font-sans">Today</span>
                        )}
                      </td>
                      <td className="py-3.5 text-center font-mono text-slate-100 font-semibold bg-slate-950/20 rounded">
                        <div className="flex items-center justify-center gap-1">
                          <Clock className="h-3 w-3 text-slate-500" />
                          {res.startTime} - {res.endTime}
                        </div>
                      </td>
                      <td className="py-3.5 text-slate-400 text-[11px] italic max-w-[150px] truncate">
                        {res.notes ? `"${res.notes}"` : '—'}
                      </td>
                      <td className="py-3.5">
                        <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded border ${statusBadge}`}>
                          {res.status}
                        </span>
                      </td>
                      <td className="py-3.5 text-right font-medium">
                        <div className="flex justify-end gap-1.5">
                          {res.status === 'Confirmed' && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleToggleStatus(res.id, 'Completed')}
                                className="p-1.5 bg-emerald-600/15 hover:bg-emerald-600/20 text-emerald-400 border border-emerald-500/25 rounded cursor-pointer"
                                title="Check-in Completed"
                              >
                                <Check className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleToggleStatus(res.id, 'Cancelled')}
                                className="p-1.5 bg-rose-600/15 hover:bg-rose-600/20 text-rose-400 border border-rose-500/25 rounded cursor-pointer"
                                title="Cancel Booking"
                              >
                                <X className="h-3.5 w-3.5" />
                              </button>
                            </>
                          )}

                          {currentUserRole === 'Administrator' && (
                            <button
                              type="button"
                              onClick={() => handleDeleteReservation(res.id, res.customerName)}
                              className="p-1.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 rounded cursor-pointer"
                              title="Delete / Purge Booking Record"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}

                          {res.status !== 'Confirmed' && currentUserRole !== 'Administrator' && (
                            <span className="text-[10px] text-slate-600 select-none">No actions available</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* --- MODAL: Advanced Pre-booking Reservation --- */}
      {isBookOpen && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#161618] border border-white/5 w-full max-w-md rounded-xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="p-5 border-b border-white/5 flex items-center justify-between">
              <h3 className="font-display font-bold text-slate-100 text-sm">Schedule Advanced Pre-booking</h3>
              <button onClick={() => setIsBookOpen(false)} className="text-slate-400 hover:text-slate-200">
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleAddReservation} className="p-5 space-y-4">
              
              {/* Conflict banner */}
              {conflictAlert && (
                <div className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-400 rounded-lg flex gap-2 text-xs leading-snug animate-pulse">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{conflictAlert}</span>
                </div>
              )}

              {/* Station Selection */}
              <div>
                <label className="text-xs text-slate-400 font-semibold block mb-1">Target Console Room</label>
                <select
                  required
                  className="w-full bg-[#09090B] border border-white/5 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-amber-500"
                  value={bookStationId}
                  onChange={e => {
                    const id = e.target.value;
                    setBookStationId(id);
                    handleStationOrTimeChange(id, bookDate, bookStartTime, bookEndTime);
                  }}
                >
                  <option value="">-- Choose target console --</option>
                  {stations.map(s => (
                    <option key={s.id} value={s.id}>{s.name} ({s.type})</option>
                  ))}
                </select>
              </div>

              {/* Date & Time selection */}
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-1">
                  <label className="text-xs text-slate-400 font-semibold block mb-1">Select Date</label>
                  <input
                    type="date"
                    required
                    className="w-full bg-[#09090B] border border-white/5 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-amber-500 font-mono"
                    value={bookDate}
                    onChange={e => {
                      const d = e.target.value;
                      setBookDate(d);
                      handleStationOrTimeChange(bookStationId, d, bookStartTime, bookEndTime);
                    }}
                  />
                </div>

                <div>
                  <label className="text-xs text-slate-400 font-semibold block mb-1">Start Time</label>
                  <input
                    type="time"
                    required
                    className="w-full bg-[#09090B] border border-white/5 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-amber-500 font-mono"
                    value={bookStartTime}
                    onChange={e => {
                      const t = e.target.value;
                      setBookStartTime(t);
                      handleStationOrTimeChange(bookStationId, bookDate, t, bookEndTime);
                    }}
                  />
                </div>

                <div>
                  <label className="text-xs text-slate-400 font-semibold block mb-1">End Time</label>
                  <input
                    type="time"
                    required
                    className="w-full bg-[#09090B] border border-white/5 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-amber-500 font-mono"
                    value={bookEndTime}
                    onChange={e => {
                      const t = e.target.value;
                      setBookEndTime(t);
                      handleStationOrTimeChange(bookStationId, bookDate, bookStartTime, t);
                    }}
                  />
                </div>
              </div>

              {/* Customer choice */}
              <div>
                <label className="text-xs text-slate-400 font-semibold block mb-1">Registered Member Link</label>
                <select
                  className="w-full bg-[#09090B] border border-white/5 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-amber-500"
                  value={bookCustomerId}
                  onChange={e => {
                    setBookCustomerId(e.target.value);
                    if (e.target.value) {
                      setBookGuestName('');
                      setBookGuestPhone('');
                    }
                  }}
                >
                  <option value="">-- Anonymous Guest Walk-in --</option>
                  {customers.map(c => (
                    <option key={c.id} value={c.id}>{c.name} ({c.phone})</option>
                  ))}
                </select>
              </div>

              {!bookCustomerId && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs text-slate-400 font-semibold block mb-1">Guest Client Name</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g., Peter Parker"
                      className="w-full bg-[#09090B] border border-white/5 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-amber-500"
                      value={bookGuestName}
                      onChange={e => setBookGuestName(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="text-xs text-slate-400 font-semibold block mb-1">Guest Phone Contact</label>
                    <input
                      type="tel"
                      required
                      placeholder="e.g., +1 (555) 019-3388"
                      className="w-full bg-[#09090B] border border-white/5 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-amber-500 font-mono"
                      value={bookGuestPhone}
                      onChange={e => setBookGuestPhone(e.target.value)}
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="text-xs text-slate-400 font-semibold block mb-1">Reservation Notes</label>
                <textarea
                  rows={2}
                  placeholder="Need VR headset cleaned, wants multiplayer setup..."
                  className="w-full bg-[#09090B] border border-white/5 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-amber-500 resize-none"
                  value={bookNotes}
                  onChange={e => setBookNotes(e.target.value)}
                />
              </div>

              <div className="pt-2 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsBookOpen(false)}
                  className="px-4 py-2 border border-white/5 hover:bg-white/5 text-slate-400 rounded-lg text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={conflictAlert !== null}
                  className="px-4 py-2 bg-amber-600 hover:bg-amber-500 text-white rounded-lg text-xs font-semibold disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Confirm Reservation Book
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
