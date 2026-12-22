import {simulation,terrain,terrainName,ROUND_COUNT,MINE_TURN,DAM_TURN,AIRPORT_TURN,HARBOR_TURN,RAIL_TURN} from './rules.mjs';

const rows=['OMHOOOOOO','CMRCOCHMO','CFRCOCFHC','CFFCOCFFC','OHFCOCHDC','OCCOOCHDC','OOOOOOCCO'];
const cells=rows.flatMap((row,y)=>[...row].map((kind,x)=>({kind,x,y,landform:kind})));
const tiles=predicate=>cells.flatMap((c,i)=>c.kind!=='O'&&predicate(c,i)?[i]:[]);
const ofKind=k=>tiles(c=>k.includes(c.kind));
const coast=ofKind('C'), plains=ofKind('F'), hills=ofKind('H'), dry=ofKind('D');
const west=tiles(c=>c.x<4), east=tiles(c=>c.x>4);
const low=[30,39,46,47,50,60,61], ports=[21,30,32,41,53], mines=[10,16];
const routes=[[10,11,20,29,38,47],[27,28,29,30],[16,15,24,33,42,51],[32,33,34,35]];
const trunk=[...new Set(routes.flat())], stations=[20,29,30,32,33,24];
const bridge=[30,32], dam=[20,11,19,21,29], airport=[33,24,34], access=[34,35];
const farms=[11,19,20,29,38], oil=[43,52,53];
const bridgeTurn=17;
// The year at each index is shared with Arka. Temporary shocks expire after one turn.
// Each card owns both its affected tiles and the numeric effect used in the inspector.
const card=(icon,title,story,en,area,changes,temporary=false)=>({icon,title,story,en,area,changes,temporary});
const timeline=[
 [card('🌱','샘강의 첫 밭',"샘강 주변은 물을 구하기 쉬워 첫 농경 마을이 자라요.",'Spring River farms',farms,{growth:.08}),card('🐚','갯벌의 조개잡이',"강 하구와 남쪽 갯벌에서 조개를 캐는 일이 생겨요.",'Tidal shellfish',low,{jobs:1})],
 [card('💧','서섬 물길 개척',"서섬의 농부들이 도랑을 파서 강물을 밭까지 끌어와요.",'Western irrigation',farms,{water:2}),card('🌾','곡물 창고',"평야에 곡식을 보관하면 흉년에도 더 많은 사람을 먹일 수 있어요.",'Granaries',plains,{capacity:36})],
 [card('🌊','샘강 범람',"불어난 강물이 강변의 밭과 집을 덮어 주민들이 떠나요.",'Spring River flood',[11,20,29],{shock:-.5},true),card('⛺','언덕 대피소',"물에 잠기지 않은 구릉에 임시 거처를 마련해요.",'Hill shelters',hills,{growth:.18},true)],
 [card('🥾','두 섬의 산길',"산과 포구를 잇는 길이 두 섬에 각각 생겨요.",'Island trails',trunk,{transit:1}),card('🏺','산길 장터',"길이 만나는 두 곳에 상인들이 모여요.",'Trail markets',[29,33],{jobs:1})],
 [card('⛵','해협을 건너는 돛배',"바람을 이용해 두 섬의 포구 사이로 물건을 실어 날라요.",'Strait sailing',ports,{transit:2}),card('🐟','포구 어시장',"포구에 생선을 손질하고 파는 시장이 생겨요.",'Fish markets',ports,{jobs:1})],
 [card('☀️','동섬의 긴 가뭄',"강이 없는 동섬에서 식수가 먼저 바닥나요.",'Eastern drought',east,{water:-2,shock:-.24},true),card('🪣','산기슭 공동 우물',"빗물이 스며드는 언덕 아래에 우물을 파요.",'Foothill wells',[15,25,42,51],{water:1})],
 [card('🧂','햇볕에 말린 소금',"바닷물이 얕게 고이는 갯벌에 염전이 생겨요.",'Solar salt pans',[39,50,60,61],{jobs:2}),card('🛶','소금 나룻길',"소금을 내륙으로 나르는 나루터가 붐벼요.",'Salt ferries',[38,42,51],{transit:1})],
 [card('🌾','계단식 밭',"구릉의 경사를 따라 밭을 만들면 흙이 덜 씻겨 내려가요.",'Terraced fields',hills,{capacity:45,growth:.05}),card('🧱','돌로 포장한 길',"비가 와도 수레가 다니도록 섬의 흙길에 돌을 깔아요.",'Paved paths',trunk,{transit:1})],
 [card('⚓','해협 중계 무역',"해협을 지나는 상선이 쉬어 가며 항구가 성장해요.",'Strait trade',ports,{jobs:1,growth:.04}),card('🧵','직물 공방',"항구와 가까운 평야에서 옷감을 짜서 팔아요.",'Weaving workshops',[19,28,34],{jobs:1})],
 [card('🌋','솔봉우리 분화',"서섬 북부에 화산재가 쌓여 산기슭 마을을 떠나요.",'Pine Peak eruption',[1,2,9,10,11],{shock:-.55},true),card('🌫️','화산재로 막힌 고갯길',"샘강 상류로 가는 길에 재가 쌓여 수레가 멈춰요.",'Ash-covered pass',[10,11,20],{transit:-2},true)],
 [card('⛏️','두 산의 탄광',"증기기관에 넣을 석탄을 캐려고 두 산에 광산을 열어요.",'Coal mines',mines,{jobs:2}),card('🏭','해협 제철소',"석탄을 배로 받기 쉬운 해협 양쪽에 제철소가 들어서요.",'Strait foundries',bridge,{jobs:2})],
 [card('🚂','증기 철도 개통',"두 섬의 광산과 항구가 각각 철도로 연결돼요.",'Steam railway',trunk,{transit:2}),card('🚉','역 주변 창고',"화물이 모이는 역 주변에 창고와 주택이 늘어요.",'Station depots',stations,{capacity:50})],
 [card('⚙️','농기계 보급',"평야에서 기계가 농사일을 대신해 일꾼들이 떠나요.",'Farm machines',plains,{shock:-.16},true),card('🔧','농기계 수리소',"농기계를 고칠 수 있는 길가 마을에 일감이 생겨요.",'Machine workshops',[28,34],{jobs:2})],
 [card('🛢️','동남 유전 개발',"동섬의 건조한 땅에서 석유가 발견돼 시추와 수출이 시작돼요.",'Southeast oilfields',oil,{jobs:4}),card('🚚','유조차 도로',"유전에서 수출항까지 기름을 나르기 위해 길을 넓혀요.",'Tanker roads',[34,43,52,53],{transit:2})],
 [card('💦','샘강 다목적 댐',"샘강에 물을 가두어 댐 주변에 꾸준히 공급해요.",'Spring River dam',dam,{water:1,growth:.03}),card('⚡','수력 발전소',"떨어지는 물로 만든 전기를 쓰는 공장이 강가에 생겨요.",'Hydropower',[19,20,29],{jobs:1})],
 [card('📦','컨테이너 항만',"항구에 대형 기중기가 들어서 더 많은 화물을 처리해요.",'Container terminals',ports,{jobs:2,capacity:55}),card('🐠','매립으로 줄어든 갯벌',"갯벌을 메우는 동안 어민들이 일터를 잃어요.",'Lost tidal flats',[39,46,47,50],{jobs:-1,shock:-.17},true)],
 [card('✈️','동섬 국제공항',"활주로를 놓기 좋은 동섬의 넓은 평야에 공항이 생겨요.",'Eastern airport',[33],{transit:2}),card('🛣️','공항 접근 도로',"공항과 동쪽 바닷가를 잇는 도로가 열려요.",'Airport roads',access,{transit:1}),card('🏙️','공항 신도시',"공항 가까운 평지에 새 주택이 들어서요.",'Airport suburbs',airport,{growth:.06})],
 [card('🌉','해오름 대교 개통',"서문항과 동문항이 이어져 이제 반대편 섬으로도 이주할 수 있어요.",'Sunrise Bridge opens',bridge,{transit:2,capacity:80}),card('🏢','두 섬의 통근권',"다리를 건너 출퇴근하기 쉬운 평야에 회사들이 모여요.",'Cross-strait commuting',[28,29,33,34],{jobs:2})],
 [card('🌀','동쪽에서 온 태풍',"동섬 해안에 높은 파도가 덮쳐 주민들이 대피해요.",'Eastern typhoon',coast.filter(i=>east.includes(i)),{shock:-.67},true),card('⛴️','여객선 운항 중단',"풍랑으로 배가 멈춰도 다리로 두 섬을 오갈 수 있어요.",'Ferries suspended',ports,{transit:-2},true)],
 [card('🚄','고속철도 연결',"해오름 대교에 철도가 들어서고 도로가 넓어져요. 고속 열차로 두 섬 사이를 출퇴근할 수 있어요.",'High-speed rail across Sunrise Bridge',stations,{growth:.07,capacity:55}),card('🏨','산악 관광',"기차 여행객이 늘어 언덕 마을에 숙박업이 발달해요.",'Mountain tourism',hills,{jobs:2})],
 [card('🌬️','해상 풍력 단지',"바깥 바다의 강한 바람을 이용하는 발전 시설에 일자리가 생겨요.",'Offshore wind',[9,18,27,35,44,53],{jobs:2}),card('🔋','배터리 공장',"전기를 저장할 배터리를 만드는 공장이 철길 옆에 들어서요.",'Battery plants',[24,38],{jobs:2})],
 [card('🔥','동섬 폭염',"동섬 남부에서 물이 빨리 증발해 주민들이 더위를 피해 떠나요.",'Eastern heat wave',[42,43,51,52],{water:-2,shock:-.42},true),card('🌳','서섬 숲 쉼터',"서섬의 숲이 우거진 언덕에 사람들이 모여요.",'West forest refuges',[2,37],{growth:.2},true)],
 [card('🚰','바닷물 담수화',"동남쪽 해안에서 소금을 걸러 낸 물을 유전 지대까지 보내요.",'Desalination',[43,44,52,53],{water:3}),card('🏘️','고지대 이주 주택',"침수에 대비해 언덕에 집을 짓고 수도관을 놓아요.",'Upland housing',hills,{capacity:85,water:1})],
 [card('🌊','해수면 상승과 만조 침수',"바닷물이 높아져 만조 때 낮은 항구와 옛 갯벌이 물에 잠겨요.",'Rising seas and tidal floods',low,{shock:-.95,transit:-2}),card('🛟','언덕으로 집단 이주',"침수된 마을에서 떠난 주민들이 가까운 구릉 두 곳에 나뉘어 정착해요.",'Upland resettlement',hills,{growth:.16})]
];
const fields={
 water:['물','Water'],jobs:['일자리','Jobs'],transit:['교통','Transit'],capacity:['수용 인구','Capacity'],
 growth:['성장률','Growth'],shock:['성장률','Growth']
};
function events(turn,en=false){
 return timeline[turn].map(({icon,title,story,en:english,area,changes,temporary})=>{
  const places=area.map(i=>String.fromCharCode(65+i%9)+(1+Math.floor(i/9))).join(' · ');
  const effects=Object.entries(changes).map(([k,n])=>fields[k][+en]+' '+(n>0?'+':'')+(Math.abs(n)<1?Math.round(n*100)+'%p':n)).join(', ');
  const note=turn===bridgeTurn?(en?' Residents can now move between islands.':' 이제 주민이 다리를 건너 이주할 수 있어요.'):
   turn===23?(en?' Flood victims move to nearby hills.':' 침수된 마을 주민은 가까운 구릉으로 옮겨요.'):'';
  return {title:en?english:title,icon,description:en?places+' · '+effects+(temporary?(en?' (this turn)':' (이번 턴)'):'')+note:story};
 });
}
const limit=n=>Math.max(0,Math.min(5,n));
function details(i,turn,count=Infinity){
 const c=cells[i];
 if(c.kind==='O')return null;
 const [,icon,water,score]=terrain[c.kind];
 const d={water:c.kind==='R'?3:water,transit:0,jobs:0,growth:0,shock:0,capacity:210};
 for(let t=0;t<=Math.min(turn,ROUND_COUNT-1);t++){
  timeline[t].forEach(({area,changes,temporary},j)=>{
   if((temporary&&t!==turn)||(t===turn&&j>=count)||!area.includes(i))return;
   for(const [key,n] of Object.entries(changes))d[key]+=n;
  });
 }
 for(const key of ['water','transit','jobs'])d[key]=limit(d[key]);
 const rate=Math.max(-.48,Math.min(.56,(d.water+score-5)*.044+d.transit*.032+d.jobs*.045+d.growth+d.shock));
 const resource=oil.includes(i)&&turn-(count===0?1:0)>=13?'석유':mines.includes(i)?'광물':c.kind==='C'?'수산물':c.kind==='D'?'모래·암석':score>=4?'농경지':'목재';
 return {...d,icon,land:terrainName(c),climate:dry.includes(i)?'건조함':c.y<2?'서늘함':west.includes(i)?'온화함':'따뜻함',resource,rate,capacity:d.capacity+d.water*9+d.jobs*15+d.transit*10};
}
function migration(origin,turn,count,targets){
 const stage=turn-(count===0?1:0);
 const reachable=i=>stage>=bridgeTurn||west.includes(i)===west.includes(origin);
 const distance=i=>Math.abs(cells[i].x-cells[origin].x)+Math.abs(cells[i].y-cells[origin].y);
 const flooding=stage>=23&&low.includes(origin);
 let options=flooding?hills:targets.filter(reachable);
 if(!options.length)options=tiles((c,i)=>reachable(i)&&details(i,turn,count).rate>0);
 return [...options].sort((a,b)=>distance(a)-distance(b)).slice(0,2);
}
function infrastructureAt(i,t){
 const tags=[];
 if(t>=MINE_TURN&&mines.includes(i))tags.push('mine');
 if(t>=DAM_TURN&&i===20)tags.push('dam');
 if(t>=DAM_TURN&&dam.includes(i))tags.push('damWater');
 if(t>=AIRPORT_TURN&&i===33)tags.push('airport');
 if(t>=AIRPORT_TURN&&access.includes(i))tags.push('airportRoad');
 if(t>=AIRPORT_TURN&&airport.includes(i))tags.push('airportGrowth');
 if(t>=bridgeTurn&&bridge.includes(i))tags.push('bridge');
 return tags;
}
function settlementStyle(i,t,n){
 if(!n)return null;
 const sprite=t>=13&&oil.includes(i)?5:t>=HARBOR_TURN&&ports.includes(i)?(t>=15?6:7):t>=16&&n>=65?4:t>=10&&(mines.includes(i)||trunk.includes(i))?3:t>=12?9:t>=7?8:t>=5&&['M','H'].includes(cells[i].kind)?2:t>=2?1:0;
 return {sprite,tone:['camp','farm','stone','industry','modern','oil','port','port','tiled','mechanized'][sprite],title:['초기 정착지','농경 마을','산지 마을','산업 도시','현대 도시','석유 산업 마을','물류 항구 도시','항구 마을','기와집 농경 중심지','기계화 농촌'][sprite]};
}
const turnEvents=t=>events(t);
export const isles={
 cells,details,turnEvents,events,infrastructureAt,settlementStyle,routes,bridge,bridgeTurn,ports,stations,access,
 isLowCoast:i=>low.includes(i),alignPopulation:pop=>pop,eventSites:timeline.map(cards=>cards[0].area[0]),
 ...simulation({cells,details,turnEvents,migration})
};
