# Spec: single-graph landing page

## Goal

A visitor landing on https://aaronliftig.github.io/TravelingSalesman/ immediately sees, on **one graph**,
how Aaron's own insertion algorithms compare with the exact optimum and with the textbook baseline:
**which algorithms are his, how far off each one is, and how much faster it is than the exact solver.**
Hovering an algorithm's entry highlights its path. Nothing on screen is filler text nobody reads.

## Decisions (made without explicit answers; veto any of them)

- D1 "Aaron's algorithms": Segment Distance, Midpoint Distance, Trig-Adjusted, Vacuum. These are labelled **Mine**.
  All four are shown and enabled by default.
  Cheapest Insertion is labelled **Baseline** (textbook method). Held–Karp is labelled **Exact** (the optimum).
- D1b Purpose: Aaron wants to know whether his algorithms are useful, so they are compared with the strongest
  **independent** heuristics whose time complexity is the same or better than his (his are O(n³) as implemented).
  Two **Benchmark** algorithms are added, both enabled by default:
  - **2-opt**: nearest-neighbour tour, then 2-opt improvement until no improving swap remains. Roughly O(n²) per pass,
    typically the strongest cheap heuristic in practice.
  - **Savings** (Clarke–Wright, depot = point nearest the centroid): O(n² log n), the strongest classic constructive
    heuristic. Does not use the convex hull.
  Christofides is out of scope (needs blossom matching; usually worse than 2-opt in practice).
- D1c Each scoreboard row shows the algorithm's time complexity (Mine and Baseline: O(n³); 2-opt: O(n²)/pass;
  Savings: O(n² log n); Exact: O(n²·2ⁿ)).
- D2 "How much faster" means faster than the exact solver (Held–Karp), for example `3,500× faster`.
  "How much off" means % longer than the optimal tour, for example `0.05% off`, or `optimal` when the gap is 0.
- D3 The Formula buttons, the Display dropdown, the Event log, the separate Ranking table, the stats card grid,
  header taglines, the footer blurb, the point-limit explainer and the algorithm paragraph are all removed.
  The formulas stay documented in README.md.

- D5 *(2026-12-24, after Aaron found the page too colourful and unclear about which algorithms are his.)*
  Ownership is shown by **grouping and one colour**, not by tags or per-algorithm colours. Cheapest Insertion moves into
  the benchmarks group (as the textbook method), so the groups are: **Proposed methods** (Segment, Midpoint,
  Trig-Adjusted, Vacuum), **Independent benchmarks** (2-opt, Savings, Cheapest Insertion) and **Exact optimum**
  (Held–Karp). This replaces the Mine/Benchmark/Baseline/Exact tags of D1.

- D6 *(2026-12-24)* **Professional, third-person wording.** No first person ("my", "mine", "I", "our") anywhere a
  visitor can read it: the page, README, code identifiers and comments. The project's own methods are called
  **Proposed methods** (code: `Proposed`), against **Benchmarks** and the **Exact optimum**. This overrides the
  "Mine"/"My algorithms"/"my best" wording elsewhere in this spec.

- D4 Spelling: always **Traveling** (one l, matching the repo name and URL), never "Travelling", in every file.

## Requirements

| ID | Requirement | Verification |
|----|-------------|--------------|
| R1 | The page has exactly **one** tour canvas. The points, the optimal tour (dashed, neutral colour) and every checked algorithm's tour (R6, R14) are drawn on it as overlays, coloured by group (R17). | System: count `canvas` elements in the DOM = 1. Screenshot shows all overlays. |
| R2 | *(Revised for D5.)* Beside the canvas (below it on narrow screens) a **scoreboard** in three headed sections, in this order: **Exact optimum** (at the top, as the reference), **Proposed methods**, **Independent benchmarks**. Each row has a checkbox (R6), the name, the time complexity (D1c), `% off` the optimum and `× faster` than exact. Rows are sorted best (shortest) first within each section. The Exact row shows the optimal length and its runtime. There are no ownership tags and no coloured side bars. | System: read the section headings and rows from the DOM; check grouping, sorting within sections, and that there are no tag chips or side bars. |
| R3 | Hovering a scoreboard row (or focusing it with the keyboard, or tapping it on touch) highlights that algorithm's path: drawn thicker, fully opaque and on top, with the other overlays dimmed. Moving off restores the normal view. Hovering the Exact row highlights the optimal tour. | System: hover each row in the browser and screenshot one hovered state; Tab-focus check. |
| R4 | A one-line **headline** above or beside the graph states the result for the user's algorithms, for example `Best proposed: Midpoint Distance — 0.00% off optimal, 3,500× faster than exact`. It updates on every run. | System: the text appears and changes when the seed changes. |
| R5 | "× faster" is a meaningful number: each heuristic's runtime is measured by repeating the run until at least about 5 ms has elapsed and dividing by the number of repeats, so it is never shown as 0 ms or ∞. It is shown to 2 significant figures with thousands separators. If an algorithm is slower than exact, it shows `N× slower`. | Unit: a node check of the formatter (`formatSpeedup`) on 0.5, 1, 3456.7 and 0.25. System: no `0.000 ms`, `Infinity` or `NaN` on screen across 5 random seeds. |
| R6 | *(Revised 2026-12-24, replaces the on/off toggle.)* Every algorithm always runs and always has its stats in the scoreboard. Each row has a **Show** checkbox that controls only whether its tour is drawn. An unchecked row is not greyed out. | System: untick a row and check that its stats stay and its line disappears; tick another and check that its line appears. |
| R14 | **Default view shows only the key tours.** After each run, the checked (drawn) set is exactly three tours: the optimal tour (**Exact**), the **best of the Independent benchmarks group** (2-opt, Savings or Cheapest Insertion) and the **best of Aaron's algorithms** (by length; on a tie, the first in scoreboard order). In 100-seed mode the two picks use average % off. Everything else is unchecked by default. The auto-picked heuristic rows carry a small label saying why (`best benchmark`, `best proposed`). | System: on 3 seeds, check that the drawn set equals the expected picks computed from the scoreboard numbers; check the labels. |
| R15 | **Pinning persists.** A row the user ticks stays drawn on later runs (Generate, Random, Run 100 seeds) on top of the auto picks. A row the user unticks stays hidden until they tick it again, even if it is an auto pick. | System: tick Savings, press Random twice and check it is still drawn; untick an auto pick, press Random, check it stays hidden. |
| R16 | **Hover previews any row.** Hovering, focusing or tapping any row, including an unchecked one, draws its tour highlighted (as in R3) for as long as the hover lasts. Leaving restores the checked set. Clicking the checkbox itself does not leave a sticky highlight. | System: hover an unchecked row, check that its line is drawn; move off, check that it is gone. Click a checkbox, then move the mouse away: no highlight remains. |
| R18 | **No first person** (D6) in anything a reader sees as prose: visible page text, README.md, code comments, user-facing strings, and identifiers that name the method group (`Mine` → `Proposed`). Short math/loop variables (`mx,my` coordinates, a `my` run id) are not prose and may stay; metrics.js stays untouched per the non-goals. | System: page `innerText` and README contain none of the words my/mine/our/we/I (case-insensitive, whole word); `grep -rniwE "mine|our|we" assets/` and a grep of comments for `my ` find nothing. |
| R19 | **Bulk show controls.** The scoreboard header has three small buttons: **All** ticks every row (every tour drawn, optimum included), **None** unticks every row (no tours drawn, points only), **Defaults** clears all user ticks and unticks so only the R14 auto picks are drawn. All and None count as user choices under R15, so they persist across Generate, Random and Run 100 seeds until changed or until Defaults. Hover preview (R16) still works in every state. | System: press each button and check the drawn set (8 tours / 0 tours / the 3 auto picks); press All, then Random: still 8; press Defaults, then Random: the auto picks for the new seed. |
| R17 | *(Revised 2026-12-24 twice: shades within each group; then a wider spread after Aaron found the greys indistinguishable.)* **Restrained colour, grouped by hue.** Each group has one hue family: the four proposed methods use **four shades of the warm family** (yellow → amber → orange → red-orange), the three benchmarks use **three shades of the cool blue family** (pale cyan → mid blue → periwinkle), no greys, and the optimum is a **light dashed** line. Within a group, shades differ in both hue and lightness, with **every pair at least 25 ΔE (CIE76) apart** and every shade has a contrast ratio of at least 3:1 against the canvas background. Each scoreboard row shows a short line sample in its exact shade next to the name. Hovering a row draws that one tour thicker and on top in its shade, and dims the rest. Directly under the graph a **one-line key** shows the three group styles with the words `proposed`, `benchmark`, `optimal`. No other colour on the page (no coloured tags, names, headline words or "optimal" text); the Generate button may use the warm hue. | System: collect the renderer's stroke styles (4 warm shades, 3 blues, 1 dashed); compute the pairwise ΔE (every pair ≥25) within each group and each shade's contrast against the canvas background; check that each row's line sample matches its stroke colour; the key is visible. Screenshot. |
| R7 | The controls are only: point count (slider + number), seed + Random, Generate, Run 100 seeds (R13), the scoreboard's All / None / Defaults buttons (R19), and replay (Play/Pause, Skip to end) of the insertion animation on the shared canvas. The point limit still exists and is shown compactly (for example `max 22`). | System: list the visible controls. |
| R8 | No filler text: none of the items in D3 are present, no visible text is smaller than 13px, and there is no explanatory paragraph longer than one line on the page. | System: the DOM has no event log/ranking table/formula buttons; computed font-size ≥ 13px for all visible text nodes. |
| R9 | No regressions: the exact optimum is still computed for every run, Generate and Random still work, there are no console errors, and the layout works at 1280×800 and 375×812 with no horizontal scroll. | System: console check; screenshots at both sizes; `scrollWidth <= innerWidth`. |
| R10 | README.md describes the page as it now is (no mention of removed panels). | Review: diff of README. |
| R12 | Both Benchmarks (D1b) run on the same points and appear on the graph and the scoreboard like every other algorithm, with their complexity (D1c). Each returns a valid tour (every point exactly once). 2-opt is never longer than its nearest-neighbour start. The replay animation shows their final tours (no step animation needed). | Unit: node check on ~50 random instances of 8–12 points: valid permutation for both, 2-opt ≤ NN length, both ≥ exact optimum. System: rows visible with `Benchmark` tag and complexity. |
| R13 | A **Run 100 seeds** button runs every algorithm plus exact on 100 random instances at the current point count (staying responsive, with a progress indicator) and shows, in the scoreboard, each algorithm's **average % off**, **worst % off** and **wins** (instances where it was shortest among the heuristics; ties count for all tied). The headline then states how the best of Aaron's algorithms compares with the best Benchmark on average. A single click on Generate returns to the single-instance view. | Unit: node check of the aggregation function (average, worst, ties-count-as-wins) on a fixed table. System: run it at 12 points, check that 100 instances are reported and the page stays responsive (the progress indicator updates). |
| R11 | Acceptance: Aaron opens the page, sees one graph, can tell at a glance which algorithms are his, how far off and how much faster they are, and hovering a row highlights its path. | Acceptance: run the page locally in the browser, screenshot default + hover states. |

## Non-goals

- No change to the algorithms, the metrics' maths or the exact solver.
- No new algorithms other than the 2-opt and Savings Benchmarks, no charts beyond the single tour graph, no build step or dependencies.
- No step-by-step mode or speed slider beyond what R7 lists.
- No convex hull outline, hull-midpoint markers or Vacuum contact arc on the graph; no Step, speed slider,
  All/None, time estimate, slow-run warning or Cancel button (reviewed with Aaron on 2026-12-24 and left out on purpose).
- Not deploying: pushing to GitHub Pages happens only after Aaron approves.

## Traceability (filled at review)

| ID | Evidence |
|----|----------|
| R1 | OK (re-review 3): 1 canvas; Exact (dashed) plus the checked tours are drawn as overlays (review3-default.jpg). |
| R2 | OK (re-review 3): headings in DOM order are Exact optimum > Proposed methods > Independent benchmarks. Rows are sorted by gap within each section on 5 seeds. No tag chips or side bars (rows contain only the checkbox, name, complexity and pick label). (review3-default.jpg) |
| R3 | OK: hover on Exact and Savings highlights and dims the rest (review-hover-*.jpg); real Tab key focuses a row, highlighted()=midpoint (review-tabfocus.jpg); blur gives null. |
| R4 | OK (re-review 3): the headline changes with the seed, e.g. seed 1 'Best proposed: Midpoint Distance…' and seed 100677 'Best proposed: Segment Distance — optimal tour, 380× faster than exact'. |
| R5 | OK: `node tests/units.js` formatSpeedup 0.5→2.0× slower, 1→same speed, 3456.7→3,500× faster, 0.25→4.0× slower. 8 seeds: no 0.000 ms/Infinity/NaN. Caveat: same-instance reruns vary ~2× (25–52×). |
| R6 | OK (re-review 3): unchecked rows keep their stats and are not greyed (review3-default.jpg). A real click ticking Vacuum drew it; unticking Cheapest hid it. |
| R7 | OK (re-review 4): visible controls are pointsRange, points, max 22, seed, Random, Generate, Run 100 seeds, Play/Pause/Replay, Skip to end, the All/None/Defaults buttons (#showAll/#showNone/#showDefaults) and the row checkboxes (R6). |
| R8 | OK (re-review 3): 0 visible text nodes <13px at 1024 and 375 wide, pick labels included; no removed panels. |
| R9 | OK (re-review 3): no console errors; scrollWidth 375/375 at 375×812 and 1009/1024 on desktop; Random and Generate work. |
| R10 | OK (re-review 4): README now says three independent heuristics, Cheapest Insertion is '(benchmark)' with no 'baseline', the colours are described as warm/cool shades, and All/None/Defaults are documented. Re-review 3: README 'Using the Lab' gives the section order Exact > Proposed > Independent benchmarks, the 3 line styles plus key, and the picks, and describes the 3-tour default, the pick labels, the Show checkbox persistence, hover on unticked rows and batch picks using averages. |
| R11 | Not checked here: needs Aaron's own look. Default and hover screenshots are in docs/specs/evidence/review-*.jpg. |
| R12 | OK: units.js has 50 instances (n 8–12) where both tours are valid, 2-opt ≤ NN and both ≥ exact; 2-opt beat NN strictly in 42. Both rows sit under Independent benchmarks with their complexity (re-review 3). |
| R13 | OK (re-review 3): 100 of 100 done; headline '100 seeds — best proposed, Vacuum: 1.08% off on average vs 0.29% for Cheapest Insertion (best benchmark)'; Generate gives mode=single. |
| R14 | OK (re-review 3): on seeds 1, 794484, 100677 and 977978 the drawn set matched the picks I computed. On 100677 Cheapest Insertion wins the benchmark group outright (optimal vs Savings 2.17%) and is drawn as `best benchmark`. In batch mode the picks (cheapest, vacuum) matched the averages. Unit test 'Cheapest Insertion is in the benchmarks group' passes; no unit test covers batch mode. |
| R15 | OK (re-review 3): Vacuum, ticked with a real click, stayed drawn over Random ×2 (583630, 17513). Unticked auto pick Cheapest stayed hidden on the next seed, where it was the benchmark pick again (drawn=exact,segment,vacuum). |
| R16 | OK (re-review 3): real-mouse hover on unchecked Savings drew it, hl=savings (review3-hover-unchecked.jpg); real click on the Vacuum checkbox, then moving away gives hl=null, activeElement=BODY. Earlier: hovering unchecked Midpoint drew it highlighted (review2-hover-unchecked.jpg); leaving gives highlighted()=null. A real mouse click on a checkbox then moving away gives hl=null, activeElement=BODY. |
| R17 | OK (re-review 4): units.js tests all within-group pairs (min ΔE76 29.9 seg↔mid), each shade vs the optimum, and contrast against PALETTE_BG #0b0e13, which equals the CSS canvas background (min 4.5:1 vacuum). Independent Python sRGB→Lab check: seg↔mid 29.9, twoopt↔savings 36.1, cheapest↔exact 31.9, all matching. The canvas uses 8 stroke styles across default/hover/replay: 4 warm, 3 cool, 1 dashed #e6eaf0. Each row's `.sample` equals its stroke. Colour sweep: nothing outside neutrals + palette. Key reads 'proposed benchmark optimal' under the canvas. Note: Savings #c0a0ff is a light periwinkle, while the spec says 'indigo'. |
| R18 | OK: whole-word my/mine/our/we/I/me/us appear 0 times in page innerText in single and 100-seed mode, and 0 times in README. `grep -rniwE "mine\|our\|we" assets/ index.html` is empty; no comment contains 'my'. Re-review 4: still 0 in page text, README and the grep. |
| R19 | OK (re-review 4): All/None/Defaults gave 8/0/3 checked rows and 8/0/3 strokes. All then Random: still 8. Defaults then Random: drawn = new picks (cheapest,exact,vacuum). None persisted through Run 100 seeds (100 done, 0 drawn) and Generate. Real-mouse hover after None drew Segment (review4-none-hover.jpg). units.js bulk tests (4) pass. |
