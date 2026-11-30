-- Preserve existing users, tasks, and subtasks while adding the personal task model.
ALTER TABLE users
  ADD COLUMN personal_view TEXT NOT NULL DEFAULT 'IMPORTANCE'
  CHECK (personal_view IN ('IMPORTANCE', 'TIME'));

ALTER TABLE tasks
  ADD COLUMN importance TEXT NOT NULL DEFAULT 'NORMAL'
  CHECK (importance IN ('NORMAL', 'IMPORTANT'));

-- Old date-only deadlines were stored at midnight in Vietnam time.
-- Preserve their end-of-day meaning.
UPDATE tasks
SET due_at = due_at + INTERVAL '23 hours 59 minutes'
WHERE due_at IS NOT NULL
  AND (due_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::time = TIME '00:00';

ALTER TABLE tasks
  ALTER COLUMN position SET DEFAULT 0;

ALTER TABLE subtasks
  ADD COLUMN status task_status NOT NULL DEFAULT 'TODO';

UPDATE subtasks
SET status = 'DONE'
WHERE is_completed;

ALTER TABLE subtasks
  ALTER COLUMN position SET DEFAULT 0;

ALTER TABLE subtasks
  DROP CONSTRAINT subtasks_task_id_fkey;

ALTER TABLE subtasks
  ADD CONSTRAINT subtasks_task_id_fkey
  FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE CASCADE;
