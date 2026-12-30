import test from 'node:test';
import assert from 'node:assert/strict';
import { Arena, HZ, preset } from '../src/atlas.js';
const near = (a,b) => assert.ok(Math.abs(a-b) < 1e-6, a + ' != ' + b);
const scene = () => new Arena()
  .add({id:'a', x:200, y:200, ...preset.disc})
  .add({id:'b', x:400, y:200, ...preset.ball});
const single = opts => new Arena({width:200,height:200,stop:0,wall:1})
  .add({id:'a', x:100, y:100, r:10, ...opts});

test('reject invalid inputs, duplicate ids and initial overlap', () => {
  for (const opts of [{wall:1.1},{stop:NaN},{width:0}]) assert.throws(() => new Arena(opts));
  for (const opts of [{mass:0},{r:-1},{x:0},{vy:Infinity},{drag:1.01}]) assert.throws(() => single(opts));
  assert.throws(() => scene().add({id:'a',x:80,y:80}));
  assert.throws(() => scene().add({id:'c',x:200,y:210}));
  assert.throws(() => scene().launch('missing', 0, 0));
  assert.throws(() => scene().update(-0.2));
  assert.throws(() => scene().update(2));
});
test('caps launch magnitude without skewing aim', () => {
  const [a] = single().launch('a',3000,4000).bodies;
  near(a.vx,540); near(a.vy,720);
});
test('friction and launch match 60 Hz reference values', () => {
  const w = scene().launch('a',840,0);
  w.step();
  near(w.bodies[0].x,214); near(w.bodies[0].vx,840*0.96);
});
test('swept test catches a fast ball crossing a small target', () => {
  const w = new Arena({restitution:1})
    .add({id:'a',x:50,y:80,r:1,vx:18000}).add({id:'b',x:100,y:80,r:1});
  assert.equal(w.step()[0].b,'b');
  near(w.bodies[0].vx,0); near(w.bodies[1].vx,18000); near(w.bodies[1].x,352);
});
test('unequal masses preserve momentum and relative restitution', () => {
  const w = new Arena().add({id:'a',x:50,y:60,mass:2.4,vx:600})
    .add({id:'b',x:92,y:60,mass:0.8,vx:-120});
  w.step();
  const [a,b] = w.bodies;
  near(2.4*a.vx + 0.8*b.vx, 2.4*600-0.8*120);
  near(b.vx-a.vx,720*0.9);
});
test('corner at exact end of tick resolves both axes', () => {
  const w = single({x:180,y:180,vx:600,vy:600});
  assert.deepEqual(w.step().map(e => e.axis), ['x','y']);
  near(w.bodies[0].vx,-600); near(w.bodies[0].vy,-600);
});
test('a disc can bounce several times within a tick', () => {
  const w = single({vx:32400});
  assert.equal(w.step().length,3); near(w.bodies[0].x,100);
});
test('separating discs and tangential paths do not collide', () => {
  const w = new Arena().add({id:'a',x:100,y:80,vx:300}).add({id:'b',x:60,y:80})
    .add({id:'c',x:104,y:120});
  assert.deepEqual(w.step(),[]);
});
test('frame rate does not change results', () => {
  const states = [30,60,90,120,144].map(fps => {
    const w=scene().launch('a',840,0).launch('b',-300,35);
    for(let i=0;i<fps*3;i++) w.update(1/fps);
    assert.equal(w.tick,3*HZ); return w.bodies;
  });
  for (const state of states) assert.deepEqual(state,states[0]);
});
test('clone retains fractional time and isolates preview from play', () => {
  const w=scene(); w.update(1/120);
  const c=w.clone().launch('a',360,0);
  c.update(1/120); assert.equal(c.tick,1); assert.equal(w.tick,0);
  const snapshot=w.bodies; snapshot[0].x=0;
  near(w.bodies[0].x,200); near(c.bodies[0].x,206);
});
test('equal opposing shots swap direction', () => {
  const w=new Arena({restitution:1}).add({id:'a',x:50,y:80}).add({id:'b',x:100,y:80});
  w.launch('a',600,0).launch('b',-600,0); w.step();
  near(w.bodies[0].vx,-600); near(w.bodies[1].vx,600);
});
test('low speeds settle', () => {
  const w=scene().launch('a',0.9,0); w.step(); assert.equal(w.bodies[0].vx,0);
});
test('long seeded run stays bounded without gaining kinetic energy', () => {
  let seed=187;
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  const w=new Arena({width:400,height:300,wall:1,restitution:1,stop:0});
  for(let i=0;i<12;i++) w.add({id:String(i),x:50+i%4*100,y:50+Math.floor(i/4)*100,
    vx:rand()*2200-1100,vy:rand()*2200-1100,mass:1+rand(),r:10+rand()*12});
  const energy=()=>w.bodies.reduce((sum,b)=>sum+b.mass*(b.vx*b.vx+b.vy*b.vy),0);
  const start=energy();
  for(let i=0;i<2400;i++){
    w.step();
    const bodies=w.bodies;
    for(const [j,b] of bodies.entries()){
      assert.ok(b.x>=b.r-1e-6 && b.x<=400-b.r+1e-6 && b.y>=b.r-1e-6 && b.y<=300-b.r+1e-6);
      for(const a of bodies.slice(0,j)) assert.ok(Math.hypot(a.x-b.x,a.y-b.y)>=a.r+b.r-1e-6);
    }
  }
  near(energy()/start,1);
});
