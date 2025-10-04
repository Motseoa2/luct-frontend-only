import React, { useState, useEffect } from 'react';
import Login from './components/Login';
import Dashboard from './components/Dashboard';
import ReportForm from './components/ReportForm';
import './App.css';

function App() {
  const [user, setUser] = useState(null);
  const [currentView, setCurrentView] = useState('login');
  const [reports, setReports] = useState([]);
  const [stats, setStats] = useState({ totalReports: 0, totalStudents: 0, approvalRate: 0 });

  // Check if user is already logged in
  useEffect(() => {
    const savedUser = localStorage.getItem('user');
    const token = localStorage.getItem('token');
    
    if (savedUser && token) {
      try {
        setUser(JSON.parse(savedUser));
        setCurrentView('dashboard');
        loadReports();
      } catch (error) {
        console.error('Error parsing saved user:', error);
        localStorage.removeItem('user');
        localStorage.removeItem('token');
      }
    }
  }, []);

  const loadReports = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:5000/api/reports', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await response.json();
      
      // FIX: Ensure data is always an array
      const reportsData = Array.isArray(data) ? data : [];
      setReports(reportsData);
      
      // Calculate stats - FIXED: Handle cases where properties might be missing
      const totalStudents = reportsData.reduce((sum, report) => sum + (report.actual_students_present || 0), 0);
      const approvedReports = reportsData.filter(report => report.status === 'prl_reviewed' || report.status === 'pl_reviewed').length;
      const approvalRate = reportsData.length > 0 ? Math.round((approvedReports / reportsData.length) * 100) : 0;
      
      setStats({
        totalReports: reportsData.length,
        totalStudents,
        approvalRate
      });
    } catch (error) {
      console.error('Error loading reports:', error);
      setReports([]); // Ensure reports is always an array
    }
  };

  const handleLogin = (userData) => {
    setUser(userData);
    setCurrentView('dashboard');
    loadReports();
  };

  const handleLogout = () => {
    localStorage.removeItem('user');
    localStorage.removeItem('token');
    setUser(null);
    setCurrentView('login');
    setReports([]); // Clear reports on logout
    setStats({ totalReports: 0, totalStudents: 0, approvalRate: 0 });
  };

  // FIXED: This was causing the "prev is not iterable" error
  const handleReportSubmitted = () => {
    // Simply reload the reports and go back to dashboard
    loadReports();
    setCurrentView('dashboard');
  };

  // Render appropriate view
  return (
    <div className="App">
      {currentView === 'login' && <Login onLogin={handleLogin} />}
      {currentView === 'dashboard' && (
        <Dashboard 
          user={user}
          onLogout={handleLogout}
          onNavigateToReportForm={() => setCurrentView('reportForm')}
          reports={reports}
          stats={stats}
          loadReports={loadReports}
        />
      )}
      {currentView === 'reportForm' && (
        <ReportForm 
          user={user}
          onBack={() => setCurrentView('dashboard')}
          onReportSubmitted={handleReportSubmitted} // Now uses the fixed function
        />
      )}
    </div>
  );
}

export default App;