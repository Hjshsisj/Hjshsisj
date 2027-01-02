# Atlas Physics

A dependency-free JavaScript library for simulating discs on a rectangular table. Aim a shot, preview its path in a copy of the simulation, and replay it from the same starting state. Works in a browser or Node.js.

## Related game: Atlas Rush

[Play Atlas Rush — free online ricochet game](https://atlas-rush.atlas-rush-game.workers.dev/). A browser-based competitive disc football game from the same developer, with pull-and-release aiming, wall rebounds and international 1v1 matches.

## Try a shot

Download [atlas-demo.html](./atlas-demo.html) and open it locally in a browser. It includes the library and needs no server, accounts or network connection.

* Drag back from a disc and release, or use the controls and select **Shoot**.
* **Break shot** illustrates momentum transfer through a group of discs.
* **Bank shot** shows how changing wall bounce changes a reflected path.
* **Head-on** launches two equal and opposite shots in the same tick.
* **Replay** restores the last shot and its settings. **Reset** restarts the layout.
* To use the keyboard, focus the table. Left and right change the angle, up and down change power, and Enter or Space shoots.

## Use it in your project

Copy [src/atlas.js](./src/atlas.js) and the [MIT license](./LICENSE) into your project. Import from a browser module or a Node ES module.

```js
import { Arena, preset } from './src/atlas.js';

const world = new Arena({ width: 640, height: 360 })
  .add({ id: 'cue', x: 90, y: 180, r: 18, ...preset.disc })
  .add({ id: 'target', x: 280, y: 180, r: 18, ...preset.ball });

const aiming = world.clone().launch('cue', 780, 0);
for (let i = 0; i < 60; i++) {
  const events = aiming.step();
  if (events.length) console.log(events);
}
console.log(world.tick, aiming.tick); // 0, 60

// The preview leaves the original state unchanged.
world.launch('cue', 780, 0);
world.update(1 / 30); // Two simulation ticks
console.log(world.bodies);
```

## API

Distances are in pixels, time in seconds and velocities in pixels per second. Positive y points down. Mass is relative. Drag multiplies velocity once per 60 Hz tick. A value of 1 keeps the speed constant between impacts.

| Call | Effect |
| --- | --- |
| `new Arena(options)` | Create bounds. Defaults are width 900, height 500, wall 0.85, restitution 0.9, maxSpeed 900 and stop 1. |
| `add({id,x,y,r,mass,drag,vx,vy})` | Add a disc. Supply a unique string id and a center inside the table. Radius defaults to 20, mass and drag to 1, velocities to 0. |
| `launch(id,vx,vy)` | Set a velocity capped at maxSpeed. Call on multiple discs before stepping to launch together. Initial velocities in add and post-collision velocities are uncapped. |
| `step()` | Advance one tick and return collision events in resolution order. |
| `update(seconds)` | Accumulate elapsed time and run whole ticks. Accepts 0 to 1 second per call. Returns all contacts from these ticks. |
| `clone()` | Make an independent snapshot, including the fractional tick accumulator. |
| `bodies`, `tick`, `settings` | Read copied body data, completed ticks and immutable settings. |

Every contact returns `{tick,a,b,axis,x,y}`. Names a and b identify the discs. For a wall, b is null and axis is the reflected coordinate. For a pair, axis is null. Coordinates are the center of disc a at impact.

## Design limits

The solver finds the earliest contact along each straight path and repeats for the rest of the tick. It checks all pairs, so it suits small scenes. It has no rotation, gravity or arbitrary shapes. Discs must start without overlap. Simultaneous contacts resolve sequentially in insertion order. Use the same insertion order and input ticks for repeatable results. Floating-point results may differ across platforms.

In tightly packed scenes, a tick can exceed 128 contacts. This throws a RangeError and the state may be partially advanced. Restore a saved clone before retrying with lower speeds or more space. The demo limits elapsed time to 100 ms per frame after a pause.

## Development

Use Node.js 20 or later. No dependencies to install.

```sh
npm test
npm run demo
```

The second command regenerates the standalone demo from the source files. See [Contributing](./CONTRIBUTING.md) for experiments and starter tasks.
