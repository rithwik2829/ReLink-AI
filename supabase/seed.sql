-- ==============================================================================
-- ReLink AI — Demo Seed Data (Clearly labelled Demo; zero real personal info)
-- ==============================================================================

insert into public.campus_zones (id, name, building, map_x, map_y, is_staffed_desk, desk_hours, is_demo)
values
  ('zone-eng-quad', 'Engineering Quad', 'Turing Hall Courtyard', 28, 36, false, null, true),
  ('zone-sci-library', 'Science Library & Café', 'Main Science Library Lobby', 44, 42, true, 'Mon–Sat 08:30–19:00', true),
  ('zone-student-union', 'Student Union Central Desk', 'Union Atrium Ground Floor', 54, 56, true, 'Daily 08:00–20:00', true),
  ('zone-auditorium', 'Main Auditorium', 'Centennial Hall West', 72, 34, false, null, true),
  ('zone-athletics', 'Athletics & Recreation', 'North Pavilion Front Desk', 78, 68, true, 'Mon–Sun 09:00–18:00', true),
  ('zone-transit-hub', 'Campus Transit Stop', 'South Shuttle Shelter', 24, 74, false, null, true)
on conflict (id) do nothing;

insert into public.items (
  id, reporter_id, reporter_name, type, status, title, category, description,
  attributes, zone_id, pin_x, pin_y, occurred_at, contains_id_redaction, is_demo
)
values
  (
    '11111111-1111-4111-8111-111111111101',
    'demo-user-alex',
    'Alex Rivera (Demo)',
    'lost',
    'matched',
    'Matte Black Sony WH-1000XM5 Headphones (Demo)',
    'electronics',
    'Left my matte black Sony WH-1000XM5 over-ear headphones in their charcoal zip case near the Engineering Quad benches after morning lecture.',
    '{"color":"Matte Black","brand":"Sony","material":"Plastic / Vegan Leather","distinguishingMarks":"Scuff on left earcup hinge; stored in charcoal hard case","visibleText":"SONY"}'::jsonb,
    'zone-eng-quad',
    31,
    38,
    now() - interval '6 hours',
    false,
    true
  ),
  (
    '22222222-2222-4222-8222-222222222202',
    'demo-user-sam',
    'Sam Chen (Demo)',
    'found',
    'matched',
    'Black Over-Ear Sony Headphones in Hard Case (Demo)',
    'electronics',
    'Found black Sony wireless headphones zipped inside a dark grey fabric hard case on a table by the Science Library Café entrance.',
    '{"color":"Black","brand":"Sony","material":"Matte polymer & fabric case","distinguishingMarks":"Light scuff mark on left hinge; zipper pouch has small personal items inside","visibleText":"SONY"}'::jsonb,
    'zone-sci-library',
    43,
    41,
    now() - interval '3 hours',
    false,
    true
  ),
  (
    '33333333-3333-4333-8333-333333333303',
    'demo-user-alex',
    'Alex Rivera (Demo)',
    'lost',
    'reported',
    'Insulated Teal Hydro Flask 32oz Bottle (Demo)',
    'accessories',
    'Wide-mouth teal insulated water bottle with a matte black carabiner lid left outside Main Auditorium seating row D.',
    '{"color":"Teal","brand":"Hydro Flask","material":"Stainless Steel","distinguishingMarks":"Small dent near base and mountain outline decal","visibleText":"Hydro Flask"}'::jsonb,
    'zone-auditorium',
    71,
    35,
    now() - interval '14 hours',
    false,
    true
  ),
  (
    '44444444-4444-4444-8444-444444444404',
    'demo-user-sam',
    'Sam Chen (Demo)',
    'found',
    'reported',
    'Silver Keyring with Brass Tag & Green Tile Tracker (Demo)',
    'keys',
    'Found a keyring with two silver house keys, a brass locker tag, and a sage-green Bluetooth tracker near the Student Union atrium.',
    '{"color":"Silver & Sage Green","brand":"Tile","material":"Metal / Plastic","distinguishingMarks":"Numbered brass tag on split ring","visibleText":"Tile"}'::jsonb,
    'zone-student-union',
    55,
    55,
    now() - interval '2 hours',
    false,
    true
  )
on conflict (id) do nothing;

-- Server-only secret for the Demo Found Headphones (never exposed to browser)
insert into public.item_secrets (item_id, secret_detail)
values (
  '22222222-2222-4222-8222-222222222202',
  'Two yellow Dunlop guitar picks and a folded green library receipt tucked inside the inner mesh pocket'
)
on conflict (item_id) do nothing;

insert into public.matches (
  id, lost_item_id, found_item_id, total_score, score_breakdown, explanation, status, is_demo
)
values (
  '55555555-5555-4555-8555-555555555505',
  '11111111-1111-4111-8111-111111111101',
  '22222222-2222-4222-8222-222222222202',
  0.86,
  '{"textScore":0.84,"categoryScore":1.0,"locationScore":0.72,"timeScore":1.0,"embeddingScore":null,"weights":{"text":0.45,"category":0.25,"location":0.15,"time":0.15},"distanceMetersEstimate":149,"timeDeltaHours":3.0,"reasons":["Description & trait overlap: 84%","Exact category match (electronics)","~149m between Engineering Quad and Science Library & Café","Found 3.0h after item was reported lost."]}'::jsonb,
  'Description & trait overlap: 84% • Exact category match (electronics) • ~149m between Engineering Quad and Science Library & Café • Found 3.0h after item was reported lost.',
  'pending',
  true
)
on conflict (id) do nothing;

insert into public.agent_events (id, item_id, match_id, agent, action, rationale, mode)
values
  (
    '66666666-6666-4666-8666-666666666601',
    '11111111-1111-4111-8111-111111111101',
    null,
    'orchestrator',
    'Lost report registered (Demo)',
    'Validated item payload and queued for cross-inventory matching.',
    'deterministic'
  ),
  (
    '66666666-6666-4666-8666-666666666602',
    '22222222-2222-4222-8222-222222222202',
    null,
    'orchestrator',
    'Found report registered with sealed secret (Demo)',
    'Stored finder-only verification detail in server-only item_secrets table.',
    'deterministic'
  ),
  (
    '66666666-6666-4666-8666-666666666603',
    '11111111-1111-4111-8111-111111111101',
    '55555555-5555-4555-8555-555555555505',
    'matcher',
    'Candidate match discovered (86%)',
    'Sony WH-1000XM5 lost near Engineering Quad matched black Sony headphones found 3.0h later at Science Library & Café.',
    'deterministic'
  )
on conflict (id) do nothing;
