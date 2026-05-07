import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Transfer from './pages/Transfer';
import Batches from './pages/Batches';
import History from './pages/History';
import DashboardLayout from './layouts/DashboardLayout';

function App() {
  const { token, loading } = useAuth();

  if (loading) return null; // Or a neat spinner loader

  return (
    <div className="app-container">
      <Routes>
        <Route path="/login" element={!token ? <Login /> : <Navigate to="/dashboard" />} />
        
        <Route path="/" element={token ? <DashboardLayout /> : <Navigate to="/login" />}>
          <Route index element={<Navigate to="/dashboard" />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="transfer" element={<Transfer />} />
          <Route path="batches" element={<Batches />} />
          <Route path="history" element={<History />} />
        </Route>
        {/* Fallback */}
        <Route path="*" element={<Navigate to={token ? "/" : "/login"} />} />
      </Routes>
    </div>
  )
}

export default App
