# D-0055: The real 3D look is built into the MO map and the MO lesson screens together

- Status: accepted
- Date: 2026-12-24
- Decided by: Sam. The package split and the list of what each picture is rendered from are the lead's (cloud session).
- Teams: design, mo, platform

## Context
D-0054 left one thing open: whether the lesson screens' board and the Lewis module change with the map pictures. The lead showed Sam all 15 pictures at both sizes, the map page and an O2 lesson screen, and recommended "doing the map and the MO lesson screens together" and to "leave the Lewis module alone for now". The message also said that choosing either option approves the test changes below. It ended: "Should I build the 3D look into the map and the MO lesson screens, or the map only?" Sam:

> Yea

The lead reads this as yes to the recommendation, and told Sam so before starting.

## Decision
- The map pictures and the MO lesson screens' board both get the look of the approved mockups.
- The Lewis module does not change.
- The T-LEAK tests keep every rule. They read a list of the objects each picture is rendered from, because they cannot read an image. The one expectation that widens: the level labels 1s, 2s and 2p on L0, and 1s on L3.

## Consequences
- The list comes from the same scene file that places the objects, so a picture and its list cannot differ.
- L14 still adds each pair as the lesson that works it is finished.
- The board code is shared, so Free build and Practice show the same board. This is the lead's reading, to be shown to Sam with the result.
- L2, L5, L9 and L11 are improved while building, as the lead told Sam.
- `SHOW_3D` stays false and there is no live WebGL. Nothing is deployed until Sam says so.
