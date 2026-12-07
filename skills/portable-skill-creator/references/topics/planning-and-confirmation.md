# Planning And Confirmation

Every Skill creation or update begins with a plan shown to the user, including small edits and requests to act immediately. The plan states the recurring problem, I→S→O with separate business-flow and per-step strategy sections, target/profile, knowledge mode and gaps, control topology, execution resources, capabilities/adapters, files, validation, and `READY` or `BLOCKED` status. For a small edit, briefly identify the current behavior, the affected workflow step, the proposed strategy, and what will verify it.

## Required user-facing sections

1. **Business Flow.** Start with what the user supplies and ends up receiving. Number the business steps in the order the user experiences them. For each step, say what happens, what goes to the next step, and when the user needs to make a choice.
2. **Step-by-Step Strategies.** Reuse the step numbers and names from Business Flow. For each step, explain how it works, what input or evidence it uses, how it makes decisions, what happens when information is missing or conflicts, and how completion is checked. Cover simple mechanical steps briefly. Mark suggested business rules and unresolved decisions for user review. Use [the two-pass method](business-flow-and-strategy-sources.md) for strategy sources and evidence.

Use headings in the user's language. End with implementation scope, validation and confirmation. `READY` means the proposal is ready for review. `BLOCKED` names the information or approval the proposal still needs. Neither is an approval to generate files.

Show three naming details in both plan views. Use a short English identifier made of lowercase letters, digits and hyphens, a Chinese name that uses the audience's business terms, and one typical Chinese request that includes that name. Include all three in the same approval as the rest of the plan. When the user has supplied a name, use it in the proposal. For an existing Skill, carry forward its English identifier and Chinese name when available. A proposed identifier change requires explicit confirmation.

After approval, set the frontmatter `name` to the English identifier. Write the complete Chinese name into `description` alongside the task and when to use the Skill. For example, `product-title-check` can use `description: 商品标题检查。检查电商商品标题的关键词、可读性和平台规范。` and the sample request can be 「用商品标题检查帮我看这组标题」. The description gives the host context for choosing a Skill in natural language. When exact selection matters, the user can explicitly select the Skill by its English identifier through the host's invocation controls.

Deliver text and a linked, offline HTML page for the same revision. See the [plan artifact contract](../planning-artifact.md) for layout, generation and validation. In the HTML, the business flow stays in a vertical sequence, with the strategy for each step beside it on wide screens and immediately below it on narrow screens. Make open decisions visible.

## What counts as confirmation

Wait for the user to confirm the revision they have seen before scaffolding, creating, replacing, installing, routing, or delegating the implementation.

| User input | Action |
| --- | --- |
| “Create the Skill now” | Present the plan and end the planning turn. |
| “Just change the report layout” | Study the existing report and propose the affected step, presentation strategy and acceptance checks. Deliver both plan formats and wait before editing. |
| “It is only a typo, fix it now” | Present a short plan in both formats and wait for confirmation of it. |
| The first request already contains a workflow or says “I approve” | Turn it into the two required sections, make proposed details visible, and wait for confirmation of the plan shown. |
| After seeing the plan, “Yes, implement this plan” | Implement the confirmed scope. |
| “Change the dates or the reporting logic” | Revise the affected steps and strategies, regenerate both views under a new revision, and obtain confirmation. |

Once confirmed, proceed through the authorized scope without repeatedly asking about routine reversible steps.

After completing and validating the authorized work, update the target's single [planning ledger](../planning-artifact.md#deliver-and-maintain-the-planning-ledger). Review drafts stay outside the target and are for approval. Every implemented edit gets a new entry in the same delivered HTML's history section, with what changed, why, and what was verified.

Read-only review does not authorize editing. Test authorization does not authorize patching. Regression evidence does not authorize an automatic next iteration.
