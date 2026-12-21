# Changelog

All notable changes to this project are documented in this file.
The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/)
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.2.1] - 2026-12-21

### Changed

- On Android the game enters full screen when the phone is turned or on the first touch, without waiting for the start button.
- The rotate notice can switch to landscape by itself, even with auto-rotate off.
- On phones, papers use a larger, clearer typeface over almost the whole screen, and the pause menu fills the screen with every setting in view.

## [1.2.0] - 2026-12-21

### Added

- Touch controls for phones and tablets: floating stick, swipe to look, tap to use and swipe to turn wheels.
- Interface adapted to small screens, in landscape and portrait, with its own tutorial and controls page.
- Web app manifest and icons to add the game to the home screen.
- Full playthrough test with touch input.

### Fixed

- Wheels and plates could show the wrong position after several quick turns.

## [1.1.0] - 2026-12-21

### Added

- Inventory with objects and papers, opened with `F`.
- Pause menu with settings for volume, mouse speed, markers, image quality and full screen.
- Contextual tutorial and a controls page.
- Hold `Space` to highlight everything that can be used, plus a soft marker on nearby objects.
- Docker image, bundled Three.js and fonts, automated full playthrough.

### Removed

- On-screen buttons that could not be reached while the mouse was captured.

## [1.0.0] - 2026-12-21

### Added

- Six rooms, a story and an ending, played in first person.
- Lantern with three flames that change what is visible.
- Three-step hints and automatic saving.
- Room culling, pooled lights and adaptive resolution.

[1.2.1]: https://github.com/David-Raffo/albor-scape-room/releases/tag/v1.2.1
[1.2.0]: https://github.com/David-Raffo/albor-scape-room/releases/tag/v1.2.0
[1.1.0]: https://github.com/David-Raffo/albor-scape-room/releases/tag/v1.1.0
