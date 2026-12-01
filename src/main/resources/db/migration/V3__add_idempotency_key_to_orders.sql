ALTER TABLE tb_order ADD COLUMN idempotency_key VARCHAR(100);

ALTER TABLE tb_order
    ADD CONSTRAINT uk_order_customer_idempotency_key UNIQUE (customer_id, idempotency_key);
