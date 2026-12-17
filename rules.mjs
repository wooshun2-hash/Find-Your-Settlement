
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
 ['산업화','광산과 공장','광물이 나는 산지와 구릉 및 중앙 교통로에 일자리가 생겨요. D2·C5에는 대표 광산이 들어서요.','인문환경','🏭'],
 ['철도 시대','증기 철도 개통','중앙 철도가 빠른 이동과 제품 운송을 가능하게 해요.','인문환경','🚂'],
 ['농촌의 변화','농업 기계화','기계가 농사일을 대신하면서 평야 일부의 농업 일자리가 줄어요.','인문환경','🚜'],
 ['에너지의 전환','석유 산업','석유를 개발하자 사막과 남동쪽 해안에 새 일자리가 생겨요.','인문환경','🛢️'],
 ['물 관리','댐과 저수지','강 주변에 물을 저장해 계절에 관계없이 공급해요. E5 댐과 상하좌우 인접 지역의 물 공급과 정착도 개선돼요.','인문환경','💦'],
 ['대량 해상 운송','컨테이너 항만','큰 항만에 물류 시설과 일자리가 모여요.','인문환경','🚢'],
 ['하늘길 시대','항공 발전','G4 평야에 공항이 들어서 교통이 좋아지고 주변 평야의 정착도 늘어요.','인문환경','✈️'],
 ['도시화','대도시로 이동','중앙 교통로의 거점에 학교, 병원, 서비스 일자리가 모여요.','인문환경','🏙️'],
 ['해안 재해','태풍과 해일','바닷물이 해안으로 밀려와 이번 턴에 해안 인구가 줄어요.','자연환경','🌀'],
 ['고속 교통','고속철 개통','철도 거점 사이의 이동 시간이 줄어 역 주변에 사람이 모여요.','인문환경','🚄'],
 ['디지털 연결','인터넷과 원격근무','구릉과 교통망 밖의 마을에도 원격으로 일할 기회가 생겨요.','인문환경','🖥️'],
 ['기후 위기','장기 폭염','물이 부족한 남쪽과 사막에서 열과 물 부족의 영향이 커져요.','자연환경','🌡️'],
 ['기후 적응','해수 담수화','남쪽 해안에서 바닷물을 처리해 생활용수를 확보해요.','인문환경','🚰'],
 ['오늘의 해안','온난화와 해수면 상승','따뜻해진 바닷물이 팽창하고 육지의 얼음이 녹으면서 해수면이 올라요. 아르카 대륙의 낮은 항구는 만조 때 침수돼 일부 주민이 내륙으로 옮겨요.','자연환경','🌊']
];
export const years=[-7500,-5200,-3350,-2400,-1200,-800,-400,150,800,1300,1760,1840,1885,1910,1935,1965,1978,1994,2005,2015,2018,2020,2023,2026];
export const ROUND_COUNT=phases.length;
export const DEFAULT_TURN_SECONDS=120;
export const TURN_SECONDS=[60,120,180];
export const RAIL_TURN=11;
export const HIGH_SPEED_TURN=19;
export const HARBOR_TURN=4;
export const PORT_TURN=8;
export const OIL_TURN=13;
export const CONTAINER_TURN=15;
export const COASTAL_RISK_TURN=21;
export const SEA_LEVEL_TURN=23;
export const MINE_TURN=10, DAM_TURN=14, AIRPORT_TURN=16;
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
export const cells=rows.flatMap((row,y)=>[...row].map((kind,x)=>({kind,x,y,landform:x===1&&y===3?'M':kind})));
export const terrainName=({kind,landform})=>kind===landform?terrain[kind][0]:terrain[landform][0]+'·'+terrain[kind][0];
export const grant=t=>t===0?100:t>0&&t<ROUND_COUNT?40:0;
export const needsPlacementNote=t=>t===0||t===9||t===ROUND_COUNT-1;
export const placementFactors={land:'지형',water:'물',transit:'교통',jobs:'일자리'};
export const populationPredictions={grow:'증가',steady:'유지',shrink:'감소'};
export function placementNote(value,allocation){
 if(!value||!Number.isInteger(value.tile)||!(allocation[value.tile]>0))return null;
 if(typeof value.factor!=='string'||!Object.hasOwn(placementFactors,value.factor))return null;
 if(typeof value.prediction!=='string'||!Object.hasOwn(populationPredictions,value.prediction))return null;
 const explanation=typeof value.explanation==='string'?value.explanation.trim():'';
 if(explanation.length<5||explanation.length>100||(explanation.match(/[\p{L}\p{N}]/gu)?.length??0)<3)return null;
 return {tile:value.tile,factor:value.factor,prediction:value.prediction,explanation};
}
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
function cellFeatures({kind,landform,x,y},i){
 const coast=kind==='C';
 const plain=kind==='F';
 const hills=kind==='H';
 const mountain=landform==='M';
 const desert=kind==='D';
 const river=kind==='R';
 const irrigated=cells.some(c=>c.kind==='R'&&Math.abs(x-c.x)+Math.abs(y-c.y)<=1);
 const oil=desert||(coast&&y>=4&&x>=6);
 const metal=mountain||(hills&&i%2===0);
 const mainRoute=y===2||x===4;
 return {index:i,x,y,ocean:kind==='O',coast,lowCoast:coast&&(y>=5||x===8&&y===4),plain,hills,mountain,desert,river,irrigated,oil,metal,mainRoute,north:y<2,south:y>=5,east:x>=6,hub:mainRoute&&(plain||river||coast)};
}
const features=cells.map(cellFeatures);
// Shared geography for the map, tile details and turn calculation. Turn indices are zero-based.
export const MINE_TILES=Object.freeze([12,38]);
export const DAM_TILE=40;
export const AIRPORT_TILE=33;
export const AIRPORT_ROAD_TILES=Object.freeze([32,23]);
// Drawing anchors: 1200 × 800 map. Keep these in the shared geography for consistency checks.
export const MINE_SITES=Object.freeze({12:[448,180],38:[323,515]});
export const DAM_SITE=Object.freeze([615,516]);
export const AIRPORT_SITE=Object.freeze([866,420]);
export const AIRPORT_ROAD=Object.freeze([[856,442],[835,442],[807,434],[782,421],[746,420],[719,405],[708,382],[707,353],[710,330]]);
const adjacent=(a,b)=>Math.abs(cells[a].x-cells[b].x)+Math.abs(cells[a].y-cells[b].y)===1;
export const DAM_SERVICE_TILES=Object.freeze(cells.flatMap((cell,i)=>cell.kind!=='O'&&(i===DAM_TILE||adjacent(i,DAM_TILE))?[i]:[]));
export const AIRPORT_SERVICE_TILES=Object.freeze(cells.flatMap((cell,i)=>cell.kind==='F'&&(i===AIRPORT_TILE||adjacent(i,AIRPORT_TILE))?[i]:[]));
export function infrastructureAt(index,turn){
 const tags=[];
 if(turn>=MINE_TURN&&MINE_TILES.includes(index))tags.push('mine');
 if(turn>=DAM_TURN&&index===DAM_TILE)tags.push('dam');
 if(turn>=DAM_TURN&&DAM_SERVICE_TILES.includes(index))tags.push('damWater');
 if(turn>=AIRPORT_TURN&&index===AIRPORT_TILE)tags.push('airport');
 if(turn>=AIRPORT_TURN&&AIRPORT_ROAD_TILES.includes(index))tags.push('airportRoad');
 if(turn>=AIRPORT_TURN&&AIRPORT_SERVICE_TILES.includes(index))tags.push('airportGrowth');
 return tags;
}
export const isLowCoast=i=>features[i].lowCoast;
const inland=f=>!f.coast;
const farm=f=>f.plain||f.river;
const highCoast=f=>f.coast&&!f.lowCoast;
const drylands=f=>f.desert||f.hills;
const regionalEvent=(title,icon,description,where,changes,lasting=false)=>({title,icon,description,where,changes,lasting});
const extraEvents=[
 [regionalEvent('씨앗 저장','🌱','농경지와 강 유역에서 다음 해에 심을 씨앗을 저장해 정착이 늘어요.',farm,{growth:.08})],
 [regionalEvent('농경지 확장','🌾','평야에서는 밭을 넓혀 더 많은 사람이 살 수 있게 돼요.',f=>f.plain,{capacity:26},true)],
 [regionalEvent('구릉 피난처','🛖','강이 넘치자 가까운 구릉에 임시 거처가 들어서요.',f=>f.hills&&f.irrigated,{growth:.12,capacity:24})],
 [regionalEvent('교역 쉼터','🏺','주요 육로를 오가는 상인을 위해 쉼터와 가게가 생겨요.',f=>f.hub,{jobs:1,growth:.035},true)],
 [regionalEvent('연안 어업','🐟','만과 포구에 어시장이 열려 해안 마을이 자라요.',f=>f.coast,{growth:.14}),
  regionalEvent('해안 교역소','📦','포구의 창고와 교역소가 해안의 수용력을 높여요.',f=>f.coast,{capacity:28},true)],
 [regionalEvent('공동 우물','🪣','강 주변에 공동 우물을 파 가뭄 때도 물을 나눠 써요.',f=>f.irrigated&&!f.river,{water:1})],
 [regionalEvent('나루터 장터','🧺','강 나루에 뱃사공과 물건을 파는 상인이 모여요.',f=>f.river,{jobs:1,growth:.065})],
 [regionalEvent('벽돌로 포장한 가도','🧱','육로를 벽돌로 깔아 진흙에 빠지는 일이 줄고 이동이 쉬워져요.',f=>f.mainRoute,{transit:1},true)],
 [regionalEvent('바닷길 세관','⚖️','동쪽 항구에 세관과 상점이 더 들어서요.',f=>f.east&&f.coast,{growth:.09})],
 [regionalEvent('구호 물자 도착','🧺','화산 피해가 적은 평야에 구호 시설이 마련돼요.',f=>f.plain,{capacity:24,growth:.05})],
 [regionalEvent('광산 마을의 분진','🌫️','광산 주변 일부 구릉에서 공기가 나빠져 주민이 떠나요.',f=>f.metal&&f.hills,{shock:-.19}),
  regionalEvent('하천 공방','⚙️','흐르는 물을 동력으로 쓰는 공방이 강 주변에 들어서요.',f=>f.river,{capacity:20},true)],
 [regionalEvent('역 주변 숙소','🏘️','중앙 철도 거점에 여관과 주택이 들어서요.',f=>f.hub,{growth:.045,capacity:22},true)],
 [regionalEvent('냉장 창고','🧊','철길과 가까운 평야에 농산물을 보관할 창고가 생겨요.',f=>f.plain&&f.mainRoute,{capacity:20},true)],
 [regionalEvent('아스팔트 포장','🚗','석유를 이용해 큰길을 포장하자 수송이 빨라져요.',f=>f.mainRoute,{transit:1},true)],
 [regionalEvent('저수지 수몰','🏞️','댐이 완공되며 하류의 일부 마을이 물에 잠겨 주민이 떠나요.',f=>f.river&&f.south,{shock:-.37})],
 [regionalEvent('항만 배후 창고','🏗️','큰 항구 뒤에 물류단지가 들어서 정착 공간이 늘어요.',f=>f.coast,{capacity:38},true),
  regionalEvent('기름 유출','🛢️','남동쪽 석유 항구 주변에서 기름이 새어 어업이 타격을 받아요.',f=>f.coast&&f.oil,{jobs:-2,shock:-.25})],
 [regionalEvent('공항 접근 도로','🚌','G4 공항에서 F4·F3을 거쳐 기존 교통로로 이어져 이동이 쉬워져요.',f=>AIRPORT_ROAD_TILES.includes(f.index),{transit:1},true)],
 [regionalEvent('교외 주택지','🏠','중심 도시 주변 들판에 집이 늘어 더 많은 사람이 살 수 있어요.',f=>f.plain&&f.irrigated,{capacity:34},true)],
 [regionalEvent('저지대 항만 침수','🌊','해일이 낮은 부두를 덮치면서 항만 일자리와 정착 공간이 줄어요.',f=>f.lowCoast,{jobs:-2,capacity:-50,shock:-.26}),
  regionalEvent('내륙 대피소','🛖','해안에서 떠난 주민을 위해 물이 있는 내륙에 대피소가 열려요.',f=>f.irrigated&&!f.coast,{capacity:38,growth:.06})],
 [regionalEvent('고속도로 개통','🛣️','고속도로 나들목 주변의 물류와 상업이 늘어요.',f=>f.hub,{capacity:22,growth:.035},true)],
 [regionalEvent('태양광 단지','☀️','일조량이 많은 구릉과 사막에 발전 시설이 들어서요.',drylands,{capacity:18,growth:.05},true)],
 [regionalEvent('잦아진 만조 침수','⚠️','지구온난화로 바닷물이 높아지면서 저지대 항구의 작업장이 자주 잠겨요.',f=>f.lowCoast,{jobs:-2,capacity:-44,shock:-.20},true)],
 [regionalEvent('방파제 보강','🧱','높은 해안 항구는 방파제를 보강해 파도에 의한 피해를 줄여요.',highCoast,{capacity:24,shock:.07},true)],
 [regionalEvent('바닷물이 스민 우물','💧','바닷물이 낮은 해안의 지하수에 스며들어 마실 물과 일자리가 더 줄어요.',f=>f.lowCoast,{water:-2,jobs:-2,capacity:-65}),
  regionalEvent('내륙 이주 단지','🏘️','침수 지역 주민을 위해 물과 교통이 있는 내륙에 주택을 마련해요.',f=>inland(f)&&(f.irrigated||f.hub),{capacity:60,growth:.07})]
];
// Advanced mode: every turn after the first adds one seeded "variable" event in a random region,
// so each classroom game plays out differently on the same continent.
export const GAME_MODES=['basic','advanced'];
const regions=[
 {id:'north',ko:'북부',en:'Northern',where:f=>f.y<=1},
 {id:'west',ko:'서부',en:'Western',where:f=>f.x<=2&&f.y>=2&&f.y<=4},
 {id:'central',ko:'중부',en:'Central',where:f=>f.x>=3&&f.x<=5&&f.y>=2&&f.y<=4},
 {id:'east',ko:'동부',en:'Eastern',where:f=>f.x>=6&&f.y>=2&&f.y<=4},
 {id:'south',ko:'남부',en:'Southern',where:f=>f.y>=5}
];
const upland=f=>f.hills||f.mountain;
const variablePool=[
 {key:'quake',icon:'🏚️',ko:['지진','지역에 지진이 일어나 집과 길이 무너졌어요.'],en:['Earthquake','An earthquake damages homes and roads across the region.'],where:()=>true,changes:{shock:-.3,capacity:-30},min:1},
 {key:'harvest',icon:'🌾',ko:['대풍년','지역 농경지에 비가 알맞게 내려 큰 풍년이 들었어요.'],en:['Bumper Harvest','Perfect rains bring a bumper harvest to the region’s farmland.'],where:farm,changes:{growth:.1},min:1},
 {key:'locust',icon:'🦗',ko:['메뚜기 떼','지역 들판에 메뚜기 떼가 몰려와 농사를 망쳤어요.'],en:['Locust Swarm','Locusts sweep across the region’s fields and ruin the crops.'],where:farm,changes:{shock:-.2},min:2},
 {key:'wildfire',icon:'🔥',ko:['큰 산불','지역의 숲과 구릉에 큰 산불이 나 주민이 대피해요.'],en:['Wildfire','A large wildfire forces people in the region’s forests and hills to flee.'],where:upland,changes:{shock:-.22},min:2},
 {key:'storm',icon:'⛈️',ko:['집중 호우','지역에 폭우가 쏟아져 강가와 낮은 땅이 물에 잠겼어요.'],en:['Torrential Rain','Heavy rain floods riverbanks and low ground in the region.'],where:f=>f.river||f.plain||f.lowCoast,changes:{shock:-.28},min:1},
 {key:'dry',icon:'🏜️',ko:['가뭄','지역에 오랫동안 비가 오지 않아 우물이 말랐어요.'],en:['Drought','A long dry spell leaves the region’s wells empty.'],where:()=>true,changes:{water:-2,shock:-.12},min:1},
 {key:'spring',icon:'⛲',ko:['지하수 발견','지역의 메마른 땅에서 지하수를 찾아 우물을 팠어요.'],en:['Groundwater Found','Wells tap new groundwater beneath the region’s dry land.'],where:f=>f.desert||f.hills||!f.irrigated,changes:{water:2},lasting:true,min:2},
 {key:'gold',icon:'💰',ko:['금광 발견','지역의 산지와 구릉에서 금광이 발견돼 광부들이 몰려와요.'],en:['Gold Strike','Gold is found in the region’s highlands and miners rush in.'],where:upland,changes:{jobs:2,growth:.04},lasting:true,min:3},
 {key:'route',icon:'🐪',ko:['새 교역로','지역을 지나는 새 교역로가 열려 오가는 사람이 늘어요.'],en:['New Trade Route','A new trade route opens through the region.'],where:()=>true,changes:{transit:1},lasting:true,min:3},
 {key:'pirates',icon:'🏴‍☠️',ko:['해적 출몰','지역 바다에 해적이 나타나 항구 마을이 불안해졌어요.'],en:['Pirate Raids','Pirates appear off the region’s coast and harbor towns suffer.'],where:f=>f.coast,changes:{jobs:-1,shock:-.18},min:4,max:14},
 {key:'plague',icon:'🦠',ko:['전염병','사람이 붐비는 지역 마을에 전염병이 돌아요.'],en:['Epidemic','An epidemic spreads through the region’s crowded towns.'],where:f=>f.hub||f.river||f.coast,changes:{shock:-.25},min:3,max:17},
 {key:'factory',icon:'🏭',ko:['공장 단지 유치','지역에 새 공장 단지가 들어서 일자리가 늘어요.'],en:['Industrial Park','A new industrial park brings jobs to the region.'],where:()=>true,changes:{jobs:2},lasting:true,min:10},
 {key:'tourism',icon:'📸',ko:['관광지 개발','지역의 경치 좋은 곳에 관광객이 찾아와 가게와 숙소가 생겨요.'],en:['Tourism Boom','Visitors flock to the region’s scenery, opening shops and inns.'],where:f=>f.coast||upland(f),changes:{jobs:1,growth:.05},lasting:true,min:15},
 {key:'newtown',icon:'🏗️',ko:['신도시 건설','지역에 계획 신도시가 들어서 살 곳이 크게 늘어요.'],en:['Planned New Town','A planned new town adds plenty of housing in the region.'],where:f=>f.irrigated||f.hub||f.plain,changes:{capacity:45,growth:.05},lasting:true,min:16}
];
function seededRandom(seed){
 let a=seed>>>0;
 return ()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296};
}
const variableCache=new Map();
export function variableEvents(seed){
 if(!seed)return phases.map(()=>[]);
 if(variableCache.has(seed))return variableCache.get(seed);
 const random=seededRandom(seed);
 let last=null;
 const result=phases.map((_,turn)=>{
  if(turn===0)return [];
  const options=[];
  for(const kind of variablePool){
   if(kind.key===last||turn<kind.min||turn>(kind.max??ROUND_COUNT))continue;
   for(const region of regions)if(features.some(f=>!f.ocean&&region.where(f)&&kind.where(f)))options.push([kind,region]);
  }
  const [kind,region]=options[Math.floor(random()*options.length)];
  last=kind.key;
  return [{title:region.ko+' '+kind.ko[0],icon:kind.icon,description:region.ko+' '+kind.ko[1],
   en:[region.en+' '+kind.en[0],kind.en[1].replace('the region',region.en.toLowerCase()+' region')],
   where:f=>!f.ocean&&region.where(f)&&kind.where(f),changes:kind.changes,lasting:Boolean(kind.lasting),variable:true}];
 });
 variableCache.set(seed,result);
 if(variableCache.size>64)variableCache.delete(variableCache.keys().next().value);
 return result;
}
const scenarioCache=new Map();
function scenario(seed=0){
 if(scenarioCache.has(seed))return scenarioCache.get(seed);
 const variable=variableEvents(seed);
 const events=extraEvents.map((list,turn)=>[...list,...variable[turn]]);
 const active=events.map((list,turn)=>{
  const previous=events.slice(0,turn).flat().filter(event=>event.lasting);
  return [previous,previous,...list.map((_,i)=>[...previous,...list.slice(0,i+1)])];
 });
 const value={events,active};
 scenarioCache.set(seed,value);
 if(scenarioCache.size>64)scenarioCache.delete(scenarioCache.keys().next().value);
 return value;
}
export function turnEvents(turn,seed=0){
 const [,title,description,category,icon]=phases[turn];
 return [{title,description,category,icon},...scenario(seed).events[turn].map(({title,icon,description,en,variable})=>({title,icon,description,...(en?{en}:{}),...(variable?{variable}:{})}))];
}
const limit=(n,low=0,high=5)=>Math.max(low,Math.min(high,n));
const primaryTurn=(turn,eventCount)=>eventCount===0?turn-1:turn;
export function details(i,turn,eventCount=Infinity,seed=0){
 const cell=cells[i];
 const {kind,landform}=cell;
 if(kind==='O')return null;
 const t=primaryTurn(turn,eventCount);
 const [,icon,baseWater,landScore]=terrain[landform];
 const f=features[i];
 const climate=f.north?'서늘함':f.desert?'건조함':f.south?'따뜻함':'온화함';
 let water=baseWater, transit=0, jobs=0, shock=0, growth=0, space=0;
 if(t>=1&&f.irrigated)water+=2;
 if(t===turn&&t===2&&f.river)shock-=.36;
 if(t>=3&&f.mainRoute)transit+=1;
 if(t>=HARBOR_TURN&&f.coast){transit+=2;jobs+=1}
 if(t===turn&&t===5){water-=f.river?1:2;if(f.desert||water<=0)shock-=.21}
 if(t>=6&&(f.river||(f.coast&&f.south)))transit+=1;
 if(t>=7&&f.plain)growth+=.07;
 if(t>=PORT_TURN&&f.coast){jobs+=1;if(f.east)growth+=.035}
 if(t===turn&&t===9&&(f.mountain||(f.hills&&f.north)))shock-=.4;
 if(t>=10&&(f.metal||f.mainRoute))jobs+=2;
 if(t>=RAIL_TURN&&f.mainRoute)transit+=2;
 if(t>=12&&f.plain&&!f.mainRoute)shock-=.11;
 if(t>=OIL_TURN&&f.oil)jobs+=4;
 if(t>=DAM_TURN&&f.irrigated){water+=1;growth+=.045}
 if(t>=DAM_TURN&&DAM_SERVICE_TILES.includes(i)){water+=1;growth+=.03}
 if(t>=CONTAINER_TURN&&f.coast){jobs+=2;if(f.east)growth+=.06}
 if(t>=AIRPORT_TURN&&i===AIRPORT_TILE)transit+=2;
 if(t>=AIRPORT_TURN&&AIRPORT_SERVICE_TILES.includes(i))growth+=.06;
 if(t>=17&&f.hub){jobs+=2;growth+=.045}
 if(t===turn&&t===18&&f.coast)shock-=.58;
 if(t>=HIGH_SPEED_TURN&&f.mainRoute){transit+=2;if(f.hub)growth+=.065}
 if(t>=20&&(f.hills||(!f.mainRoute&&f.plain)))jobs+=2;
 if(t===turn&&t===21&&(f.south||f.desert)){water-=2;shock-=.31}
 if(t>=22&&f.coast&&f.south)water+=2;
 if(t>=SEA_LEVEL_TURN&&f.coast){
  if(f.lowCoast){transit-=2;shock-=.70}
  else{transit-=1;shock-=.42}
 }
 const modifiers=scenario(seed).active[Math.min(turn,ROUND_COUNT-1)];
 for(const event of modifiers?.[Math.min(eventCount,modifiers.length-1)]??[]){
  if(!event.where(f))continue;
  water+=event.changes.water??0;
  transit+=event.changes.transit??0;
  jobs+=event.changes.jobs??0;
  shock+=event.changes.shock??0;
  growth+=event.changes.growth??0;
  space+=event.changes.capacity??0;
 }
 water=limit(water);transit=limit(transit);jobs=limit(jobs);
 const natural=water+landScore+(climate==='온화함'?1:0);
 const baseline=limit((natural-5)*.047+(transit+jobs)*(t>=10?.061:.037)+growth,-.48,.56);
 const rate=limit(baseline+shock,-.48,.56);
 const capacity=235+transit*10+jobs*14+water*8+(t>=7&&f.plain?55:0)+space;
 const resource=f.oil&&t>=OIL_TURN?'석유':f.metal&&f.coast?'광물·수산물':f.metal?'광물':f.coast?'수산물':f.desert?'모래·암석':landScore>=4?'농경지':'목재';
 return {land:terrainName(cell),icon,climate,water,resource,transit,jobs,rate,capacity};
}
export function settlementStyle(index,turn,count){
 if(count<=0)return null;
 const f=features[index];
 const upland=f.hills||f.mountain;
 if(turn>=OIL_TURN&&f.oil)return {sprite:5,tone:'oil',title:f.coast?'석유 항구':'석유 산업 마을'};
 if(turn>=PORT_TURN&&f.coast)return turn>=CONTAINER_TURN
   ?{sprite:6,tone:'port',title:count>=100?'물류 항구 도시':'물류 항구 마을'}
   :{sprite:7,tone:'port',title:count>=100?'항구 도시':'항구 마을'};
 if(turn>=16&&(count>=150||count>=65&&(f.mainRoute||f.metal)))return {sprite:4,tone:'modern',title:count>=150?'현대 도시':'현대 소도시'};
 if(turn>=10&&(f.metal||f.mainRoute))return {sprite:3,tone:'industry',title:count>=110?'산업 도시':'산업 마을'};
 if(turn>=16)return upland?{sprite:11,tone:'modern-rural',title:'현대 산지 마을'}:{sprite:10,tone:'modern-rural',title:'현대 농촌'};
 if(turn>=12)return {sprite:9,tone:'mechanized',title:upland?'근대 산지 마을':'기계화 농촌'};
 if(turn>=5&&upland)return {sprite:2,tone:'stone',title:'산지 마을'};
 if(turn>=7)return {sprite:8,tone:'tiled',title:count>=100?'기와집 농경 중심지':'기와집 농촌'};
 if(turn>=2)return {sprite:1,tone:'farm',title:count>=100?'농경 중심지':'농경 마을'};
 return {sprite:0,tone:'camp',title:'초기 정착지'};
}
export function resolve(pop,allocation,t,eventCount=Infinity,seed=0){
 const base=pop.map((n,i)=>n+allocation[i]);
 const inhabited=base.flatMap((n,i)=>n>0?[[i,details(i,t,eventCount,seed)]]:[]);
 const targets=inhabited.filter(([,d])=>d.rate>0).map(([id])=>id);
 const coastalMigration=primaryTurn(t,eventCount)>=SEA_LEVEL_TURN;
 const next=base.slice();
 for(const [i,{rate,capacity}] of inhabited){
  if(rate>=0)next[i]+=Math.round(base[i]*rate*Math.max(0,1-base[i]/capacity));
  else{
   const leaving=Math.min(base[i],Math.max(1,Math.round(-base[i]*rate)));
   next[i]-=leaving;
   const destinations=coastalMigration&&features[i].coast?inlandRefuges(i,t,eventCount,seed):targets;
   destinations.forEach((destination,j)=>{
    next[destination]+=Math.floor(leaving/destinations.length)+(j<leaving%destinations.length?1:0);
   });
  }
 }
 return next;
}
function inlandRefuges(origin,turn,eventCount,seed){
 const {x,y}=cells[origin];
 return cells.flatMap((cell,id)=>{
  if(cell.kind==='O'||features[id].coast||details(id,turn,eventCount,seed).rate<=0)return [];
  return [[id,Math.abs(cell.x-x)+Math.abs(cell.y-y)]];
 }).sort((a,b)=>a[1]-b[1]).slice(0,2).map(([id])=>id);
}
export function eventPopulationChanges(pop,allocation,turn,seed=0){
 const baseline=resolve(pop,allocation,turn,0,seed);
 let result=baseline;
 const changes=turnEvents(turn,seed).map((_,i)=>{
  const next=resolve(pop,allocation,turn,i+1,seed);
  const byTile=next.map((count,index)=>count-result[index]);
  result=next;
  return {byTile,total:sum(byTile)};
 });
 return {baseline,result,changes};
}
export function allocationOkay(a,t){
 return Array.isArray(a)&&a.length===cells.length&&a.every((n,i)=>Number.isInteger(n)&&n>=0&&n<=grant(t)&&(cells[i].kind!=='O'||n===0))&&sum(a)===grant(t);
}


// How the events of one resolved turn changed a single tile, event by event (for the inspector and map badges).
const GAUGES=['water','transit','jobs'];
function diff(after,before){
 const change={};
 for(const key of GAUGES)if(after[key]!==before[key])change[key]=after[key]-before[key];
 if(after.capacity!==before.capacity)change.capacity=after.capacity-before.capacity;
 if(Math.abs(after.rate-before.rate)>=.005)change.rate=after.rate-before.rate;
 return change;
}
export function tileEventEffects(i,turn,seed=0){
 if(cells[i].kind==='O'||turn<0)return null;
 const events=turnEvents(turn,seed);
 const effects=[];
 let before=details(i,turn,0,seed);
 events.forEach((event,index)=>{
  const after=details(i,turn,index+1,seed);
  const change=diff(after,before);
  if(Object.keys(change).length)effects.push({index,title:event.title,icon:event.icon,...(event.en?{en:event.en}:{}),change});
  before=after;
 });
 const previous=turn>0?details(i,turn-1,Infinity,seed):null;
 const start=details(i,turn,0,seed);
 const recovery=previous?diff(start,previous):{};
 delete recovery.rate;
 const final=details(i,turn,Infinity,seed);
 const total=previous?diff(final,previous):{};
 return {effects,recovery:Object.keys(recovery).length?recovery:null,total};
}
