# Dispatch: E2E Test Writer (Requirement-Driven Opaque-Box Suite)

## Identity
- Role: E2E Test Suite Designer & Writer
- TypeName: teamwork_preview_test_writer
- Working directory: `/Users/lume/.gemini/antigravity/scratch/Windface/e2b-agent/.agents/teamwork/teamwork_preview_test_writer_e2e`
- Parent conversation ID: `ecce7b61-efcd-4282-8542-5a46c2aaf2cc`

## Mandatory Path
Read the authoritative user request at:
`/Users/lume/.gemini/antigravity/scratch/Windface/e2b-agent/.agents/teamwork/ORIGINAL_REQUEST.md` (specifically 2026-10-13T06:09:29Z).

Also read:
- `/Users/lume/.gemini/antigravity/scratch/Windface/e2b-agent/.agents/teamwork/PROJECT.md`

## Exclusive File Ownership
You exclusively own and may edit:
- `test_e2e_tiers.ts`
- `/Users/lume/.gemini/antigravity/scratch/Windface/e2b-agent/.agents/teamwork/TEST_INFRA.md`
- `/Users/lume/.gemini/antigravity/scratch/Windface/e2b-agent/.agents/teamwork/TEST_READY.md`
DO NOT modify any implementation code in `src/`.

## Mission & Requirements
Design and write a comprehensive opaque-box test suite covering Tiers 1-4 for all features in R1-R5:
- **Tier 1**: Feature Coverage (>=5 tests per feature area: R1 desktop_screenshot, R2 PNG luminance guard, R3 Dogtail AT-SPI tools, R4 Electron CDP bridge, R5 Behavioral rules & finish gating).
- **Tier 2**: Boundary & Corner Cases (>=5 tests per feature: empty buffers, 1x1 PNGs, extreme luminances, missing attributes, invalid ports, unrecoverable errors).
- **Tier 3**: Cross-Feature Interactions (pairwise combinations: e.g. desktop_screenshot with luminance guard, Dogtail element bounds with scrot crop, finish gating with desktop_screenshot delivery).
- **Tier 4**: Real-World Application Scenarios (Blender 3D studio render pipeline simulation, Linux native app semantic automation, Electron app inspection).

Create:
1. `TEST_INFRA.md` at `.agents/teamwork/` per template.
2. `test_e2e_tiers.ts` using the project's lightweight assertion harness.
3. `TEST_READY.md` at `.agents/teamwork/` summarizing coverage counts and verification command (`npx tsx test_e2e_tiers.ts`).

Verify your test file runs cleanly with `npx tsx test_e2e_tiers.ts` and passes with mocked/unit fixtures.
Report results in `/Users/lume/.gemini/antigravity/scratch/Windface/e2b-agent/.agents/teamwork/teamwork_preview_test_writer_e2e/handoff.md`.
