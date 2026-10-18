# Project Plan: E2B Desktop Automation Architecture (R1-R5)

## Objective
Implement a unified multi-tier desktop automation architecture establishing parity between browser and desktop environments, integrating Dogtail (AT-SPI2) for native desktop apps, Playwright over remote CDP for Electron apps, app-native scripting for Blender/3D, and a first-class desktop screenshot system backed by a defiltered luminance quality guard.

## Phases
1. **Phase 0: Survey & Investigation**
   - Dispatch 3 parallel Explorers to inspect the codebase, tools, tests, and technical specs for R1-R5.
   - Aggregate reports into `PROJECT.md` Feature Inventory & Architecture.

2. **Phase 1: Milestone Decomposition**
   - M1: R2 - Zero-Dependency Defiltered PNG Luminance Pre-Flight Guard (`calculatePngLuminance` + test suite)
   - M2: R1 - First-Class `desktop_screenshot` Tool with Window/Element Cropping & Delivery Gating
   - M3: R3 - Sandboxed Dogtail (AT-SPI) Desktop Helper & XFCE a11y Initialization + Tools
   - M4: R4 - Remote Electron CDP Bridge & App Detection Heuristics
   - M5: R5 - 4-Tier Behavioral Rules & Headless Blender Studio Standard + System Prompt & Finish Tool Validation

3. **Phase 2: Milestone Execution & Verification**
   - Worker implementation -> Reviewers review -> Challengers test -> Auditor verifies integrity.

4. **Phase 3: Integration, Regression, and Final Gates**
   - Full test suite run (`npm test`), TypeScript verification (`npx tsc --noEmit`), zero regressions.

5. **Phase 4: Final Reporting & Handoff**
   - Comprehensive handoff report and parent notification.
