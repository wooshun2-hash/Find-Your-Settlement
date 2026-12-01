
import {cells,RAIL_TURN,HIGH_SPEED_TURN} from '/rules.mjs';

const width=1200,height=800,cellW=width/9,cellH=height/7;
const cities=[[0,0],[-15,8],[14,7],[9,-13],[-13,-10],[23,-9],[-27,-5],[25,12]];
const roofs=['#ad613c','#d09358','#92614e','#bb7751'];

function trace(ctx,points){
 ctx.beginPath();ctx.moveTo(...points[0]);
 for(const p of points.slice(1))ctx.lineTo(...p);
}
function polygon(ctx,color,points){
 trace(ctx,points);ctx.closePath();ctx.fillStyle=color;ctx.fill();
}
function stroke(ctx,color,size,points){
 trace(ctx,points);ctx.strokeStyle=color;ctx.lineWidth=size;ctx.lineCap='round';ctx.lineJoin='round';ctx.stroke();
}
function ellipse(ctx,color,x,y,rx,ry){
 ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();
}
function building(ctx,x,y,size,roof){
 ctx.save();ctx.translate(x,y);ctx.scale(size,size);
 ellipse(ctx,'#161d17a0',3,3,13,6);
 polygon(ctx,'#e6ca91',[[-8,3],[-8,-4],[0,-9],[8,-4],[8,3],[0,8]]);
 polygon(ctx,'#998057',[[0,8],[8,3],[8,-4],[0,1]]);
 polygon(ctx,roof,[[-10,-3],[0,-12],[10,-3],[0,4]]);
 polygon(ctx,'#784a36',[[0,-12],[10,-3],[0,4],[0,-4]]);
 stroke(ctx,'#eed0a360',.9,[[-8,-3],[0,-10],[8,-3]]);
 ctx.fillStyle='#46392b';ctx.fillRect(-3,2,2,3);
 ctx.restore();
}
function village(ctx,x,y,count,turn){
 const number=Math.min(cities.length,2+Math.floor(count/24));
 const scale=turn>=6?1.05:.88;
 ellipse(ctx,'#182e1865',x+4,y+6,31,18);
 ellipse(ctx,'#cbbc81aa',x,y,29,17);
 stroke(ctx,'#ecdb9e9a',2.2,[[x-26,y+2],[x+15,y+5],[x+31,y-2]]);
 cities.slice(0,number).sort((a,b)=>a[1]-b[1]).forEach(([dx,dy],i)=>building(ctx,x+dx,y+dy,scale*(i%3===0?1:.73),roofs[i%roofs.length]));
 if(turn>=RAIL_TURN&&count>=65){
  polygon(ctx,'#68737a',[[x+4,y-20],[x+10,y-24],[x+18,y-21],[x+12,y-16]]);
  polygon(ctx,'#d7cdaa',[[x+4,y-17],[x+4,y-20],[x+12,y-16],[x+12,y-12]]);
  stroke(ctx,'#373d36',3,[[x+15,y-17],[x+15,y-27]]);
 }
}
function glow(ctx,x,y,n){
 const color=n>59?'#ff6338':n>29?'#fca344':'#ffe17b';
 const gradient=ctx.createRadialGradient(x,y,1,x,y,47);
 gradient.addColorStop(0,color+'e8');gradient.addColorStop(.56,color+'a8');gradient.addColorStop(1,color+'00');
 ellipse(ctx,gradient,x,y,47,41);
}
const anchors={4:[.30,.72],22:[.71,.69],26:[.19,.83],44:[.33,.53],57:[.65,.38],58:[.32,.31]};
function cellCenter({x,y},index){
 const [dx,dy]=anchors[index]??[.5,.5];
 return [(x+dx)*cellW,(y+dy)*cellH];
}
function railway(ctx,turn){
 if(turn<RAIL_TURN)return;
 const routes=[
  [[1.49,2.54],[2.39,2.39],[3.42,2.58],[4.4,2.45],[5.44,2.49],[6.39,2.54],[7.38,2.56]],
  [[4.4,2.45],[4.48,3.4],[4.56,4.4],[4.42,5.45],[4.17,6.2]]
 ];
 for(const route of routes){
  const path=route.map(([x,y])=>[x*cellW,y*cellH]);
  stroke(ctx,'#29221edb',6,path);stroke(ctx,turn>=HIGH_SPEED_TURN?'#f5d9a0':'#bca47e',2.9,path);
  ctx.save();ctx.setLineDash([1,7]);stroke(ctx,'#423125',3,path);ctx.restore();
 }
}
function drawMap(canvas,pop,turn,mode){
 const ctx=canvas.getContext('2d');
 if(mode==='population'){
  ctx.fillStyle='#14292c58';ctx.fillRect(0,0,width,height);
 }
 railway(ctx,turn);
 for(const [index,cell] of cells.entries()){
  const n=pop[index];
  if(!n)continue;
  const [x,y]=cellCenter(cell,index);
  if(mode==='population')glow(ctx,x,y,n);
  village(ctx,x,y,n,turn);
 }
}
export function paintMaps(root){
 for(const canvas of root.querySelectorAll('canvas[data-map]')){
  drawMap(canvas,JSON.parse(canvas.dataset.map),Number(canvas.dataset.turn),canvas.dataset.mode);
 }
}

