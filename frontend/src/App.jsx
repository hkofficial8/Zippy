import { useState, useContext } from 'react';
import { AuthProvider, AuthContext } from './context/AuthContext.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import { Project } from './pages/Project.jsx';
import { Dashboard } from './pages/Dashboard.jsx';
import { Toaster } from 'react-hot-toast';
import { Routes, Route, Navigate } from 'react-router-dom';

function AppContent() {
  const { user } = useContext(AuthContext);
  const [currentView, setCurrentView] = useState('login');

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
    <div className="min-h-dvh bg-[#F8F9FA] flex justify-center px-4 font-sans">
      <div className="w-full max-w-md my-auto py-8">
        {currentView === 'login' ? (
          <Login onViewChange={setCurrentView} />
        ) : (
          <Register onViewChange={setCurrentView} />
        )}
      </div>
    </div>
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
