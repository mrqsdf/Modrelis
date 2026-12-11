CREATE TABLE page
(
    uuid         VARCHAR(36)  NOT NULL,
    project_uuid VARCHAR(36)  NOT NULL,
    parent_uuid  VARCHAR(36)  NULL,
    title        VARCHAR(255) NOT NULL,
    created_at   datetime(3)  NOT NULL,
    updated_at   datetime(3)  NOT NULL,
    CONSTRAINT pk_page PRIMARY KEY (uuid),
    INDEX ix_page_project_parent (project_uuid, parent_uuid),
    CONSTRAINT fk_page_parent FOREIGN KEY (parent_uuid) REFERENCES page (uuid) ON DELETE SET NULL,
    CONSTRAINT fk_page_project FOREIGN KEY (project_uuid) REFERENCES project (uuid)
) ENGINE=InnoDB;

INSERT INTO permissions (uuid, name_key, description_key)
SELECT UUID(), CONCAT('permission.page.', actions.code, '.name'),
       CONCAT('permission.page.', actions.code, '.description')
FROM (
    SELECT 'read_page' AS code
    UNION ALL SELECT 'create_page'
    UNION ALL SELECT 'update_page'
    UNION ALL SELECT 'delete_page'
) actions
WHERE NOT EXISTS (
    SELECT 1 FROM permissions p WHERE p.name_key = CONCAT('permission.page.', actions.code, '.name')
);

INSERT INTO role_permissions (role_uuid, permission_uuid)
SELECT r.uuid, p.uuid
FROM roles r
JOIN permissions p ON p.name_key IN (
    'permission.page.read_page.name', 'permission.page.create_page.name',
    'permission.page.update_page.name', 'permission.page.delete_page.name'
)
WHERE r.admin_role = 0
  AND (r.name IN ('ROLE_PROJECT_OWNER', 'ROLE_PROJECT_EDITOR')
       OR (r.name = 'ROLE_PROJECT_READER' AND p.name_key = 'permission.page.read_page.name'))
  AND NOT EXISTS (
    SELECT 1 FROM role_permissions rp WHERE rp.role_uuid = r.uuid AND rp.permission_uuid = p.uuid
);
