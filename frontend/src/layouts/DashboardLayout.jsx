import { Outlet, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LogOut, Home, Send, History, Layers, User } from 'lucide-react';

const DashboardLayout = () => {
  const { token, user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  const navItems = [
    { path: '/dashboard', label: 'Dashboard', icon: Home },
    { path: '/transfer', label: 'Transfer', icon: Send },
    { path: '/batches', label: 'Batches', icon: Layers },
    { path: '/history', label: 'History', icon: History }
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <nav style={{ background: 'var(--glass-bg)', backdropFilter: 'blur(12px)', borderBottom: '1px solid var(--glass-border)', padding: '16px 40px', position: 'sticky', top: 0, zIndex: 100, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ fontSize: '1.5rem', fontWeight: 800, letterSpacing: '-0.5px' }} className="title-glow">
          G-WALLET
        </div>
        
        <div style={{ display: 'flex', gap: '30px', alignItems: 'center' }}>
          {navItems.map(item => {
            const Icon = item.icon;
            const isActive = location.pathname.includes(item.path);
            return (
              <button
                key={item.path}
                onClick={() => navigate(item.path)}
                style={{
                  background: 'none', border: 'none', color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)',
                  display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '0.9rem', fontWeight: isActive ? 600 : 500,
                  transition: 'color 0.2s',
                  borderBottom: isActive ? '2px solid var(--accent-primary)' : '2px solid transparent',
                  paddingBottom: '4px'
                }}
              >
                <Icon size={18} color={isActive ? "var(--accent-primary)" : "currentColor"} />
                {item.label}
              </button>
            )
          })}
        </div>
        
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'rgba(255,255,255,0.05)', padding: '6px 16px', borderRadius: '50px', border: '1px solid var(--glass-border)' }}>
            <User size={16} />
            <span style={{ fontSize: '0.85rem', fontWeight: 500 }}>{user?.username || 'User'}</span>
          </div>
          <button onClick={logout} className="btn-secondary" style={{ padding: '8px 16px', display: 'flex', alignItems: 'center', gap: '8px', borderColor: 'transparent' }}>
            <LogOut size={16} color="var(--danger)" />
            <span style={{ color: 'var(--danger)' }}>Logout</span>
          </button>
        </div>
      </nav>

      <main style={{ flex: 1, padding: '40px', maxWidth: '1200px', margin: '0 auto', width: '100%' }}>
        <Outlet />
      </main>
    </div>
  );
};

export default DashboardLayout;
