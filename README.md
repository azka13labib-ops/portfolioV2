# Azka Lab — Interactive 3D Portfolio

A stylized 3D desk setup with an entire portfolio OS mounted on the monitor. Click the monitor (or the **Focus Monitor** button) and GSAP flies the camera into an interactive, scrollable interface running inside the screen.

Built with **React 19 + TypeScript + Vite**, **Three.js**, **@react-three/fiber**, **@react-three/drei**, **GSAP**, **Tailwind CSS**, and **lucide-react**.

## Run it

```bash
cd azka-portfolio
npm install
npm run dev       # http://localhost:5173
npm run build     # type-check + production build
npm run preview
```

## What's inside

```text
src/
  components/
    DeskScene.tsx      # Room, desk, PC tower, lamp, peripherals, monitor, <Html> screen
    CameraRig.tsx      # OrbitControls, idle parallax, GSAP room <-> monitor transitions
    AzkaOS.tsx         # Overview / Projects / Contact mini-OS and sandboxes
    Hud.tsx            # Focus Monitor / Back to Desk controls
    LoadingOverlay.tsx # Boot screen driven by useProgress
    ProgressReporter.tsx
  data/profile.ts      # Contact handles and personal details
  index.css            # Tailwind + screen/scrollbar styling
```

### Interactions

| Action | Result |
| --- | --- |
| Drag / scroll in room view | Orbit + zoom, clamped so the camera can't go under the desk |
| Move the mouse while idle | Subtle parallax "breathing" |
| Click the monitor or **Focus Monitor** | GSAP camera dive onto the display |
| **Escape** / **← Back to Desk** | GSAP return to the room, orbit re-enabled |
| Overview / Projects / Contact tabs | Mini-OS navigation |
| **Simulate PDF Parse** | Mock PyMuPDF page split + print cost (color Rp 2.000, B&W Rp 500) |
| **Simulate +1 Voice Day / Skip 2 Days** | Discord role state machine (7 active days awards, 2 inactive revokes) |
| Copy buttons | Clipboard with a fallback and "COPIED" feedback |

### Notes

- **Zero external 3D assets** — every object is built from R3F primitives (`RoundedBox`, cylinders, torus, tubes). Fonts are bundled with `@fontsource`.
- **White-lavender hardware** — monitor bezel, stand, PC shell, keyboard keycaps, and mouse share a frosted-white palette with violet accents, so the setup reads soft and minimal against the dark room.
- **Neon wall decor** — a nine-panel honeycomb (`ExtrudeGeometry` rings + frosted plates) that shifts from white at the top-left to violet at the bottom-right, a rounded neon triangle, and violet wash lights behind the desk. The monitor gets a subtle purple bias light; the wall/floor tones are lavender-black.
- **Monitor screen** uses `<Html transform occlude distanceFactor={0.8}>` with a 1440×810 design surface, which maps to a 2.88×1.62 world-unit display. Pointer events on the OS are disabled in room view so clicks reach the monitor mesh; they are enabled while focused. The `<Html>` gets a stable `portal` target so its inner React root is not torn down and re-created when R3F connects its event layer.
- **Focus framing** is aspect-aware: the camera fits the full 16:9 screen with breathing room at any viewport size. The room view does the same against the desk width on narrow/portrait screens.
- **Cleanup** — R3F disposes geometries, materials, and the WebGL context on unmount. Fans animate via `useFrame`; static contact shadows render once (`frames={1}`).
- **StrictMode is disabled** in `main.tsx` intentionally. Its double-mount cycle conflicts with drei's `<Html>` portal in development and can leave the screen empty. Production is unaffected either way.
- **Loader** is wall-clock gated (min 1.8 s, 0.7 s fade), so a throttled background tab can't strand the overlay at 99%.

### Swap in a custom `.glb`

The scene is modular. To replace the procedural setup:

1. Drop your model into `public/models/desk.glb`.
2. Create a small component using `useGLTF('/models/desk.glb')` and render `<primitive object={scene} />`.
3. Replace the contents of `<Desk />` in `DeskScene.tsx` (or render your GLB alongside the existing monitor) and keep the monitor's `Html` placement/dimensions, `CameraRig`, and HUD as-is.

### Personalize

Update `src/data/profile.ts` for Discord/GitHub/inquiry copy. Name, bio, stack, and projects live in `src/components/AzkaOS.tsx`. The site metadata is in `index.html`.
