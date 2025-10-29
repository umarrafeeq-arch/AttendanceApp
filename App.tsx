
import React, { useState, useEffect, createContext, useContext, useCallback, useMemo, ReactNode } from 'react';
import { AppSettings, AttendanceEntry, Page, ModalState, ToastState } from './types';
import { getTodayKey, calculateHours } from './utils';
import AuthScreen from './components/AuthScreen';
import MainLayout from './components/Layout';
import { Toast } from './components/common';

// Default values
const defaultSettings: AppSettings = {
  userName: '', dutyStart: '09:00', graceMinutes: 15, theme: 'light',
  email: '', phone: '', dob: '', address: '', profilePic: null
};

// Context Creation
const AppContext = createContext<any>(null);

export const useAppContext = () => {
    return useContext(AppContext);
};

// Provider Component
const AppProvider = ({ children }: { children: ReactNode }) => {
    const [currentUser, setCurrentUser] = useState<string | null>(() => localStorage.getItem('attendanceAppCurrentUser'));
    
    const [appSettings, setAppSettings] = useState<AppSettings>(defaultSettings);
    const [attendanceData, setAttendanceData] = useState<AttendanceEntry[]>([]);
    const [customLeaveTypes, setCustomLeaveTypes] = useState<string[]>([]);

    const [modal, setModal] = useState<ModalState>({ type: null });
    const [toast, setToast] = useState<ToastState | null>(null);

    useEffect(() => {
        if (currentUser) {
            try {
                const settingsStr = localStorage.getItem(`appSettings_${currentUser}`);
                const settings = settingsStr ? { ...defaultSettings, ...JSON.parse(settingsStr) } : { ...defaultSettings, userName: currentUser };
                setAppSettings(settings);

                const dataStr = localStorage.getItem(`attendanceData_${currentUser}`);
                setAttendanceData(dataStr ? JSON.parse(dataStr) : []);

                const leavesStr = localStorage.getItem(`customLeaveTypes_${currentUser}`);
                setCustomLeaveTypes(leavesStr ? JSON.parse(leavesStr) : []);

                document.documentElement.classList.toggle('dark', settings.theme === 'dark');
            } catch (error) {
                console.error("Failed to load user data:", error);
                showToast("Failed to load user data", "error");
            }
        } else {
            setAppSettings(defaultSettings);
            setAttendanceData([]);
            setCustomLeaveTypes([]);
        }
    }, [currentUser]);

    const showToast = (message: string, type: ToastState['type'] = 'info') => {
        setToast({ message, type });
        setTimeout(() => setToast(null), 3000);
    };

    const saveData = useCallback((key: string, data: any) => {
        if (!currentUser) return;
        try {
            localStorage.setItem(`${key}_${currentUser}`, JSON.stringify(data));
        } catch (error) {
            console.error(`Failed to save ${key}:`, error);
            showToast(`Failed to save ${key}`, "error");
        }
    }, [currentUser]);

    const handleSetAttendanceData = useCallback((data: AttendanceEntry[]) => {
        const sortedData = [...data].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
        setAttendanceData(sortedData);
        saveData('attendanceData', sortedData);
    }, [saveData]);

    const todaysEntry = useMemo(() => {
        const todayKey = getTodayKey();
        return attendanceData.find(e => e.date === todayKey);
    }, [attendanceData]);

    const checkIn = useCallback(() => {
        if (todaysEntry) {
            showToast("Attendance already marked for today.", "error");
            return;
        }
        const now = new Date();
        const todayKey = getTodayKey();
        const [h, m] = appSettings.dutyStart.split(':').map(Number);
        const graceTime = new Date();
        graceTime.setHours(h, m + appSettings.graceMinutes, 0, 0);

        const status = now <= graceTime ? 'Present' : 'Late';
        const newEntry: AttendanceEntry = { date: todayKey, checkIn: now.toLocaleTimeString('en-US'), checkOut: null, status, totalHours: null, reason: null };

        if (status === 'Late') {
            setModal({ type: 'lateReason', data: newEntry });
        } else {
            handleSetAttendanceData([newEntry, ...attendanceData]);
            showToast("Checked In: Present", "success");
        }
    }, [todaysEntry, appSettings, attendanceData, handleSetAttendanceData]);

    const checkOut = useCallback(() => {
        if (!todaysEntry || !todaysEntry.checkIn) {
            showToast("You must check-in first.", "error");
            return;
        }
        if (todaysEntry.checkOut) {
            showToast("You have already checked out.", "error");
            return;
        }

        const now = new Date();
        const checkOutTime = now.toLocaleTimeString('en-US');
        const updatedEntry = { ...todaysEntry, checkOut: checkOutTime, totalHours: calculateHours(todaysEntry.checkIn, checkOutTime) };

        const newData = attendanceData.map(e => e.date === updatedEntry.date ? updatedEntry : e);
        handleSetAttendanceData(newData);
        showToast(`Checked Out. Total Hours: ${updatedEntry.totalHours}`, "success");

    }, [todaysEntry, attendanceData, handleSetAttendanceData]);
    
    const value = {
        currentUser, setCurrentUser,
        appSettings, setAppSettings,
        attendanceData, setAttendanceData: handleSetAttendanceData,
        customLeaveTypes, setCustomLeaveTypes,
        modal, setModal,
        showToast,
        saveData,
        todaysEntry,
        checkIn, checkOut
    };

    return (
        <AppContext.Provider value={value}>
            {children}
            {toast && <Toast message={toast.message} type={toast.type} />}
        </AppContext.Provider>
    );
};

// Fix: Refactor App to use a child component that consumes the context.
// This simplifies state management, removes redundant state, and fixes
// a circular dependency issue that caused a misleading TypeScript error.
const AppContent: React.FC = () => {
    const context = useAppContext();

    if (!context) {
        return <div className="flex items-center justify-center min-h-screen">Loading...</div>;
    }
    
    const { currentUser, setCurrentUser } = context;

    const handleLoginSuccess = (username: string) => {
        localStorage.setItem('attendanceAppCurrentUser', username);
        setCurrentUser(username);
    }
    
    const handleLogout = () => {
        localStorage.removeItem('attendanceAppCurrentUser');
        setCurrentUser(null);
    }

    return (
        <>
            {currentUser ? (
                 <MainLayout onLogout={handleLogout} />
            ) : (
                <AuthScreen onLoginSuccess={handleLoginSuccess} />
            )}
        </>
    );
};


// Main App Component
function App() {
    return (
        <AppProvider>
            <AppContent />
        </AppProvider>
    );
}

export default App;
