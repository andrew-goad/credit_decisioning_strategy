# Why did a strategy for smaller loans make fewer counteroffers?

Two credit policies evaluated the same 50,000 synthetic applications. One made **4,060 more counteroffers** than the other, yet both declined exactly 12,703 requests. The difference began with a question Andrew Goad put to ChatGPT. Why was a strategy designed to test smaller loan offers sending so many applicants to manual review? [Inspect the four outcomes in the saved runs][worked].

## Which requests reached the sizing test?

On May 14, 2026, Andrew noticed that the updated strategy made fewer counteroffers and cut the amounts more deeply on those it still made. He asked, “is it accurate or an error?” He brought back the query results. ChatGPT traced the drop to an earlier rule that sent many unusually large requests to manual review before the engine tested whether a smaller loan could fit. [Read Andrew’s question][question] and [ChatGPT’s diagnosis][diagnosis].

On May 15, Andrew chose to keep the selective policy and add a second one that would test more requests. He also asked for a repeatable check. Both strategies used the same applicants and product limits. [Read Andrew’s decision][decision].

| Final decision | Selective (M2-05) | Expanded (M2-37) |
| --- | ---: | ---: |
| Approve the full request | 9,374 | 9,374 |
| Offer a smaller loan | 16,917 | 20,977 |
| Send to manual review | 11,006 | 6,946 |
| Decline | 12,703 | 12,703 |

## How did the two policies get comparable inputs?

On May 5, ChatGPT suggested wording for Andrew’s instructions to the next chat and then incorporated it into a full draft. On May 6, Andrew sent the instructions with the code that generated the synthetic applications, the requirements and the validation summary. One sentence he carried forward was “Treat Module 1 outputs, terminology, and boundaries as authoritative.” That included the simulated default-risk estimate, a fixed input for the comparison. ChatGPT proposed separate tables for the latest run and the archive. The implemented engine preserves each application’s original inputs alongside its policy result. [Suggested wording][wording] · [Full draft][draft] · [Andrew’s handoff][handoff] · [Architecture proposal][proposal] · [Implemented requirements][requirements]

## What disappeared from the chart?

On May 26, Andrew asked Gemini, “what happened to my M2-06 Product Guardrails?” He wanted the share receiving an offer in percentage points and the dollar changes in millions. Gemini acknowledged dropping that strategy from its chart data and supplied revised Python code. Compared with baseline M2-01, M2-06 lowered the offer rate by 8.26 percentage points, total offered principal by $110.85 million and modeled expected loss by $4.33 million. [Inspect comparison CG05][cg05] or [check runs M2-01 and M2-06 in the saved results][rows].

The May 26 exchange comes from Andrew’s Gemini activity. The May 5–15 messages are in the [development archive](Chat_History/README.md).

[wording]: Chat_History/Conversations/C037/Part_10.md#c037-m00514
[diagnosis]: Chat_History/Conversations/C034/Part_19.md#c034-m00884
[draft]: Chat_History/Conversations/C034/Part_16.md#c034-m00677
[handoff]: Chat_History/Conversations/C038/Part_01.md#c038-m00001
[proposal]: Chat_History/Conversations/C038/Part_01.md#c038-m00018
[question]: Chat_History/Conversations/C034/Part_19.md#c034-m00813
[decision]: Chat_History/Conversations/C034/Part_19.md#c034-m00886
[requirements]: Module_2_Credit_Policy_Strategy_%26_Decision_Outcome_Simulation_Engine/v1.0/docs/MODULE_2_BUSINESS_REQUIREMENTS.md#requirements-and-acceptance-evidence
[worked]: Module_2_Credit_Policy_Strategy_%26_Decision_Outcome_Simulation_Engine/v1.0/docs/MODULE_2_BUSINESS_REQUIREMENTS.md#a-worked-requirement-trace
[cg05]: https://andrew-goad.github.io/credit_decisioning_strategy/?comparison=CG05#portfolio
[rows]: Module_2_Credit_Policy_Strategy_%26_Decision_Outcome_Simulation_Engine/v1.0/outputs/module2_credit_policy_strategy_decision_outcome_simulation_engine_v1.0_OUTPUT_strategy_run_evidence_summary.csv
