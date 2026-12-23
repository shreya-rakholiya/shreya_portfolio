<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- The portfolio's Three.js artwork lives in a lazy-loaded scene component on the client-only index route, keeping WebGL out of server rendering.
- Read scene material colors from semantic CSS tokens; keep per-frame rotation and pointer/scroll motion in refs rather than React state.
- The opening combines a CC0 animated GLB character with original statue-hand texture planes and a bundled cloudy sky; keep model license provenance alongside asset pointers.
- Opening scroll beats and text-push travel are defined in src/lib/story.ts; the scene projects the character's shared contact point into page coordinates so text and character cannot drift onto separate timelines.
