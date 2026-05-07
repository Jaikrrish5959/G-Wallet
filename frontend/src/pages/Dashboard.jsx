import { useState, useEffect } from 'react';
import { api } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { Wallet as WalletIcon, Plus, ArrowDownLeft } from 'lucide-react';

const Dashboard = () => {
  const { user } = useAuth();
  const [wallets, setWallets] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchWallets();
  }, []);

  const fetchWallets = async () => {
    try {
      const data = await api('/wallets/');
      setWallets(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const createWallet = async () => {
    try {
      await api('/wallets/', { method: 'POST', body: JSON.stringify({}) });
      fetchWallets();
    } catch (error) {
      alert("Failed to create wallet");
    }
  };

  const depositMoney = async (walletId) => {
    const amount = prompt("Enter amount to deposit:");
    if (!amount || isNaN(amount)) return;
    try {
      await api(`/wallets/${walletId}/deposit`, {
        method: 'POST',
        body: JSON.stringify({ amount: parseFloat(amount) })
      });
      fetchWallets();
    } catch (err) {
      alert(err.message || 'Deposit failed');
    }
  };

  return (
    <div className="animate-in">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '40px' }}>
        <div>
          <h1 className="title-glow" style={{ fontSize: '2.5rem', marginBottom: '8px' }}>Welcome back, {user?.username}</h1>
          <p style={{ color: 'var(--text-secondary)' }}>Overview of your secured cryptographic portfolios.</p>
        </div>
        <button className="btn-primary" onClick={createWallet} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Plus size={18} /> Provision New Wallet
        </button>
      </div>

      {loading ? (
        <div style={{ color: 'var(--text-secondary)' }}>Loading secured ledgers...</div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '24px' }}>
          {wallets.length === 0 ? (
            <div className="glass-panel" style={{ padding: '40px', textAlign: 'center', gridColumn: '1 / -1' }}>
              <WalletIcon size={48} color="var(--text-muted)" style={{ margin: '0 auto 16px' }} />
              <h3 style={{ marginBottom: '8px' }}>No Wallets Detected</h3>
              <p style={{ color: 'var(--text-secondary)' }}>Provision a new wallet to begin transacting.</p>
            </div>
          ) : (
            wallets.map(wallet => (
              <div key={wallet.id} className="glass-panel" style={{ padding: '24px', transition: 'transform 0.2s', ':hover': { transform: 'translateY(-4px)' } }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '24px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: 'rgba(59, 130, 246, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <WalletIcon size={20} color="var(--accent-primary)" />
                    </div>
                    <div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', letterSpacing: '1px' }}>WALLET ID</div>
                      <div style={{ fontWeight: 600 }}>#{wallet.id.toString().padStart(6, '0')}</div>
                    </div>
                  </div>
                  <div style={{ background: 'rgba(16, 185, 129, 0.1)', color: 'var(--success)', padding: '4px 12px', borderRadius: '50px', fontSize: '0.75rem', fontWeight: 600 }}>
                    {wallet.status}
                  </div>
                </div>
                
                <div style={{ marginBottom: '24px' }}>
                  <div style={{ fontSize: '2.5rem', fontWeight: 700, letterSpacing: '-1px' }}>
                    ${Number(wallet.balance).toLocaleString('en-US', {minimumFractionDigits: 2})}
                  </div>
                  <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>AVAILABLE BALANCE</div>
                </div>

                <div style={{ display: 'flex', gap: '12px' }}>
                  <button className="btn-secondary" onClick={() => depositMoney(wallet.id)} style={{ flex: 1, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px', padding: '10px' }}>
                    <ArrowDownLeft size={16} /> Add Funds
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};

export default Dashboard;
