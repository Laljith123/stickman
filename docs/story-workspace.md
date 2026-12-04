# Reusable short-film workspace

## Active story
`stories/indiana-bell-1930/story.json` — 30 authored two-second beats, 11 character roles, seven locations, original reconstruction; sources and period prop search targets included.

## Pipeline
1. Validate every story manifest with `node scripts/story-preflight.mjs` or a specific story with `node scripts/story-preflight.mjs stories/indiana-bell-1930/story.json`. CI discovers manifests automatically.
2. Build new Remotion composition under `render/indiana-bell/`; reuse `render/shared/timeline.mjs` and fixed-length arm IK from the existing Falkirk module. Cache shared geometry/materials by dimensions and palette, dispose resources at unmount, instance repeated facade/windows/rails, restrict active sets to current shot. No expensive geometry allocation every frame. Keep fixed scale, contact points and ground plane. Use purposeful multi-actor blocking, not idle crowd loops.
3. Choose period-specific textured GLBs via existing Sketchfab MCP with verified commercial-compatible license, credit each retrieved asset; original mesh if unavailable. Make 1930 street, switchboard hall, planning room, supported foundation/rollers/jacks, utility cutaway and walkway distinct. Use historic reference for proportions; disclose schematic mechanisms and time compression.
4. Set Actions **secret** `MISTRAL_API_KEY`; optional repository variables `MISTRAL_TTS_MODEL` and `MISTRAL_TTS_VOICE`. `TTS_PROVIDER=mistral` by default. Use `node scripts/story-narration.mjs stories/indiana-bell-1930/story.json` in the new render workflow; wire env via secrets/vars. For no-cost draft explicitly set `TTS_PROVIDER=offline`. Cache generated WAVs by text, voice and provider in a project-scoped Actions cache if desired. API requests limited to ten chapters, no automatic retry. API billing depends on account; preflight never calls it. Caption timing is estimated until alignment/review.
5. Render one full 1080×1920 30fps cut via original Remotion + Three.js. Test representative shots first if geometry or contact risky, but do not endlessly iterate an opening. Use EffectCraft actual grade after full cut, keep ungraded original. Verify 1800 decoded frames, audio, 30 actual beat samples, hand grips, building translation/rotation and visual continuity, normal-speed audio if available. Never claim visual pass from preflight. No publishing.
6. Separate workflow/file paths and artifact names per story, preserve earlier mosquito and Falkirk work. No cross-story overwrites.

## Current status
Story manifest, shared timing helpers and TTS adapter prepared; no Indiana Bell scene render or actual Mistral call yet. User must add API secret. Preflight only checks structure and deterministic math. Ultra-quality is a production target, not a verified result.

## Agent handoff and graph
Start with AGENTS.md, MEMORY.md and TASKS.md. Follow docs/hourly-agent-prompt.md for the manually configured hourly schedule. Graphify code-only index is built by separate read-only Actions workflow; see docs/graphify.md. Source-commit-stamped artifacts are derived context only. Update the ledger and checkpoint on every material iteration.
