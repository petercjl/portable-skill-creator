# Text and HTML plan

Load this reference once the business flow and corresponding strategies are drafted. The layout draws on `skill-flow-explainer` v0.1.1. Translate its vertical flow and one-to-one strategy mapping to a proposal. Evidence can be a user requirement, a traceable reference, verified capability, or an explicitly marked suggestion. A plan makes no claim that the proposed Skill has run. The renderer is bundled here and has no external Skill dependency.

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

From the current Agent, resolve Node.js 22+ and the current Skill's local path. Run:

```text
node <Skill directory>/scripts/render-plan.mjs <plan.json> <new-plan.html>
```

The command writes standalone HTML to a new path and returns the corresponding Markdown on stdout. It refuses invalid input or an existing output path. Deliver the Markdown in the response and link the actual HTML. If rendering fails, fix the proposal or report the precise blocker before treating the planning deliverable as complete.

Check that the page opens locally, preserves ordered titles and each paired strategy, shows open decisions and the revision, and remains readable at a narrow width. User-supplied content is rendered as text. Both views show the same revision and status. Keep planning outputs local unless the user authorizes sharing. Feedback that changes the plan requires a new revision of both views, followed by confirmation.
