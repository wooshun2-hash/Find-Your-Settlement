
export const chapters=['농경과 정착','육로와 바닷길','교역과 산업','에너지와 대도시','세계 교통망','기후와 대응'];
export const phases=[
 ['기원 무렵','첫 정착','물과 평야가 있는 곳에서 농사짓기 쉬워요.','자연환경','⛺'],
 ['농경 확장','관개 시설','강물을 끌어와 주변 농경지에도 물을 공급해요.','인문환경','💧'],
 ['강의 변화','큰 강 범람','강이 넘쳐 이번 턴에 강 유역에서 사람들이 떠나요.','자연환경','🌊'],
 ['육로 교역','육로 개척','중앙 교통로를 따라 장터가 생기고 교통이 좋아져요.','인문환경','🛤️'],
 ['바다를 건너','항해술 발달','바닷길이 열려 항구에서 일하고 살기 좋아져요.','인문환경','⛵'],
 ['강수량 감소','큰 가뭄','물이 부족한 내륙의 사막과 구릉이 더 큰 영향을 받아요.','자연환경','☀️'],
 ['내륙 물류','운하 건설','강과 남쪽 해안을 잇는 배길이 물자와 사람을 나르게 돼요.','인문환경','🚤'],
 ['농업 변화','농법 개선','농기구와 농법이 발달해 평야에서 더 많은 사람이 살 수 있어요.','인문환경','🌾'],
 ['도시의 형성','항구 시장 성장','동쪽 항구의 교역이 늘고 시장에 일자리가 모여요.','인문환경','⚓'],
 ['산지의 재해','화산 분화','화산재가 떨어진 산지와 북쪽 구릉에서 인구가 빠져나가요.','자연환경','🌋'],
 ['산업화','광산과 공장','광물이 나는 산지와 구릉에 광산과 공장 일자리가 생겨요.','인문환경','🏭'],
 ['철도 시대','증기 철도 개통','중앙 철도가 빠른 이동과 제품 운송을 가능하게 해요.','인문환경','🚂'],
 ['농촌의 변화','농업 기계화','기계가 농사일을 대신하면서 평야 일부의 농업 일자리가 줄어요.','인문환경','🚜'],
 ['에너지의 전환','석유 산업','석유를 개발하자 사막과 남동쪽 해안에 새 일자리가 생겨요.','인문환경','🛢️'],
 ['물 관리','댐과 저수지','강 주변에 물을 저장해 계절에 관계없이 공급할 수 있어요.','인문환경','💦'],
 ['대량 해상 운송','컨테이너 항만','큰 항만에 물류 시설과 일자리가 모여요.','인문환경','🚢'],
 ['하늘길 시대','항공 발전','넓은 평야와 육로 거점에 공항이 생겨 이동이 쉬워져요.','인문환경','✈️'],
 ['도시화','대도시로 이동','중앙 교통로의 거점에 학교, 병원, 서비스 일자리가 모여요.','인문환경','🏙️'],
 ['해안 재해','태풍과 해일','바닷물이 해안으로 밀려와 이번 턴에 해안 인구가 줄어요.','자연환경','🌀'],
 ['고속 교통','고속철 개통','철도 거점 사이의 이동 시간이 줄어 역 주변에 사람이 모여요.','인문환경','🚄'],
 ['디지털 연결','인터넷과 원격근무','구릉과 교통망 밖의 마을에도 원격으로 일할 기회가 생겨요.','인문환경','🖥️'],
 ['기후 위기','장기 폭염','물이 부족한 남쪽과 사막에서 열과 물 부족의 영향이 커져요.','자연환경','🌡️'],
 ['기후 적응','해수 담수화','남쪽 해안에서 바닷물을 처리해 생활용수를 확보해요.','인문환경','🚰'],
 ['오늘날','해수면 상승','저지대 해안은 침수 위험이 커져 일부 인구가 더 안전한 곳으로 옮겨요.','자연환경','🌧️']
];
export const ROUND_COUNT=phases.length;
export const DEFAULT_TURN_SECONDS=120;
export const TURN_SECONDS=[60,120,180];
export const RAIL_TURN=11;
export const HIGH_SPEED_TURN=19;
export const HARBOR_TURN=4;
export const PORT_TURN=8;
export const OIL_TURN=13;
export const CONTAINER_TURN=15;
const roadStages=[
 {turn:3,id:'dirt',label:'흙길'},
 {turn:7,id:'brick',label:'벽돌길(가도)'},
 {turn:13,id:'asphalt',label:'아스팔트길'},
 {turn:19,id:'highway',label:'고속도로'}
];
export function roadDevelopment(turn){
 return roadStages.findLast(stage=>turn>=stage.turn)??null;
}

const rows=['OOOMMOOOO','OOMMMHHOO','OCFFRRHCC','OCHFRFFCO','OCHHRFDDC','OOCRRFDCO','OOOCCOOOO'];
export const terrain={M:['산지','▲',1,1],F:['평야','·',2,4],H:['구릉','⌃',1,3],R:['강 유역','≋',5,4],C:['해안','◒',2,3],D:['사막','◌',0,0]};
export const cells=rows.flatMap((row,y)=>[...row].map((kind,x)=>({kind,x,y})));
export const grant=t=>t===0?100:t%2===0&&t<ROUND_COUNT?40:0;
export const sum=a=>a.reduce((x,y)=>x+y,0);
export const empty=()=>cells.map(()=>0);
const relocated={5:4,16:25,53:44,56:57,59:58};

export function alignPopulation(pop){
 if(!pop||!Object.keys(relocated).some(index=>pop[index]))return pop;
 const aligned=pop.slice();
 for(const [from,to] of Object.entries(relocated)){
  aligned[to]+=aligned[from];
  aligned[from]=0;
 }
 return aligned;
}
function cellFeatures({kind,x,y},i){
 const coast=kind==='C';
 const plain=kind==='F';
 const hills=kind==='H';
 const mountain=kind==='M';
 const desert=kind==='D';
 const river=kind==='R';
 const irrigated=cells.some(c=>c.kind==='R'&&Math.abs(x-c.x)+Math.abs(y-c.y)<=1);
 const oil=desert||(coast&&y>=4&&x>=6);
 const metal=mountain||(hills&&i%2===0);
 const mainRoute=y===2||x===4;
 return {coast,plain,hills,mountain,desert,river,irrigated,oil,metal,mainRoute,north:y<2,south:y>=5,east:x>=6,hub:mainRoute&&(plain||river||coast)};
}
const features=cells.map(cellFeatures);
const limit=(n,low=0,high=5)=>Math.max(low,Math.min(high,n));
export function details(i,t){
 const {kind}=cells[i];
 if(kind==='O')return null;
 const [land,icon,baseWater,landScore]=terrain[kind];
 const f=features[i];
 const climate=f.north?'서늘함':f.desert?'건조함':f.south?'따뜻함':'온화함';
 let water=baseWater, transit=0, jobs=0, shock=0, growth=0;
 if(t>=1&&f.irrigated)water+=2;
 if(t===2&&f.river)shock-=.36;
 if(t>=3&&f.mainRoute)transit+=1;
 if(t>=4&&f.coast){transit+=2;jobs+=1}
 if(t===5){water-=f.river?1:2;if(f.desert||water<=0)shock-=.21}
 if(t>=6&&(f.river||(f.coast&&f.south)))transit+=1;
 if(t>=7&&f.plain)growth+=.07;
 if(t>=PORT_TURN&&f.coast){jobs+=1;if(f.east)growth+=.035}
 if(t===9&&(f.mountain||(f.hills&&f.north)))shock-=.4;
 if(t>=10&&(f.metal||f.mainRoute))jobs+=2;
 if(t>=RAIL_TURN&&f.mainRoute)transit+=2;
 if(t>=12&&f.plain&&!f.mainRoute)shock-=.11;
 if(t>=OIL_TURN&&f.oil)jobs+=4;
 if(t>=14&&f.irrigated){water+=1;growth+=.045}
 if(t>=CONTAINER_TURN&&f.coast){jobs+=2;if(f.east)growth+=.06}
 if(t>=16&&(f.plain||f.hub))transit+=2;
 if(t>=17&&f.hub){jobs+=2;growth+=.045}
 if(t===18&&f.coast)shock-=.58;
 if(t>=HIGH_SPEED_TURN&&f.mainRoute){transit+=2;if(f.hub)growth+=.065}
 if(t>=20&&(f.hills||(!f.mainRoute&&f.plain)))jobs+=2;
 if(t===21&&(f.south||f.desert)){water-=2;shock-=.31}
 if(t>=22&&f.coast&&f.south)water+=2;
 if(t===23&&f.coast)shock-=f.south?.68:.48;
 water=limit(water);transit=limit(transit);jobs=limit(jobs);
 const natural=water+landScore+(climate==='온화함'?1:0);
 const baseline=limit((natural-5)*.047+(transit+jobs)*(t>=10?.061:.037)+growth,-.48,.56);
 const rate=limit(baseline+shock,-.48,.56);
 const capacity=235+transit*10+jobs*14+water*8+(t>=7&&f.plain?55:0);
 const resource=f.oil&&t>=OIL_TURN?'석유':f.metal?'광물':f.coast?'수산물':f.desert?'모래·암석':landScore>=4?'농경지':'목재';
 return {land,icon,climate,water,resource,transit,jobs,rate,capacity};
}
export function settlementStyle(index,turn,count){
 if(count<=0)return null;
 const f=features[index];
 if(turn>=OIL_TURN&&f.oil)return {sprite:5,tone:'oil',title:f.coast?'석유 항구':'석유 산업 마을'};
 if(turn>=PORT_TURN&&f.coast)return turn>=CONTAINER_TURN
   ?{sprite:6,tone:'port',title:count>=100?'물류 항구 도시':'물류 항구 마을'}
   :{sprite:7,tone:'port',title:count>=100?'항구 도시':'항구 마을'};
 if(turn>=16&&count>=65)return {sprite:4,tone:'modern',title:count>=150?'현대 도시':'현대 소도시'};
 if(turn>=10&&(f.metal||f.mainRoute))return {sprite:3,tone:'industry',title:count>=110?'산업 도시':'산업 마을'};
 if(turn>=5&&(f.hills||f.mountain))return {sprite:2,tone:'stone',title:'산지 마을'};
 if(turn>=2)return {sprite:1,tone:'farm',title:count>=100?'농경 중심지':'농경 마을'};
 return {sprite:0,tone:'camp',title:'초기 정착지'};
}
export function resolve(pop,allocation,t){
 const base=pop.map((n,i)=>n+allocation[i]);
 const inhabited=base.flatMap((n,i)=>n>0?[[i,details(i,t)]]:[]);
 const targets=inhabited.filter(([,d])=>d.rate>0);
 const next=base.slice();
 for(const [i,{rate,capacity}] of inhabited){
  if(rate>=0)next[i]+=Math.round(base[i]*rate*Math.max(0,1-base[i]/capacity));
  else{
   const leaving=Math.min(base[i],Math.max(1,Math.round(-base[i]*rate)));
   next[i]-=leaving;
   targets.forEach(([destination],j)=>{
    next[destination]+=Math.floor(leaving/targets.length)+(j<leaving%targets.length?1:0);
   });
  }
 }
 return next;
}
export function allocationOkay(a,t){
 return Array.isArray(a)&&a.length===cells.length&&a.every((n,i)=>Number.isInteger(n)&&n>=0&&n<=grant(t)&&(cells[i].kind!=='O'||n===0))&&sum(a)===grant(t);
}

