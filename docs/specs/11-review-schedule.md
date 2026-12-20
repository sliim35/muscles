# Review schedule (issue 11)

The app decides what to ask next. One rule of our own, in pure functions: the caller passes the time and the saved state and gets a new state back. Nothing here reads a clock, a disk or a random number. Reasons for the choices are in [decision 0005](../decisions/0005-review-schedule.md).

## Where it lives

| File | Content |
| --- | --- |
| `src/lib/schedule/constants.ts` | Every number the schedule uses, in one place, with its calculation |
| `src/lib/schedule/day.ts` | `dayNumber`: turns a time and a time zone offset into a whole day |
| `src/lib/schedule/review.ts` | `emptyState`, `review`, `correct`, `parseState`: the rule for one item |
| `src/lib/schedule/session.ts` | `buildSession`, `correctionItems`, `forecast`: what to ask today |
| `src/lib/schedule/simulate.ts` | A seeded learner for 180 days, used by a test and by `node src/lib/schedule/simulate.ts` |
| `src/lib/schedule/schedule.test.ts` | Unit tests, run by `pnpm test:unit` |

Issue 15 saves, exports and imports the state. Issue 12 judges answers and passes a grade. Issue 14 adds spotter stations. Screens come later.

## Items

One item is one question. Its ID is `<muscle ID>/<question ID>`:

- a fact: `ta2-2042/origin-1`, using the fact ID from [muscle data](3-muscle-data.md);
- a name question: `ta2-2042/name-la`, `name-ru` or `name-en`. They cannot clash with a fact ID, which always ends in digits.

Adding a fact or a name question adds an item and changes no existing one. About 240 muscles with 6 facts each is about 1,440 items. The caller passes the list of items that exist (the catalogue, in teaching order). An item in the saved state but not in the catalogue is kept and not asked.

## Days

- A day begins at 04:00 local time, so a late evening session belongs to the day before the night.
- `dayNumber(timeMs, utcOffsetMinutes)` is `floor((timeMs + (utcOffsetMinutes - 240) * 60000) / 86400000)`. The caller passes the offset of the device at that moment (`-new Date().getTimezoneOffset()`).
- The state keeps whole day numbers only, never times or zones.
- A time that is not a finite number, or an offset outside -840..840, throws `RangeError` and changes nothing.
- If the clock goes back, the day of a review is raised to the day of the item's last review, so no interval is negative and nothing is lost. A session built for an earlier day shows fewer due items.

## Grades

| Grade | Meaning | Effect |
| --- | --- | --- |
| `right` | Correct | Interval grows |
| `nearly` | Right idea, a detail or spelling is off | Interval grows slowly, nothing is lost |
| `wrong` | Answered and wrong | Interval shrinks, the item is a lapse |
| `unknown` | The learner pressed "I don't know" | Interval restarts at one day, the item is a lapse |

How an answer becomes a grade is issue 12.

## State

Plain JSON:

```json
{ "version": 1, "items": { "ta2-2042/origin-1": { "interval": 3, "due": 20438, "last": 20435, "lapses": 0 } } }
```

`interval` is in days, `due` and `last` are day numbers. `parseState` accepts only this shape and rejects anything else with an error, so a damaged import never reaches the scheduler. A later version number gets a migration, never a silent read.

## The rule for one item

`review(state, itemId, grade, today)` returns a new state. `base` is the longer of the interval and the days actually passed since `last`, at most twice the interval: a late right answer counts as more than an on-time one, and a very late one does not jump.

| Case | New interval |
| --- | --- |
| First answer, `right` | `FIRST_RIGHT_DAYS` |
| First answer, anything else | 1 |
| `right` | `base` below 2: `AFTER_SHORT_DAYS`; otherwise `round(base * GROWTH)`, at least `base + 1` |
| `nearly` | `max(interval, round(base * NEARLY_GROWTH))` |
| `wrong` | `max(1, floor(interval * LAPSE_KEEP))`, one lapse added |
| `unknown` | 1, one lapse added |

Every interval is at most `MAX_INTERVAL_DAYS`. `due` is `today + interval`. An item answered wrong or unknown is also returned to the session for error correction.

`correct(state, itemId, grade, today)` records an answer in the error correction phase: `right` and `nearly` change nothing, `wrong` and `unknown` make the item due tomorrow with interval 1. The item was already counted as a lapse, so no second lapse is added.

## Today's session

`buildSession({ state, catalogue, today })` returns:

| Field | Content |
| --- | --- |
| `due` | Due items to review, at most `REVIEW_CAP` |
| `backlog` | Due items that did not fit today. They stay due and are not changed |
| `newItems` | Unseen items, in catalogue order, at most `NEW_CAP`. Empty while new material is paused |
| `newPaused` | `true` while the number of due items is above `NEW_PAUSE_ABOVE` |
| `forecast` | Items due on each of the next `FORECAST_DAYS` days |

Order of `due`: the most overdue relative to its interval first, that is `(today - due) / interval`, then the earlier due day, then the item ID. A short-interval item that is a month late comes before a long-interval one that is a week late. Nothing is dropped: an item not shown today is still due tomorrow.

`correctionItems(answers)` takes the grades answered so far in the session, in order, and returns the distinct items whose latest grade is `wrong` or `unknown`, at most `CORRECTION_CAP`. Items over the cap are not lost: they are already due tomorrow.

`forecast` counts items by due day for the next days, counting overdue items on the first day.

## After a break

Nothing is reset and nothing is deleted. Overdue items return at most `REVIEW_CAP` a day, most forgotten first, and new muscles stay paused until at most `NEW_PAUSE_ABOVE` items are due. A late right answer grows from the days actually passed (at most twice the interval). The numbers and the simulation are in decision 0005.

## The numbers

Defined only in `constants.ts`, calculated in decision 0005: `REVIEW_CAP` 48, `NEW_CAP` 18, `CORRECTION_CAP` 12, `NEW_PAUSE_ABOVE` 24, `FORECAST_DAYS` 7, `MAX_INTERVAL_DAYS` 180, `FIRST_RIGHT_DAYS` 2, `AFTER_SHORT_DAYS` 3, `GROWTH` 2.2, `NEARLY_GROWTH` 1.2, `LAPSE_KEEP` 0.4, `LATE_LIMIT` 2.

## Simulation

`node src/lib/schedule/simulate.ts` prints the table of decision 0005: 1,440 items, 180 days, seed 7, a learner who answers right with a fixed chance (70% or 90%), every day, a week away or a month away.

## Tests

`schedule.test.ts`, written before the code:

- intervals grow after `right` and `nearly`, shrink after `wrong`, restart after `unknown`, and never pass the maximum;
- a bad example per rule: invalid time, invalid offset, invalid grade, unknown item ID, damaged state, clock going back;
- a week away and a month away: the day's load stays at the cap, no item is lost, new items are paused until the pile is small;
- by hand, over seeded random states: an item never appears twice in a session, `due` plus `backlog` equals the number of due items, review never changes another item, and the state survives `JSON.stringify` and `parseState`;
- the 180-day simulation stays under the cap on every day.
