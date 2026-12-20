# 0005. Review schedule: FSRS for the intervals, our own code for the daily load

- Status: proposed, accepted when the owner merges it
- Date: 2026-12-20
- Evidence: [research on spacing](../research/01-learning-strategies.md), [learning strategy](0001-learning-strategy.md), [spec](../specs/11-review-schedule.md)

## Decision

- **Intervals: FSRS-6 with its default parameters, through the `ts-fsrs` package, pinned at 6.0.1.** No fuzzing, no learning steps, no training. It is called with plain numbers (days), so the saved state is plain JSON.
- **Daily load: our own code around it.** The cap on reviews, the pause of new muscles, the order after a break, the forecast and the record of what was done today are not part of `ts-fsrs`, which schedules single items. Other planners exist: [srsplan](https://pkg.go.dev/github.com/antonefremov/srsplan) (MIT, in Go, on SM-2) plans daily new and review shares. It is not a JavaScript package, so we did not use it, and we did not compare other libraries.
- **Target retention 90%.** See "Retention".
- **A first version of our own rule was written and rejected** (it is in the history of this branch). The review showed that its grade rules were where most defects came from: they had no source, and one rewarded a wrong guess over an honest "I don't know". FSRS replaces them with a published model, and what is left of ours is the load control. The first rule had no dependency. We make no size comparison with it: it did less.

## What was opened

| | |
| --- | --- |
| Package | `ts-fsrs` 6.0.1, MIT (`LICENSE`, copyright 2026 Open Spaced Repetition). Released 22 November, per its [release page](https://github.com/open-spaced-repetition/ts-fsrs/releases/tag/v6.0.1), which shows no year |
| Dependency | `@open-spaced-repetition/srs-kit` 1.0.1, BSD-3-Clause (its `LICENSE`). Both are recorded here. A page that ships the code must also show both licence texts, which is an open item for the credits page |
| Install scripts | None in either `package.json`. `pnpm-workspace.yaml` is unchanged and still blocks them |
| Node | `>=24`, as ours |
| Training data | Not needed. The [ABC of FSRS](https://github.com/open-spaced-repetition/awesome-fsrs/wiki/ABC-of-FSRS) says the default parameters were fitted on several hundred million reviews from about 10,000 Anki users, and that 70% to 97% retention targets are reasonable, with more reviews for a higher one |
| Deterministic | Yes without fuzzing, which is an optional middleware we do not add. A test runs the same answers twice and compares the saved state |
| Synchronous | `DefaultScheduler()` is asynchronous only in its set-up. We build the scheduler from `defineScheduler` and `create`, which is synchronous, and `review` is synchronous in either way. Pure functions stay pure |
| Plain JSON | The library's card with the numeric clock is `stability`, `difficulty` and a few labels. We keep the first two |
| Time | The numeric clock of the library ignores dates stored in the card, and takes the time as "days since the last review". We pass exactly that, from our own whole day numbers |
| Maintenance | A young major version. It is isolated in `src/lib/schedule/fsrs.ts`, the one file that imports it |

### Size

Measured with esbuild 0.28.2 on the scheduler entry (our code and the library, minified, browser, tree-shaken), on the last commit of issue 37: 41,976 bytes (42.0 kB), **13,695 bytes gzip (13.7 kB)** and 12,411 bytes brotli (12.4 kB). On `main` before issue 37 it was 41,757, 13,616 and 12,326. Most of it is the library. Nothing in the site imports the scheduler yet, so the build does not contain it. Measure again with the site's own bundler when the first screen imports it. 

### What the evidence says and does not say

- Spacing matters. In the one muscle-anatomy study in our research, three spaced days beat one massed day more than twofold a week later ([research](../research/01-learning-strategies.md), "Retrieval practice and spacing"). A pooled review found SMD 0.78 (95% CI 0.56 to 0.99). That supports a spaced schedule. It does not say which.
- The [srs-benchmark](https://github.com/open-spaced-repetition/srs-benchmark) scores prediction of recall on 9,999 collections from Anki users, without same-day reviews. Its fitted FSRS-6 has log loss 0.3460 and FSRS-7 with default parameters 0.3620 (lower is better). These two rows are different models and different fitting, so they are not a comparison of fitted against default for the same model. We use FSRS-6 with default parameters, which is a row the benchmark page did not show us. The benchmark's tables do not list SM-2, so they do not show a gain over a plain rule. The ABC page claims 20 to 30% fewer reviews than SM-2, and says that figure comes from very old simulations.
- All of this is Anki data. Nothing we opened tests FSRS on anatomy facts or on our grades. The first real check is the export of issue 15.
- **FSRS-7 is the library's own default,** and the one with a default-parameter row in the benchmark. We chose FSRS-6 because it works in whole days, as our state does, and FSRS-7 is built for fractional days and same-day reviews we do not schedule. Changing to FSRS-7 means changing `fsrs.ts` and one more number per item. This is open for the owner.

## Grades

| Our grade | Given to FSRS as | Why |
| --- | --- | --- |
| `right` | Good | A correct recall |
| `nearly` | Hard | [Anki](https://docs.ankiweb.net/studying.html) defines Hard as "your answer is correct, but you had doubts about it or it took a long time to recall". A right idea with a slip is that, by analogy: this is our choice, not Anki's. FSRS grows the interval less than for Good and changes the item's difficulty: from a middle value it went from 2.1 to 4.8 in our run, and near the top (9.978) it moved down slightly, to 9.971, so we do not promise that it always rises |
| `wrong` | Again | Anki defines Again as "your answer is incorrect or you couldn't recall the answer" |
| `unknown` | Again | The same: a failed recall. A wrong answer is no evidence of partial memory, so it must not earn a longer wait than honestly saying "I don't know". Guessing never pays |

`wrong` and `unknown` are kept apart only as two counters per item (`wrong`, `unknown`), for later analysis. They never change a date. A test checks that both give the same stability, difficulty, interval and due day.

Rules we add on top of the library:

- **After a mistake the interval is forced to one day,** whatever the item had reached. We set it ourselves (`interval = 1` for `wrong` and `unknown`), because we use no learning steps. The item is therefore due tomorrow, also beyond the 12 correction attempts, because that does not depend on them. Due is not shown: tomorrow's session offers it only if older items leave room (see "Order"). The library lowers the item's stability, by an amount that depends on its history, and that decides the interval after the next right answer. Every answer is given on its due day. After 5 right answers (interval 180), a miss and a right answer, the next interval is 8 days, not 9. After 500 right answers it is 24 days. After repeated misses the stability stays low: 8 misses in a row gave 0.0087 days, and the interval stays one day. These numbers are from a run of `pnpm test:unit` (the test "the worked examples of decision 0005", which fails if any of them changes).
- **`right` and `nearly` always grow the interval by at least a day below the 180-day ceiling,** and `nearly` is never longer than `right`: we cap it at the `right` interval, so an answer with a slip cannot earn a longer wait than a clean one. In the example above, `nearly` instead of the last `right` gives 7 days against 8. Library rounding could otherwise leave a one- or two-day item where it was. A test starts at 1 day and checks growth at every step.
- Stability and difficulty are kept inside the installed model's own bounds (`FSRS6_MODEL_BOUNDS`: stability 0.001 to 36,500, difficulty 1 to 10), and an import is refused outside them, because the model throws on a stability below its minimum.

## Retention

The target is **90%**: the library default, and inside the 70% to 97% the ABC page calls reasonable. A higher number means more reviews per day, a lower one longer gaps and a lower chance to recall on exam day. The owner asked for what is still known weeks later per minute of study, and a medical student will be examined on these facts, so we did not lower it to save time. It is `DESIRED_RETENTION` in one place and can change without touching the rest. The effect of 85% or 80% on the pace was not simulated.

## Decisions

### Same session

A missed item returns once in the error correction phase of decision 0001: at most 12 attempts a day (2 minutes at 10 seconds). The list is the day's missed items in the order of the first miss, but the place where it starts follows from the day number, spread evenly over the days, so it varies over time (two days in a row can share a start). Without that, a learner who keeps failing met the same first 12 items every day: in the run of 180 days with every answer wrong, 18 items were missed on the first day and 36 on each day after it, and on those days 12 of them had all the attempts (180 each) and 24 had none. With the rotating start each of the 36 had 59 to 62 (`correctionQueue` in `review.ts`, and the test "when every answer is wrong for 180 days"). Once the first attempt of the day is made, the stored list is the queue. A right or nearly right answer takes the item off the list. A miss puts it at the back of the queue, and it is offered again while attempts remain, so with few items one item can use several of the 12. Items that no catalogue lists any more are never offered and take no place in the 12. The item is already due tomorrow, so the phase changes no date.

### The day's limits hold for the day

What was done today is counted from the items: every item keeps the day of its first answer (`first`) and of its last (`last`). A new item met today has `first` equal to the day, a review of a seen item has `last` equal to the day and `first` earlier, and an item answered twice takes one place. The state also keeps the day, the correction attempts and the items missed and not yet corrected. A session is built from the limits minus what the items show, so reopening the app, or a session left half-finished, never gives a second helping, and the record cannot disagree with the items. Whether new items are paused counts today's reviews in the pile, so the answer does not flip while the learner works.

The day's mix does not change when a session is finished in pieces. The order below depends on the item alone, so the items still waiting keep their order when others are answered. A property test finishes random sessions with a rebuild after every answer and gets the same set of items as planned.

### A plan belongs to one day

`buildSession` returns `Session.day`. The rule for the author of a screen:

1. Build the session when the learner starts, and keep it.
2. Pass `session.day`, not the clock, as the day of every `review` and `correct` for a question from that session. The answer is then recorded on the plan's day, also when the clock has passed 04:00 since.
3. When the clock's schedule day is later than `session.day`, ask nothing more from that plan and build a new one. Answers already given are never lost: they stay recorded on the plan's day, and the new day is built from the state after them (in the test, 54 items are due and new items are paused).

The state cannot tell which plan a question came from, so a caller that passes the clock's day for an answer to yesterday's plan moves the recorded day forward, and that answer counts toward the new day's limits, which can then be exceeded. We chose this rule over refusing late answers because it loses nothing and needs no extra state.

### Order, and the longest wait

Reviews are sorted by `due - 14 * (1 - chance)`, where `chance` is the library's recall probability today, from 1 for an item just seen down towards 0. In words: the longest waiting first, with the items least likely to be remembered moved up by at most 14 days (`URGENCY_DAYS`). Ties: the earlier due day, then the item ID. The key belongs to the item alone, so no answer changes the order of the others.

Waiting bound. Conditions: the learner studies every day, answers all the day's offered reviews, and the catalogue of `n` items does not change. Then an item that is due on day `d` is offered by day `max(today, d + 14) + ceil((n - 1) / reviewCap)`, whatever the answers, also when every answer is a miss. Reason: after day `d + 14` an item that is answered comes back due after `d + 14`, so it can no longer be ahead of this item. Only items already ahead of it remain, at most `n - 1`, and `reviewCap` of them leave each day. For the 1,440 items of the course and 48 a day that is 14 + 30 = 44 days after the due day at worst. It holds for every accepted limit with `reviewCap` of 1 or more. With a cap of 0 no review is offered at all.

Due is not offered. A miss is due tomorrow, and tomorrow's session offers it only if it ranks within the day's cap: when more items are due than the cap, it can be offered later. The bound above counts days until the item is offered, not days until its due date.

A test uses the second review's counter-example (144 one-day items and one 180-day item, all seven days late, every answer "I don't know"): the first version of the order left the long item unserved until day 353 after the return, and this one offers it within 10 days. A property test checks the bound above on random states, for all-miss, mixed and all-right answers and for four sets of limits, including a cap of 1. In the simulation the longest an item was overdue when asked was 1 day in daily use and 31 days after a month away (table below).

### Time, days, bad input

- The caller passes the time and the offset from UTC. A day begins at 04:00 local time. The state keeps whole day numbers only. Moving between time zones moves the day by a day or two at most: at one moment, offsets -720 and +840 are two schedule days apart.
- An invalid time, offset, day, grade or item ID throws `RangeError` and changes nothing, at every entry point. Item IDs follow `docs/specs/3-muscle-data.md`: `ta2-NNNN` or `added-<words>`, then `/`, then a fact ID (`origin-1`) or `name-la`, `name-ru`, `name-en`. Days are 0 to 1,000,000, counters are capped at 1,000,000 and stop there. Limits passed by a caller are checked too: whole numbers from 0 to 1,000, and a pause threshold not above the review cap.
- `parseState` refuses unknown fields, numbers outside what the installed model accepts (stability 0.001 to 36,500, difficulty 1 to 10, read from the model's own bounds), dates that do not agree (`due` must be `last + interval`, `first` not after `last`), a recorded day that is not the day of the latest review, a missed item that is not in the state, was not failed today or does not have a one-day interval, and correction attempts when no item shows a mistake made today (an item reviewed today with a failed counter and either a one-day interval or its first answer today: an old mistake that was answered right today does not count). Every state it accepts can be reviewed with every grade on every later day and parsed again (a property test, with the edges). It accepts items that no catalogue lists any more. It guards against damage, not against a learner who edits the file with care: they can lower the correction count, move a `first` day back, or write a consistent item.
- If the clock goes back, the day is taken as the latest day recorded, so no interval is negative. A clock set far ahead and then used makes the app behave as if that day came, until the real date catches up. Issue 15 may offer a way to repair dates.
- Longest interval: 180 days. It is our choice, with no source. The 180-day simulation ends before the first on-time 180-day interval can expire, so it says nothing about that ceiling.

### After a break

Nothing is reset or deleted. Each day shows at most the day's cap, by the order above, and new muscles stay paused until at most 24 items are due. The days to clear a pile are at least `pile / 48`: a lower bound, because items answered wrong come back. The session builder reports the backlog so a screen can say how long it will take.

## The numbers

All are in `src/lib/schedule/constants.ts`. The plan is from decision 0001. The two times per item are our estimates, never measured.

| Constant | Value | Calculation |
| --- | --- | --- |
| `reviewCap` | 48 | 8 min = 480 s at 10 s per review |
| `newCap` | 18 | 6 min = 360 s at 20 s per new item, which is three muscles of six facts |
| `correctionCap` | 12 | 2 min = 120 s at 10 s |
| `newPauseAbove` | 24 | Half of `reviewCap`: new items start only when at most half a day of reviews is due |
| `URGENCY_DAYS` | 14 | Our choice: two weeks. A larger number puts the least-remembered items further ahead, and lengthens the longest wait |
| `MAX_INTERVAL_DAYS` | 180 | Our choice |
| `DESIRED_RETENTION` | 0.9 | See above |

**The day is at most 60 items, not 78.** New items are paused above 24 due, so a day is one of two shapes. With a pile above 24: up to 48 reviews and 12 corrections, 60 items, about 10 minutes. With a small pile: up to 24 reviews, 18 new items and 12 corrections, 54 items, about 12 minutes. The plan's 16 minutes is never reached in one day, and the 3-minute spotter stations of issue 14 and the 1-minute forecast come on top.

The pause looks at today's pile only. The forecast shows tomorrow, and does not stop new items, so tomorrow's due items can be above the cap (the largest pile in the simulation is above 48 on most rows). The cap still holds on that day, and the extra stays in the backlog.

## Simulation

`node src/lib/schedule/simulate.ts`: 240 muscles with 6 facts (1,440 items), 180 days, seed 7. The learner answers right with a fixed chance whatever the interval (10% of right answers are "nearly", 20% of misses are "I don't know"). That is not a memory model: it shows the load under a steady error rate. Week away: days 60 to 66. Month away: days 60 to 89. "Reopens" opens the app three times a day. "Every answer a miss" is 0% correct. Columns: peak and median reviews on days studied, peak of all items in a day, the largest pile due at the start of a day, days after the break until the pile fits one day, days until new items were offered again, items met, and the most days an item was overdue when asked.

| Reviews a day | Pattern | Correct | Peak | Median | Peak items | Largest pile | Days to clear | Days to new | Items met of 1,440 | Longest overdue |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 8 min (48) | Every day | 70% | 48 | 35 | 60 | 57 | 0 | 0 | 252 | 1 |
| 8 min | Every day | 80% | 48 | 34 | 60 | 57 | 0 | 0 | 558 | 1 |
| 8 min | Every day | 90% | 48 | 30 | 57 | 80 | 0 | 0 | 1,152 | 1 |
| 8 min | Week away | 70% | 48 | 35 | 60 | 128 | 5 | 29 | 270 | 8 |
| 8 min | Week away | 80% | 48 | 33 | 60 | 164 | 6 | 11 | 558 | 7 |
| 8 min | Week away | 90% | 48 | 30 | 59 | 241 | 8 | 9 | 1,116 | 8 |
| 8 min | Month away | 70% | 48 | 34.5 | 60 | 185 | 6 | 26 | 252 | 31 |
| 8 min | Month away | 80% | 48 | 32.5 | 60 | 307 | 9 | 11 | 540 | 31 |
| 8 min | Month away | 90% | 48 | 29.5 | 59 | 447 | 12 | 13 | 1,008 | 31 |
| 8 min | Reopens 3 times | 70% | 48 | 34 | 60 | 53 | 0 | 0 | 252 | 1 |
| 8 min | Reopens 3 times | 80% | 48 | 35 | 60 | 62 | 0 | 0 | 576 | 1 |
| 8 min | Reopens 3 times | 90% | 48 | 29 | 59 | 63 | 0 | 0 | 1,116 | 1 |
| 8 min | Every answer a miss | 0% | 36 | 36 | 48 | 36 | 0 | 0 | 36 | 0 |
| 12 min (72) | Every day | 70% | 71 | 48 | 83 | 71 | 0 | 0 | 360 | 0 |
| 12 min | Every day | 80% | 72 | 45 | 83 | 72 | 0 | 0 | 720 | 0 |
| 12 min | Every day | 90% | 72 | 37 | 81 | 82 | 0 | 0 | 1,440 | 1 |
| 15 min (90) | Every day | 70% | 78 | 58 | 90 | 78 | 0 | 0 | 396 | 0 |
| 15 min | Every day | 80% | 78 | 52 | 90 | 78 | 0 | 0 | 828 | 0 |
| 15 min | Every day | 90% | 80 | 38 | 88 | 80 | 0 | 0 | 1,440 | 0 |

(At 12 and 15 minutes the new-item pause is half the cap. The plan for new items and corrections is unchanged.)

How to read it:

- **The peak never passes the day's cap,** whatever the break and however often the app is reopened. The month away leaves a pile of 185 to 447 items and it clears in 6 to 12 days.
- **Pace depends on accuracy more than on the cap.** At 8 minutes a learner who answers 70% right meets 252 of 1,440 items in 180 days (about 42 muscles), at 80% 558 (about 93), at 90% 1,152 (about 192). Errors make items return soon, which uses the day's reviews. At 12 minutes the 90% learner meets all 1,440, at 15 minutes also. At 70% and 80% the longer reviews give 360 and 720 at 12 minutes, 396 and 828 at 15.
- **A learner who misses everything stays at the 36 items of two days** and the app does not add more: new items stay paused. That is the intended protection, and also a sign the screens must say why.
- **"Days to clear" and "days to new" say "not recovered"** when the run ends before the learner has recovered from a break, never 0. 0 means there was no break. No row of the table is "not recovered"; the test cuts the month away short to see it.
- The simulated learner is not forgetting: it is correct with a fixed chance. Real learners who forget will show a different curve.

## Consequences the owner should know

- **Full coverage in six months needs high accuracy or longer reviews.** The session length is a product decision. We did not change the session plan.
- **Failed items are due tomorrow, all of them.** After a bad day they join the pile, and the older items go first, so a miss may be offered a day or more later. The cap holds.
- **`nearly` costs a little.** It changes the item's difficulty in the model and gives an interval equal to or shorter than `right`: after one right answer and a miss, both gave 2 days. Issue 12 should keep it for correct recall with a slip, never for a real error.
- **Page weight:** the scheduler entry measures 42.0 kB minified, 13.7 kB gzip (12.4 kB brotli) with esbuild, library included (see "Size"). Nothing imports it yet. Measure again with the site's bundler when a screen does.
- **Licences to show:** MIT for `ts-fsrs` and BSD-3-Clause for `srs-kit` must appear on the credits page when the code ships.

## What would change this

Move to FSRS-7, or to fitted parameters, if exported answers from real learners show that items answered right at the planned interval are forgotten clearly more often than the 10% the target allows, or less often (intervals are too short and reviews wasted). Issue 15's export is the way to get the answers, with the learner's consent. Drop the library if it stops being maintained or its licence changes.
