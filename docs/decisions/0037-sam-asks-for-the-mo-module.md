# D-0037: Sam asks for the MO module, built as small skills one after another

- Status: accepted
- Date: 2026-11-25
- Decided by: Sam
- Teams: lead, mo, chem, learning, design, shell, platform

## Context
Sam wrote on 2026-11-25, when he started the planning run for the next stage of the app (quoted in the run's brief, `BRIEF.md` in `~/Documents/Claude/chem-review-mo-2026-11-25/` on his machine):

> lets scaffold a thorough plan to expand the app to make the new modules. launch a series of agents to plan small components and really break down the user experience every step of the way while also having agents with the sole purpose to maintain alignment in each agent cluster. refer to prior learnings in docs and I want to particularly focus on creating a proper iterative and ground up skill building experience for students as we did in the prior iteration

On 2026-11-26, after the plan was written and its open questions were listed for him, Sam wrote:

> make your best judgement on the open questions and begin

## Decision
- The app is expanded with new modules.
- The plan breaks the student's experience down every step of the way, built from small components.
- The plan draws on what the docs already record from the Lewis module.
- The focus is a proper iterative, ground-up skill-building experience for students, as in the Lewis module.
- The lead makes its best judgement on the open questions, and the build begins.

## Consequences
- The run's brief names the new module: molecular orbital (MO) theory, from the course's chapter 8 slides S16 to S33, homework and key. That scope line is the brief's, written for the run; Sam's words above do not name MO.
- The plan lives on Sam's machine in `~/Documents/Claude/chem-review-mo-2026-11-25/plan/`. The build order is its `D-platform/platform.md` §13: W0 hooks (this commit), then the progress fix, the engine and the browser helpers (W1), the shared kit (W2, W3), the MO module (W4 to W6).
- Under "begin", the lead took every default in the plan's `final/DECISIONS.md` (Q1 to Q74) on 2026-11-26. The records that rest on one of those defaults say so and stay `proposed` until Sam confirms: D-0038 (Q1, Q2) and D-0041 (Q3, Q4, Q8, Q9, Q10).
- A push, a pull request or a deploy still waits for Sam's word each time (R9, D-0014).
- The roadmap rows are W-030 to W-037.
