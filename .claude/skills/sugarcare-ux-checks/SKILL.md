---
name: "sugarcare-ux-checks"
description: "UX edge-case and usability checks for DM Pro screens, flows, prototypes and pen.dev prompts, built from Nielsen Norman Group guidance. Use at Define, Design and Polish, and whenever reviewing a prototype or screen."
---

# SugarCARE UX checks (DM Pro)

Checks that catch workflow gaps **before** build — the kind design-critique misses ("calls go where when a caller is marked absent mid-shift?").
Built from free Nielsen Norman Group (NN/g) articles, rewritten in our own words for DM Pro. Links at the bottom — read the article when a check is unclear. Never paste NN/g text into our docs.

**DM Pro rules always win over general advice** (section G). Example: NN/g says show record details in a side panel — but a Caller must never see clinical or money data there.

## When to run

| Stage | What to run |
|---|---|
| Define (spec, plan, flow rules, API rules) | A + B on the main tasks, before any screen exists |
| Design (pen.dev prompt, prototype, chat demo) | A + B + C + D on every new screen/flow, before sending — always B24–B27 |
| Build report or screenshots back | B (always B16 + B17 + B24–B28) + C9 on every error message the build added |
| Polish (prototype review) | full run, rate severity (E), report (F) |
| Every Claude Code build prompt | carries B24–B28 as test lines (expected vs actual) |

**Re-run on every change.** A new filter, default, sort order, button, label, status or rule is a change. Once per topic is not enough. Every reply that used this skill ends with a `Checked:` line saying what was checked and what was skipped.

Runs alongside design-critique (layout, hierarchy), accessibility-review (contrast, keyboard) and ux-copy (wording). This skill is about **tasks and cases**, not looks.

## How to run (in order)

1. **Pick one task + one role + one device.** e.g. "Calling manager marks a caller absent, desktop". One at a time.
2. **Write the goal apart from the steps.** Goal: "every one of her calls still gets made today". Steps: open Team → … The goal judges the design, the steps don't.
3. **Walk it step by step** with the 4 questions (A).
4. **Run the edge-case pass** (B). This is the part that finds most problems.
5. **Sweep the 10 heuristics** (C) and the pattern checks (D) that apply.
6. **Rate each issue** 0–4 (E) and **report** (F).
7. **Second role — never skip:** run the same scenario from the person on the other end (the patient on the phone, the caller who receives the moved calls, the admin who approves). Write down what THEY would say or do, in their words, and check the screen can record it (B24). Handoffs and real-life answers break here. If that role's screen isn't in the prototype, log it as a gap: "receiver never told" is still an issue.

---

## A. Step-by-step walkthrough (at every step, as the named role)

1. Will they **want** to do this step — do they see it moves them toward the goal?
2. Will they **notice** the control that does it?
3. Will they **connect** that control to what they want (label says the result)?
4. After acting, will they **see it worked** and what happens next?

Any "no" = an issue. Do this on prototypes, early.

## B. Edge-case pass (every flow, every time)

**Core six**
1. **Names who/what** — does every menu item, button and title name the person and count? ("Move Rinsha's 14 calls", not "Move calls"; "Change Rinsha's shift today", not "Change today's shift".)
2. **Next step on the same screen** — if the action creates follow-up work (calls need an owner, a slot opens up), can it be done in the same panel?
3. **Already started** — what if it happens mid-way: mid-shift, mid-call, half-filled form, patient already checked in, call already ringing? Does the action **wipe work already done** (absent from now must keep calls made this morning)? Can a time be set **before now** (shift end 8:30 when it's 10:30) — and what happens to what's left?
4. **Time range** — today only? tomorrow? several days? a date range? next month? Recurring? What happens at the end date? A choice of 2–3 fixed times is never enough on its own (see B25).
5. **Undo** — can it be reversed, by whom, for how long? If not reversible, is it confirmed with the exact effect? For records that lock (posted, paid, closed), is there a **correction path** (void, credit note, reopen with a reason)?
6. **Empty and gaps** — nobody available, zero items, a clinic left uncovered, missing phone number, no doctor on that day. **The list is finished:** what does the person see, and where does the next work come from?

**Real-life mess** (from NN/g "edge cases")
7. **Two people, one record** — two coordinators editing the same patient; manager moves a call the caller has just opened; two tabs paying the same bill. Who wins, is it shown, and is anything silently dropped?
8. **Shared phone / shared PC** — family members on one number; two staff on one desk login.
9. **Slow or no network** — rural clinic Wi-Fi drops mid-save. Is save status visible? Is the draft kept on the device?
10. **People change** — staff renamed, deactivated, moved clinic, role changed. Do past calls, records and links still read correctly?
11. **Recover without admin** — wrong clinic picked, locked out, wrong outcome logged, typo in a quantity: can staff fix it themselves, or is the path to an admin clear?
12. **Interruptions** — phone rings or patient walks in mid-task. Draft autosaved? On return, is it clear which patient is open and what's left? Does browser Back wipe the work?

**Handoffs** (NN/g has no article on this — our own checks)
13. **Work moving between people** (reassign, absent, leave, shift change, approval): is every item given an owner? Can it go to several people with counts? Does the person receiving it get told (a count on their home)? Does the person losing it see where it went? Is anything **due before the new owner is free** (overdue callback → someone who starts at 1 pm)? Does **undo** say what happens to items already moved? Does the sender see "waiting" and, if sent back, why?
14. **Role or permission boundary** — would the new owner be allowed to see this item? (Caller can't take a coordinator patient; coordinator patients never go to the calling team; a pharmacist sees only pharmacy data of their own clinic.)
15. **Background changes** — if the system or another person changes your work (calls moved out, slot cancelled, list reopened, receipt voided), are you told instead of items silently vanishing?

**Whole day and way back** (added 20 Oct 2026)
16. **Run a whole shift** — walk start of day, middle, list finished, end of shift (cash close, hand over), next morning. What do they see, what do they do next, does work come in by itself? A lead, call or item that can sink out of sight starts at severity 3.
17. **Every filter has a way back** — active filters visible as chips with "Clear all"; an empty result offers "Clear search and filter"; a time filter (12 h default) never hides older work that is still waiting.

**Money, stock and approvals** (added 28 Oct 2026, from the pharmacy build)
18. **Units** — is it clear what each number counts (packs, loose tablets, base units, rupees)? Physical counts are "5 packs + 4 loose". A unit that can be misread is a [4].
19. **After a close or lock** — what happens to actions after a day close, posting or void (cash after cash close, edits after posting)? Refused with the time and who can reopen?
20. **Separation of duties** — the person who made or last edited something can't approve it (superadmin exempt); only a sent item can be approved.
21. **Blind where it matters** — during a stock count, the counter can't see the system quantity on any screen they can open (Stock, Ledger, reports).
22. **Shared master data** — a change that affects every clinic (GST, pack size, fridge-only) is superadmin-only, and the superadmin is told every clinic affected.
23. **Order of operations** — a step that must come first is enforced with a plain message and a link (no receipts before opening stock is posted).

**Real answers, any date, same as live, save checks** (added 2 Nov 2026, from the caller Calls page demo — a callback offered only "In 1 hour / 5 pm / tomorrow 10 am", no calendar, and Save hid the missing section under the sticky bar)
24. **The other person's real answers fit** — for every choice list (call results, reasons, call-back times, cancel reasons), write at least 5 things the patient or other person would really say, in their words ("call me after I'm back from the Gulf next week", "after salary on the 15th", "after my son's wedding", "only Saturdays", "tonight at 7"). Each one must be recordable without a workaround. Options are built from their side, not from what is easy to draw. A real answer the form can't take is a [3]; if it leads to a wrong or lost call, a [4].
25. **Any date, not only presets** — wherever a date or time is asked (call back, check again, new visit, leave, follow-up, expiry), quick chips for the common picks PLUS "Pick a date" with our own calendar (no browser date picker) across the real range (call back 30 days, new visit 60 days, follow-ups months). Closed days, doctor-away days and past times are shown crossed out with the reason, never just missing. Time lists show every slot of the day, past ones off for today.
26. **Same as live, field by field** — before showing any demo, prototype or build, open the live screen or its code and compare every field, option list, wording and range. Anything fewer, renamed or different is written in the reply with why. Never rebuild a live part from memory; copy its options from the code. Never guess option lists (reasons, statuses) — take them from live or ask.
27. **Save checks every time** — tap Save with each required field empty, one at a time: the missing field or section turns red with its message right there, the screen scrolls to the first missing one and focuses it, nothing is hidden under a sticky bar (scroll margin), the "still to do" line jumps there too, the red clears as soon as it is fixed, and everything typed stays. Run this in demos and in every build's tests.

**Every status leads somewhere** (added 9 Nov 2026, from the central pharmacy desk — a "Picked" request had no button to Pack anywhere; two parallel sessions each built half, and the click-through typed the Pack page URL so nobody saw the dead end)
28. **Next step from every status, by tapping only** — list every status the record can be in (new → … → finished, plus short / cancelled / sent back) and every role that touches it. For each status × role write: who acts next, and the button on a screen they can reach that takes them there (or "finished"). A status with no way forward for the person who must act is a [4]. Walk one record from first status to last by **tapping only** — the first page is the only typed link. A step reached only by typing a URL counts as missing.

## C. The 10 heuristics as DM Pro checks

1. **Show what's happening** — every tap gives instant feedback (no double-click on "Reassign"); slow jobs show progress; before a big action the current state is shown (how many calls, whose).
2. **Staff words** — labels in clinic language, no database terms or codes; screens follow the real clinic order (booking → check-in → vitals → doctor → billing); words tried on a real coordinator or caller.
3. **Exit and undo** — visible Undo that doesn't vanish in seconds; Back goes one step and never wipes a form; Cancel vs Close clear (does X discard?); phone Back closes the panel, not the page.
4. **Same everywhere** — one word = one meaning across roles ("visit" vs "appointment"); same buttons, date and phone formats (dates "26 Oct 2026", expiry "Oct 2026"); same status shown to every role for the same item.
5. **Prevent errors** — block impossible values (follow-up before visit date, HbA1c 90); search-as-you-type to stop duplicate patients; preview broad changes ("12 calls move to Nithin"); warn about limits while typing, not on submit.
6. **Show, don't make them remember** — patient, clinic, doctor stay on screen across steps; icons have labels; recent patients offered; after an interruption the last result and next step are visible.
7. **Fast for experts, simple for new staff** — bulk actions available but ignorable; app remembers last clinic/filter; each role lands on its top task. Quick chips for common picks, but the full choice (any date, any reason) always one tap away (B25).
8. **Only what this role needs on this step** — one clearly strongest button; rare options behind "More"; clickable vs plain text look different.
9. **Errors that help** — next to the field, not colour alone, plain words, says how to fix, names the line or item, keeps what was typed, no blame ("invalid"); never in a toast; never promises what may not be true ("Nothing was lost"); never points to a screen that doesn't exist yet; the screen takes the person to it (B27).
10. **Help in place** — a hint beside the field beats a tour; tours skippable and findable later.

## D. Pattern checks

**Panels and dialogs**
- Actions that need the list in view (Mark absent, Move calls) use a side panel, not a blocking modal.
- Modal only for destructive/irreversible steps or must-have input. No panel on panel, no modal on drawer.
- Long panel task → make it a page. Panel has a visible Close; check its phone version (usually full screen).

**Confirm vs undo**
- Confirm only for serious or permanent actions, never routine ones.
- Confirm says the exact effect (who, how many), not "Are you sure?"
- Buttons name the outcome ("Mark absent and move 14 calls" / "Keep"), safe option has default focus.
- Prefer Undo over confirm when the action can be reversed; often both.

**Tables and bulk**
- First column readable (name + short detail), not an ID. Columns ordered by what this role needs.
- Active filters visible as chips with "Clear all". Header and name column stay fixed on scroll, phone included.
- 1–2 row actions inline, rest in a labelled menu. Opening a row uses a side panel so the list stays visible.
- Bulk: row checkboxes + select all (say whether "all" = this page or every filtered row); action bar shows "12 selected"; feedback + Undo after.

**Forms**
- Remove any field that can be filled later or pulled from existing data.
- One column; labels above fields on phone; fields in the order staff collect them; Tab follows that order.
- 2–3 options → radio buttons, not a dropdown. Format shown before typing (10-digit phone).
- Required fields marked. No placeholder-only labels, no Reset button.
- Every choice list passes B24; every date or time passes B25; Save passes B27.

**Dates and times** (added 2 Nov 2026)
- Quick chips + "Pick a date" calendar; month arrows; today marked; selected day shown in words ("Saturday 14 November 2026").
- Range fits the task; off days crossed out with a reason in the label ("Sun · Clinic closed", "Thu · On leave").
- "Pick the day first" before times; past times off today; changing the day clears a time that no longer fits.

**Empty, loading, failed**
- Loading, "nothing here" and "failed to load" look different. "Nothing here" never flashes during load.
- Empty message says why ("No calls for Edappal today") and gives a direct button. Failed offers "Try again".

**Messages**
- Right type: status chip (passive), field error (input), notification (event). Few chips per row.
- Routine success non-blocking; blocking alerts only when a response is needed.
- Completion messages say what happened ("32 moved, 3 skipped — why") and stay until dismissed.

**Toggles and defaults**
- Toggle acts instantly (no Save). Inside a form with Save → use checkboxes.
- Toggle label names the on-state ("Exotel calling"), clear without colour alone.
- Defaults = most likely value (own clinic, today) — **but leave blank where a wrong default could cause a clinical, billing or assignment error** (see G).

**Numbers and reports** (our own checks)
- Every % shows what it is "out of", and that number is on screen. Check the maths on the sample data.
- Column names say what's counted in staff words ("Showed up", "No-show", "Show rate"), not "Came".
- "Missed" vs "still to come": nothing due later today counts as missed.
- Credit is clear when work moved between people (who gets the booking?).
- From a bad number, can the user open the list behind it and act (e.g. call the no-shows)?
- Totals that must agree (ledger vs stock, report closing vs stock, cash expected vs counted) show a red notice when they don't.
- Phone: first column sticky or one card per row; no cut-off key numbers.

**Queues and lists** (added 20 Oct 2026)
- Where does the next item come from? What happens when the list is empty? Does finished work leave the list? Can anything wait unseen behind a filter or a time window?

**Status over time**
- Latest status first, history below. Plain words ("Moved to Fathima"), never codes.
- Multi-day states (5-day leave) show the end date and update as days pass.

## E. Severity (rate each issue)

Weigh **how often** it happens, **how bad** when it does, and **does it keep hitting** the same staff.

| Score | Meaning | Action |
|---|---|---|
| 0 | Not a problem | drop |
| 1 | Cosmetic | fix if time |
| 2 | Minor | low priority |
| 3 | Major | fix before handoff or deploy |
| 4 | Catastrophe — wrong patient, lost call, wrong stock or money, data seen by wrong role | must fix before build or deploy |

Anything touching patient safety, money, stock or who-sees-what starts at 3. A real answer the form can't record (B24) or a missing calendar where people name dates (B25) starts at 3.

## F. Report format (Jithin's style)

Short bullets, plain words, most severe first:

`[sev] Screen › element — problem (check) → fix`

e.g. `[3] Call form › Call back — only 3 fixed times, "after the 15th" can't be saved (B24, B25) → Today / Tomorrow / Pick a date + all times`

End with: what passed, the top 3 fixes, and anything needing sign-off (Dr. Rakesh for clinical, Nirmal for patient data). Then the `Checked:` line — it must name B24–B27 for any form or demo.

## G. DM Pro house rules (override NN/g where they clash)

- 14px minimum text (dense tables excepted). **12px only for secondary labels inside tight controls** — calendar cell sub-labels, chip counts, badges, eyebrow labels; main text, button labels and error messages are always 14px or more. **44px minimum tap targets** on phone. Test at 1440px and 390px, light and dark.
- No browser date picker — use our own select/range control or calendar (expiry = Month + Year).
- **No system suggestions for call assignment** (Nidhin's rule): reassignment boxes start empty; the manager chooses.
- Caller never sees clinical or money data anywhere — pages, side panels, search, tooltips.
- Coordinator patients never route to the calling team.
- Prototypes and tests use test accounts and made-up patients only (DPDP).
- Never guess option lists, medicine or clinical data — copy from live or ask the right person.
- Malayalam: native reader checks copy; clinical lines → Dr. Rakesh.
- Warnings use amber. Orange (#E86A1A) is for the logo and signature rule only; don't read amber status icons as brand orange.

---

## Sources (NN/g, free articles)

- 10 Usability Heuristics — https://www.nngroup.com/articles/ten-usability-heuristics/
- Visibility of System Status — https://www.nngroup.com/articles/visibility-system-status/
- Match Between System and Real World — https://www.nngroup.com/articles/match-system-real-world/
- User Control and Freedom — https://www.nngroup.com/articles/user-control-and-freedom/
- Consistency and Standards — https://www.nngroup.com/articles/consistency-and-standards/
- Recognition vs Recall — https://www.nngroup.com/articles/recognition-and-recall/
- Flexibility and Efficiency — https://www.nngroup.com/articles/flexibility-efficiency-heuristic/
- Aesthetic and Minimalist Design — https://www.nngroup.com/articles/aesthetic-minimalist-design/
- Help and Documentation — https://www.nngroup.com/articles/help-and-documentation/
- Avoiding Unconscious Slips — https://www.nngroup.com/articles/slips/
- Avoiding Conscious Mistakes — https://www.nngroup.com/articles/user-mistakes/
- Error-Message Guidelines — https://www.nngroup.com/articles/error-message-guidelines/
- Confirmation Dialogs — https://www.nngroup.com/articles/confirmation-dialog/
- Severity Ratings — https://www.nngroup.com/articles/how-to-rate-the-severity-of-usability-problems/
- How to Conduct a Heuristic Evaluation — https://www.nngroup.com/articles/how-to-conduct-a-heuristic-evaluation/
- Cognitive Walkthroughs — https://www.nngroup.com/articles/cognitive-walkthroughs/
- The Edge Cases that Break Hearts — https://www.nngroup.com/articles/edge-cases/
- Task Analysis — https://www.nngroup.com/articles/task-analysis/
- Scenario Mapping — https://www.nngroup.com/articles/scenario-mapping-personas/
- Wireflows — https://www.nngroup.com/articles/wireflows/
- Journey Mapping 101 — https://www.nngroup.com/articles/journey-mapping-101/
- Designing for Waits and Interruptions — https://www.nngroup.com/articles/designing-for-waits-and-interruptions/
- Serial Task Switching — https://www.nngroup.com/articles/serial-task-switching/
- Status Trackers and Progress Updates — https://www.nngroup.com/articles/status-tracker-progress-update/
- UI Copy: Command Names — https://www.nngroup.com/articles/ui-copy/
- 8 Guidelines for Complex Applications — https://www.nngroup.com/articles/complex-application-design/
- Data Tables — https://www.nngroup.com/articles/data-tables/
- Bulk Actions (video) — https://www.nngroup.com/videos/bulk-actions-design-guidelines/
- Empty States in Complex Apps — https://www.nngroup.com/articles/empty-state-interface-design/
- Web Form Design — https://www.nngroup.com/articles/web-form-design/
- Required Fields — https://www.nngroup.com/articles/required-fields/
- Indicators, Validations, Notifications — https://www.nngroup.com/articles/indicators-validations-notifications/
- Modal & Nonmodal Dialogs — https://www.nngroup.com/articles/modal-nonmodal-dialog/
- Bottom Sheets — https://www.nngroup.com/articles/bottom-sheet/
- Toggle-Switch Guidelines — https://www.nngroup.com/articles/toggle-switch-guidelines/
- The Power of Defaults — https://www.nngroup.com/articles/the-power-of-defaults/

Last updated 9 Nov 2026 (B28 every status leads somewhere, tap-only walk; added to the build-report and build-prompt rows). Before that 2 Nov 2026 (G: 12px allowed only for secondary labels inside tight controls — calendar cells, chip counts, badges, eyebrows. Earlier the same day: B24 real answers fit, B25 any date + calendar, B26 same as live field by field, B27 Save checks every time; step 7 second role never skipped; Dates and times pattern; severity for B24/B25). Before that 28 Oct 2026 (B6 list finished, B16–B17 restored, B18–B23 money/stock/approvals, C9 wording, Queues and lists, 44px + amber house rules, build-report stage). Add new NN/g articles here when a review finds a gap.