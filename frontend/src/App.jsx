import { useState, useContext } from 'react';
import { AuthProvider, AuthContext } from './context/AuthContext.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import ForgotPassword from './pages/ForgotPassword.jsx';
import ResetPassword from './pages/ResetPassword.jsx';
import { Project } from './pages/Project.jsx';
import { Dashboard } from './pages/Dashboard.jsx';
import { Toaster } from 'react-hot-toast';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';

function AuthShell({ children }) {
  return (
    <div className="min-h-dvh bg-[#F8F9FA] flex justify-center px-4 font-sans">
      <div className="w-full max-w-md my-auto py-8">
        {children}
      </div>
    </div>
  );
}

function AppContent() {
  const { user } = useContext(AuthContext);
  const [currentView, setCurrentView] = useState('login');
  const location = useLocation();

  // These URLs come from the reset email. They must render even when a JWT is still in localStorage.
  const isResetFlow =
    location.pathname === '/forgot-password' ||
    location.pathname.startsWith('/reset-password/');

  if (isResetFlow) {
    return (
      <AuthShell>
        <Routes>
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password/:token" element={<ResetPassword />} />
        </Routes>
      </AuthShell>
    );
  }

  if (user) {
    return (
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/project/:projectId" element={<Project />} />
      </Routes>
    );
  }

  return (
    <AuthShell>
      {currentView === 'login' ? (
        <Login onViewChange={setCurrentView} />
      ) : (
        <Register onViewChange={setCurrentView} />
      )}
    </AuthShell>
  );
}

export default function App() {
  return (
    <AuthProvider>
       <Toaster 
        position="top-right"
        toastOptions={{
          duration: 3000,
          error: {
            duration: 4000,
        }}}
        />
      <AppContent />
    </AuthProvider>
  );
}
