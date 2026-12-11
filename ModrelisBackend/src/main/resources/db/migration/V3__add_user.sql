CREATE TABLE IF NOT EXISTS permissions
(
    uuid            VARCHAR(36)  NOT NULL,
    name_key        VARCHAR(255) NOT NULL,
    description_key VARCHAR(255) NOT NULL,
    CONSTRAINT pk_permissions PRIMARY KEY (uuid)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS roles
(
    uuid       VARCHAR(36)  NOT NULL,
    name       VARCHAR(255) NOT NULL,
    admin_role BIT(1)       NOT NULL,
    CONSTRAINT pk_roles PRIMARY KEY (uuid)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS users
(
    uuid           VARCHAR(36)  NOT NULL,
    username       VARCHAR(255) NOT NULL,
    mail           VARCHAR(255) NOT NULL,
    password       VARCHAR(255) NOT NULL,
    new_user       BIT(1)       NOT NULL,
    reset_password BIT(1)       NOT NULL,
    created_at     DATETIME(3)  NOT NULL,
    updated_at     DATETIME(3)  NOT NULL,
    role_uuid      VARCHAR(36)  NULL,
    CONSTRAINT pk_users PRIMARY KEY (uuid),
    CONSTRAINT fk_users_on_role_uuid FOREIGN KEY (role_uuid) REFERENCES roles (uuid)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS role_permissions
(
    role_uuid       VARCHAR(36) NOT NULL,
    permission_uuid VARCHAR(36) NOT NULL,
    CONSTRAINT pk_role_permissions PRIMARY KEY (role_uuid, permission_uuid),
    CONSTRAINT fk_rolper_on_role FOREIGN KEY (role_uuid) REFERENCES roles (uuid),
    CONSTRAINT fk_rolper_on_permission FOREIGN KEY (permission_uuid) REFERENCES permissions (uuid)
) ENGINE=InnoDB;

CREATE TABLE project_users
(
    project_uuid VARCHAR(36) NOT NULL,
    user_uuid    VARCHAR(36) NOT NULL,
    role_uuid    VARCHAR(36) NOT NULL,
    CONSTRAINT pk_project_users PRIMARY KEY (project_uuid, user_uuid),
    CONSTRAINT fk_project_users_on_project_uuid FOREIGN KEY (project_uuid) REFERENCES project (uuid) ON DELETE CASCADE,
    CONSTRAINT fk_project_users_on_user_uuid FOREIGN KEY (user_uuid) REFERENCES users (uuid),
    CONSTRAINT fk_project_users_on_role_uuid FOREIGN KEY (role_uuid) REFERENCES roles (uuid)
) ENGINE=InnoDB;


ALTER TABLE permissions
    ADD CONSTRAINT uk_permissions_name_key UNIQUE (name_key);

ALTER TABLE roles
    ADD CONSTRAINT uk_roles_name_admin_role UNIQUE (name, admin_role);


