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
