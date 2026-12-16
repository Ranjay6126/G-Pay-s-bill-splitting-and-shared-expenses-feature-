-- Optional demo data. Run with: npm run db:init -- --seed
-- Clears existing rows first so the demo stays deterministic.

SET FOREIGN_KEY_CHECKS = 0;
TRUNCATE TABLE sessions;
TRUNCATE TABLE messages;
TRUNCATE TABLE settlements;
TRUNCATE TABLE expense_splits;
TRUNCATE TABLE expenses;
TRUNCATE TABLE group_members;
TRUNCATE TABLE `groups`;
TRUNCATE TABLE users;
SET FOREIGN_KEY_CHECKS = 1;

-- Demo login password for every seeded account: gpay1234
INSERT INTO users (id, name, email, avatar_color, created_by) VALUES
  (1, 'You', 'you@gpay.app', '#6d5efc', NULL),
  (2, 'Aarav Mehta', 'aarav@gpay.app', '#00c2a8', 1),
  (3, 'Sara Khan', 'sara@gpay.app', '#ff7a59', 1),
  (4, 'Dev Patel', 'dev@gpay.app', '#f5b301', 1);

INSERT INTO `groups` (id, name, description, created_by) VALUES
  (1, 'Goa Trip 2026', 'Beach house, food & cabs', 1),
  (2, 'Flat 4B', 'Rent, groceries and utilities', 1);

INSERT INTO group_members (group_id, user_id) VALUES
  (1, 1), (1, 2), (1, 3), (1, 4),
  (2, 1), (2, 2), (2, 3);

INSERT INTO expenses (id, group_id, description, amount, category, paid_by, expense_date) VALUES
  (1, 1, 'Beach house booking', 12000.00, 'Stay', 1, '2026-11-28'),
  (2, 1, 'Dinner at Fisherman''s Wharf', 3600.00, 'Food', 2, '2026-11-29'),
  (3, 1, 'Airport cabs', 1500.00, 'Transport', 3, '2026-11-29'),
  (4, 2, 'November rent', 30000.00, 'Rent', 1, '2026-12-01'),
  (5, 2, 'Weekly groceries', 4200.00, 'Groceries', 2, '2026-12-03');

INSERT INTO expense_splits (expense_id, user_id, amount) VALUES
  (1, 1, 3000.00), (1, 2, 3000.00), (1, 3, 3000.00), (1, 4, 3000.00),
  (2, 1, 900.00), (2, 2, 900.00), (2, 3, 900.00), (2, 4, 900.00),
  (3, 1, 500.00), (3, 2, 500.00), (3, 3, 500.00),
  (4, 1, 10000.00), (4, 2, 10000.00), (4, 3, 10000.00),
  (5, 1, 1400.00), (5, 2, 1400.00), (5, 3, 1400.00);

INSERT INTO settlements (group_id, from_user, to_user, amount) VALUES
  (1, 3, 1, 1000.00);

-- A few chat messages so the group chat has something to show.
INSERT INTO messages (group_id, user_id, body, reason) VALUES
  (1, 1, 'Booked the beach house for all four of us. Sharing the bill now.', 'Stay booking'),
  (1, 2, 'Dinner at Fisherman''s Wharf was 3600, split equally.', 'Food'),
  (1, 3, 'I will pay Aarav back for the cabs in cash.', 'Transport'),
  (2, 1, 'November rent is paid, please transfer your share.', 'Rent');

