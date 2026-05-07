import { useState, useEffect } from 'react';
import { api } from '../utils/api';
import { ShieldCheck, Send } from 'lucide-react';

const Transfer = () => {
  const [wallets, setWallets] = useState([]);
  const [formData, setFormData] = useState({ from_wallet_id: '', to_wallet_id: '', amount: '', pin: '' });
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  
  // Auto-generate idempotency key
  const [idempotencyKey, setIdempotencyKey] = useState(crypto.randomUUID());

  useEffect(() => {
    const fetchWallets = async () => {
      try {
        const data = await api('/wallets/');
        setWallets(data);
        if (data.length > 0) setFormData(prev => ({ ...prev, from_wallet_id: data[0].id }));
      } catch (err) {
        console.error("Failed to fetch wallets", err);
      } finally {
        setLoading(false);
      }
    };
    fetchWallets();
  }, []);

  const handleTransfer = async (e) => {
    e.preventDefault();
    setProcessing(true);
    setMessage({ type: '', text: '' });

    try {
      await api('/transfer/', {
        method: 'POST',
        body: JSON.stringify({
          from_wallet_id: parseInt(formData.from_wallet_id),
          to_wallet_id: parseInt(formData.to_wallet_id),
          amount: parseFloat(formData.amount),
          idempotency_key: idempotencyKey,
          pin: formData.pin
        })
      });
      setMessage({ type: 'success', text: `Transfer of $${formData.amount} successful.` });
      // Reset form but keep source wallet
      setFormData(prev => ({ ...prev, to_wallet_id: '', amount: '', pin: '' }));
      setIdempotencyKey(crypto.randomUUID());
    } catch (err) {
      setMessage({ type: 'error', text: err.message || 'Transfer failed due to logical error.' });
    } finally {
      setProcessing(false);
    }
  };

  if (loading) return <div>Loading...</div>;

  return (
    <div className="animate-in" style={{ display: 'flex', justifyContent: 'center' }}>
      <div className="glass-panel" style={{ padding: '50px', width: '100%', maxWidth: '600px', position: 'relative', overflow: 'hidden' }}>
        
        {/* Glow effect */}
        <div style={{ position: 'absolute', width: '200px', height: '200px', background: 'var(--accent-primary)', filter: 'blur(100px)', opacity: 0.1, top: 0, right: 0 }} />

        <div style={{ marginBottom: '40px', textAlign: 'center' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(59, 130, 246, 0.1)', padding: '16px', borderRadius: '50%', marginBottom: '16px' }}>
            <Send size={32} color="var(--accent-primary)" />
          </div>
          <h2 className="title-glow" style={{ fontSize: '2rem', marginBottom: '8px' }}>Secure Transfer</h2>
          <p style={{ color: 'var(--text-secondary)' }}>ACID-compliant atomic monetary movement.</p>
        </div>

        {message.text && (
          <div style={{ padding: '16px', borderRadius: '8px', marginBottom: '24px', background: message.type === 'success' ? 'rgba(16,185,129,0.1)' : 'rgba(239,68,68,0.1)', color: message.type === 'success' ? 'var(--success)' : 'var(--danger)', border: `1px solid ${message.type === 'success' ? 'rgba(16,185,129,0.2)' : 'rgba(239,68,68,0.2)'}` }}>
            {message.text}
          </div>
        )}

        <form onSubmit={handleTransfer} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div style={{ display: 'flex', gap: '20px' }}>
            <div style={{ flex: 1 }}>
              <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '8px' }}>SOURCE WALLET</label>
              <select className="input-premium" value={formData.from_wallet_id} onChange={(e) => setFormData({...formData, from_wallet_id: e.target.value})} required>
                {wallets.map(w => (
                  <option key={w.id} value={w.id}>Wallet #{w.id} (${Number(w.balance).toFixed(2)})</option>
                ))}
              </select>
            </div>
            <div style={{ flex: 1 }}>
              <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '8px' }}>DESTINATION WALLET ID</label>
              <input className="input-premium" type="number" required placeholder="Target ID" value={formData.to_wallet_id} onChange={(e) => setFormData({...formData, to_wallet_id: e.target.value})} />
            </div>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '8px' }}>TRANSFER AMOUNT (USD)</label>
            <input className="input-premium" type="number" step="0.01" required placeholder="0.00" value={formData.amount} onChange={(e) => setFormData({...formData, amount: e.target.value})} style={{ fontSize: '1.2rem', padding: '16px' }} />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '8px' }}>TRANSACTION KEY (ANTI-REPLAY)</label>
            <input className="input-premium" type="text" readOnly value={idempotencyKey} style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }} />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '8px' }}>AUTHORIZE WITH PIN</label>
            <input className="input-premium" type="password" inputMode="numeric" required placeholder="••••" value={formData.pin} onChange={(e) => setFormData({...formData, pin: e.target.value})} style={{ letterSpacing: '4px' }} />
          </div>

          <button className="btn-primary" type="submit" disabled={processing} style={{ marginTop: '10px', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px', padding: '16px' }}>
            <ShieldCheck size={20} />
            {processing ? 'Executing Atomically...' : 'Confirm Transfer'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default Transfer;
