# Graphify navigation

Upstream: https://github.com/Graphify-Labs/graphify ; pinned PyPI package graphifyy==0.9.105. This repo uses code-only local extraction without API credentials or semantic calls. Markdown memory/tasks are read directly, not assumed indexed. Graph is a derived navigation index, not a source of truth.

Local setup from repository root:
```sh
python -m pip install graphifyy==0.9.105
graphify extract . --code-only
graphify cluster-only .
graphify query "Where is the Remotion story timeline and narration pipeline?"
```
For compatible coding assistants, optional skill installation: `graphify install --platform agents`. This is not an MCP connection. No hosted graph upload configured. Generated graph/report are GitHub Actions artifacts (workflow .github/workflows/graphify.yml), with SOURCE_COMMIT.txt, not committed generated output. Download matching artifact and inspect directly if you have only connector access; do not claim CLI queries you cannot run. Rebuild after code changes, compare source commit, fall back to direct file reading if stale or failed. Ignore assets, rendered outputs, dependency trees and sensitive file patterns. No secrets passed to the graph job.

CI install/build still requires actual run verification. Do not claim graph generated before artifact exists.

Initial run 47324259954 extracted nodes successfully but lacked the report. CI now explicitly calls cluster-only; verify new artifact.
