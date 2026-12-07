
-- Migration 008: Group Task database support
-- Requires 006_create_groups.sql

-- Indexes for Group Management
CREATE INDEX idx_groups_host_id
  ON groups(host_id);

CREATE INDEX idx_group_members_user_id
  ON group_members(user_id);

-- Extend tasks to support Personal and Group Tasks
ALTER TABLE tasks
  ALTER COLUMN owner_user_id DROP NOT NULL,

  ADD COLUMN group_id UUID
    REFERENCES groups(id) ON DELETE CASCADE,

  ADD COLUMN assignee_id UUID;

-- Each task belongs to exactly one scope
ALTER TABLE tasks
  ADD CONSTRAINT tasks_owner_scope_check
  CHECK (
    (
      owner_user_id IS NOT NULL
      AND group_id IS NULL
      AND assignee_id IS NULL
    )
    OR
    (
      owner_user_id IS NULL
      AND group_id IS NOT NULL
    )
  );

-- Assigned user must belong to the group
ALTER TABLE tasks
  ADD CONSTRAINT tasks_group_assignee_fkey
  FOREIGN KEY (group_id, assignee_id)
  REFERENCES group_members(group_id, user_id)
  ON DELETE SET NULL (assignee_id);

-- Group Task indexes
CREATE INDEX idx_tasks_group_id
  ON tasks(group_id);

CREATE INDEX idx_tasks_group_assignee
  ON tasks(group_id, assignee_id);

CREATE INDEX idx_tasks_group_status_deadline
  ON tasks(group_id, status, due_at);
