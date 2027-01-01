# Add a

Shared calendar for friends, couples or just yourself that finds free time and suggests plans; shift-worker friendly.

## The invitation page

`plan.html` (with `plan.js`, `plan.css`) is what someone without the app sees when they are invited with a link. There is no server: the plan is in the address after the `#`, which browsers never send, and the answer goes back as a link in the guest's own message. The Content-Security-Policy lets the page load only its own files, so it cannot send anything. The app's side is `App/SchedulingCore/.../GuestLink.swift` in social-calendar-ios; a change to what is in the link must fit both.

`creatures/` holds the app's own creatures: kind (0 to 7), colour (0 to 7) and mood. They were drawn by the app's code.

## Question cards

`ask.html` (with `ask.js`, `ask.css` over `plan.css`) is where someone without the app answers a question card that was texted to them. As with the invitation, everything is after the `#` and the answer goes back in the person's own message. `#q=` is a question; `#a=` is the answer coming back, which can open the app (`adda://card?a=`). The app builds and reads the same links, so a change to their fields must fit both. `ask.png` is the link's preview picture.

`card.html` and `board.html` (with `message.js`) are where the app's Messages cards and games land on something that cannot open them. They only say what it is.

## Rules

- No secrets or API keys in the repo.
- One commit per passing step.
- Tag every TestFlight build.
- Claude may merge to main and deploy.
- Every merge must have passing builds/tests first, and every TestFlight or App Store build gets a git tag so any release can be rolled back.

### Anti-AI look — nothing may look AI-generated

Core rule: no part of the app or site may look AI-generated. It must look like a person made it — high level, natural, professional. Benchmark: UWorld-style plain surfaces, real content, no decoration for decoration's sake. If someone landing on a screen would think "an AI made this", it fails and gets remade.

Look 1 — Unslop (restraint; AI design is everything shouting at once, so calm the system down):
- One font family per surface, with a strict size hierarchy — big titles, medium names, small body. Nothing competes.
- No divider lines. Spacing and soft gradient fades separate sections, never hard borders.
- Plain, neutral background. Colour is rationed to only what matters: the main action, links, one progress indicator per row.
- Small quiet signals — one small dot instead of loud numbered badges.
- Controls are pale and glassy, never big solid blocks of colour.
- Real photos — never coloured circles with initials.
- No sparkles, no "AI" banners, no purple gradients, no gimmicky banners, no made-up logos.
- Calm, left-aligned headings.
- If a screen looks generated, remove emphasis — never add more stuff to fix it.
- Images must be licensed or credited; alt text on every image.

Look 2 — Stageshow (for product visuals: hero shots, feature cards, demos, App Store screenshots):
- Install before any design/visual work: `npx skills add benjitaylor/skills --skill stageshow` (works in Claude Code, Antigravity, Codex).
- Every visual must read as the real product — real words, real content, real counts from the actual app.
- One focal point, hard crops, nothing floaty or fake-looking.
- Simplify the words, not the context: 3–7 real strings is the usual budget; filler belongs at the edges, never where the eye lands.
- No fabricated testimonials, user stats, or social proof — ever.
- No stock AI imagery or made-up logos: no sparkles, no purple, no letter in a coloured square.
