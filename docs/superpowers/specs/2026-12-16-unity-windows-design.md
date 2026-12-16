# DiwaliPlay for Windows in Unity: plan

Status: waiting for your approval. No Unity code has been written.

## Goal

A Windows `.exe` of DiwaliPlay, written in C# with Unity, that plays smoothly on a large kiosk screen with a camera.

"Smoothly" means, on the event PC: the screen holds 60 FPS with many crackers bursting, and hands are tracked at least 30 times a second. These two numbers are my proposal.

## What does not change

- The online server (`diwaliplay.onrender.com`), login codes, scores and rewards.
- The web admin page and the mobile registration page.
- The Android app and the GitHub repo.
- The current Electron version, which stays usable until the new one passes.

Not included: a new admin screen inside Unity, new game features, and macOS or Linux builds.

## Approaches considered

| Approach | Trade-off |
|---|---|
| **Unity, C# (chosen by you)** | Strong effects. Everything on screen is rebuilt, and hand tracking needs proof. |
| C# with WPF | Normal Windows app, but weak for game effects. |
| C++ | Most control, most work. |

## What we can reuse

- **Android (Kotlin) code:** a second version of the same game logic (score, crackers, bombs, spin wheel, gestures), easier to translate to C# than the web code.
- **Its test data** (`core/game/src/test/resources/golden`): known inputs and results, to check that the C# version behaves the same.
- **Its sounds:** ready `.flac` files, so sounds need not be generated again. They are converted to `.wav` for Unity.
- **Images, branding and settings:** still come from your server.

Unity 6 (6000.4.7f1) is already installed on this PC.

## Main risk: hand tracking

There are two candidates. Step 1 decides between them.

1. **Unity Inference Engine** running a hand model on the graphics card. Official Unity package.
2. **MediaPipe Unity Plugin**, a community plugin. My understanding is that on Windows it runs on the processor only; to be confirmed in step 1.

If neither is at least as fast and as accurate as the current version, we stop and improve the current version.

## Steps

| Step | Work | Done when |
|---|---|---|
| 1. Speed test | Camera, two-hand tracking and heavy particles, both candidates | Frame rate and tracking speed are measured next to the current version. **You decide to continue or stop.** |
| 2. Game logic | Score, combos, timer, crackers, bombs, gestures in C# | Results match the Android test data |
| 3. Main game | Calibration boxes, 3-2-1, 35-second round, effects, sounds | A full round can be played with the camera |
| 4. Server | Code entry, session start and finish, settings, bombs, rewards | A trial code round and a real code round both work |
| 5. End screens | Photo, greeting card, spin wheel, feedback, Play Again | The whole flow runs start to end, repeatedly |
| 6. Kiosk and installer | Full screen, start with Windows, restart after a crash, private exit passcode, setup `.exe` | Installs and runs on the event PC |

Each step gets its own detailed task list before it is coded. Step 1 comes first, because its result can change the rest.

## Where it goes

`D:\Ayush\Diwaliplay Windows\unity`

## Rules

- The exit passcode is set by you and is not the trial code.
- If the internet is down, the game shows a clear message. Offline play is not included.
- An unfinished round is reported to the server as abandoned, as the current game does.
