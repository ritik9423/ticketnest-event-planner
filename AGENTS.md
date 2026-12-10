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

## EventHub architecture

- Keep file-based TanStack routes thin and put reusable frontend modules under `src/components/eventhub`; this keeps pages consistent without replacing the platform router.
- Keep the demo store in `HubProvider` and seed fixtures in `src/services/mock.ts`; demo data lasts for the current page session and never masquerades as production data.
- Keep external Spring Boot Axios services in `src/services` and use `VITE_API_BASE_URL`; never silently substitute fixture data after an API failure.
- Production authentication, roles, publication visibility, ticket allocation, and email confirmation must come from the Spring Boot service; client-side demo controls are not security boundaries.
- Use semantic design tokens in `src/styles.css`; editor color choices are user content and may be applied as event-scoped CSS variables.
- Keep responsive layout overrides at the end of `src/styles.css`, with off-canvas workspace navigation at 800px and below; this keeps shared screens usable without changing business logic.
- Give each editor DndContext an event-scoped stable ID so server and browser accessibility attributes match.
- Keep JSON section and field configurations on each event and render them with shared public-page and dynamic-field components; saved editor content must drive public views.

- Platform admin signs in at `/admin/login` (separate from organization login); demo credentials live in admin-login.tsx only until Spring Boot issues PLATFORM_ADMIN JWTs — keeps admin and org entry points apart.

- Keep the reference-inspired visual refresh in shared semantic styles before device overrides; this preserves consistent event cards and mobile navigation without changing demo behavior.
