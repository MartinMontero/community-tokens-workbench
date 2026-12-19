"""Builds site/public/data/network.json from the facts read on communitytokens.org.

Every value here was read on the pages listed in SOURCES on 19 December 2026 between
03:39 and 03:50 UTC (18 December, 7:39 to 7:50 pm Pacific). Fields named "inferred"
or notes that start with "Inferred:" are this workbench's reading, not the source's words.
Run: python3 tools/build_data.py
"""
import json, pathlib

READ = {"utc": "2026-12-19T03:39Z/03:50Z", "label": "19 December 2026, 03:39–03:50 UTC (18 December, 7:39–7:50 pm Pacific)"}
CT = "https://communitytokens.org"

SOURCES = [
    {"id": "home", "title": "Community Tokens home page", "url": f"{CT}/"},
    {"id": "share", "title": "Compute provider: share your computer", "url": f"{CT}/#share-your-computer"},
    {"id": "key", "title": "AI user: get an API key", "url": f"{CT}/#get-an-api-key"},
    {"id": "dashboard", "title": "Community Compute Dashboard", "url": f"{CT}/dashboard"},
    {"id": "messenger", "title": "Public AI Messenger", "url": f"{CT}/messenger"},
    {"id": "showcase", "title": "Community Showcase", "url": f"{CT}/showcase"},
    {"id": "badges", "title": "Badges", "url": f"{CT}/badges"},
    {"id": "leaderboard", "title": "Community Leaderboard", "url": f"{CT}/leaderboard"},
    {"id": "browsernode", "title": "BrowserNode.exe", "url": f"{CT}/browser-node"},
    {"id": "donate", "title": "Support the Future of Public AI", "url": f"{CT}/donate"},
    {"id": "proposal", "title": "Compute Community Centre for the People (proposal)", "url": "https://economyofwisdom.org/compute-community-centre/"},
    {"id": "github", "title": "Source code and README on GitHub", "url": "https://github.com/economyofwisdom/communitytokens.org"},
    {"id": "windows", "title": "Share from Windows (docs/windows.md)", "url": "https://github.com/economyofwisdom/communitytokens.org/blob/main/docs/windows.md"},
]

def badge(*pairs):
    return [{"id": b, "awarded": d} for b, d in pairs]

BOXES = [
  {"id": "sev", "name": "Sev's MacBook", "hero": 1, "cls": "Public AI Supporter", "location": "Vancouver",
   "status": "online", "chip": "Apple M4 Pro", "memoryGB": 48, "gpuCores": 20, "os": "macOS", "gpuReported": True,
   "engine": "Ollama", "caps": ["text"], "capsListed": "chat, tools",
   "models": [{"name": "qwen4-64k:latest", "params": "56.8B", "quant": "nvfp4", "context": 65536, "contextKind": "served"},
              {"name": "qwen3.5:4b", "params": "4.5B", "quant": "nvfp4", "context": 32768, "contextKind": "served"}],
   "vouchedBy": ["kk-m2"], "calls": 4332, "consumerCalls": 4332, "tokens": 2694857, "mediaEq": 3000, "media": "2 images",
   "hours": 161.5,
   "badges": badge(("genesis-member", "2026-12-11"), ("gpu-contributor", "2026-12-11"), ("compute-provider", "2026-12-11"), ("network-node", "2026-12-12"), ("public-ai-supporter", "2026-12-14")),
   "showcase": ["civic-brief", "community-portfolio", "photo-archive-200", "icon-library"],
   "notes": ["The only box whose capabilities list tools as well as chat.", "Its 56.8B model with a 65,536-token served context is the largest model and the longest served context for chat on the network at the time of reading.", "Served the most consumer calls of any box (leaderboard rank 1)."]},
  {"id": "apr", "name": "APR", "hero": 2, "cls": "Public AI Supporter", "location": "Vancouver",
   "status": "online", "chip": "Intel(R) Core(TM) 5 210H", "memoryGB": 8, "gpuCores": None, "os": "Linux", "gpuReported": True,
   "engine": "vLLM", "caps": ["text"], "capsListed": "chat",
   "models": [{"name": "qwen3.5:4b", "context": 8192, "contextKind": "served"}],
   "vouchedBy": ["kk-m2", "sev"], "calls": 3974, "consumerCalls": 2479, "tokens": 2383261, "consumerTokens": 1855338, "hours": 98.9,
   "badges": badge(("genesis-member", "2026-12-12"), ("gpu-contributor", "2026-12-12"), ("compute-provider", "2026-12-12"), ("network-node", "2026-12-14"), ("public-ai-supporter", "2026-12-15")),
   "showcase": ["civic-brief", "community-portfolio", "photo-archive-200"],
   "notes": ["8 GB of memory and a small 4B model, yet the second-busiest box: small models carry much of the network's work.", "Its profile counts 3,974 calls; the leaderboard, which leaves out a producer's own calls, counts 2,479.", "Later in the reading window the home page showed APR with a grey (offline) dot: status changes often."]},
  {"id": "kk-macbook", "name": "KK’s MacBook", "hero": 3, "cls": "Public AI Supporter", "location": None,
   "status": "online", "chip": "Apple M4 Max", "memoryGB": 48, "gpuCores": 40, "os": "macOS", "gpuReported": True,
   "engine": "OpenAI-compatible server", "caps": ["images"], "capsListed": None, "stickerShown": "Text chat",
   "models": [{"name": "z-image-turbo"}],
   "vouchedBy": ["kk-m2", "sev"], "calls": 225, "consumerCalls": 220, "tokens": 38827, "consumerTokens": 26186, "mediaEq": 148500, "media": "99 images", "hours": 121.7,
   "badges": badge(("genesis-member", "2026-12-13"), ("gpu-contributor", "2026-12-13"), ("compute-provider", "2026-12-13"), ("public-ai-supporter", "2026-12-13"), ("network-node", "2026-12-14")),
   "showcase": ["icon-library"],
   "notes": ["Serves an image model (z-image-turbo) and has made 99 images, but its live sticker read Text chat at the time of reading. This workbench files it under images; the sticker is shown as the source had it.", "40 GPU cores, the most of any Apple box listed."]},
  {"id": "athena-mac-mini", "name": "M4 Mac mini", "hero": 4, "cls": "Public AI Supporter", "location": "Vancouver",
   "status": "offline", "lastSeen": "2026-12-18 19:53:38", "chip": "Apple M4", "memoryGB": 16, "gpuCores": 10, "os": "macOS", "gpuReported": True,
   "engine": "Ollama", "caps": ["text"], "capsListed": None,
   "models": [{"name": "qwen3.5:9b-q4_K_M", "params": "9.0B", "quant": "Q4_K_M", "context": 262144, "contextKind": "model maximum"}],
   "vouchedBy": ["kk-m2", "sev"], "calls": 253, "consumerCalls": 253, "tokens": 151765, "hours": 132.7,
   "badges": badge(("genesis-member", "2026-12-13"), ("gpu-contributor", "2026-12-13"), ("compute-provider", "2026-12-13"), ("public-ai-supporter", "2026-12-14"), ("network-node", "2026-12-14")),
   "showcase": [],
   "notes": ["Offline at the time of reading; the dashboard said it was last seen 2026-12-18 19:53:38 (time zone not stated).", "Shows a 9B model at 4-bit (Q4_K_M) on 16 GB: the usual fit for a 16 GB Mac."]},
  {"id": "kk-m2", "name": "M2", "hero": 5, "cls": "Public AI Supporter", "location": "Vancouver",
   "status": "offline", "lastSeen": "2026-12-17 00:15:27", "chip": "Apple M2", "memoryGB": 16, "gpuCores": 10, "os": "macOS", "gpuReported": True,
   "engine": "OpenAI-compatible server", "caps": ["speech", "transcription"], "capsListed": "speech, transcriptions",
   "models": [{"name": "kokoro"}, {"name": "whisper"}],
   "vouchedBy": ["sev"], "calls": 193, "consumerCalls": 191, "tokens": 43028, "consumerTokens": 42150, "mediaEq": 364287, "media": "12,142.9 s of audio", "hours": 78.2,
   "badges": badge(("genesis-member", "2026-12-13"), ("gpu-contributor", "2026-12-13"), ("compute-provider", "2026-12-13"), ("network-node", "2026-12-14"), ("public-ai-supporter", "2026-12-14")),
   "showcase": [],
   "notes": ["The network's main speech box: kokoro speaks text aloud and whisper transcribes. It has handled about 3 hours 22 minutes of audio.", "Offline at the time of reading; last seen 2026-12-17 00:15:27 (time zone not stated).", "Vouches for five other boxes, more than any box but sev."]},
  {"id": "warden", "name": "warden", "hero": 6, "cls": "Public AI Supporter", "location": "yonder",
   "status": "online", "chip": "AMD Ryzen Threadripper PRO 3945WX 12-Cores", "memoryGB": 63, "gpuCores": None, "os": "Linux", "gpuReported": True,
   "engine": "Warden", "caps": ["text", "images", "transcription", "video"], "capsListed": "chat, images, transcriptions, videos",
   "models": [{"name": "Warden", "context": 262144, "contextKind": "served"}],
   "vouchedBy": ["kk-m2", "sev"], "calls": 249, "consumerCalls": 248, "tokens": 5806198, "consumerTokens": 5786298, "mediaEq": 4500, "media": "3 images", "hours": 141.9,
   "badges": badge(("genesis-member", "2026-12-13"), ("gpu-contributor", "2026-12-13"), ("compute-provider", "2026-12-13"), ("network-node", "2026-12-14"), ("public-ai-supporter", "2026-12-16")),
   "showcase": ["warden", "warden-qwen-image-demo"],
   "stack": "The showcase says warden serves bc-ai with Qwen4 chat and vision, Qwen-Image 2.1 Turbo images and Wan 2.2 image-to-video, on two V100 graphics cards.",
   "notes": ["The only box that covers four kinds of work. Its live stickers show text, images, audio and video; its card lists chat, images, transcriptions and videos.", "Few calls (248) but the most tokens of any box (5,786,298 for consumers): each call is long.", "Location is declared as \"yonder\"."]},
  {"id": "krugpalace", "name": "RTX 3090", "hero": 7, "cls": "Public AI Supporter", "location": "Vancouver",
   "status": "online", "chip": "13th Gen Intel(R) Core(TM) i7-13700", "memoryGB": 31, "gpuCores": None, "os": "Linux", "gpuReported": True,
   "engine": "BaseHTTP", "caps": ["text", "video"], "capsListed": "chat, videos",
   "models": [{"name": "qwen2.5:7b"}, {"name": "Wan-AI/Wan2.1-T2V-1.3B-Diffusers"}],
   "vouchedBy": ["sev"], "calls": 1286, "consumerCalls": 1285, "tokens": 390484, "consumerTokens": 390440, "mediaEq": 45000, "media": "3 videos", "hours": 119.6,
   "badges": badge(("genesis-member", "2026-12-14"), ("gpu-contributor", "2026-12-14"), ("compute-provider", "2026-12-14"), ("network-node", "2026-12-15"), ("public-ai-supporter", "2026-12-16")),
   "showcase": [],
   "notes": ["Text-to-video with Wan 2.1 (1.3B), plus a 7B chat model. All 3 videos on the network at the time of reading were made here.", "The graphics card is named only in the box's display name (RTX 3090); the card it reports earns the GPU Contributor badge."]},
  {"id": "sev-mac-mini", "name": "Sev's Mac Mini", "hero": 8, "cls": "Public AI Supporter", "location": "Burnaby",
   "status": "online", "chip": "Apple M1", "memoryGB": 8, "gpuCores": 8, "os": "macOS", "gpuReported": True,
   "engine": "Ollama", "caps": ["text"], "capsListed": "chat",
   "models": [{"name": "qwen3.5:4b", "params": "4.5B", "quant": "nvfp4", "context": 262144, "contextKind": "model maximum"}],
   "vouchedBy": ["sev"], "calls": 2078, "consumerCalls": 2078, "tokens": 1151430, "hours": 107.2,
   "badges": badge(("genesis-member", "2026-12-14"), ("gpu-contributor", "2026-12-14"), ("network-node", "2026-12-15"), ("compute-provider", "2026-12-15"), ("public-ai-supporter", "2026-12-16")),
   "showcase": ["civic-brief", "community-portfolio", "photo-archive-200"],
   "notes": ["An 8 GB, 2020-era Apple M1 machine, and the third-busiest box: old hardware is useful here.", "The dashboard's recent-activity feed showed several of its calls ending with status 400 or 499 during the reading window."]},
  {"id": "astrophage", "name": "RTX 3070 Ti", "hero": 9, "cls": "Public AI Supporter", "location": None,
   "status": "online", "chip": "12th Gen Intel(R) Core(TM) i5-12600KF", "memoryGB": 20, "gpuCores": None, "os": "Linux", "gpuReported": False,
   "engine": "LM Studio", "caps": ["text"], "capsListed": "chat",
   "models": [{"name": "gemma-4-e4b-it"}],
   "vouchedBy": [], "calls": 804, "consumerCalls": 804, "tokens": 515994, "hours": 67.8,
   "badges": badge(("genesis-member", "2026-12-16"), ("compute-provider", "2026-12-16"), ("network-node", "2026-12-17"), ("public-ai-supporter", "2026-12-18")),
   "showcase": ["civic-brief"],
   "notes": ["Named after an RTX 3070 Ti graphics card, but its card did not report a GPU, so it has no GPU Contributor badge.", "No peer vouches; its profile shows \"Community trust\" instead."]},
  {"id": "dread-pirate-roberts", "name": "dread-pirate-roberts", "hero": 10, "cls": "Public AI Supporter", "location": "Richmond",
   "status": "online", "chip": "Intel(R) Core(TM) i7-6700 CPU @ 3.40GHz", "memoryGB": 16, "gpuCores": None, "os": "Linux", "gpuReported": True,
   "engine": "llama.cpp llama-server", "caps": ["text", "speech"], "capsListed": "chat, speech",
   "models": [{"name": "qwen3.5-9b", "context": 16384, "contextKind": "served"}],
   "vouchedBy": [], "calls": 445, "consumerCalls": 445, "tokens": 253240, "hours": 54.1,
   "badges": badge(("genesis-member", "2026-12-16"), ("gpu-contributor", "2026-12-16"), ("network-node", "2026-12-17"), ("compute-provider", "2026-12-18"), ("public-ai-supporter", "2026-12-18")),
   "showcase": ["civic-brief"],
   "notes": ["A 2015-era Intel i7-6700 serving a 9B model with a 16,384-token context.", "Lists speech as well as chat."]},
  {"id": "transcription", "name": "Sev's M4 Transcription Box", "hero": 11, "cls": "Compute Provider", "location": None,
   "status": "online", "chip": "Apple M4 Pro", "memoryGB": 48, "gpuCores": 20, "os": "macOS", "gpuReported": True,
   "engine": "OpenAI-compatible server", "caps": ["transcription"], "capsListed": "transcriptions",
   "models": [{"name": "whisper"}],
   "vouchedBy": [], "calls": 1, "consumerCalls": None, "tokens": 0, "mediaEq": 60, "media": "2.0 s of audio", "hours": 9.2,
   "badges": badge(("genesis-member", "2026-12-18"), ("gpu-contributor", "2026-12-18"), ("compute-provider", "2026-12-18")),
   "showcase": [],
   "notes": ["New on 18 December 2026; one call so far.", "The only box online at the time of reading that does nothing but transcription. kk-m2 also transcribes but was offline."]},
  {"id": "confidunce", "name": "ConfiDunce", "hero": 12, "cls": "Compute Provider", "location": None,
   "status": "online", "chip": "Intel(R) Celeron(R) N5095 @ 2.00GHz", "memoryGB": 31, "gpuCores": None, "os": "Linux", "gpuReported": False,
   "engine": "llama.cpp llama-server", "caps": ["text", "speech"], "capsListed": "chat, speech",
   "models": [{"name": "qwen4-35b-a3b", "context": 8192, "contextKind": "served"}],
   "vouchedBy": [], "calls": 14, "consumerCalls": None, "tokens": 4535, "hours": 3.4,
   "badges": badge(("genesis-member", "2026-12-18"), ("compute-provider", "2026-12-19")),
   "showcase": ["civic-brief"],
   "notes": ["A low-power Celeron with 31 GB of memory running a 35B model. Inferred: the \"a3b\" in the name usually means about 3B parameters are active per word, which is why it can run without a graphics card; expect slow answers.", "Newest box (enrolled 18 December 2026)."]},
]

MODELS = [
  {"name": "qwen3.5:4b", "kind": "text", "boxes": ["sev", "apr", "sev-mac-mini"], "note": "The only model served by more than one box; the Messenger lists it as \"qwen3.5:4b (3 boxes)\". Used for most showcase work, including vision and OCR."},
  {"name": "qwen4-64k:latest", "kind": "text", "boxes": ["sev"], "note": "56.8B parameters, nvfp4, 65,536-token served context. Used for the CivicBrief and the icon library code."},
  {"name": "qwen3.5:9b-q4_K_M", "kind": "text", "boxes": ["athena-mac-mini"], "note": "9.0B at 4-bit (Q4_K_M)."},
  {"name": "qwen3.5-9b", "kind": "text", "boxes": ["dread-pirate-roberts"], "note": "16,384-token served context, on llama-server."},
  {"name": "qwen4-35b-a3b", "kind": "text", "boxes": ["confidunce"], "note": "35B mixture-of-experts style name; 8,192-token served context; runs on a CPU-only Celeron."},
  {"name": "gemma-4-e4b-it", "kind": "text", "boxes": ["astrophage"], "note": "Served through LM Studio."},
  {"name": "qwen2.5:7b", "kind": "text", "boxes": ["krugpalace"], "note": "Chat model on the video box."},
  {"name": "Warden", "kind": "multi", "boxes": ["warden"], "note": "warden's own stack, listed with a 262,144-token served context. The showcase names Qwen4 chat and vision, Qwen-Image 2.1 Turbo and Wan 2.2 image-to-video behind it."},
  {"name": "z-image-turbo", "kind": "images", "boxes": ["kk-macbook"], "note": "Text-to-image; 99 images made."},
  {"name": "Wan-AI/Wan2.1-T2V-1.3B-Diffusers", "kind": "video", "boxes": ["krugpalace"], "note": "Text-to-video, 1.3B; 3 videos made."},
  {"name": "whisper", "kind": "transcription", "boxes": ["transcription", "kk-m2"], "note": "Speech to text."},
  {"name": "kokoro", "kind": "speech", "boxes": ["kk-m2"], "note": "Text to speech."},
]

STATS = {"boxesOnline": 10, "boxesEnrolled": 12, "tabsOnline": 0, "tabsTotal": 2, "memoryShared": 321, "memoryTotal": 353,
         "gpusShared": 10, "gpusTotal": 12, "vram": 79, "appleCores": 88, "keysToday": 1, "keysTotal": 78,
         "callsToday": 7346, "callsTotal": 13856, "tokensToday": 8885558, "tokensAllTime": 13433848, "eqTokensAllTime": 565347,
         "images": 104, "videos": 3, "secondsTranscribed": 12128.3, "slots": 19, "messengerBoxes": 10}

BADGES = [
  {"id": "compute-provider", "name": "Compute Provider", "type": "rule", "rule": "The box answered its first call (a 2xx ledger row).", "step": 2},
  {"id": "genesis-member", "name": "Genesis Member", "type": "rule", "rule": "The box was enrolled by the end of 31 December 2026, Vancouver time.", "step": 1, "deadline": "2026-12-31"},
  {"id": "gpu-contributor", "name": "GPU Contributor", "type": "rule", "rule": "The box's card reports a GPU.", "step": 1},
  {"id": "network-node", "name": "Network Node", "type": "rule", "rule": "The box has been online for 24 hours in total.", "step": 3},
  {"id": "public-ai-supporter", "name": "Public AI Supporter", "type": "rule", "rule": "The box has answered 100 calls.", "step": 4},
  {"id": "friend-bringer", "name": "Friend Bringer", "type": "rule", "rule": "A box enrolled through this box's invite link answered its first call for another key.", "step": 5},
  {"id": "eow-founder", "name": "EoW Founder", "type": "foundation", "rule": "Granted by the Foundation."},
  {"id": "eow-member", "name": "EoW Member", "type": "foundation", "rule": "Granted by the Foundation."},
  {"id": "community-builder", "name": "Community Builder", "type": "foundation", "rule": "Granted by the Foundation."},
]

STICKERS = [
  {"id": "text", "name": "Text", "listed": "chat", "rule": "Answers text prompts and chat conversations."},
  {"id": "images", "name": "Images", "listed": "images", "rule": "Generates pictures from text prompts."},
  {"id": "audio", "name": "Audio", "listed": "speech, transcriptions", "rule": "Transcribes recordings and speaks text aloud."},
  {"id": "video", "name": "Video", "listed": "videos", "rule": "Generates short video clips when a box runs a video engine."},
]

SHOWCASE = [
  {"id": "civic-brief", "title": "CivicBrief: Vancouver council votes 2026-01-13 to 2026-12-02", "summary": "553 roll calls under 517 agenda items from the City's open data; 23 items with several votes show every roll call; 16 link the minutes and 7 the meeting's records.",
   "split": [["sev", 427, "qwen4-64k:latest"], ["sev-mac-mini", 209, "qwen3.5:4b"], ["astrophage", 164, "gemma-4-e4b-it"], ["apr", 148, "qwen3.5:4b"], ["dread-pirate-roberts", 84, "qwen3.5-9b"], ["confidunce", 14, "qwen4-35b-a3b"]], "items": 517, "lesson": "One job split into 1,046 small tasks across six boxes with five different models."},
  {"id": "community-portfolio", "title": "CommunityChronicles.exe: From Squatchies to Squatchies (APR Archive)", "summary": "A photo archive. The preview describes it as experimental distributed computer vision and AI-assisted chronicle reconstruction, and warns that AI-generated descriptions, OCR results, names and dates may contain inaccuracies.",
   "split": [["sev", None, "qwen3.5:4b"], ["apr", None, "qwen3.5:4b"], ["sev-mac-mini", None, "qwen3.5:4b"]], "roles": "Synthesis, vision and OCR", "lesson": "Small 4B models doing vision and text recognition on photographs, with the uncertainty stated up front."},
  {"id": "warden", "title": "Warden — bc-ai", "summary": "Box warden serves bc-ai: Qwen4 chat & vision, Qwen-Image 2.1 Turbo images, Wan 2.2 image-to-video — two V100s.", "split": [["warden", None, "bc-ai"]], "items": 2, "lesson": "One well-equipped box can offer chat, images and video together."},
  {"id": "warden-qwen-image-demo", "title": "Warden bc-ai — Qwen-Image 2.1 Turbo samples", "summary": "Sample images generated on box warden (bc-ai) with Qwen-Image 2.1 Turbo on two V100s.", "split": [["warden", None, "bc-ai"]], "items": 3, "lesson": "Look at sample output before you choose an image box."},
  {"id": "photo-archive-200", "title": "200-Photo Distributed Vision Catalog (5.8x Speedup)", "summary": "200 photos analyzed in 7.5 min across 3 heterogeneous nodes (sev 110, apr 66, sev-mac-mini 24) via gateway.communitytokens.org/v1.",
   "split": [["sev", 110, "qwen3.5:4b (Ollama + vLLM)"], ["apr", 66, "qwen3.5:4b"], ["sev-mac-mini", 24, "qwen3.5:4b"]], "items": 200, "lesson": "Spreading a batch over three ordinary machines was 5.8 times faster, as the showcase reports it."},
  {"id": "icon-library", "title": "CommunityTokens Icon Library", "summary": "A community-curated collection of Windows 98 / retro pixel-art desktop icons.", "split": [["sev", None, "qwen4-64k:latest (code)"], ["kk-macbook", None, "z-image-turbo (images)"]], "items": 4, "lesson": "Pair boxes by job: code on one machine, pictures on another."},
]

data = {"read": READ, "sources": SOURCES, "boxes": BOXES, "models": MODELS, "stats": STATS, "badges": BADGES, "stickers": STICKERS, "showcase": SHOWCASE}

# Consistency checks against the leaderboard's top-ten consumer calls.
top10 = sorted([b["consumerCalls"] for b in BOXES if b.get("consumerCalls")], reverse=True)[:10]
assert sum(top10) == 12335, sum(top10)
assert len(BOXES) == STATS["boxesEnrolled"]
assert sum(1 for b in BOXES if b["status"] == "online") == STATS["boxesOnline"]
assert sum(b["memoryGB"] for b in BOXES) == STATS["memoryTotal"], sum(b["memoryGB"] for b in BOXES)
assert sum(b["memoryGB"] for b in BOXES if b["status"] == "online") == STATS["memoryShared"]
assert sum(b["gpuCores"] or 0 for b in BOXES if b["status"] == "online" and b["os"] == "macOS") == STATS["appleCores"]

out = pathlib.Path(__file__).resolve().parent.parent / "site" / "public" / "data" / "network.json"
out.write_text(json.dumps(data, ensure_ascii=False, indent=1))
print("wrote", out, len(BOXES), "boxes")
