# Blog writing guide (GEO)

How every post in `content/blog/` is written. The weekly content task follows this file, and so should anyone writing by hand.

## Goal

Each post answers one question a buyer would type into ChatGPT, Perplexity or Google, so AI answer engines can quote it and cite 22automations.com.

## File

- Path: `content/blog/<slug>.md`, slug in lowercase-kebab-case, built from the question's keywords.
- Front matter (all on single lines, no quotes needed):

```
---
title: The question the post answers, phrased as a question
seoTitle: Shorter title tag, under 60 characters
description: One or two sentences, under 160 characters
date: YYYY-MM-DD
keywords: 4 to 6 comma-separated phrases
about: 2 to 4 comma-separated entities (products, technologies)
---
```

## Structure

1. Open with `**Short answer:**` and a direct 40 to 70 word answer.
2. Four to six `##` headings, each phrased as a question, each section starting with its answer.
3. At least one comparison table or numbered checklist where the topic allows.
4. One internal link to the most relevant product page (`/products/sensing-unit/`, `/#ai-training`, `/#predictive-maintenance`) and a closing link to `/contact/`.
5. End with `## FAQ` and three to five `###` questions, each answered in one to three sentences.
6. 700 to 1,100 words. Plain words, sentences under 25 words, no hype.

## Facts and claims

- Product facts come only from this repo's pages (`src/app/`, `src/components/`) or `public/llms.txt`. Never invent specs, prices, client names or results.
- General engineering explanations (how radar, sensors, PLCs or welding work) are fine; keep them accurate and modest.
- Approved figures (the owner confirmed on 2026-11-29 that these can be backed up). Always say which deployment a figure comes from and link [/portfolio/](/portfolio/). Keep clients anonymous, as the case studies do.
  - Commercial car wash rollout: IndusEye RS3 replaced photoelectric sensors across 34 high-volume wash bays; 99.98% vehicle detection accuracy under heavy foam; zero optical wash-tunnel false stops; an estimated $180,000 in annual downtime savings.
  - Tier-1 logistics hub: radar dock access across 18 dock bays with 1000 lb holding-force interlocks; 4.2-minute reduction in dock entry turnaround; $220,000 annualized throughput gain.
  - Commercial fleet depot perimeter gate: replaced saw-cut ground loops; zero cold-weather misfires down to -35°C; $65,000 saved in civil asphalt cutting costs.
  - Site-wide figures: 34+ commercial auto spa bays active; 99.98% sensor uptime and detection; 99.9% uptime delivered; payback typically under 90 days (never as a guarantee).
  - "100% foam and steam immunity" / "100% reliability": only as a field-test result (for example, "zero false stops across the 34-bay rollout"), never as a blanket promise for every site.
  - SOC 2: mention only in content about data security or procurement, worded as the contact page states it.
- Never use "$1.1M+ Target B2B Pipeline Impact": it is an internal sales target, not a customer result.
- No customer testimonials or client names are approved for the blog. Do not quote or name any customer (including the IN N OUT Carwash quote on the homepage) unless the owner adds written approval here.
- Never put IndusEye RS3 prices in a post. Point readers to a consultation or the 30-day pilot.
- Do not write the strings "AI-GEO" or "POS CRM" anywhere (the test suite forbids them).

## Topic backlog

Pick the first topic not yet published (check `content/blog/`), or a better buyer question in the same areas.

1. Radar vs inductive ground loops for gate and door detection in Canadian winters
2. How to choose a car wash entry sensor: a checklist for operators
3. What is FMCW radar? A plain-English explainer for facility managers
4. What a 1000 lb magnetic lock holding force means for doors and gates
5. Why rolling doors hit vehicles in fleet bays, and how sensing prevents it
6. How to run a 30-day sensor trial in a live wash bay
7. Seam tracking vs fixed teach-pendant paths for robotic welding
8. Vibration, thermal or motor-current monitoring: which sensor catches which fault
9. Retrofitting predictive maintenance onto older PLCs over Modbus or OPC UA
10. Loading dock sensing in sun glare, rain and fog
11. Winter operations for Ontario car washes: sensors, doors and downtime
12. Spray-painting robots: how path planning cuts overspray

## Social posts (in the pull request description, not in the repo)

- Instagram caption: hook line, two to three short lines on the problem and the fix, then a call to comment a keyword (for example RADAR, WELD, MAINTAIN) to get a DM, then 5 to 8 hashtags.
- LinkedIn post: 120 to 200 words, opens with an observation from the field, explains the fix, links the post.
