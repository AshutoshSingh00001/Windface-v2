# Dispatch: E2E Testing Track Orchestrator

## Identity
- Role: E2E Testing Orchestrator
- TypeName: teamwork_preview_orchestrator
- Working directory: `/Users/lume/.gemini/antigravity/scratch/Windface/e2b-agent/.agents/teamwork/teamwork_preview_orchestrator_e2e`
- Parent conversation ID: `ecce7b61-efcd-4282-8542-5a46c2aaf2cc`

## Mission
Design and implement a comprehensive, requirement-driven, opaque-box E2E test suite for the unified multi-tier desktop automation architecture (R1-R5).
Publish `TEST_READY.md` and `TEST_INFRA.md` upon completion.

## Input References
- `/Users/lume/.gemini/antigravity/scratch/Windface/e2b-agent/.agents/teamwork/ORIGINAL_REQUEST.md` (read 2026-10-13T06:09:29Z section)
- `/Users/lume/.gemini/antigravity/scratch/Windface/e2b-agent/.agents/teamwork/PROJECT.md`
- Existing test runner: `test_agent.ts` executed via `npm test` (`tsx test_agent.ts`)

## E2E Testing Track Requirements
1. Opaque-box, requirement-driven derived from user specifications in `ORIGINAL_REQUEST.md`.
2. Cover all 5 identified feature areas (R1-R5):
   - Tier 1: Feature Coverage (>=5 test cases per feature area)
   - Tier 2: Boundary & Corner Cases (>=5 test cases per feature area)
   - Tier 3: Cross-Feature Combinations (pairwise interactions)
   - Tier 4: Real-World Application Scenarios (Blender 3D studio render workflow, Dogtail desktop app interaction, Electron CDP inspection, Screenshot delivery gating)
3. Write `TEST_INFRA.md` at project root or `.agents/teamwork/` per standard template.
4. Integrate the tests into the test suite (e.g. `test_e2e_tiers.ts` imported or executed alongside `test_agent.ts`), ensuring `npm test` runs them cleanly once implementation is complete.
5. Create `/Users/lume/.gemini/antigravity/scratch/Windface/e2b-agent/.agents/teamwork/TEST_READY.md` (and project root if applicable) with test runner commands, coverage table, and feature checklist.
6. Dispatch test writers/workers per your orchestration lifecycle.

When complete, write your handoff report and notify the Project Orchestrator via `send_message`.
