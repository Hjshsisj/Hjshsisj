import { Arena, preset } from '../src/atlas.js';

const $ = id => document.getElementById(id);
const board = $('board'), ctx = board.getContext('2d');
const controls = ['power','angle','wall','drag'];
const width = 800, height = 500, inset = 24;
const colors = ['#bfff75','#ffa577','#66c8ff','#ffc958','#bfabff','#73ebda','#ff8a9b'];
const layouts = [
  [[185,226],[423,226],[468,200],[468,252],[513,174],[513,226],[513,278]],
  [[128,320],[532,156],[612,213],[650,300]],
  [[166,226],[586,226]]
];
let arena, selected, running, saved, pointer, hits, last, trail, prediction;
ctx.scale(2,2);
const value = key => Number($(key).value);

function setup() {
  const idx = $('scene').selectedIndex;
  $('angle').value = idx === 1 ? 48 : 0;
  $('power').value = 86;
  pointer = saved = null;
  selected = 0;
  arena = new Arena({width:width-2*inset,height:height-2*inset});
  layouts[idx].forEach(([x,y],i) => arena.add({id:String(i),x,y,r:24,...preset.ball}));
  hits=0; trail=[]; running=false;
  refresh();
}
function shot() {
  const w = new Arena({...arena.settings,wall:value('wall')/100});
  for (const body of arena.bodies) w.add({...body,drag:1-value('drag')/100});
  const theta = -value('angle')*Math.PI/180;
  const speed = value('power')*w.settings.maxSpeed/100;
  w.launch(String(selected),Math.cos(theta)*speed,Math.sin(theta)*speed);
  if ($('scene').selectedIndex === 2) {
    w.launch(String(1-selected),-Math.cos(theta)*speed,-Math.sin(theta)*speed);
  }
  return w;
}
function refresh() {
  controls.forEach(k => {
    $('o'+k).textContent = $(k).value + (k === 'angle' ? '°' : '%');
    $(k).disabled = running;
  });
  $('fire').disabled = running;
  $('replay').disabled = !saved;
  $('state').textContent = running ? 'In motion' : 'Ready';
  prediction = [];
  if (!running) {
    const future=shot();
    for(let i=0;i<100;i++){
      const contacts=future.step();
      const p=future.bodies[selected];
      if(i%2 === 0) prediction.push(p);
      if(contacts.some(e => e.b!==null && [e.a,e.b].includes(String(selected)))) {
        prediction.push({...p,hit:true}); break;
      }
    }
  }
  draw();
}
function play(repeat=false) {
  pointer=null;
  if (repeat) {
    if(!saved) return;
    selected=saved.selected;
    for(const k of controls) $(k).value=saved.values[k];
    arena=saved.world.clone();
  } else {
    if(running) return;
    arena=shot();
    saved={world:arena.clone(),selected,values:Object.fromEntries(controls.map(k=>[k,value(k)]))};
  }
  running=true; hits=0; trail=[]; last=performance.now();
  refresh();
}
function frame(now) {
  if(running) {
    const dt=Math.max(0,Math.min(0.1,(now-last)/1000));
    last=now;
    hits+=arena.update(dt).length;
    const bodies=arena.bodies;
    trail.push(bodies[selected]);
    if(trail.length>18) trail.shift();
    if (bodies.every(b => b.vx===0 && b.vy===0)) {
      running=false; trail=[]; refresh();
    } else draw();
  }
  requestAnimationFrame(frame);
}

function circle(x,y,r,fill,stroke,line=1) {
  ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2);
  if(fill){ctx.fillStyle=fill;ctx.fill()}
  if(stroke){ctx.lineWidth=line;ctx.strokeStyle=stroke;ctx.stroke()}
}
function rounded(x,y,w,h,r,fill,stroke) {
  ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=fill;ctx.fill();
  if(stroke){ctx.lineWidth=2;ctx.strokeStyle=stroke;ctx.stroke()}
}
function draw() {
  const bodies=arena.bodies;
  $('hits').textContent=hits;
  $('speed').textContent=Math.round(Math.hypot(bodies[selected].vx,bodies[selected].vy));
  ctx.save();
  rounded(2,2,796,496,28,'#223b44','#39555f');
  const cloth=ctx.createRadialGradient(340,180,50,400,250,460);
  cloth.addColorStop(0,'#1b666b');cloth.addColorStop(1,'#0c3a45');
  rounded(19,19,762,462,19,'#061d25','#395760');
  ctx.translate(inset,inset);
  const W=arena.settings.width,H=arena.settings.height;
  rounded(0,0,W,H,15,cloth,'#41737a');
  for(let x=16;x<W;x+=24)for(let y=10;y<H;y+=24)circle(x,y,1,'#bbffff25');
  ctx.strokeStyle='#a5e2e342';ctx.lineWidth=2;
  ctx.beginPath();ctx.moveTo(W/2,1);ctx.lineTo(W/2,H-1);ctx.stroke();
  circle(W/2,H/2,84,null,'#a5e2e342',2);
  circle(W/2,H/2,5,'#b3efef55');
  for(const x of [70,W-70])for(const y of [0,H])rounded(x-18,y-3,36,6,3,'#83aaa9');
  for(let i=0;i<trail.length;i++){
    ctx.globalAlpha=i/60;
    circle(trail[i].x,trail[i].y,2+i*0.52,colors[selected]);
  }
  ctx.globalAlpha=1;
  for (const p of prediction) {
    if(p.hit) circle(p.x,p.y,p.r,'#defaff14','#efffefae',2);
    else circle(p.x,p.y,2.7,'#ecfff7d9');
  }
  bodies.forEach(({x,y,r},i)=>{
    const color=colors[i];
    if(i===selected && !running) circle(x,y,r+6,null,'#f1fff0',2);
    ctx.shadowColor='#02232dc9';ctx.shadowBlur=14;ctx.shadowOffsetY=9;
    circle(x,y+1,r,'#0c2d38');ctx.shadowColor='transparent';
    const grad=ctx.createRadialGradient(x-9,y-12,1,x,y,r);
    grad.addColorStop(0,'#fff');grad.addColorStop(0.26,color);grad.addColorStop(.8,color);
    grad.addColorStop(1,'#172a39');
    circle(x,y,r,grad,'#ffffff6e',1);
    circle(x,y,r*0.68,null,'#11252d40',1.4);
    if(i===selected) {
      ctx.save();ctx.translate(x,y);
      ctx.rotate(running ? Math.atan2(bodies[i].vy,bodies[i].vx) : -value('angle')*Math.PI/180);
      ctx.beginPath();ctx.moveTo(10,0);ctx.lineTo(-5,-8);ctx.lineTo(-5,8);ctx.closePath();
      ctx.fillStyle='#153945';ctx.fill();ctx.restore();
    }
  });
  ctx.restore();
}

function point(e) {
  const b=board.getBoundingClientRect();
  return [(e.clientX-b.left)*width/b.width-inset,(e.clientY-b.top)*height/b.height-inset];
}
board.onpointerdown=e=>{
  if(running || pointer!==null || e.button!==0) return;
  const [x,y]=point(e);
  const distances=arena.bodies.map(b=>Math.hypot(b.x-x,b.y-y));
  if(Math.min(...distances)>39) return;
  selected=distances.indexOf(Math.min(...distances));
  board.setPointerCapture(e.pointerId);
  pointer={id:e.pointerId,x,y,dist:0};
  refresh();
};
board.onpointermove=e=>{
  if(!pointer || e.pointerId!==pointer.id) return;
  const [x,y]=point(e), dx=pointer.x-x,dy=pointer.y-y;
  pointer.dist=Math.hypot(dx,dy);
  if(pointer.dist<5) return;
  $('angle').value=Math.round(-Math.atan2(dy,dx)*180/Math.PI);
  $('power').value=Math.min(100,Math.round(pointer.dist/1.35));
  refresh();
};
board.onpointerup=e=>{
  if(!pointer || e.pointerId!==pointer.id) return;
  board.onpointermove(e);
  const launch=pointer.dist>7;
  pointer=null;
  if(launch) play();
};
board.onpointercancel=board.onlostpointercapture=e=>{if(pointer?.id===e.pointerId)pointer=null};
board.onkeydown=e=>{
  if(running) return;
  if(e.key==='Enter'||e.key===' '){e.preventDefault();play();return}
  if(!['ArrowUp','ArrowDown','ArrowRight','ArrowLeft'].includes(e.key))return;
  e.preventDefault();
  const k=['ArrowUp','ArrowDown'].includes(e.key)?'power':'angle';
  $(k).value=value(k)+(['ArrowUp','ArrowLeft'].includes(e.key)?1:-1);
  refresh();
};
controls.forEach(k=>$(k).oninput=refresh);
$('scene').onchange=setup;
$('fire').onclick=()=>play();
$('reset').onclick=setup;
$('replay').onclick=()=>play(true);
setup();
requestAnimationFrame(frame);
