
-- ==================================================
-- Migration 006: Group Task database support
-- ==================================================

-- 1. Groups
CREATE TABLE groups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  name TEXT NOT NULL
    CHECK (LENGTH(TRIM(name)) > 0),

  host_id UUID NOT NULL REFERENCES users(id),

  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_groups_host_id
  ON groups(host_id);


-- 2. Accepted group members
CREATE TABLE group_members (
  group_id UUID NOT NULL
    REFERENCES groups(id) ON DELETE CASCADE,

  user_id UUID NOT NULL
    REFERENCES users(id),

  joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  PRIMARY KEY (group_id, user_id)
);

CREATE INDEX idx_group_members_user_id
  ON group_members(user_id);


-- 3. Extend the existing tasks table
ALTER TABLE tasks
  ALTER COLUMN owner_user_id DROP NOT NULL,

  ADD COLUMN group_id UUID
    REFERENCES groups(id) ON DELETE CASCADE,

  ADD COLUMN assignee_id UUID;


-- 4. A task must be personal OR belong to a group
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


-- 5. An assignee must be an accepted member
-- of the same group.
--
-- When a member leaves, their assigned tasks
-- become unassigned instead of being deleted.
ALTER TABLE tasks
  ADD CONSTRAINT tasks_group_assignee_fkey
  FOREIGN KEY (group_id, assignee_id)
  REFERENCES group_members(group_id, user_id)
  ON DELETE SET NULL (assignee_id);


-- 6. Indexes for group task queries
CREATE INDEX idx_tasks_group_id
  ON tasks(group_id);

CREATE INDEX idx_tasks_group_assignee
  ON tasks(group_id, assignee_id);

CREATE INDEX idx_tasks_group_status_deadline
  ON tasks(group_id, status, due_at);
