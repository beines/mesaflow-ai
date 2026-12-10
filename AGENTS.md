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

## Application architecture
- Preserve the target project's framework, dependency versions, router bootstrap, and server initialization when importing source; this keeps the app compatible with the managed runtime.
- Keep feature screens in their source modules and expose them through the existing file-based routes; this preserves the repository's shared UI and navigation contracts.
- Read and mutate operational data through authenticated server functions and the shared query-backed provider; database membership RLS isolates every restaurant and no local demo fallback is allowed.
- Keep the operational pages under the client-only authenticated layout and public account recovery outside it; sessions must be validated before protected data loads.
- Preserve operational history with append-only database triggers and restrictive foreign keys; legacy simulation records remain unchanged.
- Compute versioned capacity reports in a pure TypeScript engine called only by an authenticated server function; authorize restaurant writing before privileged insertion so clients cannot submit fabricated results.
