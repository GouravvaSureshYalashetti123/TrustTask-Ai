import { config } from '../config.js';

const CATEGORY_BASELINES = {
  'Home & Repair': { hourly: 52, hours: 2.0, keywords: ['mount', 'tv', 'shelf', 'ikea', 'assemble', 'furniture', 'repair', 'leak', 'paint', 'drill', 'wall', 'door'] },
  'Moving & Delivery': { hourly: 45, hours: 2.5, keywords: ['move', 'haul', 'deliver', 'pickup', 'couch', 'boxes', 'truck', 'van', 'carry', 'stair'] },
  'Cleaning': { hourly: 38, hours: 2.5, keywords: ['clean', 'deep clean', 'apartment', 'kitchen', 'bathroom', 'organize', 'declutter', 'laundry'] },
  'Tech & Setup': { hourly: 60, hours: 1.5, keywords: ['wifi', 'router', 'laptop', 'pc', 'printer', 'smart home', 'network', 'software', 'setup', 'troubleshoot'] },
  'Pet & Errands': { hourly: 30, hours: 1.5, keywords: ['dog', 'walk', 'pet', 'cat', 'grocery', 'errand', 'line', 'package', 'pharmacy'] },
  'Yard & Outdoor': { hourly: 42, hours: 2.0, keywords: ['yard', 'garden', 'mow', 'trim', 'weed', 'patio', 'pressure wash', 'leaves'] },
};

const URGENCY_MULTIPLIERS = {
  urgent: 1.25,
  today: 1.15,
  this_week: 1.05,
  flexible: 1.0,
};

function inferCategory(text, providedCategory) {
  if (providedCategory && CATEGORY_BASELINES[providedCategory]) {
    return providedCategory;
  }
  const lower = text.toLowerCase();
  let bestCat = 'Home & Repair';
  let bestHits = 0;

  for (const [cat, info] of Object.entries(CATEGORY_BASELINES)) {
    const hits = info.keywords.reduce(
      (acc, kw) => (lower.includes(kw) ? acc + 1 : acc),
      0
    );
    if (hits > bestHits) {
      bestHits = hits;
      bestCat = cat;
    }
  }
  return bestCat;
}

function estimateComplexityMultiplier(text) {
  const lower = text.toLowerCase();
  let mult = 1.0;
  if (/(large|2br|3br|full|heavy|multiple|stairs|deep|entire)/.test(lower)) mult += 0.35;
  if (/(quick|small|single|minor|light|15 min|30 min)/.test(lower)) mult -= 0.2;
  if (/(tools|ladder|truck|van|supplies)/.test(lower)) mult += 0.15;
  return Math.max(0.75, Math.min(1.65, mult));
}

function buildLocalSuggestion({ title, rawNotes, category, urgency, locationName }) {
  const combinedText = `${title || ''} ${rawNotes || ''}`.trim();
  const resolvedCategory = inferCategory(combinedText, category);
  const baseline = CATEGORY_BASELINES[resolvedCategory] || CATEGORY_BASELINES['Home & Repair'];
  const urgencyMult = URGENCY_MULTIPLIERS[urgency] || 1.0;
  const complexityMult = estimateComplexityMultiplier(combinedText);

  const estimatedHours = Math.max(1, Math.round(baseline.hours * complexityMult * 2) / 2);
  const rawMid = Math.round((baseline.hourly * estimatedHours * urgencyMult) / 5) * 5;
  const suggestedMin = Math.max(25, Math.round((rawMid * 0.85) / 5) * 5);
  const suggestedMax = Math.max(suggestedMin + 15, Math.round((rawMid * 1.18) / 5) * 5);

  const cleanTitle = (title || rawNotes || 'Local Task Assistance')
    .trim()
    .replace(/^[a-z]/, (c) => c.toUpperCase())
    .slice(0, 72);

  const areaLabel = locationName ? ` in ${locationName}` : ' locally';
  const checklist = [
    `Confirm arrival window and exact access instructions${areaLabel}.`,
    'Bring any standard tools or supplies noted before starting.',
    'Share a quick completion photo or walkthrough before requesting escrow release.',
  ];

  const userSummaryLine = rawNotes
    ? rawNotes.trim()
    : `Looking for a reliable local Receiver to complete "${cleanTitle}"${areaLabel}.`;

  const polishedDescription = [
    userSummaryLine,
    '',
    'Scope & Expectations:',
    `• Category: ${resolvedCategory} (Est. ${estimatedHours} hrs)`,
    `• Location: ${locationName || 'Local neighborhood'}`,
    `• Readiness: Please confirm tools/availability in your bid message.`,
    '',
    'Completion Checklist:',
    ...checklist.map((item) => `• ${item}`),
  ].join('\n');

  const urgencyNote =
    urgency === 'urgent'
      ? 'Includes +25% urgent dispatch premium.'
      : urgency === 'today'
      ? 'Includes +15% same-day priority adjustment.'
      : 'Based on local neighborhood market rates.';

  return {
    polishedTitle: cleanTitle,
    polishedDescription,
    suggestedCategory: resolvedCategory,
    estimatedHours,
    suggestedMin,
    suggestedMax,
    suggestedFairPrice: rawMid,
    aiSummary: `Est. ${estimatedHours}h • Fair local range $${suggestedMin}–$${suggestedMax}. ${urgencyNote}`,
    checklist,
    provider: 'trusttask-local-ai',
  };
}

async function tryGeminiSuggestion(payload) {
  if (!config.geminiApiKey) return null;
  const prompt = [
    'You are TRUSTTASK AI, an assistant for a local task marketplace.',
    'Return strict JSON with keys: polishedTitle (string), polishedDescription (string), suggestedCategory (one of: Home & Repair, Moving & Delivery, Cleaning, Tech & Setup, Pet & Errands, Yard & Outdoor), estimatedHours (number), suggestedMin (number), suggestedMax (number), suggestedFairPrice (number), aiSummary (short string).',
    `Input: ${JSON.stringify(payload)}`,
  ].join('\n');

  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${config.geminiApiKey}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { responseMimeType: 'application/json' },
    }),
    signal: AbortSignal.timeout(6000),
  });
  if (!res.ok) return null;
  const json = await res.json();
  const text = json?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) return null;
  const parsed = JSON.parse(text);
  return { ...parsed, provider: 'gemini' };
}

export async function suggestTaskDetails(payload) {
  try {
    const live = await tryGeminiSuggestion(payload);
    if (live && live.polishedDescription && live.suggestedFairPrice) {
      return live;
    }
  } catch {
    // Graceful fallback to deterministic local AI engine
  }
  return buildLocalSuggestion(payload);
}

export function rankBidsForTask(task, bids) {
  const target = task.ai_suggested_price || (task.budget_min + task.budget_max) / 2;
  return bids.map((bid) => {
    const priceDiffRatio = Math.abs(bid.amount - target) / Math.max(target, 1);
    const priceScore = Math.max(0, 100 - priceDiffRatio * 80);
    const trustScore = ((bid.receiver_trust_score || 4.8) / 5) * 100;
    const expScore = Math.min(100, (bid.receiver_completed_count || 0) * 4 + 40);
    const matchScore = Math.round(priceScore * 0.45 + trustScore * 0.35 + expScore * 0.2);

    const badges = [];
    if (bid.amount <= target) badges.push('Fair Price');
    if ((bid.receiver_trust_score || 0) >= 4.9) badges.push('Top Rated');
    if ((bid.estimated_hours || 99) <= 2) badges.push('Fast Turnaround');

    return {
      ...bid,
      ai_match_score: matchScore,
      ai_badges: badges,
    };
  });
}
