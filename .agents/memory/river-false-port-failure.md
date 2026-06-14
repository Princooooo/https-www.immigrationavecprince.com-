---
name: River DIDNT_OPEN_A_PORT false failures
description: How to tell a real port-binding bug from a stuck river/workflow platform state
---

A `restart_workflow` failure with `code: DIDNT_OPEN_A_PORT` is NOT always a code problem.

**How to check:** read the workflow's log file (refresh_all_logs, then the
`/tmp/logs/<workflow>...log`). If the dev server prints its ready banner and the
Local/Network URL on the assigned port (e.g. Vite `ready in 1437 ms ➜ Local:
http://localhost:PORT/...`), the port WAS opened. The failure is then a false
negative from the river/workflow supervisor's port probe — a stuck platform state,
not your app.

**What does NOT clear it** (confirmed, don't waste attempts):
- repeated `restart_workflow` (10+ tries)
- freeing the port / killing stray processes
- removing a trailing slash from `previewPath`/`paths`/`BASE_PATH`
- re-registering via `verifyAndReplaceArtifactToml`
- changing `localPort`/`PORT` to a fresh unused port

After the verdict the supervisor SIGKILLs the dev server, so the port shows free
afterward and the preview is unreachable. Manually started dev servers
(`setsid nohup pnpm exec vite ...`) get reaped by the environment too, so you can't
sidestep the supervisor.

**Why it matters:** burning many restart attempts and rewriting working code is
wasted effort. Once the log proves the port opened, treat it as a platform issue:
tell the user the artifact is built correctly and the preview needs a platform-side
restart/reload (full repl reload can clear river's stuck state); do not keep editing
the artifact.
