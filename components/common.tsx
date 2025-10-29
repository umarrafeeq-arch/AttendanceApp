
import React, { useState, useEffect } from 'react';
import { AttendanceEntry, AppSettings } from '../types';
import { useAppContext } from '../App';
import { calculateHours, getTodayKey } from '../utils';

// --- TOAST ---
interface ToastProps {
  message: string;
  type: 'success' | 'error' | 'info';
}
export const Toast: React.FC<ToastProps> = ({ message, type }) => {
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        setVisible(true);
        const timer = setTimeout(() => setVisible(false), 2700);
        return () => clearTimeout(timer);
    }, [message, type]);

    const baseClasses = "fixed top-5 left-1/2 -translate-x-1/2 px-6 py-3 rounded-lg text-white font-semibold shadow-lg transition-all duration-300 z-[100]";
    const typeClasses = {
        success: 'bg-success',
        error: 'bg-danger',
        info: 'bg-info',
    };

    return (
        <div className={`${baseClasses} ${typeClasses[type]} ${visible ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-5'}`}>
            {message}
        </div>
    );
};

// --- HISTORY CARD ---
interface HistoryCardProps {
  entry: AttendanceEntry;
}
export const HistoryCard: React.FC<HistoryCardProps> = ({ entry }) => {
    const { setModal } = useAppContext();
    
    const statusStyles: { [key: string]: string } = {
        'Present': 'border-success', 'Late': 'border-danger',
        'Sick Leave': 'border-purple', 'Casual Leave': 'border-warning',
        'Week Off': 'border-secondary', 'default': 'border-info'
    };
    
    const statusType = entry.status.replace(' ', '');
    const borderColor = statusStyles[entry.status] || statusStyles.default;

    return (
        <div className={`bg-light-card dark:bg-dark-card border-l-4 ${borderColor} rounded-lg p-4 shadow-md grid grid-cols-[1fr_auto] gap-x-4 gap-y-2`}>
            <div className="col-span-1 flex items-center gap-2">
                <p className="font-bold text-light-text dark:text-dark-text">
                    {new Date(entry.date + 'T00:00:00Z').toLocaleDateString('en-US', { month: 'short', day: 'numeric', weekday: 'long', timeZone: 'UTC' })}
                </p>
                <strong className="text-sm">({entry.status})</strong>
                 {entry.reason && <span title={entry.reason}>💬</span>}
            </div>
            <button onClick={() => setModal({ type: 'edit', data: entry })} className="col-start-2 row-start-1 bg-primary/10 text-primary text-sm font-semibold px-3 py-1 rounded-md">Edit</button>
            <div className="col-span-2 grid grid-cols-3 text-center text-sm mt-2">
                <div>
                    <div className="text-light-text-secondary dark:text-dark-text-secondary text-xs">Check-In</div>
                    <div className="font-semibold text-light-text dark:text-dark-text">{entry.checkIn || 'N/A'}</div>
                </div>
                <div>
                    <div className="text-light-text-secondary dark:text-dark-text-secondary text-xs">Check-Out</div>
                    <div className="font-semibold text-light-text dark:text-dark-text">{entry.checkOut || 'N/A'}</div>
                </div>
                <div>
                    <div className="text-light-text-secondary dark:text-dark-text-secondary text-xs">Hours</div>
                    <div className="font-semibold text-light-text dark:text-dark-text">{entry.totalHours ?? '0.0'}</div>
                </div>
            </div>
        </div>
    );
};

// --- MODAL ---
export const Modal: React.FC = () => {
    const { modal, setModal, attendanceData, setAttendanceData, showToast, customLeaveTypes } = useAppContext();
    
    const handleClose = () => setModal({ type: null });

    if (!modal.type) return null;

    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={handleClose}>
            <div className="bg-light-card dark:bg-dark-card rounded-2xl shadow-xl w-full max-w-md p-6" onClick={e => e.stopPropagation()}>
                <div className="flex justify-between items-center pb-3 border-b border-light-border dark:border-dark-border">
                    <h2 className="text-xl font-bold">
                        {modal.type === 'edit' && `Edit Entry for ${new Date(modal.data.date + 'T00:00:00Z').toLocaleDateString('en-US', {timeZone: 'UTC'})}`}
                        {modal.type === 'lateReason' && 'Reason for being Late?'}
                        {modal.type === 'leaveType' && 'Mark Leave'}
                    </h2>
                    <button onClick={handleClose} className="text-2xl">&times;</button>
                </div>
                <div className="mt-4">
                    {modal.type === 'edit' && <EditModalContent entry={modal.data} />}
                    {modal.type === 'lateReason' && <LateReasonModalContent entry={modal.data} />}
                    {modal.type === 'leaveType' && <LeaveTypeModalContent />}
                </div>
            </div>
        </div>
    );
};

const EditModalContent: React.FC<{ entry: AttendanceEntry }> = ({ entry }) => {
    const { setAttendanceData, attendanceData, showToast, setModal, customLeaveTypes } = useAppContext();
    const [formData, setFormData] = useState(entry);
    const leaveTypes = ['Present', 'Late', 'Sick Leave', 'Casual Leave', 'Week Off', ...customLeaveTypes];
    
    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const updatedEntry = {
            ...formData,
            totalHours: calculateHours(formData.checkIn, formData.checkOut)
        };
        const newData = attendanceData.map(item => item.date === entry.date ? updatedEntry : item);
        setAttendanceData(newData);
        showToast("Entry updated successfully!", "success");
        setModal({type: null});
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-4">
             <div><label className="font-semibold block mb-1">Status</label><select value={formData.status} onChange={e => setFormData({...formData, status: e.target.value})} className="w-full p-3 bg-light-bg dark:bg-dark-bg border border-light-border dark:border-dark-border rounded-lg"><option disabled>Select Status</option>{leaveTypes.map(lt => <option key={lt} value={lt}>{lt}</option>)}</select></div>
             <div><label className="font-semibold block mb-1">Check-In</label><input type="text" value={formData.checkIn || ''} onChange={e => setFormData({...formData, checkIn: e.target.value})} className="w-full p-3 bg-light-bg dark:bg-dark-bg border border-light-border dark:border-dark-border rounded-lg"/></div>
             <div><label className="font-semibold block mb-1">Check-Out</label><input type="text" value={formData.checkOut || ''} onChange={e => setFormData({...formData, checkOut: e.target.value})} className="w-full p-3 bg-light-bg dark:bg-dark-bg border border-light-border dark:border-dark-border rounded-lg"/></div>
             {formData.reason && <p className="text-sm bg-light-bg dark:bg-dark-bg p-2 rounded">Reason: {formData.reason}</p>}
             <button type="submit" className="w-full p-3 font-bold text-white bg-primary rounded-xl shadow-lg">Save Changes</button>
        </form>
    );
};

const LateReasonModalContent: React.FC<{ entry: AttendanceEntry }> = ({ entry }) => {
    const { setAttendanceData, attendanceData, showToast, setModal } = useAppContext();
    const [reason, setReason] = useState('');

    const handleSave = (skip = false) => {
        const newEntry = { ...entry, reason: skip ? null : reason };
        setAttendanceData([newEntry, ...attendanceData]);
        showToast("Checked In: Late", "error");
        setModal({type: null});
    };
    
    return (
        <div className="space-y-4">
             <div><label className="font-semibold block mb-1">Comment (optional)</label><textarea value={reason} onChange={e => setReason(e.target.value)} rows={3} className="w-full p-3 bg-light-bg dark:bg-dark-bg border border-light-border dark:border-dark-border rounded-lg"/></div>
            <div className="flex flex-col gap-2">
                 <button onClick={() => handleSave(false)} className="w-full p-3 font-bold text-white bg-primary rounded-xl shadow-lg">Save</button>
                 <button onClick={() => handleSave(true)} className="w-full p-3 font-bold text-white bg-secondary rounded-xl shadow-lg">Skip</button>
            </div>
        </div>
    );
};

const LeaveTypeModalContent: React.FC = () => {
    const { setAttendanceData, attendanceData, showToast, setModal, customLeaveTypes } = useAppContext();
    const defaultLeaves = ['Sick Leave', 'Casual Leave', 'Week Off'];
    const allLeaves = [...defaultLeaves, ...customLeaveTypes];

    const handleMarkLeave = (leaveType: string) => {
        const todayKey = getTodayKey();
        const newEntry: AttendanceEntry = { date: todayKey, status: leaveType, checkIn: null, checkOut: null, totalHours: null, reason: null };
        setAttendanceData([newEntry, ...attendanceData]);
        showToast(`Marked as ${leaveType}`, "info");
        setModal({type: null});
    };
    
    return (
        <div className="grid grid-cols-2 gap-4">
            {allLeaves.map(leave => (
                <button key={leave} onClick={() => handleMarkLeave(leave)} className="p-4 font-semibold bg-light-bg dark:bg-dark-bg rounded-lg shadow-sm">{leave}</button>
            ))}
        </div>
    );
};


// --- ICONS ---
export const HomeIcon: React.FC<{ className?: string }> = ({ className }) => (<svg className={className} strokeWidth="2" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path><polyline points="9 22 9 12 15 12 15 22"></polyline></svg>);
export const HistoryIcon: React.FC<{ className?: string }> = ({ className }) => (<svg className={className} strokeWidth="2" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>);
export const ProfileIcon: React.FC<{ className?: string }> = ({ className }) => (<svg className={className} strokeWidth="2" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>);
export const SettingsIcon: React.FC<{ className?: string }> = ({ className }) => (<svg className={className} strokeWidth="2" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-2 2 2 2 0 01-2-2v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83 0 2 2 0 010-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 01-2-2 2 2 0 012-2h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 010-2.83 2 2 0 012.83 0l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 012-2 2 2 0 012 2v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 0 2 2 0 010 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9a1.65 1.65 0 001.51 1H21a2 2 0 012 2 2 2 0 01-2 2h-.09a1.65 1.65 0 00-1.51 1z"></path></svg>);
export const DefaultUserIcon: React.FC<{ className?: string }> = ({ className }) => (<svg className={className} viewBox='0 0 24 24' fill="currentColor"><path d='M12 12C14.7614 12 17 9.76142 17 7C17 4.23858 14.7614 2 12 2C9.23858 2 7 4.23858 7 7C7 9.76142 9.23858 12 12 12ZM12 14C6.47715 14 2 18.4772 2 24H22C22 18.4772 17.5228 14 12 14Z'/></svg>);

// Render modal conditionally in a portal or at top level of App
// In App.tsx:
// import { Modal } from './components/common';
// ...
// return (
//   <AppContext.Provider value={value}>
//     {children}
//     <Modal /> 
//   </AppContext.Provider>
// );
// In main App component:
// <AppProvider>
//   ...
//   <Modal />
// </AppProvider>
// For simplicity, I've placed the logic inside the component itself.
// The main App.tsx should now render <Modal /> alongside toast for it to be globally available.

// To use modal: call `setModal({ type: 'edit', data: entry })` from anywhere.

// This file structure has a potential issue: a circular dependency if AppContext uses common components and common components use AppContext.
// A common solution is to have a separate ModalManager component at the top level, or pass down handlers instead of the full context.
// For this single-file-like conversion, having the context consumer inside the component is simpler to reason about. Let's assume the build system can handle this.
