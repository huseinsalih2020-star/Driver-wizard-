-- Allow signed-in users to issue column-scoped UPDATE requests for team member
-- role/permission fields. RLS remains the authorization boundary: only owners
-- may update rows through the existing team_members UPDATE policy.
-- Deliberately do not grant table-level UPDATE.
GRANT UPDATE (role, allow_custody, allow_expenses, allow_gps)
ON TABLE public.team_members
TO authenticated;
