
import {MINE_TURN,DAM_TURN,AIRPORT_TURN,phases,chapters,years,ROUND_COUNT,TURN_SECONDS,DEFAULT_TURN_SECONDS,HARBOR_TURN,CONTAINER_TURN,RAIL_TURN,HIGH_SPEED_TURN,COASTAL_RISK_TURN,SEA_LEVEL_TURN,terrain,terrainName as koTerrainName,empty,grant,sum,roadDevelopment as koRoadDevelopment} from '/rules.mjs';
import * as arka from '/rules.mjs';
import {isles} from '/isles.mjs';
document.documentElement.dataset.k='Q2h1YmJ5ZWR17J2YIOyggOyekeusvOyeheuLiOuLpC4=';
let islands=false;
let {infrastructureAt,turnEvents,eventPopulationChanges,cells,details:koDetails,tileEventEffects,resolve,settlementStyle:koSettlementStyle,isLowCoast}=arka;
function selectMap(id){
 islands=id==='isles';
 ({infrastructureAt,turnEvents,eventPopulationChanges,cells,details:koDetails,tileEventEffects,resolve,settlementStyle:koSettlementStyle,isLowCoast}=islands?isles:arka);
 selected=islands?20:22;
 effectCache.clear();
}

import {roomQRPath} from '/room-qr.mjs';
import * as geography from '/cartography.mjs';
const hasHarbor=i=>islands?isles.ports.includes(i):geography.hasHarbor(i);
const hasRailStation=i=>islands?isles.stations.includes(i):geography.hasRailStation(i);
const settlementPoint=(i,t)=>geography.settlementPoint(i,t,islands);
import {paintMaps} from '/cartography.mjs';
import {isEn,langPrefix,enChapters,enPhases,enTerrain,enLandmarks,trTerrainName,trDetails,trSettlement,trRoad,trTurnEvents} from '/i18n.mjs';

const L=(ko,en)=>isEn?en:ko;
const mapName=()=>islands?L('해오름 쌍섬','Sunrise Isles'):L('아르카 대륙','Continent of Arka');
function mapPicker(){
 return `<fieldset class="map-picker"><legend>${L('탐험 지도','Expedition map')}</legend>
 <label><input type="radio" name="mapId" value="arka" checked><span><i class="map-sample" aria-hidden="true"></i><b>${L('아르카 대륙','Arka')}</b>${L('큰 강과 내륙 교역로','River and trade routes')}</span></label>
 <label><input type="radio" name="mapId" value="isles"><span><i class="map-sample isles" aria-hidden="true"></i><b>${L('해오름 쌍섬','Sunrise Isles')}</b>${L('두 섬과 해협을 잇는 다리','Two islands and a bridge')}</span></label></fieldset>`;
}
const terrainName=cell=>trTerrainName(cell,koTerrainName);
const details=(i,turn,eventCount)=>trDetails(koDetails(i,turn,eventCount));
const villageTitles=[
 ['산악 야영지','Alpine camp'],['산장','Mountain lodge'],['산비탈 마을','Alpine village'],['산악 산업 마을','Mountain industry'],
 ['숲속 야영지','Forest camp'],['숲속 농가','Woodland cottage'],['숲속 마을','Forest village'],['산림 마을','Woodland town'],
 ['사막 야영지','Desert camp'],['사막 마을','Desert village'],['해안 어촌','Fishing village'],['해안 마을','Coastal village'],
 ['강가 움막','Riverside hut'],['강변 마을','Riverside village'],null,['계단식 농경 마을','Terraced village'],
 null,['물레방아 마을','Watermill village'],null,null,null,null,null,['사막 도시','Desert town'],
 null,['숲속 도시','Woodland city'],['녹지 도시','Garden city'],['산악 광산촌','Mountain mining town']
];
function settlementStyle(i,turn,count){
 const style=trSettlement(koSettlementStyle(i,turn,count));
 if(!style)return null;
 const {art}=geography.siteArt(i,islands,style.sprite,turn);
 const title=villageTitles[art];
 return title?{...style,title:L(...title)}:style;
}
const roadDevelopment=turn=>trRoad(koRoadDevelopment(turn));
const localizedEvents=turn=>islands?isles.events(turn,isEn):trTurnEvents(turn,turnEvents(turn));
const eventCount=turn=>turnEvents(turn).length;
const phaseTitle=turn=>islands?localizedEvents(turn)[0].title:isEn?enPhases[turn][0]:phases[turn][0];

const app=document.querySelector('#app');
const modal=document.querySelector('#modal');
const roundDialog=document.querySelector('#round-result');
const statusLabel=document.querySelector('#status');
const noticeLabel=document.querySelector('#notice');
const standalone=document.body.hasAttribute('data-practice');
const roomParam=(new URLSearchParams(location.search).get('room')||'').toUpperCase().replace(/[^A-Z2-9]/g,'').slice(0,6);

function readSession(code){
 try{
  const raw=localStorage.getItem('atlas:'+code)||sessionStorage.getItem('atlas:'+code);
  return raw?JSON.parse(raw):null;
 }catch{return null}
}
function saveSession(code,data){
 try{localStorage.setItem('atlas:'+code,JSON.stringify(data))}catch{}
 try{sessionStorage.setItem('atlas:'+code,JSON.stringify(data))}catch{}
}
function clearSession(code){
 if(!code)return;
 try{localStorage.removeItem('atlas:'+code)}catch{}
 try{sessionStorage.removeItem('atlas:'+code)}catch{}
}
function sendDepart(){
 if(!session||solo||state?.host)return;
 try{
  fetch('/api/'+session.code+'/depart',{
   method:'POST',
   headers:{'Content-Type':'application/json',Authorization:'Bearer '+session.key},
   body:'{}',
   keepalive:true
  }).catch(()=>{});
 }catch{}
}

let session=roomParam?readSession(roomParam):null;
let state=null, allocation=empty(), selected=22, solo=false, pending=false, polling=false;
let mapMode='terrain', showGrid=false, review=ROUND_COUNT-1, reflection='', noticeTimer;
let clockOffset=0, forceTurn=null, rejoinTimer=null, rejoinLookup=0;
let eventOpen=false;
let liveAvailable=false, liveSocket=null, liveReady=false, liveRetry=0, liveFailures=0;
let liveRevision=-1;
const liveUpdates=[];
let mapPanel=null;
let rankCollapsed=(()=>{try{const saved=localStorage.getItem('atlas:rank-collapsed');return saved===null?matchMedia('(max-width: 1023px)').matches:saved==='1'}catch{return false}})();

const number=n=>n.toLocaleString(isEn?'en-US':'ko-KR');
const signedPopulation=n=>(n>0?'+':'')+number(n)+(isEn?'':'명');
const yearLabel=turn=>isEn?(years[turn]<0?(-years[turn])+' BCE':String(years[turn])):(years[turn]<0?'기원전 '+(-years[turn])+'년':years[turn]+'년');
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const coord=i=>String.fromCharCode(65+cells[i].x)+(cells[i].y+1);
const islandNames=isEn?{1:'Pine Peak',20:'Spring River',30:'West Gate',32:'East Gate',33:'Dawn Plain',43:'Sun Dunes',60:'Salt Flats'}:{1:'솔봉우리',20:'샘강',30:'서문항',32:'동문항',33:'새벽 들판',43:'볕모래 언덕',60:'소금 갯벌'};
const arkaNames=isEn?enLandmarks:{22:'푸른강 상류',23:'물굽이 들판',31:'푸른강 중류',40:'푸른강 하류',25:'동쪽 항구',28:'서쪽 포구',43:'햇살 사막',42:'모래 언덕',4:'흰봉우리'};
const nameAt=i=>(islands?islandNames:arkaNames)[i]||(isEn?enTerrain[cells[i].kind]:terrain[cells[i].kind][0]);
const btn=(name,action,classes='button',more='')=>'<button type="button" class="'+classes+'" data-do="'+action+'" '+more+'>'+name+'</button>';
const inviteURL=()=>location.origin+langPrefix+'?room='+state.code;
function inviteQR(expanded=false){
 const path=roomQRPath(inviteURL());
 if(!path)return '';
 const svg=`<svg role="img" aria-label="${L('학생 입장 QR 코드','Student join QR code')}" viewBox="-4 -4 45 45" shape-rendering="crispEdges"><rect x="-4" y="-4" width="45" height="45" fill="#fff"/><path d="${path}" fill="#102b25"/></svg>`;
 if(expanded)return `<div class="qr-display">${svg}<strong>${esc(state.code)}</strong></div>`;
 return btn(svg+'<span>⤢ '+L('QR 크게 보기','Enlarge QR code')+'</span>','zoom-qr','invite-qr','aria-haspopup="dialog"');

}
const eventSites=[22,21,31,22,25,42,40,30,25,4,12,22,30,42,40,25,33,22,44,22,38,43,52,57];
const compactMap=matchMedia('(max-width: 680px) and (orientation: portrait)');
const wideMap=matchMedia('(min-width: 1024px)');
const roman=['I','II','III','IV','V','VI'];
const eraIndex=turn=>Math.min(chapters.length-1,Math.floor(Math.max(0,turn)/4));
const chapterAt=turn=>(isEn?enChapters:chapters)[eraIndex(turn)];
const eraRoman=turn=>roman[eraIndex(turn)];

function intro(){
 const action=standalone
   ?btn(L('혼자 연습하기','Solo Practice'),'solo','button primary hero-action')
   :btn(L('학생 입장','Join as Student'),'join','button primary hero-action')+btn(L('교실 방 열기','Create Classroom Room'),'create','button glass hero-action');
 return `<section class="hero">
   <div class="hero-visual" role="img" aria-label="${L('강과 들판, 항구가 펼쳐진 아르카 대륙','The continent of Arka with rivers, plains, and harbors')}"></div>
   <div class="hero-content">
     <div class="hero-kicker"><span class="kicker-mark" aria-hidden="true">✦</span> ${L(`두 지도로 떠나는 탐험 · ${ROUND_COUNT}턴 문명 시뮬레이션`,`Two Maps · ${ROUND_COUNT}-Turn Civilization Simulation`)}</div>
     <h1>${L('정착지를<br><em>찾아라</em>','Find a<br><em>Settlement</em>')}</h1>
     <p>${L('이주민 100명과 미지의 땅에 도착했어요.<br>자연환경과 시대의 변화를 읽고, 우리 문명이 가장 크게 번영할 땅을 선택하세요.','You have arrived on uncharted lands with 100 settlers.<br>Read the geography and shifting eras to choose where your civilization will thrive.')}</p>
     <div class="hero-actions">${action}</div>
     ${standalone?'':btn(L('혼자 연습하기','Solo Practice')+' <span aria-hidden="true">→</span>','solo','hero-practice')}
   </div>
 </section>
 <section class="intro-steps" aria-label="${L('게임 진행','How the Game Works')}">
  <article><div class="step-head"><span class="step-icon mint" aria-hidden="true">⌖</span><span class="step-num" aria-hidden="true">I</span></div><div><h2>${L('살 곳 고르기','Choose Where to Live')}</h2><p>${L('지형과 물, 교통과 일자리를 비교해 첫 정착지를 정해요.','Compare terrain, water, transit, and jobs to pick your first settlement.')}</p></div></article>
  <article><div class="step-head"><span class="step-icon peach" aria-hidden="true">◷</span><span class="step-num" aria-hidden="true">II</span></div><div><h2>${L('시대의 변화 보기','Watch Eras Unfold')}</h2><p>${L(`${ROUND_COUNT}턴 동안 역사의 사건이 마을과 도시를 바꿔요.`,`Across ${ROUND_COUNT} turns, historical events reshape villages and cities.`)}</p></div></article>
  <article><div class="step-head"><span class="step-icon blue" aria-hidden="true">◎</span><span class="step-num" aria-hidden="true">III</span></div><div><h2>${L('실제 지도와 비교하기','Compare with the Real World')}</h2><p>${L('세계에서 사람이 모여 사는 곳과 내 지도을 비교해 봐요.','Compare your map with real-world population density maps.')}</p></div></article>
 </section>
 <footer style="margin-top:16px;text-align:right"><a href="https://chubbyedu.com/${isEn?'en/':''}?utm_source=settlement&amp;utm_medium=referral&amp;utm_campaign=app_footer" target="_blank" rel="noopener noreferrer" style="display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:7px 12px;border:1px solid var(--line);border-radius:8px;color:var(--muted);font-size:13px;font-weight:600;text-decoration:none"><span>ChubbyEdu · ${L('다른 수업 도구 둘러보기','Explore more teaching tools')}</span><span aria-hidden="true">↗</span></a></footer>`;
}
function rank(){
 if(!state.players.length)return `<div class="empty-roster"><span class="empty-crest" aria-hidden="true">✧</span><p class="empty-list">${L('아직 입장한 탐험대가 없어요.<br><small>학생들이 방 코드로 들어오면 이곳에 표시돼요.</small>','No teams have joined yet.<br><small>Students will appear here once they enter the room code.</small>')}</p></div>`;
 const started=state.turn>=0;
 return '<ol class="rank'+(started?'':' lobby-roster')+'">'+state.players.map((p,i)=>`<li>
 ${started?`<b class="place ${i===0?'first':''}">${i+1}</b>`:`<b class="place">${i+1}</b>`}
 <span class="r-name">${esc(p.name)}${state.me?.id===p.id?` <small>${L('나','You')}</small>`:''}${!solo&&p.online===false?` <small class="offline-tag">${L('연결 끊김','Disconnected')}</small>`:''}</span>
 ${state.turn>=0&&state.turn<phases.length?'<small class="ready '+(p.ready?'ok':'')+'">'+(p.ready?L('제출 완료','Submitted'):L('탐험 중','Exploring'))+'</small>':''}
 ${started?`<strong>${number(p.score)}${isEn?'':'<small>명</small>'}</strong>`:''}</li>`).join('')+'</ol>';
}
function liveRanking(){
 const max=5;
 if(rankCollapsed)return `<aside class="live-ranking collapsed" aria-label="${L('실시간 인구 순위','Live Population Ranking')}">${btn(`<span>✦ ${L('순위 보기','Show Ranking')}</span>`,'rank-toggle','live-ranking-title live-ranking-open','aria-expanded="false"')}</aside>`;
 const row=(player,i,extra='')=>`<li value="${i+1}" class="${extra} ${state.me?.id===player.id?'own':''}">
  <span class="live-place">${i+1}</span><span class="live-name" title="${esc(player.name)}">${esc(player.name)}</span><strong>${number(player.score)}</strong></li>`;
 const mine=state.players.findIndex(player=>player.id===state.me?.id);
 return `<aside class="live-ranking" aria-label="${L('실시간 인구 순위','Live Population Ranking')}">
  <div class="live-ranking-head">${btn(`<span>✦ ${L('실시간 순위','Live Ranking')}</span>`,'panel:rank','live-ranking-title','aria-expanded="'+(mapPanel==='rank')+'"')}${btn('<span aria-hidden="true">×</span>','rank-toggle','live-ranking-close',`aria-label="${L('순위표 접기','Hide Ranking')}" title="${L('순위표 접기','Hide Ranking')}"`)}</div>
  <ol>${state.players.slice(0,max).map((player,i)=>row(player,i)).join('')}${mine>=3?row(state.players[mine],mine,mine>=max?'live-me-extra':'live-me-small'):''}</ol>
 </aside>`;
}
function waiting(){
 const host=state.host;
 return `<div class="waiting">
   <section class="card invite">
     <div class="turn-kicker">${mapName()+L(' · 교실 대기실',' · Classroom Lobby')}</div>
     <h1>${host?L('교실 방이 열렸어요','Classroom Room Open'):L('탐험 준비 완료!','Ready for Expedition!')}</h1>
     <p>${host?L('학생들에게 방 코드나 입장 링크를 알려 주고, 모든 탐험대가 모이면 개척을 시작하세요.','Share the room code or invite link with students, then start once all teams have joined.'):L('선생님이 탐험을 시작하면 함께 떠나요.','Wait for your teacher to launch the expedition.')}</p>
     <div class="invite-code">
       <div class="invite-code-meta"><span>${L('방 코드','Room Code')}</span><small>${L(`한 턴 ${state.turnSeconds/60}분`,`${state.turnSeconds/60} min / turn`)}</small></div>
       <strong>${state.code}</strong>
       ${host?btn(L('코드 복사','Copy Code'),'copy-code','button glass invite-copy-code'):''}
     </div>
     ${host?`${inviteQR()}<div class="invite-share"><label class="field">${L('학생 입장 링크','Student Join Link')}<input id="invite" readonly value="${esc(inviteURL())}"></label>${btn(L('링크 복사','Copy Link'),'copy','button secondary')}</div>
     <div class="invite-actions"><small>${state.players.length?L(`${state.players.length}개 탐험대가 준비되었어요.`,`${state.players.length} ${state.players.length===1?'team is':'teams are'} ready.`):L('학생이 한 명 이상 들어오면 시작할 수 있어요.','At least one student must join before starting.')}</small>${btn(L('탐험 시작','Start Expedition'),'advance','button primary',state.players.length?'':'disabled')}</div>`:''}
   </section>
   <section class="card waiting-list"><h2><span>${L('입장한 탐험대','Joined Teams')}</span><span class="count">${L(`${state.players.length}팀`,`${state.players.length}`)}</span></h2>${rank()}</section>
 </div>`;
}
function mapControls(interactive){
 return `<div class="map-controls"><div class="segment" aria-label="${L('지도 표시','Map View')}">
   ${btn(L('지형','Terrain'),'map:terrain',mapMode==='terrain'?'tab on':'tab','aria-pressed="'+(mapMode==='terrain')+'"')}
   ${btn(L('인구','Population'),'map:population',mapMode==='population'?'tab on':'tab','aria-pressed="'+(mapMode==='population')+'"')}
 </div>${interactive?btn(`▦ <span>${L('격자','Grid')}</span>`,'grid',showGrid?'grid-switch on':'grid-switch',`aria-label="${L('격자 표시','Toggle Grid')}" aria-pressed="`+showGrid+'"'):''}</div>`;
}
function facilityInfo(tag){
 return ({
  bridge:['🌉',L('해오름 대교 · 두 섬 사이 이주 가능','Sunrise Bridge · migration between islands')],
  mine:['⛏️',L('광산 · 기존 산업 일자리 +2','Mine · industrial jobs +2')],
  dam:['💦',L('댐 운영 중','Dam operating')],
  damWater:['💧',L('댐 공급 지역 · 물 +1, 성장률 +3%p','Dam service · water +1, growth +3pp')],
  airport:['✈️',L('공항 · 교통 +2','Airport · transit +2')],
  airportRoad:['🛣️',L('공항 접근 도로 · 교통 +1','Airport access road · transit +1')],
  airportGrowth:['🌱',L('공항 주변 평야 · 성장률 +6%p','Airport-area plains · growth +6pp')]
 })[tag];
}
function legend(turn){
 const land=mapMode==='terrain'
  ?Object.entries(terrain).map(([k,v])=>'<span class="legend"><i class="color-'+k+'"></i>'+(isEn?enTerrain[k]:v[0])+'</span>').join('')
   +(islands?'':`<span class="legend"><i class="color-MC"></i>${L('산지·해안','Coastal Mtns')}</span>`)
  :`<span class="legend"><i class="color-less"></i>${L('1–29명','1–29')}</span><span class="legend"><i class="color-mid"></i>${L('30–59명','30–59')}</span><span class="legend"><i class="color-more"></i>${L('60명 이상','60+')}</span>`;
 const road=roadDevelopment(turn);
 const transport=[
  islands&&turn>=isles.bridgeTurn?`<span class="legend">🌉 ${L('해오름 대교','Sunrise Bridge')}</span>`:'',
  road?`<span class="legend"><i class="legend-road ${road.id}"></i>${road.label}</span>`:'',
  turn>=RAIL_TURN?`<span class="legend"><i class="legend-rail"></i>${turn>=HIGH_SPEED_TURN?L('고속철도','High-Speed Rail'):L('철도','Railway')}</span>`:'',
  turn>=HARBOR_TURN?`<span class="legend"><i class="legend-port"></i>${turn>=CONTAINER_TURN?L('컨테이너 항만','Container Port'):L('항구','Harbor')}</span>`:'',
  turn>=MINE_TURN?`<span class="legend">⛏️ ${L('광산','Mine')}</span>`:'',
  turn>=DAM_TURN?`<span class="legend">💦 ${L('댐','Dam')}</span>`:'',
  turn>=AIRPORT_TURN?`<span class="legend">✈️ ${L('공항·접근 도로','Airport & access road')}</span>`:''
 ].join('');
 return land+transport;
}
const effectCache=new Map();
function effectsAt(i,turn){
 const key=turn;
 if(!effectCache.has(key)){
  if(effectCache.size>8)effectCache.clear();
  effectCache.set(key,cells.map((_,index)=>tileEventEffects(index,turn)));
 }
 return effectCache.get(key)[i];
}
const effectTitle=(effect,turn)=>isEn?localizedEvents(turn)[effect.index]?.title??effect.title:effect.title;
// Disasters from the last resolved turn, marked on the map so students can see where they struck.
// The fog emoji renders as a nearly blank white tile on several platforms.
function eventSymbol(icon){
 if(!icon.startsWith('🌫'))return icon;
 return `<svg class="ash-symbol" aria-hidden="true" viewBox="0 0 24 24">
  <path fill="#ccd2ce" stroke="#515760" stroke-width="1.3" d="M6 13a4 4 0 0 1-.4-8 5.8 5.8 0 0 1 10.7 1A3.8 3.8 0 1 1 18 13Z"/>
  <path fill="none" stroke="#e89145" stroke-width="2.6" stroke-linecap="round" d="m7 16-2 2m9-2-4 5m10-5-2 2"/>
 </svg>`;
}
function hazardAt(i,turn){
 const result=turn>=0?effectsAt(i,turn):null;
 if(!result)return null;
 const harm=effect=>Math.min(effect.change.rate??0,0)+Math.min(effect.change.capacity??0,0)/400+Math.min(0,(effect.change.water??0)+(effect.change.jobs??0)+(effect.change.transit??0))/20;
 const worst=result.effects.filter(effect=>harm(effect)<-.04).sort((a,b)=>harm(a)-harm(b))[0];
 return worst?{icon:worst.icon,title:effectTitle(worst,turn)}:null;
}
function hazardPosition(i,turn,point){
 // Leave the caldera, gullies and the upper river crossing visible.
 if(turn===9&&!islands&&i===12)return ' hazard-center';
 if(turn===9&&islands&&i===20)return ' hazard-left';
 return point&&point[0]>60&&point[1]>63?' hazard-left':'';
}
function mapSurface(turn,pop,draft,interactive,badges=false){
 const tiles=cells.map((cell,i)=>{
   const {kind,landform}=cell;
   if(kind==='O')return '<div class="water-tile" aria-hidden="true"></div>';
   const active=interactive&&i===selected;
   const point=pop[i]?settlementPoint(i,turn):null;
   const position=point?'style="--settlement-x:'+point[0]+'%;--settlement-y:'+point[1]+'%;--digits:'+number(pop[i]).length+';"':'';
   const counts=(pop[i]?'<b class="pop '+(point?'map-pin':'')+(point&&(point[1]>63||islands&&isles.bridge.includes(i))?' pin-above':'')+'" '+position+'>'+number(pop[i])+'</b>':'')
       +(draft[i]?'<b class="planned">+'+draft[i]+'</b>':'');
   const appearance=settlementStyle(i,turn,pop[i]);
   const label=coord(i)+' '+nameAt(i)+(landform!==kind?', '+terrainName(cell):'')+L(', 인구 '+pop[i]+'명',', Pop. '+pop[i])+(appearance?', '+appearance.title:'')
       +(turn>=HARBOR_TURN&&hasHarbor(i)?L(', 항구 있음',', Harbor'):'')+(turn>=RAIL_TURN&&hasRailStation(i)?L(', 기차역 있음',', Rail Station'):'')+(infrastructureAt(i,turn).map(tag=>', '+facilityInfo(tag)[1]).join(''))+(draft[i]?L(', 새로 배치 '+draft[i]+'명',', Placed +'+draft[i]):'')+(badges&&hazardAt(i,turn)?L(', 지난 사건 피해: ',', Hit by: ')+hazardAt(i,turn).title:'');
   const hazard=badges?hazardAt(i,turn):null;
   const hazardMark=hazard?`<span class="hazard${hazardPosition(i,turn,point)}" title="${esc(hazard.title)}" aria-hidden="true">${eventSymbol(hazard.icon)}</span>`:'';
   const corner=active?'<span class="sel-frame" aria-hidden="true"></span>':'';
   const tag=(islands?islandNames:arkaNames)[i]?`<span class="tile-tag" aria-hidden="true">${esc((islands?islandNames:arkaNames)[i])}</span>`:'';
   return interactive
     ?`<button type="button" class="tile ${active?'selected':''} ${draft[i]?'has-draft':''} ${pop[i]?'has-pop':''}" data-cell="${i}" tabindex="${active?'0':'-1'}" title="${esc(label)}" aria-label="${esc(label)}" aria-pressed="${active}">${corner}<span class="coord" aria-hidden="true">${coord(i)}</span>${tag}${hazardMark}${counts}</button>`
     :`<div class="tile static ${hazard?'has-hazard':''}" aria-label="${esc(label)}">${hazardMark}${counts}</div>`;
 }).join('');
 return `<div class="map ${islands?'isles':''} ${interactive?'interactive':''} ${interactive&&showGrid?'with-grid':''}">
     <canvas aria-hidden="true" width="1200" height="800" data-isles="${islands}" data-map="${JSON.stringify(pop)}" data-turn="${turn}" data-mode="${mapMode}"></canvas>
     <canvas aria-hidden="true" class="traffic" width="1200" height="800"></canvas>
     <canvas aria-hidden="true" class="structures" width="1200" height="800"></canvas>
     <div class="map-grid">${tiles}</div><div class="compass" aria-hidden="true"><small>${L('북','N')}</small><b class="needle"></b></div>
   </div>`;
}
function board(turn,pop,draft=empty(),interactive=false,title=mapName()){
 return `<section class="card board"><div class="board-top"><h2>${title}</h2>${mapControls(interactive)}</div>
 ${mapSurface(turn,pop,draft,interactive)}<div class="board-foot">${legend(turn)}</div></section>`;
}
function scale(label,n,symbol,tone=''){
 return `<div class="factor ${tone}"><span class="factor-name"><span aria-hidden="true">${symbol}</span> ${label}</span><span class="dots" aria-label="${n} / 5">${Array.from({length:5},(_,i)=>'<i class="'+(i<n?'lit':'')+'"></i>').join('')}</span><strong>${n}<small>/5</small></strong></div>`;
}
const gaugeInfo={
 water:{symbol:'💧',label:()=>L('물','Water'),levels:()=>[L('부족','Scarce'),L('보통','Fair'),L('넉넉','Plenty')],help:()=>L('마시고 농사지을 물이 얼마나 있나요?','How much water for drinking and farming?')},
 transit:{symbol:'↔',label:()=>L('교통','Transit'),levels:()=>[L('불편','Poor'),L('보통','Fair'),L('편리','Good')],help:()=>L('길·철도·항구로 오가기 쉬운가요?','How easy is it to travel by road, rail, or port?')},
 jobs:{symbol:'▣',label:()=>L('일자리','Jobs'),levels:()=>[L('적음','Few'),L('보통','Some'),L('많음','Many')],help:()=>L('일할 곳(농장·공장·항구·가게)이 얼마나 많나요?','How many places to work (farms, factories, ports, shops)?')}
};
const levelOf=n=>n<=1?0:n<=3?1:2;
function gaugeRow(key,n,delta=0){
 const info=gaugeInfo[key];
 const level=levelOf(n);
 const segments=Array.from({length:5},(_,i)=>{
  const on=i<n;
  const gain=delta>0&&on&&i>=n-delta;
  const lost=delta<0&&!on&&i<n-delta;
  return `<i class="${on?'on':''}${gain?' gain':''}${lost?' lost':''}"></i>`;
 }).join('');
 const change=delta?`<span class="gauge-delta ${delta>0?'up':'down'}" title="${L('지난 턴보다','Since last turn')}">${delta>0?'▲':'▼'}${Math.abs(delta)}</span>`:'<span class="gauge-delta"></span>';
 return `<div class="gauge ${key} ${delta?'changed':''} ${delta<0?'worse':''}" title="${esc(info.help())}">
  <span class="gauge-name"><span aria-hidden="true">${info.symbol}</span>${info.label()}</span>
  <span class="gauge-bar" role="img" aria-label="${esc(info.label()+' '+n+'/5, '+info.levels()[level]+(delta?L(`, 지난 턴보다 ${Math.abs(delta)} ${delta>0?'늘었어요':'줄었어요'}`,`, ${delta>0?'up':'down'} ${Math.abs(delta)} since last turn`):''))}">${segments}</span>
  <span class="gauge-level lv-${level}">${info.levels()[level]}</span>${change}
 </div>`;
}
function effectChips(change){
 const chips=[];
 for(const key of ['water','transit','jobs'])if(change[key])chips.push([change[key]>0,`${gaugeInfo[key].label()} ${change[key]>0?'+':'−'}${Math.abs(change[key])}`]);
 if(change.capacity)chips.push([change.capacity>0,L(`살 곳 ${change.capacity>0?'+':'−'}${Math.abs(change.capacity)}명`,`Room ${change.capacity>0?'+':'−'}${Math.abs(change.capacity)}`)]);
 if(change.rate)chips.push([change.rate>0,change.rate>0?L('인구 성장 ↑','Growth ↑'):L('주민이 떠나요 ↓','People leave ↓')]);
 return chips.map(([good,text])=>`<span class="effect-chip ${good?'up':'down'}">${text}</span>`).join('');
}
function tileEffects(t){
 const turn=t-1;
 if(turn<0)return '';
 const result=effectsAt(selected,turn);
 if(!result)return '';
 const harmful=change=>(change.rate??0)<0||(change.capacity??0)<0||['water','transit','jobs'].some(key=>(change[key]??0)<0);
 const rows=result.effects.map(effect=>`<li class="effect ${harmful(effect.change)?'harm':''}"><span class="effect-icon" aria-hidden="true">${eventSymbol(effect.icon)}</span><b>${esc(effectTitle(effect,turn))}</b><span class="effect-chips">${effectChips(effect.change)}</span></li>`);
 if(result.recovery)rows.push(`<li class="effect recover"><span class="effect-icon" aria-hidden="true">↺</span><b>${L('지난 재해에서 회복','Recovered from last disaster')}</b><span class="effect-chips">${effectChips(result.recovery)}</span></li>`);
 return `<div class="tile-effects"><div class="section-label">${L(`지난 사건이 이 땅에 준 영향 · ${yearLabel(turn)}`,`Last Events Here · ${yearLabel(turn)}`)}</div>
  ${rows.length?`<ul>${rows.join('')}</ul>`:`<p class="effects-none">${L('지난 사건은 이 땅에 직접 영향을 주지 않았어요.','Last turn’s events did not directly affect this tile.')}</p>`}</div>`;
}
function placedChips(){
 const sites=allocation.flatMap((n,i)=>n>0?[[i,n]]:[]);
 if(!sites.length)return '';
 return `<div class="placed-summary" aria-label="${L('이번 턴 배치한 지역','Regions Placed This Turn')}">
  <span class="placed-label">${L('배치 현황','Placed')}</span>
  <div class="placed-chips">${sites.map(([i,n])=>`<button type="button" class="placed-chip ${i===selected?'on':''}" data-cell="${i}"><span>${coord(i)}</span><b>+${n}</b></button>`).join('')}</div>
 </div>`;
}
function inspector(t,pop){
 const {kind,landform}=cells[selected];
 const d=details(selected,t-1);
 const town=settlementStyle(selected,t-1,pop[selected]);
 const budget=grant(t);
 const deployed=sum(allocation);
 const remaining=budget-deployed;
 const waiting=state.waitingForConfirm;
 const facilities=[
  islands&&isLowCoast(selected)&&!hasHarbor(selected)?`<div class="site-facility">🌊 ${L('저지대 해안 · 침수 위험','Low coast · flood risk')}</div>`:'',
  t-1>=HARBOR_TURN&&hasHarbor(selected)?`<div class="site-facility"><span aria-hidden="true">⚓</span><span>${t-1>=CONTAINER_TURN?L('컨테이너 항만 운영 중','Container Port Active'):L('항구 운영 중','Harbor Active')}</span>${isLowCoast(selected)?`<span class="facility-tag ${t-1>=COASTAL_RISK_TURN?'risk-high':''}">${t-1>=COASTAL_RISK_TURN?L('만조 침수 위험','High-Tide Flood Risk'):L('저지대 해안','Low-Lying Coast')}</span>`:''}</div>`:'',
  t-1>=RAIL_TURN&&hasRailStation(selected)?`<div class="site-facility"><span aria-hidden="true">🚉</span><span>${L('기차역 운영 중','Rail Station Active')}</span></div>`:'',
  ...infrastructureAt(selected,t-1).map(tag=>{const [icon,label]=facilityInfo(tag);return `<div class="site-facility"><span aria-hidden="true">${icon}</span><span>${label}</span></div>`})
 ].filter(Boolean).join('');
 return `<section class="card inspect">
  <div class="site-head"><div class="landscape terrain-${landform}" aria-hidden="true"></div>
   <div class="site-title-wrap"><div class="site-meta"><span class="site-coord">${coord(selected)}</span><span>${d.climate}${nameAt(selected)===d.land?'':' · '+d.land}</span></div><h2 id="map-panel-title">${nameAt(selected)}</h2></div>
   ${panelClose()}
  </div>
  ${town?`<div class="town-preview town-${town.tone}"><canvas aria-hidden="true" class="town-art" width="88" height="88" data-town="${selected}" data-sprite="${town.sprite}" data-turn="${t-1}" data-isles="${islands}"></canvas><div><strong>${town.title}</strong><span>${L(`정착 인구 ${number(pop[selected])}명`,`Population ${number(pop[selected])}`)}</span></div></div>`:''}
  ${facilities?`<div class="site-facilities">${facilities}</div>`:''}
  <div class="factors-wrap">
   <div class="section-label">${L('자연 · 인문 환경','Natural & Human Factors')}</div>
   <p class="gauge-hint"><span aria-hidden="true">ⓘ</span>${L('칸이 많이 찰수록 사람이 살기 좋은 땅이에요.','More filled bars mean a better place to live.')}</p>
   <div class="gauges">${['water','transit','jobs'].map(key=>gaugeRow(key,d[key],t>0?effectsAt(selected,t-1)?.total[key]??0:0)).join('')}
     <div class="gauge resource"><span class="gauge-name"><span aria-hidden="true">◆</span>${L('자원','Resource')}</span><strong>${d.resource}</strong></div>
   </div>
   ${tileEffects(t)}
  </div>
  <div class="allocation">
    <div class="allocation-top">
      <div><h3>${L('이주민 배치','Place Settlers')}</h3><p>${L(`이 칸에 <strong>${allocation[selected]}명</strong> 배치 · 현재 ${number(pop[selected])}명 정착`,`Placing <strong>${allocation[selected]}</strong> here · ${number(pop[selected])} settled`)}</p></div>
      <div class="remaining ${remaining===0?'done':''}"><strong>${remaining}</strong><small>${L('명 남음','left')}</small></div>
    </div>
    <progress class="hud-progress" value="${deployed}" max="${budget}" aria-label="${L('배치 진행','Placement Progress')}"></progress>
    <div class="steppers">${btn('−10','amount:-10','button secondary',!waiting&&allocation[selected]?'':'disabled')}${btn('+10','amount:10','button secondary',!waiting&&remaining?'':'disabled')}${btn('+20','amount:20','button secondary',!waiting&&remaining?'':'disabled')}${btn(L('전부 배치','Place All'),'all','button secondary',!waiting&&remaining?'':'disabled')}</div>
    ${placedChips()}
  </div>
 </section>`;
}
function submitButton(t){
 const me=state.players.find(player=>player.id===state.me.id);
 const submitted=me?.ready&&allocation.every((n,i)=>n===(state.me.draft?.[i]??0));
 const waiting=state.waitingForConfirm;
 const remaining=grant(t)-sum(allocation);
 const readyLabel=solo?L('다음 턴 진행','Next Turn'):me?.ready?L('수정 제출','Update Submission'):L('배치 제출','Submit Placement');
 return btn(waiting?L('확인 대기','Waiting'):submitted?L('✓ 제출 완료','✓ Submitted'):remaining?L(remaining+'명 배치 남음',remaining+' Left to Place'):readyLabel,'submit','button primary map-submit'+(remaining||submitted||waiting?'':' ready-glow'),remaining||submitted||waiting?'disabled':'');
}
function panelClose(){
 return btn('×','panel-close','close map-close',`aria-label="${L('지도 창 닫기','Close Map Panel')}"`);
}
function timeline(t){
 const chapter=eraIndex(t);
 return `<div class="timeline" aria-label="${L('시대 진행','Era Timeline')}">`+(isEn?enChapters:chapters).map((label,i)=>`<div class="era ${i<chapter?'past':i===chapter?'current':''}" ${i===chapter?'aria-current="step"':''}><span>${i<chapter?'✓':roman[i]}</span><b>${label}</b></div>`).join('')+'</div>';
}
function turnClock(){
 if(state.briefing)return `<div class="turn-clock clock-wait"><small>${L('시작 전','Not Started')}</small><strong>${L('설명 중','Briefing')}</strong></div>`;
 if(state.waitingForConfirm)return `<div class="turn-clock clock-wait"><small>${L('사건 확인','Confirming')}</small><strong>${L('교사 대기','Teacher')}</strong></div>`;
 return state.deadline?`<div class="turn-clock"><small>${L('남은 시간','Time Left')}</small><time id="turn-clock" aria-label="${L('이번 턴 남은 시간','Time Remaining This Turn')}"></time></div>`:'';
}
function paintClock(){
 const clock=app.querySelector('#turn-clock');
 if(!clock)return;
 const seconds=Math.max(0,Math.ceil((state.deadline-Date.now()-clockOffset)/1000));
 clock.textContent=Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
 clock.parentElement.classList.toggle('urgent',seconds<=15);
}
function lastEvent(){return state?.lastAdvance?.turn??-1}
function eventImpact(t,site){
 const me=state.me;
 if(!me||!me.lastPlacement)return '';
 const old=me.history[t-1]??empty();
 const after=me.history[t]??me.pop;
 const before=old[site]+me.lastPlacement[site];
 const local=after[site]-before;
 const net=sum(after)-sum(old)-sum(me.lastPlacement);
 const coastalBefore=cells.reduce((total,cell,i)=>total+(isLowCoast(i)?old[i]+me.lastPlacement[i]:0),0);
 const coastalAfter=cells.reduce((total,cell,i)=>total+(isLowCoast(i)?after[i]:0),0);
 return `<div class="event-impact"><div><span>${L('배치 뒤 전체 인구 변화','Net Population Change After Placement')}</span><strong class="${net<0?'loss':''}">${signedPopulation(net)}</strong></div>
 ${t===SEA_LEVEL_TURN&&coastalBefore?`<div><span>${L(`저지대 해안 인구 ${number(coastalBefore)}명에서`,`Low-lying coast: ${number(coastalBefore)} →`)}</span><strong class="${coastalAfter<coastalBefore?'loss':''}">${number(coastalAfter)}${isEn?'':'명'}</strong></div>`:''}
 <div><span>${L(`${coord(site)} ${nameAt(site)} ${number(before)}명에서`,`${coord(site)} ${nameAt(site)}: ${number(before)} →`)}</span><strong class="${local<0?'loss':''}">${number(after[site])}${isEn?'':'명'}</strong></div></div>`;
}
function eventChanges(t){
 const me=state.me;
 if(!me?.lastPlacement||!me.history[t])return null;
 const previous=me.history[t-1]??empty();
 const {baseline,result,changes}=eventPopulationChanges(previous,me.lastPlacement,t);
 if(!result.every((n,i)=>n===me.history[t][i]))return null;
 const placements=me.lastPlacement.flatMap((n,i)=>n>0?[i]:[]);
 const individual=changes.map(({total,byTile})=>({
  total,
  placed:placements.length?sum(placements.map(i=>byTile[i])):null
 }));
 return {individual,basic:sum(baseline)-sum(previous)-sum(me.lastPlacement)};
}
function eventChangeBadge(change){
 const row=(label,n)=>`<div><dt>${label}</dt><dd class="${n<0?'loss':n>0?'gain':'even'}">${signedPopulation(n)}</dd></div>`;
 return `<dl class="round-event-change">${row(L('나라 전체','Whole Nation'),change.total)}${change.placed===null?'':row(L('배치한 곳','Placed Tiles'),change.placed)}</dl>`;
}
// Atlas indices follow the order of the cards in each map's chronology.
const arkaArt=[
 [8,24],[9,8],[0,5],[11,11],[25,25,29],[1,10],[28,11],[8,null],[29,11],[2,5],
 [12,null,9],[13,30],[14,30],[15,null],[16,7],[17,30,6],[18,null],[33,35],
 [3,7,5],[19,null],[23,20],[1,7],[22,34],[7,10,35]
];
const islandArt=[
 [8,null],[9,24],[0,5],[null,11],[25,11],[1,10],[26,25],[27,null],[29,null],[2,null],
 [12,12],[13,30],[14,null],[15,null],[16,16],[17,null],[18,null,35],[32,33],
 [4,25],[19,31],[21,12],[1,null],[22,35],[7,35]
];
function cardIllustration(turn,i,icon){
 const id=(islands?islandArt:arkaArt)[turn][i];
 return id==null?eventSymbol(icon):`<i class="event-art" style="background-position:${id%4*100/3}% ${Math.floor(id/4)*12.5}%"></i>`;
}
function eventCard(t){
 const events=localizedEvents(t);
 const changes=eventChanges(t);
 return `<div class="round-scroll" tabindex="0" role="region" aria-label="${L('사건과 인구 변화','Events and Population Change')}"><header class="round-head">
  <div class="round-category"><b>${eraRoman(t)} · ${chapterAt(t)}</b><span>${L(`${t+1}턴 결과 · ${yearLabel(t)}`,`Turn ${t+1} Results · ${yearLabel(t)}`)}</span></div>
  <h2 id="round-result-title">${phaseTitle(t)}</h2></header>
  <ol class="round-events ${changes?'with-changes':''}" aria-label="${L('이번 턴의 사건','Events This Turn')}">${events.map(({title,icon,description},i)=>`<li>
   <span class="round-event-icon" aria-hidden="true">${cardIllustration(t,i,icon)}</span><div><h3>${title}</h3><p>${description}</p></div>
   ${changes?eventChangeBadge(changes.individual[i]):''}
  </li>`).join('')}</ol>
  ${changes?`<p class="round-change-note">${L(`나라 전체의 기본 변화 ${signedPopulation(changes.basic)}에 사건을 위에서부터 하나씩 반영했어요.`,`Base national change (${signedPopulation(changes.basic)}) followed by each event above in order.`)}</p>`:''}
  ${eventImpact(t,(islands?isles.eventSites:eventSites)[t])}
  </div><footer class="round-footer"><p class="round-error" role="alert"></p>
  ${!solo&&!state.host&&state.needsConfirm?`<div class="round-teacher-wait" role="status"><strong>${L('선생님의 진행을 기다려 주세요','Waiting for your teacher')}</strong><span>${L('선생님이 확인하고 계속하기를 누르면 모두 함께 넘어가요.','The teacher will continue for everyone.')}</span></div>`:btn(L('확인하고 계속하기','Confirm & Continue'),'event-confirm','button primary full round-confirm')}</footer>`;
}
function syncGameDialog(){
 const scene=app.querySelector('.immersion');
 if(!scene)return;
 const open=modal.open||roundDialog.open;
 scene.classList.toggle('stage-dialog-open',open);
 scene.querySelector('.map-workspace').inert=open;
}
function openDialog(el){
 if(el.closest('.immersion')){
  el.setAttribute('aria-modal','true');
  el.show();
 }else{
  el.removeAttribute('aria-modal');
  el.showModal();
 }
 syncGameDialog();
}
function paintEvent(){
 const t=lastEvent();
 if(!eventOpen||t<0){
  if(roundDialog.open)roundDialog.close();
  syncGameDialog();
  return;
 }
 const locked=!solo&&!state.host&&state.needsConfirm;
 if(roundDialog.dataset.turn!==String(t)||roundDialog.dataset.locked!==String(locked)){
  roundDialog.innerHTML=eventCard(t);
  roundDialog.dataset.turn=t;
  roundDialog.dataset.locked=String(locked);
 }
 if(!roundDialog.open){
  if(modal.open)modal.close();
  clearNotice();
  openDialog(roundDialog);
  (roundDialog.querySelector('button')||roundDialog.querySelector('.round-scroll'))?.focus({preventScroll:true});
 }
}
function fullMode(){return Boolean(document.fullscreenElement)}
const fullscreenButton=()=>btn(fullMode()?L('전체화면 끄기','Exit Fullscreen'):L('전체화면','Fullscreen'),'fullscreen','hud-fullscreen','aria-pressed="'+fullMode()+'"');
async function enterFullscreen(showFeedback=false){
 try{
  if(document.documentElement.requestFullscreen){
   await Promise.race([
    document.documentElement.requestFullscreen(),
    new Promise((_,reject)=>setTimeout(()=>reject(new Error('timeout')),600))
   ]);
  }
 }catch{
  if(showFeedback)note(L('이 브라우저에서는 페이지 안의 최대 화면으로 플레이해요.','Fullscreen is unavailable in this browser; playing in maximized view.'));
 }
}
async function toggleFullscreen(){
 if(document.fullscreenElement){
  try{await document.exitFullscreen()}catch{}
  return;
 }
 await enterFullscreen(true);
}
function briefingCard(host){
 if(!state.briefing)return '';
 if(!host)return `<div class="briefing-banner" role="status"><strong>${L('선생님 설명을 들어 주세요','Listen to your teacher')}</strong><span>${L('지금은 지도를 눌러 땅을 살펴볼 수 있어요. 선생님이 시작하면 배치할 수 있어요.','Explore the map now. You can place settlers once your teacher starts.')}</span></div>`;
 return `<section class="briefing-card" aria-labelledby="briefing-title">
  <div class="turn-kicker">${L(`1턴 시작 전 · ${state.players.length}개 탐험대 입장`,`Before Turn 1 · ${state.players.length} teams joined`)}</div>
  <h2 id="briefing-title">${L('탐험을 시작하기 전에 설명해 주세요','Brief the class before starting')}</h2>
  <ol class="briefing-steps">
   <li><b>${L('땅 살펴보기','Read the land')}</b><span>${L('지도를 누르면 물·교통·일자리 게이지가 나와요. 칸이 많을수록 살기 좋아요.','Tap a tile to see water, transit, and jobs. More filled bars = better.')}</span></li>
   <li><b>${L('이주민 배치','Place settlers')}</b><span>${L('첫 턴은 100명, 다음부터 매 턴 40명을 나눠 배치해요.','100 settlers on turn 1, then 40 each turn.')}</span></li>
   <li><b>${L('사건 읽기','Read events')}</b><span>${L(`매 턴 역사 사건이 땅을 바꿔요. 홍수 같은 재해가 난 칸은 지도에 표시돼요.`,`Historical events reshape the land each turn; disaster tiles are marked.`)}</span></li>
  </ol>
  <p class="briefing-foot">${L(`설명하는 동안 타이머는 멈춰 있고, 학생들은 지도를 미리 둘러볼 수 있어요. (한 턴 ${state.turnSeconds/60}분)`,`The timer is paused while you explain; students can preview the map. (${state.turnSeconds/60} min per turn)`)}</p>
  ${btn(L('1턴 시작하기','Start Turn 1'),'open-planning','button primary briefing-start')}
 </section>`;
}
function eventTicker(t){
 const turn=t-1;
 if(turn<0||state.briefing)return '';
 const events=localizedEvents(turn);
 return `<button type="button" class="event-ticker" data-do="event-open" title="${L('지난 사건 다시 보기','Review last events')}"><span class="ticker-label">${L(`지난 사건 · ${yearLabel(turn)}`,`Last events · ${yearLabel(turn)}`)}</span>${events.map(({icon,title})=>`<span class="ticker-item"><span aria-hidden="true">${eventSymbol(icon)}</span><span class="ticker-text">${esc(title)}</span></span>`).join('')}</button>`;
}
function gameplay(){
 const t=state.turn;
 const host=state.host;
 const pop=host?(state.classPop??empty()):(state.me?.pop??empty());
 const recent=state.me?.history.at(-2);
 const diff=sum(pop)-sum(recent??empty());
 const ready=state.players.filter(p=>p.ready).length;
 const country=state.players.find(player=>player.id===state.me?.id)?.name;
 const deployed=sum(allocation);
 const budget=grant(t);
 const stats=host
  ?`<span class="headline-stat class-average" title="${L('학생 탐험대의 평균 정착 인구','Average population per student team')}"><small>${L('반 평균','Class Avg.')}</small><strong>${number(sum(pop))}${isEn?'':'<small>명</small>'}</strong></span><span class="headline-stat"><small>${L('제출 완료','Submitted')}</small><strong data-submission-count>${ready}/${state.players.length}${isEn?'':'<small>팀</small>'}</strong></span>`
  :`<div class="headline-stat" role="group" aria-label="${L('정착 인구','Settled Population')}"><span class="stat-crest" aria-hidden="true">♛</span><small class="stat-country" title="${esc(country??L('내 나라','My Nation'))}">${esc(country??L('내 나라','My Nation'))}</small><strong>${number(sum(pop))}${isEn?'':'<small>명</small>'}</strong>${t>0?'<span class="difference '+(diff<0?'decline':'')+'">'+(diff>=0?'+':'')+number(diff)+'</span>':''}</div>`;
 return `<section class="immersion" aria-label="${mapName()}"><div class="map-workspace ${mapPanel?'has-panel':''}">
  <header class="map-head">
   <div class="map-title">
    <span class="hud-emblem" aria-hidden="true">✧</span>
    <div class="map-title-copy">
     <div class="map-title-row"><h1>${mapName()}</h1><span class="era-badge"><b aria-hidden="true">${eraRoman(t)}</b> ${chapterAt(t)}</span></div>
     <div class="turn-kicker"><span>${L(`${t+1}/${ROUND_COUNT}턴`,`Turn ${t+1}/${ROUND_COUNT}`)}</span><span class="map-year" title="${L('역사 시대 연대','Historical Era Year')}">${yearLabel(t)}</span></div>
    </div>
   </div>
   <div class="play-stats">${turnClock()}${stats}${fullscreenButton()}</div>
   <progress class="turn-track" value="${t+1}" max="${ROUND_COUNT}" aria-label="${L('시대 진행','Era Progress')}"></progress>
  </header>
  <div class="map-tools">${mapControls(!host)}</div>
  <div class="map-viewport">${host?`<span class="host-map-note">${L('반 평균 정착 지도','Class Average Map')}</span>`:''}${mapSurface(t-1,pop,allocation,!host,true)}${eventTicker(t)}</div>
  ${solo?'':liveRanking()}
  ${briefingCard(host)}
  ${mapPanel?mapWindow(t,pop):mobilePlanning(t,host)}
  <footer class="map-dock">
   <div class="map-turn">
    <div class="map-turn-row"><span>${host?L('교실 진행','Classroom Host'):L('이주민 '+deployed+' / '+budget+'명','Settlers '+deployed+' / '+budget)}</span></div>
    ${host?`<small>${L(`턴 마감 후 사건 ${eventCount(t)}개 공개`,`${eventCount(t)} ${eventCount(t)===1?'event':'events'} reveal after turn`)}</small>`:`<div class="dock-meta"><progress class="hud-progress dock-progress" value="${deployed}" max="${budget}" aria-hidden="true"></progress><small>${L(`사건 ${eventCount(t)}개 예정`,`${eventCount(t)} ${eventCount(t)===1?'event':'events'} ahead`)}</small></div>`}
   </div>
   <div class="map-actions">
    ${mapPanelButton(host?L('턴 진행','Host Controls'):L('지역·배치','Inspect & Place'),host?'host':'inspect')}
    ${lastEvent()>=0?btn(L('지난 사건','Last Event'),'event-open','map-action'):''}
    ${mapPanelButton(L('지도 정보','Map Info'),'legend')}
    ${mapPanelButton(L('메뉴','Menu'),'menu')}
   </div>
   ${host?(state.waitingForConfirm?btn(state.briefing?L('1턴 시작','Start Turn 1'):L('배치 시작','Open Placement'),'open-planning','button primary map-submit'):btn(t===ROUND_COUNT-1?L('결과 보기','View Results'):L('턴 넘기기','Advance Turn'),'advance','button primary map-submit')):submitButton(t)}
  </footer>
 </div><div id="game-overlays"></div></section>`;
}
function mobilePlanning(t,host){
 const ready=(state.waitingForConfirm||state.needsConfirm)&&!state.briefing;
 const title=host?L('교실 진행','Classroom Host'):state.briefing?L('선생님 설명 중','Teacher Briefing'):ready?L('사건 확인을 기다려요','Waiting for Confirmation'):L('어디에 정착할까요?','Where Will You Settle?');
 const description=host?L('학생들의 제출 현황을 보고 턴을 진행하세요.','Check student submissions and advance the turn.'):state.briefing?L('지도를 눌러 땅을 미리 살펴보세요. 선생님이 시작하면 배치할 수 있어요.','Tap the map to explore. Placement opens when your teacher starts.'):ready?L('모두 확인하면 배치를 시작할 수 있어요.','Placement begins once everyone confirms the event.'):L('지도에서 지역을 눌러 자연환경과 인문환경을 비교해요.','Tap a region on the map to compare natural and human factors.');
 return `<section class="map-planning" aria-label="${L('이번 턴 안내','Turn Guide')}">
  <div class="planning-copy"><div class="turn-kicker">${eraRoman(t)} · ${chapterAt(t)}</div><h2>${title}</h2><p>${description}</p></div>
  ${host?'':`<div class="planning-budget"><span>${L('이주민 배치','Place Settlers')}</span><strong>${sum(allocation)} / ${grant(t)}${isEn?'':'명'}</strong><progress class="hud-progress" value="${sum(allocation)}" max="${grant(t)}" aria-label="${L('이주민 배치 진행','Settler Placement Progress')}"></progress></div>`}
  ${host||ready?'':`<button type="button" class="planning-region" data-do="panel:inspect"><span><small>${L('선택한 지역','Selected Region')}</small><strong>${coord(selected)} ${nameAt(selected)}</strong></span><span class="planning-go">${L('지역 살펴보기 →','Inspect Region →')}</span></button>`}
 </section>`;
}
function mapPanelButton(label,id){
 return btn(label,'panel:'+id,'map-action'+(mapPanel===id?' on':''),'aria-expanded="'+(mapPanel===id)+'"');
}
function mapWindow(t,pop){
 const title={host:L('턴 진행','Host Controls'),rank:L('인구 순위','Population Ranking'),legend:L('지도 정보','Map Info'),menu:L('게임 메뉴','Game Menu')}[mapPanel];
 const content={
  host:()=>`<p>${state.briefing?L('설명이 끝나면 아래의 1턴 시작을 눌러 주세요. 그때부터 타이머가 돌아가요.','Press Start Turn 1 when you finish explaining; the timer starts then.'):state.waitingForConfirm?L('학생들이 지난 사건을 읽고 있어요. 선생님이 확인하고 계속하기를 누르면 모두의 타이머가 시작돼요.','Students are reading the event results. Confirm to start the timer for everyone.'):L('전원이 제출하거나 시간이 끝나면 자동으로 진행돼요.','The turn advances automatically when all teams submit or time runs out.')}</p>`,
  rank,
  legend:()=>`<div class="section-label">${L('지형 · 교통 범례','Terrain & Transit Legend')}</div><div class="map-key">${legend(t-1)}</div><div class="section-label" style="margin-top:14px">${L('시대 연대기','Era Timeline')}</div>${timeline(t)}`,
  menu:()=>`<p class="menu-desc">${L('탐험 규칙을 다시 보거나 첫 화면으로 이동할 수 있어요.','Review the game rules or return to the start screen.')}</p><div class="map-menu-actions">${btn(L('게임 방법','How to Play'),'guide','map-action')}${btn(L('첫 화면으로','Home'),'home','map-action')}</div>`
 };
 return `<aside class="map-window ${mapPanel==='inspect'?'tile-window':''}" ${mapPanel==='inspect'?'data-anchor="'+selected+'"':''} aria-labelledby="map-panel-title">${mapPanel==='inspect'
  ?inspector(t,pop)
  :`<section class="card map-window-body"><header><h2 id="map-panel-title">${title}</h2>${panelClose()}</header>${content[mapPanel]()}</section>`}</aside>`;
}
function positionInspector(){
 const panel=app.querySelector('.tile-window');
 if(!panel)return;
 if(compactMap.matches||wideMap.matches){
  for(const property of ['top','left','max-height'])panel.style.removeProperty(property);
  return;
 }
 const workspace=panel.parentElement;
 const tileEl=workspace.querySelector('[data-cell="'+panel.dataset.anchor+'"]');
 if(!tileEl)return;
 const tile=tileEl.getBoundingClientRect();
 const bounds=workspace.getBoundingClientRect();
 const head=workspace.querySelector('.map-head').getBoundingClientRect();
 const tools=workspace.querySelector('.map-tools').getBoundingClientRect();
 const dock=workspace.querySelector('.map-dock').getBoundingClientRect();
 const ranking=workspace.querySelector('.live-ranking')?.getBoundingClientRect();
 const gap=9, left=bounds.left+gap, right=bounds.right-gap;
 const top=Math.max(head.bottom,innerWidth<=680?tools.bottom:bounds.top)+gap;
 const bottom=dock.top-gap;
 const width=panel.offsetWidth;
 const height=panel.firstElementChild.scrollHeight+2;
 const availableHeight=Math.max(48,bottom-top);
 const clamp=(value,min,max)=>Math.min(Math.max(value,min),Math.max(min,max));
 const centeredX=clamp(tile.left+(tile.width-width)/2,left,right-width);
 const below=Math.max(0,bottom-tile.bottom-gap), above=Math.max(0,tile.top-gap-top);
 const desiredY=tile.top+(tile.height-Math.min(height,availableHeight))/2;
 const sideY=clamp(desiredY,top,bottom-Math.min(height,availableHeight));
 const candidates=[];
 for(const x of [tile.right+gap,tile.left-gap-width]){
  if(x>=left&&x+width<=right)candidates.push({x,y:sideY,room:availableHeight,vertical:false});
 }
 for(const [room,y] of [[below,tile.bottom+gap],[above,tile.top-gap-Math.min(above,height)]]){
  if(room>=110)candidates.push({x:centeredX,y,room,vertical:true});
 }
 function placementCost({x,y,room,vertical}){
  const visible=Math.min(room,height);
  const coveredControls=[ranking,tools].filter(box=>box&&x<box.right&&x+width>box.left&&y<box.bottom&&y+visible>box.top).length;
  return (height-visible)*3+coveredControls*100+(vertical?5:Math.abs(y-desiredY)*.25);
 }
 const best=candidates.sort((a,b)=>placementCost(a)-placementCost(b))[0]
  ??{x:centeredX,y:clamp(tile.bottom+gap,top,bottom-Math.min(height,availableHeight)),room:availableHeight};
 panel.style.left=(best.x-bounds.left)+'px';
 panel.style.top=(best.y-bounds.top)+'px';
 panel.style.maxHeight=best.room+'px';
}

const worldSource='https://worldview.earthdata.nasa.gov/?l=GPW_Population_Density_2020,Coastlines_15m&t=2021-03-09&v=-180,-63,180,83';
function end(){
 const m=state.me;
 const last=m?m.history.length-1:0;
 const shown=Math.min(review,last);
 const country=state.players.find(player=>player.id===m?.id)?.name;
 const firstPop=m?sum(m.history[0]??empty()):0;
 const finalPop=m?sum(m.pop):0;
 const growth=finalPop-firstPop;
 return `<header class="playhead result-head"><div><div class="turn-kicker">✦ ${mapName()+L(' 탐험 완료',' Expedition Complete')}${country?' · '+esc(country):''}</div><h1>${L('사람들은 어디에 모였을까?','Where Did People Gather?')}</h1></div><div class="play-stats">${lastEvent()>=0?btn(L('마지막 사건','Final Event'),'event-open','button secondary'):''}${fullMode()?fullscreenButton():''}</div></header>
 ${m?`<section class="result-metrics" aria-label="${L('탐험 결과 요약','Expedition Summary')}">
   <div><span>${L('첫 턴 정착 인구','Turn 1 Population')}</span><strong>${number(firstPop)}${isEn?'':'<small>명</small>'}</strong></div>
   <div class="metric-featured"><span>${L('최종 정착 인구','Final Population')}</span><strong>${number(finalPop)}${isEn?'':'<small>명</small>'}${growth!==0?`<em class="metric-delta ${growth<0?'loss':''}">${signedPopulation(growth)}</em>`:''}</strong></div>
   <div><span>${solo?L('진행한 턴','Turns Played'):L('최종 순위','Final Rank')}</span><strong>${solo?m.history.length:state.players.findIndex(player=>player.id===m.id)+1}${isEn?'':`<small>${solo?'턴':'위'}</small>`}</strong></div>
 </section>`:''}
 ${m?`<div class="result-grid"><div>
   ${board(shown,m.history[shown]??empty(),empty(),false,L('내 지도','My Map')+' · '+yearLabel(shown))}
   <section class="card slider"><div class="slider-head"><label for="review"><strong>${phaseTitle(shown)}</strong><span>${L(`${shown+1}턴 · ${yearLabel(shown)}`,`Turn ${shown+1} · ${yearLabel(shown)}`)}</span></label><div>${btn(L('처음','Start'),'review:first','button secondary',shown===0?'disabled':'')}${btn(L('마지막','End'),'review:last','button secondary',shown===last?'disabled':'')}</div></div>
   <input id="review" type="range" min="0" max="${last}" value="${shown}" aria-label="${L('시대별 지도 보기','Review Map by Era')}" aria-valuetext="${L(`${shown+1}턴 ${yearLabel(shown)}`,`Turn ${shown+1} ${yearLabel(shown)}`)}"></section></div>
   <div class="result-side">
     <section class="card real-map"><div class="board-top"><h2>${L('세계 인구 밀도','World Population Density')}</h2></div>
     <img class="actual" alt="${L('세계 인구 밀도 지도. 동아시아와 남아시아 등에 인구가 밀집해 있어요.','World population density map showing dense concentrations in East and South Asia, Europe, and coastal regions.')}" src="/world-density.png" width="1260" height="507">
     <div class="map-source"><span>${L('2020년 · 색이 진할수록 ㎢당 인구가 많아요.','2020 · Darker shading indicates higher population per km².')}</span><a target="_blank" rel="noopener" href="${esc(worldSource)}">${L('NASA 원본','NASA Source')}</a></div></section>
     <section class="card reflection"><h2>${L('탐험 기록','Expedition Notes')}</h2><label class="field">${L('처음과 마지막에 사람이 모인 곳은 어떻게 달랐나요? 실제 지도에서도 비슷한 곳을 찾아 이유를 적어 보세요.','How did where people gathered change from the first turn to the last? Find similar regions on the real world map and explain why.')}<textarea id="reflection" rows="3" maxlength="400" placeholder="${L('처음에는 …에, 마지막에는 …에 사람이 많이 살았어요.','At first, people gathered near …, and by the end, most lived near …')}">${esc(reflection)}</textarea></label>
     <div class="reflection-actions"><small>${L('기록을 적고 저장하면 지도와 함께 이미지로 내려받아요.','Save your notes with your maps as an image.')}</small>${btn(`<span aria-hidden="true">⤓</span> ${L('결과 이미지 저장','Save as Image')}`,'save-image','button primary save-image')}</div></section>
   </div>
 </div>`:''}
 ${!m&&state.host&&state.classPop?`<div class="result-grid host-result"><div>${board(ROUND_COUNT-1,state.classPop,empty(),false,L('반 평균 최종 정착 지도','Class Average Final Map'))}</div>
   <div class="result-side"><section class="card real-map"><div class="board-top"><h2>${L('세계 인구 밀도','World Population Density')}</h2></div>
   <img class="actual" alt="${L('세계 인구 밀도 지도','World population density map')}" src="/world-density.png" width="1260" height="507">
   <div class="map-source"><span>${L('반 전체가 어디에 모였는지 실제 세계 지도와 비교해 보세요.','Compare where the class settled with the real world.')}</span><a target="_blank" rel="noopener" href="${esc(worldSource)}">${L('NASA 원본','NASA Source')}</a></div></section></div></div>`:''}
 ${solo?'':`<section class="card ranking"><h2>${L('최종 인구 순위','Final Population Ranking')}</h2>`+rank()+'</section>'}`;
}
function loadImage(src){
 return new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=reject;image.src=src});
}
function wrapText(ctx,text,width){
 const lines=[];
 for(const paragraph of text.split(/\n+/)){
  let line='';
  for(const word of paragraph.split(/(\s+)/)){
   const next=line+word;
   if(ctx.measureText(next).width<=width){line=next;continue}
   if(line.trim())lines.push(line.trim());
   line='';
   for(const char of word.trimStart()){
    if(ctx.measureText(line+char).width>width){lines.push(line);line=''}
    line+=char;
   }
  }
  if(line.trim())lines.push(line.trim());
 }
 return lines;
}
function roundRect(ctx,x,y,w,h,r,fill,stroke){
 ctx.beginPath();ctx.roundRect(x,y,w,h,r);
 if(fill){ctx.fillStyle=fill;ctx.fill()}
 if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=2;ctx.stroke()}
}
async function saveResultImage(){
 const m=state?.me;
 if(!m)return;
 const text=reflection.trim();
 if(text.length<5){
  note(L('탐험 기록을 먼저 적어 주세요.','Please write your expedition notes first.'));
  app.querySelector('#reflection')?.focus();
  return;
 }
 await document.fonts?.ready;
 const last=m.history.length-1;
 const holder=document.createElement('div');
 holder.dataset.report='';
 holder.style.cssText='position:fixed;left:-4000px;top:0;width:720px';
 holder.innerHTML=mapSurface(0,m.history[0]??empty(),empty(),false)+mapSurface(last,m.pop,empty(),false);
 document.body.append(holder);
 try{
  paintMaps(holder);
  const surfaces=[...holder.querySelectorAll('.map')];
  const backdrop=getComputedStyle(surfaces[0]).backgroundImage.match(/url\(["']?(.*?)["']?\)/)?.[1];
  const terrainImage=backdrop?await loadImage(backdrop).catch(()=>null):null;
  const W=1600,H=1000;
  const canvas=document.createElement('canvas');
  canvas.width=W;canvas.height=H;
  const ctx=canvas.getContext('2d');
  const font=getComputedStyle(document.body).fontFamily;
  const sky=ctx.createLinearGradient(0,0,0,H);sky.addColorStop(0,'#123138');sky.addColorStop(1,'#0b1f25');
  ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
  const country=state.players.find(player=>player.id===m.id)?.name??L('우리 나라','My Nation');
  ctx.fillStyle='#d7bd82';ctx.font=`700 22px ${font}`;
  ctx.fillText(mapName()+L(' · 탐험 기록',' · Expedition Notes'),60,70);
  ctx.fillStyle='#fff3d0';ctx.font=`800 46px ${font}`;
  ctx.fillText(L(`${country}의 탐험 기록`,`${country}’s Expedition`),60,128);
  ctx.fillStyle='#9fbdb5';ctx.font=`500 20px ${font}`;ctx.textAlign='right';
  ctx.fillText(new Date().toLocaleDateString(isEn?'en-US':'ko-KR'),W-60,70);ctx.textAlign='left';
  const mapW=720,mapH=480,mapY=170;
  [[0,m.history[0]??empty(),60],[last,m.pop,W-60-mapW]].forEach(([turn,pop,x],index)=>{
   ctx.save();ctx.beginPath();ctx.roundRect(x,mapY,mapW,mapH,14);ctx.clip();
   ctx.fillStyle='#0a222e';ctx.fillRect(x,mapY,mapW,mapH);
   if(terrainImage)ctx.drawImage(terrainImage,x,mapY,mapW,mapH);
   for(const layer of surfaces[index].querySelectorAll('canvas[data-map],canvas.structures'))ctx.drawImage(layer,x,mapY,mapW,mapH);
   ctx.restore();
   roundRect(ctx,x,mapY,mapW,mapH,14,null,'rgba(217,176,97,.55)');
   roundRect(ctx,x+16,mapY+16,340,44,10,'rgba(8,24,28,.82)');
   ctx.fillStyle='#fff0ca';ctx.font=`800 20px ${font}`;
   ctx.fillText(L(`${turn+1}턴 · ${yearLabel(turn)} · ${number(sum(pop))}명`,`Turn ${turn+1} · ${yearLabel(turn)} · ${number(sum(pop))}`),x+30,mapY+45);
  });
  ctx.fillStyle='#d7bd82';ctx.font=`700 30px ${font}`;ctx.textAlign='center';ctx.fillText('→',W/2,mapY+mapH/2+10);ctx.textAlign='left';
  const boxY=mapY+mapH+30, boxH=H-boxY-50;
  const stats=[[L('첫 턴 인구','Turn 1'),number(sum(m.history[0]??empty()))+L('명','')],[L('최종 인구','Final'),number(sum(m.pop))+L('명','')],solo?[L('진행한 턴','Turns'),m.history.length+L('턴','')]:[L('최종 순위','Rank'),(state.players.findIndex(player=>player.id===m.id)+1)+L('위','')+' / '+state.players.length]];
  stats.forEach(([label,value],i)=>{
   const y=boxY+i*(boxH/3);
   roundRect(ctx,60,y,300,boxH/3-12,12,'rgba(255,255,255,.06)','rgba(255,255,255,.1)');
   ctx.fillStyle='#9fbdb5';ctx.font=`600 18px ${font}`;ctx.fillText(label,82,y+34);
   ctx.fillStyle='#fff0ca';ctx.font=`800 30px ${font}`;ctx.textAlign='right';ctx.fillText(value,340,y+(boxH/3-12)/2+14);ctx.textAlign='left';
  });
  const noteX=390,noteW=W-60-noteX;
  roundRect(ctx,noteX,boxY,noteW,boxH-12,14,'#fbf5e4');
  ctx.fillStyle='#8a6a2c';ctx.font=`800 20px ${font}`;ctx.fillText(L('✎ 나의 탐험 기록','✎ My Notes'),noteX+28,boxY+40);
  ctx.fillStyle='#233b33';ctx.font=`600 24px ${font}`;
  const lines=wrapText(ctx,text,noteW-56);
  const maxLines=Math.floor((boxH-80)/34);
  lines.slice(0,maxLines).forEach((line,i)=>ctx.fillText(i===maxLines-1&&lines.length>maxLines?line.slice(0,-1)+'…':line,noteX+28,boxY+82+i*34));
  ctx.fillStyle='#6f8a82';ctx.font=`500 16px ${font}`;ctx.textAlign='right';ctx.fillText(L('6학년 사회 · 인구 분포와 정착','Social Studies · Population & Settlement'),W-60,H-20);ctx.textAlign='left';
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
  if(!blob)throw new Error(L('이미지를 만들 수 없어요.','Could not create the image.'));
  const link=document.createElement('a');
  link.href=URL.createObjectURL(blob);
  // ASCII file name: some browsers drop non-ASCII download names and save a file with no extension.
  const stamp=new Date().toISOString().slice(0,16).replace(/[-:]/g,'').replace('T','-');
  link.download=`${islands?"isles":"arka"}-expedition-${stamp}.png`;
  document.body.append(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(link.href),4000);
  note(L('결과 이미지를 저장했어요.','Image saved.'));
 }finally{holder.remove()}
}
function render(){
 const previous=document.activeElement;
 const oldPanel=app.querySelector('.tile-window');
 const oldPanelScroll=oldPanel?.scrollTop??0;
 statusLabel.textContent=solo?L('혼자 연습 중','Solo Practice'):state?L('교실 ','Room ')+state.code:L('6학년 사회','Social Studies');
 const screen=!state?'home':state.turn<0?'lobby':state.turn>=ROUND_COUNT?'result':'play';
 const wasPlaying=app.dataset.screen==='play';
 for(const el of [modal,roundDialog]){
  if(el.open&&wasPlaying!==(screen==='play'))el.close();
  if(app.contains(el))document.body.append(el);
 }
 app.dataset.screen=screen;
 app.innerHTML=!state?intro():state.turn<0?waiting():state.turn>=ROUND_COUNT?end():gameplay();
 if(screen==='play')app.querySelector('#game-overlays').append(modal,roundDialog);
 positionInspector();
 const newPanel=app.querySelector('.tile-window');
 if(newPanel&&oldPanel?.dataset.anchor===newPanel.dataset.anchor)newPanel.scrollTop=oldPanelScroll;
 paintMaps(app);
 paintClock();
 paintEvent();
 syncGameDialog();
 if(roundDialog.open||modal.open){
  const open=roundDialog.open?roundDialog:modal;
  if(open.contains(previous))previous.focus({preventScroll:true});
  return;
 }
 if(previous?.dataset.cell!==undefined)app.querySelector('[data-cell="'+previous.dataset.cell+'"]')?.focus({preventScroll:true});
 else if(previous?.dataset.do)Array.from(app.querySelectorAll('[data-do]')).find(el=>el.dataset.do===previous.dataset.do&&!el.disabled)?.focus({preventScroll:true});
 else if(previous?.id==='review')app.querySelector('#review')?.focus({preventScroll:true});
 else if(previous?.id==='reflection')app.querySelector('#reflection')?.focus({preventScroll:true});
}
function dialog(title,body){
 modal.innerHTML='<div class="dialog-top"><h2 id="dialog-title">'+title+'</h2>'+btn('×','close','close',`aria-label="${L('닫기','Close')}"`)+'</div>'+body;
 modal.setAttribute('aria-labelledby','dialog-title');
 if(!modal.open)openDialog(modal);
}
function playerRules(){
 return `<ol class="instructions">
  <li><strong>${L('고르기','Explore')}</strong><span>${L('지도를 눌러 자연환경(지형·물)과 인문환경(교통·일자리)을 비교하세요.','Tap regions on the map to compare natural (terrain, water) and human (transit, jobs) factors.')}</span></li>
  <li><strong>${L('배치하기','Place')}</strong><span>${L('첫 턴 100명, 이후 매 턴 40명을 원하는 지역에 나눠 배치해요.','Place 100 settlers on Turn 1, then 40 settlers each turn across your chosen regions.')}</span></li>
  <li><strong>${L('결과 보기','See Results')}</strong><span>${L('사건이 열린 뒤 실제 인구 변화를 확인해요. 24턴 뒤 정착 인구가 가장 많은 나라가 1위예요.','Watch historical events reshape your population. After 24 turns, the largest population wins!')}</span></li>
 </ol>`;
}
function stopRejoinPoll(){
 if(rejoinTimer){clearInterval(rejoinTimer);rejoinTimer=null}
}
async function loadDisconnected(code){
 const panel=modal.querySelector('#rejoin-panel');
 const newFields=modal.querySelector('#new-player-fields');
 const nameInput=modal.querySelector('[name="name"]');
 const feedback=modal.querySelector('#join-error');
 if(!panel)return;
 const clean=String(code||'').trim().toUpperCase();
 if(!/^[A-Z2-9]{6}$/.test(clean)){
  panel.hidden=true;
  panel.innerHTML='';
  if(newFields)newFields.hidden=false;
  if(nameInput)nameInput.required=true;
  return;
 }
 const seq=++rejoinLookup;
 try{
  const data=await api(clean+'/disconnected',undefined,null);
  if(seq!==rejoinLookup||!modal.open)return;
  if(feedback)feedback.textContent='';
  const list=data.disconnected||[];
  const started=Boolean(data.started);
  if(newFields)newFields.hidden=started;
  if(nameInput)nameInput.required=!started;
  if(started||list.length){
   panel.hidden=false;
   const itemsHtml=list.length
    ?`<div class="rejoin-list">${list.map(p=>`<button type="button" class="rejoin-item" data-do="rejoin:${p.id}" data-room="${clean}"><span><strong>${esc(p.name)}</strong>${started?`<small>${L(`인구 ${number(p.score)}명`,`Pop. ${number(p.score)}`)}</small>`:`<small>${L('대기실','Lobby')}</small>`}</span><span class="rejoin-go">${L('다시 들어가기 →','Rejoin →')}</span></button>`).join('')}</div>`
    :`<p class="rejoin-empty">${L('지금 연결이 끊긴 탐험대가 없어요.<br>방금 튕겼다면 10~15초 뒤에 자동으로 나타나요.','No disconnected teams right now.<br>If you just got disconnected, your team will appear here within 10–15 seconds.')}</p>`;
   panel.innerHTML=`<div class="rejoin-head"><div><h3>${started?L('튕긴 탐험대 다시 들어가기','Rejoin Disconnected Team'):L('연결이 끊긴 탐험대','Disconnected Teams')}</h3><p>${started?L('본인 나라를 누르면 바로 이어서 할 수 있어요.','Tap your nation below to jump right back in.'):L('방금 나갔다면 아래에서 본인 나라를 눌러 돌아오세요.','If you left the lobby, tap your nation below to return.')}</p></div>${btn(L('새로고침','Refresh'),'refresh-rejoin','quiet rejoin-refresh')}</div>${itemsHtml}`;
  }else{
   panel.hidden=true;
   panel.innerHTML='';
  }
 }catch(error){
  if(seq!==rejoinLookup||!modal.open)return;
  if(newFields)newFields.hidden=false;
  if(nameInput)nameInput.required=true;
  panel.hidden=true;
  panel.innerHTML='';
  if(feedback&&error.status===404)feedback.textContent=L('방 코드를 찾을 수 없어요. 6자리를 확인해 주세요.','Room not found. Please check the 6-character code.');
 }
}
function askPlayer(practice=false,prefillCode=roomParam){
 stopRejoinPoll();
 const initialCode=practice?'':(prefillCode||'');
 dialog(L('새 땅으로, 왕이시여','To New Lands'),`<div class="player-brief">
  <p>${L('<strong>당신은 한 나라의 왕입니다.</strong> 바다 건너 새로운 땅이 발견되자 여러 나라가 정착지를 찾아 나섰어요. 우리 나라 국민을 어디로 이주시킬까요?','<strong>You lead a nation of explorers.</strong> Across the sea, new land has been discovered. Where will you settle your people?')}</p>
 </div>
 <form id="${practice?'start-solo':'join'}" class="join-form">
  ${practice?mapPicker():`<label class="field">${L('방 코드','Room Code')}<input name="room" value="${esc(initialCode)}" maxlength="6" required autocapitalize="characters" autocomplete="off" placeholder="${L('6자리 코드','6-letter code')}"></label>`}
  ${practice?'':`<section id="rejoin-panel" class="rejoin-panel" hidden></section>`}
  <div id="new-player-fields">
   <label class="field">${L('우리 나라 이름은','Nation Name')}<input name="name" maxlength="14" required autocomplete="off" placeholder="${L('예: 푸른강 왕국','e.g. Blue River')}"></label>
   <section class="player-rules"><h3>${L('게임 방법','How to Play')}</h3>${playerRules()}</section>
   <button class="button primary full" type="submit">${practice?L('개척 시작','Start Practice'):L('교실 방 입장','Join Classroom')}</button>
  </div>
  <p class="form-error" id="join-error" role="alert"></p>
 </form>`);
 modal.querySelector(practice||initialCode?'[name="name"]':'[name="room"]')?.focus();
 if(!practice){
  const roomInput=modal.querySelector('[name="room"]');
  roomInput?.addEventListener('input',()=>{
   const clean=roomInput.value.toUpperCase().replace(/[^A-Z2-9]/g,'').slice(0,6);
   if(roomInput.value!==clean)roomInput.value=clean;
   loadDisconnected(clean);
  });
  if(initialCode)loadDisconnected(initialCode);
  rejoinTimer=setInterval(()=>{
   const code=modal.querySelector('[name="room"]')?.value;
   if(modal.open&&/^[A-Z2-9]{6}$/.test(code||''))loadDisconnected(code);
  },3000);
 }
}
function askCreate(){
 dialog(L('교실 방 열기','Create Classroom Room'),`<form id="create-room" class="join-form">${mapPicker()}
 <fieldset class="time-options"><legend>${L('한 턴 제한 시간','Time Limit per Turn')}</legend>
 ${TURN_SECONDS.map(seconds=>`<label><input type="radio" name="turnSeconds" value="${seconds}" ${seconds===DEFAULT_TURN_SECONDS?'checked':''}><span>${L(`${seconds/60}분`,`${seconds/60} min`)}</span></label>`).join('')}
 </fieldset>
 <p class="room-explain">${L('전원 제출 또는 시간 종료 시 자동 진행돼요. 교사는 먼저 넘길 수 있어요.','Turns advance automatically when everyone submits or time runs out. Teachers can also advance early.')}</p>
 <p class="form-error" id="join-error" role="alert"></p><button class="button primary full" type="submit">${L('방 만들기','Create Room')}</button></form>`);
}
function guide(){
 dialog(L('게임 방법','How to Play'),playerRules()+`<p class="guide-foot">${L('교실에서는 모든 나라가 제출하거나 제한 시간이 끝나면 턴이 넘어가요.','In classroom mode, the turn advances once every team submits or the timer runs out.')}</p>`);
}
function clearNotice(){
 clearTimeout(noticeTimer);
 noticeLabel.textContent='';
}
function note(message){
 clearNotice();
 noticeLabel.textContent=message;
 noticeTimer=setTimeout(clearNotice,3500);
}
// 관리자가 잠근 도구면 계정 서버의 안내 창을 띄운다
function showToolLock(lock){
 const script=document.createElement('script');
 script.src='https://auth.chubbyedu.com/lock.js';
 script.onload=()=>window.chubbyLock?.(lock);
 document.head.append(script);
}
async function api(path,body,key=session?.key){
 const headers={...(body?{'Content-Type':'application/json'}:{}),...(key?{Authorization:'Bearer '+key}:{}),...(isEn?{'X-Atlas-Lang':'en'}:{})};
 const res=await fetch('/api/'+path,{method:body?'POST':'GET',headers,body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(12000)});
 const serverTime=res.headers.get('X-Atlas-Time');
 if(serverTime)clockOffset=Number(serverTime)-Date.now();
 const data=await res.json();
 if(!res.ok)throw Object.assign(new Error(data.error),{status:res.status,lock:data.lock});
 if(path==='create'||data.code||data.state)liveAvailable=res.headers.get('X-Atlas-Live')==='1';
 return data;
}
function apply({revision,serverTime,...next}){
 if(revision!==undefined){
  if(revision<liveRevision)return;
  liveRevision=revision;
 }
 if(serverTime)clockOffset=serverTime-Date.now();
 if(!solo&&islands!==(next.mapId==='isles'))selectMap(next.mapId);
 const previous=state;
 const changed=previous?.turn!==next.turn;
 if(changed){
  allocation=next.me?.draft?.slice()??empty();
  eventOpen=Boolean(next.needsConfirm);
  mapPanel=next.turn>=0&&next.turn<ROUND_COUNT&&!next.host&&!eventOpen&&wideMap.matches?'inspect':null;
  delete roundDialog.dataset.turn;
  if(forceTurn!==null){
   forceTurn=null;
   if(modal.open)modal.close();
  }
 }
 if(!changed&&previous?.needsConfirm&&!next.needsConfirm){
  eventOpen=false;
  if(next.turn>=0&&next.turn<ROUND_COUNT&&!next.host&&wideMap.matches)mapPanel='inspect';
 }
 if(!solo&&next.needsConfirm)eventOpen=true;
 if(JSON.stringify(state)===JSON.stringify(next))return;
 state=next;render();
 if(roomFinished())stopLive();
 if(changed){
  window.scrollTo({top:0});
  if(previous?.turn>=0&&!solo&&next.lastAdvance&&!eventOpen){
   const reasons=isEn?{all:'All submitted',timeout:'Time is up',teacher:'Advanced by teacher'}:{all:'전원 제출 완료',timeout:'제한 시간 종료',teacher:'교사 진행'};
   note(reasons[next.lastAdvance.reason]+' · '+(next.turn===ROUND_COUNT?L('탐험을 마쳤어요.','Expedition complete.'):L('다음 턴이 열렸어요.','Next turn is open.')));
  }
 }
}
function enter(data){
 stopRejoinPoll();
 stopLive();
 liveRevision=-1;
 liveFailures=0;
 liveRetry=0;
 session={key:data.key,code:data.state.code};
 saveSession(session.code,session);
 history.replaceState(null,'',langPrefix+'?room='+session.code);
 if(modal.open)modal.close();
 apply(data.state);
 connectLive();
}
function startSolo(name){
 solo=true;session=null;mapMode='terrain';mapPanel=wideMap.matches?'inspect':null;showGrid=false;review=ROUND_COUNT-1;reflection='';
 apply({mapId:islands?'isles':'arka',code:L('연습','SOLO'),turn:0,host:false,me:{id:1,pop:empty(),history:[]},players:[{id:1,name,score:0,ready:false}]});
}
async function submitPlacement(decision=null){
 const {turn,me}=state;
 if(solo){
  if(modal.open)modal.close();
  const pop=resolve(me.pop,allocation,turn);
  apply({...state,turn:turn+1,needsConfirm:true,lastAdvance:{turn,reason:'all'},
   players:[{...state.players[0],score:sum(pop)}],
   me:{...me,pop,lastPlacement:allocation.slice(),lastPlacementNote:decision,history:[...me.history,pop]}});
 }else{
  const {state:next}=await api(session.code+'/submit',{turn,allocation,placementNote:decision});
  if(modal.open)modal.close();
  apply(next);
  if(state.turn===turn)note(L('제출했어요. 전원이 제출하거나 시간이 끝나면 진행돼요.','Submitted! Waiting for all teams or the timer to finish.'));
 }
}
async function confirmEvent(){
 if(!solo&&!state.host&&state.needsConfirm)return;
 eventOpen=false;
 if(state.needsConfirm){
  if(solo){
   const nextTurn=state.turn;
   if(nextTurn>=0&&nextTurn<ROUND_COUNT&&wideMap.matches)mapPanel='inspect';
   apply({...state,needsConfirm:false});
  }else{
   try{
    const next=(await api(session.code+'/confirm',{turn:state.turn,eventTurn:lastEvent()})).state;
    if(next.turn>=0&&next.turn<ROUND_COUNT&&!next.host&&wideMap.matches)mapPanel='inspect';
    apply(next);
   }catch(error){eventOpen=true;roundDialog.querySelector('.round-error').textContent=error.message}
  }
 }else render();
}
async function advance(force=false){
 const turn=state.turn;
 if(force&&turn!==forceTurn)return;
 if(!force&&turn>=0&&state.players.some(p=>!p.ready)){
  forceTurn=turn;
  dialog(L('지금 턴을 넘길까요?','Advance Turn Now?'),`<p>${L('지금 진행하면 제출하지 않은 배치는 반영되지 않아요.','Teams that have not submitted yet will not place settlers this turn.')}</p><div class="dialog-actions">`+btn(L('기다리기','Wait'),'close','button secondary')+btn(L('지금 넘기기','Advance Now'),'force','button primary')+'</div>');
  return;
 }
 const result=await api(session.code+'/advance',{turn});
 if(modal.open)modal.close();
 apply(result.state);
}
async function copyText(text,successMsg){
 try{await navigator.clipboard.writeText(text);note(successMsg)}
 catch{
  const input=document.querySelector('#invite');
  if(input&&text===input.value){
   input.focus();input.select();
   const copied=document.execCommand('copy');note(copied?successMsg:L('선택된 내용을 복사해 주세요.','Please copy the selected link.'));
  }else{
   note(L('복사할 수 없어요: ','Could not copy: ')+text);
  }
 }
}
app.addEventListener('input',event=>{
 if(event.target.id==='reflection')reflection=event.target.value;
});
app.addEventListener('change',event=>{
 if(event.target.id==='review'){review=Number(event.target.value);render()}
});
modal.addEventListener('submit',async event=>{
 if(!['join','create-room','start-solo'].includes(event.target.id))return;
 event.preventDefault();
 if(pending)return;
 pending=true;
 const form=event.target, data=new FormData(form), feedback=form.querySelector('#join-error');
 try{
  if(form.id==='create-room'){
   enter(await api('create',{mapId:data.get('mapId'),turnSeconds:Number(data.get('turnSeconds'))},null));
   return;
  }
  const name=String(data.get('name')).trim();
  if(!name||name.length>14||/[<>]/.test(name))throw new Error(L('나라 이름을 1~14자로 입력해 주세요.','Please enter a nation name (1–14 characters).'));
  if(form.id==='start-solo'){
   modal.close();
   selectMap(data.get('mapId'));
   startSolo(name);
   return;
  }
  const code=String(data.get('room')).trim().toUpperCase();
  if(!/^[A-Z2-9]{6}$/.test(code))throw new Error(L('6자리 방 코드를 확인해 주세요.','Please check the 6-character room code.'));
  enter(await api(code+'/join',{name},null));
 }catch(error){feedback.textContent=error.message;if(error.lock)showToolLock(error.lock)}finally{pending=false;flushLive()}
});
modal.addEventListener('close',()=>{
 if(modal.open)return;
 stopRejoinPoll();
 forceTurn=null;
 syncGameDialog();
 if(app.dataset.screen==='play'&&!roundDialog.open)focusMapPanel();
});
roundDialog.addEventListener('close',()=>{
 syncGameDialog();
 if(app.dataset.screen==='play'&&!modal.open&&!roundDialog.open)focusMapPanel();
});
roundDialog.addEventListener('cancel',event=>{
 event.preventDefault();
 if(!state?.needsConfirm){eventOpen=false;paintEvent()}
});
document.addEventListener('fullscreenchange',render);
new ResizeObserver(positionInspector).observe(app);
function focusMapPanel(){
 const selector=mapPanel?'.map-window .map-close':'.map-action[data-do^="panel:"]';
 app.querySelector(selector)?.focus({preventScroll:true});
}
function closeMapPanel(){
 const closed=mapPanel;
 mapPanel=null;
 render();
 app.querySelector('[data-do="panel:'+closed+'"]')?.focus({preventScroll:true});
}
document.addEventListener('keydown',event=>{
 const tile=event.target.closest?.('[data-cell]');
 const directions={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
 const move=directions[event.key];
 if(tile&&move){
  event.preventDefault();
  const {x,y}=cells[Number(tile.dataset.cell)];
  for(let step=1;step<9;step++){
   const nextX=x+move[0]*step,nextY=y+move[1]*step;
   if(nextX<0||nextX>=9||nextY<0||nextY>=7)break;
   const index=nextY*9+nextX;
   if(cells[index].kind==='O')continue;
   selected=index;
   render();
   app.querySelector('[data-cell="'+index+'"]')?.focus({preventScroll:true});
   break;
  }
  return;
 }
 if(event.key!=='Escape')return;
 if(app.dataset.screen==='play'&&roundDialog.open){
  event.preventDefault();
  if(!state.needsConfirm){eventOpen=false;paintEvent()}
 }else if(app.dataset.screen==='play'&&modal.open){
  event.preventDefault();
  modal.close();
 }else if(mapPanel&&app.dataset.screen==='play'){
  event.preventDefault();
  closeMapPanel();
 }
});
document.addEventListener('click',async event=>{
 const el=event.target.closest('button');
 if(!el||pending)return;
 if(el.dataset.cell!==undefined){
  selected=Number(el.dataset.cell);
  mapPanel='inspect';
  render();
  if(event.detail===0)focusMapPanel();
  return;
 }
 const [action,arg]=(el.dataset.do||'').split(':');
 if(!action)return;
 if(!solo&&!state?.host&&state?.needsConfirm&&roundDialog.open&&action!=='fullscreen')return;
 if(action==='fullscreen'){
  toggleFullscreen();
  return;
 }
 pending=true;
 try{
  if(action==='solo')askPlayer(true);
  else if(action==='guide')guide();
  else if(action==='join')askPlayer();
  else if(action==='refresh-rejoin'){
   const code=modal.querySelector('[name="room"]')?.value;
   if(code)await loadDisconnected(code);
  }else if(action==='rejoin'){
   const code=el.dataset.room||modal.querySelector('[name="room"]')?.value;
   const feedback=modal.querySelector('#join-error');
   try{
    enter(await api(code+'/rejoin',{playerId:Number(arg)},null));
    note(L('다시 입장했어요!','Rejoined successfully!'));
   }catch(error){
    if(feedback)feedback.textContent=error.message;
    else note(error.message);
    if(code)loadDisconnected(code);
   }
  }
  else if(action==='close')modal.close();
  else if(action==='zoom-qr')dialog(L('학생 입장 QR 코드','Scan to join'),inviteQR(true));
  else if(action==='create')askCreate();
  else if(action==='copy')await copyText(inviteURL(),L('입장 링크를 복사했어요.','Join link copied.'));
  else if(action==='copy-code')await copyText(state.code,L('방 코드('+state.code+')를 복사했어요.','Room code ('+state.code+') copied.'));
  else if(action==='home'&&state){
   if(state.turn>=0&&state.turn<ROUND_COUNT)dialog(L('첫 화면으로 돌아갈까요?','Return to Home?'),`<p>${L('현재 진행 중인 탐험 화면에서 나가게 돼요.','You will leave the current expedition screen.')}</p><div class="dialog-actions">`+btn(L('계속하기','Keep Playing'),'close','button secondary')+btn(L('첫 화면으로','Go Home'),'leave','button primary')+'</div>');
   else goHome();
  }else if(action==='leave')goHome();
  else if(action==='panel'){
   if(mapPanel===arg)closeMapPanel();
   else{mapPanel=arg;render();focusMapPanel()}
  }
  else if(action==='panel-close')closeMapPanel();
  else if(action==='rank-toggle'){
   rankCollapsed=!rankCollapsed;
   try{localStorage.setItem('atlas:rank-collapsed',rankCollapsed?'1':'0')}catch{}
   if(rankCollapsed&&mapPanel==='rank')mapPanel=null;
   render();
   app.querySelector('[data-do="rank-toggle"]')?.focus({preventScroll:true});
  }
  else if(action==='save-image')await saveResultImage();
  else if(action==='map'){mapMode=arg;render()}
  else if(action==='grid'){showGrid=!showGrid;render()}
  else if(action==='review'){review=arg==='first'?0:state.me.history.length-1;render()}
  else if(action==='event-open'){mapPanel=null;eventOpen=true;render()}
  else if(action==='event-confirm')await confirmEvent();
  else if(action==='open-planning')apply((await api(session.code+'/open',{turn:state.turn})).state);
  else if(action==='amount'||action==='all'){
   const left=grant(state.turn)-sum(allocation);
   const change=action==='all'?left:Number(arg);
   allocation[selected]+=Math.min(left,Math.max(-allocation[selected],change));render();
  }else if(action==='submit'){
   if(state.needsConfirm||state.waitingForConfirm||sum(allocation)!==grant(state.turn))return;
   await submitPlacement(null);
  }else if(action==='advance')await advance();
  else if(action==='force')await advance(true);
 }catch(error){note(error.message)}finally{pending=false;flushLive()}
});
function goHome(){
 sendDepart();
 stopLive();
 clearSession(session?.code);
 if(modal.open)modal.close();
 if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});
 if(!standalone){location.href=langPrefix;return}
 eventOpen=false;mapPanel=null;solo=false;state=null;render();window.scrollTo({top:0});
}
function roomFinished(){
 return state?.turn>=ROUND_COUNT&&!state.needsConfirm;
}
function stopLive(){
 const socket=liveSocket;
 liveSocket=null;
 liveReady=false;
 liveUpdates.length=0;
 socket?.close();
}
function applyLive(update){
 if(update.code){
  apply(update);
  return;
 }
 const {revision,players,confirmed}=update;
 if(!state||revision<liveRevision)return;
 liveRevision=revision;
 if(JSON.stringify(state.players)===JSON.stringify(players)&&state.confirmed===confirmed)return;
 state={...state,players,confirmed};
 if(app.dataset.screen!=='play'){
  render();
  return;
 }
 const count=app.querySelector('[data-submission-count]');
 if(count)count.innerHTML=players.filter(player=>player.ready).length+'/'+players.length+(isEn?'':'<small>팀</small>');
 const openRank=mapPanel==='rank'&&app.querySelector('.map-window-body .rank');
 if(openRank)openRank.outerHTML=rank();
}
function flushLive(){
 if(pending)return;
 while(liveUpdates.length)applyLive(liveUpdates.shift());
}
function connectLive(){
 if(!session||!liveAvailable||liveSocket||roomFinished()||Date.now()<liveRetry||typeof WebSocket==='undefined')return;
 const url=new URL('/api/'+session.code+'/live',location.href);
 url.protocol=location.protocol==='https:'?'wss:':'ws:';
 const socket=new WebSocket(url,['settlement-v1',session.key]);
 liveSocket=socket;
 let lastSignal=Date.now();
 const handshake=setTimeout(()=>{if(liveSocket===socket&&!liveReady)socket.close()},5000);
 const heartbeat=setInterval(()=>{
  if(liveSocket!==socket||!liveReady)return;
  if(Date.now()-lastSignal>35000)socket.close();
  else socket.send('ping');
 },20000+Math.random()*2000);
 socket.addEventListener('message',event=>{
  if(liveSocket!==socket)return;
  lastSignal=Date.now();
  if(event.data==='pong')return;
  const update=JSON.parse(event.data);
  if(!liveReady&&!update.code)return;
  liveReady=true;
  liveFailures=0;
  liveUpdates.push(update);
  flushLive();
 });
 socket.addEventListener('close',()=>{
  clearTimeout(handshake);
  clearInterval(heartbeat);
  if(liveSocket!==socket)return;
  stopLive();
  liveFailures++;
  liveRetry=Date.now()+Math.min(30000,1000*2**liveFailures)+Math.random()*500;
  refresh();
 });
}
window.addEventListener('pagehide',()=>{
 if(!liveReady)sendDepart();
 stopLive();
});
window.addEventListener('pageshow',event=>{if(event.persisted)refresh()});
document.addEventListener('visibilitychange',()=>{
 if(document.visibilityState!=='visible')return;
 if(liveReady&&liveSocket.readyState===WebSocket.OPEN)liveSocket.send('ping');
 else refresh();
});
async function refresh(){
 if(!session||solo||pending||polling||roomFinished()||liveReady)return;
 polling=true;
 const active=session, current=state;
 try{
  const next=await api(active.code,undefined,active.key);
  if(session===active&&state===current&&!pending)apply(next);
 }catch(error){
  if(session===active&&(error.status===404||error.status===403)){
   const lostCode=active.code;
   clearSession(lostCode);
   stopLive();
   session=null;state=null;liveRevision=-1;render();
   note(error.message);
   if(error.status===403&&lostCode)askPlayer(false,lostCode);
  }
 }finally{polling=false;connectLive()}
}
render();
if(!standalone){
 if(roomParam&&!session)askPlayer();
 await refresh();
 setInterval(refresh,1500);
 setInterval(paintClock,250);
}
