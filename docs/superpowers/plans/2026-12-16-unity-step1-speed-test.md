# Unity Step 1: Speed Test Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Measure whether Unity can track two hands and draw heavy effects at least as well as the current version, on this PC.

**Architecture:** One throwaway Unity scene with two interchangeable hand trackers behind one interface, a particle load, and a CSV log.

**Tech Stack:** Unity 6000.4.7f1, C#, `com.unity.ai.inference`, MediaPipeUnityPlugin 0.16.3.

**Spec:** `docs/superpowers/specs/2026-12-16-unity-windows-design.md`

## Global Constraints

- Targets: 60 FPS on screen with many crackers, hands tracked at least 30 times a second.
- Project folder: `unity/`. Test camera: Brio 300 at 640x480. Graphics: RTX 3050.
- You decide to continue or stop after the numbers.

## Review Focus

- Camera missing or busy: show a message, do not freeze.
- Unity picking the Intel graphics instead of the RTX 3050: the log records which was used.
- One hand or no hands: counts stay correct.
- Dim room: record the lighting with each run.
- Editor numbers differ from the `.exe`: measure the built `.exe` only.

## Tasks

### Task 1: Project, camera, particles and log
**Files:** Create `unity/Assets/SpeedTest/{CameraFeed,ParticleLoad,PerfLog}.cs`
**Produces:** `CameraFeed.Texture : WebCamTexture`; `PerfLog.Record(float frameMs, float trackMs, int hands)`; CSV columns `tracker,gpu,seconds,fps,trackHz,trackMs,hands`
- [ ] Test: `PerfLog` summary of frame times 10, 20, 30 ms gives 50 FPS. Run, see it fail, implement, see it pass.
- [ ] Build the `.exe`; the camera picture and 5,000 particles show.

### Task 2: Inference Engine tracker
**Files:** Create `unity/Assets/SpeedTest/{IHandTracker,InferenceTracker}.cs`
**Produces:** `interface IHandTracker { bool TryTrack(Texture frame, List<Vector2[]> hands); }` with 21 points per hand, up to 2 hands
- [ ] Test: the model repository's `hand.jpg` gives 1 hand with 21 points. Run, see it fail, implement, see it pass.

### Task 3: MediaPipe tracker
**Files:** Create `unity/Assets/SpeedTest/MediaPipeTracker.cs`
**Consumes:** `IHandTracker`; model `public/models/hand_landmarker.task`
- [ ] Same image test. Run, see it fail, implement, see it pass.

### Task 4: Measure and compare
- [ ] Run each tracker in the `.exe` for 60 s with two hands moving.
- [ ] Run the current version the same way and read its performance panel.
- [ ] Write the numbers to `docs/superpowers/specs/2026-12-16-speed-test-results.md`.
