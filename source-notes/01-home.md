# communitytokens.org home (read in cloud browser 2026-12-19 ~03:39 UTC)
Taglines: "Community Compute. Community Access. Community Empowerment." "By the People. For the People." Community Tokens, an initiative under the Economy of Wisdom Foundation.
Hero ticker: "1999: The People Shared Music. 2026: The People Share Compute. The Next Frontier: Community-Powered Intelligence."
Nav: How it works, Compute provider (#share-your-computer), AI user (#get-an-api-key), Dashboard /dashboard, Messenger /messenger, Showcase /showcase, Badges /badges, Leaderboard /leaderboard, Support /donate. Donate = Stripe link.
CTAs: Join the Community, Get an API key, Open the dashboard, Open the messenger, Community showcase.
## CommunityShowcase.exe
"Live community builds, photo archives, and creative experiments powered by volunteer Hero Boxes on the network, rendered in a script-free sandbox." Showing 3 featured:
1. CivicBrief: Vancouver council votes 2026-01-13 to 2026-12-02 — 517 items. "553 roll calls under 517 agenda items from the City's open data; 23 items with several votes show every roll call; 16 link the minutes and 7 the meeting's records." Powered by: Sev's MacBook qwen4-64k:latest 427 tasks (/hero/sev); Sev's Mac Mini qwen3.5:4b 209 (/hero/sev-mac-mini); RTX 3070 Ti gemma-4-e4b-it 164 (/hero/astrophage); APR qwen3.5:4b 148 (/hero/apr); dread-pirate-roberts qwen3.5-9b 84; ConfiDunce qwen4-35b-a3b 14.
2. CommunityChronicles.exe: From Squatchies to Squatchies (APR Archive) — powered by Sev's MacBook qwen3.5:4b, APR qwen3.5:4b, Sev's Mac Mini qwen3.5:4b.
3. Warden — bc-ai — 2 items. "Box warden serves bc-ai: Qwen4 chat & vision, Qwen-Image 2.1 Turbo images, Wan 2.2 image-to-video — two V100s." Powered by warden bc-ai · chat+images+video.
## How it works (4 steps)
1 Producers share a computer: "A producer runs one command on a computer that serves a local model. The computer connects out to the network and opens no port."
2 Consumers get a key and call it: "Anyone can get a key on this page and call a box from code, from Try it on the dashboard, or from the messenger."
3 The network relays each call to the producer's computer: "The gateway checks the key and its limits, then passes the call down the connection the producer's computer opened."
4 The ledger counts the calls a box answered: "A row holds the box, the model, tokens in and out, time to first token and duration, and no prompt or answer text."
## Compute provider: share your computer
Steps: 1 Start a model in Ollama, LM Studio, vLLM or llama.cpp's llama-server on this computer. The command looks for it. 2 Request an invite code. 3 Fill in the form, press Get the command and paste it into Terminal. 4 Pick your model, type the confirmation code and press Confirm.
Request invite = mailto sev@economyofwisdom.com, subject "Community Tokens invite request", body fields: Name, Computer and memory, Model I plan to share, Box name I would like.
Form fields: Invite code; Box name -> "Your box's address: yourbox.communitytokens.org. Use 3 to 32 lowercase letters, digits and hyphens."; Display name "The title of your card."; Location (optional) "A city, shown on your card and the network map as you declare it. Up to 40 letters, spaces, hyphens, apostrophes and periods." Button Get the command.
(WebFetch summary also said: invite code works once and expires after 10 minutes — CONFIRM in browser text.)
## AI user: get an API key
Steps: 1 Read and accept the notice. 2 Press Get a key. 3 Chat in the messenger, or call https://<box>.communitytokens.org/v1 from any OpenAI-compatible client with your key.
Notice (verbatim): "Your prompts are processed on the producer's own computer, which can read them. Tool calls run on an Execution Node, whose operator can read and keep the arguments and results and can change the results. Do not send personal or confidential information. Use is subject to fair-use limits and may be logged as counts, never as text."
Checkbox I accept this notice; Note (optional): "A note for yourself, such as the device you use. It stays on the server. Your key's public label shows once the key is made." Button Get a key. "Each key allows 120 calls a minute and 10,000 a day."
## The Compute Community Centre for the People
"Community Tokens shares the computers people already have. The Economy of Wisdom Foundation proposes the Compute Community Centre for the People: a community centre with a compute room inside it." Read the proposal: https://economyofwisdom.org/compute-community-centre/
## Footer
In partnership with BC + AI Ecosystem Association (bc-ai.ca). © 2026 Economy of Wisdom Foundation. Code AGPL-3.0, artwork CC BY-NC-ND 4.0. GitHub github.com/economyofwisdom/communitytokens.org. "The Economy of Wisdom Foundation is a not-for-profit society, so it does not issue tax receipts."
