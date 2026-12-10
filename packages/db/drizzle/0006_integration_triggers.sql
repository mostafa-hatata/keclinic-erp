-- Integration outbox: database triggers add one integration_event row per active
-- partner connection whenever a booking, payment or lead changes. Every code path
-- (calendar, reception, online booking, KeChat API, imports) is covered this way.

CREATE OR REPLACE FUNCTION integration_enqueue(org text, ev text, ent text) RETURNS void AS $$
  INSERT INTO integration_event (id, organization_id, connection_id, provider, type, entity_id)
  SELECT 'iev_' || replace(gen_random_uuid()::text, '-', ''), c.organization_id, c.id, c.provider, ev, ent
  FROM integration_connection c
  WHERE c.organization_id = org AND c.status = 'active';
$$ LANGUAGE sql;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION integration_appointment_trg() RETURNS trigger AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    PERFORM integration_enqueue(NEW.organization_id, 'appointment.created', NEW.id);
  ELSIF NEW.status IS DISTINCT FROM OLD.status AND NEW.status IN ('cancelled', 'completed', 'no_show') THEN
    PERFORM integration_enqueue(NEW.organization_id, 'appointment.' || NEW.status::text, NEW.id);
  ELSIF (NEW.status IS DISTINCT FROM OLD.status AND NEW.status = 'confirmed')
     OR NEW.starts_at IS DISTINCT FROM OLD.starts_at
     OR NEW.provider_user_id IS DISTINCT FROM OLD.provider_user_id THEN
    PERFORM integration_enqueue(NEW.organization_id, 'appointment.updated', NEW.id);
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;
--> statement-breakpoint
CREATE TRIGGER integration_appointment AFTER INSERT OR UPDATE ON appointment
  FOR EACH ROW EXECUTE FUNCTION integration_appointment_trg();
--> statement-breakpoint
CREATE OR REPLACE FUNCTION integration_invoice_trg() RETURNS trigger AS $$
BEGIN
  IF NEW.status = 'paid' AND (TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM 'paid') THEN
    PERFORM integration_enqueue(NEW.organization_id, 'invoice.paid', NEW.id);
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;
--> statement-breakpoint
CREATE TRIGGER integration_invoice AFTER INSERT OR UPDATE OF status ON invoice
  FOR EACH ROW EXECUTE FUNCTION integration_invoice_trg();
--> statement-breakpoint
CREATE OR REPLACE FUNCTION integration_lead_trg() RETURNS trigger AS $$
BEGIN
  PERFORM integration_enqueue(NEW.organization_id, 'lead.created', NEW.id);
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;
--> statement-breakpoint
CREATE TRIGGER integration_lead AFTER INSERT ON crm_lead
  FOR EACH ROW EXECUTE FUNCTION integration_lead_trg();
