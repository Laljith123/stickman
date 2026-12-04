# Production task ledger

Active story: Indiana Bell 1930. Updated 2026-12-04. States: TODO, IN_PROGRESS, BLOCKED, DONE. DONE means verified evidence, not intention. Dependencies are task IDs. Do not invent a run or mark unrendered art as accepted.

| ID | State | Depends on | Task | Evidence / acceptance |
| --- | --- | --- | --- | --- |
| IB-01 | DONE | — | Author initial story and 30-beat plan | Original structural preflight 47321697004; later revision needs rerun |
| IB-02 | DONE | IB-01 | Verify latest preflight, historical sources and visual references | Preflight 47323587519 passed; IHS/Encyclopedia/1932 report and archival exterior/foundation photos reviewed |
| IB-03 | IN_PROGRESS | IB-02 | Build reusable character rig and period assets/sets | Three representative scenes and reusable 11-role palette/IK rig committed; 180-frame preview decoded and visually sampled; rejected for rear-only office view, blank rear facade, weak roller framing; revision committed; remaining sets pending |
| IB-04 | TODO | IB-03 | Author all 30 action beats in original Remotion | Distinct scene actions/cameras, building transform, grounded contact and period details; no placeholder-only beats |
| IB-05 | TODO | IB-02 | Generate Mistral narration and align captions | Secret supplied by owner; actual provider report, 60s audio and silence check; if missing use explicitly labeled offline draft only or mark BLOCKED |
| IB-06 | TODO | IB-04, IB-05 | Render full film and retain artifact | GitHub source SHA, actual run/artifact; 1080x1920 30fps H264/AAC, 1800 frames |
| IB-07 | TODO | IB-06 | Inspect all beats and repair specific defects | Actual downloaded MP4, decoded samples, grip/feet/rotation/continuity checks, audio report and listening limits |
| IB-08 | TODO | IB-07 | EffectCraft grading and compare | Actual tool execution where supported; preserve original; report blocker if unavailable |
| IB-09 | TODO | IB-07, IB-08 | Deliver final verified film | Actual MP4 link/artifact and QA record; explicit user acceptance if necessary; no publishing |
| WS-01 | DONE | — | Graphify code-only index | Run 47325927726 success; artifact 15834933964 downloaded, report 756 nodes/1282 edges/30 communities |

## Current handoff
- Next highest priority: IB-03 (inspect new representative artifact) then IB-04, with IB-05 in parallel only if credentials and authorized usage are available.
- Previous representative run 47325927533 finished, artifact 15834694901; Graphify 47325927726 finished. New revision triggers replacement test; check live run before dispatch. New preflight 47325927527 passed. Check latest branch and live Actions before triggering any job.
- Current final deliverable: none.
- Record each iteration in docs/indiana-bell-production-checkpoint.md with UTC timestamp, task IDs, source commit, run/artifact IDs, status, measured evidence, defects and next concrete action. Append history rather than deleting it.
- If an active render exists, inspect its current status; do independent useful work only if it cannot invalidate that run. Do not duplicate renders. If branch changes, reconcile before writing.
