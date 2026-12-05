CREATE TABLE public.push_dispatch_secrets (
  id text PRIMARY KEY,
  token text NOT NULL
);
GRANT ALL ON public.push_dispatch_secrets TO service_role;
REVOKE ALL ON public.push_dispatch_secrets FROM PUBLIC, anon, authenticated;
ALTER TABLE public.push_dispatch_secrets ENABLE ROW LEVEL SECURITY;
CREATE POLICY push_dispatch_secrets_service_role_only
  ON public.push_dispatch_secrets
  FOR ALL TO service_role
  USING (true)
  WITH CHECK (true);
INSERT INTO public.push_dispatch_secrets (id, token)
VALUES ('notification_dispatch', gen_random_uuid()::text || gen_random_uuid()::text)
ON CONFLICT (id) DO NOTHING;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(auth.uid() = _user_id, false)
    AND EXISTS (
      SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = _user_id AND ur.role = _role
    )
    AND EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = _user_id AND p.status = 'approved'::public.profile_status
    );
$$;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  req_role public.requested_role;
BEGIN
  BEGIN
    req_role := COALESCE((NEW.raw_user_meta_data->>'requested_role')::public.requested_role, 'deacon');
  EXCEPTION WHEN OTHERS THEN
    req_role := 'deacon';
  END;

  INSERT INTO public.profiles (
    id, email, full_name, age, whatsapp, phone, address, church_name,
    spiritual_father, requested_role, status
  ) VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', ''),
    NULLIF(NEW.raw_user_meta_data->>'age', '')::integer,
    NEW.raw_user_meta_data->>'whatsapp',
    NEW.raw_user_meta_data->>'phone',
    NEW.raw_user_meta_data->>'address',
    NEW.raw_user_meta_data->>'church_name',
    NEW.raw_user_meta_data->>'spiritual_father',
    req_role,
    'pending'::public.profile_status
  );
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.protect_child_status()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  actor_is_admin boolean := public.has_role(auth.uid(), 'admin'::public.app_role);
  actor_can_manage_children boolean := public.has_role(auth.uid(), 'admin'::public.app_role)
    OR public.has_role(auth.uid(), 'servant'::public.app_role);
BEGIN
  IF TG_OP = 'UPDATE' AND NEW.id = auth.uid() AND NOT actor_is_admin THEN
    NEW.status := OLD.status;
    NEW.rejection_reason := OLD.rejection_reason;
  END IF;

  IF NEW.parent_id IS NOT NULL
     AND NOT actor_can_manage_children
     AND auth.uid() IS NOT NULL THEN
    IF TG_OP = 'INSERT' THEN
      NEW.status := 'pending';
      NEW.rejection_reason := NULL;
    ELSE
      NEW.status := OLD.status;
      NEW.rejection_reason := OLD.rejection_reason;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP POLICY IF EXISTS "Guardians can view their children" ON public.profiles;
CREATE POLICY "Guardians can view their children"
  ON public.profiles FOR SELECT TO authenticated
  USING (parent_id = auth.uid() AND public.is_approved(auth.uid()));

DROP POLICY IF EXISTS "Guardians can add children" ON public.profiles;
CREATE POLICY "Guardians can add children"
  ON public.profiles FOR INSERT TO authenticated
  WITH CHECK (parent_id = auth.uid() AND public.has_role(auth.uid(), 'guardian'::public.app_role));

DROP POLICY IF EXISTS "Guardians can update their children" ON public.profiles;
CREATE POLICY "Guardians can update their children"
  ON public.profiles FOR UPDATE TO authenticated
  USING (parent_id = auth.uid() AND public.is_approved(auth.uid()))
  WITH CHECK (parent_id = auth.uid() AND public.is_approved(auth.uid()));

DROP POLICY IF EXISTS "Guardians can remove their children" ON public.profiles;
CREATE POLICY "Guardians can remove their children"
  ON public.profiles FOR DELETE TO authenticated
  USING (parent_id = auth.uid() AND public.is_approved(auth.uid()));

DROP POLICY IF EXISTS "Guardians can mark children as deacons" ON public.user_roles;
CREATE POLICY "Guardians can mark children as deacons"
  ON public.user_roles FOR INSERT TO authenticated
  WITH CHECK (
    role = 'deacon'::public.app_role
    AND public.is_approved(auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.profiles c
      WHERE c.id = user_id AND c.parent_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Guardians respond for their children" ON public.attendance_responses;
CREATE POLICY "Guardians respond for their children"
  ON public.attendance_responses FOR INSERT TO authenticated
  WITH CHECK (
    public.is_approved(auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.profiles c
      WHERE c.id = user_id AND c.parent_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Guardians update children responses" ON public.attendance_responses;
CREATE POLICY "Guardians update children responses"
  ON public.attendance_responses FOR UPDATE TO authenticated
  USING (
    public.is_approved(auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.profiles c
      WHERE c.id = user_id AND c.parent_id = auth.uid()
    )
  )
  WITH CHECK (
    public.is_approved(auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.profiles c
      WHERE c.id = user_id AND c.parent_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Guardians view children responses" ON public.attendance_responses;
CREATE POLICY "Guardians view children responses"
  ON public.attendance_responses FOR SELECT TO authenticated
  USING (
    public.is_approved(auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.profiles c
      WHERE c.id = user_id AND c.parent_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Guardians self report for children" ON public.attendance_checkins;
CREATE POLICY "Guardians self report for children"
  ON public.attendance_checkins FOR INSERT TO authenticated
  WITH CHECK (
    public.is_approved(auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.profiles c
      WHERE c.id = user_id AND c.parent_id = auth.uid()
    )
    AND checked_by = auth.uid()
    AND self_reported = true
    AND confirmed_by IS NULL
  );

DROP POLICY IF EXISTS "Guardians update children self reports" ON public.attendance_checkins;
CREATE POLICY "Guardians update children self reports"
  ON public.attendance_checkins FOR UPDATE TO authenticated
  USING (
    public.is_approved(auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.profiles c
      WHERE c.id = user_id AND c.parent_id = auth.uid()
    )
    AND self_reported = true
    AND confirmed_by IS NULL
  )
  WITH CHECK (
    public.is_approved(auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.profiles c
      WHERE c.id = user_id AND c.parent_id = auth.uid()
    )
    AND self_reported = true
    AND confirmed_by IS NULL
  );

DROP POLICY IF EXISTS "Guardians view children checkins" ON public.attendance_checkins;
CREATE POLICY "Guardians view children checkins"
  ON public.attendance_checkins FOR SELECT TO authenticated
  USING (
    public.is_approved(auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.profiles c
      WHERE c.id = user_id AND c.parent_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Signed-in read hymns" ON public.hymn_details;
CREATE POLICY "Signed-in read hymns"
  ON public.hymn_details FOR SELECT TO authenticated
  USING (public.is_approved(auth.uid()));

DROP POLICY IF EXISTS "Avatar View" ON storage.objects;
CREATE POLICY "Avatar View"
  ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Signed-in read hymn videos" ON storage.objects;
CREATE POLICY "Signed-in read hymn videos"
  ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'hymns' AND public.is_approved(auth.uid()));

DROP POLICY IF EXISTS "announcements_read_authenticated" ON storage.objects;
CREATE POLICY "announcements_read_authenticated"
  ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'announcements' AND public.is_approved(auth.uid()));

CREATE OR REPLACE FUNCTION public.dispatch_push_on_notification()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  dispatch_token text;
BEGIN
  SELECT token INTO dispatch_token
  FROM public.push_dispatch_secrets
  WHERE id = 'notification_dispatch';

  IF dispatch_token IS NULL THEN
    RAISE WARNING 'Push dispatch credential is missing';
    RETURN NEW;
  END IF;

  PERFORM net.http_post(
    url := 'https://abanoub-church.lovable.app/api/public/hooks/send-push',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || dispatch_token
    ),
    body := jsonb_build_object('notification_id', NEW.id)
  );
  RETURN NEW;
END;
$$;