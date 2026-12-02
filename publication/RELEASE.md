# Credit Decisioning Strategy Simulator · December 2026 teaching edition

Build a synthetic portfolio for five lending products. Compare policies on identical applications, inspect the rule behind an offer, and trace the portfolio result to individual applicants. The historical campaign contains 1.95 million simulated decisions across 39 runs. [Open the explorer](https://andrew-goad.github.io/credit_decisioning_strategy/)

## Design a policy test

The visual map groups the population, pricing, underwriting and counteroffer settings. One home equity example follows the maximum offer from $175,000 to $150,000. Across all products, the same challenger offered $187.54 million less than baseline with standard requests and $62.23 million more with larger requests. The totals reflect the combined policy changes. [Explore both comparisons](https://andrew-goad.github.io/credit_decisioning_strategy/#findings)

The five-page PDF pairs the map with an index of all 50 Module 1 fields and 91 Module 2 fields. Search a SQL field by name or select it in the PDF to open its online definition. The guide distinguishes adjustable inputs, run identifiers, fixed conventions and derived behavior. [Search the field key online](https://andrew-goad.github.io/credit_decisioning_strategy/#find-parameter)

| Download | What it includes |
| --- | --- |
| [Visual parameter map · PNG](https://github.com/andrew-goad/credit_decisioning_strategy/releases/download/cds-teaching-2026-12/CDS-Credit-Policy-Parameter-Map.png) | Full-resolution 2,400 × 3,600 image. |
| [Searchable field key · PDF](https://github.com/andrew-goad/credit_decisioning_strategy/releases/download/cds-teaching-2026-12/CDS-Parameter-Map-and-Field-Key.pdf) | Parameter map, field-by-field index and direct links to the published definitions. |
| [Complete offline explorer · ZIP](https://github.com/andrew-goad/credit_decisioning_strategy/releases/download/cds-teaching-2026-12/CDS_Teaching_Explorer.zip) | All 500 campaign lookup files, teaching cases, source excerpts and both guides. Extract into a new folder. With Python 3 installed, use `Open_Preview.cmd` on Windows or `python3 serve_preview.py` on macOS or Linux. |
| [Standalone guided edition · HTML](https://github.com/andrew-goad/credit_decisioning_strategy/releases/download/cds-teaching-2026-12/Credit_Strategy_Explorer.html) | Opening lesson, portfolio totals and 940 saved case comparisons for 665 applicants. This single file links to the online copies of the two downloadable guides. |
| [SHA256SUMS.txt](https://github.com/andrew-goad/credit_decisioning_strategy/releases/download/cds-teaching-2026-12/SHA256SUMS.txt) | SHA-256 digests for all four downloads. |

## Run a new experiment

Use PostgreSQL and DBeaver to generate a population and run a baseline and challenger. The published browser explorer replays the recorded decisions. [DBeaver setup guide](https://andrew-goad.github.io/credit_decisioning_strategy/#set-parameters) · [Code, requirements and validation](https://andrew-goad.github.io/credit_decisioning_strategy/#artifacts) · [Module 1 Power BI validation](https://andrew-goad.github.io/credit_decisioning_strategy/#release-report)

The [November teaching edition](https://github.com/andrew-goad/credit_decisioning_strategy/releases/tag/cds-teaching-2026-11) remains available. New guides and packaging use the original campaign evidence.
