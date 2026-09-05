DROP TABLE IF EXISTS billing_payment_requests;

ALTER TABLE organizations
    DROP COLUMN stripe_customer_id;
