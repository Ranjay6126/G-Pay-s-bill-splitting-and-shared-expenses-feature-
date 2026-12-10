-- Optional demo data. Run with: npm run db:init -- --seed
-- Clears existing rows first so the demo stays deterministic.

SET FOREIGN_KEY_CHECKS = 0;
TRUNCATE TABLE settlements;
TRUNCATE TABLE expense_splits;
TRUNCATE TABLE expenses;
TRUNCATE TABLE group_members;
TRUNCATE TABLE `groups`;
TRUNCATE TABLE users;
SET FOREIGN_KEY_CHECKS = 1;

INSERT INTO users (id, name, email, avatar_color) VALUES
  (1, 'You', 'you@gpay.app', '#6d5efc'),
  (2, 'Aarav Mehta', 'aarav@gpay.app', '#00c2a8'),
  (3, 'Sara Khan', 'sara@gpay.app', '#ff7a59'),
  (4, 'Dev Patel', 'dev@gpay.app', '#f5b301');

INSERT INTO `groups` (id, name, description, emoji) VALUES
  (1, 'Goa Trip 2026', 'Beach house, food & cabs', '🏖️'),
  (2, 'Flat 4B', 'Rent, groceries and utilities', '🏠');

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
