# Before and After

For a screen that already exists. The person decides by looking and clicking, before any code: one page holds today's screen next to the changed one, a reviewer who did not draw it checks it, and one question closes it. An approved page becomes the **reference** the build is compared with.

**Mode.** Standalone (`/bos-mock` where the host has commands) takes the change in the person's words and writes to the folder they name, otherwise `design/mocks/{change}/` in the project; it creates no lifecycle state. In the lifecycle it runs inside phase 4, from step 2 of [design direction](design-direction.md), in the initiative's `design/` folder: on the change and build tracks the page is the one version gate 4.9 asks for; on the feature track each layout version is an After against the same Before, one page per version. Both per [operating modes](../../../references/operating-modes.md).

**When it applies.** A screen, component, icon or interaction that exists will look or behave differently.

| Request | What to do |
|---|---|
| A pure bug fix: a misalignment, a broken state | Fix it and say so, no page |
| Only words change: a label, a message | Show the old and new text in the answer, no page |
| What the product does is still open | Settle it first per `pressure-testing`, then draw |
| A new product, or a restyle of the whole product | [Design direction](design-direction.md): at least three versions |

The project's design system and the person's own words win over anything here.

## Procedure

1. **Look at today.** Read the code of the screen and its real captures on every platform it ships on, the tokens, the icon set, `TECH.md` → Design system and past feedback on looks. See how two or three strong products solve the same screen. Write the **inventory**, a file beside the page: every action, label, state and setting on the screen today. Where the real screen is out of reach, ask for a screenshot: a Before drawn from memory misleads the decision. Done when the inventory covers the whole screen and one sentence says what is wrong with it.
2. **Draw the page** per [the page](#the-page): one self-contained HTML file, `before-after.html` (`{letter}-v{n}.html` for a layout version), with its source in files a later session can find when assets are inlined. Draw the one design you recommend; a second only when the person asked for options, the track calls for two, or the choice is truly taste. Done when every line of the inventory is in the After or named under it as moved or removed.
3. **Check it yourself.** Open it and look at whole screens, edges included: wide and phone width, light and dark, each interaction after a click. Confirm no script errors, no sideways overflow, every icon present (a missing one draws nothing and raises no error), edges and columns aligned by measuring them, and hit areas per the [interface details](interface-details.md). Then criticise it as the person would: empty bands, crowding, weak hierarchy, a shape that exists nowhere else in the product, the [generator's defaults](direction-method.md#defaults-to-steer-away-from). Without a browser, say which of these nobody checked. Done when every state was looked at in the final version, not an earlier one.
4. **Get a fresh review, one round.** Give the page to an agent that did not draw it, wait for its report, and send it the [reviewer's brief](#the-reviewers-brief). Fix every point you agree with, once, then repeat step 3 on what changed; keep a reason for each point you reject. Without delegation, do this pass yourself from the captures and tell the person no second reviewer saw it. Done when every point is fixed or has its reason.
5. **Ask once.** Show the page through `ui.render` where it resolved, visible to the person only, otherwise give the file's path. One question that names the change, using the host's choice prompt where there is one:
   - **A. Yes, as on the page** (recommended): what gets built, and where.
   - **B. Yes, except one part**: only when one piece is truly separable, such as a new icon.
   - **C. No, change something**: they say what, and the same page is updated.

   Beside it, at most three sentences: what to try, and what they would regret not knowing (an extra tap, a removed label, who is affected). The page describes the design; the message does not repeat it. Until the answer comes, only work that holds whatever the answer goes on, and no code for the look. Done when the person answered; a clear yes in words counts.
6. **Act on the answer.** Changes asked: redo that part on the same page, say what changed, leave the rest alone, and look for the same flaw elsewhere on it. A yes is recorded, with the page, the date, the person's words and any exception: in the lifecycle under `## Visual direction` per [recording it](#recording-it), standalone in `decision.md` beside the page. A preference that will apply again (a shape they dislike, a rule for colours) goes where the project keeps its design rules. Done when the answer is in a file.

When building is authorized, build to the page, then put captures of the real product, light and dark, next to the After and tell the person every place the product had to differ and why (gate 5.9 in the lifecycle).

## The Page

- **Before is real.** Today's screen redrawn faithfully, flaws included, or its real capture cropped to the product's window: tabs, notes and names at the edges are private. Same content, size and state on both sides, so the only difference is the change.
- **After is usable.** Hover, click, open, close, type, switch. It starts mid-use, and one line says what to try. Every control does what its label says and ends in a visible state with a way back.
- **Real parts.** The product's own tokens, font, icons, radii and shapes, copied from the code; its own text in full, taken from its files rather than retyped.
- **Every platform, light and dark** where the product has them. Side by side when they fit, a two-way switch when the screen is wide.
- **Awkward cases drawn.** From empty, long text, many items, error, selected, disabled and the densest realistic case, those the change touches.
- **Invented data for people's content.** Believable names and text, never real ones, with one small line that says so.
- **Nothing lost.** Under each screen: what moved, where it went, what now costs an extra step.
- **Promises kept.** Everything the After shows is true with the code and data that exist today; where something must be built first, the page says so.
- **Short words.** The title states the change; each screen gets one or two plain sentences on what changes for the user, in the person's language. The product's labels stay in the product's language.
- **What you decided, last.** The page ends with the behaviors you chose yourself (defaults, name clashes, what happens to existing users), so a yes covers them too.

## The Reviewer's Brief

Pass the page, its captures, the inventory, the design rules, the code or captures of today's screen and the original request. Leave out your reasoning and your opinion of the design.

> You did not design this. Open it, use every control, and look at each platform in light and dark. Report, most serious first: (1) where Before differs from the real product; (2) actions, states or information lost in After, controls that do not do what they say, and promises today's code or data cannot keep; (3) behavior that could lose data or surprise the user; (4) breaks of the design rules, misalignments, contrast, small targets; (5) words a user would not understand; (6) awkward cases missing. For each: where, why it matters, the fix. Say what you could not check.

## Recording It

Change and build tracks, in `SPEC.md` → Design → `## Visual direction`, read by gate 4.9:

```markdown
| Version | Axis and direction | File | Verdict |
|---------|--------------------|------|---------|
| A | after: filters move into the table header, one row of controls instead of two | design/before-after.html | chosen |

**Chosen:** A, design/before-after.html
**Chosen by:** Dana, "yes, as on the page" 2026-10-20
**Why:** the table is what operators open the page for
**Design kit:** inherited: Acme UI
**Tokens:**
| Token group | Values |
|-------------|--------|
| Spacing | inherited; header controls use the 8 step |
```

The tokens list what the After uses, existing ones by name. The feature track uses the full table of the [design template](design-template.md), references and `Avoids` included.

## Capabilities

| Capability | Used for | Floor if absent |
|-----------|----------|-----------------|
| `repo.read` | The real screen, tokens, icons and text | Ask for a screenshot and the text; mark the inventory unverified |
| `ui.capture` | Today's screen, the self-check, the built product beside the After | The person's screenshots; say what nobody checked |
| `ui.render` | Showing the page where the person already is | The self-contained file and its path |
| `subagent.dispatch` | The fresh review | The same pass inline, and the person is told |
| `files.write` | The page, the inventory, the decision | A text before/after table in chat, standalone only |

## Output Contract

`## MOCK DECIDED` once the person answered, with the page, the inventory, what the review changed, the points rejected with their reasons, the answer in the person's words and where it is recorded. Before the answer the report ends on the question, without the marker.
