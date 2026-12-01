# Build Plan Template

The output contract for phase 5. Copy the headings, bold field labels and tables exactly; the gate script parses them. Two files: `PLAN.md` is the plan, read before every slice and kept under its cap (gate E.3); `LOG.md` is what the build recorded, appended as it happens and read when something is looked up. Gate 5 reads both. On the change track the plan is `CHANGE.md` → Plan.

`.builderos/initiatives/{initiative}/PLAN.md`:

```markdown
# Build — {feature}

## Plan
**In plain words:** {what gets built, in what order, what the owner can try after each slice, the riskiest step; no jargon}
**Accepted:** {who} · {ISO timestamp with Z or an offset, before the first code change}
**Branch:** {the branch the build happens on, and the pull request once open}

## Seams
| Module | New or changed | Interface | Hides | Tests at | In plain words |
| {name} | new / changed | {what callers ask, what it promises, how it fails} | {what stays inside} | {the seam the tests cross} | {one line a non-engineer follows} |

## Test baseline
**Run:** {project-relative evidence/runs/*.json captured before any change}
{passing, failing, duration}

## Pre-existing failures
| Test | Since |
| {name exactly as the baseline log prints it} | {before this initiative; TECH.md → Known failing, or the commit} |
{only when the baseline was red; omit otherwise}

## Slices
| # | Slice | Files | Acceptance criteria | Blocks on | Status |
| 1 | {end-to-end description} | {files created or changed} | 1, 4 | none | done |

**Critical path:** {the longest blocking chain, and its length}
**Tickets:** {the folder or tracker the accepted slices were published to, one ticket per slice; or "not published"}

## Risks
| Risk | Mitigation |
| {what can break, the riskiest step, the limit that applies} | {how the plan handles it} |

## Rejected alternatives
| Alternative | Why not |

## Acceptance criteria to tests
| # | Criterion | Test | Result |
| 1 | {from SPEC.md} | {literal or backticked test file path, optionally followed by the test name} | pass |
| 2 | {a criterion a break would not damage} | by hand: {screenshot or video file, or its https link} | pass |

```

`.builderos/initiatives/{initiative}/LOG.md`:

```markdown
# Build log — {feature}

## Test output
**Run:** {project-relative evidence/runs/*.json from the final run}
**Mapped run:** {only when the baseline was red: a captured run of the mapped tests alone, exiting 0}
{captured runner output; command, exit status and log are resolved from the record}

## Instrumentation
| Event | Triggered by | Arrived | Properties verified | Evidence |
| {event} | {action} | yes | {list} | `[tag]` |

## Eval results
**Run:** {project-relative captured eval run JSON}
**Results:** {project-relative JSON array of unique {id, pass: boolean} entries covering the dataset}
{only for model-output specs: dataset/result hashes bound in the run, pass rate, must-pass results, prompt/model versions and rubric}

## Interface review
**Widths:** {the widest and the narrowest the ICP uses, in pixels: 1280 and 390}
| State | Screenshot or route | Matches the chosen direction |
| empty | {images at both widths, project- or initiative-relative, or the route to open} | yes / no, {what differs} |
| loading | {} | {} |
| partial | {} | {} |
| error | {} | {} |
| success | {} | {} |
| permission | {or "not applicable, {why}" when the flow has no such state} | {} |
**Messages received:** {when SPEC.md → Design → Messages has rows: each message sent by the built product to a test inbox or phone, with its capture file; omit otherwise}
{A "no" is fixed, or recorded in SPEC.md → Design as a deviation and then yes. The change track reviews empty and error at one width. Without an interface: **Interface review:** not applicable, {reason}}

## Craft critique
**Run by:** {a separate agent given only SPEC.md → Design, the voice adjectives, the captures and the reference screens; or a person who did not build it}
| Aspect | Finding | What happened |
| Hierarchy | {what draws the eye first, and whether it should; or "none found"} | {fixed, or recorded in SPEC.md → Design} |
| Spacing rhythm | {} | {} |
| Typography | {} | {} |
| Copy against the voice | {} | {} |
| Focus states | {} | {} |
| Motion and reduced motion | {} | {} |
| Interaction states | {hover, pressed, focus-visible, disabled, loading on every control; feedback within 100 ms; per interface-details.md} | {} |
| Next to the references | {per reference screen, where the built screen falls short on the detail it was chosen for} | {} |

## Demo
**Test:** {the end-to-end test that walks the flow, a project-relative path}
**Run:** {project-relative evidence/runs/e2e-demo-*.json from run-check: the run that was filmed, exiting 0}
**Recorded by:** {only on the floor: the person who recorded the screen}
| Flow | Recording | Shows |
| {primary flow, as named in SPEC.md → Design} | {the https link where the person opens it (pull request, artifact); a local copy only under the git-ignored .builderos/media/{initiative}/} | {the steps and the outcome a viewer sees, with the length} |
| First day | {product track} | {} |
{With step screenshots instead of a video: the files in order, and why no video. Without an interface: **Demo:** not applicable, {reason}. Per feature-demo}

## Security review
**Run by:** {a separate agent given the diff, the spec's threat model and TECH.md; or a person who did not build it}
| Area | Finding | What happened |
| Access control | {every endpoint that takes an id checks the owner; or "none found"} | {fixed, or recorded with the reason} |
| Input handling | {} | {} |
| Secrets and configuration | {} | {} |
| Abuse limits | {} | {} |
| Data exposure | {errors, logs and responses carrying personal data or internals} | {} |
{Skipped when the spec's threat model is not applicable}

## Performance
| Measure | Budget | Measured | Within budget | Evidence |
| {primary action, p95} | {from the spec's quality bar} | {number} | yes | {evidence/runs/*.json from run-check, or a data tag} |
| {largest contentful paint at the narrowest width; with an interface} | {2.5 s} | {} | {} | {} |
{Skipped when the spec's quality bar says performance does not apply}

## Reports
### {slice number and name}
**Did:** {what now works, in the person's words: no gate numbers, no module names}
**How:** {one line a non-engineer follows; each choice made alone as "Decided: X, because Y"}
**Try:** {the preview URL, a screenshot file, or the `Run` command and where to click}
**Seen:** {a screenshot or 30-second video of it working in the running app, or the pull request carrying it; "nothing to see: {why}" for a migration or a refactor}
**Next:** {the slice that follows, and what the person will be able to open after it}
**Need from you:** {a decision, an account, a look; "nothing" when nothing}

{Gate 5.18: one report per slice marked done in PLAN.md → Slices, sent to the person when the slice closes and kept here. A slice with nothing to open (a migration, a refactor) shows the test run or the screen it leaves unchanged.}

## Tried
**Link:** {the preview URL, or the `Run` command from TECH.md → Verify}
**Tried by:** {the person who will accept the work, and the date; never the agent}
| What they tried | What they found | What happened |
|---|---|---|
| {the primary flow; the first day on a new product; the edge this build touched} | {what they said, in their words} | {fixed, or recorded in SPEC.md → Design with why} |

{Gate 5.17. Skipped with the interface review when there is no interface. Production itself is in TECH.md → Environments (gate 5.16, `release-ops` (production)).}

## Scope check
| Out-of-scope item (phase 4) | Built? | Note |

## Review findings
| Finding | Axis | Severity | Resolution |
{Important findings all resolved; at most five nits, the rest as a count}

## Deviations from spec
{anything built differently, with the reason and whether the spec was amended; deviations from the plan are recorded in the plan itself}

## Retro
**Environment:** {what slowed or misled the agent during the build, and the pointer, check or convention changed for it, per `retro`}
```
