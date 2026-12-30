# Contributing to Atlas Physics

Pick a problem below or open an issue describing a case you can reproduce. Include a small starting layout, launch velocity, observed result and expected result. If someone is already working on a change, coordinate before starting.

## First contributions

### Choose the active disc with the keyboard
In demo/play.js, let the user cycle through discs in either direction without a pointer. Update the visible selection, announce the selected disc to screen readers and document the keys. Check that the selected disc launches and replays correctly in every layout.

### Show a glancing collision example
Add a scene with two discs of different masses and an off-center contact. The play area should show both outgoing paths without an immediate wall bounce. Include a small engine test showing conservation of momentum along both axes.

### Test a ball passing just outside another disc
Extend test/arena.test.js with a near miss and a near hit at high speed. Use the same starting speed with a small difference in vertical separation. Verify the event count and the direction of motion for both cases.

### Provide a reduced-motion mode
Respect the system reduced-motion preference by hiding the trail and allowing explicit single-tick advances. Verify that the simulation result matches normal playback for a fixed number of ticks.

### Measure performance across scene sizes
Write a repeatable Node benchmark with a seeded setup for 8, 32 and 64 discs. Report clicks or renders separately from simulation time if you build a UI. Document the runtime and hardware. Keep timings out of pass/fail unit tests.

## Sending a change

1. Fork the repository and create a branch for one useful change.
2. Run `npm test` before editing. Add a regression test when changing physics.
3. Edit source files in src or demo. Run `npm run demo` to refresh atlas-demo.html.
4. Test the affected scene. For interface changes check a narrow screen, keyboard input and pointer input.
5. Open a pull request describing what you changed, why it helps and how you tested it. Credit collaborators and include only material you can share under the MIT license.

Please keep changes focused. Contributions are voluntary. A useful bug report is welcome even if you don't have a fix.
