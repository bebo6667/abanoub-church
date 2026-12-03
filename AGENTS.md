# Project Rules

- Keep AI generation in authenticated `*.functions.ts` handlers with server-verified role checks; keep reusable policy and link-building helpers pure and adjacent so permission and URL rules can be tested without provider calls.