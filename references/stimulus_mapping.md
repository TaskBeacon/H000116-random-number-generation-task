# Stimulus Mapping

## Mapping Table

| Condition | Stage/Phase | Stimulus IDs | Participant-Facing Content | Source Paper ID | Evidence (quote/figure/table) | Implementation Mode | Asset References | Notes |
|---|---|---|---|---|---|---|---|---|
| `paced_rng` | instruction / starts | instruction, practice_start, block_start | Chinese independent digit-draw instructions; 0–9; repeats allowed; respond once after each change | B1966 / user methods | Publisher abstract describes self-generation; user specifies pacing | psychopy_builtin | config stimuli | Original translation and keyboard adaptation |
| `paced_rng` | generation | filled, hollow | Single central filled or outline dark circle alternating each beat; no digit stimulus or output history | user methods / B1966 | Fixed pacing required; concrete visual cue is inferred | psychopy_builtin | config circle primitives | 36px radius; 1s full window, first response only |
| `paced_rng` | finish | good_bye | Chinese completion text, no randomness score | TN1998 | Multidimensional interpretation, no single score | psychopy_builtin | config stimuli | Inferred end screen |
