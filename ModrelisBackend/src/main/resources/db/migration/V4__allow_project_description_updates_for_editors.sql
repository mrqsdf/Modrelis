INSERT INTO role_permissions (role_uuid, permission_uuid)
SELECT r.uuid, p.uuid
FROM roles r
JOIN permissions p ON p.name_key = 'permission.project.update_project.name'
WHERE r.name = 'ROLE_PROJECT_EDITOR'
  AND r.admin_role = 0
  AND NOT EXISTS (
    SELECT 1
    FROM role_permissions rp
    WHERE rp.role_uuid = r.uuid AND rp.permission_uuid = p.uuid
  );
