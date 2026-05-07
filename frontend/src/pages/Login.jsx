import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../utils/api';
import { LogIn, UserPlus, ShieldCheck } from 'lucide-react';

const Login = () => {
  const { login } = useAuth();
  const [isRegistering, setIsRegistering] = useState(false);
  const [formData, setFormData] = useState({ username: '', email: '', pin: '', pin_confirm: '' });
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      if (isRegistering) {
        if (formData.pin !== formData.pin_confirm) {
          throw new Error("PINs do not match");
        }
        await api('/users/register', {
          method: 'POST',
          body: JSON.stringify({
            username: formData.username,
            email: formData.email,
            pin: formData.pin
          })
        });
        
        // Auto-login after successful registration
        setIsRegistering(false);
        setFormData({ ...formData, pin_confirm: '' }); // clear confirm step
        setError('Registration successful! Please login.');
      } else {
        // Construct form data for OAuth2 password bearer
        const formParams = new URLSearchParams();
        formParams.append('username', formData.username);
        formParams.append('password', formData.pin); // Using PIN as password for backend

        const data = await api('/users/token', {
          method: 'POST',
          body: formParams
        });
        
        login(data.access_token);
      }
    } catch (err) {
      setError(err.message || "Authentication failed");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', background: 'var(--bg-primary)' }}>
      {/* Decorative Blur Orbs */}
      <div style={{ position: 'absolute', width: '300px', height: '300px', background: 'var(--accent-primary)', filter: 'blur(150px)', opacity: 0.15, top: '10%', left: '10%' }} />
      <div style={{ position: 'absolute', width: '400px', height: '400px', background: 'var(--success)', filter: 'blur(150px)', opacity: 0.1, bottom: '5%', right: '5%' }} />
      
      <div className="glass-panel animate-in" style={{ padding: '40px', width: '100%', maxWidth: '420px', zIndex: 10 }}>
        
        <div style={{ textAlign: 'center', marginBottom: '30px' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(59, 130, 246, 0.1)', padding: '16px', borderRadius: '50%', marginBottom: '16px' }}>
             <ShieldCheck size={36} color="var(--accent-primary)" />
          </div>
          <h1 className="title-glow" style={{ fontSize: '2rem', marginBottom: '8px' }}>
            {isRegistering ? 'Create Identity' : 'Secure Login'}
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            {isRegistering ? 'Provision your cryptographic wallet' : 'Access your hardened transaction engine'}
          </p>
        </div>

        {error && (
          <div style={{ background: error.includes('successful') ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)', color: error.includes('successful') ? 'var(--success)' : 'var(--danger)', padding: '12px', borderRadius: '8px', marginBottom: '20px', fontSize: '0.85rem', border: `1px solid ${error.includes('successful') ? 'rgba(16, 185, 129, 0.2)' : 'rgba(239, 68, 68, 0.2)'}` }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div>
            <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>USERNAME</label>
            <input 
              className="input-premium" 
              type="text" 
              required 
              style={{ width: '100%' }}
              value={formData.username}
              onChange={(e) => setFormData({...formData, username: e.target.value})}
              placeholder="Enter your handle"
            />
          </div>

          {isRegistering && (
            <div>
              <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>EMAIL</label>
              <input 
                className="input-premium" 
                type="email" 
                required 
                style={{ width: '100%' }}
                value={formData.email}
                onChange={(e) => setFormData({...formData, email: e.target.value})}
                placeholder="Secure email address"
              />
            </div>
          )}

          <div>
            <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>HIGH-SECURITY PIN</label>
            <input 
              className="input-premium" 
              type="password" 
              inputMode="numeric"
              required 
              style={{ width: '100%', letterSpacing: '4px' }}
              value={formData.pin}
              onChange={(e) => setFormData({...formData, pin: e.target.value})}
              placeholder="••••"
            />
          </div>

          {isRegistering && (
            <div>
              <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>CONFIRM PIN</label>
              <input 
                className="input-premium" 
                type="password" 
                inputMode="numeric"
                required 
                style={{ width: '100%', letterSpacing: '4px' }}
                value={formData.pin_confirm}
                onChange={(e) => setFormData({...formData, pin_confirm: e.target.value})}
                placeholder="••••"
              />
            </div>
          )}

          <button className="btn-primary" type="submit" disabled={isLoading} style={{ marginTop: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
            {isLoading ? 'Processing...' : (isRegistering ? <><UserPlus size={18}/> Register</> : <><LogIn size={18}/> Authenticate</>)}
          </button>
        </form>

        <div style={{ textAlign: 'center', marginTop: '24px' }}>
          <button 
            type="button"
            className="btn-secondary" 
            style={{ border: 'none', fontSize: '0.85rem' }}
            onClick={() => { setIsRegistering(!isRegistering); setError(''); }}
          >
            {isRegistering ? "Already have an identity? Login" : "No identity found? Register"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default Login;
