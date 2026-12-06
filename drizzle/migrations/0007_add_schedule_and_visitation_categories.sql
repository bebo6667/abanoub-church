ALTER TABLE public.schedules
  ADD COLUMN IF NOT EXISTS schedule_type text NOT NULL DEFAULT 'friday';

ALTER TABLE public.visitations
  ADD COLUMN IF NOT EXISTS contact_type text NOT NULL DEFAULT 'visit';

ALTER TABLE public.schedules
  ADD CONSTRAINT schedules_schedule_type_check
  CHECK (schedule_type IN ('friday', 'occasion', 'holy_week'));

ALTER TABLE public.visitations
  ADD CONSTRAINT visitations_contact_type_check
  CHECK (contact_type IN ('visit', 'call', 'follow_up'));