
import {cells,RAIL_TURN,HIGH_SPEED_TURN} from '/rules.mjs';
import {waterBits} from '/terrain-mask.mjs';

const width=1200,height=800,cellW=width/9,cellH=height/7;
const roofs=['#ad613c','#d09358','#92614e','#bb7751'];
const water=atob(waterBits);
const maskColumns=200,maskRows=134;

function wetAt(x,y){
 if(x<0||y<0||x>=width||y>=height)return true;
 const i=Math.floor(y/height*maskRows)*maskColumns+Math.floor(x/width*maskColumns);
 return Boolean(water.charCodeAt(i>>3)&(1<<(i&7)));
}
function dryFootprint(x,y,r){
 for(let dy=-r;dy<=r;dy+=5){
  for(let dx=-r;dx<=r;dx+=5)if(wetAt(x+dx,y+dy))return false;
 }
 return true;
}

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
function village(ctx,sites,count,turn){
 const number=Math.min(sites.length,2+Math.floor(count/24));
 const scale=turn>=RAIL_TURN?.86:.75;
 sites.slice(0,number).sort((a,b)=>a[1]-b[1]).forEach(([x,y],i)=>{
  ellipse(ctx,'#b7a77480',x,y+3,13,8);
  building(ctx,x,y,scale*(i%3===0?1:.8),roofs[i%roofs.length]);
 });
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
const siteSlots=cells.map((cell,index)=>{
 if(cell.kind==='O')return [];
 const [cx,cy]=cellCenter(cell,index);
 const candidates=[];
 for(let y=cell.y*cellH+14;y<(cell.y+1)*cellH-14;y+=7){
  for(let x=cell.x*cellW+14;x<(cell.x+1)*cellW-14;x+=7){
   if(dryFootprint(x,y,13))candidates.push([x,y,(x-cx)**2+(y-cy)**2]);
  }
 }
 candidates.sort((a,b)=>a[2]-b[2]);
 const chosen=[];
 for(const [x,y] of candidates){
  if(chosen.every(([dx,dy])=>(dx-x)**2+(dy-y)**2>19**2))chosen.push([x,y]);
  if(chosen.length===8)break;
 }
 return chosen;
});
const routes=[
 [[129,329],[177,326],[221,316],[260,320],[302,338],[349,345],[392,357],[435,350],[476,358],[521,371],[554,369],[586,354],[620,338],[655,334],[693,323],[729,335],[763,352],[797,348],[826,335],[863,321],[900,323],[935,340],[978,342],[1020,329],[1064,326]],
 [[524,370],[516,408],[527,442],[546,466],[565,496],[569,529],[550,562],[527,577],[502,599],[478,619],[469,653],[480,679],[507,707],[534,721],[566,727],[599,726]]
];
function smooth(points){
 const sampled=[];
 for(let i=0;i<points.length-1;i++){
  const a=points[Math.max(0,i-1)],b=points[i],c=points[i+1],d=points[Math.min(points.length-1,i+2)];
  const steps=Math.ceil(Math.hypot(c[0]-b[0],c[1]-b[1])/3);
  for(let j=0;j<steps;j++){
   const s=j/steps;
   sampled.push([0,1].map(k=>.5*(2*b[k]+(-a[k]+c[k])*s+(2*a[k]-5*b[k]+4*c[k]-d[k])*s*s+(-a[k]+3*b[k]-3*c[k]+d[k])*s*s*s)));
  }
 }
 return [...sampled,points.at(-1)];
}
function pathSegments(route){
 const segments=[];
 for(const point of smooth(route)){
  const wet=wetAt(...point);
  const before=segments.at(-1);
  if(before?.wet===wet)before.points.push(point);
  else segments.push({wet,points:before?[before.points.at(-1),point]:[point]});
 }
 return segments.filter(({wet,points},i)=>!wet||(i>0&&i<segments.length-1&&points.length<=12));
}
const transport=routes.flatMap(pathSegments);
function railway(ctx,turn){
 if(turn<3)return;
 const rail=turn>=RAIL_TURN, express=turn>=HIGH_SPEED_TURN;
 for(const {points,wet} of transport){
  if(wet){
   stroke(ctx,'#221e18d9',8,points);
   stroke(ctx,rail?'#c0b196':'#b38657',5,points);
   ctx.save();ctx.setLineDash([1.6,2.7]);stroke(ctx,'#4b3526',4.1,points);ctx.restore();
   continue;
  }
  stroke(ctx,'#2c2218b8',rail?5.5:4.2,points);
  stroke(ctx,express?'#c3bbae':rail?'#ad8b65':'#bc955c',rail?3.4:2.3,points);
  if(rail){
   ctx.save();ctx.setLineDash([1,5]);stroke(ctx,'#45392b',3.3,points);ctx.restore();
   stroke(ctx,express?'#eee5d0a0':'#a5a79a95',.7,points);
  }
 }
}
function drawMap(canvas,pop,turn,mode){
 const ctx=canvas.getContext('2d');
 if(mode==='population'){
  ctx.fillStyle='#14292c58';ctx.fillRect(0,0,width,height);
 }
 railway(ctx,turn);
 for(const [index,n] of pop.entries()){
  if(!n)continue;
  const sites=siteSlots[index];
  if(!sites.length)continue;
  const [x,y]=sites[0];
  if(mode==='population')glow(ctx,x,y,n);
  village(ctx,sites,n,turn);
 }
}
export function settlementPoint(index){
 const center=siteSlots[index]?.[0];
 if(!center)return null;
 const {x,y}=cells[index];
 return [Math.round(100*(center[0]/cellW-x)),Math.round(100*(center[1]/cellH-y))];
}
export function paintMaps(root){
 for(const canvas of root.querySelectorAll('canvas[data-map]')){
  drawMap(canvas,JSON.parse(canvas.dataset.map),Number(canvas.dataset.turn),canvas.dataset.mode);
 }
}

