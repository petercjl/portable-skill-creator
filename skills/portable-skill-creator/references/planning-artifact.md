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
| `knowledgeDesign` | For new or changed Skills, record `mode` (`hybrid` or `knowledge-compiled`), `profile` (`shareable`, `internal`, `platform`, or `local`), `wikiAccess` (`not-requested` or `user-authorized`), `entry` (relative path to `references/index.md` or a query), and `strategyFiles` (nonempty list of Markdown strategy files under `references/topics/`). Use lowercase ASCII file slugs and relative paths. Explain when each business node loads its route in the step strategy. Previously delivered plans remain readable. |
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

After the user confirms the displayed revision and implementation and verification are complete, make the delivered plan describe the behavior actually shipped. Resolve open decisions and preserve material limitations in the appropriate steps. The review file can begin with a confirmed revision higher than 1. For an existing Skill with no prior ledger, establish a baseline from verified current behavior. Give every subsequent implemented change the next revision. Small edits use the same confirmation round with a concise review plan.

Link `planning/index.html` from the target `SKILL.md` as the one delivered planning ledger. Place the confirmed current plan and a short change record in local staging before syncing. On actual user confirmation, record `approval: {revision, planSha256}` for the exact reviewed JSON bytes, then keep that staged JSON byte-for-byte through delivery. Resolve any open decisions in the revised review plan before confirmation. The change record also has `date` (`YYYY-MM-DD`), `change`, `reason`, `validation`, and optional `skillVersion` when the target has a known version. Use `kind: "created"` for first creation, `"baseline"` for the first ledger of an already existing Skill, or `"updated"` for later changes. Include specific checks actually run and any relevant limitation. The sync command checks the approval revision and hash against the `READY` plan and marks the delivered view `DELIVERED`. Use the template and version from the current resolved `skill-flow-explainer`, after verifying compatibility.

```text
node <creator Skill>/scripts/sync-plan.mjs <target Skill> <confirmed-plan.json> <change.json> <original report.html> <template version>
```

The target owns one user-facing ledger, `planning/index.html`. Refresh that same file on each delivery and place creation, baseline and update summaries in its dedicated **History** section. The supporting files are `planning/plan.json`, `planning/render-plan.mjs`, `planning/history/`, and `planning/receipt.json`. Only the current HTML is delivered as the ledger. The earlier `history/revision-N.json` files are recovery snapshots, with no independent HTML pages or entry points. The tool checks ownership, approval and hashes before replacing the current view. On an unexpected existing file or integrity failure, preserve it and resolve the conflict before retrying.

Regenerate to a new file with the copied `planning/render-plan.mjs`, the delivered `planning/plan.json`, and the same original template path passed to the review renderer. The recorded template version and SHA-256 identify the required template. A recipient needs no network or template installation to read the finished HTML; regeneration requires the matching local template. To adopt newer template bytes, deliver a new revision and record the reason.

Before delivery or publication, inspect the actual bundle to verify it includes the HTML, plan JSON, renderer, receipt and existing history snapshots. Open the packaged HTML offline and verify the current plan and change summaries, regenerate to a fresh path, and compare it to the delivered HTML. Keep publishable business methods and concise history with the Skill. Remove real account details, private paths, user conversations, live run files and secret values from all planning source, rendered output and historical snapshots. Keep evaluation evidence in its authorized storage.
