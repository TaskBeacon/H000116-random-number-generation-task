# RNG task logic audit — written before implementation

## 1. Paradigm Intent

User-supplied methods: at a fixed pace generate successive numbers from a specified set as independent random draws, avoiding habitual counting. Primary B1966 publisher abstract establishes self-generated numbers/letters and redundancy sensitivity to production rate; its full experimental methods were not retrieved, so this is an original keyboard/visual-paced adaptation, not an exact replication. Supporting TN1998 publisher PDF pp. 583–586 provides separate frequency, adjacency, pair, first-order difference and repetition-distance measures. No single executive-function score or norms.

## 2. Block/Trial Workflow

Instruction → practice start → 10 practice beats → main block start → 100 beats → rest/main block start → 100 beats → finish. No correctness feedback, digit history, digit examples or statistics visible during generation. One beat is one logical trial. Every beat has one `generation` phase for a nominal 1.0 s, independent of keypress. The visual metronome alternates a filled dark circle and a hollow dark circle at center; each change signals the next beat. First beat follows the start key immediately. All 0–9 digits allowed on every beat, including repeats. One first valid key is retained; subsequent keys within that beat ignored. No accepted key at close = missed beat. Held-key repeats are excluded by underlying keyboard semantics; release each response as taught.

Custom condition scheduling is justified by a required auditable beat-by-beat plan: each condition is a BeatPlan containing condition_id paced_rng, beat_index (1 based), is_practice, cue_id, nominal_onset_s, and beat_period_s. The BlockUnit-generated plan uses no experimental randomness: alternation and fixed timing must not be shuffled. `condition_weights: null`, no weighted policy; label alone cannot carry planned cue alternation, index and onset offset. Trial identity still uses `next_trial_id()`.

Timing does not promise calibrated physical onsets: fixed full-duration StimUnit captures retain their normal frame scheduling; software onset/close and response timestamps plus planned relative onset and measured cadence/drift are exported. No manual drawing or private timing methods. Device timing QC must be inspected before inferential use. QA/sim shorten counts and scale time only; human and browser use 1.0 s.

## 3. Condition Semantics

`paced_rng`: participant independently chooses a digit 0–9 after each visible change between central filled/hollow circle. Both cues mean exactly the same response rule; cue appearance is a metronome, not a manipulated factor. Neutral background, no target digits and no required correct answer. All Chinese instruction/start/end text and circle geometry come from config; no dynamic participant wording in trial code. Practice is separately tagged and excluded from main analyses.

## 4. Response and Scoring Rules

Digit keys from config task.key_list map to their integer values. The first valid key in [onset, close) counts; others ignored, not claimed to be fully logged. Validity is not random-generation correctness. Repeat selections are permitted. No reward, penalties, feedback or adaptation.

Per-beat measures: digit/null, missed beat, accepted response/RT, preceding paced-beat digit, ascending +1 / descending −1 / immediate same-digit flags, last-same-digit beat gap and valid-response gap. Ascending/descending adjacency, immediate repetitions, transition matrix and first-order differences include only successive *paced beats* both with valid responses. Omissions break adjacency, no last-to-first wrap and no wrap 9→0. This deliberately differs from the wrap convention in TN1998 and is labeled paced adjacency. Repetition gaps reference the previous occurrence of that digit, reporting both beat distance (retains omissions) and valid-response distance (explicit compact-sequence secondary measure). Reset everything at every block.

Block metrics: scheduled/valid/missed counts and missed proportion; 10 response frequencies; H = −sum(p log2 p); redundancy R = 100(1−H/log2(10)); eligible consecutive-beat pair count; ascending, descending, combined adjacency and immediate-repeat proportions with eligible-pair denominator; 10×10 transition counts and row conditional probabilities (unobserved source rows null); first-order differences −9…9; distributions and means of both repetition gaps. Undefined metrics return null; all omissions are not R=0. These are descriptive statistics; low R alone does not establish randomness. No Evans RNG scalar because its wrap convention is not the paced missing-data contract.

## 5. Stimulus Layout Plan

Generation has one 36 px radius circle at [0,0], dark outline 5 px, filled or white interior; no concurrent text. Instructions single center-anchored SimHei 26 px text, wrapWidth 1080 on 1280×800 white window. Start/end single 28 px block with explicit line breaks. Never show answer digits, counting examples, history or a live score.

## 6. Trigger Plan

Behavior mock driver. experiment_start 1; instruction_onset 2; block_start 10; generation_onset 20; digit response 30–39 (digit+30); missed beat 50; block_end 90; experiment_end 99. Phase/response/timeout via StimUnit; only lifecycle sends in main. Browser exposes matching event metadata, no physical trigger claim.

## 7. Architecture Decisions (Auditability)

Simple mode-aware main initializes PsyFlow, shows instructions, schedules practice/main blocks, runs thin generation units, saves framework rows and descriptive summaries. Pure utils houses required BeatPlan generation and sequence metrics, not scheduling/timing infrastructure. No adaptive controller. Stateful sequence accumulator owns only task metrics and block reset. No legacy fallback. No unrelated task protocol copied.

## 8. Inference Log

All implementation-specific values are inferred original adaptation: 0–9 instead of claiming B1966 exact number vocabulary; visual alternating circles rather than unverified original pacing modality; 1 Hz; 10 practice, two 100-beat main blocks; keyboard first-response policy; China localization/SimHei; layout; mock triggers and timing QC thresholds. User explicitly allows digit keys and requires fixed pace plus multidimensional metrics. TN1998 motivates metric families, while omission/no-wrap policy is explicitly adapted. Pilot comprehension, motor/keyboard effects and actual display timing before scientific use. No copyrighted stimulus material needed; circles are original primitives.

Timing audit amendment before gates: cadence/drift uses native generation_flip_time, a common high-resolution PsychoPy clock. The core.getAbsTime native epoch field is coarse and retained only as audit metadata. runtime_window_s means requested/scaled software duration, never measured physical period.
