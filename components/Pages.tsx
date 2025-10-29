
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useAppContext } from '../App';
import { HistoryCard, Modal, DefaultUserIcon } from './common';
import { AttendanceEntry, AppSettings } from '../types';
import { getTodayKey, exportToCSV, parseAndImportCSV } from '../utils';

// --- HOME PAGE ---
export const HomePage: React.FC = () => {
    const { checkIn, checkOut, setModal, attendanceData, todaysEntry } = useAppContext();
    const [time, setTime] = useState(new Date());

    useEffect(() => {
        const timer = setInterval(() => setTime(new Date()), 1000);
        return () => clearInterval(timer);
    }, []);

    const recentHistory = attendanceData.slice(0, 5);

    return (
        <div className="fade-in">
            <div className="p-6 text-center border-b border-light-border dark:border-dark-border">
                <div className="text-5xl font-bold text-light-text dark:text-dark-text">{time.toLocaleTimeString('en-US')}</div>
                <div className="text-lg text-light-text-secondary dark:text-dark-text-secondary mt-2">{time.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</div>
                <div className="grid grid-cols-1 gap-4 mt-6">
                    <button onClick={checkIn} disabled={!!todaysEntry} className="p-4 font-bold text-white bg-gradient-to-br from-green-500 to-green-600 rounded-xl shadow-lg disabled:opacity-50 disabled:cursor-not-allowed transition-transform active:scale-95">Check-In</button>
                    <button onClick={checkOut} disabled={!todaysEntry || !!todaysEntry.checkOut || !todaysEntry.checkIn} className="p-4 font-bold text-white bg-gradient-to-br from-red-500 to-red-600 rounded-xl shadow-lg disabled:opacity-50 disabled:cursor-not-allowed transition-transform active:scale-95">Check-Out</button>
                    <button onClick={() => setModal({ type: 'leaveType' })} disabled={!!todaysEntry} className="p-4 font-bold text-white bg-gradient-to-br from-yellow-500 to-yellow-600 rounded-xl shadow-lg disabled:opacity-50 disabled:cursor-not-allowed transition-transform active:scale-95">Mark Leave</button>
                </div>
            </div>
            <div className="p-6">
                <h3 className="text-xl font-bold mb-4 text-light-text dark:text-dark-text">Recent Activity</h3>
                <div className="space-y-4">
                    {recentHistory.length > 0 ? recentHistory.map(entry => <HistoryCard key={entry.date} entry={entry} />) : <p className="text-center text-light-text-secondary dark:text-dark-text-secondary">No recent activity.</p>}
                </div>
            </div>
        </div>
    );
};

// --- HISTORY PAGE ---
export const HistoryPage: React.FC = () => {
    const { attendanceData } = useAppContext();
    const summary = React.useMemo(() => {
        return attendanceData.reduce((acc, entry) => {
            if (entry.status === 'Present') acc.present++;
            else if (entry.status === 'Late') acc.late++;
            else acc.leave++;
            return acc;
        }, { present: 0, late: 0, leave: 0 });
    }, [attendanceData]);

    const todayRef = useRef<HTMLDivElement>(null);

    const scrollToToday = () => {
        todayRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

    return (
        <div className="p-6 fade-in">
            <div className="grid grid-cols-3 gap-4 text-center bg-light-bg dark:bg-dark-bg p-4 rounded-xl mb-6">
                <div>
                    <div className="text-2xl font-bold text-success">{summary.present}</div>
                    <div className="text-sm text-light-text-secondary dark:text-dark-text-secondary">Present</div>
                </div>
                <div>
                    <div className="text-2xl font-bold text-danger">{summary.late}</div>
                    <div className="text-sm text-light-text-secondary dark:text-dark-text-secondary">Late</div>
                </div>
                <div>
                    <div className="text-2xl font-bold text-purple">{summary.leave}</div>
                    <div className="text-sm text-light-text-secondary dark:text-dark-text-secondary">Leaves</div>
                </div>
            </div>
            <h3 className="text-xl font-bold mb-4 text-light-text dark:text-dark-text">Complete History</h3>
            <div className="space-y-4">
                 {attendanceData.length > 0 ? attendanceData.map(entry => {
                     const isToday = entry.date === getTodayKey();
                     return <div ref={isToday ? todayRef : null} key={entry.date}><HistoryCard entry={entry} /></div>
                 }) : <p className="text-center text-light-text-secondary dark:text-dark-text-secondary">No history found.</p>}
            </div>
             <button onClick={scrollToToday} className="fixed bottom-24 right-6 bg-primary text-white w-14 h-14 rounded-full flex items-center justify-center shadow-lg" title="Go to Today">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
            </button>
        </div>
    );
};

// --- PROFILE PAGE ---
export const ProfilePage: React.FC = () => {
    const { appSettings, setAppSettings, saveData, showToast } = useAppContext();
    const [formData, setFormData] = useState(appSettings);
    const fileInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        setFormData(appSettings);
    }, [appSettings]);
    
    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleProfilePicUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        if (!file.type.startsWith('image/')) {
            showToast("Please upload an image file.", "error"); return;
        }
        if (file.size > 2 * 1024 * 1024) { // 2MB limit
            showToast("Image size should be less than 2MB.", "error"); return;
        }
        const reader = new FileReader();
        reader.onload = (event) => {
            const base64String = event.target?.result as string;
            const newSettings = { ...formData, profilePic: base64String };
            setFormData(newSettings);
            setAppSettings(newSettings); // Optimistic update
        };
        reader.readAsDataURL(file);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setAppSettings(formData);
        saveData('appSettings', formData);
        showToast("Profile saved successfully!", "success");
    };

    const triggerFileSelect = () => fileInputRef.current?.click();

    return (
        <div className="p-6 fade-in">
            <div className="flex flex-col items-center mb-8">
                <div className="relative">
                    {formData.profilePic ? (
                         <img src={formData.profilePic} alt="Profile" className="w-32 h-32 rounded-full object-cover border-4 border-light-card dark:border-dark-card shadow-lg cursor-pointer" onClick={triggerFileSelect}/>
                    ) : (
                        <div onClick={triggerFileSelect} className="w-32 h-32 rounded-full bg-light-bg dark:bg-dark-bg flex items-center justify-center cursor-pointer border-4 border-light-card dark:border-dark-card shadow-lg">
                           <DefaultUserIcon className="w-20 h-20 text-secondary"/>
                        </div>
                    )}
                </div>
                <button onClick={triggerFileSelect} className="mt-2 font-semibold text-primary">Change Picture</button>
                <input type="file" ref={fileInputRef} onChange={handleProfilePicUpload} accept="image/*" className="hidden" />
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
                 <div><label className="font-semibold block mb-1">Name</label><input type="text" name="userName" value={formData.userName} onChange={handleChange} className="w-full p-3 bg-light-bg dark:bg-dark-bg border border-light-border dark:border-dark-border rounded-lg"/></div>
                 <div><label className="font-semibold block mb-1">Email</label><input type="email" name="email" value={formData.email} onChange={handleChange} className="w-full p-3 bg-light-bg dark:bg-dark-bg border border-light-border dark:border-dark-border rounded-lg"/></div>
                 <div><label className="font-semibold block mb-1">Phone</label><input type="tel" name="phone" value={formData.phone} onChange={handleChange} className="w-full p-3 bg-light-bg dark:bg-dark-bg border border-light-border dark:border-dark-border rounded-lg"/></div>
                 <div><label className="font-semibold block mb-1">Date of Birth</label><input type="date" name="dob" value={formData.dob} onChange={handleChange} className="w-full p-3 bg-light-bg dark:bg-dark-bg border border-light-border dark:border-dark-border rounded-lg"/></div>
                 <div><label className="font-semibold block mb-1">Address</label><textarea name="address" value={formData.address} onChange={handleChange} rows={3} className="w-full p-3 bg-light-bg dark:bg-dark-bg border border-light-border dark:border-dark-border rounded-lg"/></div>
                 <button type="submit" className="w-full p-4 font-bold text-white bg-success rounded-xl shadow-lg transition-transform active:scale-95">Save Profile</button>
            </form>
        </div>
    );
};


// --- SETTINGS PAGE ---
export const SettingsPage: React.FC<{onLogout: () => void}> = ({onLogout}) => {
    const { appSettings, setAppSettings, customLeaveTypes, setCustomLeaveTypes, setAttendanceData, saveData, showToast, currentUser } = useAppContext();
    const [timings, setTimings] = useState({ dutyStart: appSettings.dutyStart, graceMinutes: appSettings.graceMinutes });
    const [newLeaveName, setNewLeaveName] = useState('');
    const importFileRef = useRef<HTMLInputElement>(null);

    const handleThemeToggle = (e: React.ChangeEvent<HTMLInputElement>) => {
        const newTheme = e.target.checked ? 'dark' : 'light';
        document.documentElement.classList.toggle('dark', newTheme === 'dark');
        const newSettings = { ...appSettings, theme: newTheme };
        setAppSettings(newSettings);
        saveData('appSettings', newSettings);
    };

    const saveTimings = () => {
        const grace = Number(timings.graceMinutes);
        if (isNaN(grace) || grace < 0) {
            showToast("Grace time must be a positive number.", "error"); return;
        }
        const newSettings = { ...appSettings, ...timings };
        setAppSettings(newSettings);
        saveData('appSettings', newSettings);
        showToast("Timings saved successfully!", "success");
    };
    
    const addLeaveType = () => {
        const trimmedName = newLeaveName.trim();
        if (!trimmedName) { showToast("Please enter a leave name.", "error"); return; }
        if (customLeaveTypes.includes(trimmedName)) { showToast("This leave type already exists.", "error"); return; }
        const newLeaves = [...customLeaveTypes, trimmedName];
        setCustomLeaveTypes(newLeaves);
        saveData('customLeaveTypes', newLeaves);
        setNewLeaveName('');
        showToast("Custom leave type added.", "success");
    };

    const deleteLeaveType = (index: number) => {
        if (window.confirm(`Are you sure you want to delete "${customLeaveTypes[index]}"?`)) {
            const newLeaves = customLeaveTypes.filter((_, i) => i !== index);
            setCustomLeaveTypes(newLeaves);
            saveData('customLeaveTypes', newLeaves);
            showToast("Leave type deleted.", "info");
        }
    };
    
    const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (event) => {
            const text = event.target?.result as string;
            const importedData = parseAndImportCSV(text);
            if (importedData) {
                if (window.confirm(`Import ${importedData.length} records? This will overwrite existing data.`)) {
                    setAttendanceData(importedData);
                    showToast("Data imported successfully!", "success");
                }
            } else {
                showToast("Failed to parse CSV file. Please check the format.", "error");
            }
        };
        reader.readAsText(file);
        e.target.value = ''; // Reset file input
    };

    const clearAllData = () => {
        if (window.confirm("DANGER! This will delete all attendance data for your account. This action cannot be undone. Proceed?")) {
            setAttendanceData([]);
            showToast("All attendance data has been cleared.", "info");
        }
    };

    return (
        <div className="p-6 space-y-8 fade-in">
            <SettingsGroup title="Theme">
                <div className="flex justify-between items-center bg-light-bg dark:bg-dark-bg p-3 rounded-lg">
                    <label className="font-semibold">Dark Mode</label>
                    <label className="relative inline-flex items-center cursor-pointer">
                        <input type="checkbox" checked={appSettings.theme === 'dark'} onChange={handleThemeToggle} className="sr-only peer"/>
                        <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-primary"></div>
                    </label>
                </div>
            </SettingsGroup>

            <SettingsGroup title="Timings">
                <div className="space-y-4">
                    <div><label className="font-semibold block mb-1">Duty Start Time</label><input type="time" value={timings.dutyStart} onChange={e => setTimings({...timings, dutyStart: e.target.value})} className="w-full p-3 bg-light-bg dark:bg-dark-bg border border-light-border dark:border-dark-border rounded-lg"/></div>
                    <div><label className="font-semibold block mb-1">Grace Time (minutes)</label><input type="number" min="0" value={timings.graceMinutes} onChange={e => setTimings({...timings, graceMinutes: Number(e.target.value)})} className="w-full p-3 bg-light-bg dark:bg-dark-bg border border-light-border dark:border-dark-border rounded-lg"/></div>
                </div>
                 <button onClick={saveTimings} className="mt-4 w-full p-3 font-bold text-white bg-primary rounded-xl shadow-lg transition-transform active:scale-95">Save Timings</button>
            </SettingsGroup>
            
            <SettingsGroup title="Custom Leave Types">
                <div className="flex gap-2">
                    <input type="text" value={newLeaveName} onChange={e => setNewLeaveName(e.target.value)} placeholder="e.g., Annual Leave" className="flex-grow p-3 bg-light-bg dark:bg-dark-bg border border-light-border dark:border-dark-border rounded-lg"/>
                    <button onClick={addLeaveType} className="p-3 font-bold text-white bg-success rounded-lg shadow-lg">+</button>
                </div>
                <div className="mt-4 space-y-2">
                    {customLeaveTypes.map((leave, index) => (
                        <div key={index} className="flex justify-between items-center bg-light-bg dark:bg-dark-bg p-3 rounded-lg">
                            <span className="font-medium">{leave}</span>
                            <button onClick={() => deleteLeaveType(index)} className="text-sm font-bold text-danger">Delete</button>
                        </div>
                    ))}
                </div>
            </SettingsGroup>
            
            <SettingsGroup title="Data Management">
                <div className="grid grid-cols-2 gap-4">
                    <button onClick={() => exportToCSV(useAppContext().attendanceData, appSettings)} className="p-3 font-bold text-white bg-green-700 rounded-xl shadow-lg">Export</button>
                    <button onClick={() => importFileRef.current?.click()} className="p-3 font-bold text-white bg-blue-700 rounded-xl shadow-lg">Import</button>
                    <input type="file" ref={importFileRef} onChange={handleImport} accept=".csv" className="hidden"/>
                </div>
                 <button onClick={clearAllData} className="mt-4 w-full p-3 font-bold text-white bg-danger rounded-xl shadow-lg transition-transform active:scale-95">Clear All Data</button>
            </SettingsGroup>

            <SettingsGroup title="Account">
                 <button onClick={onLogout} className="w-full p-3 font-bold text-white bg-danger rounded-xl shadow-lg transition-transform active:scale-95">Logout</button>
            </SettingsGroup>
             <div className="text-center text-sm text-light-text-secondary dark:text-dark-text-secondary">Developed by <a href="#" target="_blank" className="font-semibold text-primary">umarrafeeq</a></div>
        </div>
    );
};

const SettingsGroup: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
    <div>
        <h3 className="text-lg font-bold pb-2 mb-3 border-b border-light-border dark:border-dark-border">{title}</h3>
        {children}
    </div>
);

