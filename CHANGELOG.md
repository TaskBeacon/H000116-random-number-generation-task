# CHANGELOG

## Unreleased

### Changed
- Record participant, mode, synthetic status and the actual per-block seed on every beat.

### Fixed
- Isolate short diagnostic schedules from participant runs and check the beat plan before acquisition.
- Use monotonic stage timestamps for browser cadence.

## [0.1.0] - 2026-08-31
### Added
Original Chinese visual-paced keyboard RNG adaptation; fixed whole-beat windows, separate practice, omission-aware multidimensional statistics and timing audit. No clinical validity or original replication claims.
### Changed
Timing QC uses high-resolution native flip_time, preserving coarse epoch fields separately.
### Fixed
Undefined metrics remain null and omitted beats never bridge adjacency.
