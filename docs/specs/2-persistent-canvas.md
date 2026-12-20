# 2. One 3D canvas that survives page and language changes

Issue 2. Decision: [0002](../decisions/0002-framework-and-hosting.md). This proves the framework choice with a plain test cube. No muscle data.

## What is built

A fixed viewer panel on every page. It holds one WebGL canvas with a cube the learner can orbit and zoom. Links between pages and between languages swap the page text but keep the same canvas element and the same camera. If the browser loses the WebGL context, the view is drawn again when the context returns.

## Parts

- **Astro `ClientRouter`** (`astro:transitions`, in `Base.astro`) turns link clicks, back and forward into page swaps instead of full loads. Source: Astro docs, "View transitions".
- **`<Viewer client:only="react" transition:persist />`** in `Base.astro`, outside `<main>`. `transition:persist` moves the existing island into the new page instead of rebuilding it. Because the viewer is in the layout, it matches on every page. `client:only` means no server rendering of WebGL.
- **`Viewer.tsx`**: React Three Fiber `Canvas` (`frameloop="demand"`, `dpr` capped at 2), one box, three.js `OrbitControls` created in an effect (no drei). Shows a plain status text when WebGL is missing or the context is lost. Receives its texts as props from the page language.
- **Test interface** `window.__viewer`: `camera()` returns the camera uuid, position and target, `frames()` counts drawn frames, `loseContext()` and `restoreContext()` use `WEBGL_lose_context`. It has no hook that draws or requests a frame, so tests see only what the app draws by itself (canvas screenshots).
- **Without JavaScript** the layout shows a `<noscript>` message; all page text is server-rendered. Without WebGL 2 (three.js 0.187 needs it; the probe asks for `webgl2`) or when creating the renderer throws, an error boundary shows the same translated message.
- **Pages:** the home page and an `about` page (`/ru/about/`, `/en/about/`), so there are links to follow. The language links keep the current page.

## Files

`src/components/viewer/Viewer.tsx`, `src/layouts/Base.astro`, `src/pages/[lang]/index.astro`, `src/pages/[lang]/about.astro`, `src/locales/*` (new keys only), `astro.config.mjs` (React integration), `tests/canvas.spec.ts`.

## Dependencies (exact, from research 03 section 6, existence checked on npm)

three 0.187.0, @react-three/fiber 9.8.2, react and react-dom 19.3.1 (fiber 9.8.2 allows React 19 below 19.4), @astrojs/react 7.1.10, and dev types for three, react, react-dom. Install scripts stay blocked. drei is not added: it is not needed yet.

## Tests (Playwright, desktop and phone)

- **canvas:** the learner drags the cube (touch through CDP on the phone project, mouse on desktop). The test records the initial camera, requires the camera to move more than 0.5 units with the same camera uuid, and takes a canvas screenshot. Then 10 link changes (page links and the language switch, which keeps the page), 5 browser back and 5 forward, each to an exact route from a recorded sequence. A step that leaves the URL unchanged fails and is not counted; exactly 20 confirmed changes are required. After each: same marked canvas element, only one canvas, same camera (uuid, position, target), the translated region label, and an identical canvas screenshot.
- **context:** after the drag, lose the context, check the status text, restore it, and require the camera unchanged and the canvas screenshot equal to the one from before the loss, with no test-caused render. Repeated with a page change between loss and restore.
- **no JavaScript** and **no WebGL 2** (all canvases, and creation failing after the probe passes, with WebGL 1 still available): page text and a plain message in both languages.

Checked by breaking the app on purpose: no redraw after restore, camera reset on navigation, canvas recreated (no `transition:persist`), and a history step that does nothing each make the matching test fail.

## Not covered here

Keyboard camera controls belong to issue 7. A real iPhone or iPad (owner's check, listed in the pull request). The test cube is not a performance measure.

## Findings

- Viewer chunk about 242 kB gzip (three.js and fiber), plus about 64 kB for the React client and about 6 kB for the router; text pages load the viewer only through the island. Splitting three.js further is a later job.
- `getExtension("WEBGL_lose_context")` returns null while the context is lost, so the viewer fetches it before loss.
- Playwright's text search skips `<noscript>`, so the no-JavaScript test uses a CSS selector.
- Checked: removing `transition:persist` makes the canvas test fail.

## Owner check on a real iPhone or iPad

The dev server (`pnpm dev`) listens on localhost only, so a phone cannot reach it. Serve the production build on the local network instead, with the Mac and the phone on the same Wi-Fi:

```
pnpm build && pnpm exec wrangler dev --ip 0.0.0.0 --port 8787
```

Wrangler prints the network address, in the form `http://<your Mac's address>:8787`. Open `/ru/` there in Safari (plain http is fine for WebGL). Then: drag the cube to an odd angle; tap About, Home, the language link and the browser back button 20 times in total; the cube must keep its angle and never flash blank or reload. Comment the result on issue 2. (Reaching the printed address from another device was not tested in the agent sandbox; a Mac firewall prompt may need allowing.)
