# Session Projects Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Render portfolio project cards from custom objects persisted in session storage.
**Architecture:** Keep the existing static HTML/CSS/inline JavaScript structure. Load/validate project data, build cards safely, then run existing count-dependent behavior.
**Tech Stack:** HTML, CSS, JavaScript, browser Web Storage; Playwright for development tests only.
**Spec:** docs/superpowers/specs/2026-12-13-session-projects-design.md

## Global Constraints
- At least three named default objects, each with title, summary, image URL and repository URL.
- Use JSON.stringify, sessionStorage.setItem, JSON.parse, DOM selection and a loop.
- Preserve the existing visuals, accessibility, theme, modal, skills and contact-draft behavior.
- README lists all runtime/development dependencies and run/test instructions.

## Review Focus
- Existing valid storage must win over defaults without being overwritten.
- Bad JSON, wrong shapes, and unsafe URL schemes must not break or inject into the page.
- Blocked reads/writes must still produce usable cards and existing controls.
- Zero/two/three/four stored projects must preserve resource visibility rules.
- Stored text containing markup must render literally; images must load.

## Task 1: Project data, storage and DOM rendering
- [x] Pin baseline; install the missing test-only dependency and run existing tests.
- [x] Add browser tests for first-load JSON seed, stored-data restoration, literal text, malformed/unsafe data recovery, denied storage, fresh sessions, and no duplicate cards on reload.
- [x] Adapt existing 0/2/3/4 count tests to seed session data instead of editing static markup.
- [x] Run tests and confirm intended failures before implementing.
- [x] Replace static cards with an empty grid; define objects, loadProjects(), and renderProjects(projects) before existing project counting. Run all tests.

## Task 2: Documentation and delivery
- [x] Add README.md and reproducible npm test setup, with Playwright as development-only dependency.
- [x] Verify in Chrome, including reload persistence and loaded images; capture the rendered result.
- [x] Run independent Standards and Spec review against the pinned baseline; verify and fix findings, then rerun affected checks.
- [ ] Commit and publish to the authorized repository; verify remote commit and GitHub Pages output; return repository link.

## Verification record

Original browser regression suite passed before changes. New tests failed before
implementation (missing JSON storage and ignored stored cards); the migrated
project-count test failed for zero saved projects. The full suite now passes:
existing regression coverage plus six new project tests. Chrome confirmed the
three parsed objects, image loading, and three cards after reload. Independent
Standards and Spec reviews both found zero actionable issues. Publication is the
remaining delivery step and will be recorded in GitHub commit/deployment history.
