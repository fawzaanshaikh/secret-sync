# Env var editing

## Change format

- All edits (protected or not) are submitted as a batch: `changes: [{ key, action, newValue? }]` to `POST /api/projects/:projectId/env/:branchId`.
- `action` is one of `add`, `update`, `delete`. `newValue` is required for `add`/`update`, omitted for `delete`.
- Key: 1-200 characters. No charset restriction enforced server-side (not required to be a valid shell env var name).
- Routing is decided purely by `branch.is_protected`: unprotected -> applied immediately and the updated list is returned; protected -> wrapped in a proposal and `202` is returned with the proposal.

## Editor behavior (`EnvVarEditor.jsx`)

- Edits are held client-side in a map keyed by env var key, diffed against the last-fetched server state. Only changed keys are sent on save, not the full set.
- Re-adding a deleted-and-not-yet-saved new key simply removes it from the pending edit set (no "add then delete" round trip).
- Values default to masked (`type="password"` style display, `••••••••`) with a per-row "Reveal" toggle. This applies both to the live editor and to each change inside a pending proposal's diff view.
- Save button label reflects the branch type: "Save changes" (unprotected) vs "Submit for review" (protected), same component for both.
- A protected branch shows its current `requiredApprovals` inline above the editor so the author knows how many approvals the proposal will need.

## Importing from a file

- "Import from .env/.csv" (in `EnvVarEditor.jsx`, parsing in `ui/src/lib/importFile.js`) reads a file client-side and stages its entries into the same pending-edits map used by manual add/edit. Nothing is sent to the server until the user clicks "Save changes"/"Submit for review": import is purely a faster way to fill in the diff, not a separate write path.
- `.env` format: `KEY=VALUE` per line. Blank lines and lines starting with `#` are skipped. Surrounding single or double quotes on the value are stripped. Only the first `=` on a line splits key from value, so `CONN_STRING=host=localhost;port=5432` parses as one key/value pair, not two.
- `.csv` format: requires a header row containing `key` and `value` columns (case-insensitive, any order, extra columns ignored); every other row is skipped. A CSV without both headers is rejected outright (error toast, nothing imported). Quoted fields (commas/quotes inside a value) are supported.
- A key that already exists on the branch is staged as `update` (overwriting the pending value, same as editing it by hand); a new key is staged as `add`. Rows with no key, or a key over 200 characters, are skipped and counted separately in the result toast.
- File reading happens via `FileReader` in the browser; the file's contents never pass through anything but this parsing step (no upload endpoint on the server for this).
