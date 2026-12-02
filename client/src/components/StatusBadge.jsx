const STATUS_STYLES = {
  open: { label: 'Open for Bids', cls: 'badge-blue' },
  assigned: { label: 'Assigned • Escrow Held', cls: 'badge-amber' },
  in_progress: { label: 'In Progress • Escrow Held', cls: 'badge-amber' },
  submitted: { label: 'Submitted • Review Needed', cls: 'badge-blue' },
  completed: { label: 'Completed • Paid', cls: 'badge-emerald' },
  cancelled: { label: 'Cancelled', cls: 'badge-slate' },
  disputed: { label: 'Disputed', cls: 'badge-red' },
  held: { label: 'Escrow Held', cls: 'badge-amber' },
  released: { label: 'Released', cls: 'badge-emerald' },
  refunded: { label: 'Refunded', cls: 'badge-slate' },
};

export function StatusBadge({ status }) {
  const info = STATUS_STYLES[status] || { label: status, cls: 'badge-slate' };
  return <span className={`badge ${info.cls}`}>{info.label}</span>;
}

export function UrgencyBadge({ urgency }) {
  const map = {
    urgent: { label: 'Urgent', cls: 'badge-red' },
    today: { label: 'Today', cls: 'badge-amber' },
    this_week: { label: 'This Week', cls: 'badge-blue' },
    flexible: { label: 'Flexible', cls: 'badge-slate' },
  };
  const info = map[urgency] || map.flexible;
  return <span className={`badge ${info.cls}`}>{info.label}</span>;
}
