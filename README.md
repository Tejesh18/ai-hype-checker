# AI Hype Checker

**How much of what big companies say about AI can actually be checked?** It reads every AI sentence in SEC annual reports (10-Ks) and labels it: a claim you can check, a claim you can't, a risk warning, or background.

[![Live demo](https://img.shields.io/badge/live_demo-open-2ea44f?style=flat-square)](https://tejesh18.github.io/ai-hype-checker/)
[![Tests](https://github.com/Tejesh18/ai-hype-checker/actions/workflows/tests.yml/badge.svg)](https://github.com/Tejesh18/ai-hype-checker/actions/workflows/tests.yml)
![Python](https://img.shields.io/badge/Python-3776AB?style=flat-square&logo=python&logoColor=white)
![PyTorch](https://img.shields.io/badge/PyTorch-EE4C2C?style=flat-square&logo=pytorch&logoColor=white)
![AWS](https://img.shields.io/badge/AWS_Lambda_·_S3_·_CloudFront-232F3E?style=flat-square&logo=amazonwebservices&logoColor=white)
![Terraform](https://img.shields.io/badge/Terraform-7B42BC?style=flat-square&logo=terraform&logoColor=white)
![React](https://img.shields.io/badge/React-20232A?style=flat-square&logo=react&logoColor=61DAFB)

[![Searching for Apple and opening its 10-K, marked up like a highlighter](assets/demo.gif)](https://tejesh18.github.io/ai-hype-checker/)

**Try it: [tejesh18.github.io/ai-hype-checker](https://tejesh18.github.io/ai-hype-checker/)**. Pick a company to see its 10-K marked up (green you could check, yellow you couldn't, red a risk warning), or paste your own text. New filings show up within the hour.

| Result | |
|---|---|
| AI sentences that are checkable claims | **15%** of 1,177 (15 companies, 2 years) |
| Best classifier (macro F1, 5-fold CV, 252 labels) | **0.73**, embeddings + logistic regression |
| Pipeline | Runs hourly on AWS, all in Terraform |

## Why

I work closely with equity research analysts, building the portal they use to connect with their clients, and one thing I keep hearing is that clients want to invest in companies that are actually doing AI, not just talking about it. Meanwhile "AI" now shows up in every annual report. The SEC has started charging firms for overstating their AI use (regulators call it "AI-washing"), and most of its comment letters on AI disclosures ask for the same thing: be specific. Whether a claim is specific enough to check is measurable, so I measured it.

## What it found

From the latest two 10-Ks of 15 large companies (1,177 AI sentences):

- **Only 15% of AI sentences are checkable claims.** Half are risk warnings.
- **Apple went from 6 AI sentences to 47 in a year, and none is a checkable claim.** 39 are risk warnings.
- **NVIDIA backs up its AI talk the most:** 38 concrete claims (named products, launch dates, a 2.5x throughput number).
- **Tesla talks more and says less:** AI sentences 20 → 47, substance 75% → 37% (vague claims 2 → 17).
- **The big banks don't promote their AI at all.** JPMorgan and Goldman mention it 20–28 times each, all risk or background.

*Substance* = concrete / (concrete + vague). Risk warnings don't count either way, so a careful bank isn't punished for being careful.

## Architecture

```mermaid
flowchart LR
  EB["EventBridge<br/>hourly"] --> P["Lambda<br/>poller"]
  P -->|"new 10-Ks from EDGAR"| RAW[("S3<br/>raw/")]
  RAW -->|"S3 event"| SC["Lambda scorer<br/>container: bge-small + classifier"]
  SC --> RES[("S3<br/>results/")]
  SC --> PUB[("S3<br/>public/data.json")]
  PUB --> CF["CloudFront"] --> SITE["Live site"]
  SC -. "failed 3x" .-> DLQ["SQS<br/>dead-letter queue"]
  DLQ --> CW["CloudWatch alarm<br/>email"]
  DLQ --> RD["Daily redrive<br/>Lambda"] -.-> SC
```

- **Terraform** for all of it (`infra/`), with remote state in S3 and native state locking.
- **Private bucket.** Only CloudFront can read, and only `public/`.
- **Scorer runs as a container image** from ECR because the embedding model doesn't fit a zip Lambda. Cold start ~0.6–1.0 s, peak memory ~1.1 GB.
- **Concurrent scorers don't clobber each other.** Every scorer rewrites `data.json`, so writes use S3 conditional requests (`If-Match`). On the first backfill, 20 of 30 runs collided, retried, and nothing was lost.
- **The site** is a React + TypeScript app in `web/` (Vite, Vitest), built and deployed to GitHub Pages by a workflow on every push.
- **Fits the AWS free tier.**

Setup, updating, and what to do when an alarm fires: [DEPLOY.md](DEPLOY.md).

## How the labels work

| Label | Meaning | Example |
|---|---|---|
| concrete | A checkable claim about the company's own AI | "NVIDIA NIM ... delivers a 2.5x increase in token throughput" |
| vague | A claim about its own AI with nothing to check | "We use, and expect to increasingly use, emerging technologies, including AI, across our operations" |
| risk | AI as a threat, cost or regulation | "The increasing sophistication of AI technologies poses a greater risk of identity fraud" |
| context | Laws, market, boilerplate | "In the EU, ... the AI Act ... [is] rapidly changing compliance requirements" |

252 sentences, sampled evenly across all 30 filings, are labeled against [a written guide](labels/GUIDELINES.md). Four approaches were compared on the same 5-fold split:

| Method | Macro F1 | Concrete | Vague |
|---|---|---|---|
| Keyword rules | 0.61 | 0.59 | 0.52 |
| TF-IDF + logistic regression | 0.73 | 0.59 | 0.67 |
| **bge-small embeddings + logistic regression** | **0.73** | **0.69** | **0.68** |
| bge-small fine-tuned | 0.70 | 0.68 | 0.60 |

Fine-tuning lost: with ~200 training sentences per fold it overfits. The pipeline uses embeddings + logistic regression. The in-browser draft checker uses the TF-IDF model, ported to JavaScript (identical predictions on all 252 labeled sentences).

More on the decisions, what went wrong, and limitations: [DESIGN.md](DESIGN.md).

## Run it locally

No API keys. Python 3.11+ and [uv](https://docs.astral.sh/uv/).

```bash
export SEC_USER_AGENT="Your Name you@example.com"   # the SEC asks every client for a contact
uv sync
uv run aiwash ingest && uv run aiwash claims
uv run aiwash evaluate --methods rules,tfidf,embed
uv run aiwash score --method embed && uv run aiwash site
uv run --group dev pytest
```

Data comes from SEC EDGAR. Not investment advice.
