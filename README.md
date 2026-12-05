# Credit Decisioning Strategy Simulator

**Andrew R. Goad** · Credit strategy, simulator design and analysis · [LinkedIn](https://www.linkedin.com/in/andrewrgoad) · [All six projects](https://andrew-goad.github.io/)

Build a synthetic consumer lending portfolio and test how changing policy changes the offers borrowers receive. In PostgreSQL, choose the application count, the mix of five lending products and the distribution of borrower credit scores. Hold those applications fixed within a comparison, then change the risk thresholds, affordability tests or counteroffer rules. When the original request does not qualify, the engine can size a smaller offer and test whether it still meets policy after rounding. Trace the binding rule for one applicant, then measure changes in offers, principal and modeled expected loss across the portfolio.

The published campaign contains **1.95 million decisions across 39 runs**, with 50,000 applications per run. Start with a $12,839.56 auto loan. The applicant had a 654 credit score and a modeled default probability of 7.9007%. Baseline sent the applicant to manual review. Growth approved the request, adding $456.49 in modeled expected loss to the offer portfolio. [Design your own experiment in PostgreSQL with DBeaver](https://andrew-goad.github.io/credit_decisioning_strategy/#parameter-guides).

**[Follow the auto applicant](https://andrew-goad.github.io/credit_decisioning_strategy/)** · [Compare the two policies across the portfolio](https://andrew-goad.github.io/credit_decisioning_strategy/?comparison=CG02#portfolio) · [Verify the decision and its inputs](https://andrew-goad.github.io/credit_decisioning_strategy/?trace=decisions.229#application-lesson)

## What changed for the portfolio?

In the Baseline/Growth comparison (CG02), 2,839 applicants gained an offer. All 1,476 who lost an offer had received a Baseline counteroffer and moved to manual review under Growth. Their applications remained unresolved. Growth made **1,363 additional offers** on the same 50,000 requests. Offered exposure increased by **$238.42 million** and modeled expected loss increased by **$8.68 million**. For the opening applicant, the $322.14 monthly payment used 3.19% of monthly income. The review band around each policy’s risk cutoff explains the change in outcome. [Trace which policy rules changed these decisions in Enterprise Reconciliation Reporting](https://andrew-goad.github.io/enterprise-reconciliation-reporting/campaign.html#group=CG02).

Another experiment expanded entry into counteroffer testing and tightened offer sizing. With standard requests (CG18), the challenger made **589 more offers** while offering **$187.54 million less**. With larger requests (CG20), it made **5,651 more offers** and offered **$62.23 million more**. Matching applicants reveals how much movement came from new offers, lost offers and resized offers to applicants who received an offer under both policies. [Explore the findings](https://andrew-goad.github.io/credit_decisioning_strategy/#findings) · [Check the saved comparison deltas](Module_2_Credit_Policy_Strategy_%26_Decision_Outcome_Simulation_Engine/v1.0/tests/review_queries/campaign/module2_credit_policy_strategy_decision_outcome_simulation_engine_v1.0_17.15_QA_baseline_x_challenger_delta_summary_for_active_comparison_groups_campaign.csv)

## How the experiment works

[Open the credit policy parameter map (PNG)](site/guides/CDS-Credit-Policy-Parameter-Map.png) · [Search the 141 fields online](https://andrew-goad.github.io/credit_decisioning_strategy/#find-parameter) · [Download the searchable field key (PDF)](site/guides/CDS-Parameter-Map-and-Field-Key.pdf)

<details>
<summary>Preview the portfolio and policy controls</summary>

<a href="site/guides/CDS-Credit-Policy-Parameter-Map.png"><img src="publication/Teaching_Build/parameter-map-preview.webp" width="360" height="540" alt="Credit policy parameter map showing borrower settings, policy rules and the home equity limits behind two campaign results."></a>

</details>

| Stage | What you can learn |
| --- | --- |
| **1 · Generate applications** | Module 1 v2.0 generates products, borrower characteristics and requested terms. It estimates monthly payment, a synthetic default probability and product-specific loss severity. [Module 1 requirements](Module_1_Synthetic_Application_%26_Risk_Modeling_Engine/v2.0/docs/Enterprise_Credit_Decisioning_Simulator_Module1_Synthetic_Application_Risk_Engine_BRD_v2.0.pdf) |
| **2 · Apply lending policy** | Module 2 v1.0 tests the original request against the selected policy. It approves, tests a smaller offer, refers for review or declines. A counteroffer must clear the sizing and feasibility checks after rounding. [See why a $19,000 counteroffer cleared a limit by $9.84](https://andrew-goad.github.io/credit_decisioning_strategy/?comparison=CG18&app=APP-00040465#paired-case) · [Module 2 requirements](Module_2_Credit_Policy_Strategy_%26_Decision_Outcome_Simulation_Engine/v1.0/docs/MODULE_2_BUSINESS_REQUIREMENTS.md) |
| **3 · Compare like with like** | The original DBeaver campaign recorded 39 runs, each with 50,000 IDs, across 19 source scenarios. The 20 registered comparisons pair policies on the same source applications. The same ID can have different requested terms in another scenario. [Comparison registry](Module_2_Credit_Policy_Strategy_%26_Decision_Outcome_Simulation_Engine/v1.0/outputs/module2_credit_policy_strategy_decision_outcome_simulation_engine_v1.0_OUTPUT_strategy_comparison_campaign_registry.csv) · [Module 2 validation](Module_2_Credit_Policy_Strategy_%26_Decision_Outcome_Simulation_Engine/v1.0/tests/MODULE_2_VALIDATION_SUMMARY.md) |
| **4 · Design a comparison** | The historical campaign used two SQL programs in PostgreSQL. The project guide explains DBeaver execution, parameter settings, preflight checks and how to inspect each run’s outputs. [DBeaver guide and parameter reference](https://andrew-goad.github.io/credit_decisioning_strategy/#parameter-guides) · [Technical artifact map](PROJECT_ARTIFACT_MAP.md) |

The full explorer contains **1,950,000 simulated decisions**. You can follow any application ID from 1 to 50,000 across all 39 runs. Selected teaching cases add a detailed risk-factor or counteroffer calculation. A full approval or feasible counteroffer counts as an offer. [See how blanks and zeroes affect the average offer in the Baseline sample](https://andrew-goad.github.io/forensic-data-integrity/#case-cds). Actual customer acceptance, booked balances, defaults, recoveries and profitability would require observed performance.

## Saved results and validation

- **Teaching explorer.** The [live explorer](https://andrew-goad.github.io/credit_decisioning_strategy/) and the [December teaching release](https://github.com/andrew-goad/credit_decisioning_strategy/releases/tag/cds-teaching-2026-12) include the visual parameter map and searchable field key. The complete offline edition includes both guides and all 500 campaign data files.
- **Power BI.** The Module 1 release-validation workbook compares v1.0 and v2.0 for the same 50,000 baseline applications. At least one of seven fields changed for 21,326. The web explorer above covers the Module 2 policy comparisons. [Static report preview](Module_1_Synthetic_Application_%26_Risk_Modeling_Engine/v2.0/tests/module1_v1_v2_release_impact_explorer.png) · [Power BI Desktop workbook · Windows, 15.49 MiB](https://raw.githubusercontent.com/andrew-goad/credit_decisioning_strategy/65e7cc84528008ea40c6f9bb70a02745df592f4c/Module_1_Synthetic_Application_%26_Risk_Modeling_Engine/v2.0/tests/Module1_V1_V2_Release_Validation.pbix)
- **Evidence.** The implementation, parameter snapshots and saved campaign records support both module guides. The Module 2 requirements and validation are retrospective. [Design, SQL and validation records](PROJECT_ARTIFACT_MAP.md) · [Selected leadership evidence](https://andrew-goad.github.io/portfolio/ai-evidence.html#chat-ends) · [Public disclosure boundary](PUBLIC_DISCLOSURE_POLICY.md)

## License

Andrew R. Goad’s original code and project documentation are available under the [MIT License](LICENSE). Third-party materials retain their own terms.
