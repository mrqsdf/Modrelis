CREATE TABLE card
(
    uuid           VARCHAR(36)      NOT NULL,
    title          VARCHAR(255) NOT NULL,
    project_uuid   VARCHAR(36)  NOT NULL,
    card_type_uuid VARCHAR(36)  NOT NULL,
    created_at     datetime(3)  NOT NULL,
    updated_at     datetime(3)  NOT NULL,
    CONSTRAINT pk_card PRIMARY KEY (uuid)
);

CREATE TABLE card_field
(
    uuid           VARCHAR(36)      NOT NULL,
    card_type_uuid VARCHAR(36)  NOT NULL,
    field          VARCHAR(150) NOT NULL,
    obligatory     BIT(1)       NOT NULL,
    type           VARCHAR(50)  NOT NULL,
    CONSTRAINT pk_card_field PRIMARY KEY (uuid)
);

CREATE TABLE card_type
(
    uuid          VARCHAR(36)      NOT NULL,
    title         VARCHAR(255) NOT NULL,
    project_uuid  VARCHAR(36)  NOT NULL,
    created_at    datetime(3)  NOT NULL,
    updated_at    datetime(3)  NOT NULL,
    CONSTRAINT pk_card_type PRIMARY KEY (uuid)
);

CREATE TABLE project
(
    uuid          VARCHAR(36)      NOT NULL,
    name          VARCHAR(255) NOT NULL,
    created_at    datetime(3)  NOT NULL,
    updated_at    datetime(3)  NOT NULL,
    CONSTRAINT pk_project PRIMARY KEY (uuid)
);

ALTER TABLE card_field
    ADD CONSTRAINT uk_card_field_name_card_type UNIQUE (field, card_type_uuid);

ALTER TABLE card_type
    ADD CONSTRAINT uk_card_type_title_project UNIQUE (title, project_uuid);

ALTER TABLE card_field
    ADD CONSTRAINT FK_CARD_FIELD_ON_CARD_TYPE_UUID FOREIGN KEY (card_type_uuid) REFERENCES card_type (uuid);

ALTER TABLE card
    ADD CONSTRAINT FK_CARD_ON_CARD_TYPE_UUID FOREIGN KEY (card_type_uuid) REFERENCES card_type (uuid);

ALTER TABLE card
    ADD CONSTRAINT FK_CARD_ON_PROJECT_UUID FOREIGN KEY (project_uuid) REFERENCES project (uuid);

ALTER TABLE card_type
    ADD CONSTRAINT FK_CARD_TYPE_ON_PROJECT_UUID FOREIGN KEY (project_uuid) REFERENCES project (uuid);

