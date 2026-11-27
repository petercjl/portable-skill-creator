# Text and HTML plan

Load this reference once the business flow and corresponding strategies are drafted. The HTML uses `skill-flow-explainer`'s original template and interactive controls. Evidence can be a user requirement, a traceable reference, verified capability, or an explicitly marked suggestion. A plan makes no claim that the proposed Skill has run.

## Build one plan revision

Create a new local planning directory outside the target Skill and write a UTF-8 `plan.json`. Keep earlier revisions available for comparison. Use these keys:

| Key | Content |
| --- | --- |
| `language` | `zh-CN` or `en` for standard labels. For other languages, include localized `labels` overriding the standard labels used by the renderer. |
| `title`, `summary` | Skill name and the problem the plan addresses |
| `revision`, `status` | Positive integer revision, `READY` or `BLOCKED` |
| `input`, `output` | Overall user input and deliverable |
| `steps` | Ordered nonempty array. Each entry has `name`, `input`, `work`, `handoff`, `method`, `evidence`, `decision`, `exception`, and `acceptance` as nonempty strings. Steps without a relevant branch or decision can describe that briefly. |
| `openDecisions` | Array of user decisions, assumptions or unresolved information. Use an empty array when there are none. |
| `scope`, `verification` | Implementation scope and validation plan, each a string |

Use the same step numbers and names in both views. Explain a branch's trigger and where it returns when relevant. Write short enough paragraphs to compare the steps comfortably.

## Render and show the plan

Resolve the exact logical name `skill-flow-explainer` through the current host catalog or configured Skill roots. Read its complete current `SKILL.md` and resolve `assets/report.html` relative to it. Use the report template from v0.1.1 or a compatible revision with the same report-data slot and viewer contract. The handoff is the local template path and the planner's own proposal JSON. This branch reuses the visualization asset at runtime. It performs no reverse analysis or source snapshot of the target Skill.

Resolve Node.js 22+ and run:

```text
node <Skill directory>/scripts/render-plan.mjs <plan.json> <new-plan.html> <skill-flow-explainer directory>/assets/report.html
```

The command injects the plan into the original report template, retaining its layout, search, type filter, and expandable evidence. Planning labels describe the proposal and the evidence supplied for each step. It writes standalone HTML to a new path and returns corresponding Markdown on stdout. If the exact dependency or its template is unavailable, report `DEPENDENCY_MISSING`; if the viewer contract has changed, report `INCOMPATIBLE_TEMPLATE`. Resume this step with the verified template after resolving the blocker. The command also refuses invalid input or an existing output path. Return to Planning and Confirmation with both views and link the HTML.

Check that the page opens locally, preserves ordered titles and each paired strategy, shows open decisions and the revision, and remains readable at a narrow width. User-supplied content is rendered as text. Both views show the same revision and status. Keep planning outputs local unless the user authorizes sharing. Feedback that changes the plan requires a new revision of both views, followed by confirmation.

## Deliver and maintain the planning ledger

After the Skill implementation and its relevant verification are complete, make its user-facing plan describe the behavior actually delivered. Resolve open decisions and preserve material limitations in the appropriate steps. The review file can begin with a confirmed revision higher than 1. For an existing Skill with no trustworthy prior plan, create a baseline from verified current behavior and mark it as such. Give every subsequent implemented change the next revision. A small authorized edit may use a one-line description instead of a new review round, but still updates the delivered plan and history.

Link `planning/index.html` from the target `SKILL.md`. Place the confirmed current plan and a short change record in local staging before syncing. The change record has `date` (`YYYY-MM-DD`), `change`, `reason`, `validation`, and optional `skillVersion` when the target has a known version. Include specific checks actually run and any relevant limitation. Save the staged plan as `READY` with an empty `openDecisions`; the sync command marks the released view `DELIVERED`. Use the template and version from the current resolved `skill-flow-explainer`, after verifying compatibility.

```text
node <creator Skill>/scripts/sync-plan.mjs <target Skill> <confirmed-plan.json> <change.json> <original report.html> <template version>
```

The target owns `planning/index.html`, `planning/plan.json`, `planning/render-plan.mjs`, `planning/history/`, and `planning/receipt.json`. The tool checks ownership and hashes before replacing the current view, keeps the previous delivered source in `history/revision-N.json`, and adds the new change to the visible history. Use a new staged plan for each revision. On an unexpected existing file or integrity failure, preserve it and resolve the conflict before retrying. The first delivery has an empty history directory until a second revision is delivered. The current HTML already displays the first revision's record.

Regenerate to a new file with the copied `planning/render-plan.mjs`, the delivered `planning/plan.json`, and the same original template path passed to the review renderer. The recorded template version and SHA-256 identify the required template. A recipient needs no network or template installation to read the finished HTML; regeneration requires the matching local template. To adopt newer template bytes, deliver a new revision and record the reason.

Before delivery or publication, inspect the actual bundle to verify it includes the HTML, plan JSON, renderer, receipt and existing history snapshots. Open the packaged HTML offline and verify the current plan and change summaries, regenerate to a fresh path, and compare it to the delivered HTML. Keep publishable business methods and concise history with the Skill. Remove real account details, private paths, user conversations, live run files and secret values from all planning source, rendered output and historical snapshots. Keep evaluation evidence in its authorized storage.
