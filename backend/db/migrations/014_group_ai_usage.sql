CREATE TABLE group_ai_usage (
  group_id uuid PRIMARY KEY REFERENCES groups(id) ON DELETE CASCADE,
  usage_day date NOT NULL,
  calls integer NOT NULL CHECK (calls BETWEEN 1 AND 3)
);
