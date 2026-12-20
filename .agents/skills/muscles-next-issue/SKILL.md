---
name: muscles-next-issue
description: Takes one ready GitHub issue in the Muscles project through build, checks and independent review to an open pull request. Use when asked to work on the next issue, a given issue number, or the backlog.
---

# Take one issue to an open pull request

1. **Choose.** Use the issue you were given, or the oldest open one. Either way it must be labelled `ready`, which only the owner adds, and its dependencies must be closed. If it is not, say so and stop.
2. **Claim.** Assign it, replace `ready` with `in-progress`, and branch from an up-to-date `main` as `issue-<number>-<short-name>`.
3. **Build** as the Captain in `agents/roles/captain.md`. Use the Designer first if anything visible changes. The Designer runs on Claude Fable only; in another tool, label the issue `needs-design` and stop.
4. **Run `pnpm verify`.** Fix what fails. If the same check fails three times, go to step 7.
5. **Get an independent check.** Write a brief with the issue text, the acceptance lines and the sources, without your reasoning. Commit, then run `pnpm agent:check peer-reviewer --author <your family> --brief <file> --diff main`. For content, also run `auditor` and `safety-reader`. They are independent, so run them at the same time.
6. **Repair** real findings and repeat steps 4 and 5, at most twice. If you reject a finding, record the evidence in the pull request.
7. **Hand over.** If everything passes, push and open a pull request with the template filled in, and label the issue `in-review`. If not, open it as a draft, label the issue `blocked`, and write what was tried and what is needed.

Stop there. A person merges. Also stop and ask when the next step needs a secret, a payment, a new licence, a production change or a new owner decision.
