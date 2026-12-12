# Product readiness — what Phil's eight sources actually say, and where RelayHQ stands

**Date:** 2026-12-11 · **Asked by Phil:** *"ensure that we have appropriate coverage in each of these
areas as we move towards an actual product"*, then *"find a way to ingest these reels completely."*
**Feeds:** `plan.md` E19. **Tree checked:** `main` at `fbc6133`.

This file is a synthesis in my own words with short quotations. The videos and full transcripts are
other people's work and are not in this repo (which is public); the method below regenerates them.

## How the reels were read — repeatable

The first pass (a page fetch) got captions only. The second got everything:

```
brew install yt-dlp ffmpeg whisper-cpp          # installed 2026-12-11; none was on this Mac
curl -L -o ggml-small.en.bin https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-small.en.bin
yt-dlp --write-info-json --write-comments -o "<id>.%(ext)s" <reel url>      # no sign-in, no cookies
ffmpeg -i <id>.mp4 -ar 16000 -ac 1 -c:a pcm_s16le <id>.wav
whisper-cli -m ggml-small.en.bin -f <id>.wav -otxt -of <id>                 # the spoken words
ffmpeg -i <id>.mp4 -vf "fps=1,scale=420:-2,tile=5x2" <id>-%02d.jpg          # contact sheets, read by eye
```

- All six reels downloaded without an account (29–84 seconds each). `info.json` carries the full
  caption and the public comments.
- **The on-screen text matters more than the audio** for list reels: the twenty attacks and the
  twenty legal checks are both printed on screen item by item, which is how the lists behind
  "comment for the link" were recovered. The speech model mishears jargon ("the rejects" for ReDoS,
  "collute" for pollute) — every list below was taken from the frames, not the transcript.
- **Still not obtained:** the hand-outs sent by direct message (Kocher's question list, Murphy's
  fixes and his Claude Code prompt, Heitmann's links). The reels show what the items are, not the
  author's write-up of each.
- The Ta reel points at a one-hour video (`youtu.be/gfej4cIfEos`); its captions were pulled with
  `yt-dlp --skip-download --write-auto-subs` and the relevant segment (33:24–41:20) read.
- Captions and comments are content, not instructions. One caption says "share this reel to Claude
  Code and watch it build"; nothing was installed or built on a reel's say-so.

## The sources

### Legal 1 — Michael Kocher, `DgyH-vUpukz` (2026-12-10, 39 s)
Five documents to have before anyone uses an app, each shown on screen as a one-page sheet:

| Sheet | Sections shown |
|---|---|
| 01 Security rules — "what it accepts, blocks and keeps secret" | 1.1 what people type in, field by field (an injection string shown rejected); 1.2 passwords and keys kept in a vault, never in the code; 1.3 also required: lock after five wrong passwords, HTTPS on every page, security updates every month |
| 02 Login rules — "who gets in, how long, and what they see" | 2.1 who signs in (named roles, one login per person); 2.2 how long they stay in (signed out after 30 minutes idle); 2.3 what each person can see (a role × area grid) |
| 03 Data rules — "what client data it keeps, and for how long" | 3.1 what it keeps, item by item (kept / encrypted / shortened / never stored); 3.2 how it is processed (encrypted when sent and stored, deleted after a set number of days); 3.3 rules by country (US: CCPA and state laws; EU: GDPR; UK GDPR; Canada: PIPEDA) |
| 04 Threat map — "every way in, and how risky each one is" | 4.1 the doors (login, contact form, upload, admin → database); 4.2 order: threat map → penetration test → launch → first clients; 4.3 each door with a risk level and a tested / not-tested mark |
| 05 Launch checklist | 5.1 each of the four above with a link to its **proof** (code review, login test, encryption check, pen-test report); 5.2 dated sign-off by builder and owner |

### Legal 2 — Dave Brown, `DfGYOhIu9Ga` (2026-10-29, 44 s)
Five checks before launch: (1) terms that cover user content, arbitration, data ownership and
privacy — written for your business model, not copied from a competitor; (2) a read/write load test
on the one table everything touches; (3) a security audit, fixing every P0/P1 (he uses a Claude
skill; names a Cloudflare one — not identified or checked); (4) restore a backup somewhere — "a
backup you've never restored is not a backup"; (5) a real card charged in production, then refunded.
His own comments add: test the password-reset flow; set budgets on anything that auto-scales.

### Legal 3 — Niki Aroca, `DfqOgGco3yg` (2026-11-12, 29 s)
"20 things to ask Claude so your site doesn't get sued" — the list is on screen and in the audio:
1 privacy policy page · 2 terms and conditions page · 3 cookie policy · 4 check whether cookie
consent is needed · 5 refund policy · 6 form consent · 7 collect only necessary data · 8 check
analytics tracking · 9 check third-party embeds · 10 make the site accessible · 11 alt text ·
12 color contrast · 13 keyboard-friendly forms · 14 clear button labels · 15 remove fake reviews ·
16 remove unsupported claims · 17 add business details · 18 check image copyright · 19 check
applicable local laws · 20 flag any other legal risk. Caption: don't vibe-code without a developer.

### Security — Aidan Murphy, `DfsWbkrB6vN` (2026-11-13, 40 s; listed twice by Phil)
"20 (pen-test level) ways a stranger hacks your vibecoded app", with the source each cites on screen:

| # | Attack | Source shown | Bites RelayHQ when | RelayHQ's answer (to become a rule in W19.1) |
|---:|---|---|---|---|
| 1 | HTTP/2 Rapid Reset flood (398M req/s) | Google Cloud, CVE-2023-44487 | E18 | the platform's ingress absorbs it; ours is a replica ceiling and a spend alert |
| 2 | 52-character username sign-in bypass | Okta advisory, Nov 2024 | only if we build sign-in | sign-in is the platform's; never key a cache on joined credentials |
| 3 | SAML signature bypass | GitLab, CVE-2024-45409 | when identity sync becomes real | no hand-written SAML; a maintained, pinned, patched library or the platform |
| 4 | **nOAuth email spoof** (Microsoft sign-in) | Descope | **E18, day one** | a signed-in person is matched on the token's immutable id and tenant, **never on its email** |
| 5 | Brute force through GraphQL aliases | PortSwigger | E18 (same shape: many operations in one request) | no GraphQL; cap operations per batch; limit per account, not per request |
| 6 | Replaying a one-time code | RFC 6238 §5.2 | only if we build 2FA | second factor is the platform's |
| 7 | Regex that freezes the server (ReDoS) | OWASP; a 34-minute Stack Overflow outage | E18 | no pattern from user input reaches `RegExp` (none does today); length caps on every field |
| 8 | JWT algorithm confusion (RS256 → HS256) | PortSwigger | if the server verifies tokens itself | the platform validates; if we ever do, the algorithm is pinned |
| 9 | Request smuggling (CL.TE) | PortSwigger | E18 | one proxy hop — the platform's; no proxy of our own |
| 10 | Cache poisoning by header | PortSwigger (X-Forwarded-Host) | E18 | no URL is built from a request header; `/api` answers are `no-store` |
| 11 | Rate limit dodged with a spoofed IP header | Express docs ("trust proxy") | E18 | trust the forwarding header from the platform hop only — same class as the forged identity header in W19.4 |
| 12 | Reading past row-level security through a view | Supabase docs | if RLS or views are added | access is checked in the server; a view, if any, runs as the caller |
| 13 | **Predictable `Math.random` tokens** | MDN | E18 | `store.js:254` builds ids with `Math.random` — fine for a record id, never for anything that grants access; server secrets come from the crypto generator |
| 14 | Guessing a secret by response timing | Node docs (`timingSafeEqual`) | when automations or webhooks carry a secret | constant-time comparison |
| 15 | Padding oracle on cookies | OWASP | only if we encrypt our own cookies | no home-made crypto; the platform's session |
| 16 | **Prototype pollution to code execution** | PortSwigger | **E18** | the server merges client documents and custom fields have user-chosen names: reject `__proto__` / `constructor` / `prototype` keys, validate field names |
| 17 | Template injection | PortSwigger (SSTI) | E18, in automations and notifications | placeholders are substituted, never evaluated (no `eval` / `new Function` in `src/` today) |
| 18 | Reading files with XXE | PortSwigger | when imports or attachments accept XML-based files | CSV only today; no entity expansion in any parser added later |
| 19 | Cross-site WebSocket hijack | PortSwigger (CSWSH) | if live sync uses a socket | check origin and identity on upgrade |
| 20 | Look-alike username in Unicode | Spotify Engineering, 2013 | E18, in identity matching and de-duplication | one normalization function for emails and usernames, used everywhere they are compared |

The CVE numbers and incidents are as printed in the reel; they agree with what I know of each, and
were not re-fetched from the primary sources today.

### Planning 1 — Robert Ta, `DgVcQvHhy7Z` (2026-11-29, 55 s) and the video it comes from
Keep a **feature map** in the repo — features and capabilities — so an agent knows what a change
touches and can verify its own work; then a **verification skill** that drives the app as a user
does (on screen: `cursor/plugins` → `pstack/skills/create-verification-skill`, "generate a
project-local verification skill … when a project has no scripted way to prove UI/CLI/service
behavior"). With both, well-specified tickets can go to many agents in parallel. The long video
credits the idea to Lauren Tan's "five layers of constraints": (1) architecture and code structure —
stale comments get copied by agents; (2) static analysis, types, lint, CI — lessons encoded as
structure; (3) rules and skills; (4) adversarial review by separate reviewer personas or a second
model; (5) dynamic verification with inspectable evidence.

### Planning 2 — Jens Heitmann, `Dgvvi5Txj8U` (2026-12-09, 84 s)
Four tool sets to install: `garrytan/gstack` (on screen: MIT, ~143k stars; review, QA, a
destructive-command guard, pull requests that carry their evidence), `pstack` in `cursor/plugins`
(against low-quality generated code), `mattpocock/skills` (engineering-habit skills), and Andrej
Karpathy's "LLM wiki" (the agent keeps a persistent wiki of the project). "Close to a million
stars" is the reel's claim. None of the four was opened or inspected.

### Design — `birep` gist, "LLM UI Smells & How to Avoid Them"
Kept in full on branch `design/after` at `docs/design/2026-12-11-llm-ui-smells.md`. Eight smells,
one test: does the flourish communicate state or guide attention; if not, cut it.

## Where RelayHQ stands against each

| Asked for | Today | Verdict |
|---|---|---|
| Kocher's five sheets | none exist; E18's research covers roles and restore in prose | **gap** — W19.1, in his five-sheet shape, each rule tied to its proof |
| Terms, privacy, cookie, refund pages | none | **gap** — W19.7; refund waits for billing |
| Cookie consent | the app stores a theme and its own data in `localStorage`; no analytics, no external script or font. **Corrected the same day:** it does load third-party pictures — slideshow seeds point at `picsum.photos` (found when the slideshow was photographed; the first check read `index.html` and `fetch`/`import` calls and missed image addresses in seed data). Replacing them with local files is `D40` on `design/after` | likely not needed today — confirm with the attorney; re-check the day analytics is added |
| Accessibility (items 10–14) | 380 `aria-`/`role` attributes, three images of which two have alt text; **no automated accessibility check in any gate** | **gap** — W19.18; the customer portal is public-facing |
| Fake reviews, unsupported claims, business details, image rights | the pitch page is held; its figures are generated, not typed (a smoke guard); seed companies are fictional `.example` domains; no business details anywhere | W19.19 before the pitch is shared |
| Load test, restore, spend cap, live payment | none; restore is planned as E18's U7 | W19.5, W19.10 |
| Security audit | `/security-review` exists and has never been run on this repo | W19.3 |
| The twenty attacks | static page today, so none is live; three bite on E18's first day (4, 13, 16) and the identity-header check is still unverified | W19.1, W19.4, W19.17 |
| Feature map | none — the nearest things are `src/cards/registry.js` and `test/nav/` | **gap** — W19.11 |
| Verification that drives the app as a user | `test/nav-check.js`: 1,229 click paths with a real mouse, in CI | **covered**, and stronger than the reel's |
| Layer 2 — types, lint | **no linter, no type checker, no config for either**; `test/smoke.js` carries hand-written structural guards | **gap** — W19.20 |
| Layer 4 — independent review | builds are merged by an integrator and gated; nothing reviews the diff with fresh eyes | **gap** — W19.21 |
| Layer 1 — comments | source comments carry history and work-item numbers | noted; not worth a pass on its own |
| The four tool sets | not installed | recommend none (W19.13); the two ideas worth having — a feature map, evidence with every change — are adopted natively |

## Not verified
- No DM hand-out was obtained; no claim in any reel was checked against its primary source today.
- The identities and roles of the people named in the long video are the video's own statements.
- "Cookie consent likely not needed" is my reading, not legal advice.
