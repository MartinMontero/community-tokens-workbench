# github.com/economyofwisdom/communitytokens.org README (read in cloud browser ~03:46–03:50 UTC)
Repo facts at read time: public, AGPL-3.0, 709 commits, 129 issues, 14 PRs, 5 stars, 3 forks, latest commit Dec 19 2026 03:32 UTC "fix(agent): keep an Ollama model loaded after a /v1 call (#277)". Recent: "build: build, check and serve ct-agent for Windows" (Dec 18), "feat(ct-agent): run on Windows" (Dec 18), "feat(enroll): allow owner-key re-enrollment without invite" (Dec 19), "docs: move detailed Windows install steps out of README" (Dec 19), "feat(gateway): permission chain and plugin tools on /mcp" (Dec 16), "feat(gateway): execution node connection with signed receipts" (Dec 16), "feat(sandbox): run plugins in wazero with caps and one host fetch" (Dec 16). Written in Go.
## How Public AI works (README table)
1. Share compute — "Connect a Mac, PC or GPU rig with ct-agent (or open BrowserNode.exe). Zero open ports."
2. Grab a key — "Get a free community key at communitytokens.org."
3. Talk to local AI — "Chat in Messenger, call OpenAI-compatible /v1 endpoints, or connect via MCP."
4. Transparent ledger — "Prompts stay private (zero storage). Counts and timings feed live stats, badges and the Hall of Fame."
Diagram (mermaid): AI user (Messenger, OpenAI SDK or MCP) --API key + OpenAI call--> Community Gateway (communitytokens.org) <--dials out over WSS-- ct-agent (dedicated box, outbound WSS) --loopback only (127.0.0.1)--> Local engines (Ollama, LM Studio, vLLM, Strata, llama-server, ComfyUI, Whisper, Kokoro); BrowserNode.exe (vouched WebGPU/WASM tab) --vouched WSS (opt-in)--> gateway.
## Jump in
- Share a dedicated box (Compute Provider Bear): "Run Ollama, LM Studio, vLLM, Whisper, Kokoro or a video rig on loopback, then enrol at Share your computer. Outbound WSS only. Change models or media ports later with ct-agent configure. An app that supervises ct-agent can keep the box token in its own keyring with enroll --no-save-token and run --token-stdin (ADR 0021)."
- Share a browser tab (BrowserNode Critter): "Open BrowserNode.exe in desktop Chrome, Edge or Brave to run WebGPU models locally with zero install. Connect with a peer-vouched key to serve an opt-in API at /api/browser-nodes/<tab-id>/v1."
- Use Public AI (AI User Bunny): "Chat in Public AI Messenger (1-on-1, voice, Co-Create rooms) or point any OpenAI SDK at https://<box>.communitytokens.org/v1. Supports chat, images, speech, transcription, video and MCP (/mcp): seven read-only directory tools for anyone, and approved community tools for a vouched key. Community tools run on Execution Nodes, behind one permission chain."
## Quick start: share a computer
"Start a local model (Ollama, LM Studio, vLLM or llama-server), get a one-time code at Share your computer, and run:"
  curl -fsSL https://communitytokens.org/install.sh | sh -s -- CODE
"Instructions for Windows: see docs/windows.md for Windows 10/11 PowerShell setup."
## Hack on it locally: needs Go + git; ./check.sh setup; ./check.sh; local gateway: go run ./cmd/ct-gateway serve --listen 127.0.0.1:8080 --domain communitytokens.localhost --origin http://communitytokens.localhost:8080 --db ./dev.db
## Licences: code AGPL-3.0 (Copyright 2026 Economy of Wisdom Foundation). Artwork, mascots, badges and branding CC BY-NC-ND 4.0 — "including April's mascots, pixel badges, stickers and banners" (web/img/, web/chat/img/, tools/art/). Third-party: Go modules, OFL fonts, vendored @mlc-ai/web-llm (Apache-2.0). Partner logos sit outside both licences (ADR 0027).
=> DESIGN CONSEQUENCE: the workbench must not reuse Community Tokens artwork, mascots, badge images or stickers (No-Derivatives). Draw original SVG.
Mascot names: Bunny (AI user), Bear (Compute provider), Critter (BrowserNode), Wizard Lizard. "Nerd Nodes Unite!"
PR gates: ci-status + one maintainer approval.
