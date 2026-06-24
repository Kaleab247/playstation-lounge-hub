export enum StationStatus {
  Available = 'Available',
  Occupied = 'Occupied',
  Reserved = 'Reserved',
  Maintenance = 'Maintenance'
}

export enum ConsoleType {
  PS5 = 'PlayStation 5 Standard',
  PS5Pro = 'PlayStation 5 Pro',
  PS4Pro = 'PlayStation 4 Pro',
  PSVR2 = 'PlayStation VR2 Setup'
}

export interface Session {
  startTime: string; // ISO string
  elapsedSeconds: number;
  customerId: string | null;
  customerName: string | null;
  pricingType: 'Hourly' | 'Fixed' | 'Promo3Hours' | 'Promo5Hours';
  paused: boolean;
  pausedAt: string | null;
  accruedPauseSeconds: number;
  notes?: string;
  gamesPlayed?: number;
  addedSnacks: Array<{
    itemId: string;
    name: string;
    quantity: number;
    price: number;
  }>;
}

export interface Station {
  id: string;
  name: string; // e.g., "Station 01"
  type: ConsoleType;
  ratePerHour: number;
  controllersCount: number;
  status: StationStatus;
  currentSession: Session | null;
}

export enum MembershipType {
  Regular = 'Regular',
  VIP = 'VIP Silver',
  Gold = 'VIP Gold'
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  email: string;
  membership: MembershipType;
  loyaltyPoints: number;
  sessionCount: number;
  totalSpent: number;
  joinedDate: string;
}

export interface Reservation {
  id: string;
  stationId: string;
  stationName: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:MM
  endTime: string; // HH:MM
  status: 'Pending' | 'Confirmed' | 'Completed' | 'Cancelled';
  notes?: string;
}

export interface InventoryItem {
  id: string;
  name: string;
  category: 'Drink' | 'Snack' | 'Accessory' | 'Service';
  stock: number;
  minStock: number; // Low stock alert threshold
  price: number;
  cost: number;
}

export enum EmployeeRole {
  Admin = 'Administrator',
  Manager = 'Shift Manager',
  Staff = 'Staff / Host'
}

export interface Employee {
  id: string;
  name: string;
  role: EmployeeRole;
  phone: string;
  status: 'Active' | 'Off-duty' | 'On Break';
  attendanceCount: number;
  rating: number; // e.g., 4.8
  shift: string; // e.g., "08:00 AM - 04:00 PM"
}

export interface Transaction {
  id: string;
  stationId?: string;
  stationName?: string;
  customerId?: string;
  customerName?: string;
  type: 'Gaming' | 'Inventory' | 'Combined';
  gamingDurationMinutes?: number;
  roundsPlayed?: number;
  gamingAmount: number;
  inventoryAmount: number;
  discountAmount: number;
  taxAmount: number;
  totalAmount: number;
  paymentMethod: 'Cash' | 'Mobile Payment' | 'Bank Transfer';
  timestamp: string; // ISO string
}

export interface ActivityLog {
  id: string;
  timestamp: string;
  actor: string;
  role: string;
  action: string;
  category: 'System' | 'Billing' | 'Stations' | 'Inventory' | 'Employees';
  type: 'info' | 'warning' | 'security';
}

export interface SystemNotification {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'warning' | 'error' | 'success';
  timestamp: string;
  read: boolean;
}

export interface SystemSettings {
  businessName: string;
  currencySymbol: string;
  taxRate: number; // percentage, e.g., 10
  defaultPS5Rate: number;
  defaultPS5ProRate: number;
  defaultPS4ProRate: number;
  defaultPSVR2Rate: number;
  vipDiscountPercent: number;
  goldDiscountPercent: number;
  pointsRatio: number; // points earned per dollar, e.g., 5
  autoBackupIntervalHours: number;
  isLightTheme: boolean;
  pricePerRound: number;
}
