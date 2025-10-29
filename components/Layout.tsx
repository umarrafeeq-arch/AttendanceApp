
import React, { useState } from 'react';
import { Page } from '../types';
import { useAppContext } from '../App';
import { HomePage, HistoryPage, ProfilePage, SettingsPage } from './Pages';
import { HomeIcon, HistoryIcon, ProfileIcon, SettingsIcon, DefaultUserIcon } from './common';

const defaultProfilePic = "data:image/svg+xml,%3Csvg viewBox='0 0 24 24' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M12 12C14.7614 12 17 9.76142 17 7C17 4.23858 14.7614 2 12 2C9.23858 2 7 4.23858 7 7C7 9.76142 9.23858 12 12 12ZM12 14C6.47715 14 2 18.4772 2 24H22C22 18.4772 17.5228 14 12 14Z' fill='%238E8E93'/%3E%3C/svg%3E";


// Header Component
const Header: React.FC<{ title: string }> = ({ title }) => {
    const { appSettings } = useAppContext();
    return (
        <header className="sticky top-0 z-10 flex justify-between items-center p-4 md:px-6 bg-light-card/80 dark:bg-dark-card/80 backdrop-blur-sm border-b border-light-border dark:border-dark-border">
            <h1 className="text-2xl md:text-3xl font-bold text-light-text dark:text-dark-text capitalize">{title}</h1>
            <div className="flex items-center gap-3">
                <span className="hidden sm:block text-light-text-secondary dark:text-dark-text-secondary font-medium">
                    Welcome, {appSettings.userName.charAt(0).toUpperCase() + appSettings.userName.slice(1)}!
                </span>
                <img 
                    src={appSettings.profilePic || defaultProfilePic} 
                    alt="Profile" 
                    className="w-10 h-10 rounded-full object-cover border-2 border-light-border dark:border-dark-border" 
                />
            </div>
        </header>
    );
};

// BottomNav Component
const BottomNav: React.FC<{ activePage: Page; setPage: (page: Page) => void }> = ({ activePage, setPage }) => {
    const navItems = [
        { id: 'home', label: 'Home', icon: HomeIcon },
        { id: 'history', label: 'History', icon: HistoryIcon },
        { id: 'profile', label: 'Profile', icon: ProfileIcon },
        { id: 'settings', label: 'Settings', icon: SettingsIcon },
    ];

    return (
        <nav className="fixed bottom-4 left-1/2 -translate-x-1/2 w-[calc(100%-2rem)] max-w-md z-50">
            <div className="flex justify-around bg-light-card/80 dark:bg-dark-card/80 backdrop-blur-lg border border-light-border dark:border-dark-border shadow-2xl rounded-2xl p-2">
                {navItems.map(item => (
                    <button
                        key={item.id}
                        onClick={() => setPage(item.id as Page)}
                        className={`flex-1 flex flex-col items-center gap-1 p-2 rounded-xl transition-all duration-200 ${activePage === item.id ? 'bg-primary/10 text-primary' : 'text-light-text-secondary dark:text-dark-text-secondary'}`}
                    >
                        <item.icon className="w-6 h-6" />
                        <span className="text-xs font-semibold">{item.label}</span>
                    </button>
                ))}
            </div>
        </nav>
    );
};


// MainLayout Component
const MainLayout: React.FC<{onLogout: () => void}> = ({onLogout}) => {
    const [activePage, setActivePage] = useState<Page>('home');

    const renderPage = () => {
        switch (activePage) {
            case 'history': return <HistoryPage />;
            case 'profile': return <ProfilePage />;
            case 'settings': return <SettingsPage onLogout={onLogout} />;
            case 'home':
            default:
                return <HomePage />;
        }
    };

    return (
        <div className="max-w-3xl mx-auto bg-light-card dark:bg-dark-card min-h-screen shadow-lg">
            <Header title={activePage} />
            <main className="pb-28">
                {renderPage()}
            </main>
            <BottomNav activePage={activePage} setPage={setActivePage} />
        </div>
    );
};

export default MainLayout;
