import React, { useState, useEffect } from 'react';
import { 
  Play, 
  Pause, 
  StopCircle, 
  Plus, 
  Trash2, 
  Gamepad, 
  Clock, 
  DollarSign, 
  Utensils, 
  Printer, 
  Users,
  Wrench,
  X,
  PlusCircle,
  FolderMinus,
  Check,
  Tv
} from 'lucide-react';
import { 
  Station, 
  StationStatus, 
  ConsoleType, 
  Customer, 
  InventoryItem, 
  Session, 
  SystemSettings 
} from '../types';

interface StationsViewProps {
  stations: Station[];
  customers: Customer[];
  inventory: InventoryItem[];
  settings: SystemSettings;
  currentUserRole: string;
  onUpdateStations: (updated: Station[]) => void;
  onAddTransaction: (tx: any) => void;
  onAddActivityLog: (action: string, category: 'System' | 'Billing' | 'Stations' | 'Inventory' | 'Employees', type: 'info' | 'warning' | 'security') => void;
  onTriggerNotification: (title: string, msg: string, type: 'info' | 'warning' | 'error' | 'success') => void;
}

export default function StationsView({
  stations,
  customers,
  inventory,
  settings,
  currentUserRole,
  onUpdateStations,
  onAddTransaction,
  onAddActivityLog,
  onTriggerNotification
}: StationsViewProps) {
  // --- STATE ---
  const [selectedStation, setSelectedStation] = useState<Station | null>(null);
  const [isNewStationOpen, setIsNewStationOpen] = useState(false);
  const [isStartSessionOpen, setIsStartSessionOpen] = useState(false);
  const [isAddSnackOpen, setIsAddSnackOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);

  // Form Fields
  const [newStationName, setNewStationName] = useState('');
  const [newStationType, setNewStationType] = useState<ConsoleType>(ConsoleType.PS5);
  const [newStationControllers, setNewStationControllers] = useState(2);
  const [newStationRate, setNewStationRate] = useState(6.00);

  const [sessionCustomerId, setSessionCustomerId] = useState('');
  const [sessionGuestName, setSessionGuestName] = useState('');
  const [sessionPricing, setSessionPricing] = useState<'Hourly' | 'Fixed' | 'Promo3Hours' | 'Promo5Hours'>('Hourly');
  const [sessionNotes, setSessionNotes] = useState('');

  const [snackItemId, setSnackItemId] = useState('');
  const [snackQuantity, setSnackQuantity] = useState(1);

  const [checkoutPaymentMethod, setCheckoutPaymentMethod] = useState<'Cash' | 'Mobile Payment' | 'Bank Transfer'>('Cash');
  const [checkoutDiscountInput, setCheckoutDiscountInput] = useState(0); // custom admin override discount
  const [receiptPrinted, setReceiptPrinted] = useState(false);

  // Refresh interval for live timer ticks every second
  const [currentTimeTick, setCurrentTimeTick] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTimeTick(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // --- HELPER CALCULATIONS ---

  // Calculate live elapsed seconds, including handling paused duration
  const getSessionDurations = (session: Session) => {
    const start = new Date(session.startTime).getTime();
    const now = currentTimeTick.getTime();
    
    let elapsedMs = now - start;

    if (session.paused) {
      if (session.pausedAt) {
        const pausedAtTime = new Date(session.pausedAt).getTime();
        elapsedMs = pausedAtTime - start;
      }
    }

    // subtract overall accumulated pause time
    let finalSeconds = Math.max(0, Math.floor(elapsedMs / 1000) - session.accruedPauseSeconds);
    return {
      elapsedSeconds: finalSeconds,
      hours: Math.floor(finalSeconds / 3600),
      minutes: Math.floor((finalSeconds % 3600) / 60),
      seconds: finalSeconds % 60
    };
  };

  // Calculate charges based on rounds played (price per round configured in settings)
  const calculateSessionCharges = (session: Session, hourlyRate: number) => {
    const rounds = session.gamesPlayed || 0;
    const pricePerRound = settings.pricePerRound ?? 50.00;
    const gamingCost = rounds * pricePerRound;
    const snacksCost = session.addedSnacks.reduce((sum, item) => sum + (item.price * item.quantity), 0);

    return {
      gamingCost: Math.round(gamingCost * 100) / 100,
      snacksCost: Math.round(snacksCost * 100) / 100,
      totalBeforeDiscount: Math.round((gamingCost + snacksCost) * 100) / 100
    };
  };

  // --- ACTIONS ---

  const handleAddStation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStationName.trim()) return;

    if (currentUserRole !== 'Administrator') {
      onTriggerNotification("Access Denied", "Only administrators can add new PlayStation rooms.", "error");
      return;
    }

    const newId = `station_${Date.now()}`;
    const newStation: Station = {
      id: newId,
      name: newStationName,
      type: newStationType,
      ratePerHour: Number(newStationRate),
      controllersCount: Number(newStationControllers),
      status: StationStatus.Available,
      currentSession: null
    };

    onUpdateStations([...stations, newStation]);
    onAddActivityLog(`Added gaming station: ${newStationName}`, 'Stations', 'info');
    onTriggerNotification("Success", `${newStationName} configured and online.`, "success");
    
    // Reset fields
    setNewStationName('');
    setIsNewStationOpen(false);
  };

  const handleDeleteStation = (stationId: string, stationName: string) => {
    if (currentUserRole !== 'Administrator') {
      onTriggerNotification("Access Denied", "Only Administrators are allowed to dismantle stations.", "error");
      return;
    }

    if (window.confirm(`Are you absolutely sure you want to dismantle ${stationName}?`)) {
      const filtered = stations.filter(s => s.id !== stationId);
      onUpdateStations(filtered);
      onAddActivityLog(`Dismantled Station ${stationName}`, 'Stations', 'warning');
      onTriggerNotification("Dismantled", `${stationName} has been retired from the grid.`, "warning");
    }
  };

  const handleSetMaintenance = (stationId: string, isMaintenance: boolean) => {
    const updated = stations.map(s => {
      if (s.id === stationId) {
        return {
          ...s,
          status: isMaintenance ? StationStatus.Maintenance : StationStatus.Available
        };
      }
      return s;
    });
    onUpdateStations(updated);
    onAddActivityLog(`Toggled maintenance status on Station ${stationId}`, 'Stations', 'info');
  };

  const handleStartSessionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStation) return;

    let custName = sessionGuestName || "Anonymous Walk-in";
    let custId: string | null = null;

    if (sessionCustomerId) {
      const registered = customers.find(c => c.id === sessionCustomerId);
      if (registered) {
        custName = registered.name;
        custId = registered.id;
      }
    }

    const activeSession: Session = {
      startTime: new Date().toISOString(),
      elapsedSeconds: 0,
      customerId: custId,
      customerName: custName,
      pricingType: sessionPricing,
      paused: false,
      pausedAt: null,
      accruedPauseSeconds: 0,
      notes: sessionNotes,
      addedSnacks: []
    };

    const updated = stations.map(s => {
      if (s.id === selectedStation.id) {
        return {
          ...s,
          status: StationStatus.Occupied,
          currentSession: activeSession
        };
      }
      return s;
    });

    onUpdateStations(updated);
    onAddActivityLog(`Started session on ${selectedStation.name} for ${custName}`, 'Stations', 'info');
    onTriggerNotification("Session Active", `${selectedStation.name} has launched.`, "success");

    // Reset
    setIsStartSessionOpen(false);
    setSessionCustomerId('');
    setSessionGuestName('');
    setSessionPricing('Hourly');
    setSessionNotes('');
    setSelectedStation(null);
  };

  const handlePauseResumeSession = (stationId: string) => {
    const updated = stations.map(s => {
      if (s.id === stationId && s.currentSession) {
        const isCurrentlyPaused = s.currentSession.paused;
        const nowStr = new Date().toISOString();
        
        let accrued = s.currentSession.accruedPauseSeconds;
        let pausedTimeStr: string | null = null;

        if (isCurrentlyPaused) {
          // Resuming! Calculate how long we were paused
          if (s.currentSession.pausedAt) {
            const pauseStart = new Date(s.currentSession.pausedAt).getTime();
            const pauseEnd = new Date().getTime();
            const deltaSeconds = Math.max(0, Math.floor((pauseEnd - pauseStart) / 1000));
            accrued += deltaSeconds;
          }
          onAddActivityLog(`Resumed session on ${s.name}`, 'Stations', 'info');
        } else {
          // Pausing! Mark the timestamp
          pausedTimeStr = nowStr;
          onAddActivityLog(`Paused session on ${s.name}`, 'Stations', 'info');
        }

        return {
          ...s,
          currentSession: {
            ...s.currentSession,
            paused: !isCurrentlyPaused,
            pausedAt: pausedTimeStr,
            accruedPauseSeconds: accrued
          }
        };
      }
      return s;
    });
    onUpdateStations(updated);
  };

  const handleAddSnackSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStation || !selectedStation.currentSession || !snackItemId) return;

    const inventoryItem = inventory.find(i => i.id === snackItemId);
    if (!inventoryItem) return;

    if (inventoryItem.stock < snackQuantity) {
      onTriggerNotification("Stock Warning", `Not enough ${inventoryItem.name} left. Available: ${inventoryItem.stock}`, "warning");
      return;
    }

    // Deduct stock levels in-place!
    inventoryItem.stock -= snackQuantity;

    const updated = stations.map(s => {
      if (s.id === selectedStation.id && s.currentSession) {
        const existingSnackIndex = s.currentSession.addedSnacks.findIndex(x => x.itemId === snackItemId);
        let updatedSnacks = [...s.currentSession.addedSnacks];

        if (existingSnackIndex > -1) {
          updatedSnacks[existingSnackIndex].quantity += snackQuantity;
        } else {
          updatedSnacks.push({
            itemId: snackItemId,
            name: inventoryItem.name,
            quantity: snackQuantity,
            price: inventoryItem.price
          });
        }

        return {
          ...s,
          currentSession: {
            ...s.currentSession,
            addedSnacks: updatedSnacks
          }
        };
      }
      return s;
    });

    onUpdateStations(updated);
    onAddActivityLog(`Added ${snackQuantity}x ${inventoryItem.name} to ${selectedStation.name}`, 'Inventory', 'info');
    onTriggerNotification("Snack Added", `${inventoryItem.name} charged to ${selectedStation.name}.`, "success");

    // Trigger warning if stock falls low
    if (inventoryItem.stock <= inventoryItem.minStock) {
      onTriggerNotification("Low Stock Danger", `${inventoryItem.name} has fallen to ${inventoryItem.stock} units!`, "warning");
    }

    setIsAddSnackOpen(false);
    setSnackItemId('');
    setSnackQuantity(1);
    setSelectedStation(null);
  };

  const handleIncrementGamesPlayed = (stationId: string) => {
    const updated = stations.map(s => {
      if (s.id === stationId && s.currentSession) {
        const nextGames = (s.currentSession.gamesPlayed || 0) + 1;
        return {
          ...s,
          currentSession: {
            ...s.currentSession,
            gamesPlayed: nextGames
          }
        };
      }
      return s;
    });
    onUpdateStations(updated);
    onTriggerNotification("Game Increment", "Digital session counter incremented (+1).", "success");
  };

  const handleDecrementGamesPlayed = (stationId: string) => {
    const updated = stations.map(s => {
      if (s.id === stationId && s.currentSession) {
        const nextGames = Math.max(0, (s.currentSession.gamesPlayed || 0) - 1);
        return {
          ...s,
          currentSession: {
            ...s.currentSession,
            gamesPlayed: nextGames
          }
        };
      }
      return s;
    });
    onUpdateStations(updated);
    onTriggerNotification("Game Decrement", "Digital session counter decremented (-1).", "info");
  };

  const handleCheckoutConfirm = () => {
    if (!selectedStation || !selectedStation.currentSession) return;

    const session = selectedStation.currentSession;
    const { elapsedSeconds, hours, minutes } = getSessionDurations(session);
    const totalMinutesElapsed = Math.round(elapsedSeconds / 60);

    const { gamingCost, snacksCost } = calculateSessionCharges(session, selectedStation.ratePerHour);

    // Round-based pricing: no tax, no membership discounts, purely rounds * pricePerRound
    const rawGamingAndSnacks = gamingCost + snacksCost;
    const discountValue = 0;
    const subtotal = rawGamingAndSnacks;
    const taxValue = 0;
    const finalAmount = rawGamingAndSnacks;

    // 1. Create Transaction
    const txId = `inv_${Math.floor(10000 + Math.random() * 90000)}`;
    const newTx = {
      id: txId,
      stationId: selectedStation.id,
      stationName: selectedStation.name,
      customerId: session.customerId || undefined,
      customerName: session.customerName || undefined,
      type: snacksCost > 0 ? 'Combined' : 'Gaming',
      gamingDurationMinutes: totalMinutesElapsed,
      roundsPlayed: session.gamesPlayed || 0,
      gamingAmount: gamingCost,
      inventoryAmount: snacksCost,
      discountAmount: discountValue,
      taxAmount: taxValue,
      totalAmount: finalAmount,
      paymentMethod: checkoutPaymentMethod,
      timestamp: new Date().toISOString()
    };

    // 2. Add customer spend & loyalty points if applicable
    if (session.customerId) {
      const custIndex = customers.findIndex(c => c.id === session.customerId);
      if (custIndex > -1) {
        customers[custIndex].sessionCount += 1;
        customers[custIndex].totalSpent += finalAmount;
        // add loyalty points ratio
        customers[custIndex].loyaltyPoints += Math.floor(finalAmount * settings.pointsRatio);
      }
    }

    // 3. Complete Transaction callback
    onAddTransaction(newTx);

    // 4. Free the station
    const updated = stations.map(s => {
      if (s.id === selectedStation.id) {
        return {
          ...s,
          status: StationStatus.Available,
          currentSession: null
        };
      }
      return s;
    });

    onUpdateStations(updated);
    onAddActivityLog(`Settled billing on ${selectedStation.name} (${txId}) via ${checkoutPaymentMethod}`, 'Billing', 'info');
    onTriggerNotification("Invoice Settled", `Invoice ${txId.toUpperCase()} closed successfully.`, "success");

    // Reset state and close
    setCheckoutDiscountInput(0);
    setReceiptPrinted(false);
    setIsCheckoutOpen(false);
    setSelectedStation(null);
  };

  const triggerPrintReceiptSimulate = () => {
    setReceiptPrinted(true);
    setTimeout(() => {
      alert("Simulating printing process... Sending to thermal printer on USB001.");
    }, 200);
  };

  return (
    <div className="space-y-6">
      {/* View Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="font-display font-bold text-xl text-slate-100 flex items-center gap-2">
            <Tv className="h-5 w-5 text-blue-500" />
            Gaming Stations Console Grid
          </h2>
          <p className="text-slate-400 text-xs mt-1">
            Real-time interactive matrix for launching, pausing, ordering snack bar refreshments, and checking out guests.
          </p>
        </div>
        <div>
          {currentUserRole === 'Administrator' ? (
            <button
              onClick={() => setIsNewStationOpen(true)}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-semibold flex items-center gap-2 shadow-lg shadow-blue-900/30 transition cursor-pointer"
            >
              <Plus className="h-4 w-4" /> Add PlayStation Station
            </button>
          ) : (
            <span className="text-[10px] font-mono bg-slate-900 border border-slate-800 text-slate-500 p-2 rounded-lg flex items-center gap-1.5 select-none">
              <Plus className="h-3 w-3" /> Station provisioning restricted to Admin
            </span>
          )}
        </div>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {stations.map(station => {
          const isOccupied = station.status === StationStatus.Occupied;
          const isAvailable = station.status === StationStatus.Available;
          const isReserved = station.status === StationStatus.Reserved;
          const isMaintenance = station.status === StationStatus.Maintenance;

          // Timer math
          let timeString = "00:00:00";
          let currentBilling = { gamingCost: 0, snacksCost: 0, totalBeforeDiscount: 0 };
          
          if (isOccupied && station.currentSession) {
            const { hours, minutes, seconds } = getSessionDurations(station.currentSession);
            timeString = `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
            currentBilling = calculateSessionCharges(station.currentSession, station.ratePerHour);
          }

          let stateBorder = "border-white/5 bg-[#161618] hover:border-white/10";
          let badgeText = "AVAILABLE";
          let badgeColor = "bg-emerald-500/10 text-emerald-400 border-emerald-500/20";

          if (isOccupied) {
            stateBorder = "border-blue-500/20 bg-[#161618] shadow-indigo-950/25 shadow-lg";
            badgeText = "OCCUPIED";
            badgeColor = "bg-blue-500/15 text-blue-400 border-blue-500/25";
          } else if (isReserved) {
            stateBorder = "border-amber-500/20 bg-[#161618]";
            badgeText = "RESERVED";
            badgeColor = "bg-amber-500/10 text-amber-400 border-amber-500/20";
          } else if (isMaintenance) {
            stateBorder = "border-rose-500/10 bg-[#161618]/70";
            badgeText = "MAINTENANCE";
            badgeColor = "bg-rose-500/10 text-rose-400 border-rose-500/20";
          }

          return (
            <div key={station.id} className={`border rounded-xl p-5 flex flex-col justify-between min-h-[290px] transition duration-150 ${stateBorder}`}>
              {/* Card Top */}
              <div>
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2">
                    <div className="p-2 bg-[#09090B] rounded-lg border border-white/5">
                      <Gamepad className={`h-5 w-5 ${isOccupied ? 'text-blue-400 animate-pulse' : 'text-slate-500'}`} />
                    </div>
                    <div>
                      <h3 className="font-display font-bold text-slate-100 text-sm tracking-tight">{station.name}</h3>
                      <span className="text-[10px] text-slate-500 block font-medium">{station.type}</span>
                    </div>
                  </div>
                  <span className={`text-[9px] font-mono uppercase px-2 py-0.5 rounded-full border ${badgeColor} font-bold tracking-wider`}>
                    {badgeText}
                  </span>
                </div>

                <div className="h-[1px] bg-white/5 my-4"></div>

                {/* Main Body depending on state */}
                {isOccupied && station.currentSession ? (
                  <div className="space-y-3.5">
                    {/* Guest Title */}
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-500">Occupant:</span>
                      <span className="font-semibold text-slate-200 flex items-center gap-1">
                        <Users className="h-3.5 w-3.5 text-blue-500/70" />
                        {station.currentSession.customerName}
                      </span>
                    </div>

                    {/* Live Ticking Timer Block */}
                    <div className="bg-[#09090B] border border-white/5 p-3 rounded-lg flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Clock className={`h-4 w-4 ${station.currentSession.paused ? 'text-slate-500' : 'text-blue-400 animate-pulse'}`} />
                        <span className="text-[11px] text-slate-500 font-medium">Session Timer:</span>
                      </div>
                      <span className={`font-mono text-base font-bold tracking-widest ${station.currentSession.paused ? 'text-slate-500 line-through' : 'text-blue-400'}`}>
                        {timeString}
                      </span>
                    </div>

                    {/* Digital Games Played Counter */}
                    <div className="bg-[#09090B] border border-white/5 p-3 rounded-lg flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Gamepad className="h-4 w-4 text-purple-400 animate-pulse" />
                        <span className="text-[11px] text-slate-500 font-medium">Games Played:</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDecrementGamesPlayed(station.id);
                          }}
                          className="h-6 w-6 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs flex items-center justify-center transition cursor-pointer"
                          title="Subtract Game Round"
                        >
                          -
                        </button>
                        <span className="font-mono text-xs font-bold text-purple-400 w-6 text-center">
                          {station.currentSession.gamesPlayed || 0}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleIncrementGamesPlayed(station.id);
                          }}
                          className="h-6 w-6 rounded bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs flex items-center justify-center transition cursor-pointer"
                          title="Add Game Round (+1)"
                        >
                          +
                        </button>
                      </div>
                    </div>

                    {/* Pricing Type Badge */}
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-slate-500">Tier / Rates:</span>
                      <span className="font-mono text-slate-400 font-medium bg-[#09090B] px-2 py-0.5 rounded border border-white/5">
                        {station.currentSession.pricingType} ({settings.currencySymbol}{station.ratePerHour.toFixed(2)}/h)
                      </span>
                    </div>

                    {/* Snack charges list if any */}
                    {station.currentSession.addedSnacks.length > 0 && (
                      <div className="flex justify-between items-center text-[11px]">
                        <span className="text-slate-500">Refreshes Ordered:</span>
                        <span className="text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20 font-mono">
                          {station.currentSession.addedSnacks.reduce((sum, item) => sum + item.quantity, 0)} items ({settings.currencySymbol}{currentBilling.snacksCost.toFixed(2)})
                        </span>
                      </div>
                    )}

                    {/* Notes if any */}
                    {station.currentSession.notes && (
                      <p className="text-[10px] text-slate-500 bg-[#09090B]/40 p-2 rounded border border-white/5 truncate italic">
                        "{station.currentSession.notes}"
                      </p>
                    )}
                  </div>
                ) : isAvailable ? (
                  <div className="py-6 text-center text-xs text-slate-500 flex flex-col items-center justify-center">
                    <Check className="h-8 w-8 text-emerald-500/30 mb-1" />
                    Console grid line is idle.
                    <span className="text-[10px] text-slate-600 block mt-0.5">Rate: {settings.currencySymbol}{station.ratePerHour.toFixed(2)} / Hour</span>
                  </div>
                ) : isReserved ? (
                  <div className="py-6 text-center text-xs text-slate-500 flex flex-col items-center justify-center">
                    <Clock className="h-8 w-8 text-amber-500/30 mb-1" />
                    Booked in Advance
                    <span className="text-[10px] text-slate-600 block mt-0.5">Ready for checking-in guest.</span>
                  </div>
                ) : (
                  <div className="py-6 text-center text-xs text-slate-500 flex flex-col items-center justify-center">
                    <Wrench className="h-8 w-8 text-rose-500/30 mb-1 animate-pulse" />
                    Hardware Maintenance
                    <span className="text-[10px] text-slate-600 block mt-0.5">Off Grid for diagnostics.</span>
                  </div>
                )}
              </div>

              {/* Card Footer Actions */}
              <div className="mt-5 border-t border-white/5 pt-4 flex items-center justify-between gap-2.5">
                {isOccupied && station.currentSession ? (
                  <>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {/* Play/Pause */}
                      <button
                        onClick={() => handlePauseResumeSession(station.id)}
                        className={`p-2.5 rounded-lg border text-xs font-semibold flex items-center justify-center transition cursor-pointer ${
                          station.currentSession.paused 
                            ? 'bg-emerald-600/10 hover:bg-emerald-600/20 text-emerald-400 border-emerald-500/20' 
                            : 'bg-amber-600/10 hover:bg-amber-600/20 text-amber-400 border-amber-500/20'
                        }`}
                        title={station.currentSession.paused ? "Resume Session" : "Pause Session"}
                      >
                        {station.currentSession.paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
                      </button>

                      {/* Add Snacks */}
                      <button
                        onClick={() => {
                          setSelectedStation(station);
                          setIsAddSnackOpen(true);
                        }}
                        className="p-2.5 bg-indigo-600/10 hover:bg-indigo-600/20 text-indigo-400 border border-indigo-500/20 rounded-lg text-xs font-semibold flex items-center justify-center transition cursor-pointer"
                        title="Add Food & Beverage"
                      >
                        <Utensils className="h-4 w-4" />
                      </button>
                    </div>

                    {/* Settle & Checkout */}
                    <button
                      onClick={() => {
                        setSelectedStation(station);
                        setIsCheckoutOpen(true);
                      }}
                      className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-500 text-white rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition shadow-md shadow-rose-950/20 cursor-pointer"
                    >
                      <StopCircle className="h-4 w-4" /> Settle Bill ({settings.currencySymbol}{(currentBilling.totalBeforeDiscount).toFixed(2)})
                    </button>
                  </>
                ) : isAvailable ? (
                  <>
                    <button
                      onClick={() => {
                        setSelectedStation(station);
                        setIsStartSessionOpen(true);
                      }}
                      className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition shadow-md shadow-blue-950/20 cursor-pointer"
                    >
                      <Play className="h-4 w-4" /> Start Gaming Session
                    </button>
                    {currentUserRole === 'Administrator' && (
                      <button
                        onClick={() => handleSetMaintenance(station.id, true)}
                        className="p-2.5 text-slate-500 hover:text-rose-400 border border-slate-800 rounded-lg text-xs hover:border-rose-950 transition cursor-pointer"
                        title="Set Maintenance"
                      >
                        <Wrench className="h-4 w-4" />
                      </button>
                    )}
                  </>
                ) : isReserved ? (
                  <>
                    <button
                      onClick={() => {
                        setSelectedStation(station);
                        setIsStartSessionOpen(true);
                      }}
                      className="flex-1 py-2.5 bg-amber-600 hover:bg-amber-500 text-white rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer"
                    >
                      <Play className="h-4 w-4" /> Check-in Client
                    </button>
                    <button
                      onClick={() => {
                        const updated = stations.map(s => s.id === station.id ? { ...s, status: StationStatus.Available } : s);
                        onUpdateStations(updated);
                      }}
                      className="px-3 py-2.5 border border-slate-800 hover:border-slate-700 text-slate-400 text-xs rounded-lg transition"
                    >
                      Reset
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      onClick={() => handleSetMaintenance(station.id, false)}
                      className="flex-1 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 border border-slate-700 transition cursor-pointer"
                    >
                      <Check className="h-4 w-4" /> Ready for Action
                    </button>
                    {currentUserRole === 'Administrator' && (
                      <button
                        onClick={() => handleDeleteStation(station.id, station.name)}
                        className="p-2.5 text-rose-500 hover:text-rose-400 border border-slate-800 hover:border-rose-950 rounded-lg text-xs transition cursor-pointer"
                        title="Dismantle Console"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* --- MODAL: PROVISION NEW STATION --- */}
      {isNewStationOpen && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#161618] border border-white/5 w-full max-w-md rounded-xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="p-5 border-b border-white/5 flex items-center justify-between">
              <h3 className="font-display font-bold text-slate-100 text-sm">Provision Gaming Room / Station</h3>
              <button onClick={() => setIsNewStationOpen(false)} className="text-slate-400 hover:text-slate-200">
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleAddStation} className="p-5 space-y-4">
              <div>
                <label className="text-xs text-slate-400 font-semibold block mb-1">Station Identifier Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Station 09 VVIP"
                  className="w-full bg-[#09090B] border border-white/5 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-blue-500"
                  value={newStationName}
                  onChange={e => setNewStationName(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-slate-400 font-semibold block mb-1">Console Setup</label>
                  <select
                    className="w-full bg-[#09090B] border border-white/5 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-blue-500"
                    value={newStationType}
                    onChange={e => {
                      const val = e.target.value as ConsoleType;
                      setNewStationType(val);
                      // Auto-apply base rates
                      if (val === ConsoleType.PS5Pro) setNewStationRate(settings.defaultPS5ProRate);
                      else if (val === ConsoleType.PS5) setNewStationRate(settings.defaultPS5Rate);
                      else if (val === ConsoleType.PS4Pro) setNewStationRate(settings.defaultPS4ProRate);
                      else if (val === ConsoleType.PSVR2) setNewStationRate(settings.defaultPSVR2Rate);
                    }}
                  >
                    <option value={ConsoleType.PS5Pro}>{ConsoleType.PS5Pro}</option>
                    <option value={ConsoleType.PS5}>{ConsoleType.PS5}</option>
                    <option value={ConsoleType.PS4Pro}>{ConsoleType.PS4Pro}</option>
                    <option value={ConsoleType.PSVR2}>{ConsoleType.PSVR2}</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs text-slate-400 font-semibold block mb-1">Hourly Fee Rate ({settings.currencySymbol})</label>
                  <input
                    type="number"
                    step="0.01"
                    min="1"
                    className="w-full bg-[#09090B] border border-white/5 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-blue-500 font-mono"
                    value={newStationRate}
                    onChange={e => setNewStationRate(Number(e.target.value))}
                  />
                </div>
              </div>

              <div>
                <label className="text-xs text-slate-400 font-semibold block mb-1">Wireless Controllers Paired</label>
                <input
                  type="number"
                  min="1"
                  max="4"
                  className="w-full bg-[#09090B] border border-white/5 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-blue-500 font-mono"
                  value={newStationControllers}
                  onChange={e => setNewStationControllers(Number(e.target.value))}
                />
              </div>

              <div className="pt-2 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsNewStationOpen(false)}
                  className="px-4 py-2 border border-white/5 hover:bg-white/5 text-slate-400 rounded-lg text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-semibold"
                >
                  Provision Online
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- MODAL: START SESSION --- */}
      {isStartSessionOpen && selectedStation && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#161618] border border-white/5 w-full max-w-md rounded-xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="p-5 border-b border-white/5 flex items-center justify-between">
              <div>
                <h3 className="font-display font-bold text-slate-100 text-sm">Launch Gaming Session</h3>
                <p className="text-slate-500 text-[11px] mt-0.5">{selectedStation.name} • Rate: {settings.currencySymbol}{selectedStation.ratePerHour.toFixed(2)}/h</p>
              </div>
              <button onClick={() => setIsStartSessionOpen(false)} className="text-slate-400 hover:text-slate-200">
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleStartSessionSubmit} className="p-5 space-y-4">
              {/* Customer assignment */}
              <div>
                <label className="text-xs text-slate-400 font-semibold block mb-1">Assign Registered Loyalty Customer</label>
                <select
                  className="w-full bg-[#09090B] border border-white/5 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-blue-500"
                  value={sessionCustomerId}
                  onChange={e => {
                    setSessionCustomerId(e.target.value);
                    if (e.target.value) setSessionGuestName(''); // clear manual guest name
                  }}
                >
                  <option value="">-- Guest Walk-in (No loyalty membership) --</option>
                  {customers.map(c => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.membership})
                    </option>
                  ))}
                </select>
              </div>

              {!sessionCustomerId && (
                <div>
                  <label className="text-xs text-slate-400 font-semibold block mb-1">Temporary Walk-In Guest Name</label>
                  <input
                    type="text"
                    placeholder="e.g., Guest #12"
                    className="w-full bg-[#09090B] border border-white/5 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-blue-500"
                    value={sessionGuestName}
                    onChange={e => setSessionGuestName(e.target.value)}
                  />
                </div>
              )}

              {/* Pricing strategy choice */}
              <div>
                <label className="text-xs text-slate-400 font-semibold block mb-1">Billing Scheme Choice</label>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <label className="flex items-center gap-2 bg-[#09090B]/60 p-2.5 rounded-lg border border-white/5 cursor-pointer hover:border-white/10">
                    <input
                      type="radio"
                      name="pricing"
                      checked={sessionPricing === 'Hourly'}
                      onChange={() => setSessionPricing('Hourly')}
                    />
                    <div>
                      <span className="font-semibold text-slate-300 block">Open Hour Timer</span>
                      <span className="text-[10px] text-slate-500">Pay per active minute</span>
                    </div>
                  </label>

                  <label className="flex items-center gap-2 bg-[#09090B]/60 p-2.5 rounded-lg border border-white/5 cursor-pointer hover:border-white/10">
                    <input
                      type="radio"
                      name="pricing"
                      checked={sessionPricing === 'Fixed'}
                      onChange={() => setSessionPricing('Fixed')}
                    />
                    <div>
                      <span className="font-semibold text-slate-300 block">Fixed 1 Hour</span>
                      <span className="text-[10px] text-slate-500">Flat rate payment</span>
                    </div>
                  </label>

                  <label className="flex items-center gap-2 bg-[#09090B]/60 p-2.5 rounded-lg border border-white/5 cursor-pointer hover:border-white/10">
                    <input
                      type="radio"
                      name="pricing"
                      checked={sessionPricing === 'Promo3Hours'}
                      onChange={() => setSessionPricing('Promo3Hours')}
                    />
                    <div>
                      <span className="font-semibold text-slate-300 block">3H Tournament Promo</span>
                      <span className="text-[10px] text-slate-500">15% discount bundle</span>
                    </div>
                  </label>

                  <label className="flex items-center gap-2 bg-[#09090B]/60 p-2.5 rounded-lg border border-white/5 cursor-pointer hover:border-white/10">
                    <input
                      type="radio"
                      name="pricing"
                      checked={sessionPricing === 'Promo5Hours'}
                      onChange={() => setSessionPricing('Promo5Hours')}
                    />
                    <div>
                      <span className="font-semibold text-slate-300 block">5H Marathon Promo</span>
                      <span className="text-[10px] text-slate-500">25% discount bundle</span>
                    </div>
                  </label>
                </div>
              </div>

              <div>
                <label className="text-xs text-slate-400 font-semibold block mb-1">Administrative Notes</label>
                <textarea
                  rows={2}
                  placeholder="Need food bar tabs, tournament seat, extra controller..."
                  className="w-full bg-[#09090B] border border-white/5 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-blue-500 resize-none"
                  value={sessionNotes}
                  onChange={e => setSessionNotes(e.target.value)}
                />
              </div>

              <div className="pt-2 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsStartSessionOpen(false)}
                  className="px-4 py-2 border border-white/5 hover:bg-white/5 text-slate-400 rounded-lg text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5"
                >
                  <Play className="h-3 w-3" /> Ignite Power State
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- MODAL: ADD FOOD / INVENTORY SNACK --- */}
      {isAddSnackOpen && selectedStation && selectedStation.currentSession && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#161618] border border-white/5 w-full max-w-sm rounded-xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="p-5 border-b border-white/5 flex items-center justify-between">
              <div>
                <h3 className="font-display font-bold text-slate-100 text-sm">Add Snack Bar refreshments</h3>
                <p className="text-slate-500 text-[11px] mt-0.5">Charge directly to {selectedStation.name}</p>
              </div>
              <button onClick={() => setIsAddSnackOpen(false)} className="text-slate-400 hover:text-slate-200">
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleAddSnackSubmit} className="p-5 space-y-4">
              <div>
                <label className="text-xs text-slate-400 font-semibold block mb-1">Select Refreshment Item</label>
                <select
                  required
                  className="w-full bg-[#09090B] border border-white/5 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-blue-500"
                  value={snackItemId}
                  onChange={e => setSnackItemId(e.target.value)}
                >
                  <option value="">-- Choose item --</option>
                  {inventory.map(item => (
                    <option key={item.id} value={item.id} disabled={item.stock === 0}>
                      {item.name} (${item.price.toFixed(2)}) - [{item.stock} in stock]
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs text-slate-400 block mb-1 font-semibold">Quantity</label>
                <input
                  type="number"
                  min="1"
                  className="w-full bg-[#09090B] border border-white/5 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none"
                  value={snackQuantity}
                  onChange={e => setSnackQuantity(Math.max(1, Number(e.target.value)))}
                />
              </div>

              <div className="pt-2 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsAddSnackOpen(false)}
                  className="px-4 py-2 border border-white/5 hover:bg-white/5 text-slate-400 rounded-lg text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-semibold"
                >
                  Confirm & Charge
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- MODAL: CHECKOUT BILL RECEIPT PREVIEW --- */}
      {isCheckoutOpen && selectedStation && selectedStation.currentSession && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#161618] border border-white/5 w-full max-w-lg rounded-xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150 max-h-[90vh] flex flex-col">
            
            {/* Header */}
            <div className="p-5 border-b border-white/5 flex items-center justify-between">
              <div>
                <h3 className="font-display font-bold text-slate-100 text-sm">Settlement & Checkout Receipt</h3>
                <p className="text-slate-500 text-[11px] mt-0.5">Final accounting for {selectedStation.name}</p>
              </div>
              <button onClick={() => setIsCheckoutOpen(false)} className="text-slate-400 hover:text-slate-200">
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Scrollable Receipt Preview & Options */}
            <div className="p-5 overflow-y-auto space-y-5 flex-1">
              
              {/* Core Calculations */}
              {(() => {
                const session = selectedStation.currentSession;
                const { elapsedSeconds, hours, minutes } = getSessionDurations(session);
                const totalMinutesElapsed = Math.round(elapsedSeconds / 60);

                const { gamingCost, snacksCost } = calculateSessionCharges(session, selectedStation.ratePerHour);

                // Membership discount check
                let loyaltyBadge = null;
                let discountPercent = 0;
                
                if (session.customerId) {
                  const cust = customers.find(c => c.id === session.customerId);
                  if (cust) {
                    if (cust.membership === 'VIP Silver') {
                      discountPercent = settings.vipDiscountPercent;
                      loyaltyBadge = `${cust.name} (VIP Silver - Automatic ${settings.vipDiscountPercent}% Gaming Discount)`;
                    } else if (cust.membership === 'VIP Gold') {
                      discountPercent = settings.goldDiscountPercent;
                      loyaltyBadge = `${cust.name} (VIP Gold - Automatic ${settings.goldDiscountPercent}% Gaming Discount)`;
                    } else {
                      loyaltyBadge = `${cust.name} (Regular - Earns points on checkout)`;
                    }
                  }
                }

                // Overall discount applying
                const appliedDiscountPercent = Math.max(discountPercent, checkoutDiscountInput);
                const rawGamingAndSnacks = gamingCost + snacksCost;
                const discountValue = 0;
                const subtotal = rawGamingAndSnacks;
                const taxValue = 0;
                const finalAmount = rawGamingAndSnacks;

                return (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Monospaced Thermal Receipt Visual Box */}
                    <div className="bg-slate-950 border border-white/5 p-4 rounded-lg font-mono text-[11px] text-slate-300 leading-relaxed shadow-inner">
                      <div className="text-center border-b border-dashed border-white/10 pb-3">
                        <p className="font-bold text-slate-100 uppercase tracking-widest">{settings.businessName}</p>
                        <p className="text-[10px] text-slate-500 mt-0.5">128 Cyber Avenue, Suite B</p>
                        <p className="text-[10px] text-slate-500">PH: +1 (555) 999-0101</p>
                      </div>

                      <div className="my-3 space-y-1">
                        <p className="flex justify-between">
                          <span>INVOICE:</span> <span>#PREV-{(Math.floor(Math.random() * 90000) + 10000)}</span>
                        </p>
                        <p className="flex justify-between">
                          <span>STATION:</span> <span>{selectedStation.name.toUpperCase()}</span>
                        </p>
                        <p className="flex justify-between">
                          <span>OPERATOR:</span> <span>{currentUserRole.toUpperCase()}</span>
                        </p>
                        <p className="flex justify-between">
                          <span>CUSTOMER:</span> <span className="truncate max-w-[120px]">{session.customerName?.toUpperCase() || 'WALK-IN'}</span>
                        </p>
                        <p className="flex justify-between">
                          <span>DATE:</span> <span>{new Date().toLocaleDateString()}</span>
                        </p>
                        <p className="flex justify-between">
                          <span>TIME IN:</span> <span>{new Date(session.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                        </p>
                        <p className="flex justify-between text-purple-400 font-bold">
                          <span>GAMES PLAYED:</span> <span>{session.gamesPlayed || 0} ROUNDS</span>
                        </p>
                      </div>

                      <div className="border-b border-dashed border-white/10 my-2"></div>

                      <div className="space-y-1">
                        <p className="font-bold text-slate-400">GAMING TARIFFS:</p>
                        <p className="flex justify-between">
                          <span>{session.gamesPlayed || 0} ROUNDS × {settings.currencySymbol} {(settings.pricePerRound ?? 50.00).toFixed(2)}</span>
                          <span>{settings.currencySymbol} {gamingCost.toFixed(2)}</span>
                        </p>
                      </div>

                      {session.addedSnacks.length > 0 && (
                        <div className="mt-3 space-y-1">
                          <p className="font-bold text-slate-400">SNACKS & FOOD:</p>
                          {session.addedSnacks.map(item => (
                            <p key={item.itemId} className="flex justify-between pl-2">
                              <span>{item.quantity}x {item.name.toUpperCase()}</span>
                              <span>{settings.currencySymbol} {(item.price * item.quantity).toFixed(2)}</span>
                            </p>
                          ))}
                        </div>
                      )}

                      <div className="border-b border-dashed border-white/10 my-3"></div>

                      <div className="space-y-1">
                        <p className="flex justify-between text-base font-bold text-slate-100 border-t border-dashed border-white/10 pt-1.5 mt-1.5">
                          <span>GRAND TOTAL:</span> <span>{settings.currencySymbol} {finalAmount.toFixed(2)}</span>
                        </p>
                      </div>

                      <div className="text-center border-t border-dashed border-white/10 mt-4 pt-3 text-[10px] text-slate-500">
                        <p>THANK YOU FOR YOUR PATRONAGE!</p>
                        <p className="mt-1">LOUNGES POWERED BY PLAYSTATION 5 PRO</p>
                      </div>
                    </div>

                    {/* Operator Options Panel */}
                    <div className="space-y-4">
                      {loyaltyBadge && (
                        <div className="p-3 bg-blue-950/20 border border-blue-900/20 rounded-lg text-xs text-blue-400 leading-snug">
                          <p className="font-bold mb-1 flex items-center gap-1">
                            <Users className="h-3.5 w-3.5" /> Loyalty Account Detected
                          </p>
                          {loyaltyBadge}
                        </div>
                      )}

                      <div>
                        <label className="text-xs text-slate-400 font-semibold block mb-1">Select Payment Medium</label>
                        <select
                          className="w-full bg-[#09090B] border border-white/5 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-blue-500"
                          value={checkoutPaymentMethod}
                          onChange={e => setCheckoutPaymentMethod(e.target.value as any)}
                        >
                          <option value="Cash">💵 Physical Cash Drawer</option>
                          <option value="Mobile Payment">📱 Mobile Wallet / SMS Money</option>
                          <option value="Bank Transfer">💳 Direct Credit Card / Bank Wire</option>
                        </select>
                      </div>

                      <div className="pt-2">
                        <button
                          type="button"
                          onClick={triggerPrintReceiptSimulate}
                          className="w-full py-2 bg-[#111114] hover:bg-white/5 border border-white/5 text-slate-200 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 transition"
                        >
                          <Printer className="h-4 w-4 text-slate-400" />
                          {receiptPrinted ? "Thermal Receipt Dispatched ✓" : "Print Physical Invoice Receipt"}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })()}

            </div>

            {/* Footer */}
            <div className="p-4 border-t border-white/5 bg-[#09090B] flex justify-end gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setIsCheckoutOpen(false)}
                className="px-4 py-2 border border-white/5 hover:bg-white/5 text-slate-400 rounded-lg text-xs"
              >
                Go Back
              </button>
              <button
                type="button"
                onClick={handleCheckoutConfirm}
                className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold shadow-lg shadow-emerald-950/30 flex items-center gap-1.5"
              >
                Confirm Payment & Archive Invoice
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
