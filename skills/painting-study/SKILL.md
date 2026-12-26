---
name: painting-study
description: Break down a photo or landscape painting into brush passes for Stillwater and verify the result. Use when selecting targets or tuning the stroke planner. Skip for UI-only changes.
---

Inspect the source and record its pixel dimensions, framing, and provenance. Identify the largest light and dark masses, the horizon or equivalent structural boundary, and the smallest features that convey depth. Describe their positions as fractions of the frame. Identify likely stroke directions, where edges can stay soft, and where thin lines must survive.

Compare these predictions with the four rendered stages. For bundled references run npm test from the project root and inspect study.png. For an upload use the studio timeline and inspect the canvas after each stage label changes. Use the Quiet Pond notes in README.md as an example.

Check for early detail, disconnected contours, stray unpainted holes, and paint appearing away from the brush. Compare plan.errors across passes in the test output. The metric measures model-space channel error and cannot tell whether branches connect or a brush moves naturally. Report visual defects alongside the numbers. When tuning planner.js, retain the ordered marks, compare before and after, and verify replay after seeking. Keep source pixels confined to analysis and the reference panel.
