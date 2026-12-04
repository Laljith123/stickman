# Persistent production memory

Updated 2026-12-04. Read this alongside AGENTS.md and TASKS.md at the start of every session. Git is the durable memory, not prior chat context. Latest user direction and verified artifacts override older plans.

## Active project
- Story: Indiana Bell 1930, slug indiana-bell-1930. Eight-story telephone office relocated while service continued. Manifest: stories/indiana-bell-1930/story.json.
- Current state: planning/preflight completed for original manifest (run 47321697004); follow-up manifest/automatic discovery commit 33883e7b635df4d2cae2779ede5647be25274887 not independently verified. No Indiana Bell rendered scene or final MP4 verified.
- Checkpoint: docs/indiana-bell-production-checkpoint.md. Previous mosquito and Falkirk films archived in their existing paths; do not restart them.
- Output: 1080x1920, 30fps, 60s, 1800 frames, 30 distinct two-second story/action beats. Multiple actors, real world-space camera motion and 360-degree coverage where appropriate, detailed period sets, white cartoon heads, short necks, clothes, correct hands/feet and prop contacts.
- Engine: original Remotion + Three.js/R3F. Use fixed-length IK and shared timeline; cache geometries/materials; instance repeated environment geometry. Sketchfab via existing MCP pipeline, commercial-compatible license checked and attribution retained. EffectCraft optional actual grading, original preserved. No fake ray tracing or stock footage claims.
- Narration: Mistral Voxtral via repository Actions secret MISTRAL_API_KEY; optional vars MISTRAL_TTS_MODEL and MISTRAL_TTS_VOICE. Default model voxtral-mini-tts-3-0, voice gb_jane_neutral. User intends to configure key; availability and successful generation not verified. No automatic paid retries or hidden provider fallback; offline draft explicitly labeled.
- No automatic YouTube publishing or new paid service. Do not store credentials here.

## Lessons from reviewed films
- Successful rendering is not visual acceptance. Inspect decoded frames covering every 2s, grip detail and continuity; if possible listen to normal-speed audio. Report limits.
- Earlier films failed on static acting, stiff joints, floating props, empty/cropped frames, oversimplified mechanisms, weak character-to-scene scale, robotic narration and speech pauses. Correct the cause, not just add zoom.
- One test for risky rig/geometry is useful; avoid endless opening revisions. Proceed to full-film draft and repair actual failing beats.
- Graphify is navigation, not authoritative status. Read current source/task ledger/checkpoint; cite current commit, run, artifact, validation and actual review. A stale graph must not override live evidence.

## Resume protocol
Read TASKS.md, active checkpoint, latest main commit and relevant Actions state before any edit. Claim no task done without evidence; update TASKS.md, memory only for durable decisions, checkpoint for run-specific details. Use optimistic branch updates; never force over concurrent commits. Keep previous versions. Stop at verified final delivery; user controls hourly schedule.
