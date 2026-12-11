ALTER TABLE card
    DROP COLUMN file_revision,
    DROP COLUMN row_version;

ALTER TABLE card_type
    DROP COLUMN file_revision,
    DROP COLUMN row_version;

ALTER TABLE project
    DROP COLUMN file_revision,
    DROP COLUMN row_version;
