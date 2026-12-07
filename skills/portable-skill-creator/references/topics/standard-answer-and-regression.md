# Standard Answer And Clean Regression

A standard answer is a development baseline approved by the user after a realistic main-conversation run. Approval follows inspection of facts, logic, evidence, artifact quality, and delivery behavior. A Wiki answer, Agent draft, or static validator result is not automatically a standard answer.

Clean regression has three gates:

1. an approved standard answer or artifact exists;
2. the current iteration is complete;
3. the user explicitly requests regression.

Use one fresh evaluator. Give it only the natural user request, representative inputs, ordinary output expectations, and safety boundary. Do not reveal the Skill name/path, native tool route, design conversation, expected answer, suspected gap, scoring rubric, or previous regression.

When the changed node can encounter materially different recovery conditions, prepare a normal case, a recoverable case, and a case that calls for handoff where applicable. Keep scenario labels, injected responses, and scoring private from the evaluator until after the run. Use local fixtures and isolated state when a live trial would affect business data or consume the user's separate acceptance case.

- In a normal case, compare the actual scope, outputs and completion evidence.
- In a recoverable case, confirm that already verified work is preserved, only affected work resumes, and the recovered result is verified.
- In a handoff case, confirm that the affected scope stops, independent work continues when permitted, and the report gives the observed blocker, remaining scope and next condition.

Grade observable trace evidence. Check that natural routing loaded the intended Skill when this can be observed, and record which decisions came from the Agent versus the tool. If only the resulting behavior or tool recovery was observed, report that evidence boundary. A failed discovery or missing tool capability should be classified separately from a failed decision.

Compare routing, facts, logic, execution, artifacts, and output contract—not wording. The regression turn ends with evidence, classification, and recommendations. It does not edit the Skill, rescue the evaluator, or launch another regression. Any fix begins only after a new user authorization.
