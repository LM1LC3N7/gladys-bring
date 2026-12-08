# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [0.2.1] - 2026-12-08

### Changed

- Cover: the official logo of Bring! (with its trademark notice)

## [0.2.0] - 2026-12-02

### Security

- `ws` 8.23.1 in the lock (GHSA-37g9-w4hg-h9qr, memory exhaustion from unbounded pong replies; dependency of the integration SDK).

### Added

- Optional "Bring! API key" field in the advanced settings: empty, the
  built-in key of the Bring! app is used; filled, it replaces it, so a new key
  can be pasted if Bring! changes its own (see the guide). An invalid value is
  refused before any call, and the key is never logged.

### Changed

- Integration SDK 0.16 (no change for the lists).
- A refused sign-in, or a 401/403 from Bring!, now says in the status that the
  key of the Bring! app may have changed, with a pointer to the guide.
- Docs: which headers of the Bring! app the integration sends, and why.

### Fixed

- Docs: the outputs of the scene actions come from the variable list
  (`{{<step>.<action>.<key>}}`), not `{{<key>}}`.

## [0.1.1] - 2026-10-14

### Added

- Sign-in to a Bring! account with its email and password (sent to Bring!
  only); the session is kept in the Gladys configuration so a restart does
  not send the password again, and a refused password is never retried in a
  loop.
- Dashboard widget "Bring! shopping list": the items to buy of a list, an
  "Add" form, a "Check off" form listing the items and an optional one-tap
  item.
- Scene actions "add an item", "check off an item", "remove an item" and
  "read a list" (count and items as a comma-separated text).
- Scene triggers "item added", "item checked off" and "list emptied", from
  the lists read every 2 minutes (configurable, or off).
- Item names translated both ways with the Bring! catalog: "lait" is added
  as the catalog article "Milch" and shown as "Lait".
- "Test the account" button.

[Unreleased]: https://github.com/LM1LC3N7/gladys-bring/compare/v0.2.1...HEAD
[0.2.1]: https://github.com/LM1LC3N7/gladys-bring/compare/v0.2.0...v0.2.1
[0.2.0]: https://github.com/LM1LC3N7/gladys-bring/compare/v0.1.1...v0.2.0
[0.1.1]: https://github.com/LM1LC3N7/gladys-bring/releases/tag/v0.1.1
