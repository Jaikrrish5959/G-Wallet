import { useState, useEffect } from 'react';
import { api } from '../utils/api';
import { Layers, FileUp } from 'lucide-react';

const Batches = () => {
  const [wallets, setWallets] = useState([]);
  const [batches, setBatches] = useState([]);
  const [formData, setFormData] = useState({ source_wallet_id: '', pin: '', file: null });
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [wData, bData] = await Promise.all([
          api('/wallets/'),
          api('/batches/')
        ]);
        setWallets(wData);
        if (wData.length > 0) setFormData(prev => ({ ...prev, source_wallet_id: wData[0].id }));
        setBatches(bData);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const handleFileUpload = (e) => {
    setFormData({ ...formData, file: e.target.files[0] });
  };

  const handleBatchExecution = async (e) => {
    e.preventDefault();
    if (!formData.file) {
      setMessage({ type: 'error', text: 'Please attach a CSV file.' });
      return;
    }

    setProcessing(true);
    setMessage({ type: '', text: '' });

    const data = new FormData();
    data.append('file', formData.file);
    data.append('source_wallet_id', formData.source_wallet_id);
    data.append('pin', formData.pin);

    try {
      await api('/batches/upload_csv', {
        method: 'POST',
        // Omit Content-Type to let the browser set the boundary for multipart/form-data
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` },
        body: data
      });
      setMessage({ type: 'success', text: 'Batch processed successfully.' });
      setFormData(prev => ({ ...prev, file: null, pin: '' }));
      // Refresh batch list
      const updatedBatches = await api('/batches/');
      setBatches(updatedBatches);
    } catch (err) {
      setMessage({ type: 'error', text: err.message || 'Batch execution failed.' });
    } finally {
      setProcessing(false);
    }
  };

  if (loading) return <div>Loading...</div>;

  return (
    <div className="animate-in">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '40px' }}>
        <div>
          <h1 className="title-glow" style={{ fontSize: '2.5rem', marginBottom: '8px' }}>Mass Payout Orchestration</h1>
          <p style={{ color: 'var(--text-secondary)' }}>Execute high-volume CSV transfers safely.</p>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '40px', alignItems: 'flex-start' }}>
        {/* New Batch Form */}
        <div className="glass-panel" style={{ padding: '40px', flex: '1', maxWidth: '450px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '24px' }}>
            <div style={{ padding: '10px', background: 'rgba(59,130,246,0.1)', borderRadius: '12px' }}>
               <FileUp size={24} color="var(--accent-primary)" />
            </div>
            <h2 style={{ fontSize: '1.25rem' }}>Upload CSV Payload</h2>
          </div>

          {message.text && (
            <div style={{ padding: '16px', borderRadius: '8px', marginBottom: '24px', background: message.type === 'success' ? 'rgba(16,185,129,0.1)' : 'rgba(239,68,68,0.1)', color: message.type === 'success' ? 'var(--success)' : 'var(--danger)', border: `1px solid ${message.type === 'success' ? 'rgba(16,185,129,0.2)' : 'rgba(239,68,68,0.2)'}` }}>
              {message.text}
            </div>
          )}

          <form onSubmit={handleBatchExecution} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '8px' }}>SOURCE WALLET</label>
              <select className="input-premium" value={formData.source_wallet_id} onChange={(e) => setFormData({...formData, source_wallet_id: e.target.value})} required>
                {wallets.map(w => (
                  <option key={w.id} value={w.id}>Wallet #{w.id} (${Number(w.balance).toFixed(2)})</option>
                ))}
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '8px' }}>RECIPIENT DATA (.CSV)</label>
              <div style={{ border: '2px dashed var(--glass-border)', padding: '24px', borderRadius: '8px', textAlign: 'center', cursor: 'pointer', background: 'rgba(255,255,255,0.02)' }} onClick={() => document.getElementById('csvUpload').click()}>
                <span style={{ color: 'var(--accent-secondary)', fontWeight: 500 }}>
                  {formData.file ? formData.file.name : "Click to select CSV File"}
                </span>
                <input id="csvUpload" type="file" accept=".csv" required style={{ display: 'none' }} onChange={handleFileUpload} />
              </div>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '8px' }}>AUTHORIZE WITH PIN</label>
              <input className="input-premium" type="password" inputMode="numeric" required placeholder="••••" value={formData.pin} onChange={(e) => setFormData({...formData, pin: e.target.value})} style={{ letterSpacing: '4px' }} />
            </div>

            <button className="btn-primary" type="submit" disabled={processing || !formData.file} style={{ marginTop: '10px' }}>
              {processing ? 'Processing Batch...' : 'Execute Payouts'}
            </button>
          </form>
        </div>

        {/* Historic Batches */}
        <div className="glass-panel" style={{ flex: '2', padding: '40px', overflow: 'hidden' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '24px' }}>
            <div style={{ padding: '10px', background: 'rgba(255,255,255,0.05)', borderRadius: '12px' }}>
               <Layers size={24} color="var(--text-primary)" />
            </div>
            <h2 style={{ fontSize: '1.25rem' }}>Batch Orchestration History</h2>
          </div>

          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ background: 'rgba(255,255,255,0.02)' }}>
                <th style={{ padding: '16px', color: 'var(--text-secondary)', fontWeight: 600, fontSize: '0.8rem' }}>BATCH ID</th>
                <th style={{ padding: '16px', color: 'var(--text-secondary)', fontWeight: 600, fontSize: '0.8rem' }}>TIMESTAMP</th>
                <th style={{ padding: '16px', color: 'var(--text-secondary)', fontWeight: 600, fontSize: '0.8rem' }}>IMPACT</th>
                <th style={{ padding: '16px', color: 'var(--text-secondary)', fontWeight: 600, fontSize: '0.8rem' }}>SUCCESS RATE</th>
                <th style={{ padding: '16px', color: 'var(--text-secondary)', fontWeight: 600, fontSize: '0.8rem' }}>STATUS</th>
              </tr>
            </thead>
            <tbody>
              {batches.length === 0 ? (
                <tr><td colSpan="5" style={{ padding: '30px', textAlign: 'center', color: 'var(--text-muted)' }}>No batch payloads executed yet.</td></tr>
              ) : batches.map(batch => (
                <tr key={batch.id} style={{ borderBottom: '1px solid var(--glass-border)' }}>
                  <td style={{ padding: '16px', fontWeight: 600 }}>#{batch.id}</td>
                  <td style={{ padding: '16px', color: 'var(--text-secondary)' }}>{new Date(batch.timestamp).toLocaleString()}</td>
                  <td style={{ padding: '16px', fontWeight: 700 }}>${Number(batch.total_amount).toLocaleString('en-US', {minimumFractionDigits: 2})}</td>
                  <td style={{ padding: '16px' }}>{batch.success_count} / {batch.item_count} Executed</td>
                  <td style={{ padding: '16px' }}>
                    <span style={{ 
                      background: batch.status === 'COMPLETED' ? 'rgba(16, 185, 129, 0.1)' : batch.status === 'PARTIALLY_FAILED' ? 'rgba(245, 158, 11, 0.1)' : 'rgba(239, 68, 68, 0.1)', 
                      color: batch.status === 'COMPLETED' ? 'var(--success)' : batch.status === 'PARTIALLY_FAILED' ? 'var(--warning)' : 'var(--danger)', 
                      padding: '4px 10px', 
                      borderRadius: '50px', 
                      fontSize: '0.75rem', 
                      fontWeight: 700 
                    }}>
                      {batch.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

      </div>
    </div>
  );
};

export default Batches;
