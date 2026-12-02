import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Wallet, ShieldCheck, PlusCircle, ArrowUpRight } from 'lucide-react';
import { apiRequest } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { StatusBadge } from '../components/StatusBadge.jsx';

export default function DashboardPage() {
  const { user, topUpWallet } = useAuth();
  const [tab, setTab] = useState(user?.role === 'sender' ? 'posted' : 'assigned');
  const [postedTasks, setPostedTasks] = useState([]);
  const [assignedTasks, setAssignedTasks] = useState([]);
  const [escrowData, setEscrowData] = useState({ transactions: [], summary: {} });
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState('');

  async function loadDashboard() {
    setLoading(true);
    try {
      const [posted, assigned, escrow] = await Promise.all([
        apiRequest('/tasks?mine=posted'),
        apiRequest('/tasks?mine=assigned'),
        apiRequest('/escrow'),
      ]);
      setPostedTasks(posted.tasks || []);
      setAssignedTasks(assigned.tasks || []);
      setEscrowData(escrow);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDashboard();
  }, []);

  async function handleTopUp(amount) {
    await topUpWallet(amount);
    await loadDashboard();
    setFeedback(`Added $${amount} mock credit to your TRUSTTASK AI wallet.`);
  }

  const activeList = tab === 'posted' ? postedTasks : assignedTasks;

  return (
    <div className="container" style={{ padding: '32px 24px 64px' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 12,
        }}
      >
        <div>
          <h1>{user?.name}&rsquo;s Command Center</h1>
          <p style={{ color: 'var(--text-secondary)', marginTop: 4 }}>
            Active role: <strong style={{ textTransform: 'capitalize' }}>{user?.role}</strong> •{' '}
            {user?.neighborhood} • Trust Score: {Number(user?.trust_score || 4.9).toFixed(2)} ★
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => handleTopUp(250)}
          >
            <Wallet size={15} />
            +$250 Mock Top-Up
          </button>
          {user?.role === 'sender' && (
            <Link to="/post-task" className="btn btn-primary btn-sm">
              <PlusCircle size={15} />
              Post Task
            </Link>
          )}
        </div>
      </div>

      {feedback && (
        <div className="alert-success" style={{ marginTop: 16 }}>
          {feedback}
        </div>
      )}

      <div className="grid-3" style={{ marginTop: 22 }}>
        <div className="card card-padded">
          <div className="stat-label">Available Mock Wallet</div>
          <div className="stat-value" style={{ color: 'var(--trust-emerald)', marginTop: 4 }}>
            ${Number(user?.wallet_balance || 0).toFixed(2)}
          </div>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 4 }}>
            Ready to fund escrow or withdraw
          </div>
        </div>

        <div className="card card-padded">
          <div className="stat-label">Currently Held in Escrow</div>
          <div className="stat-value" style={{ color: 'var(--warn-amber)', marginTop: 4 }}>
            ${Number(escrowData.summary?.held_total || 0).toFixed(2)}
          </div>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 4 }}>
            Protected until Sender approves completion
          </div>
        </div>

        <div className="card card-padded">
          <div className="stat-label">Released Escrow Volume</div>
          <div className="stat-value" style={{ marginTop: 4 }}>
            ${Number(escrowData.summary?.released_total || 0).toFixed(2)}
          </div>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 4 }}>
            {user?.completed_count || 0} completed tasks
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 8, marginTop: 26, marginBottom: 16, flexWrap: 'wrap' }}>
        <button
          type="button"
          className={`btn btn-sm ${tab === 'posted' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => setTab('posted')}
        >
          My Posted Tasks ({postedTasks.length})
        </button>
        <button
          type="button"
          className={`btn btn-sm ${tab === 'assigned' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => setTab('assigned')}
        >
          My Bids & Jobs ({assignedTasks.length})
        </button>
        <button
          type="button"
          className={`btn btn-sm ${tab === 'escrow' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => setTab('escrow')}
        >
          <ShieldCheck size={15} />
          Escrow Ledger ({escrowData.transactions.length})
        </button>
      </div>

      {loading ? (
        <div className="card card-padded">Loading workspace...</div>
      ) : tab === 'escrow' ? (
        <div className="card table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Reference</th>
                <th>Task</th>
                <th>Sender</th>
                <th>Receiver</th>
                <th>Gross</th>
                <th>5% Fee</th>
                <th>Net Payout</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {escrowData.transactions.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ color: 'var(--text-muted)' }}>
                    No escrow transactions yet. Accepting a bid creates an escrow hold.
                  </td>
                </tr>
              ) : (
                escrowData.transactions.map((tx) => (
                  <tr key={tx.id}>
                    <td>
                      <strong>{tx.reference_code}</strong>
                    </td>
                    <td>
                      <Link to={`/tasks/${tx.task_id}`} style={{ color: 'var(--brand-primary)', fontWeight: 600 }}>
                        {tx.task_title}
                      </Link>
                    </td>
                    <td>{tx.sender_name}</td>
                    <td>{tx.receiver_name}</td>
                    <td>${tx.amount.toFixed(2)}</td>
                    <td>${tx.platform_fee.toFixed(2)}</td>
                    <td>
                      <strong>${tx.net_payout.toFixed(2)}</strong>
                    </td>
                    <td>
                      <StatusBadge status={tx.status} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {activeList.length === 0 ? (
            <div className="card card-padded">
              <p style={{ color: 'var(--text-secondary)' }}>
                {tab === 'posted'
                  ? 'You have not posted any tasks yet.'
                  : 'You have not bid on or accepted any tasks yet.'}
              </p>
              <Link
                to={tab === 'posted' ? '/post-task' : '/marketplace'}
                className="btn btn-primary btn-sm"
                style={{ marginTop: 12 }}
              >
                {tab === 'posted' ? 'Post Your First Task' : 'Browse Open Tasks'}
              </Link>
            </div>
          ) : (
            activeList.map((task) => (
              <div
                key={task.id}
                className="card card-padded"
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 14,
                  flexWrap: 'wrap',
                }}
              >
                <div>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                    <StatusBadge status={task.status} />
                    <span className="badge badge-slate">{task.category}</span>
                    <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                      {task.location_name}
                    </span>
                  </div>
                  <h3 style={{ marginTop: 8 }}>{task.title}</h3>
                  <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                    {task.agreed_price
                      ? `Agreed Price: $${task.agreed_price}`
                      : `Budget: $${task.budget_min} – $${task.budget_max}`}{' '}
                    • {task.bid_count || 0} pending bids
                  </div>
                </div>

                <Link to={`/tasks/${task.id}`} className="btn btn-secondary btn-sm">
                  Manage Task
                  <ArrowUpRight size={15} />
                </Link>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
