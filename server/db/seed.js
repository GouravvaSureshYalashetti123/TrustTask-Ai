import bcrypt from 'bcryptjs';
import { pathToFileURL } from 'node:url';
import { db, initDb } from './index.js';

export function seedIfEmpty() {
  const existing = db.get('SELECT COUNT(*) AS count FROM users');
  if (existing && existing.count > 0) {
    return false;
  }

  const passwordHash = bcrypt.hashSync('demo1234', 10);

  db.transaction(() => {
    const maya = db.run(
      `INSERT INTO users (name, email, password_hash, role, bio, skills, neighborhood, lat, lng, wallet_balance, trust_score, completed_count, verified)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      'Maya Lin',
      'maya@trusttask.ai',
      passwordHash,
      'sender',
      'Product designer & homeowner looking for reliable neighborhood pros.',
      '',
      'Mission District',
      37.7599,
      -122.4148,
      1250.0,
      4.95,
      14,
      1
    ).lastInsertRowid;

    const alex = db.run(
      `INSERT INTO users (name, email, password_hash, role, bio, skills, neighborhood, lat, lng, wallet_balance, trust_score, completed_count, verified)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      'Alex Rivera',
      'alex@trusttask.ai',
      passwordHash,
      'receiver',
      'Licensed handyman & tech installer with 5+ years of local experience and full toolkit.',
      'Furniture Assembly, TV Mounting, Smart Home, Moving',
      'Hayes Valley',
      37.7759,
      -122.4245,
      340.0,
      4.96,
      28,
      1
    ).lastInsertRowid;

    const samira = db.run(
      `INSERT INTO users (name, email, password_hash, role, bio, skills, neighborhood, lat, lng, wallet_balance, trust_score, completed_count, verified)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      'Samira Patel',
      'samira@trusttask.ai',
      passwordHash,
      'receiver',
      'Detail-focused home organizer, deep-cleaning specialist, and reliable pet caretaker.',
      'Deep Cleaning, Organization, Pet Care, Errands',
      'SoMa',
      37.7785,
      -122.4056,
      610.0,
      4.92,
      19,
      1
    ).lastInsertRowid;

    const david = db.run(
      `INSERT INTO users (name, email, password_hash, role, bio, skills, neighborhood, lat, lng, wallet_balance, trust_score, completed_count, verified)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      'David Park',
      'david@trusttask.ai',
      passwordHash,
      'sender',
      'Small studio founder posting recurring deliveries, tech setups, and office upkeep.',
      '',
      'Marina District',
      37.8015,
      -122.4368,
      820.0,
      4.88,
      9,
      1
    ).lastInsertRowid;

    // Task 1: Open with 2 active bids
    const t1 = db.run(
      `INSERT INTO tasks (sender_id, title, description, category, budget_min, budget_max, urgency, status, location_name, lat, lng, ai_summary, ai_suggested_price)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      maya,
      'Mount 65" OLED TV & Conceal Cables on Drywall',
      'Need a wall-mount bracket installed cleanly on living room drywall with concealed cord channel.\n\nScope & Expectations:\n• Bracket and HDMI cables already purchased.\n• Must locate studs and confirm level mounting.\n• Clean up drywall dust upon completion.',
      'Home & Repair',
      95,
      140,
      'today',
      'open',
      'Mission District (22nd & Valencia)',
      37.7556,
      -122.4210,
      'Est. 2h • Fair local range $100–$140. Includes +15% same-day priority adjustment.',
      120
    ).lastInsertRowid;

    // Task 2: Open
    const t2 = db.run(
      `INSERT INTO tasks (sender_id, title, description, category, budget_min, budget_max, urgency, status, location_name, lat, lng, ai_summary, ai_suggested_price)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      david,
      'Pickup & Deliver Standing Desk from SoMa Warehouse',
      'Need help picking up a boxed motorized standing desk (75 lbs) from SoMa and bringing it up one flight of stairs to our studio in Marina.\n\nScope & Expectations:\n• Hatch/SUV or small van recommended.\n• Box dimensions: 62" x 30" x 7".',
      'Moving & Delivery',
      80,
      120,
      'this_week',
      'open',
      'SoMa to Marina District',
      37.7812,
      -122.4040,
      'Est. 2.5h • Fair local range $90–$125. Based on local neighborhood market rates.',
      110
    ).lastInsertRowid;

    // Task 3: Open
    db.run(
      `INSERT INTO tasks (sender_id, title, description, category, budget_min, budget_max, urgency, status, location_name, lat, lng, ai_summary, ai_suggested_price)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      maya,
      '2-Hour Apartment Kitchen & Bath Deep Clean',
      'Looking for an eco-friendly deep clean of a 1BR kitchen (oven exterior, fridge shelves, counters) and 1 bathroom before weekend guests arrive.',
      'Cleaning',
      75,
      105,
      'this_week',
      'open',
      'Mission District',
      37.7628,
      -122.4112,
      'Est. 2.5h • Fair local range $80–$110. Based on local neighborhood market rates.',
      95
    );

    // Task 4: Open Urgent
    db.run(
      `INSERT INTO tasks (sender_id, title, description, category, budget_min, budget_max, urgency, status, location_name, lat, lng, ai_summary, ai_suggested_price)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      david,
      'Configure Mesh Wi-Fi & Studio Printer Network',
      'Just upgraded to fiber internet and need 3 Eero mesh nodes placed for optimal signal plus two network printers reconnected across 4 MacBooks.',
      'Tech & Setup',
      90,
      130,
      'urgent',
      'open',
      'Marina District',
      37.8002,
      -122.4351,
      'Est. 1.5h • Fair local range $95–$130. Includes +25% urgent dispatch premium.',
      115
    );

    // Task 5: In Progress with active HELD escrow
    const t5 = db.run(
      `INSERT INTO tasks (sender_id, assigned_receiver_id, title, description, category, budget_min, budget_max, agreed_price, urgency, status, location_name, lat, lng, ai_summary, ai_suggested_price)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      maya,
      alex,
      'Assemble IKEA PAX Wardrobe & Secure to Wall',
      'Two-frame IKEA PAX wardrobe assembly in bedroom with sliding doors and wall anchor.',
      'Home & Repair',
      110,
      150,
      130,
      'today',
      'in_progress',
      'Mission District',
      37.7584,
      -122.4178,
      'Est. 2.5h • Fair local range $115–$155.',
      135
    ).lastInsertRowid;

    // Task 6: Completed with RELEASED escrow and review
    const t6 = db.run(
      `INSERT INTO tasks (sender_id, assigned_receiver_id, title, description, category, budget_min, budget_max, agreed_price, urgency, status, location_name, lat, lng, ai_summary, ai_suggested_price, completion_note)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      david,
      samira,
      'Afternoon Golden Retriever Walk & Vet Prescription Pickup',
      '45-minute walk around Lafayette Park plus quick pharmacy pickup two blocks away.',
      'Pet & Errands',
      40,
      60,
      50,
      'flexible',
      'completed',
      'Nob Hill',
      37.7918,
      -122.4215,
      'Est. 1.5h • Fair local range $40–$55.',
      45,
      'Walked 2.4 miles and dropped off prescription safely at front desk.'
    ).lastInsertRowid;

    // Bids
    db.run(
      `INSERT INTO bids (task_id, receiver_id, amount, estimated_hours, message, status)
       VALUES (?, ?, ?, ?, ?, ?)`,
      t1,
      alex,
      115,
      1.5,
      'I have a stud finder, masonry/drywall anchors, and laser level in my van. Can arrive at 3 PM today.',
      'pending'
    );
    db.run(
      `INSERT INTO bids (task_id, receiver_id, amount, estimated_hours, message, status)
       VALUES (?, ?, ?, ?, ?, ?)`,
      t1,
      samira,
      125,
      2.0,
      'Happy to assist with mounting and cable management—available anytime after 2 PM.',
      'pending'
    );
    db.run(
      `INSERT INTO bids (task_id, receiver_id, amount, estimated_hours, message, status)
       VALUES (?, ?, ?, ?, ?, ?)`,
      t2,
      alex,
      105,
      2.0,
      'I drive a mid-size SUV with roof straps and moving blankets. Smooth pickup & stair carry.',
      'pending'
    );
    db.run(
      `INSERT INTO bids (task_id, receiver_id, amount, estimated_hours, message, status)
       VALUES (?, ?, ?, ?, ?, ?)`,
      t5,
      alex,
      130,
      2.5,
      'Assembled over 40 PAX systems—bringing cordless drill and wall anchors.',
      'accepted'
    );
    db.run(
      `INSERT INTO bids (task_id, receiver_id, amount, estimated_hours, message, status)
       VALUES (?, ?, ?, ?, ?, ?)`,
      t6,
      samira,
      50,
      1.5,
      'Love Golden Retrievers! Nearby in Nob Hill and free this afternoon.',
      'accepted'
    );

    // Escrow transactions
    db.run(
      `INSERT INTO escrow_transactions (task_id, sender_id, receiver_id, amount, platform_fee, net_payout, status, reference_code)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      t5,
      maya,
      alex,
      130.0,
      6.5,
      123.5,
      'held',
      'ESC-2026-8841'
    );
    db.run(
      `INSERT INTO escrow_transactions (task_id, sender_id, receiver_id, amount, platform_fee, net_payout, status, reference_code, released_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now', '-1 day'))`,
      t6,
      david,
      samira,
      50.0,
      2.5,
      47.5,
      'released',
      'ESC-2026-8790'
    );

    // Messages
    db.run(
      `INSERT INTO task_messages (task_id, user_id, body) VALUES (?, ?, ?)`,
      t5,
      maya,
      'Hi Alex! Gate code is #4412. Let me know once you are on site.'
    );
    db.run(
      `INSERT INTO task_messages (task_id, user_id, body) VALUES (?, ?, ?)`,
      t5,
      alex,
      'Got it—framing is up now, installing the sliding track next!'
    );

    // Review for completed task
    db.run(
      `INSERT INTO reviews (task_id, reviewer_id, reviewee_id, rating, comment) VALUES (?, ?, ?, ?, ?)`,
      t6,
      david,
      samira,
      5,
      'Super punctual, sent photo updates during the walk, and handled the pharmacy pickup smoothly.'
    );
  });

  return true;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await initDb();
  const seeded = seedIfEmpty();
  console.log(seeded ? 'Seeded TRUSTTASK AI database.' : 'Database already contains data.');
}
