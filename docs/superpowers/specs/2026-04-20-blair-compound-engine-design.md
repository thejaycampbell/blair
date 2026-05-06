# Blair Compound Engine — Design Spec
**Date:** 2026-04-20
**Author:** Jay Campbell
**Status:** Approved

---

## Problem

Blair has six structural weaknesses that limit community adoption:

1. Requires Claude Code — narrow ICP ceiling
2. No social proof beyond one named case study
3. Blair has no content strategy for itself
4. README sells features, not transformation
5. Open source with no monetization signal
6. No demo — installation is the first experience

**Goal:** Turn all six into strengths. Primary success metric: GitHub stars + community adoption (contributors, spread across IDEs). 90-day horizon. Under 2 hrs/week ongoing after the initial sprint.

---

## Approach: The Compound Engine

One focused sprint installs the engine. The engine runs itself. Gary Vee's weaknesses become compounding assets.

---

## Section 1: Multi-IDE Expansion

### What changes

Blair's agents and skills are markdown files. Every major AI IDE has a conventions layer. Blair targets all of them from a single source of truth.

| IDE | Blair writes to |
|-----|----------------|
| Claude Code | `.claude/agents/` + `.claude/skills/` (current) |
| Cursor | `.cursor/rules/*.mdc` |
| Windsurf | `.windsurf/rules/` |
| GitHub Copilot | `.github/copilot-instructions.md` |
| Gemini CLI | `GEMINI.md` at project root |

### Implementation

- Add `install-cursor.sh`, `install-windsurf.sh`, `install-copilot.sh`, `install-gemini.sh`
- Each script translates Blair's agents/skills to the target IDE's format at install time
- `npx blair-cmo` gets an `--ide` flag: `npx blair-cmo --ide cursor`
- Start with Cursor (largest community) + Claude Code. Windsurf, Copilot, and Gemini are stretch goals — accept community PRs but do not block the sprint on them.
- README quick start becomes a multi-IDE matrix

### Sequencing

Build Cursor adapter first. Ship it. Let community build Windsurf, Copilot, Gemini adapters — each contributor PR is a distribution event.

### Effort

~6–8 hours per new IDE adapter (one-time). Cursor is the sprint target.

---

## Section 2: README Rewrite

### New structure

1. **Hero** — Lead with the pain: "Every time you open a new AI session, you re-explain your brand from scratch. Blair fixes that."
2. **Proof** — The positioning statement example (already exists) moves to the top. Real brief in, real output out.
3. **Three compounding properties** — replaces the 25-command wall:
   - Knows your brand (brief once)
   - Gets better over time (logs every correction)
   - Works in your IDE (multi-IDE quick start)
4. **Social proof block** — above the command list. Sparse at launch, fills as flywheel runs.
5. **Multi-IDE quick start matrix** — one command per IDE.
6. **Full command reference** — below the fold for people who are already sold.

### Process

- Run `/blair:audit` on the current README to get a scored gap report
- Run `/blair:review` on the rewritten draft before publishing
- Blair writes the first draft of its own README rewrite

### Effort

~2–3 hours one-time.

---

## Section 3: The Compound Engine (Blair Markets Blair)

### Core mechanic

Every week, one Blair command runs on Blair itself. The output ships as public content. The tool demonstrates itself. You spend 15 minutes reviewing and posting.

### Weekly cadence

```
Monday    — Run that week's command on Blair (15 min)
Tuesday   — Review output, post to GitHub Discussions + LinkedIn (30 min)
Wednesday — Engage with comments (15 min)
```

Total: ~1 hour/week.

### 12-week publishing sequence

| Week | Command | Output |
|------|---------|--------|
| 1 | `/blair:audit` | "I audited Blair's own marketing. Here's the score." |
| 2 | `/blair:competitor` | "Blair researched its own competitors. Here's the battle card." |
| 3 | `/blair:calendar` | "Blair built its own 30-day content plan." |
| 4 | `/blair:cold-outbound` | "Blair wrote its own outreach to Cursor power users." |
| 5 | `/blair:strategy` | "Blair's positioning statement — written by Blair." |
| 6 | `/blair:headline` | "10 headlines for Blair's README — pick your favorite." |
| 7 | `/blair:email-sequence` | "Blair wrote its own onboarding sequence." |
| 8 | `/blair:swot` | "Blair ran a SWOT on itself." |
| 9 | `/blair:launch` | "Blair planned its own Cursor marketplace launch." |
| 10 | `/blair:review` | "Blair reviewed its own README copy. Line by line." |
| 11 | `/blair:repurpose` | "Blair repurposed week 1's audit across 5 channels." |
| 12 | `/blair:weekly-brief` | "12 weeks of Blair running itself. What compounded." |

### Distribution per output

- GitHub Discussions (permanent, Google-indexed, social proof home base)
- LinkedIn post (personal brand + Blair brand simultaneously)
- X/Twitter thread
- Best 3 outputs promoted to README social proof block (ranked by GitHub Discussion reactions + comments)

### Social proof outreach (one-time, 30 days)

- DM 15 founders in Cursor/Claude Code communities
- Template: the Apple CMO pitch-dm.md is the model — direct, real, no fluff
- Offer: "Run Blair on your brand, 10 minutes, post what you got"
- Target: 10 named outputs with real brand names in 30 days
- Each output = one GitHub Discussion entry + README mention candidate

### Monetization signal (zero dev work)

- Add one line to README: "Blair Pro for agencies — waitlist open"
- Tally form, 30 minutes to set up
- Signals real product. No code required. Revisit after 90 days.

---

## Section 4: Sprint Plan

### One-time sprint (~12–15 hours)

**Day 1 — Foundation (4 hrs)**
- Run `/blair:start` on Blair itself — build Blair's own `brand.md`
- Run `/blair:audit` on current README — get scored gap report
- Rewrite README using audit output + new structure
- Add social proof placeholder block

**Day 2 — Multi-IDE (5 hrs)**
- Build `install-cursor.sh` + Cursor agent/rule translation layer
- Add `--ide cursor` flag to `npx blair-cmo`
- Update README quick start with multi-IDE matrix
- Test end-to-end on fresh Cursor project

**Day 3 — Engine Setup (3 hrs)**
- Enable GitHub Discussions, create "Blair Output" category
- Create 12-week publishing schedule as GitHub Project board
- Write 15-founder outreach DM (model: pitch-dm.md)
- Send wave 1: 8 DMs
- Add Blair Pro waitlist line to README + Tally form

### Ongoing (under 2 hrs/week)

```
Week cadence:
  Monday    — Run that week's Blair command on Blair (15 min)
  Tuesday   — Review output, post GitHub Discussions + LinkedIn (30 min)
  Wednesday — Reply to comments, engage community (15 min)
```

**Months 2–3 additions:**
- Feature each community IDE-adapter PR in weekly post
- Promote best outputs to README social proof block
- ProductHunt / Show HN launch at 30-day mark (proof exists by then)

---

## Success Metrics (90 days)

| Metric | Target |
|--------|--------|
| GitHub stars | 500+ |
| Named social proof outputs | 10+ |
| IDEs supported | 3+ (Claude Code, Cursor, +1) |
| Weekly Blair-on-Blair outputs published | 12 |
| Blair Pro waitlist signups | 50+ (vanity metric, but signals demand) |

---

## Weakness Scorecard

| Gary's Weakness | Becomes |
|-----------------|---------|
| Requires Claude Code | Works in every AI IDE — first mover across the ecosystem |
| No social proof | 12 public Blair-on-Blair outputs + 10 named founder outputs in 90 days |
| Blair has no content strategy | Blair IS the content strategy — runs its own marketing weekly |
| README sells features | README leads with pain, proof, and transformation |
| No monetization story | Blair Pro waitlist live — signals real product, zero dev work |
| Installation wall / no demo | Week 1 audit post IS the demo. Real output, no install required to see it |
