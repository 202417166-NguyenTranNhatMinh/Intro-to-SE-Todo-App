-- Group tasks do not have importance; preserve personal task values.
ALTER TABLE tasks ALTER COLUMN importance DROP NOT NULL;
ALTER TABLE tasks ALTER COLUMN importance DROP DEFAULT;

UPDATE tasks SET importance = NULL WHERE group_id IS NOT NULL;

ALTER TABLE tasks ADD CONSTRAINT tasks_importance_scope_check CHECK (
  (owner_user_id IS NOT NULL AND importance IS NOT NULL)
  OR (group_id IS NOT NULL AND importance IS NULL)
);
