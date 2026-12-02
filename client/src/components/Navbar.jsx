import { Link, NavLink, useNavigate } from 'react-router-dom';
import { ShieldCheck, Sparkles, Wallet, LogOut, PlusCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export default function Navbar() {
  const { user, logout, switchRole } = useAuth();
  const navigate = useNavigate();

  async function handleRoleSwitch(nextRole) {
    if (!user || user.role === nextRole) return;
    try {
      await switchRole(nextRole);
    } catch (err) {
      console.error(err);
    }
  }

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="brand">
          <span className="brand-mark">
            <ShieldCheck size={20} />
          </span>
          <span>TRUSTTASK</span>
          <span className="brand-ai-pill">
            <Sparkles size={11} style={{ marginRight: 3, verticalAlign: '-1px' }} />
            AI
          </span>
        </Link>

        <nav className="nav-links">
          <NavLink
            to="/marketplace"
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
          >
            Local Marketplace
          </NavLink>
          <NavLink
            to="/post-task"
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
          >
            Post a Task
          </NavLink>
          {user && (
            <NavLink
              to="/dashboard"
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            >
              Dashboard & Escrow
            </NavLink>
          )}
        </nav>

        <div className="nav-actions">
          {user ? (
            <>
              <div className="role-toggle" title="Switch active workspace role">
                <button
                  type="button"
                  className={`role-toggle-btn ${user.role === 'sender' ? 'active' : ''}`}
                  onClick={() => handleRoleSwitch('sender')}
                >
                  Sender
                </button>
                <button
                  type="button"
                  className={`role-toggle-btn ${user.role === 'receiver' ? 'active' : ''}`}
                  onClick={() => handleRoleSwitch('receiver')}
                >
                  Receiver
                </button>
              </div>

              <Link to="/dashboard" className="wallet-pill" title="Mock Wallet Balance">
                <Wallet size={15} />
                ${Number(user.wallet_balance || 0).toFixed(2)}
              </Link>

              {user.role === 'sender' && (
                <Link to="/post-task" className="btn btn-primary btn-sm">
                  <PlusCircle size={15} />
                  Post Task
                </Link>
              )}

              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  logout();
                  navigate('/');
                }}
                title={`Signed in as ${user.name}`}
              >
                <LogOut size={15} />
                Sign out
              </button>
            </>
          ) : (
            <>
              <Link to="/auth" className="btn btn-secondary btn-sm">
                Sign in
              </Link>
              <Link to="/auth?mode=register" className="btn btn-primary btn-sm">
                Get Started
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
