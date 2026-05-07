import { useState, useEffect } from 'react';
import { api } from '../utils/api';
import { ArrowRightLeft } from 'lucide-react';

const History = () => {
  const [wallets, setWallets] = useState([]);
  const [selectedWallet, setSelectedWallet] = useState('');
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchWallets = async () => {
      try {
        const data = await api('/wallets/');
        setWallets(data);
        if (data.length > 0) setSelectedWallet(data[0].id);
      } catch (err) {
        console.error("Failed to fetch wallets", err);
      }
    };
    fetchWallets();
  }, []);

  useEffect(() => {
    if (!selectedWallet) return;
    const fetchHistory = async () => {
      setLoading(true);
      try {
        const data = await api(`/wallets/${selectedWallet}/history`);
        setHistory(data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchHistory();
  }, [selectedWallet]);

  return (
    <div className="animate-in">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '40px' }}>
        <div>
          <h1 className="title-glow" style={{ fontSize: '2.5rem', marginBottom: '8px' }}>Audit History</h1>
          <p style={{ color: 'var(--text-secondary)' }}>Immutable ledger of all transfers and mass payouts.</p>
        </div>
        <select 
          className="input-premium" 
          style={{ width: '250px' }}
          value={selectedWallet} 
          onChange={(e) => setSelectedWallet(e.target.value)}
        >
          {wallets.map(w => (
            <option key={w.id} value={w.id}>Wallet #{w.id.toString().padStart(6, '0')} (${Number(w.balance).toFixed(2)})</option>
          ))}
        </select>
      </div>

      <div className="glass-panel" style={{ overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
          <thead>
            <tr style={{ background: 'rgba(255,255,255,0.02)' }}>
              <th style={{ padding: '20px', color: 'var(--text-secondary)', fontWeight: 600, fontSize: '0.85rem' }}>TIMESTAMP</th>
              <th style={{ padding: '20px', color: 'var(--text-secondary)', fontWeight: 600, fontSize: '0.85rem' }}>DIRECTION</th>
              <th style={{ padding: '20px', color: 'var(--text-secondary)', fontWeight: 600, fontSize: '0.85rem' }}>PARTY</th>
              <th style={{ padding: '20px', color: 'var(--text-secondary)', fontWeight: 600, fontSize: '0.85rem' }}>AMOUNT</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
               <tr><td colSpan="4" style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>Loading records...</td></tr>
            ) : history.length === 0 ? (
               <tr><td colSpan="4" style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>No transactions found for this wallet.</td></tr>
            ) : (
              history.map((tx, idx) => {
                const isSender = String(tx.from_wallet_id) === String(selectedWallet);
                return (
                  <tr key={idx} style={{ borderBottom: '1px solid var(--glass-border)', transition: 'background 0.2s', ':hover': { background: 'rgba(255,255,255,0.02)' } }}>
                    <td style={{ padding: '20px', color: 'var(--text-secondary)' }}>{new Date(tx.timestamp).toLocaleString()}</td>
                    <td style={{ padding: '20px' }}>
                      <span style={{ 
                        background: isSender ? 'rgba(239, 68, 68, 0.1)' : 'rgba(16, 185, 129, 0.1)', 
                        color: isSender ? 'var(--danger)' : 'var(--success)', 
                        padding: '6px 12px', 
                        borderRadius: '50px', 
                        fontSize: '0.8rem', 
                        fontWeight: 600,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px'
                      }}>
                        <ArrowRightLeft size={14} />
                        {isSender ? 'DEBIT' : 'CREDIT'}
                      </span>
                    </td>
                    <td style={{ padding: '20px', fontWeight: 500 }}>
                      Wallet #{isSender ? tx.to_wallet_id.toString().padStart(6, '0') : tx.from_wallet_id.toString().padStart(6, '0')}
                    </td>
                    <td style={{ padding: '20px', fontWeight: 700, color: isSender ? 'var(--danger)' : 'var(--success)' }}>
                      {isSender ? '-' : '+'}${Number(tx.amount).toLocaleString('en-US', {minimumFractionDigits: 2})}
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default History;
