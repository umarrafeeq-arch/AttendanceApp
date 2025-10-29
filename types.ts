
export interface AttendanceEntry {
  date: string; // YYYY-MM-DD
  checkIn: string | null;
  checkOut: string | null;
  status: string;
  totalHours: number | null;
  reason: string | null;
}

export interface AppSettings {
  userName: string;
  dutyStart: string; // HH:MM
  graceMinutes: number;
  theme: 'light' | 'dark';
  email: string;
  phone: string;
  dob: string;
  address: string;
  profilePic: string | null;
}

export type Page = 'home' | 'history' | 'profile' | 'settings';

export interface ModalState {
  type: 'edit' | 'lateReason' | 'leaveType' | null;
  data?: any;
}

export interface ToastState {
  message: string;
  type: 'success' | 'error' | 'info';
}
