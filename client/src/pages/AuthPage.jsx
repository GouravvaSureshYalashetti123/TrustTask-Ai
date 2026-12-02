import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ShieldCheck, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { apiRequest } from '../api/client.js';

export default function AuthPage() {
  const [searchParams] = useSearchParams();
  const [mode, setMode] = useState(
    searchParams.get('mode') === 'register' ? 'register' : 'login'
  );
  const [neighborhoods, setNeighborhoods] = useState([]);
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'sender',
    neighborhood: 'Mission District',
    skills: '',
    bio: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { login, register } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    apiRequest('/auth/neighborhoods')
      .then((d) => setNeighborhoods(d.neighborhoods || []))
      .catch(() => {});
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (mode === 'login') {
        const user = await login(form.email, form.password);
        navigate(user.role === 'sender' ? '/dashboard' : '/marketplace');
      } else {
        const user = await register(form);
        navigate(user.role === 'sender' ? '/post-task' : '/marketplace');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDemoLogin(email) {
    setError('');
    setSubmitting(true);
    try {
      const user = await login(email, 'demo1234');
      navigate(user.role === 'sender' ? '/dashboard' : '/marketplace');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="container" style={{ padding: '40px 24px 64px', maxWidth: 940 }}>
      <div className="grid-2" style={{ alignItems: 'start' }}>
        <div className="card card-padded">
          <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
            <button
              type="button"
              className={`btn btn-sm ${mode === 'login' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setMode('login')}
            >
              Sign In
            </button>
            <button
              type="button"
              className={`btn btn-sm ${mode === 'register' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setMode('register')}
            >
              Create Account
            </button>
          </div>

          <h2>{mode === 'login' ? 'Welcome back' : 'Join TRUSTTASK AI'}</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: 4 }}>
            {mode === 'login'
              ? 'Sign in as a Sender or Receiver to manage tasks and escrow.'
              : 'New accounts start with $500.00 mock wallet credit for testing.'}
          </p>

          {error && (
            <div className="alert-error" style={{ marginTop: 14 }}>
              {error}
            </div>
          )}

          <form
            onSubmit={handleSubmit}
            style={{ marginTop: 18, display: 'flex', flexDirection: 'column', gap: 14 }}
          >
            {mode === 'register' && (
              <>
                <div className="form-group">
                  <label className="form-label">Full Name</label>
                  <input
                    className="input"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Jordan Vance"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Primary Role</label>
                  <div className="grid-2">
                    <button
                      type="button"
                      className={`btn ${form.role === 'sender' ? 'btn-primary' : 'btn-secondary'}`}
                      onClick={() => setForm({ ...form, role: 'sender' })}
                    >
                      Sender (Post Tasks)
                    </button>
                    <button
                      type="button"
                      className={`btn ${form.role === 'receiver' ? 'btn-primary' : 'btn-secondary'}`}
                      onClick={() => setForm({ ...form, role: 'receiver' })}
                    >
                      Receiver (Complete Tasks)
                    </button>
                  </div>
                </div>
              </>
            )}

            <div className="form-group">
              <label className="form-label">Email</label>
              <input
                className="input"
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="you@example.com"
              />
            </div>

            <div className="form-group">
              <label className="form-label">Password</label>
              <input
                className="input"
                type="password"
                required
                minLength={6}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="At least 6 characters"
              />
            </div>

            {mode === 'register' && (
              <>
                <div className="form-group">
                  <label className="form-label">Neighborhood</label>
                  <select
                    className="select"
                    value={form.neighborhood}
                    onChange={(e) => setForm({ ...form, neighborhood: e.target.value })}
                  >
                    {(neighborhoods.length
                      ? neighborhoods
                      : [{ name: 'Mission District' }, { name: 'SoMa' }, { name: 'Hayes Valley' }]
                    ).map((n) => (
                      <option key={n.name} value={n.name}>
                        {n.name}
                      </option>
                    ))}
                  </select>
                </div>

                {form.role === 'receiver' && (
                  <div className="form-group">
                    <label className="form-label">Skills (comma-separated)</label>
                    <input
                      className="input"
                      value={form.skills}
                      onChange={(e) => setForm({ ...form, skills: e.target.value })}
                      placeholder="Furniture Assembly, TV Mounting, Delivery"
                    />
                  </div>
                )}
              </>
            )}

            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting
                ? 'Please wait...'
                : mode === 'login'
                ? 'Sign In'
                : 'Create Account'}
            </button>
          </form>
        </div>

        <div className="card card-padded">
          <div className="badge badge-blue" style={{ marginBottom: 12 }}>
            <Sparkles size={14} />
            Instant Demo Accounts
          </div>
          <h3>Test Both Sides in One Click</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', marginTop: 6 }}>
            Explore seeded local tasks, bids, and live escrow ledger without typing a password.
          </p>

          <div style={{ marginTop: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="card" style={{ padding: 14, background: 'var(--bg-subtle)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <strong>Maya Lin</strong>{' '}
                  <span className="badge badge-blue">Sender</span>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                    maya@trusttask.ai • Wallet: $1,250.00
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  disabled={submitting}
                  onClick={() => handleDemoLogin('maya@trusttask.ai')}
                >
                  Login
                </button>
              </div>
            </div>

            <div className="card" style={{ padding: 14, background: 'var(--bg-subtle)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <strong>Alex Rivera</strong>{' '}
                  <span className="badge badge-emerald">Receiver</span>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                    alex@trusttask.ai • 4.96 ★ • 28 completed
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-emerald btn-sm"
                  disabled={submitting}
                  onClick={() => handleDemoLogin('alex@trusttask.ai')}
                >
                  Login
                </button>
              </div>
            </div>

            <div className="card" style={{ padding: 14, background: 'var(--bg-subtle)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <strong>Samira Patel</strong>{' '}
                  <span className="badge badge-emerald">Receiver</span>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                    samira@trusttask.ai • 4.92 ★ • 19 completed
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-emerald btn-sm"
                  disabled={submitting}
                  onClick={() => handleDemoLogin('samira@trusttask.ai')}
                >
                  Login
                </button>
              </div>
            </div>
          </div>

          <div
            style={{
              marginTop: 18,
              padding: 12,
              borderRadius: 10,
              background: 'var(--trust-emerald-soft)',
              color: 'var(--trust-emerald)',
              fontSize: '0.84rem',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
            }}
          >
            <ShieldCheck size={17} />
            You can also toggle between Sender and Receiver anytime in the top navbar.
          </div>
        </div>
      </div>
    </div>
  );
}
