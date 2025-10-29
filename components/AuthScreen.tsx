
import React, { useState, FormEvent } from 'react';
import { useAppContext } from '../App';

interface AuthScreenProps {
  onLoginSuccess: (username: string) => void;
}

const AuthScreen: React.FC<AuthScreenProps> = ({ onLoginSuccess }) => {
    const [isLogin, setIsLogin] = useState(true);
    const { showToast } = useAppContext();
    
    const [loginUsername, setLoginUsername] = useState('');
    const [loginPassword, setLoginPassword] = useState('');
    const [registerUsername, setRegisterUsername] = useState('');
    const [registerPassword, setRegisterPassword] = useState('');
    
    const getAuthUsers = (): Record<string, string> => {
      try {
        const users = localStorage.getItem('attendanceAppUsers');
        return users ? JSON.parse(users) : {};
      } catch (e) {
        console.error(e);
        return {};
      }
    };
    
    const handleLogin = (e: FormEvent) => {
        e.preventDefault();
        const users = getAuthUsers();
        const username = loginUsername.trim().toLowerCase();
        if (users[username] && users[username] === loginPassword) {
            onLoginSuccess(username);
        } else {
            showToast("Invalid username or password.", "error");
        }
    };

    const handleRegister = (e: FormEvent) => {
        e.preventDefault();
        const users = getAuthUsers();
        const username = registerUsername.trim().toLowerCase();

        if (username.length < 3 || registerPassword.length < 4) {
            showToast("Username must be at least 3 characters, password at least 4.", "error");
            return;
        }
        if (users[username]) {
            showToast("Username already exists. Please login.", "error");
        } else {
            try {
                users[username] = registerPassword;
                localStorage.setItem('attendanceAppUsers', JSON.stringify(users));
                showToast("Registration successful! Please login.", "success");
                setIsLogin(true);
                setLoginUsername(username);
                setRegisterUsername('');
                setRegisterPassword('');
            } catch (e) {
                console.error(e);
                showToast("Registration failed due to storage error.", "error");
            }
        }
    };

    return (
        <div className="flex items-center justify-center min-h-screen p-4 bg-light-bg dark:bg-dark-bg">
            <div className="w-full max-w-sm mx-auto bg-light-card dark:bg-dark-card text-light-text dark:text-dark-text p-8 rounded-3xl shadow-2xl">
                <h1 className="text-3xl font-bold text-center mb-6">Attendance Tracker</h1>
                {isLogin ? (
                    <form onSubmit={handleLogin}>
                        <h2 className="text-2xl font-semibold mb-5 text-center">Login</h2>
                        <div className="mb-4">
                            <label className="block font-semibold mb-2" htmlFor="login-username">Username</label>
                            <input type="text" id="login-username" value={loginUsername} onChange={e => setLoginUsername(e.target.value)} required className="w-full p-3 bg-light-bg dark:bg-dark-bg border border-light-border dark:border-dark-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary" />
                        </div>
                        <div className="mb-6">
                            <label className="block font-semibold mb-2" htmlFor="login-password">Password</label>
                            <input type="password" id="login-password" value={loginPassword} onChange={e => setLoginPassword(e.target.value)} required className="w-full p-3 bg-light-bg dark:bg-dark-bg border border-light-border dark:border-dark-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary" />
                        </div>
                        <button type="submit" className="w-full bg-primary text-white p-4 rounded-lg font-bold text-lg hover:opacity-90 transition-opacity">Login</button>
                        <p className="text-center mt-4 text-light-text-secondary dark:text-dark-text-secondary">
                            Don't have an account? <button type="button" onClick={() => setIsLogin(false)} className="font-bold text-primary">Register</button>
                        </p>
                    </form>
                ) : (
                    <form onSubmit={handleRegister}>
                        <h2 className="text-2xl font-semibold mb-5 text-center">Register</h2>
                        <div className="mb-4">
                            <label className="block font-semibold mb-2" htmlFor="register-username">Username</label>
                            <input type="text" id="register-username" value={registerUsername} onChange={e => setRegisterUsername(e.target.value)} required className="w-full p-3 bg-light-bg dark:bg-dark-bg border border-light-border dark:border-dark-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary" />
                        </div>
                        <div className="mb-6">
                            <label className="block font-semibold mb-2" htmlFor="register-password">Password</label>
                            <input type="password" id="register-password" value={registerPassword} onChange={e => setRegisterPassword(e.target.value)} required className="w-full p-3 bg-light-bg dark:bg-dark-bg border border-light-border dark:border-dark-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary" />
                        </div>
                        <button type="submit" className="w-full bg-primary text-white p-4 rounded-lg font-bold text-lg hover:opacity-90 transition-opacity">Register</button>
                        <p className="text-center mt-4 text-light-text-secondary dark:text-dark-text-secondary">
                            Already have an account? <button type="button" onClick={() => setIsLogin(true)} className="font-bold text-primary">Login</button>
                        </p>
                    </form>
                )}
            </div>
        </div>
    );
};

export default AuthScreen;
