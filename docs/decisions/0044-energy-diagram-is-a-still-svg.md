# D-0044: The energy diagram is a still SVG between HTML layers, and the 3D orbital shapes are a separate scene

- Status: proposed
- Date: 2026-11-26
- Decided by: Lead with design
- Teams: mo, design

## Context
The plan (`D-platform/platform.md` §7) weighs drawing the diagram in SVG against drawing it in the Three.js scene, for phone frame cost and for checks that read positions.

## Decision
[TBD: filled by W4b.] The plan's draft: the diagram is a still SVG; everything that moves or fades is HTML over or under it; the 3D orbital shapes are a separate scene with one WebGL context, loaded on demand with a poster first.

## Consequences
[TBD: filled by W4b.]
