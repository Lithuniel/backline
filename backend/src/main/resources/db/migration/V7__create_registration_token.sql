CREATE TABLE registration_token (
    id         BINARY(16)   NOT NULL,
    email      VARCHAR(254) NOT NULL,
    token_hash VARCHAR(64)  NOT NULL,
    expires_at DATETIME(6)  NOT NULL,
    created_at DATETIME(6)  NOT NULL,
    CONSTRAINT pk_registration_token PRIMARY KEY (id),
    CONSTRAINT ux_registration_token_hash UNIQUE (token_hash),
    INDEX ix_registration_token_email (email),
    INDEX ix_registration_token_expires (expires_at)
) COLLATE = utf8mb4_0900_ai_ci;
