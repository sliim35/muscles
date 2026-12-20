# Review schedule (issue 11)

The app decides what to ask next. Intervals come from FSRS-6 with its default parameters (`ts-fsrs` 6.0.1). Everything around it is our code, in pure functions: the caller passes the time and the saved state and gets a new state back. Nothing here reads a clock, a disk or a random number. Reasons for the choices, the numbers and the simulation are in [decision 0005](../decisions/0005-review-schedule.md).

## Where it lives

| File | Content |
| --- | --- |
| `src/lib/schedule/constants.ts` | Every number the schedule uses, and `limitsForReviewMinutes` |
| `src/lib/schedule/ids.ts` | Item ID format and its check |
| `src/lib/schedule/day.ts` | `dayNumber`: a time and a time zone offset become a whole day |
| `src/lib/schedule/fsrs.ts` | The only file that imports `ts-fsrs` |
| `src/lib/schedule/review.ts` | State types, `emptyState`, `review`, `correct`, `parseState` |
| `src/lib/schedule/session.ts` | `buildSession`, `correctionItems` |
| `src/lib/schedule/index.ts` | The public functions |
| `src/lib/schedule/simulate.ts` | A seeded learner for 180 days, used by a test and by `node src/lib/schedule/simulate.ts` |
| `src/lib/schedule/schedule.test.ts` | Unit tests, run by `pnpm test:unit` |

Issue 15 saves, exports and imports the state. Issue 12 judges answers and passes a grade. Issue 14 adds spotter stations. Screens come later.

## Items

One item is one question. Its ID is `<muscle ID>/<question ID>`:

- a fact: `ta2-2042/origin-1`, with the muscle ID and fact ID of [muscle data](3-muscle-data.md) (`ta2-NNNN` or `added-<words>`, and letters, a dash, digits);
- a name question: `ta2-2042/name-la`, `name-ru` or `name-en`. They cannot clash with a fact ID, which always ends in digits.

Every entry point checks the ID and throws `RangeError` for any other text. Adding a fact or a name question adds an item and changes no existing one. The caller passes the list of items that exist (the catalogue, in teaching order). An item in the saved state but not in the catalogue is kept, valid, and not asked.

## Days

- A day begins at 04:00 local time.
- `dayNumber(timeMs, utcOffsetMinutes)` is `floor((timeMs + (utcOffsetMinutes - 240) * 60000) / 86400000)`. The caller passes the offset of the device at that moment (`-new Date().getTimezoneOffset()`). Two offsets at the same moment can give days two apart.
- The state keeps whole day numbers only. Accepted days are 0 to 1,000,000.
- A time that is not a finite number, an offset outside -840..840, or a day outside the range throws `RangeError` and changes nothing.
- If the clock goes back, the day used is the latest recorded one, so no interval is negative and nothing is lost.

## Grades

| Grade | Meaning | To FSRS | Effect |
| --- | --- | --- | --- |
| `right` | Correct | Good | Interval grows by at least a day, below 180 |
| `nearly` | Right idea, a detail or spelling is off | Hard | Interval grows, never more than `right` |
| `wrong` | Answered and wrong | Again | Due tomorrow |
| `unknown` | The learner pressed "I don't know" | Again | Due tomorrow, exactly as `wrong` |

`wrong` and `unknown` differ only in two counters. How an answer becomes a grade is issue 12.

## State

Plain JSON, version 1 (nothing was saved before it):

```json
{
  "version": 1,
  "items": {
    "ta2-2042/origin-1": { "stability": 2.3065, "difficulty": 2.118, "interval": 2, "due": 20809, "last": 20807, "wrong": 0, "unknown": 0 }
  },
  "daily": { "day": 20807, "reviews": 0, "introduced": 1, "corrections": 0, "missed": [] }
}
```

`stability` and `difficulty` are the library's memory of the item. `interval` is in days, 1 to 180, `due` is always `last + interval`. `daily` records what was done on the schedule day `day`: reviews of seen items, new items met, correction attempts, and the items missed and not yet corrected, in the order of the first miss. It resets when the day changes. `parseState` accepts only this shape (no other field at either level, dates that agree, `missed` items that exist and were reviewed on `day`) and rejects anything else, so a damaged import never reaches the scheduler. A later version number gets a migration, never a silent read.

## The rule for one item

`review(state, itemId, grade, today)` returns a new state and changes nothing else but the record of the day. The library is given the days since the last review. A first answer is a new item.

- `right` and `nearly`: the library's interval, at least one day more than before and at most 180. `nearly` is also never longer than `right`.
- `wrong` and `unknown`: interval 1 whatever it was, the library lowers its stability, one counter goes up.
- Stability is capped at 36,500, counters at 1,000,000.

`correct(state, itemId, grade, today)` records one attempt in the error correction phase for an item missed today. A right or nearly right answer takes it off the list, a miss puts it at the back. No date changes. An item not missed today is left alone.

## Today's session

`buildSession({ state, catalogue, today, limits? })` returns:

| Field | Content |
| --- | --- |
| `due` | Due items to review now, at most the reviews left in today's cap (`reviewCap` minus reviews already done today) |
| `backlog` | Due items not in `due`. They stay due and are not changed |
| `newItems` | Unseen items, in catalogue order, at most the new items left today. Empty while new material is paused |
| `newPaused` | `true` while `due items + reviews done today` is above `newPauseAbove` |
| `correction` | `correctionItems` for today |
| `forecast` | Items due on each of the next 7 days. Overdue items count on the first day |

Order of `due`: `fairSlots` places for the oldest due days (then ID), then the items least likely to be remembered now by the forgetting curve (then due day, then ID). An item has at most `floor(place / fairSlots) + 1` days to wait while the learner finishes each day's reviews. Nothing is dropped: an item not shown today is still due tomorrow.

`correctionItems(state, today, limits?)` returns the missed items not yet corrected, in the order of the first miss, within `correctionCap` attempts a day.

## The numbers

Defined only in `constants.ts`, calculated in decision 0005: reviews 48, new 18, corrections 12, pause above 24, fair slots 12, forecast 7 days, longest interval 180, retention 0.9. `limitsForReviewMinutes(12)` and `(15)` give the limits for 12 and 15 minutes of reviews, used by the simulation.

## After a break

Nothing is reset and nothing is deleted. Overdue items return at most one day's cap a day, and new muscles stay paused until the pile is small.

## Tests

`schedule.test.ts`, written before the code, with expected numbers written out:

- exact interval series for right and nearly answers, strict growth and strict shrinkage away from the limits, and the 180 ceiling;
- `wrong` and `unknown` give the same schedule; the thirteenth miss is due tomorrow;
- the budgets pinned (48, 18, 12, 24, 12, and the 12 and 15 minute limits);
- reopening three times, a half-finished session, new items across reopenings, a stable pause, correction attempts across reopenings, a JSON round trip, the day boundary and the clock going back;
- the review's starvation counter-example, and a property over random states for all misses, mixed and all right;
- a bad example per rule: invalid time, offset, grade, day and item IDs at every entry point, the largest accepted values, damaged, inconsistent and unknown-field state, retired items accepted;
- by hand: no item twice in a session, due plus backlog equals the number due, no item lost, the state survives `JSON.stringify` and `parseState`;
- the 180-day simulation stays at or under 48 reviews a day in every pattern, and no item waits more than 13 days overdue under daily study.

Mutations tried and caught: wrong no longer shrinking above 40 days, the pause set to 299, the daily budget not taken off, the new-item budget not taken off, no fair share, `nearly` not guaranteed to grow, `unknown` scheduled differently, the clock clamp removed, correction order by latest answer.
