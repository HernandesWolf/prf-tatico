<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Architecture Decisions

- **Deterministic analytics boundary**: Keep all readiness, coverage, mastery, accuracy, and priority-action calculations in `src/lib/readiness-engine.ts` so metrics remain verifiable, unit-tested, and independent of external AI availability.
- **Multi-cycle edital model**: Store exam cycles in `public.edital_references` (`cycle_type`: `historico` vs. `ciclo_futuro`) with items in `public.edital_items` and per-user tracking in `public.user_edital_progress`, allowing new official editais (2027+) to be added without losing historical progress.
- **Authenticated route boundary**: Gate all student operational views under `src/routes/_authenticated/route.tsx` (`ssr: false`) using `supabase.auth.getUser()`, while keeping landing, auth, password recovery, and legal/transparency routes public and SSR-enabled.
- **Pedagogical persistence**: Keep question grading and its attempt/error/session/progress writes in one authenticated database operation with an idempotent attempt ID, so retries cannot duplicate results.
- **Spaced repetition**: Use the pure-JavaScript FSRS scheduler in `review-engine.ts` with per-user settings and version-checked writes, so memory scheduling is deterministic and concurrent reviews cannot overwrite each other.
- **Pedagogical content ownership**: Store candidate-authored questions and cards behind owner-scoped policies and profile cascades; never seed purported historical questions without an authorized source.
- **Pedagogical screens**: Keep shared forms and study UI outside route files, and fetch their owner-scoped data through authenticated server functions and Query loaders, so each module shares one consistent data boundary.
