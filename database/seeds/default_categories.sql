-- Default categories seed data
-- Note: These will be created for user_id 1 as examples
-- In production, categories should be created per user

INSERT OR IGNORE INTO categories (user_id, name, color) VALUES
  (1, 'Uncategorized', '#6B7280'),
  (1, 'Documentation', '#3B82F6'),
  (1, 'Tutorial', '#10B981'),
  (1, 'Article', '#F59E0B'),
  (1, 'Tool', '#8B5CF6'),
  (1, 'Resource', '#EF4444');
