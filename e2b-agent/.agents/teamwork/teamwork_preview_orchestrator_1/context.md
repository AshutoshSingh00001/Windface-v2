# Context

## Environment
- Project directory: `/Users/lume/.gemini/antigravity/scratch/Windface/e2b-agent`
- Stack: TypeScript, Node.js, E2B Desktop Sandbox, Playwright CDP, XFCE / AT-SPI2 / Dogtail, Blender Python
- Mode: Development
- Parent Conversation ID: `2a42399e-1a67-45f3-9abd-76c305aee432`

## Key Requirements from ORIGINAL_REQUEST.md (2026-10-13T06:09:29Z)
- R1: `desktop_screenshot` tool with window/element cropping (`scrot -a`), `displayFile` (`feh -F`), delivery gating (`allowDelivery`), `screenshotDelivered`.
- R2: Zero-dependency PNG luminance pre-flight guard (`calculatePngLuminance`), RFC 2083 unfiltering (Sub, Up, Average, Paeth), $Y = 0.299R + 0.587G + 0.114B$, $< 5.0 / 255$ threshold check in `send_sandbox_image` and `desktop_screenshot`.
- R3: Sandboxed Dogtail AT-SPI helper (`/tmp/dogtail_helper.py`), XFCE a11y initialization, `desktop_get_tree`, `desktop_click`, `desktop_type`.
- R4: Remote Electron CDP bridge, port bridging 9225 -> 9224 with host header rewrite, `playwright.chromium.connectOverCDP`, detection heuristics.
- R5: 4-tier behavioral rules in `rules.md` Sec 7 & `src/agent.ts`, headless Blender studio standard, finish tool validation gating.
