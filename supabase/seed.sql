-- Sample rows for local development ONLY. Do not run against production.
--
-- These are not real certificates and the holder names are invented. The
-- /verify page deliberately does not advertise a number to try: inviting people
-- to test with a made-up number on a page whose entire purpose is proving which
-- certificates are genuine works against the point of the page.
insert into public.certificates (number, holder_name, programme, duration, issued_on)
values
  ('ITN-2026-0148', 'Sample Holder One', 'Full-stack web development', '3 months · May–Jul 2026', '2026-08-02'),
  ('ITN-2025-0091', 'Sample Holder Two', 'React & UI engineering',     '6 weeks · Sep–Oct 2025', '2025-10-18'),
  ('ITN-2025-0034', 'Sample Holder Three', 'Full-stack web development', '3 months · Jan–Mar 2025', '2025-04-11')
on conflict (number) do nothing;

-- A revoked row, to confirm it is reported exactly like "no record".
insert into public.certificates (number, holder_name, programme, duration, issued_on, revoked)
values ('ITN-2025-0002', 'Sample Revoked', 'Full-stack web development', '3 months', '2025-05-01', true)
on conflict (number) do nothing;
