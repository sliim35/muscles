# 0001. Learning strategy: spaced recall core with short spotter stations

- Status: proposed, accepted when the owner merges it
- Date: 2026-12-20
- Evidence: [research](../research/01-learning-strategies.md), [judging files](../research/judging/)

## Decision

The app is built around **spaced recall** (strategy A). A scheduler decides what is due, the learner answers before seeing the answer, and the 3D model serves as both question and feedback.

It borrows three things, inside the same 20 minutes:

| From                 | What we take                                                                                                                                                   |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| C. Spotter Circuit   | Short mixed identification stations from unfamiliar but controlled views. After a miss, show the muscle beside the one it is confused with. Timing is optional |
| D. Compartment Logic | A short, sourced group rule and its exceptions before new muscles, only where a reliable pattern exists                                                        |
| G. Decode the Name   | Latin, Russian and English names shown together in feedback, with optional word-part hints                                                                     |

A session: 8 min due reviews, 6 min new muscles, 3 min spotter stations, 2 min error correction, 1 min forecast.

## How it was chosen

Codex (`gpt-6.3-astra`, high effort) scored seven strategies in three separate runs. Names were replaced with codes, the order was shuffled, and ranking language was removed. The weights were fixed before any scores were seen.

| Strategy              | Run 1 | Run 2 | Run 3 | Mean of 100 |
| --------------------- | ----: | ----: | ----: | ----------: |
| A. Spaced Recall      |    82 |    82 |    82 |        82.0 |
| C. Spotter Circuit    |    71 |    78 |    72 |        73.7 |
| G. Decode the Name    |    64 |    69 |    68 |        67.0 |
| B. Virtual Dissection |    57 |    58 |    60 |        58.3 |
| D. Compartment Logic  |    58 |    58 |    56 |        57.3 |
| E. Case to Muscle     |    39 |    43 |    41 |        41.0 |
| F. Build and Draw     |    32 |    35 |    27 |        31.3 |

A also ranked first in every run when coverage was weighted more heavily. All three runs recommended the same combination and reported medium confidence.

## Limits

- The result depends on the efficiency criterion (what is still known weeks later per minute of study). Without it, A and G tie at 76.0, and A leads in only one of the three runs. Removing any other single criterion leaves A first in every run. Efficiency is what the owner asked to optimise, so it stays, at the weight set beforehand.
- The three runs use one model, so they show consistency and are not three independent opinions.
- The muscle study behind A measured recall of written facts after one week. It did not test 3D identification or our exact loop.
- No study has tested the combination. It is a reasoned design choice.

## Consequences

- Schedule each fact, not each muscle. About 240 muscles with 6 facts each is roughly 1,440 items, so new material must pause when reviews pile up, and missed days need a gentle way back.
- Every view has a fixed standard camera and a reset. Free rotation is optional, and nothing requires it.
- Every task works by keyboard, and answers accept checked synonyms in all three languages.
- Muscles with missing or faulty geometry use a checked static picture or a text question.
- Not in v1: freehand drawing, lesion and movement simulations, full layer-by-layer dissection, compulsory timers, compulsory etymology drills. Sourced clinical notes stay.

## What would change this

Strategy C becomes the core if, at equal study time, it gives clearly better identification after four weeks without losing factual recall or return visits.
