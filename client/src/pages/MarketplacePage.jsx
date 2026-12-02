import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, PlusCircle } from 'lucide-react';
import { apiRequest } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import TaskCard from '../components/TaskCard.jsx';
import TaskMap from '../components/TaskMap.jsx';

const CATEGORIES = [
  'all',
  'Home & Repair',
  'Moving & Delivery',
  'Cleaning',
  'Tech & Setup',
  'Pet & Errands',
  'Yard & Outdoor',
];

export default function MarketplacePage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [tasks, setTasks] = useState([]);
  const [selectedTaskId, setSelectedTaskId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    search: '',
    category: 'all',
    status: 'open',
    radiusKm: '',
  });

  useEffect(() => {
    let active = true;
    setLoading(true);
    const params = new URLSearchParams();
    if (filters.search) params.set('search', filters.search);
    if (filters.category !== 'all') params.set('category', filters.category);
    if (filters.status !== 'all') params.set('status', filters.status);
    if (filters.radiusKm) params.set('radiusKm', filters.radiusKm);

    apiRequest(`/tasks?${params.toString()}`)
      .then((data) => {
        if (!active) return;
        setTasks(data.tasks || []);
        if (data.tasks?.length && !data.tasks.some((t) => t.id === selectedTaskId)) {
          setSelectedTaskId(data.tasks[0].id);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [filters.search, filters.category, filters.status, filters.radiusKm]);

  return (
    <div className="container marketplace-shell">
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 12,
          marginBottom: 18,
        }}
      >
        <div>
          <h1 style={{ fontSize: '1.75rem' }}>Local Task Marketplace</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem', marginTop: 4 }}>
            Browse nearby tasks, inspect AI pricing guidance, and bid or assign via escrow.
          </p>
        </div>

        {user?.role === 'sender' && (
          <Link to="/post-task" className="btn btn-primary">
            <PlusCircle size={17} />
            Post New Task
          </Link>
        )}
      </div>

      <div className="card filter-bar">
        <div style={{ position: 'relative', flex: '1 1 240px' }}>
          <Search
            size={16}
            style={{
              position: 'absolute',
              left: 12,
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--text-muted)',
            }}
          />
          <input
            className="input"
            style={{ paddingLeft: 36 }}
            placeholder="Search by keyword or neighborhood..."
            value={filters.search}
            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
          />
        </div>

        <select
          className="select"
          style={{ width: 'auto', minWidth: 170 }}
          value={filters.category}
          onChange={(e) => setFilters({ ...filters, category: e.target.value })}
        >
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c === 'all' ? 'All Categories' : c}
            </option>
          ))}
        </select>

        <select
          className="select"
          style={{ width: 'auto', minWidth: 150 }}
          value={filters.status}
          onChange={(e) => setFilters({ ...filters, status: e.target.value })}
        >
          <option value="open">Open for Bids</option>
          <option value="all">All Statuses</option>
          <option value="in_progress">In Progress</option>
          <option value="completed">Completed</option>
        </select>

        <select
          className="select"
          style={{ width: 'auto', minWidth: 140 }}
          value={filters.radiusKm}
          onChange={(e) => setFilters({ ...filters, radiusKm: e.target.value })}
        >
          <option value="">Any Distance</option>
          <option value="2">Within 2 km</option>
          <option value="5">Within 5 km</option>
          <option value="10">Within 10 km</option>
        </select>
      </div>

      <div className="marketplace-grid">
        <div className="task-list-col">
          {loading ? (
            <div className="card card-padded">Loading local tasks...</div>
          ) : tasks.length === 0 ? (
            <div className="card card-padded">
              <h3>No matching local tasks</h3>
              <p style={{ color: 'var(--text-secondary)', marginTop: 6 }}>
                Try widening your distance filter or switching status to &ldquo;All Statuses&rdquo;.
              </p>
            </div>
          ) : (
            tasks.map((task) => (
              <TaskCard
                key={task.id}
                task={task}
                selected={task.id === selectedTaskId}
                onSelect={setSelectedTaskId}
                onOpen={(id) => navigate(`/tasks/${id}`)}
              />
            ))
          )}
        </div>

        <div className="map-sticky-col">
          <TaskMap
            tasks={tasks}
            selectedTaskId={selectedTaskId}
            onSelectTask={(id) => setSelectedTaskId(id)}
            height={560}
          />
        </div>
      </div>
    </div>
  );
}
