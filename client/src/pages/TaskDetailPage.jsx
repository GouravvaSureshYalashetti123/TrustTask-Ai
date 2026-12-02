import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  MapPin,
  ShieldCheck,
  Sparkles,
  Star,
  Send,
  CheckCircle2,
  Clock,
  AlertTriangle,
} from 'lucide-react';
import { apiRequest } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { StatusBadge, UrgencyBadge } from '../components/StatusBadge.jsx';
import TaskMap from '../components/TaskMap.jsx';

export default function TaskDetailPage() {
  const { id } = useParams();
  const { user, refreshUser } = useAuth();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const [bidForm, setBidForm] = useState({
    amount: '',
    estimated_hours: 2,
    message: '',
  });
  const [completionNote, setCompletionNote] = useState('');
  const [chatText, setChatText] = useState('');
  const [reviewForm, setReviewForm] = useState({ rating: 5, comment: '' });

  async function loadTask() {
    try {
      const res = await apiRequest(`/tasks/${id}`);
      setData(res);
      if (res.task && !bidForm.amount) {
        setBidForm((prev) => ({
          ...prev,
          amount: res.task.ai_suggested_price || res.task.budget_min,
        }));
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadTask();
  }, [id]);

  if (loading) {
    return (
      <div className="container" style={{ padding: '48px 24px' }}>
        Loading task details...
      </div>
    );
  }

  if (!data?.task) {
    return (
      <div className="container" style={{ padding: '48px 24px' }}>
        <div className="alert-error">{error || 'Task not found'}</div>
      </div>
    );
  }

  const { task, bids, escrow, messages, reviews } = data;
  const isSender = user?.id === task.sender_id;
  const isAssignedReceiver = user?.id === task.assigned_receiver_id;
  const myExistingBid = bids.find((b) => b.receiver_id === user?.id);
  const alreadyReviewed = reviews.some((r) => r.reviewer_id === user?.id);

  async function runAction(fn, successMsg) {
    setError('');
    setFeedback('');
    try {
      await fn();
      await loadTask();
      await refreshUser();
      if (successMsg) setFeedback(successMsg);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleSubmitBid(e) {
    e.preventDefault();
    await runAction(
      () =>
        apiRequest(`/tasks/${task.id}/bids`, {
          method: 'POST',
          body: JSON.stringify({
            amount: Number(bidForm.amount),
            estimated_hours: Number(bidForm.estimated_hours),
            message: bidForm.message,
          }),
        }),
      'Your bid has been submitted to the Sender.'
    );
  }

  async function handleAcceptBid(bidId, amount) {
    await runAction(
      () => apiRequest(`/bids/${bidId}/accept`, { method: 'POST' }),
      `Bid accepted! $${Number(amount).toFixed(2)} has been locked in Escrow.`
    );
  }

  async function handleStatusChange(nextStatus, note = '') {
    await runAction(
      () =>
        apiRequest(`/tasks/${task.id}/status`, {
          method: 'PATCH',
          body: JSON.stringify({ status: nextStatus, completion_note: note }),
        }),
      `Task status updated to ${nextStatus.replace('_', ' ')}.`
    );
  }

  async function handleReleaseEscrow() {
    await runAction(
      () => apiRequest(`/escrow/${task.id}/release`, { method: 'POST' }),
      'Escrow released! Funds transferred to Receiver and task marked completed.'
    );
  }

  async function handleSendMessage(e) {
    e.preventDefault();
    if (!chatText.trim()) return;
    await runAction(async () => {
      await apiRequest(`/tasks/${task.id}/messages`, {
        method: 'POST',
        body: JSON.stringify({ body: chatText }),
      });
      setChatText('');
    });
  }

  async function handleSubmitReview(e) {
    e.preventDefault();
    await runAction(
      () =>
        apiRequest(`/tasks/${task.id}/review`, {
          method: 'POST',
          body: JSON.stringify(reviewForm),
        }),
      'Review published and trust score updated!'
    );
  }

  return (
    <div className="container" style={{ padding: '32px 24px 64px' }}>
      <Link to="/marketplace" className="btn btn-ghost btn-sm" style={{ marginBottom: 14 }}>
        ← Back to Marketplace
      </Link>

      {error && (
        <div className="alert-error" style={{ marginBottom: 16 }}>
          {error}
        </div>
      )}
      {feedback && (
        <div className="alert-success" style={{ marginBottom: 16 }}>
          {feedback}
        </div>
      )}

      <div className="marketplace-grid">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div className="card card-padded">
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
              <span className="badge badge-slate">{task.category}</span>
              <UrgencyBadge urgency={task.urgency} />
              <StatusBadge status={task.status} />
            </div>

            <h1 style={{ fontSize: '1.75rem', marginTop: 12 }}>{task.title}</h1>

            <div className="task-card-meta" style={{ marginTop: 10 }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <MapPin size={15} />
                {task.location_name}
                {task.distance_km !== null ? ` (${task.distance_km} km away)` : ''}
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <Star size={15} color="#d97706" fill="#d97706" />
                Posted by <strong>{task.sender_name}</strong> ({Number(task.sender_trust_score).toFixed(2)})
              </span>
            </div>

            <div style={{ marginTop: 16, whiteSpace: 'pre-line', color: 'var(--text-secondary)' }}>
              {task.description}
            </div>

            {task.ai_summary && (
              <div className="ai-panel" style={{ marginTop: 18 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, color: '#3730a3' }}>
                  <Sparkles size={15} />
                  TRUSTTASK AI Fair Price Insight
                </div>
                <div style={{ fontSize: '0.88rem', color: '#4338ca', marginTop: 4 }}>
                  {task.ai_summary}
                </div>
              </div>
            )}

            {task.completion_note && (
              <div
                style={{
                  marginTop: 16,
                  padding: 12,
                  borderRadius: 10,
                  background: 'var(--trust-emerald-soft)',
                  border: '1px solid var(--trust-emerald-border)',
                  fontSize: '0.9rem',
                }}
              >
                <strong>Receiver Completion Note:</strong> {task.completion_note}
              </div>
            )}
          </div>

          {/* Escrow & Lifecycle Actions */}
          {escrow && (
            <div className="card card-padded">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <ShieldCheck size={20} color="var(--trust-emerald)" />
                  <h3>Escrow Protection ({escrow.reference_code})</h3>
                </div>
                <StatusBadge status={escrow.status} />
              </div>

              <div className="grid-3" style={{ marginTop: 14 }}>
                <div className="stat-box">
                  <div className="stat-label">Locked Amount</div>
                  <div className="stat-value">${escrow.amount.toFixed(2)}</div>
                </div>
                <div className="stat-box">
                  <div className="stat-label">Platform Fee (5%)</div>
                  <div className="stat-value">${escrow.platform_fee.toFixed(2)}</div>
                </div>
                <div className="stat-box">
                  <div className="stat-label">Net Receiver Payout</div>
                  <div className="stat-value" style={{ color: 'var(--trust-emerald)' }}>
                    ${escrow.net_payout.toFixed(2)}
                  </div>
                </div>
              </div>

              {/* Action buttons by role & status */}
              <div style={{ marginTop: 16, display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                {isAssignedReceiver && task.status === 'assigned' && (
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => handleStatusChange('in_progress')}
                  >
                    <Clock size={16} />
                    Start Task Now
                  </button>
                )}

                {isAssignedReceiver &&
                  ['assigned', 'in_progress'].includes(task.status) && (
                    <div style={{ width: '100%', display: 'flex', gap: 10, marginTop: 6, flexWrap: 'wrap' }}>
                      <input
                        className="input"
                        style={{ flex: '1 1 240px' }}
                        placeholder="Add completion summary or proof note..."
                        value={completionNote}
                        onChange={(e) => setCompletionNote(e.target.value)}
                      />
                      <button
                        type="button"
                        className="btn btn-emerald"
                        onClick={() => handleStatusChange('submitted', completionNote)}
                      >
                        <CheckCircle2 size={16} />
                        Submit Completed Work
                      </button>
                    </div>
                  )}

                {isSender && ['in_progress', 'submitted'].includes(task.status) && (
                  <>
                    <button
                      type="button"
                      className="btn btn-emerald"
                      onClick={handleReleaseEscrow}
                    >
                      <CheckCircle2 size={16} />
                      Approve & Release Escrow (${escrow.net_payout.toFixed(2)})
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger"
                      onClick={() => handleStatusChange('disputed')}
                    >
                      <AlertTriangle size={16} />
                      Open Dispute
                    </button>
                  </>
                )}

                {isSender && task.status === 'assigned' && (
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => handleStatusChange('cancelled')}
                  >
                    Cancel Task & Refund Escrow
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Sender Open Task Cancel */}
          {isSender && task.status === 'open' && (
            <div>
              <button
                type="button"
                className="btn btn-danger btn-sm"
                onClick={() => handleStatusChange('cancelled')}
              >
                Cancel Open Task
              </button>
            </div>
          )}

          {/* Bids Section */}
          <div className="card card-padded">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3>Bids ({bids.length})</h3>
              {task.status === 'open' && (
                <span style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                  Ranked by TRUSTTASK AI Match Score
                </span>
              )}
            </div>

            {/* Receiver Bid Form */}
            {user?.role === 'receiver' && !isSender && task.status === 'open' && (
              <form
                onSubmit={handleSubmitBid}
                style={{
                  marginTop: 14,
                  padding: 16,
                  borderRadius: 12,
                  background: 'var(--bg-subtle)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 12,
                }}
              >
                <strong>
                  {myExistingBid ? 'Update Your Bid' : 'Submit a Bid for This Task'}
                </strong>
                <div className="grid-2">
                  <div className="form-group">
                    <label className="form-label">Your Bid ($)</label>
                    <input
                      className="input"
                      type="number"
                      min={10}
                      required
                      value={bidForm.amount}
                      onChange={(e) => setBidForm({ ...bidForm, amount: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Est. Hours</label>
                    <input
                      className="input"
                      type="number"
                      step="0.5"
                      min="0.5"
                      required
                      value={bidForm.estimated_hours}
                      onChange={(e) =>
                        setBidForm({ ...bidForm, estimated_hours: e.target.value })
                      }
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Short Pitch / Availability</label>
                  <textarea
                    className="textarea"
                    style={{ minHeight: 74 }}
                    required
                    value={bidForm.message}
                    onChange={(e) => setBidForm({ ...bidForm, message: e.target.value })}
                    placeholder="Share relevant experience, tools you are bringing, and arrival window..."
                  />
                </div>
                <button type="submit" className="btn btn-primary">
                  {myExistingBid ? 'Update Bid' : 'Submit Bid'}
                </button>
              </form>
            )}

            {!user && task.status === 'open' && (
              <div style={{ marginTop: 12 }}>
                <Link to="/auth" className="btn btn-primary btn-sm">
                  Sign in as a Receiver to Submit a Bid
                </Link>
              </div>
            )}

            <div style={{ marginTop: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
              {bids.length === 0 ? (
                <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                  No bids yet. Receivers nearby can bid right away.
                </p>
              ) : (
                bids.map((bid) => (
                  <div
                    key={bid.id}
                    className="card"
                    style={{
                      padding: 14,
                      borderColor:
                        bid.status === 'accepted'
                          ? 'var(--trust-emerald)'
                          : 'var(--border-subtle)',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'flex-start',
                        gap: 10,
                        flexWrap: 'wrap',
                      }}
                    >
                      <div>
                        <strong>{bid.receiver_name}</strong>{' '}
                        <span style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                          • {Number(bid.receiver_trust_score).toFixed(2)} ★ ({bid.receiver_completed_count} jobs)
                        </span>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
                          <span className="badge badge-blue">
                            {bid.ai_match_score}% AI Match
                          </span>
                          {(bid.ai_badges || []).map((badge) => (
                            <span key={badge} className="badge badge-emerald">
                              {badge}
                            </span>
                          ))}
                          {bid.status !== 'pending' && <StatusBadge status={bid.status} />}
                        </div>
                      </div>

                      <div style={{ textAlign: 'right' }}>
                        <div className="price-tag">${bid.amount}</div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                          Est. {bid.estimated_hours} hrs
                        </div>
                      </div>
                    </div>

                    <p style={{ marginTop: 10, fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                      {bid.message}
                    </p>

                    {isSender && task.status === 'open' && bid.status === 'pending' && (
                      <div style={{ marginTop: 12 }}>
                        <button
                          type="button"
                          className="btn btn-emerald btn-sm"
                          onClick={() => handleAcceptBid(bid.id, bid.amount)}
                        >
                          <ShieldCheck size={15} />
                          Accept Bid & Lock ${bid.amount} in Escrow
                        </button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Reviews */}
          {task.status === 'completed' && (
            <div className="card card-padded">
              <h3>Task Reviews</h3>
              {(isSender || isAssignedReceiver) && !alreadyReviewed && (
                <form
                  onSubmit={handleSubmitReview}
                  style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 10 }}
                >
                  <div className="form-group">
                    <label className="form-label">Rating (1–5 Stars)</label>
                    <select
                      className="select"
                      style={{ maxWidth: 160 }}
                      value={reviewForm.rating}
                      onChange={(e) =>
                        setReviewForm({ ...reviewForm, rating: Number(e.target.value) })
                      }
                    >
                      {[5, 4, 3, 2, 1].map((n) => (
                        <option key={n} value={n}>
                          {n} ★
                        </option>
                      ))}
                    </select>
                  </div>
                  <input
                    className="input"
                    placeholder="Share feedback on communication & quality..."
                    value={reviewForm.comment}
                    onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
                  />
                  <button type="submit" className="btn btn-primary btn-sm" style={{ alignSelf: 'flex-start' }}>
                    Submit Review
                  </button>
                </form>
              )}

              <div style={{ marginTop: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
                {reviews.length === 0 ? (
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>
                    No reviews posted yet.
                  </p>
                ) : (
                  reviews.map((rv) => (
                    <div key={rv.id} style={{ padding: 12, borderRadius: 10, background: 'var(--bg-subtle)' }}>
                      <strong>{rv.reviewer_name}</strong> — {rv.rating} ★
                      <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                        {rv.comment}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Map + Messages */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div className="card card-padded">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <div>
                <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>Task Budget</div>
                <div className="price-tag" style={{ fontSize: '1.4rem' }}>
                  {task.agreed_price
                    ? `$${task.agreed_price} Agreed`
                    : `$${task.budget_min} – $${task.budget_max}`}
                </div>
              </div>
              <span className="badge badge-emerald">
                <ShieldCheck size={14} />
                Escrow Ready
              </span>
            </div>
            <TaskMap tasks={[task]} selectedTaskId={task.id} height={280} />
          </div>

          <div className="card card-padded">
            <h3>Task Discussion</h3>
            <div
              style={{
                marginTop: 12,
                maxHeight: 280,
                overflowY: 'auto',
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
              }}
            >
              {messages.length === 0 ? (
                <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>
                  Ask questions or coordinate arrival details here.
                </p>
              ) : (
                messages.map((m) => (
                  <div
                    key={m.id}
                    style={{
                      padding: '10px 12px',
                      borderRadius: 10,
                      background:
                        m.user_id === user?.id ? 'var(--brand-soft)' : 'var(--bg-subtle)',
                    }}
                  >
                    <div style={{ fontSize: '0.78rem', fontWeight: 700 }}>
                      {m.user_name} ({m.user_role})
                    </div>
                    <div style={{ fontSize: '0.9rem', marginTop: 3 }}>{m.body}</div>
                  </div>
                ))
              )}
            </div>

            {user && (
              <form onSubmit={handleSendMessage} style={{ display: 'flex', gap: 8, marginTop: 14 }}>
                <input
                  className="input"
                  value={chatText}
                  onChange={(e) => setChatText(e.target.value)}
                  placeholder="Write a message..."
                />
                <button type="submit" className="btn btn-primary btn-sm">
                  <Send size={15} />
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
