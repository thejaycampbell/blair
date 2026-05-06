# Blair Compound Engine Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn Blair from a Claude Code-only tool into an AI-agnostic CMO agent that markets itself — multi-IDE support, a transformed README, and a 12-week compound content engine that runs on under 2 hrs/week.

**Architecture:** Three independent workstreams — (1) Cursor IDE adapter extends the existing Node.js installer with an `--ide` flag that translates Blair's markdown agents/skills into Cursor `.mdc` rule files; (2) README rewrite restructures the existing file to lead with pain → proof → properties → install; (3) Compound engine installs Blair's own brand profile plus publishing schedule and outreach templates as markdown docs.

**Tech Stack:** Node.js (existing installer in `bin/install.js`), Bash + PowerShell (install scripts), Markdown (`.mdc` Cursor rules format), Blair skills (for content generation).

---

## File Map

**Create:**
- `bin/cursor-adapter.js` — translates Blair agents/skills to Cursor `.mdc` rule format
- `install-cursor.sh` — one-command Cursor installer (Mac/Linux)
- `install-cursor.ps1` — one-command Cursor installer (Windows)
- `docs/compound-engine/week-schedule.md` — 12-week publishing calendar
- `docs/compound-engine/outreach-dm.md` — 15-founder outreach DM template and tracker
- `docs/compound-engine/blair-pro-waitlist.md` — Blair Pro positioning and Tally form setup

**Modify:**
- `bin/install.js` — add `--ide` flag, route to cursor-adapter when `--ide cursor`
- `README.md` — full structural rewrite (pain → proof → properties → install → commands)
- `.gitignore` — ensure `brand.md` is covered (may already be)

**Generated (not hand-written):**
- `.claude/cmo/brand.md` — Blair's own brand profile, created via `/blair:start`

---

## Task 1: Add `--ide` flag to `bin/install.js`

**Files:**
- Modify: `bin/install.js`

- [ ] **Step 1: Read the current argument parsing**

Open `bin/install.js`. The target directory is parsed from `process.argv[2]`. Confirm the `main()` function uses `process.argv[2]` directly as `target`. The `--ide` flag must be extracted before that logic runs.

- [ ] **Step 2: Add flag parsing at the top of `bin/install.js`**

After the `require` statements and before the `main` function definition, add:

```js
const _args = process.argv.slice(2);
const _ideFlagIndex = _args.findIndex(a => a === '--ide');
const IDE_TARGET = _ideFlagIndex !== -1 ? _args[_ideFlagIndex + 1] : null;
if (_ideFlagIndex !== -1) _args.splice(_ideFlagIndex, 2);
process.argv = [...process.argv.slice(0, 2), ..._args];
```

- [ ] **Step 3: Add IDE routing inside `main()`, before the copy logic**

Find the line `console.log('\nCopying Blair agents and skills...')` inside `main()`. Immediately before it, add:

```js
  if (IDE_TARGET === 'cursor') {
    const cursorAdapter = require('./cursor-adapter');
    await cursorAdapter.install(BLAIR_DIR, target);
    return;
  }
```

- [ ] **Step 4: Smoke test flag extraction**

```bash
node -e "
const args = ['--ide', 'cursor', '/tmp/myproject'];
const idx = args.findIndex(a => a === '--ide');
const ide = idx !== -1 ? args[idx + 1] : null;
if (idx !== -1) args.splice(idx, 2);
console.log('ide:', ide);
console.log('remaining:', args);
"
```

Expected output:
```
ide: cursor
remaining: [ '/tmp/myproject' ]
```

- [ ] **Step 5: Commit**

```bash
git add bin/install.js
git commit -m "feat(installer): add --ide flag routing to cursor adapter"
```

---

## Task 2: Build the Cursor adapter (`bin/cursor-adapter.js`)

**Files:**
- Create: `bin/cursor-adapter.js`

- [ ] **Step 1: Understand Cursor's `.mdc` format**

Cursor rule files live at `.cursor/rules/*.mdc`. Each file has this structure:

```
---
description: "One-line description Cursor uses to decide when to activate this rule"
globs:
alwaysApply: false
---

Rule content here (markdown)
```

Rules with `alwaysApply: true` are always loaded into context. `false` means Cursor loads them on demand when it judges them relevant. Blair's main orchestrator (`blair.md`) gets `alwaysApply: true`. All specialist agents get `alwaysApply: false`.

- [ ] **Step 2: Create `bin/cursor-adapter.js`**

```js
#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const readline = require('readline');

function ask(question) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise(resolve => rl.question(question, answer => { rl.close(); resolve(answer.trim()); }));
}

function extractDescription(agentName, content) {
  const lines = content.split('\n');
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (line && !line.startsWith('#')) return line.replace(/"/g, "'").slice(0, 120);
  }
  return `Blair ${agentName} specialist agent`;
}

function toMdc(agentName, content, alwaysApply) {
  const description = extractDescription(agentName, content);
  return `---
description: "${description}"
globs:
alwaysApply: ${alwaysApply}
---

${content}`;
}

function copyFile(src, dest, overwrite = true) {
  if (!overwrite && fs.existsSync(dest)) return;
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);
}

async function install(blairDir, target) {
  console.log('\nBlair — AI CMO Agent (Cursor)');
  console.log('─────────────────────────────\n');

  if (!fs.existsSync(target)) {
    console.error(`Error: directory not found: ${target}`);
    process.exit(1);
  }

  const cursorRulesDir = path.join(target, '.cursor', 'rules');
  const cmoDest = path.join(target, '.cursor', 'cmo');

  if (fs.existsSync(cursorRulesDir)) {
    console.log('  A .cursor/rules directory already exists.');
    console.log('  Blair will merge its rules into it. Existing Blair rules will be overwritten.\n');
    const confirm = await ask('Continue? (y/N): ');
    if (!confirm.toLowerCase().startsWith('y')) { console.log('Cancelled.'); process.exit(0); }
  } else {
    const confirm = await ask(`Install Blair for Cursor into ${target}? (y/N): `);
    if (!confirm.toLowerCase().startsWith('y')) { console.log('Cancelled.'); process.exit(0); }
  }

  fs.mkdirSync(cursorRulesDir, { recursive: true });
  fs.mkdirSync(cmoDest, { recursive: true });

  console.log('\nTranslating Blair agents to Cursor rules...');

  const agentsSrc = path.join(blairDir, '.claude', 'agents');
  const agentFiles = fs.readdirSync(agentsSrc).filter(n => n.startsWith('blair') && n.endsWith('.md'));

  for (const agentFile of agentFiles) {
    const agentName = agentFile.replace('.md', '');
    const content = fs.readFileSync(path.join(agentsSrc, agentFile), 'utf8');
    const alwaysApply = agentName === 'blair';
    const mdc = toMdc(agentName, content, alwaysApply);
    fs.writeFileSync(path.join(cursorRulesDir, `${agentName}.mdc`), mdc);
    console.log(`  Wrote .cursor/rules/${agentName}.mdc`);
  }

  // Copy CMO directory (brand profile, examples, logs)
  const cmoSrc = path.join(blairDir, '.claude', 'cmo');
  copyFile(path.join(cmoSrc, 'brand.md.example'), path.join(cmoDest, 'brand.md.example'));
  copyFile(path.join(cmoSrc, 'stakeholders.md.example'), path.join(cmoDest, 'stakeholders.md.example'));
  copyFile(path.join(cmoSrc, 'campaigns.md'), path.join(cmoDest, 'campaigns.md'), false);
  copyFile(path.join(cmoSrc, 'insights.md'), path.join(cmoDest, 'insights.md'), false);
  copyFile(path.join(cmoSrc, 'learnings.md'), path.join(cmoDest, 'learnings.md'), false);

  // .gitignore
  const gitignorePath = path.join(target, '.gitignore');
  if (fs.existsSync(gitignorePath)) {
    const existing = fs.readFileSync(gitignorePath, 'utf8');
    if (!existing.includes('.cursor/cmo/brand.md')) {
      const block = [
        '',
        '# Blair — brand profiles contain private strategy and competitor intel',
        '.cursor/cmo/brand.md',
        '.cursor/cmo/brands/*/brand.md',
        '.cursor/cmo/learnings.md',
        '.cursor/cmo/stakeholders.md',
        '.cursor/cmo/marquee.md',
        '.cursor/cmo/pipeline.md',
      ].join('\n');
      fs.appendFileSync(gitignorePath, block + '\n');
      console.log('  Added Blair entries to .gitignore');
    }
  }

  console.log('\n  Blair installed for Cursor successfully.\n');
  console.log('Next steps:');
  console.log(`  1. Open ${target} in Cursor`);
  console.log('  2. Ask: "Set up my Blair brand profile"');
  console.log('  3. Start any marketing task — Blair handles the rest\n');
  console.log('Tip: rules live in .cursor/rules/blair*.mdc — edit to customize.\n');
}

module.exports = { install };

if (require.main === module) {
  const blairDir = path.resolve(__dirname, '..');
  const target = process.argv[2] || process.cwd();
  install(blairDir, target).catch(err => { console.error(err.message); process.exit(1); });
}
```

- [ ] **Step 3: Smoke test against a temp directory**

```bash
mkdir -p /tmp/test-cursor && touch /tmp/test-cursor/.gitignore
echo "y" | node bin/cursor-adapter.js /tmp/test-cursor
ls /tmp/test-cursor/.cursor/rules/ | head -5
```

Expected: several `blair*.mdc` files present.

- [ ] **Step 4: Verify `blair.mdc` has `alwaysApply: true`, specialists have `false`**

```bash
head -5 /tmp/test-cursor/.cursor/rules/blair.mdc
head -5 /tmp/test-cursor/.cursor/rules/blair-copy.mdc
```

Expected:
```
---
description: "..."
globs:
alwaysApply: true    ← blair.mdc
---
```
```
---
description: "..."
globs:
alwaysApply: false   ← specialist
---
```

- [ ] **Step 5: Verify `.gitignore` was updated**

```bash
grep "cursor/cmo/brand.md" /tmp/test-cursor/.gitignore
```

Expected: `.cursor/cmo/brand.md`

- [ ] **Step 6: Test via `--ide` flag through install.js**

```bash
mkdir -p /tmp/test-cursor2 && touch /tmp/test-cursor2/.gitignore
echo "y" | node bin/install.js --ide cursor /tmp/test-cursor2
ls /tmp/test-cursor2/.cursor/rules/ | wc -l
```

Expected: count > 10

- [ ] **Step 7: Commit**

```bash
git add bin/cursor-adapter.js
git commit -m "feat(cursor): Cursor adapter translates Blair agents to .mdc rules"
```

---

## Task 3: Build `install-cursor.sh` and `install-cursor.ps1`

**Files:**
- Create: `install-cursor.sh`
- Create: `install-cursor.ps1`

- [ ] **Step 1: Create `install-cursor.sh`**

```bash
cat > install-cursor.sh << 'SCRIPT'
#!/usr/bin/env bash
set -e

if ! command -v node &>/dev/null; then
  echo "Error: Node.js is required (https://nodejs.org)"
  exit 1
fi

TARGET="${1:-$(pwd)}"
npx --yes blair-cmo --ide cursor "$TARGET"
SCRIPT
chmod +x install-cursor.sh
```

- [ ] **Step 2: Create `install-cursor.ps1`**

```powershell
# Save this content to install-cursor.ps1
```

Write the file `install-cursor.ps1` with this content:

```powershell
$ErrorActionPreference = "Stop"

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    Write-Error "Node.js is required. Install from https://nodejs.org"
    exit 1
}

$target = if ($args[0]) { $args[0] } else { Get-Location }
npx --yes blair-cmo --ide cursor $target
```

- [ ] **Step 3: Smoke test `install-cursor.sh`**

```bash
bash install-cursor.sh --help 2>&1 || true
cat install-cursor.sh
```

Expected: file is valid shell, delegates to `npx blair-cmo --ide cursor`.

- [ ] **Step 4: Commit**

```bash
git add install-cursor.sh install-cursor.ps1
git commit -m "feat(cursor): one-command Cursor installer (bash + powershell)"
```

---

## Task 4: Update `package.json` description

**Files:**
- Modify: `package.json`

- [ ] **Step 1: Update the description field**

In `package.json`, change:
```json
"description": "Blair — AI CMO agent for Claude Code. Strategy, campaigns, content, copy, and audits in one conversation."
```
to:
```json
"description": "Blair — AI CMO agent for any AI IDE. Works with Claude Code, Cursor, and more. Strategy, campaigns, content, copy, and audits — grounded in a persistent brand profile."
```

- [ ] **Step 2: Add `install-cursor.sh` and `install-cursor.ps1` to the `files` array**

In `package.json`, the `files` field currently lists:
```json
"files": [
  ".claude/",
  "bin/",
  "docs/",
  "install.sh",
  "install.bat"
]
```

Update to:
```json
"files": [
  ".claude/",
  "bin/",
  "docs/",
  "install.sh",
  "install.bat",
  "install-cursor.sh",
  "install-cursor.ps1"
]
```

- [ ] **Step 3: Commit**

```bash
git add package.json
git commit -m "chore: update package description + include Cursor installers in npm files"
```

---

## Task 5: Rewrite `README.md`

**Files:**
- Modify: `README.md`

**Prerequisite:** Complete Task 7 (Blair's `brand.md`) first — Blair needs its own brand profile before it can run `/blair:audit` on its own README. If Task 7 is not yet done, do Task 7 Step 1 now, then return here.

- [ ] **Step 1: Run `/blair:audit` on the current README**

In a Claude Code session inside the `products/blair/` directory:
```
/blair:audit README.md
```

Save the scored output to `docs/compound-engine/readme-audit.md` for reference.

- [ ] **Step 2: Replace `README.md` with the new structure**

Overwrite `README.md` with:

```markdown
# Blair — AI CMO Agent

Most founders re-explain their brand to AI every session. Your ICP. Your voice. Your competitors. Every time. Blair fixes that.

Brief Blair once. It writes your brand profile and reads it automatically in every future session — in any AI IDE. No re-briefing. No re-explaining. It knows who you're targeting, what you sound like, and who you're competing against.

---

## See it in action

*Founder:* `"Define our positioning."`

*Blair:* `"One question — when a customer tells a colleague about you, what do they lead with: the problem you solved, or the feature they love?"`

*Founder:* `"The problem. They say they stopped losing track of client revisions."`

*Blair:*
```
Positioning statement:
For freelance designers billing $5k–$15k/month, Dispatch is the client management
tool that replaces the Notion + email + invoice patchwork — so revision hell stops
being the default.

Unlike HoneyBook (built for photographers) and Dubsado (a CRM in disguise),
Dispatch is built for how designers actually work.

Tier 1 message: "Your clients won't remember sending that. You will."
```

Three minutes. Two messages. Something you'd actually use.

---

## Three things that make it different

**It knows your brand.** Brief Blair once with 6 questions. Every future session reads that profile automatically — strategy, copy, campaigns, outbound, all of it.

**It gets better over time.** Every correction you make is logged. Every specialist reads that log before acting. Tell Blair your brand never uses the word "streamline" — it never uses it again, in any output, any session, going forward.

**It works in your IDE.** Claude Code, Cursor, and more. One command to install.

---

## What founders are saying

*This section updates as real outputs ship. [See live examples in GitHub Discussions.](https://github.com/thejaycampbell/blair/discussions)*

---

## Quick Start

**Claude Code — Mac/Linux:**
```bash
curl -fsSL https://raw.githubusercontent.com/thejaycampbell/blair/main/install.sh | bash
```

**Claude Code — Windows:**
```powershell
irm https://raw.githubusercontent.com/thejaycampbell/blair/main/install.ps1 | iex
```

**Cursor — Mac/Linux:**
```bash
curl -fsSL https://raw.githubusercontent.com/thejaycampbell/blair/main/install-cursor.sh | bash
```

**Cursor — Windows:**
```powershell
irm https://raw.githubusercontent.com/thejaycampbell/blair/main/install-cursor.ps1 | iex
```

**All IDEs — npx:**
```bash
npx blair-cmo              # Claude Code (default)
npx blair-cmo --ide cursor  # Cursor
```

Then run onboarding:
```
/blair:start
```

Blair asks 6 questions. Writes your brand profile. Ready.

---

## What Blair is / isn't

**Blair is for:** positioning, messaging, campaigns, copy, content calendars, competitive research, battle cards, cold outbound sequences, and performance attribution.

**Blair is not:** a CRM, a lead database, email verification, or a dialer. It helps you say the right things — your existing stack handles finding the people.

---

## What you can do with it

**Launching something**
`/blair:launch` — positioning angle, campaign architecture, launch-day copy, press release, journalist pitches. All in one run.

**Competitor shows up in a sales call**
`/blair:competitor HubSpot` — real weaknesses from G2 and Reddit, your advantages mapped against them, exact trap questions, one-line response to "why not just use them?"

**Homepage isn't converting**
`/blair:audit` — scored across 6 dimensions, specific line-by-line diagnosis. Say "fix it" and Blair rewrites directly to your project files.

**Need 90 days of content**
`/blair:calendar` — week-by-week plan with topics, hooks, CTAs, formats, and channels. Built around your ICP and what's working in your category.

**Fill your pipeline with outbound**
`/blair:cold-outbound VP of Sales at Series B SaaS` — 7-touch cold email + 5-touch LinkedIn DM sequence, optimized for reply rate. Logs to pipeline tracker automatically.

**Starting your week**
`/blair:weekly-brief` — reads everything Blair knows and tells you the three things to focus on this week. Proactive, not reactive.

---

## Slash Commands

**Setup**

| Command | What it does |
|---|---|
| `/blair:start` | Build your brand profile (run once) |
| `/blair:update` | Update specific fields without re-running onboarding |
| `/blair:status` | See what Blair knows and what's been done |
| `/blair:help` | Full command list |

**Strategy & Research**

| Command | What it does |
|---|---|
| `/blair:strategy` | Positioning, ICP, messaging, GTM plan |
| `/blair:research` | Competitive and market intelligence |
| `/blair:competitor` | Deep research + battle card for any competitor |
| `/blair:swot` | Marketing SWOT with 90-day priorities |
| `/blair:research-integrity` | Research with mandatory Competitor Fact Table + citations |

**Campaigns & Content**

| Command | What it does |
|---|---|
| `/blair:campaign` | Full campaign end-to-end |
| `/blair:launch` | Coordinated launch kit — strategy, copy, and PR |
| `/blair:calendar` | 30/60/90-day content calendar |
| `/blair:post` | Platform-native social post — fast |
| `/blair:repurpose` | Repurpose one asset across all channels |

**Copy & Assets**

| Command | What it does |
|---|---|
| `/blair:headline` | 10 headline variations for any surface |
| `/blair:email-sequence` | Full email sequence for any trigger |
| `/blair:review` | Scored copy review with line-by-line rewrites |
| `/blair:audit` | Full marketing audit — applies fixes directly to project files |
| `/blair:mockup` | HTML visual mockups — ads, email, landing pages, social |

**Revenue & Pipeline**

| Command | What it does |
|---|---|
| `/blair:pipeline-impact` | Attribution from CRM CSV export |
| `/blair:weekly-brief` | Monday CMO standup — what shipped, what's performing, what's next |

**Outbound**

| Command | What it does |
|---|---|
| `/blair:cold-outbound` | 7-touch cold email + 5-touch LinkedIn DM sequence |
| `/blair:sequence-from-list` | CSV → segmented sequences + import-ready files |
| `/blair:deliverability-checklist` | Pre-send domain check — BLOCK/WARN/NOTE scored output |
| `/blair:brief-agency` | Creative brief for agencies, freelancers, or internal teams |

---

## For agencies

```
/blair:start acme-corp     # onboard a client
/blair:switch acme-corp    # make them active
/blair:brands              # see all clients
```

Blair Pro for agencies — [join the waitlist](TALLY_URL_PLACEHOLDER).

---

## Under the hood

Blair is an agent bundle — no runtime, no server, no API keys beyond your IDE account. It's markdown files your IDE reads as agents and rules.

```
Claude Code:          Cursor:
.claude/              .cursor/rules/
├── agents/           ├── blair.mdc          ← always-on orchestrator
│   ├── blair.md      ├── blair-strategist.mdc
│   ├── blair-*.md    ├── blair-researcher.mdc
└── cmo/              ├── [16 more specialists]
    ├── brand.md      └── cmo/
    ├── campaigns.md      ├── brand.md
    └── insights.md       └── campaigns.md
```

Want to add a specialist or modify behavior? Edit the relevant file. Each agent is self-contained.

---

## Requirements

- An AI IDE: [Claude Code](https://claude.ai/code) or [Cursor](https://cursor.sh)
- Free tier on either covers most tasks

---

## Portability

Your brand profile and logs are plain markdown under `.claude/cmo/` or `.cursor/cmo/`. Copy them to any project. No lock-in.

**Versioned changes:** [CHANGELOG.md](CHANGELOG.md)

---

Built by [Jay Campbell](https://thejaycampbell.com). In the spirit of [Mason](https://github.com/thejaycampbell/mason).
```

- [ ] **Step 3: Run `/blair:review` on the new README**

In Claude Code:
```
/blair:review README.md
```

Apply any CRITICAL or HIGH suggestions before committing.

- [ ] **Step 4: Update the Tally placeholder once Task 10 is done**

After creating the Tally form in Task 10, replace `TALLY_URL_PLACEHOLDER` in the README with the real URL.

- [ ] **Step 5: Commit**

```bash
git add README.md
git commit -m "docs: rewrite README — pain-led, proof-first, multi-IDE quick start"
```

---

## Task 6: Build Blair's own `brand.md`

**Files:**
- Create: `.claude/cmo/brand.md` (generated by Blair, not hand-written)

- [ ] **Step 1: Run `/blair:start` in the Blair project directory**

Open the `products/blair/` directory in Claude Code and run:
```
/blair:start
```

Answer the 6 questions using Blair as the brand:

| Question | Answer |
|----------|--------|
| Company/product name | Blair |
| ICP | Solo founders and small teams (1–10 people) who use AI IDEs and need marketing output without a full-time CMO |
| Problem you solve | Founders re-explain their brand to AI every single session. Blair eliminates that with a persistent brand profile every marketing task reads automatically. |
| Top 3 competitors | ChatGPT (generic, no memory), Jasper (expensive, no strategy layer), custom GPTs (fragile, don't compound) |
| Brand voice | Direct, specific, no fluff. Like a senior marketer who respects your time. |
| Current primary goal | GitHub stars and community adoption — become the default AI IDE marketing plugin in 90 days |

- [ ] **Step 2: Verify `.claude/cmo/brand.md` was created**

```bash
ls .claude/cmo/brand.md
head -20 .claude/cmo/brand.md
```

Expected: file exists with brand profile content populated.

- [ ] **Step 3: Verify `.gitignore` covers it**

```bash
grep "cmo/brand.md" .gitignore
```

If not present, add it:
```bash
echo ".claude/cmo/brand.md" >> .gitignore
git add .gitignore
git commit -m "chore: gitignore Blair's own brand.md"
```

---

## Task 7: 12-week publishing schedule

**Files:**
- Create: `docs/compound-engine/week-schedule.md`

- [ ] **Step 1: Create the directory**

```bash
mkdir -p docs/compound-engine/outputs
```

- [ ] **Step 2: Write `docs/compound-engine/week-schedule.md`**

```markdown
# Blair Compound Engine — 12-Week Publishing Schedule

**Cadence:** Every Monday run the command. Every Tuesday review and post (15 min). Every Wednesday reply to comments (15 min).

**Where outputs live:** Save raw output to `docs/compound-engine/outputs/week-N.md` before editing.

## Schedule

| Week | Start | Command | Post Title | Status | Link |
|------|-------|---------|-----------|--------|------|
| 1  | 2026-04-27 | `/blair:audit` | "I audited Blair's own marketing. Here's the score." | pending | |
| 2  | 2026-05-04 | `/blair:competitor` | "Blair researched its own competitors. Here's the battle card." | pending | |
| 3  | 2026-05-11 | `/blair:calendar` | "Blair built its own 30-day content plan. Here it is." | pending | |
| 4  | 2026-05-18 | `/blair:cold-outbound` | "Blair wrote its own outreach to Cursor power users." | pending | |
| 5  | 2026-05-25 | `/blair:strategy` | "Blair's positioning statement — written by Blair." | pending | |
| 6  | 2026-06-01 | `/blair:headline` | "10 headlines for Blair's README — vote for your favorite." | pending | |
| 7  | 2026-06-08 | `/blair:email-sequence` | "Blair wrote its own onboarding sequence for new installs." | pending | |
| 8  | 2026-06-15 | `/blair:swot` | "Blair ran a SWOT on itself. Brutal and honest." | pending | |
| 9  | 2026-06-22 | `/blair:launch` | "Blair planned its own Cursor marketplace launch." | pending | |
| 10 | 2026-06-29 | `/blair:review` | "Blair reviewed its own README copy. Line by line." | pending | |
| 11 | 2026-07-06 | `/blair:repurpose` | "Blair repurposed week 1's audit across 5 channels." | pending | |
| 12 | 2026-07-13 | `/blair:weekly-brief` | "12 weeks of Blair running itself. What compounded." | pending | |

## Weekly Checklist

- [ ] Run the command in the Blair project directory
- [ ] Save raw output to `docs/compound-engine/outputs/week-N.md`
- [ ] Edit for 15 min max — keep it real, fix obvious errors only
- [ ] Post to GitHub Discussions under "Blair Output" category
- [ ] Cross-post to LinkedIn (paste Discussion URL)
- [ ] Cross-post to X as a thread
- [ ] Update Status + Link columns above

## README Promotion Criteria

After week 12: the 3 posts with the most GitHub Discussion reactions + comments get promoted to the README social proof block.
```

- [ ] **Step 3: Commit**

```bash
git add docs/compound-engine/
git commit -m "docs(compound-engine): 12-week Blair-on-Blair publishing schedule"
```

---

## Task 8: Outreach DM template

**Files:**
- Create: `docs/compound-engine/outreach-dm.md`

- [ ] **Step 1: Write `docs/compound-engine/outreach-dm.md`**

```markdown
# Blair Founder Outreach — DM Template

**Goal:** 15 DMs. 10 founders who post their Blair output publicly.
**Timeline:** Wave 1 (8 DMs) on sprint Day 3. Wave 2 (7 DMs) at day 10.

## Target Profile

Solo founders or small-team builders who:
- Post about building with AI IDEs (Cursor, Claude Code)
- Have 500–10,000 followers (smaller = faster to respond)
- Have a real product they're actively marketing

**Communities:** Cursor subreddit, Claude Discord, Indie Hackers, X/Twitter AI builder circles.

---

## The DM

> Hey [Name] —
>
> Saw your post about [specific thing they built or shared]. Good stuff.
>
> I built Blair — an AI CMO agent that installs into Claude Code or Cursor. Brief it once on your brand. Every marketing ask after that gets a brand-specific answer instead of a generic one.
>
> One ask: run it on your brand for 10 minutes. Post what you got — good, bad, or ugly.
>
> Install: `npx blair-cmo` (Claude Code) or `npx blair-cmo --ide cursor` (Cursor)
> Docs: github.com/thejaycampbell/blair
>
> If the output is useful, keep it. If not, you've spent 10 minutes and you owe me nothing.
>
> — Jay

---

## Tracker

| # | Name | Platform | Sent | Replied | Posted | Output link |
|---|------|----------|------|---------|--------|-------------|
| 1 | | | | | | |
| 2 | | | | | | |
| 3 | | | | | | |
| 4 | | | | | | |
| 5 | | | | | | |
| 6 | | | | | | |
| 7 | | | | | | |
| 8 | | | | | | |
| 9 | | | | | | |
| 10 | | | | | | |
| 11 | | | | | | |
| 12 | | | | | | |
| 13 | | | | | | |
| 14 | | | | | | |
| 15 | | | | | | |

## What to do when someone posts

1. Reply publicly: "This is great — adding to the Blair Discussions thread."
2. Post their output to GitHub Discussions under "Blair Output" category (with their permission)
3. If outstanding: add to README social proof block (ask permission first)
```

- [ ] **Step 2: Commit**

```bash
git add docs/compound-engine/outreach-dm.md
git commit -m "docs(compound-engine): 15-founder outreach DM template and tracker"
```

---

## Task 9: Blair Pro waitlist

**Files:**
- Create: `docs/compound-engine/blair-pro-waitlist.md`
- Modify: `README.md` (replace `TALLY_URL_PLACEHOLDER`)

- [ ] **Step 1: Create a Tally form**

Go to [tally.so](https://tally.so) (free). Create a new form:

- Title: `Blair Pro — Agency Waitlist`
- Field 1: Name (short text, required)
- Field 2: Email (email, required)
- Field 3: "How many brands do you manage?" (multiple choice: 1–5 / 6–20 / 20+)
- On submit: redirect to `https://github.com/thejaycampbell/blair`

Copy the published form URL (format: `https://tally.so/r/XXXXX`).

- [ ] **Step 2: Write `docs/compound-engine/blair-pro-waitlist.md`**

```markdown
# Blair Pro — Waitlist

## Planned scope (not final, subject to demand)

- Multi-brand agency dashboard
- Team permissions (multiple users per brand)
- White-label brand profiles
- Priority support channel

## Current status

Waitlist only. No code written. Revisit at 90-day mark when demand is clear.

## Tally form

URL: [PASTE ACTUAL URL HERE after creating form]

## Signup tracking

| Date | Cumulative signups |
|------|-------------------|
| 2026-04-20 (launch) | 0 |

Update monthly.
```

- [ ] **Step 3: Update the Tally URL in `README.md`**

Find in `README.md`:
```markdown
Blair Pro for agencies — [join the waitlist](TALLY_URL_PLACEHOLDER).
```

Replace `TALLY_URL_PLACEHOLDER` with the actual Tally URL from Step 1.

- [ ] **Step 4: Commit**

```bash
git add README.md docs/compound-engine/blair-pro-waitlist.md
git commit -m "feat: Blair Pro agency waitlist — Tally form + README link"
```

---

## Task 10: Enable GitHub Discussions

This task is GitHub UI only — no files to commit.

- [ ] **Step 1: Enable Discussions**

`https://github.com/thejaycampbell/blair` → Settings → Features → check "Discussions" → Save.

- [ ] **Step 2: Create "Blair Output" category**

Discussions → Manage categories → New category:
- Name: `Blair Output`
- Description: `Real outputs from running Blair on real brands. Browse for inspiration or post your own.`
- Format: Open-ended discussion

- [ ] **Step 3: Pin a welcome post**

Create first Discussion in "Blair Output" category:

Title: `What is this category?`

Body:
```
Every week Blair runs one of its own commands on itself and the raw output ships here.

This is proof, not polish. Real brief in. Real output out.

If you've run Blair on your brand, post it here too — good, bad, or in between.
```

- [ ] **Step 4: Verify the Discussions URL**

Confirm `https://github.com/thejaycampbell/blair/discussions` is live. This URL is already referenced in the README social proof block.

---

## Task 11: Final integration check

- [ ] **Step 1: End-to-end Claude Code install**

```bash
mkdir -p /tmp/e2e-cc && touch /tmp/e2e-cc/.gitignore
echo "y" | node bin/install.js /tmp/e2e-cc
ls /tmp/e2e-cc/.claude/agents/ | grep blair | wc -l
ls /tmp/e2e-cc/.claude/skills/ | grep blair | wc -l
```

Expected: agents > 10, skills > 10.

- [ ] **Step 2: End-to-end Cursor install via `--ide` flag**

```bash
mkdir -p /tmp/e2e-cursor && touch /tmp/e2e-cursor/.gitignore
echo "y" | node bin/install.js --ide cursor /tmp/e2e-cursor
ls /tmp/e2e-cursor/.cursor/rules/ | grep blair | wc -l
grep "alwaysApply: true" /tmp/e2e-cursor/.cursor/rules/blair.mdc
```

Expected: rules > 10, `alwaysApply: true` found in `blair.mdc`.

- [ ] **Step 3: End-to-end via `install-cursor.sh`**

```bash
mkdir -p /tmp/e2e-sh && touch /tmp/e2e-sh/.gitignore
bash install-cursor.sh /tmp/e2e-sh <<< "y"
ls /tmp/e2e-sh/.cursor/rules/ | wc -l
```

Expected: count > 10.

- [ ] **Step 4: Verify README renders correctly**

Push to main and check `https://github.com/thejaycampbell/blair`:
- Hero pain statement is first line above the fold
- Positioning statement example appears before any command lists
- Multi-IDE quick start shows both Claude Code and Cursor commands
- "What founders are saying" placeholder block links to Discussions
- Blair Pro waitlist link resolves to a real Tally form (not `TALLY_URL_PLACEHOLDER`)

- [ ] **Step 5: Push everything**

```bash
git status
git push origin main
```

---

## Self-Review

**Spec coverage:**

| Spec requirement | Task |
|-----------------|------|
| `--ide` flag on `npx blair-cmo` | Task 1 |
| Cursor adapter (`.mdc` translation) | Task 2 |
| `install-cursor.sh` | Task 3 |
| `install-cursor.ps1` | Task 3 |
| `package.json` multi-IDE update | Task 4 |
| README rewrite (pain → proof → properties → install) | Task 5 |
| Blair's own `brand.md` via `/blair:start` | Task 6 |
| 12-week publishing schedule | Task 7 |
| 15-founder outreach DM template | Task 8 |
| Blair Pro waitlist | Task 9 |
| GitHub Discussions setup | Task 10 |
| End-to-end integration test | Task 11 |

All spec requirements covered. No gaps.

**Placeholder scan:** One intentional placeholder — `TALLY_URL_PLACEHOLDER` in `README.md`. This requires a manual human step (creating the Tally form) and is called out explicitly in Task 9 Step 1 and Task 5 Step 4.

**Type/name consistency:** No shared function calls across tasks. Each task is self-contained. `install` function exported from `cursor-adapter.js` matches the `require('./cursor-adapter').install(...)` call in `install.js` — consistent.
