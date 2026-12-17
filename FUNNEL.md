# FUNNEL — Fastest Bulk IBAN Checksum Validator in Node

Bismillah. Slug u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9.
Verified live via API 2026-12-17 ~18:25 WIB: free (entryFeeUsd null,
entryFeesUsd 0.00), open, acceptingSubmissions=true, 161 submissions,
no @namskuy entry, deadline 2026-12-21T04:00Z (11:00 WIB 21 Dec),
pot $2 top 3 ($1.00/$0.60/$0.40), opensAt 2026-12-17T10:59:15Z.

## Scoring model first (SKILL-UPGRADES solver gate)

program/v1, Node 22 main.ts. Pass EVERY hidden case, then least CPU
(trimmed mean, net of null-entry control) wins; later entry passes an
earlier one only if faster at 95% confidence. Repo <= 1 MiB, latest
entry counts (Force_Last), max 5 submits/UTC day, 1.9s wall cap/case.
Reference slower run 0.33-0.40s, null entry 0.16-0.22s on graders.
Exactness is the gate, CPU is the ranking — optimize only inside exact.

Practice case profile (95,189 lines, 2.70 MB): 49% valid, 79% pass
pattern+length (need mod-97), digits dominate bytes, spaces 11%.
Competitor titles on the board (source withheld, metrics withheld):
byte-loop / single-pass LUT / rare mod-97 variants — same family.

## Variants benched on practice (in-process, byte-identical required)

- A single-byte table, unroll 6, chunked %97: best 30.6 ms.
- B pair-table (2 bytes/step), unroll 3 pairs, chunked %97: best 27.8 ms.
- C branch digit-first: best 33.0 ms.
- D B + fast CCdd prologue: best 27.3 ms. E D + Buffer.set output: 28.9 ms.
- Combined-table encodings (AN / C2 single-load): 32.9 / 30.7 ms — worse.
Chosen: D. Unique twist vs plain byte loop: pair tables fuse
multiplier+addend+length per byte pair, invalid pairs add 100 to the
length counter so a bad byte branchlessly fails the 15..34 gate (a
plain -1 sentinel can wrap through %97 to 0 — caught in bench, one
practice line flipped VALID before the fix), and the rotation check
uses (rest*27 + first4) % 97 === 1 since CCdd expands to 6 digits.

## Correctness evidence

- Kit examples ex1-brief, ex2-edges, p1-practice: byte-identical.
- Fuzz 10,015 lines vs independent Python reference (3,000 generated
  valid IBANs incl. spaced/lowercase, 7,000 mutated/junk lines with
  unicode and punctuation, boundary lengths 15/34, empty/space lines,
  XX/00/99 check digits): 0 diffs. Empty input and no-trailing-LF ok.
- Antigravity: one test call, 429 RESOURCE_EXHAUSTED, reset ~101h40m —
  no verdict, honest. Judged vs brief + practice profile instead.
- Verifier: independent sub-agent, result recorded in research-memory.
- Grader-sim uid 65534 read-only x2: recorded in research-memory.

## Dimension vs yesterday's best

Solver category: pair-table fusion beats our previous single-byte
sprint entries (CSV dedupe family) by ~11% on the practice profile
while keeping the invalid-byte proof branchless.
