-- ---------------------------------------------------------------------------
-- The defect 0043 fixed for avatars, one table over.
--
-- 0042's insert policy filters its subquery on agent_profiles.deleted_at. anon
-- does not hold SELECT on that column, a policy body runs with the caller's
-- privileges, so for a signed-out visitor the policy did not refuse the insert.
-- It raised (42501, "permission denied for table agent_profiles"). No signed-out
-- view of an agent's page has ever been recorded.
--
-- It stayed quiet because the route answers 200 whatever happens (BR-ANA-003,
-- analytics never blocks a visitor), and because until now the middleware
-- turned those requests away before they reached it.
--
-- THE FIX IS A DELETION, NOT A GRANT, for 0043's reason. The subquery runs under
-- the caller's own row policies, and public_can_read_verified_agent_profiles
-- already hides deleted profiles from anon. deleted_at stays withheld.
--
-- For `authenticated` one thing changes and is accepted: agents_read_own_profile
-- shows an agent their own deleted row, so that agent could record a view of
-- their own deleted page. The page itself does not render, nobody else can do
-- it, and the row is attributed to them.
-- ---------------------------------------------------------------------------

drop policy if exists "public_can_record_agent_profile_views"
  on public.agent_profile_views;

create policy "public_can_record_agent_profile_views"
on public.agent_profile_views
for insert
to anon, authenticated
with check (
  exists (
    select 1
    from public.agent_profiles ap
    where ap.id = agent_profile_id
      -- No deleted_at clause. Not an omission: see the header.
      and ap.verification_status = 'verified'
  )
);
