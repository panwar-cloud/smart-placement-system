import React, { useState, useEffect } from 'react';
import AuthPage from './components/AuthPage';
import StudentDashboard from './components/StudentDashboard';
import CompanyDashboard from './components/CompanyDashboard';
import AdminDashboard from './components/AdminDashboard';

function App() {
  const [token, setToken] = useState(localStorage.getItem('token') || '');
  const [user, setUser] = useState(null);

  useEffect(() => {
    const savedUser = localStorage.getItem('user');
    if (savedUser) {
      try {
        setUser(JSON.parse(savedUser));
      } catch (err) {
        console.error('Error parsing stored user:', err);
        handleLogout();
      }
    }
  }, []);

  const handleLoginSuccess = (newToken, loggedInUser) => {
    setToken(newToken);
    setUser(loggedInUser);
    localStorage.setItem('token', newToken);
    localStorage.setItem('user', JSON.stringify(loggedInUser));
  };

  const handleLogout = () => {
    setToken('');
    setUser(null);
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  };

  if (!token || !user) {
    return <AuthPage onLoginSuccess={handleLoginSuccess} />;
  }

  // Route to the appropriate dashboard based on user role
  switch (user.role) {
    case 'student':
      return <StudentDashboard user={user} token={token} onLogout={handleLogout} />;
    case 'company':
      return <CompanyDashboard user={user} token={token} onLogout={handleLogout} />;
    case 'admin':
      return <AdminDashboard user={user} token={token} onLogout={handleLogout} />;
    default:
      return <AuthPage onLoginSuccess={handleLoginSuccess} />;
  }
}

export default App;
