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

## Project architecture
- Keep widget URLs and diagnostic states in browser-safe modules; web rendering uses original iframes and OBS exports use original top-level browser sources, never proxies or simulated content.
- Treat iframe load events as document signals, not proof of rendering or event delivery; visual and waiting states require explicit user confirmation.
- Keep historical header observations separate from current iframe tests; cross-origin browser restrictions prevent automatic inspection of provider DOM and response headers.
- Share the fixed 1080×1920 non-overlapping layout between the panel and OBS export; aspect-fit whole source frames rather than crop them, so both outputs preserve the same composition.
- Generate OBS scene collections only on explicit download and never persist them; they contain private overlay links and require local video-resolution setup and event verification.
- Load the user-supplied QR through its asset pointer; the PixGG alert URL lives only in the PIXGG_ALERT_URL secret, served by a server function to the private panel (owner accepted browser exposure), never in source, logs or OBS exports.
- Widget iframes use color-scheme: light so the dark app scheme never forces an opaque white canvas; TikFinity internals (fonts, bar colors) are styled only in TikFinity's own editor.

- Keep game rules in browser-safe plain TypeScript and scenes in R3F on client-only routes; rendering must not define the game rules.
- Load CC0 game models through asset pointers and normalize cloned instances once; never mutate cached GLTF scenes.
- Manual test actions and platform events share one normalized command pipeline, with platform-scoped participant IDs and explicit test labels.
- The clean game route mirrors same-origin tabs through BroadcastChannel only; OBS is a separate browser process and runs its own local WebSocket session, not an assumed cross-process mirror.
- Use the development-only window.__game.state(), command(nickname, text), start(), and sim(seconds) hooks plus canvas[data-scene-ready] to verify games without relying on software-rendered frame timing.
- Scene materials resolve semantic CSS tokens through a canvas color conversion; keep visual colors in the global stylesheet.
- Include each game's state and settings in the shared snapshot and OBS URL validation; otherwise larger club configurations can break transmission loading.
- Chat narration uses the browser's built-in speech synthesis, never paid TTS; the owner has no budget for credits or voice services.
- Chat-driven live effects (party, spotlight, polls) are decided in src/lib/chat-voice.ts and mirrored from the Studio to the Panel via the livescope-control BroadcastChannel.
- The root owns the browser-safe live-session provider for Dashboard, Chat, and Gifts; local connection and recent events survive client navigation, while the existing Studio and games retain their separate command sessions until explicitly unified.
- Keep the home dashboard operational and widget diagnostics at /diagnostico; stage unavailable integrations explicitly rather than presenting future modules as connected or playable.
- Share Live Ranking geometry between the preview and OBS collection; export its decoration separately from original provider browser sources and leave the camera aperture transparent so OBS can supply its own camera.
