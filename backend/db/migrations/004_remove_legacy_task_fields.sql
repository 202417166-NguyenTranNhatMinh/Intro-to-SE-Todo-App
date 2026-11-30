-- Remove obsolete manual ordering, priority tags and AI notes.
-- Migration 003 copied subtask completion to status before these columns are removed.
ALTER TABLE tasks
  DROP COLUMN priority_tag_id,
  DROP COLUMN position,
  DROP COLUMN llm_note;

DROP TABLE priority_tags;

ALTER TABLE subtasks
  DROP COLUMN is_completed,
  DROP COLUMN position;
