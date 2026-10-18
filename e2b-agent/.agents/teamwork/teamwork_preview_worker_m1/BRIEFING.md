# BRIEFING — 2026-10-13T06:29:45Z

## Mission
Implement Milestone 1: Zero-Dependency Defiltered PNG Luminance Pre-Flight Guard (R2).

## 🔒 My Identity
- Archetype: teamwork_preview_worker
- Roles: implementer, qa, specialist
- Working directory: /Users/lume/.gemini/antigravity/scratch/Windface/e2b-agent/.agents/teamwork/teamwork_preview_worker_m1
- Original parent: ecce7b61-efcd-4282-8542-5a46c2aaf2cc
- Milestone: Milestone 1 (R2 PNG Luminance Guard)

## 🔒 Key Constraints
- Exclusive file ownership: `src/tools/computer_use.ts` (or `src/png.ts` if modularized) and `test_png_luminance.ts` (or adding tests into `test_agent.ts`). Do NOT touch any other source or test files.
- Mandatory integrity: No cheating, no fake implementations, real RFC 2083 unfiltering and real ITU-R BT.601 luminance calculation.
- Zero external dependencies: native node:zlib only, no external npm packages (no pngjs, sharp, etc.).
- Ensure all 101 existing tests plus new unit tests pass with 0 regressions.
- `npx tsc --noEmit` must pass with 0 errors.

## Current Parent
- Conversation ID: ecce7b61-efcd-4282-8542-5a46c2aaf2cc
- Updated: not yet

## Task Summary
- **What to build**: Zero-dependency RFC 2083 PNG luminance pre-flight guard `calculatePngLuminance(buf: Buffer): number | null` and integrate it into `send_sandbox_image` in `src/tools/computer_use.ts`, with full unit test coverage.
- **Success criteria**:
  - `calculatePngLuminance` parses PNG header, IHDR, PLTE (if indexed), IDAT chunks, inflates with native zlib.
  - Reconstructs scanlines for filter types 0 (None), 1 (Sub), 2 (Up), 3 (Average), 4 (Paeth), taking bpp into account.
  - Calculates ITU-R BT.601 luminance $Y = 0.299R + 0.587G + 0.114B$ (or $Y = \text{Gray}$).
  - In `send_sandbox_image`, reject delivery if `luminance !== null && luminance < 5.0` with actionable diagnostic alert.
  - Unit tests verifying filters 0-4, pitch black rejection, illuminated pass, mock buffer fallback.
  - All 101 existing tests pass + 30 new tests pass (131 total), tsc typecheck clean (0 errors).
- **Interface contracts**: `/Users/lume/.gemini/antigravity/scratch/Windface/e2b-agent/.agents/teamwork/PROJECT.md`
- **Code layout**: `/Users/lume/.gemini/antigravity/scratch/Windface/e2b-agent/.agents/teamwork/PROJECT.md`

## Key Decisions Made
- Modularized PNG unfiltering and luminance logic into `src/png.ts` and re-exported `calculatePngLuminance` in `src/tools/computer_use.ts`.
- Integrated luminance guard into `send_sandbox_image` in `src/tools/computer_use.ts` blocking `onSendImage` delivery when `luminance !== null && luminance < 5.0`.
- Created standalone unit test suite in `test_png_luminance.ts` and wired into `test_agent.ts` so `npm test` executes the complete suite.

## Artifact Index
- `src/png.ts` — Zero-dependency RFC 2083 PNG chunk parser and unfiltering engine
- `src/tools/computer_use.ts` — Integration with `send_sandbox_image` and export of `calculatePngLuminance`
- `test_png_luminance.ts` — Comprehensive unit test suite (30 test assertions)
- `test_agent.ts` — Regression test runner wired to execute PNG luminance tests
- `handoff.md` — Hard handoff report

## Change Tracker
- **Files modified**:
  - `src/png.ts` (new): Full RFC 2083 parser, zlib inflate, 5 filter types, ITU-R BT.601 luminance
  - `src/tools/computer_use.ts`: Re-export `calculatePngLuminance`, luminance check in `send_sandbox_image`
  - `test_png_luminance.ts` (new): 30 unit tests covering filters, color types, edge cases, tool integration
  - `test_agent.ts`: Hook `runPngLuminanceTests(assert)` into regression runner
- **Build status**: `npx tsc --noEmit` PASS (0 errors), `npm test` PASS (131/131 passed)
- **Pending issues**: None

## Quality Status
- **Build/test result**: Pass (131 passed, 0 failed)
- **Lint status**: Clean TypeScript compilation
- **Tests added/modified**: 30 new unit tests in `test_png_luminance.ts` covering filters 0-4, color types 0/2/3/4/6, bit depths 8/16, threshold gating, and `send_sandbox_image` tool behavior

## Loaded Skills
None
