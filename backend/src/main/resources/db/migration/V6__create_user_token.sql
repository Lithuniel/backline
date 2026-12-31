CREATE TABLE user_token (
    id         BINARY(16)  NOT NULL,
    user_id    BINARY(16)  NOT NULL,
    purpose    VARCHAR(30) NOT NULL,
    token_hash VARCHAR(64) NOT NULL,
    expires_at DATETIME(6) NOT NULL,
    used_at    DATETIME(6) NULL,
    created_at DATETIME(6) NOT NULL,
    CONSTRAINT pk_user_token PRIMARY KEY (id),
    CONSTRAINT ux_user_token_hash UNIQUE (token_hash),
    CONSTRAINT fk_user_token_user FOREIGN KEY (user_id) REFERENCES app_user (id) ON DELETE CASCADE,
    INDEX ix_user_token_user_purpose (user_id, purpose)
);
