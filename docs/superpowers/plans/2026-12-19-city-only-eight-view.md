# City-only Eight-view Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Make all eight character directions visible, remove village scenery, use realistic traffic, and stop idle bouncing.

**Architecture:** Keep the Three.js engine. Centralize view selection, make the city the only world composition, and attach generated transparent car sprites to traffic collision groups.

**Tech Stack:** JavaScript, Three.js, PNG assets, Node verification scripts

**Spec:** `docs/superpowers/specs/2026-12-19-city-only-eight-view-design.md`

## Tasks

- [ ] Add failing assertions for city-only composition, eight-view runtime switching, realistic vehicle assets, and zero idle bounce.
- [ ] Add four generated transparent vehicle assets and render them on traffic groups.
- [ ] remove village houses/rural chunks and move services into the urban district.
- [ ] make idle motion stationary while preserving walking/performance movement.
- [ ] verify in browser, run regression checks, commit, and push `main`.
