# Review schedule (issue 11)

The app decides what to ask next. Intervals come from FSRS-6 with its default parameters (`ts-fsrs` 6.0.1). Everything around it is our code, in pure functions: the caller passes the time and the saved state and gets a new state back. Nothing here reads a clock, a disk or a random number. Reasons for the choices, the numbers and the simulation are in [decision 0005](../decisions/0005-review-schedule.md).

## Where it lives

| File | Content |
| --- | --- |
| `src/lib/schedule/constants.ts` | Every number the schedule uses, and the check of limits |
| `src/lib/schedule/ids.ts` | Item ID format and its check |
| `src/lib/schedule/day.ts` | `dayNumber`: a time and a time zone offset become a whole day |
| `src/lib/schedule/fsrs.ts` | The only file that imports `ts-fsrs`, and the model's bounds |
| `src/lib/schedule/review.ts` | State types, `emptyState`, `review`, `correct`, `parseState` |
| `src/lib/schedule/session.ts` | `buildSession`, `correctionItems` |
| `src/lib/schedule/index.ts` | The public functions |
| `src/lib/schedule/simulate.ts` | A seeded learner for 180 days, `limitsForReviewMinutes` for the 12 and 15 minute runs, and the lost-item check. A recovery time is a number of days, 0 for no break, or "not recovered". Used by a test and by `node src/lib/schedule/simulate.ts` |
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
| `wrong` | Answered and wrong | Again | Due tomorrow (offered then if it ranks within the day's cap) |
| `unknown` | The learner pressed "I don't know" | Again | Due tomorrow, exactly as `wrong` |

`wrong` and `unknown` differ only in two counters. How an answer becomes a grade is issue 12.

## State

Plain JSON, version 1 (nothing was saved before it):

```json
{
  "version": 1,
  "items": {
    "ta2-2042/origin-1": { "stability": 2.3065, "difficulty": 2.118, "interval": 2, "due": 20809, "first": 20807, "last": 20807, "wrong": 0, "unknown": 0 }
  },
  "daily": { "day": 20807, "corrections": 0, "missed": [] }
}
```

`stability` and `difficulty` are the library's memory of the item, inside the model's bounds (0.001 to 36,500 and 1 to 10, read from the model). `interval` is in days, 1 to 180, `due` is always `last + interval`. `first` is the day of the first answer and never changes. The reviews and new items of a day are counted from the items, never stored: a new item has `first` equal to the day, a review has `last` equal to the day and an earlier `first`. `daily.day` is the day of the latest review. `daily.corrections` counts attempts in the error correction phase that day, and `daily.missed` holds the items missed and not yet corrected: in the order of the first miss until the first correction attempt of the day, and after it the working queue (a wrong attempt puts the item at the back, a right one takes it off). It resets when the day changes.

`parseState` accepts only this shape. It refuses a field that is not listed (at either level), a number outside what the model accepts, `due` not equal to `last + interval`, `first` after `last`, a `daily.day` that is not the day of the latest review, a missed item that is not in the state, was not failed today (`wrong` and `unknown` both zero) or has an interval other than 1, and correction attempts when no item shows a mistake made today: an item reviewed today with a failed counter and either an interval of 1 or its first answer today. An old mistake answered right today does not count. Every state it accepts can be reviewed with every grade on every later day and the result parsed again. A later version number gets a migration, never a silent read. One state is refused although it could arise: an item from an earlier day missed today, corrected, and then given to `review` a second time on the same day with a right answer. It looks the same as an old mistake answered right today. A session never asks one item twice in a day, so only other code could make it.

What an edited file can still fake: the check protects against damage, not against a learner who cheats. Someone who edits it with care can lower `corrections`, move a `first` day back, or write a whole consistent item. The schedule trusts the file as the learner's own.

## The rule for one item

`review(state, itemId, grade, day)` returns a new state and changes nothing else but the record of the day. `day` is the day of the session the question came from (`Session.day`), not the clock. The library is given the days since the last review. A first answer is a new item. A second answer to an item on the same day takes no second place.

- `right` and `nearly`: the library's interval, at least one day more than before and at most 180. `nearly` is also never longer than `right`.
- `wrong` and `unknown`: interval 1 whatever it was, the library lowers its stability, one counter goes up.
- Stability and difficulty are kept inside the model's bounds, counters at 1,000,000.

`correct(state, itemId, grade, day)` records one attempt in the error correction phase for an item missed today. A right or nearly right answer takes it off the list, a miss puts it at the back. No date changes. Before the first attempt of a day the list starts at a place picked by the day number (`correctionQueue`), so that with more misses than attempts no item is left out every day; after it the stored list is the queue. An item not missed today is left alone.

## Today's session

`buildSession({ state, catalogue, today, limits? })` returns:

| Field | Content |
| --- | --- |
| `day` | The schedule day of this plan: the later of `today` and the recorded day |
| `due` | Due items to review now, at most the reviews left in today's cap (`reviewCap` minus the reviews the items show were done today) |
| `backlog` | Due items not in `due`. They stay due and are not changed |
| `newItems` | Unseen items, in catalogue order, at most the new items left today. Empty while new material is paused |
| `newPaused` | `true` while `due items + reviews done today` is above `newPauseAbove` |
| `correction` | `correctionItems` for today |
| `forecast` | Items due on each of the next 7 days. Overdue items count on the first day |

`limits` is checked at runtime: whole numbers from 0 to 1,000, and `newPauseAbove` not above `reviewCap`. Anything else, and a missing or extra field, throws `RangeError` here and in `correctionItems`. Without it the plan of decision 0001 is used (48, 18, 12, 24).

### A plan belongs to one day (for the author of a screen)

1. Build the session when the learner starts, and keep it.
2. Pass `session.day`, not the clock, as the day of every `review` and `correct` for a question from it. An answer after 04:00 to a question from yesterday's plan is then recorded on yesterday, and cannot bring in new items or review places that today does not have.
3. When the clock's schedule day (`dayNumber`) is later than `session.day`, ask nothing more from that plan and build a new one. Answers already given are kept.

If a screen passes the clock's day for an answer to an old plan, the recorded day moves on and that answer counts toward the new day, which can then exceed its limits. The state cannot tell where a question came from.

### Order and the waiting bound

`due` is sorted by `due - 14 * (1 - chance)`, `chance` being the library's recall probability today. That is the longest waiting first, with the items least likely to be remembered moved up by at most 14 days. Ties: the earlier due day, then the item ID. The key belongs to the item alone, so finishing a session in pieces, with a rebuild after every answer, offers the same items as finishing it at once.

Waiting bound, while the learner studies every day, answers all the day's offered reviews, and the catalogue of `n` items is unchanged: an item due on day `d` is offered by day `max(today, d + 14) + ceil((n - 1) / reviewCap)`. A due date is not an offer: a miss is due tomorrow, and is offered tomorrow only if older items leave room. Nothing is dropped: an item not offered today is still due.

`correctionItems(state, today, catalogue, limits?)` returns the items of the catalogue that were missed today and not yet corrected, in the order of the first miss from the day's starting place, within `correctionCap` attempts a day. Items that no catalogue lists take no place. Every function that selects items takes the catalogue.

## The numbers

Defined only in `constants.ts`, calculated in decision 0005: reviews 48, new 18, corrections 12, pause above 24, urgency 14 days, forecast 7 days, longest interval 180, retention 0.9. `limitsForReviewMinutes(12)` and `(15)` in `simulate.ts` give the limits for 12 and 15 minutes of reviews, for the simulation only.

## After a break

Nothing is reset and nothing is deleted. Overdue items return at most one day's cap a day, and new muscles stay paused until the pile is small.

## Tests

`schedule.test.ts`, written before the code, with expected numbers written out:

- exact interval series for right and nearly answers, strict growth and strict shrinkage away from the limits, and the 180 ceiling;
- `wrong` and `unknown` give the same schedule; the thirteenth miss is due tomorrow;
- the budgets pinned (48, 18, 12, 24, and the 12 and 15 minute limits), and limits that are not whole, finite, in range or consistent refused at both entry points;
- reopening three times, a half-finished session, new items across reopenings, a stable pause, correction attempts across reopenings, a JSON round trip, the day boundary and the clock going back;
- a plan kept past 04:00: its answers stay on its day and the next day is built afresh with new items paused;
- by hand: finishing a session in random pieces, with a rebuild after every answer, offers the same items as planned;
- the review's starvation counter-example, and a property over random states for all misses, mixed and all right and four sets of limits, including a cap of 1;
- retired items: never offered for correction, never take a place there, kept in the state; an empty catalogue;
- a bad example per rule: invalid time, offset, grade, day and item IDs at every entry point, the largest accepted values, and damaged, inconsistent and unknown-field state (an in-range `due` that disagrees, a day record that contradicts the items, a missed item that was not failed, a stability below the model's minimum);
- by hand: every state `parseState` accepts, including the edges of the model, can be reviewed with every grade on later days and parsed again; no item twice in a session; due plus backlog equals the number due; no item lost; the state survives `JSON.stringify` and `parseState`;
- when every answer is wrong for 180 days, the 12 attempts a day rotate over the 36 missed items (59 to 62 each, not 180 and 0);
- an import with correction attempts and no mistake made today is refused, and the interval and last-day checks of missed items each have a test that fails without them;
- the waiting bound of 14 days plus the others ahead, also with the day's corrections answered;
- the worked examples of decision 0005 (8 days after five right answers, a miss and a right answer; 24 after 500; stability 0.0087 after 8 misses);
- the simulation says "not recovered" when a break is not recovered from in the run;
- the 180-day simulation stays at or under 48 reviews a day in every pattern, loses no item (counted from the IDs offered, separately from the final state), and no item is more than 2 days overdue under daily study.

Mutations tried and caught: removing the interval check or the last-day check for missed items, removing the `due === last + interval` check, loosening the stability bound, the recorded-day check, the missed-item checks, the retired filter, `URGENCY_DAYS` set to 0 or 40, wrong no longer shrinking above 40 days, the pause set to 299, the day's review and new-item budgets not taken off, the count from `first` and `last` broken, `first` overwritten, the clock clamp removed, `unknown` scheduled differently, `nearly` not guaranteed to grow, correction order by latest answer, and the plan day taken from the clock.
