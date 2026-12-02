import { Link, useNavigate } from 'react-router-dom';
import {
  ShieldCheck,
  Sparkles,
  MapPin,
  Wallet,
  ArrowRight,
  CheckCircle2,
  Briefcase,
  UserCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export default function LandingPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();

  async function quickDemo(email, dest) {
    await login(email, 'demo1234');
    navigate(dest);
  }

  return (
    <div>
      <section className="hero">
        <div className="container hero-grid">
          <div>
            <span className="badge badge-blue">
              <Sparkles size={13} />
              TRUSTTASK AI • 2026–27 Local Task Marketplace
            </span>
            <h1 className="hero-title">
              Trusted local help, priced by AI and protected by escrow.
            </h1>
            <p className="hero-subtitle">
              Connect <strong>Senders</strong> who need real-world tasks completed with
              verified local <strong>Receivers</strong>. Scope jobs in seconds with AI,
              compare ranked bids, and pay safely with milestone escrow.
            </p>

            <div className="hero-cta-row">
              <Link to="/marketplace" className="btn btn-primary btn-lg">
                Explore Local Tasks
                <ArrowRight size={18} />
              </Link>
              {!user ? (
                <>
                  <button
                    type="button"
                    className="btn btn-secondary btn-lg"
                    onClick={() => quickDemo('maya@trusttask.ai', '/post-task')}
                  >
                    Demo as Sender (Maya)
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-lg"
                    onClick={() => quickDemo('alex@trusttask.ai', '/marketplace')}
                  >
                    Demo as Receiver (Alex)
                  </button>
                </>
              ) : (
                <Link to="/dashboard" className="btn btn-secondary btn-lg">
                  Open Dashboard & Escrow
                </Link>
              )}
            </div>

            <div className="stats-strip">
              <div className="stat-box">
                <div className="stat-value">AI Scoped</div>
                <div className="stat-label">Instant fair price & checklist</div>
              </div>
              <div className="stat-box">
                <div className="stat-value">100% Held</div>
                <div className="stat-label">Escrow released on approval</div>
              </div>
              <div className="stat-box">
                <div className="stat-value">Local Map</div>
                <div className="stat-label">Radius & neighborhood matching</div>
              </div>
            </div>
          </div>

          <div className="card card-padded" style={{ boxShadow: 'var(--shadow-lg)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="badge badge-emerald">
                <ShieldCheck size={14} />
                Escrow Flow Live Preview
              </span>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                Ref: ESC-2026-8841
              </span>
            </div>

            <h3 style={{ marginTop: 14, fontSize: '1.15rem' }}>
              Mount 65" OLED TV & Conceal Cables
            </h3>
            <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', marginTop: 6 }}>
              Mission District • 1.2 km away • AI Fair Price: <strong>$120</strong>
            </p>

            <div
              style={{
                marginTop: 18,
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
              }}
            >
              {[
                { step: '1. Sender posts task with AI price & checklist', done: true },
                { step: '2. Receivers submit competitive local bids', done: true },
                { step: '3. Sender accepts bid → $120 held in Escrow', done: true },
                { step: '4. Receiver completes & Sender releases payout', done: false },
              ].map((item) => (
                <div
                  key={item.step}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    padding: '10px 12px',
                    borderRadius: 10,
                    background: item.done ? 'var(--trust-emerald-soft)' : 'var(--bg-subtle)',
                    fontSize: '0.86rem',
                    fontWeight: 600,
                    color: item.done ? 'var(--trust-emerald)' : 'var(--text-secondary)',
                  }}
                >
                  <CheckCircle2 size={16} />
                  <span>{item.step}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="container" style={{ padding: '48px 24px 64px' }}>
        <div className="grid-3">
          <div className="card card-padded">
            <div className="badge badge-blue" style={{ marginBottom: 12 }}>
              <Briefcase size={14} />
              For Senders
            </div>
            <h3>Post in 30 seconds</h3>
            <p style={{ marginTop: 8, color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
              Type rough notes and let TRUSTTASK AI structure the scope, suggest a fair
              neighborhood budget, and pin your task on the map.
            </p>
          </div>

          <div className="card card-padded">
            <div className="badge badge-emerald" style={{ marginBottom: 12 }}>
              <UserCheck size={14} />
              For Receivers
            </div>
            <h3>Win local jobs near you</h3>
            <p style={{ marginTop: 8, color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
              Filter open tasks by distance, category, and urgency. Submit transparent bids
              and work knowing funds are already locked in escrow.
            </p>
          </div>

          <div className="card card-padded">
            <div className="badge badge-amber" style={{ marginBottom: 12 }}>
              <Wallet size={14} />
              Escrow & Trust
            </div>
            <h3>Zero payment guesswork</h3>
            <p style={{ marginTop: 8, color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
              Funds are held when a bid is accepted and released to the Receiver only after
              work is submitted and approved by the Sender.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
