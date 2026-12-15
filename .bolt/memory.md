# Project memory

## Product intent & audience

- Multi-part workspace (monorepo): website frontend lives in `artifacts/heer-website` and builds to `artifacts/heer-website/dist/public`.
- Site has a separate API server handling payments, OTP (authentication), and shipping; API server is not part of static publishing.

## Brand personality & voice

- No explicit brand voice inferred yet.

## Visual design & UX direction

- Frontend uses TipTap/ProseMirror rich-text editor (focus/a11y issue seen with `aria-hidden` ancestor while editor is focused — prefer `inert` over `aria-hidden` for hidden containers).

## Decisions, constraints & rationale

- Publishing via Bolt requires a build output directory named `dist` at the repo root; root build was extended to copy the frontend build output from `artifacts/heer-website/dist/public` to root-level `dist` after build, so the publisher can find it. Verified root build runs end to end.
- Root build script typechecks and builds sub-projects; it alone produces no root output, hence the copy step.

## Open questions & assumptions

- Assume static publishing covers only the website; API server deployment is handled separately — confirm whether API needs separate hosting/publishing flow.
- Exact build tooling for the frontend (Vite assumed, unconfirmed) not yet verified.