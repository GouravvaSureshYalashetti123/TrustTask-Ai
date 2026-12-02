import { MapPin, Star, Sparkles, MessageSquare, ShieldCheck } from 'lucide-react';
import { StatusBadge, UrgencyBadge } from './StatusBadge.jsx';

export default function TaskCard({ task, selected, onSelect, onOpen }) {
  const priceDisplay = task.agreed_price
    ? `$${task.agreed_price}`
    : `$${task.budget_min} – $${task.budget_max}`;

  return (
    <article
      className={`card task-card ${selected ? 'selected' : ''}`}
      onClick={() => onSelect?.(task.id)}
    >
      <div className="task-card-top">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          <span className="badge badge-slate">{task.category}</span>
          <UrgencyBadge urgency={task.urgency} />
        </div>
        <StatusBadge status={task.status} />
      </div>

      <h3 className="task-card-title">{task.title}</h3>

      {task.ai_summary && (
        <p
          style={{
            marginTop: 8,
            fontSize: '0.83rem',
            color: '#4338ca',
            display: 'flex',
            alignItems: 'center',
            gap: 6,
          }}
        >
          <Sparkles size={14} style={{ flexShrink: 0 }} />
          <span>{task.ai_summary}</span>
        </p>
      )}

      <div className="task-card-meta">
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
          <MapPin size={14} />
          {task.location_name}
          {task.distance_km !== null && task.distance_km !== undefined
            ? ` (${task.distance_km} km)`
            : ''}
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
          <Star size={14} color="#d97706" fill="#d97706" />
          {task.sender_name} ({Number(task.sender_trust_score || 4.9).toFixed(1)})
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
          <MessageSquare size={14} />
          {task.bid_count || 0} {Number(task.bid_count) === 1 ? 'bid' : 'bids'}
        </span>
      </div>

      <div className="task-card-footer">
        <div>
          <div className="price-tag">{priceDisplay}</div>
          <div style={{ fontSize: '0.75rem', color: 'var(--trust-emerald)', display: 'flex', alignItems: 'center', gap: 4 }}>
            <ShieldCheck size={13} />
            Escrow protected
          </div>
        </div>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={(e) => {
            e.stopPropagation();
            onOpen?.(task.id);
          }}
        >
          View & Bid →
        </button>
      </div>
    </article>
  );
}
