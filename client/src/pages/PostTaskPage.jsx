import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sparkles, MapPin, CheckCircle2 } from 'lucide-react';
import { apiRequest } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import TaskMap from '../components/TaskMap.jsx';

const CATEGORIES = [
  'Home & Repair',
  'Moving & Delivery',
  'Cleaning',
  'Tech & Setup',
  'Pet & Errands',
  'Yard & Outdoor',
];

export default function PostTaskPage() {
  const { user, switchRole } = useAuth();
  const navigate = useNavigate();

  const [neighborhoods, setNeighborhoods] = useState([]);
  const [aiNotes, setAiNotes] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState(null);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    title: '',
    description: '',
    category: 'Home & Repair',
    urgency: 'this_week',
    budget_min: 70,
    budget_max: 110,
    location_name: user?.neighborhood || 'Mission District',
    lat: user?.lat || 37.7599,
    lng: user?.lng || -122.4148,
    ai_summary: '',
    ai_suggested_price: null,
  });

  useEffect(() => {
    apiRequest('/auth/neighborhoods')
      .then((d) => setNeighborhoods(d.neighborhoods || []))
      .catch(() => {});
  }, []);

  if (user && user.role !== 'sender') {
    return (
      <div className="container" style={{ padding: '48px 24px', maxWidth: 640 }}>
        <div className="card card-padded">
          <h2>Sender Role Required</h2>
          <p style={{ color: 'var(--text-secondary)', marginTop: 8 }}>
            You are currently browsing in <strong>Receiver</strong> mode. Switch to{' '}
            <strong>Sender</strong> mode to post a new task and fund escrow.
          </p>
          <button
            type="button"
            className="btn btn-primary"
            style={{ marginTop: 18 }}
            onClick={() => switchRole('sender')}
          >
            Switch to Sender Mode
          </button>
        </div>
      </div>
    );
  }

  async function handleAiSuggest() {
    setError('');
    if (!aiNotes.trim() && !form.title.trim()) {
      setError('Describe what you need in a few words first so TRUSTTASK AI can scope it.');
      return;
    }
    setAiLoading(true);
    try {
      const data = await apiRequest('/ai/suggest', {
        method: 'POST',
        body: JSON.stringify({
          title: form.title,
          rawNotes: aiNotes || form.description,
          category: form.category,
          urgency: form.urgency,
          locationName: form.location_name,
        }),
      });
      const s = data.suggestion;
      setAiResult(s);
      setForm((prev) => ({
        ...prev,
        title: s.polishedTitle || prev.title,
        description: s.polishedDescription || prev.description,
        category: s.suggestedCategory || prev.category,
        budget_min: s.suggestedMin || prev.budget_min,
        budget_max: s.suggestedMax || prev.budget_max,
        ai_summary: s.aiSummary || '',
        ai_suggested_price: s.suggestedFairPrice || null,
      }));
    } catch (err) {
      setError(err.message);
    } finally {
      setAiLoading(false);
    }
  }

  function handleNeighborhoodChange(name) {
    const match = neighborhoods.find((n) => n.name === name);
    setForm((prev) => ({
      ...prev,
      location_name: name,
      lat: match ? match.lat : prev.lat,
      lng: match ? match.lng : prev.lng,
    }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const data = await apiRequest('/tasks', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      navigate(`/tasks/${data.task.id}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="container" style={{ padding: '32px 24px 64px', maxWidth: 1100 }}>
      <div style={{ marginBottom: 20 }}>
        <h1>Post a Local Task</h1>
        <p style={{ color: 'var(--text-secondary)', marginTop: 4 }}>
          Draft rough notes for AI scoping & pricing, then pin your exact task location.
        </p>
      </div>

      <div className="grid-2" style={{ alignItems: 'start' }}>
        <div className="card card-padded">
          <div className="ai-panel" style={{ marginBottom: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, color: '#3730a3' }}>
              <Sparkles size={17} />
              TRUSTTASK AI Scope & Price Assistant
            </div>
            <p style={{ fontSize: '0.84rem', color: '#4338ca', marginTop: 4 }}>
              Example: &ldquo;Need help mounting a 55 inch TV on drywall in Mission and hiding cords&rdquo;
            </p>
            <textarea
              className="textarea"
              style={{ marginTop: 10, minHeight: 74 }}
              value={aiNotes}
              onChange={(e) => setAiNotes(e.target.value)}
              placeholder="Write a quick sentence about the job, timing, or tools needed..."
            />
            <div style={{ marginTop: 10, display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={handleAiSuggest}
                disabled={aiLoading}
              >
                <Sparkles size={15} />
                {aiLoading ? 'Analyzing...' : 'Generate Scope & Fair Price'}
              </button>
              {aiResult && (
                <span className="badge badge-emerald">
                  <CheckCircle2 size={13} />
                  Fair Estimate: ${aiResult.suggestedFairPrice} ({aiResult.provider})
                </span>
              )}
            </div>
          </div>

          {error && (
            <div className="alert-error" style={{ marginBottom: 16 }}>
              {error}
            </div>
          )}

          <form
            onSubmit={handleSubmit}
            style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
          >
            <div className="form-group">
              <label className="form-label">Task Title</label>
              <input
                className="input"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g., Assemble IKEA bookshelf & haul packaging"
              />
            </div>

            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Category</label>
                <select
                  className="select"
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Urgency</label>
                <select
                  className="select"
                  value={form.urgency}
                  onChange={(e) => setForm({ ...form, urgency: e.target.value })}
                >
                  <option value="flexible">Flexible</option>
                  <option value="this_week">This Week (+5%)</option>
                  <option value="today">Today (+15%)</option>
                  <option value="urgent">Urgent (+25%)</option>
                </select>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Detailed Description & Checklist</label>
              <textarea
                className="textarea"
                required
                style={{ minHeight: 150 }}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Describe access details, supplies provided, and what completion looks like..."
              />
            </div>

            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Budget Min ($)</label>
                <input
                  className="input"
                  type="number"
                  min={10}
                  required
                  value={form.budget_min}
                  onChange={(e) => setForm({ ...form, budget_min: Number(e.target.value) })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Budget Max ($)</label>
                <input
                  className="input"
                  type="number"
                  min={10}
                  required
                  value={form.budget_max}
                  onChange={(e) => setForm({ ...form, budget_max: Number(e.target.value) })}
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Neighborhood / Address Label</label>
              <input
                className="input"
                required
                value={form.location_name}
                onChange={(e) => setForm({ ...form, location_name: e.target.value })}
                placeholder="Mission District (near 20th St)"
              />
            </div>

            <button type="submit" className="btn btn-primary btn-lg" disabled={submitting}>
              {submitting ? 'Publishing Task...' : 'Publish Task to Marketplace'}
            </button>
          </form>
        </div>

        <div className="card card-padded">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
            <MapPin size={18} color="var(--brand-primary)" />
            <h3>Pin Task Location</h3>
          </div>
          <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', marginBottom: 14 }}>
            Pick a neighborhood preset or click directly on the map to adjust coordinates.
          </p>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 14 }}>
            {neighborhoods.map((n) => (
              <button
                key={n.name}
                type="button"
                className={`btn btn-sm ${
                  form.location_name === n.name ? 'btn-primary' : 'btn-secondary'
                }`}
                onClick={() => handleNeighborhoodChange(n.name)}
              >
                {n.name}
              </button>
            ))}
          </div>

          <TaskMap
            pickerMode
            pickedLocation={{ lat: form.lat, lng: form.lng }}
            onPickLocation={({ lat, lng }) =>
              setForm((prev) => ({ ...prev, lat, lng }))
            }
            height={420}
          />
        </div>
      </div>
    </div>
  );
}
