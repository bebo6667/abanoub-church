import { readFileSync } from "node:fs";
import { expect, test } from "bun:test";

const migration = readFileSync(
  new URL("../drizzle/migrations/0006_secure_selected_security_findings.sql", import.meta.url),
  "utf8",
);

test("role checks only expose the caller's approved roles", () => {
  expect(migration).toContain("COALESCE(auth.uid() = _user_id, false)");
  expect(migration).toContain("p.status = 'approved'::public.profile_status");
});

test("new registrations cannot grant themselves the administrator role", () => {
  const signup = migration.split("CREATE OR REPLACE FUNCTION public.handle_new_user()")[1]?.split(
    "CREATE OR REPLACE FUNCTION public.protect_child_status()",
  )[0];

  expect(signup).toContain("'pending'::public.profile_status");
  expect(signup).not.toContain("INSERT INTO public.user_roles");
});

test("profile owners cannot change their own approval status", () => {
  expect(migration).toContain("NEW.id = auth.uid() AND NOT actor_is_admin");
  expect(migration).toContain("NEW.status := OLD.status");
});

test("shared hymn and announcement files require approved membership", () => {
  expect(migration).toContain("bucket_id = 'hymns' AND public.is_approved(auth.uid())");
  expect(migration).toContain("bucket_id = 'announcements' AND public.is_approved(auth.uid())");
});