# Roles and permissions

## Roles

- Two roles only: `admin` and `member`. No other role values are accepted (`server/src/routes/users.js`).
- First account created via `/api/auth/setup` is always `admin`. This endpoint self-disables once any user exists (`userRepository.countAll() > 0` returns 409) (`server/src/routes/auth.js`).
- Additional users (admin or member) are created by an existing admin via `POST /api/users` (`requireAdmin`).

## Project membership

- A project is only visible/usable by its members, except admins see and can act on every project regardless of membership (`projectRepository.listForUser`, `requireProjectMember` middleware bypass for `role === 'admin'`).
- Creating a project automatically adds the creator as a member (`projectRepository.create`).
- Admins add/remove members via `POST /api/projects/:projectId/members` and `DELETE /api/projects/:projectId/members/:userId`, exposed in the UI as a "Members" card on the project page (select an existing user to add, "Remove" next to each member).
- Creating a user does not add them to any project. An admin must explicitly add them as a member of each project they need access to, except for the pending-review queue (see below), which admins see regardless of membership.
- Admins delete a project via `DELETE /api/projects/:projectId`, exposed in the UI as a "Delete" button on each project card in the Projects list. Deleting a project permanently removes its branches, env vars, members, proposals, and change log entries (`ON DELETE CASCADE`, `server/src/db/migrations/001_init.sql`, `002_change_log.sql`). There is no undo, so the UI asks for confirmation before calling the API, via the shared `ConfirmProvider`/`useConfirm()` dialog (`ui/src/context/ConfirmContext.jsx`), not a browser `window.confirm` popup. Any other destructive action should use the same dialog for consistency.

## Password confirmation on impactful actions

- Certain actions require the acting user to re-enter their own account password alongside the request (step-up auth), verified server-side against their stored bcrypt hash via `requirePasswordConfirmation` (`server/src/middleware/auth.js`). No separate shared secret: the check always ties back to a specific user.
- Gated routes: `POST /api/projects` (create), `DELETE /api/projects/:projectId` (delete), `POST /api/projects/:projectId/members` (add member), `DELETE /api/projects/:projectId/members/:userId` (remove member), `PATCH /api/projects/:projectId/branches/:branchId/protection`, `PUT /api/projects/:projectId/branches/:branchId/reviewers`.
- `POST /api/proposals/:proposalId/reviews` (approve/reject a proposal) is gated only when the reviewer is an admin (`requirePasswordConfirmationIfAdmin`). Member reviewers approve/reject as before, with no extra step, since review eligibility isn't role-based (see Review flow docs).
- Missing password returns 400, an incorrect password returns 401, both before the underlying action runs.
- In the UI, this is a password field inside the same confirmation dialog (`ConfirmProvider`/`useConfirm({ requirePassword: true })`, `ui/src/context/ConfirmContext.jsx`), not a separate step. The password travels with the action's own request, there's no intermediate confirmation token.
- The required-approvals input on branch settings now requires an explicit "Save" click (rather than applying on every keystroke), since each save is password-gated.

## What each role can do

- **Admin**: create projects, delete projects, create/manage users, add/remove project members, toggle branch protection, set required approval count, restrict a branch's reviewer list, create branches, bypass membership checks on any project.
- **Member**: view/edit env vars on projects they're a member of (subject to branch protection), propose changes on protected branches, review/approve proposals they're eligible for.

## UI-level RBAC

- Admin-only controls (user management, branch settings, project creation) are hidden from members rather than shown-disabled, matching the server's hard 403 on those routes.
