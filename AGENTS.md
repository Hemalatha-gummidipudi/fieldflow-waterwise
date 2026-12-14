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
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- All irrigation maths lives in `src/lib/irrigation.ts` as pure functions (no network, no clock) with tests in `src/test/irrigation.test.ts`. Why: the watering rule is the product; it must stay testable and identical wherever it is used.
- Never show a recommendation, moisture value or prediction without real input data; on a failed fetch show an error with retry, and label anything simulated or estimated. Why: farmers act on these numbers.
- Every user-facing string goes through `t()` from `src/lib/i18n.tsx` with an entry in all languages in `src/lib/translations.ts` (the non-English maps are typed to fail the build on a missing key). Names from saved data use `tName(slugKey, fallback)`.
- Weather and place search are fetched in the browser from Open-Meteo in `src/lib/weather.ts`. Why: no key is needed and it keeps server work out of the hot path.
- The farmer's own data is read and written with the browser client under row-level security (query options in `src/lib/farms.ts`); crop and soil values come from the database, never hard-coded in the UI.
- `src/hooks/use-auth.tsx` holds the app's only `onAuthStateChange` subscriber; read the user with `useAuth()`.
- Signed-in pages live under `src/routes/_authenticated/`; controls are at least 44px tall (`Button size="xl"` for primary actions). Why: used outdoors on phones.
