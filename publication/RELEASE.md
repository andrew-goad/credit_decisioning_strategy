# How does a change in lending policy affect credit offers?

Start with a $12,839.56 auto loan. Baseline sent the applicant to manual review. Growth made a full offer. Read both outcomes together, inspect each policy’s rule in the browser, follow the loss calculation and see how those policies affected offers across 50,000 synthetic applicants. [Read the opening case in your browser](https://andrew-goad.github.io/credit_decisioning_strategy/)

## Choose a way to explore

On a phone, the live explorer shows the borrower’s facts before **Compare the decisions**. The dated ZIP and standalone HTML show the button first.

| Choose this | What you get |
| --- | --- |
| [Complete explorer in your browser](https://andrew-goad.github.io/credit_decisioning_strategy/) | All 1,950,000 decisions. Search any of the 50,000 application IDs, compare 20 registered policy pairs, or inspect all 39 decisions for an ID. |
| [Complete offline explorer · ZIP, 17.38 MiB](https://github.com/andrew-goad/credit_decisioning_strategy/releases/download/cds-teaching-2026-11/CDS_Teaching_Explorer.zip) | The dated teaching edition and all 500 lookup files. With Python 3 installed on Windows, extract the ZIP into a new folder and open `Open_Preview.cmd`. The launcher serves the files locally for the browser. |
| [Standalone guided edition · HTML, 4.15 MiB](https://github.com/andrew-goad/credit_decisioning_strategy/releases/download/cds-teaching-2026-11/Credit_Strategy_Explorer.html) | Open the single file in a browser for the opening lesson, portfolio totals, and 940 saved case comparisons for 665 applicants. Choose the complete edition to look up an arbitrary ID. |
| [Module 1 Power BI workbook · 15.49 MiB](https://raw.githubusercontent.com/andrew-goad/credit_decisioning_strategy/65e7cc84528008ea40c6f9bb70a02745df592f4c/Module_1_Synthetic_Application_%26_Risk_Modeling_Engine/v2.0/tests/Module1_V1_V2_Release_Validation.pbix) | Open in Power BI Desktop on Windows to compare v1.0 and v2.0 of the application generator. The [static image](https://github.com/andrew-goad/credit_decisioning_strategy/blob/65e7cc84528008ea40c6f9bb70a02745df592f4c/Module_1_Synthetic_Application_%26_Risk_Modeling_Engine/v2.0/tests/module1_v1_v2_release_impact_explorer.png) previews the report. |

## Run the SQL or verify a result

To run a new policy experiment, use PostgreSQL and DBeaver, as in the original campaign. The [DBeaver setup and parameter guide](https://andrew-goad.github.io/credit_decisioning_strategy/#parameter-guides) covers both modules, and [Project artifacts](https://andrew-goad.github.io/credit_decisioning_strategy/#artifacts) connects their design, requirements and validation to the code. The archived results measure simulated policy decisions and modeled losses. Repayment, take-up and profitability require observed performance.

To verify either teaching download on Windows, use `Get-FileHash -Algorithm SHA256 -LiteralPath '.\CDS_Teaching_Explorer.zip'`, substituting the downloaded filename. Compare the value with the matching entry in [SHA256SUMS.txt](https://github.com/andrew-goad/credit_decisioning_strategy/releases/download/cds-teaching-2026-11/SHA256SUMS.txt).

## Teaching edition update

The opening now shows both policies for the same applicant, using the original archived decision rows. The complete ZIP includes the project’s MIT license. The 50,000 applications and 39 recorded runs retain their original evidence.

For provenance, the preceding November teaching edition’s offline ZIP had SHA-256 `a2bbfef7c57daf4205e17f01422a13a52e876d3de3e1ab624ff8512b3d0657f0` and its standalone HTML had SHA-256 `508fc6b135abdb09232b9b505765b177e5ae7da04d10cce4ad73be5c01654fc2`. Use the attached checksum list for this update.

### Source archive revision

The dated edition now serves the privacy-reviewed source at `7680b3fb8736d91775908347035144475a0dfddc`. The original audited source commit was `304d3bb4306b5a4d943c17f432934851178c48e2`.
