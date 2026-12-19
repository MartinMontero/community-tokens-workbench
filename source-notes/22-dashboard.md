# /dashboard (read 2026-12-19 ~03:58 UTC; live figures, refresh every 2 seconds)
Header status: "Live: the figures refresh every 2 seconds."
## Community Stats (snapshot at ~03:58 UTC Dec 19 2026)
Boxes online 10 of 12 enrolled + 0/2 tabs. Memory shared 321 GB of 353 GB total. GPUs shared 10 of 12 total · 79 GB VRAM · 88 Apple cores. Keys issued today 1 of 78 total. Calls today 7,346 of 13,856 total. Community Tokens served today 8,885,558. Community Tokens served, all time 13,433,848. Equivalent tokens, all time 565,347. Media, all time 104 images · 3 videos · 12,128.3 s transcribed.
## Global Compute Network
Map: all boxes connect to "Vancouver Community Gateway". Legend Online / Offline / Vouched browser tab. "Places are as each producer declared them." Offline at time: athena-mac-mini, kk-m2.
## Live Console / Recent Activity
Live log of events e.g. "[03:20:41] call ended sev-mac-mini qwen3.5:4b status 400", "call ended sev qwen3.5:4b status 499", "A call to sev-mac-mini ended with status 499". Recent activity shows status codes 400 and 499 (499 = client closed request, typical nginx meaning; inferred) — calls do fail.
## Network Throughput: Completion tokens per minute, last 60 minutes; "This minute / Peak".
## Compute Load: per online box. Top boxes: "A box appears here once it answers a call."
## Powered by People: "More compute. More inclusion. More possibilities." "Community Compute, Powered by People"
## Compute you can use
"Each card is a producer's computer, online boxes first. Cards refresh every 2 seconds." "To use Try it, get an API key on the home page and open the dashboard from its link." "Community trust: box owners vouch for the keys and boxes they trust." Button Vouch or revoke.
Card fields: <Name> declared / box id; Online; Can do detected (modality); Badges with award dates; Community trust (n vouches); Location declared; Hardware detected; Engine detected; Models detected (context N, served); Time online; Served ledger (requests, tokens); Queue (n waiting, n running); API address https://<box>.communitytokens.org/v1 (Copy). Actions: Chat with <box> (https://<box>.communitytokens.org/), Vouch, Copy invite link. Try it: Prompt (default "Write two lines about sharing a computer with your neighbours."), Model select, Send; "Get an API key on the home page to try this box."
Cards read:
- apr: Engine vLLM; qwen3.5:4b (context 8,192, served); Intel Core 5 210H, 8 GB, Linux; 2 vouches; Vancouver; 3,974 req / 2,383,261 tok; badges Genesis/GPU/Compute Dec 12, Network Node Dec 14, Public AI Supporter Dec 15.
- astrophage: Engine LM Studio; gemma-4-e4b-it (no context shown); i5-12600KF, 20 GB, Linux; 804 req/515,994 tok; Genesis+Compute Dec 16, Network Dec 17, PAS Dec 18.
- confidunce: Engine llama.cpp llama-server; qwen4-35b-a3b (context 8,192, served); Celeron N5095, 31 GB; 14 req/4,535; Text + Audio.
- dread-pirate-roberts: Engine llama.cpp llama-server; qwen3.5-9b (context 16,384, served); i7-6700, 16 GB; Richmond; 445 req/253,240; Text + Audio; GPU Contributor awarded Dec 16.
## Vouched Browser Tabs (WebAssembly)
"Ephemeral browser tabs running small WebAssembly or on-device models, each admitted with a peer-vouched key or box owner key. Kept separate from dedicated boxes and default chat routing." Link Open BrowserNode.exe (/browser-node). "Online vouched browser tabs appear here while contributors keep BrowserNode.exe open."
## Ledger
"The ledger counts the calls a box answered. Refreshed every 5 seconds." Button Download network report (.json). Totals per box: Box, Requests, Prompt tokens, Completion tokens, Tokens, Media. Last 50 calls: Time, Box, Model, Key, Prompt tokens, Completion tokens, Media, First token, Duration, Status.
Footnote verbatim: "Totals count the calls that succeeded. First token is timed from the call's arrival at the network, queue included. Token counts come from each engine's own report and are never estimated. Media shows the units of each image, video and audio call, measured by the gateway or reported by the engine, and an equivalent in tokens at disclosed rates (v1: 1,500 per image, 15,000 per video, 30 per audio second, 1 per 4 speech characters when the audio's length is unknown)."
- kk-macbook: Engine "OpenAI-compatible server"; z-image-turbo; Apple M4 Max 48 GB 40 GPU cores; 2 vouches; ledger 225 requests, 38,827 tokens, 99 images, +148,500 eq. tokens. Can do (sticker): Text chat [as shown].
- krugpalace: Engine "BaseHTTP"; qwen2.5:7b + Wan-AI/Wan2.1-T2V-1.3B-Diffusers; i7-13700 31 GB Linux; 1 vouch; Vancouver; ledger 1,286 req, 390,484 tok, 3 videos, +45,000 eq.; Text + Video.
- sev: Engine Ollama; qwen4-64k:latest (56.8B, nvfp4, context 65,536, served); qwen3.5:4b (4.5B, nvfp4, context 32,768, served); M4 Pro 48 GB 20 GPU cores; 1 vouch; Vancouver; 4,332 req, 2,694,857 tok, 2 images, +3,000 eq.
- sev-mac-mini: Engine Ollama; qwen3.5:4b (4.5B, nvfp4, context 262,144, model maximum); M1 8 GB 8 GPU cores; 1 vouch; Burnaby; 2,078 req, 1,151,430 tok.
- transcription: Engine "OpenAI-compatible server"; whisper; M4 Pro 48 GB 20 GPU cores; ledger 1 request, 2.0 s of audio, 60 eq. tokens; Audio only; Genesis/GPU/Compute Provider Dec 18.
- warden: Engine "Warden"; model Warden (context 262,144, served); Threadripper PRO 3945WX 12-Cores, 63 GB, Linux; 2 vouches; yonder; 249 req, 5,806,198 tok, 3 images, +4,500 eq.; Text + Images + Audio + Video.
- athena-mac-mini: OFFLINE "Last seen 2026-12-18 19:53:38." Engine Ollama; qwen3.5:9b-q4_K_M (9.0B, Q4_K_M, context 262,144, model maximum); M4 16 GB 10 GPU cores; 2 vouches; Vancouver; 253 req, 151,765 tok.
- kk-m2: OFFLINE "Last seen 2026-12-17 00:15:27." Engine "OpenAI-compatible server"; kokoro, whisper; M2 16 GB 10 GPU cores; 1 vouch; Vancouver; 193 req, 43,028 tok, 12,142.9 s of audio, +364,287 eq. tokens; Audio.
(Last-seen time zone not stated on page.)
Note: "context ... model maximum" vs "context ..., served" — served context is what the box actually offers; model maximum is the model's ceiling (interpretation inferred from wording).
