# D-0054: The MO pictures are redesigned from the ground up as real 3D, rendered ahead of time as images

- Status: accepted
- Date: 2026-12-24
- Decided by: Sam. The order of work and the four concepts are the lead's (cloud session).
- Teams: design, mo
- Supersedes: D-0053

## Context
D-0053's shading was built on three branches (`rethink/fix16`, `fix17`, `fix18`) and shown to Sam before landing. Sam, while it was being built:

> Maybe just use actual 3d models? Will that be too expensive? Or we pivot to full 2D

Sam, after seeing it:

> I don't like the images provided can we do a redesign from the ground up.

The lead's reading of what was wrong: flat drawings on a tilted tray (a ball turns into an oval), small pieces in a large empty tray, and pictures that are only a few thin lines. Four concepts were mocked up on the same five frames (scratch `redesign/a` to `d`, sheet `redesign/compare.png`): A real 3D, B full 2D, C orbital clouds, D energy shelves. Sam's answer, in the question picker:

> A: Real 3D (Recommended)

The option read: "Glossy atoms, molded boxes and solid gold arrows, rendered as images. It's the closest to the 3D models you asked about, and it fits the violet style and the 3D Lewis board. The p orbital picture needs another pass."

## Decision
- Concept A is the design to develop: glossy atoms, molded boxes and solid gold arrows, rendered ahead of time as images.
- B, C and D were not picked.

## Consequences
- The rest is the lead's plan, not Sam's words. All 15 map pictures and the corrected lesson screen are mocked up first, and Sam sees the whole set before any app code changes.
- No live WebGL is added to the map, and `SHOW_3D` stays false.
- fix16, fix17 and fix18 do not land. Their branches are kept.
- Sam's phone ball answers of 2026-12-19 (DIRECTION) were about the old pictures. Their aim still holds: on a phone no ball covers another piece.
- A lesson's picture still asks its question and never shows the answer (T-LEAK in `tests/mo-flow`).
- Whether the lesson screens' board and the Lewis module change with it is Sam's to decide, from the full set. [TBD]
