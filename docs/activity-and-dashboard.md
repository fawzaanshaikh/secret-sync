# Change log, activity feed, and the dashboard

## Change log

- Every applied change (not proposed, applied) writes one row per key into `change_log`: `project_id`, `branch_id`, `key`, `action`, `actor_id`, `source` (`direct` or `proposal`), `proposal_id` (null for direct), `created_at`.
- Written in exactly two places, at the moment the change actually takes effect:
  - `POST /api/projects/:projectId/env/:branchId` on an unprotected branch (`source: 'direct'`).
  - `proposalService.review` when a proposal crosses its required-approvals threshold (`source: 'proposal'`, `proposal_id` set, `actor_id` is the reviewer whose approval tipped it over, not the original proposer).
- A proposal's changes are only logged once, when approved. A rejected proposal never appears in the change log.
- This is a true append-only history (every individual change event, not just the latest state), unlike `env_vars.updated_at` which is overwritten on each edit to the same key.

## Recent activity feed

- `GET /api/activity/recent?limit=N` (default 15, capped at 50): the most recent `change_log` rows, joined with project/branch names and the actor's username. Admins see activity across every project; a member only sees activity for projects they belong to.
- Surfaced on `DashboardPage.jsx` as a "Recent activity" list: action badge, key, branch/project, actor, relative time.

## Dashboard stats

- `GET /api/projects` (project list) now also returns, per project: `env_var_count` (total across all branches) and `recent_change_count` (`change_log` rows in the last 7 days, hardcoded window via `datetime('now', '-7 days')` in `projectRepository.listForUser`).
- The dashboard sums these across all visible projects for its top stat tiles (project count, total env vars, total recent changes). Stat tiles are fixed-width (`180px`), not stretched to fill the row.
- `GET /api/activity/daily?days=N` (default 7, capped at 30): change counts grouped by calendar day (UTC), scoped the same way as `/recent` (admin sees all, member sees their projects). Days with zero changes are simply absent from the response; the frontend (`lib/dailyBuckets.js`) zero-fills them so the chart always shows a continuous run of days.
- `ActivityBarChart.jsx`: the "changes in last 7 days" stat tile's sparkline and the dashboard's bar chart both render from this same daily data.

## Dashboard vs. Projects page

- The project list and "New project" form moved off the dashboard onto their own page (`ProjectsPage.jsx`, route `/projects`, linked from the sidebar). Clicking a project still goes to `/projects/:projectId` as before.
- `DashboardPage.jsx` is now an overview only: stat tiles, the pending-reviews board, and the recent-activity feed. It no longer lists or creates projects.
