ALTER TABLE equipment
    ADD COLUMN acquisition_currency VARCHAR(3) NOT NULL DEFAULT 'EUR' AFTER acquisition_value,
    ADD CONSTRAINT ck_equipment_acquisition_currency CHECK (acquisition_currency IN
        ('USD', 'CAD', 'EUR', 'GBP', 'AUD', 'JPY', 'NZD', 'MXN', 'DKK',
         'SEK', 'CHF', 'BRL', 'HKD', 'NOK', 'PHP', 'PLN', 'HUF', 'CZK'));

CREATE TABLE exchange_rate (
    currency      VARCHAR(3)     NOT NULL,
    rate_date     DATE           NOT NULL,
    units_per_eur DECIMAL(28, 8) NOT NULL,
    CONSTRAINT pk_exchange_rate PRIMARY KEY (currency, rate_date),
    CONSTRAINT ck_exchange_rate_units_per_eur CHECK (units_per_eur > 0),
    INDEX ix_exchange_rate_date (rate_date)
) COLLATE = utf8mb4_0900_ai_ci;
