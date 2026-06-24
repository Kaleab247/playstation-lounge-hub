import {
  Station,
  StationStatus,
  ConsoleType,
  Customer,
  MembershipType,
  Reservation,
  InventoryItem,
  Employee,
  EmployeeRole,
  Transaction,
  ActivityLog,
  SystemNotification,
  SystemSettings
} from './types';

// Helper to subtract minutes/hours dynamically for active timers
const getPastTimeString = (hoursAgo: number, minutesAgo: number): string => {
  const d = new Date();
  d.setHours(d.getHours() - hoursAgo);
  d.setMinutes(d.getMinutes() - minutesAgo);
  return d.toISOString();
};

// Helper for dates relative to today
const getRelativeDateString = (daysOffset: number): string => {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  return d.toISOString().split('T')[0];
};

export const initialSettings: SystemSettings = {
  businessName: "PlayStation Lounge Control Hub",
  currencySymbol: "Birr",
  taxRate: 15.0, // standard value-added tax
  defaultPS5Rate: 100.00, // Rate in Birr
  defaultPS5ProRate: 150.00,
  defaultPS4ProRate: 60.00,
  defaultPSVR2Rate: 200.00,
  vipDiscountPercent: 10,
  goldDiscountPercent: 20,
  pointsRatio: 1, // 1 point per Birr
  autoBackupIntervalHours: 12,
  isLightTheme: false,
  pricePerRound: 50.00
};

// Start with completely pristine empty sets as requested
export const initialCustomers: Customer[] = [];
export const initialStations: Station[] = [];
export const initialReservations: Reservation[] = [];
export const initialInventory: InventoryItem[] = [];

// Provide a default Administrator profile so they can operate the app
export const initialEmployees: Employee[] = [
  {
    id: "emp_1",
    name: "Lounge Administrator",
    role: EmployeeRole.Admin,
    phone: "",
    status: "Active",
    attendanceCount: 1,
    rating: 5.0,
    shift: "All-Day Access"
  }
];

export const initialTransactions: Transaction[] = [];
export const initialNotifications: SystemNotification[] = [];
export const initialActivityLogs: ActivityLog[] = [
  {
    id: "log_init",
    timestamp: new Date().toISOString(),
    actor: "System",
    role: "Automated System",
    action: "PlayStation Lounge Control Hub initialized with clean database in Birr currency.",
    category: "System",
    type: "info"
  }
];

// --- DEMO PLAYGROUND PRESETS FOR SYSTEM RESTORATION ---

export const demoCustomers: Customer[] = [
  {
    id: "cust_1",
    name: "Alex Mercer",
    phone: "+251 911 01 2345",
    email: "alex.m@gaming.com",
    membership: MembershipType.Gold,
    loyaltyPoints: 1250,
    sessionCount: 48,
    totalSpent: 4200.50,
    joinedDate: "2025-09-12"
  },
  {
    id: "cust_2",
    name: "Sarah Jenkins",
    phone: "+251 922 04 5566",
    email: "sarah.j@outlook.com",
    membership: MembershipType.VIP,
    loyaltyPoints: 680,
    sessionCount: 22,
    totalSpent: 1850.00,
    joinedDate: "2025-11-05"
  },
  {
    id: "cust_3",
    name: "Marcus Holloway",
    phone: "+251 933 17 8899",
    email: "marcus.dedsec@gmail.com",
    membership: MembershipType.Gold,
    loyaltyPoints: 2400,
    sessionCount: 74,
    totalSpent: 7100.00,
    joinedDate: "2025-05-18"
  },
  {
    id: "cust_4",
    name: "Chloe Frazer",
    phone: "+251 944 18 7711",
    email: "chloe.treasure@frazer.org",
    membership: MembershipType.Regular,
    loyaltyPoints: 120,
    sessionCount: 5,
    totalSpent: 360.00,
    joinedDate: "2026-02-14"
  }
];

export const demoStations: Station[] = [
  {
    id: "station_1",
    name: "Station 01 Pro (VVIP)",
    type: ConsoleType.PS5Pro,
    ratePerHour: 150.00,
    controllersCount: 4,
    status: StationStatus.Available,
    currentSession: null
  },
  {
    id: "station_2",
    name: "Station 02 (VIP)",
    type: ConsoleType.PS5,
    ratePerHour: 100.00,
    controllersCount: 2,
    status: StationStatus.Available,
    currentSession: null
  },
  {
    id: "station_3",
    name: "Station 03",
    type: ConsoleType.PS5,
    ratePerHour: 100.00,
    controllersCount: 2,
    status: StationStatus.Available,
    currentSession: null
  },
  {
    id: "station_4",
    name: "Station 04 (Standard)",
    type: ConsoleType.PS4Pro,
    ratePerHour: 60.00,
    controllersCount: 2,
    status: StationStatus.Available,
    currentSession: null
  }
];

export const demoReservations: Reservation[] = [
  {
    id: "res_1",
    stationId: "station_2",
    stationName: "Station 02 (VIP)",
    customerId: "cust_2",
    customerName: "Sarah Jenkins",
    customerPhone: "+251 922 04 5566",
    date: getRelativeDateString(0),
    startTime: "18:00",
    endTime: "20:00",
    status: "Confirmed",
    notes: "Wants extra wireless controllers charged."
  }
];

export const demoInventory: InventoryItem[] = [
  { id: "inv_1", name: "Coca-Cola Classic", category: "Drink", stock: 45, minStock: 15, price: 25.00, cost: 12.00 },
  { id: "inv_2", name: "Monster Energy Draft", category: "Drink", stock: 18, minStock: 5, price: 75.00, cost: 45.00 },
  { id: "inv_3", name: "Pringles Sour Cream", category: "Snack", stock: 24, minStock: 8, price: 65.00, cost: 40.00 },
  { id: "inv_4", name: "Doritos Nacho Cheese", category: "Snack", stock: 15, minStock: 5, price: 50.00, cost: 30.00 }
];

export const demoEmployees: Employee[] = [
  { id: "emp_1", name: "Lounge Administrator", role: EmployeeRole.Admin, phone: "+251 911 22 3344", status: "Active", attendanceCount: 156, rating: 4.9, shift: "All-Day Access" },
  { id: "emp_2", name: "Kidus Daniel", role: EmployeeRole.Manager, phone: "+251 922 18 9900", status: "Active", attendanceCount: 42, rating: 4.8, shift: "04:00 PM - 12:00 AM" },
  { id: "emp_3", name: "Eskinder Yohannes", role: EmployeeRole.Staff, phone: "+251 933 45 6677", status: "Off-duty", attendanceCount: 12, rating: 4.5, shift: "12:00 AM - 08:00 AM" }
];
