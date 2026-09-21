import { useState, useContext } from 'react';
import { AuthProvider, AuthContext } from './context/AuthContext.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import { Dashboard } from './pages/Dashboard.jsx';
import { Toaster } from 'react-hot-toast';

function AppContent() {
  const { user } = useContext(AuthContext);
  const [currentView, setCurrentView] = useState('login');

  if (user) {
    return <Dashboard />;
  }

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
      {currentView === 'login' ? (
        <Login onViewChange={setCurrentView} />
      ) : (
        <Register onViewChange={setCurrentView} />
      )}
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
