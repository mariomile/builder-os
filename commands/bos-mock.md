---
name: bos-mock
description: "Before/after page of a change to an existing screen: usable, reviewed by someone who did not draw it, and one yes or no before any code"
disable-model-invocation: true
---

**Resources:** The installation root is the parent of this loaded `commands/` directory (or the hook’s installation-root line). Resolve `skills/`, `references/` and `scripts/` there; project artifacts belong in the working project.

**Inline:** the page and its question run in this conversation, because the person answers here. Load `ux-architecture` and follow its `references/before-after.md`.

## Steps

1. **Check that a page is what the request needs**, per the table under "When it applies": a bug fix is fixed, a wording change is shown in the answer, a new product or a full restyle goes to `ux-architecture` (direction).
2. **Choose the mode.** Standalone unless the active initiative is in phase 4 and this change is its work: then phase 3 must have passed, been overridden or be `covered`, and the page goes in the initiative's `design/` folder. A standalone run creates no `.builderos/`.
3. **Resolve capabilities** per `references/capability-map.md`: `repo.read`, `ui.capture`, `ui.render`, `subagent.dispatch`.
4. **Run the Procedure**, steps 1 to 6, with the person's request verbatim. For the fresh review resolve `subagent.dispatch`: a generic agent, on Claude Code in the foreground (`run_in_background: false`), and await completion before the question; without one, run it inline and tell the person.
5. **Verify** `## MOCK DECIDED` against the files: the page and the inventory exist, and the person's answer is recorded. In phase 4, run gate 4 when the rest of the spec is ready; this command records no phase.

## Arguments

- `[change]` — What should look or behave differently, in the person's words, with the screen or a screenshot. With no argument, ask which screen and what bothers them about it.
- `[--out path]` — Where a standalone page goes. Defaults to `design/mocks/{change}/`.

## Notes

A yes approves the page. It authorizes building only when the request already asked for the build; otherwise offer it as the next step.
