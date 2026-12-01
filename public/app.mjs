
import {phases,chapters,years,turnEvents,eventPopulationChanges,ROUND_COUNT,TURN_SECONDS,DEFAULT_TURN_SECONDS,HARBOR_TURN,CONTAINER_TURN,RAIL_TURN,HIGH_SPEED_TURN,COASTAL_RISK_TURN,SEA_LEVEL_TURN,terrain,terrainName,cells,empty,grant,details,sum,resolve,roadDevelopment,settlementStyle,isLowCoast,needsPlacementNote,placementFactors,populationPredictions,placementNote} from '/rules.mjs';
import {hasHarbor,hasRailStation,paintMaps,settlementPoint} from '/cartography.mjs';

const app=document.querySelector('#app');
const modal=document.querySelector('#modal');
const roundDialog=document.querySelector('#round-result');
const statusLabel=document.querySelector('#status');
const noticeLabel=document.querySelector('#notice');
const standalone=document.body.hasAttribute('data-practice');
const roomParam=(new URLSearchParams(location.search).get('room')||'').toUpperCase().replace(/[^A-Z2-9]/g,'').slice(0,6);

function readSession(code){
 try{return JSON.parse(sessionStorage.getItem('atlas:'+code))}catch{return null}
}

let session=roomParam?readSession(roomParam):null;
let state=null, allocation=empty(), selected=22, solo=false, pending=false, polling=false;
let mapMode='terrain', showGrid=false, review=ROUND_COUNT-1, reflection='', noticeTimer;
let clockOffset=0, forceTurn=null;
let eventOpen=false;
let mapPanel=null;
let placementDraft=null;

const number=n=>n.toLocaleString('ko-KR');
const signedPopulation=n=>(n>0?'+':'')+number(n)+'명';
const yearLabel=turn=>years[turn]<0?'기원전 '+(-years[turn])+'년':years[turn]+'년';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const coord=i=>String.fromCharCode(65+cells[i].x)+(cells[i].y+1);
const icon={M:'⛰️',F:'🌾',H:'🌲',R:'💧',C:'⚓',D:'☀️'};
const names={22:'푸른강 상류',23:'물굽이 들판',31:'푸른강 중류',40:'푸른강 하류',25:'동쪽 항구',28:'서쪽 포구',43:'햇살 사막',42:'모래 언덕',4:'흰봉우리'};
const nameAt=i=>names[i]||terrain[cells[i].kind][0];
const btn=(name,action,classes='button',more='')=>'<button type="button" class="'+classes+'" data-do="'+action+'" '+more+'>'+name+'</button>';
const inviteURL=()=>location.origin+'/?room='+state.code;
const eventSites=[22,21,31,22,25,42,40,30,25,4,4,22,30,42,40,25,23,22,44,22,38,43,52,57];
const compactMap=matchMedia('(max-width: 680px) and (orientation: portrait)');
const chapterAt=turn=>chapters[Math.min(chapters.length-1,Math.floor(turn/4))];

function intro(){
 const action=standalone
   ?btn('혼자 연습하기','solo','button primary hero-action')
   :btn('학생 입장','join','button primary hero-action')+btn('교실 방 열기','create','button glass hero-action');
 return `<section class="hero">
   <div class="hero-visual" role="img" aria-label="강과 들판, 항구가 펼쳐진 아르카 대륙"></div>
   <div class="hero-content">
     <div class="hero-kicker">아르카 대륙 탐험</div>
     <h1>정착지를<br><em>찾아라</em></h1>
     <p>이주민 100명과 새 대륙에 도착했어요.<br> 어디에 살면 우리 마을이 가장 크게 자랄까요?</p>
     <div class="hero-actions">${action}</div>
     ${standalone?'':btn('혼자 연습하기','solo','hero-practice')}
   </div>
 </section>
 <section class="intro-steps" aria-label="게임 진행">
  <article><span class="step-icon mint" aria-hidden="true">⌖</span><div><h2>살 곳 고르기</h2><p>지형과 물, 교통과 일자리를 비교해요.</p></div></article>
  <article><span class="step-icon peach" aria-hidden="true">◷</span><div><h2>시대의 변화 보기</h2><p>${ROUND_COUNT}턴 동안 사건이 마을을 바꿔요.</p></div></article>
  <article><span class="step-icon blue" aria-hidden="true">◎</span><div><h2>실제 지도와 비교하기</h2><p>세계에서 사람이 모여 사는 곳을 찾아봐요.</p></div></article>
 </section>`;
}
function rank(){
 if(!state.players.length)return '<p class="empty-list">아직 입장한 탐험대가 없어요.</p>';
 const started=state.turn>=0;
 return '<ol class="rank'+(started?'':' lobby-roster')+'">'+state.players.map((p,i)=>`<li>
 ${started?`<b class="place ${i===0?'first':''}">${i+1}</b>`:''}
 <span class="r-name">${esc(p.name)}${state.me?.id===p.id?' <small>나</small>':''}</span>
 ${state.turn>=0&&state.turn<phases.length?'<small class="ready '+(p.ready?'ok':'')+'">'+(p.ready?'제출 완료':'탐험 중')+'</small>':''}
 ${started?`<strong>${number(p.score)}<small>명</small></strong>`:''}</li>`).join('')+'</ol>';
}
function liveRanking(){
 const max=5;
 const row=(player,i,extra='')=>`<li value="${i+1}" class="${extra} ${state.me?.id===player.id?'own':''}">
  <span class="live-place">${i+1}</span><span class="live-name" title="${esc(player.name)}">${esc(player.name)}</span><strong>${number(player.score)}</strong></li>`;
 const mine=state.players.findIndex(player=>player.id===state.me?.id);
 return `<aside class="live-ranking" aria-label="실시간 인구 순위">
  ${btn('실시간 순위','panel:rank','live-ranking-title','aria-expanded="'+(mapPanel==='rank')+'"')}
  <ol>${state.players.slice(0,max).map((player,i)=>row(player,i)).join('')}${mine>=3?row(state.players[mine],mine,mine>=max?'live-me-extra':'live-me-small'):''}</ol>
 </aside>`;
}
function waiting(){
 const host=state.host;
 return `<div class="waiting">
   <section class="card invite">
     <div class="turn-kicker">아르카 대륙 · 교실 대기실</div>
     <h1>${host?'교실 방이 열렸어요':'탐험 준비 완료!'}</h1>
     <p>${host?'학생들에게 입장 링크나 방 코드를 알려 주세요.':'선생님이 시작하면 아르카 대륙으로 떠나요.'}</p>
     <div class="invite-code"><span>방 코드</span><strong>${state.code}</strong><small>한 턴 ${state.turnSeconds/60}분</small></div>
     ${host?`<div class="invite-share"><label class="field">학생 입장 링크<input id="invite" readonly value="${esc(inviteURL())}"></label>${btn('링크 복사','copy','button secondary')}</div>
     <div class="invite-actions"><small>${state.players.length?'입장한 학생을 확인하고 시작하세요.':'학생이 한 명 이상 들어오면 시작할 수 있어요.'}</small>${btn('탐험 시작','advance','button primary',state.players.length?'':'disabled')}</div>`:''}
   </section>
   <section class="card waiting-list"><h2>입장한 탐험대 <span class="count">${state.players.length}팀</span></h2>${rank()}</section>
 </div>`;
}
function mapControls(interactive){
 return `<div class="map-controls"><div class="segment" aria-label="지도 표시">
   ${btn('지형','map:terrain',mapMode==='terrain'?'tab on':'tab','aria-pressed="'+(mapMode==='terrain')+'"')}
   ${btn('인구','map:population',mapMode==='population'?'tab on':'tab','aria-pressed="'+(mapMode==='population')+'"')}
 </div>${interactive?btn('▦ <span>격자</span>','grid',showGrid?'grid-switch on':'grid-switch','aria-label="격자 표시" aria-pressed="'+showGrid+'"'):''}</div>`;
}
function legend(turn){
 const land=mapMode==='terrain'
  ?Object.entries(terrain).map(([k,v])=>'<span class="legend"><i class="color-'+k+'"></i>'+v[0]+'</span>').join('')
   +'<span class="legend"><i class="color-MC"></i>산지·해안</span>'
  :'<span class="legend"><i class="color-less"></i>1–29명</span><span class="legend"><i class="color-mid"></i>30–59명</span><span class="legend"><i class="color-more"></i>60명 이상</span>';
 const road=roadDevelopment(turn);
 const transport=[
  road?`<span class="legend"><i class="legend-road ${road.id}"></i>${road.label}</span>`:'',
  turn>=RAIL_TURN?`<span class="legend"><i class="legend-rail"></i>${turn>=HIGH_SPEED_TURN?'고속철도':'철도'}</span>`:'',
  turn>=HARBOR_TURN?`<span class="legend"><i class="legend-port"></i>${turn>=CONTAINER_TURN?'컨테이너 항만':'항구'}</span>`:''
 ].join('');
 return land+transport;
}
function mapSurface(turn,pop,draft,interactive){
 const tiles=cells.map((cell,i)=>{
   const {kind,landform}=cell;
   if(kind==='O')return '<div class="water-tile" aria-hidden="true"></div>';
   const active=interactive&&i===selected;
   const point=pop[i]?settlementPoint(i):null;
   const position=point?'style="--settlement-x:'+point[0]+'%;--settlement-y:'+point[1]+'%;"':'';
   const counts=(pop[i]?'<b class="pop '+(point?'map-pin':'')+'" '+position+'>'+number(pop[i])+'</b>':'')
       +(draft[i]?'<b class="planned">+'+draft[i]+'</b>':'');
   const appearance=settlementStyle(i,turn,pop[i]);
   const label=coord(i)+' '+nameAt(i)+(landform!==kind?', '+terrainName(cell):'')+', 인구 '+pop[i]+'명'+(appearance?', '+appearance.title:'')
       +(turn>=HARBOR_TURN&&hasHarbor(i)?', 항구 있음':'')+(turn>=RAIL_TURN&&hasRailStation(i)?', 기차역 있음':'')+(draft[i]?', 새로 배치 '+draft[i]+'명':'');
   return interactive
     ?`<button type="button" class="tile ${active?'selected':''}" data-cell="${i}" tabindex="${active?'0':'-1'}" title="${esc(label)}" aria-label="${esc(label)}" aria-pressed="${active}"><span class="coord" aria-hidden="true">${coord(i)}</span>${counts}</button>`
     :`<div class="tile static" aria-label="${esc(label)}">${counts}</div>`;
 }).join('');
 return `<div class="map ${interactive?'interactive':''} ${interactive&&showGrid?'with-grid':''}">
     <canvas aria-hidden="true" width="1200" height="800" data-map="${JSON.stringify(pop)}" data-turn="${turn}" data-mode="${mapMode}"></canvas>
     <canvas aria-hidden="true" class="traffic" width="1200" height="800"></canvas>
     <div class="map-grid">${tiles}</div><div class="compass" aria-hidden="true"><small>북</small><b>✦</b></div>
   </div>`;
}
function board(turn,pop,draft=empty(),interactive=false,title='아르카 대륙'){
 return `<section class="card board"><div class="board-top"><h2>${title}</h2>${mapControls(interactive)}</div>
 ${mapSurface(turn,pop,draft,interactive)}<div class="board-foot">${legend(turn)}</div></section>`;
}
function scale(label,n,symbol){
 return `<div class="factor"><span class="factor-name"><span aria-hidden="true">${symbol}</span> ${label}</span><span class="dots" aria-label="${n} / 5">${Array.from({length:5},(_,i)=>'<i class="'+(i<n?'lit':'')+'"></i>').join('')}</span><strong>${n}<small>/5</small></strong></div>`;
}
function inspector(t,pop){
 const {kind,landform}=cells[selected];
 const d=details(selected,t-1);
 const town=settlementStyle(selected,t-1,pop[selected]);
 const budget=grant(t);
 const remaining=budget-sum(allocation);
 const waiting=state.waitingForConfirm;
 return `<section class="card inspect">
  <div class="site-head"><div class="site-icon color-${kind===landform?kind:landform+kind}" aria-hidden="true">${icon[landform]}</div>
   <div><div class="site-meta">${coord(selected)} · ${d.climate}${nameAt(selected)===d.land?'':' · '+d.land}</div><h2 id="map-panel-title">${nameAt(selected)}</h2></div>
   ${panelClose()}
  </div>
  ${town?`<div class="town-preview town-${town.tone}"><span aria-hidden="true" class="town-art" style="--sprite-x:${town.sprite%4/3*100}%;--sprite-y:${Math.floor(town.sprite/4)*50}%"></span><div><strong>${town.title}</strong><span>정착 인구 ${number(pop[selected])}명</span></div></div>`:''}
  ${t-1>=HARBOR_TURN&&hasHarbor(selected)?`<div class="site-facility"><span aria-hidden="true">⚓</span> ${t-1>=CONTAINER_TURN?'컨테이너 항만':'항구'} 운영 중
   ${isLowCoast(selected)?`<span class="${t-1>=COASTAL_RISK_TURN?'risk-high':''}">${t-1>=COASTAL_RISK_TURN?'만조 침수 위험':'저지대 해안'}</span>`:''}</div>`:''}
  ${t-1>=RAIL_TURN&&hasRailStation(selected)?'<div class="site-facility"><span aria-hidden="true">🚉</span> 기차역 운영 중</div>':''}
  <div class="factors">${scale('물',d.water,'💧')}${scale('교통',d.transit,'↔')}${scale('일자리',d.jobs,'▣')}
     <div class="factor resource"><span class="factor-name">◆ &nbsp;자원</span><strong>${d.resource}</strong></div>
  </div>
  <div class="allocation">
    <div class="allocation-top"><div><h3>이주민 배치</h3><p>이 칸에 <strong>${allocation[selected]}명</strong> 배치 · 현재 ${number(pop[selected])}명 정착</p></div><div class="remaining"><strong>${remaining}</strong><small>명 남음</small></div></div>
    <progress value="${sum(allocation)}" max="${budget}" aria-label="배치 진행"></progress>
    <div class="steppers">${btn('−10','amount:-10','button secondary',!waiting&&allocation[selected]?'':'disabled')}${btn('+10','amount:10','button secondary',!waiting&&remaining?'':'disabled')}${btn('+20','amount:20','button secondary',!waiting&&remaining?'':'disabled')}${btn('전부 배치','all','button secondary',!waiting&&remaining?'':'disabled')}</div>
    ${needsPlacementNote(t)&&remaining<budget?placementForm():''}
  </div>
 </section>`;
}
function submitButton(t){
 const me=state.players.find(player=>player.id===state.me.id);
 const submitted=me?.ready&&allocation.every((n,i)=>n===(state.me.draft?.[i]??0));
 const waiting=state.waitingForConfirm;
 const remaining=grant(t)-sum(allocation);
 const readyLabel=needsPlacementNote(t)&&!placementNote(placementDraft,allocation)?'근거 입력':solo?'턴 확정':me?.ready?'수정 제출':'배치 제출';
 return btn(waiting?'확인 대기':submitted?'✓ 제출 완료':remaining?remaining+'명 배치 남음':readyLabel,'submit','button primary map-submit',remaining||submitted||waiting?'disabled':'');
}
function panelClose(){
 return btn('×','panel-close','close map-close','aria-label="지도 창 닫기"');
}
function timeline(t){
 const chapter=Math.floor(t/4);
 return '<div class="timeline" aria-label="시대 진행">'+chapters.map((label,i)=>`<div class="era ${i<chapter?'past':i===chapter?'current':''}" ${i===chapter?'aria-current="step"':''}><span>${i<chapter?'✓':i+1}</span><b>${label}</b></div>`).join('')+'</div>';
}
function turnClock(){
 if(state.waitingForConfirm)return `<div class="turn-clock clock-wait"><small>사건 확인</small><strong>${state.confirmed}/${state.players.length}팀</strong></div>`;
 return state.deadline?`<div class="turn-clock"><small>남은 시간</small><time id="turn-clock" aria-label="이번 턴 남은 시간"></time></div>`:'';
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
 const decision=me.lastPlacementNote;
 if(decision)site=decision.tile;
 const old=me.history[t-1]??empty();
 const after=me.history[t]??me.pop;
 const before=old[site]+me.lastPlacement[site];
 const local=after[site]-before;
 const net=sum(after)-sum(old)-sum(me.lastPlacement);
 const coastalBefore=cells.reduce((total,cell,i)=>total+(isLowCoast(i)?old[i]+me.lastPlacement[i]:0),0);
 const coastalAfter=cells.reduce((total,cell,i)=>total+(isLowCoast(i)?after[i]:0),0);
 return `<div class="event-impact"><div><span>배치 뒤 전체 인구 변화</span><strong class="${net<0?'loss':''}">${signedPopulation(net)}</strong></div>
 ${t===SEA_LEVEL_TURN&&coastalBefore?`<div><span>저지대 해안 인구 ${number(coastalBefore)}명에서</span><strong class="${coastalAfter<coastalBefore?'loss':''}">${number(coastalAfter)}명</strong></div>`:''}
 <div><span>${coord(site)} ${nameAt(site)} ${number(before)}명에서</span><strong class="${local<0?'loss':''}">${number(after[site])}명</strong></div></div>
 ${decision?`<section class="placement-review" aria-label="내 배치 근거와 예측">
   <h3>내 배치 근거 · ${placementFactors[decision.factor]}</h3>
   <p>${esc(decision.explanation)}</p>
   <div><span>예상 ${populationPredictions[decision.prediction]}</span><strong>실제 ${signedPopulation(local)}</strong></div>
 </section>`:''}`;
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
 return `<dl class="round-event-change">${row('나라 전체',change.total)}${change.placed===null?'':row('배치한 곳',change.placed)}</dl>`;
}
function eventCard(t){
 const events=turnEvents(t);
 const changes=eventChanges(t);
 return `<div class="round-scroll" tabindex="0" role="region" aria-label="사건과 인구 변화"><header class="round-head">
  <div class="round-category">${t+1}턴 결과 <span>${yearLabel(t)}</span></div>
  <h2 id="round-result-title">${phases[t][0]}</h2></header>
  <ol class="round-events ${changes?'with-changes':''}" aria-label="이번 턴의 사건">${events.map(({title,icon,description},i)=>`<li>
   <span class="round-event-icon" aria-hidden="true">${icon}</span><div><h3>${title}</h3><p>${description}</p></div>
   ${changes?eventChangeBadge(changes.individual[i]):''}
  </li>`).join('')}</ol>
  ${changes?`<p class="round-change-note">나라 전체의 기본 변화 ${signedPopulation(changes.basic)}에 사건을 위에서부터 하나씩 반영했어요.</p>`:''}
  ${eventImpact(t,eventSites[t])}
  </div><footer class="round-footer"><p class="round-error" role="alert"></p>
  ${btn('확인','event-confirm','button primary full round-confirm')}</footer>`;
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
 if(roundDialog.dataset.turn!==String(t)){
  roundDialog.innerHTML=eventCard(t);
  roundDialog.dataset.turn=t;
 }
 if(!roundDialog.open){
  if(modal.open)modal.close();
  clearNotice();
  openDialog(roundDialog);
  roundDialog.querySelector('button')?.focus({preventScroll:true});
 }
}
function fullMode(){return Boolean(document.fullscreenElement)}
const fullscreenButton=()=>btn(fullMode()?'전체화면 끄기':'전체화면','fullscreen','hud-fullscreen','aria-pressed="'+fullMode()+'"');
async function enterFullscreen(showFeedback=false){
 try{await document.documentElement.requestFullscreen()}catch{
  if(showFeedback)note('이 브라우저에서는 페이지 안의 최대 화면으로 플레이해요.');
 }
}
async function toggleFullscreen(){
 if(document.fullscreenElement){await document.exitFullscreen();return}
 await enterFullscreen(true);
}
function gameplay(){
 const t=state.turn;
 const host=state.host;
 const pop=state.me?.pop??empty();
 const recent=state.me?.history.at(-2);
 const diff=sum(pop)-sum(recent??empty());
 const ready=state.players.filter(p=>p.ready).length;
 const country=state.players.find(player=>player.id===state.me?.id)?.name;
 const stats=host
  ?`<span class="headline-stat"><small>제출 완료</small><strong>${ready}/${state.players.length}<small>팀</small></strong></span>`
  :`<div class="headline-stat" role="group" aria-label="정착 인구"><small class="stat-country" title="${esc(country??'내 나라')}">${esc(country??'내 나라')}</small><strong>${number(sum(pop))}<small>명</small></strong>${t>0?'<span class="difference '+(diff<0?'decline':'')+'">'+(diff>=0?'+':'')+number(diff)+'</span>':''}</div>`;
 return `<section class="immersion" aria-label="아르카 대륙 게임 화면"><div class="map-workspace">
  <header class="map-head">
   <div class="map-title"><h1>아르카 대륙</h1><div class="turn-kicker"><span>${t+1}/${ROUND_COUNT}턴</span><span class="map-year" title="아르카 대륙의 가상 연대">${yearLabel(t)}</span></div></div>
   <div class="play-stats">${turnClock()}${stats}${fullscreenButton()}</div>
   <progress class="turn-track" value="${t+1}" max="${ROUND_COUNT}" aria-label="시대 진행"></progress>
  </header>
  <div class="map-tools">${mapControls(!host)}</div>
  <div class="map-viewport">${mapSurface(t-1,pop,allocation,!host)}</div>
  ${solo?'':liveRanking()}
  ${mapPanel?mapWindow(t,pop):mobilePlanning(t,host)}
  <footer class="map-dock">
   <div class="map-turn"><span>${host?'교실 진행':'이주민 '+sum(allocation)+' / '+grant(t)+'명'}</span><small>${!host&&needsPlacementNote(t)?'배치 근거를 쓰는 턴':'턴 마감 후 사건 '+turnEvents(t).length+'개 공개'}</small></div>
   <div class="map-actions">
    ${mapPanelButton(host?'턴 진행':'지역·배치',host?'host':'inspect')}
    ${lastEvent()>=0?btn('지난 사건','event-open','map-action'):''}
    ${mapPanelButton('지도 정보','legend')}
    ${mapPanelButton('메뉴','menu')}
   </div>
   ${host?(state.waitingForConfirm?btn('배치 시작','open-planning','button primary map-submit'):btn(t===ROUND_COUNT-1?'결과 보기':'턴 넘기기','advance','button primary map-submit')):submitButton(t)}
  </footer>
 </div><div id="game-overlays"></div></section>`;
}
function mobilePlanning(t,host){
 const ready=state.waitingForConfirm||state.needsConfirm;
 const title=host?'교실 진행':ready?'사건 확인을 기다려요':'어디에 정착할까요?';
 const description=host?'학생들의 제출 현황을 보고 턴을 진행하세요.':ready?'모두 확인하면 배치를 시작할 수 있어요.':'지도에서 지역을 눌러 자연환경과 인문환경을 비교해요.';
 return `<section class="map-planning" aria-label="이번 턴 안내">
  <div class="planning-copy"><div class="turn-kicker">${chapterAt(t)}</div><h2>${title}</h2><p>${description}</p></div>
  ${host?'':`<div class="planning-budget"><span>이주민 배치</span><strong>${sum(allocation)} / ${grant(t)}명</strong><progress value="${sum(allocation)}" max="${grant(t)}" aria-label="이주민 배치 진행"></progress></div>`}
  ${host||ready?'':`<button type="button" class="planning-region" data-do="panel:inspect"><span><small>선택한 지역</small><strong>${coord(selected)} ${nameAt(selected)}</strong></span><span>지역 살펴보기</span></button>`}
 </section>`;
}
function mapPanelButton(label,id){
 return btn(label,'panel:'+id,'map-action'+(mapPanel===id?' on':''),'aria-expanded="'+(mapPanel===id)+'"');
}
function mapWindow(t,pop){
 const title={host:'턴 진행',rank:'인구 순위',legend:'지도 정보',menu:'게임 메뉴'}[mapPanel];
 const content={
  host:()=>`<p>${state.waitingForConfirm?'학생들이 지난 사건을 읽고 있어요. 모두 확인하면 타이머가 시작돼요.':'전원이 제출하거나 시간이 끝나면 자동으로 진행돼요.'}</p>`,
  rank,
  legend:()=>`<div class="map-key">${legend(t-1)}</div>${timeline(t)}`,
  menu:()=>`<div class="map-menu-actions">${btn('게임 방법','guide','map-action')}${btn('첫 화면으로','home','map-action')}</div>`
 };
 return `<aside class="map-window ${mapPanel==='inspect'?'tile-window':''}" ${mapPanel==='inspect'?'data-anchor="'+selected+'"':''} aria-labelledby="map-panel-title">${mapPanel==='inspect'
  ?inspector(t,pop)
  :`<section class="card map-window-body"><header><h2 id="map-panel-title">${title}</h2>${panelClose()}</header>${content[mapPanel]()}</section>`}</aside>`;
}
function positionInspector(){
 const panel=app.querySelector('.tile-window');
 if(!panel)return;
 if(compactMap.matches){
  for(const property of ['top','left','max-height'])panel.style.removeProperty(property);
  return;
 }
 const workspace=panel.parentElement;
 const tile=workspace.querySelector('[data-cell="'+panel.dataset.anchor+'"]').getBoundingClientRect();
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
 return `<header class="playhead result-head"><div><div class="turn-kicker">탐험 결과${country?' · '+esc(country):''}</div><h1>사람들은 어디에 모였을까?</h1></div><div class="play-stats">${lastEvent()>=0?btn('마지막 사건','event-open','button secondary'):''}${fullMode()?fullscreenButton():''}</div></header>
 ${m?`<section class="result-metrics" aria-label="탐험 결과 요약"><div><span>첫 턴 정착 인구</span><strong>${number(sum(m.history[0]??empty()))}<small>명</small></strong></div><div><span>최종 정착 인구</span><strong>${number(sum(m.pop))}<small>명</small></strong></div><div><span>${solo?'진행한 턴':'최종 순위'}</span><strong>${solo?m.history.length:state.players.findIndex(player=>player.id===m.id)+1}<small>${solo?'턴':'위'}</small></strong></div></section>`:''}
 ${m?`<div class="result-grid"><div>
   ${board(shown,m.history[shown]??empty(),empty(),false,'내 지도 · '+yearLabel(shown))}
   <section class="card slider"><div class="slider-head"><label for="review"><strong>${phases[shown][0]}</strong><span>${shown+1}턴 · ${yearLabel(shown)}</span></label><div>${btn('처음','review:first','button secondary',shown===0?'disabled':'')}${btn('마지막','review:last','button secondary',shown===last?'disabled':'')}</div></div>
   <input id="review" type="range" min="0" max="${last}" value="${shown}" aria-label="시대별 지도 보기" aria-valuetext="${shown+1}턴 ${yearLabel(shown)}"></section></div>
   <div class="result-side">
     <section class="card real-map"><div class="board-top"><h2>세계 인구 밀도</h2></div>
     <img class="actual" alt="세계 인구 밀도 지도. 동아시아와 남아시아 등에 인구가 밀집해 있어요." src="/world-density.png" width="1260" height="507">
     <div class="map-source"><span>2020년 · 색이 진할수록 ㎢당 인구가 많아요.</span><a target="_blank" rel="noopener" href="${esc(worldSource)}">NASA 원본</a></div></section>
     <section class="card reflection"><h2>탐험 기록</h2><label class="field">처음과 마지막에 사람이 모인 곳은 어떻게 달랐나요? 실제 지도에서도 비슷한 곳을 찾아 이유를 적어 보세요.<textarea id="reflection" rows="3" placeholder="처음에는 …에, 마지막에는 …에 사람이 많이 살았어요.">${esc(reflection)}</textarea></label></section>
   </div>
 </div>`:''}
 ${solo?'':'<section class="card ranking"><h2>최종 인구 순위</h2>'+rank()+'</section>'}`;
}
function render(){
 const previous=document.activeElement;
 const placementField=previous?.form?.id==='placement-note'?previous.name:null;
 const caret=placementField&&typeof previous.selectionStart==='number'?[previous.selectionStart,previous.selectionEnd]:null;
 const oldPanel=app.querySelector('.tile-window');
 const oldPanelScroll=oldPanel?.scrollTop??0;
 statusLabel.textContent=solo?'혼자 연습 중':state?'교실 '+state.code:'6학년 사회';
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
 else if(placementField){
  const control=app.querySelector('#placement-note [name="'+placementField+'"]');
  control?.focus({preventScroll:true});
  if(caret)control?.setSelectionRange(...caret);
 }
}
function dialog(title,body){
 modal.innerHTML='<div class="dialog-top"><h2 id="dialog-title">'+title+'</h2>'+btn('×','close','close','aria-label="닫기"')+'</div>'+body;
 modal.setAttribute('aria-labelledby','dialog-title');
 if(!modal.open)openDialog(modal);
}
function playerRules(){
 return `<ol class="instructions">
  <li><strong>고르기</strong><span>지도를 눌러 자연환경(지형·물)과 인문환경(교통·일자리)을 비교하세요.</span></li>
  <li><strong>배치하기</strong><span>첫 턴 100명, 이후 매 턴 40명을 나눠 배치해요. 1·10·24턴에는 이유와 인구 예측도 적어요.</span></li>
  <li><strong>결과 보기</strong><span>사건이 열린 뒤 실제 인구 변화를 확인해요. 24턴 뒤 정착 인구가 가장 많은 나라가 1위예요.</span></li>
 </ol>`;
}
function askPlayer(practice=false){
 dialog('새 대륙으로, 왕이시여',`<div class="player-brief">
  <p><strong>당신은 한 나라의 왕입니다.</strong> 바다 건너 아르카 대륙이 발견되자 여러 나라가 정착지를 찾아 나섰어요. 우리 나라 국민을 어디로 이주시킬까요?</p>
 </div>
 <form id="${practice?'start-solo':'join'}" class="join-form">
  ${practice?'':`<label class="field">방 코드<input name="room" value="${roomParam}" maxlength="6" required autocapitalize="characters" autocomplete="off" placeholder="6자리 코드"></label>`}
  <label class="field">우리 나라 이름은<input name="name" maxlength="14" required autocomplete="off" placeholder="예: 푸른강 왕국"></label>
  <section class="player-rules"><h3>게임 방법</h3>${playerRules()}</section>
  <p class="form-error" id="join-error" role="alert"></p><button class="button primary full" type="submit">${practice?'개척 시작':'교실 방 입장'}</button>
 </form>`);
 modal.querySelector(practice||roomParam?'[name="name"]':'[name="room"]')?.focus();
}
function askCreate(){
 dialog('교실 방 열기',`<form id="create-room" class="join-form">
 <fieldset class="time-options"><legend>한 턴 제한 시간</legend>
 ${TURN_SECONDS.map(seconds=>`<label><input type="radio" name="turnSeconds" value="${seconds}" ${seconds===DEFAULT_TURN_SECONDS?'checked':''}><span>${seconds/60}분</span></label>`).join('')}
 </fieldset>
 <p class="room-explain">전원 제출 또는 시간 종료 시 자동 진행돼요. 교사는 먼저 넘길 수 있어요.</p>
 <p class="form-error" id="join-error" role="alert"></p><button class="button primary full" type="submit">방 만들기</button></form>`);
}
function guide(){
 dialog('게임 방법',playerRules()+'<p>교실에서는 모든 나라가 제출하거나 제한 시간이 끝나면 턴이 넘어가요.</p>');
}
function clearNotice(){
 clearTimeout(noticeTimer);
 noticeLabel.textContent='';
}
function placementFacts(index){
 const d=details(index,state.turn-1);
 return `<div><strong>자연환경</strong><span>${d.land} · 물 ${d.water}/5</span></div>
 <div><strong>인문환경</strong><span>교통 ${d.transit}/5 · 일자리 ${d.jobs}/5</span></div>
 <p class="placement-baseline">비교 기준 · 배치 직후 ${number(state.me.pop[index]+allocation[index])}명</p>`;
}
function placementForm(){
 const sites=allocation.flatMap((n,i)=>n>0?[i]:[]);
 const existing=sites.includes(placementDraft?.tile)?placementDraft:null;
 const tile=existing?.tile??(sites.includes(selected)?selected:sites[0]);
 const options=(choices,chosen)=>Object.entries(choices).map(([key,label])=>`<option value="${key}" ${key===chosen?'selected':''}>${label}</option>`).join('');
 return `<form id="placement-note" class="placement-form">
  <h3>배치 근거와 예측</h3>
  <label class="field">근거를 적을 타일<select name="tile">${sites.map(i=>`<option value="${i}" ${i===tile?'selected':''}>${coord(i)} ${nameAt(i)} · ${allocation[i]}명 배치</option>`).join('')}</select></label>
  <div id="placement-facts" class="placement-facts">${placementFacts(tile)}</div>
  <div class="placement-fields">
   <label class="field">어떤 조건을 봤나요?<select name="factor" required><option value="">조건 선택</option>
    <optgroup label="자연환경">${options({land:placementFactors.land,water:placementFactors.water},existing?.factor)}</optgroup>
    <optgroup label="인문환경">${options({transit:placementFactors.transit,jobs:placementFactors.jobs},existing?.factor)}</optgroup>
   </select></label>
   <label class="field">턴 마감 뒤 인구 예상<select name="prediction" required><option value="">변화 선택</option>${options(populationPredictions,existing?.prediction)}</select></label>
  </div>
  <label class="field">왜 그렇게 예상했나요?<input name="explanation" value="${esc(existing?.explanation??'')}" minlength="5" maxlength="100" required autocomplete="off" placeholder="예를 들어 물이 많아 농사짓기 쉬울 것 같아요."></label>
 </form>`;
}
function focusPlacementNote(){
 if(!app.querySelector('#placement-note')){
  mapPanel='inspect';
  render();
 }
 const form=app.querySelector('#placement-note');
 if(!form)return;
 form.scrollIntoView({block:'nearest'});
 const required=Array.from(form.elements).find(control=>control.required&&!control.checkValidity());
 (required??form.elements.explanation).focus({preventScroll:true});
}
function readPlacementDraft(form){
 const data=new FormData(form);
 placementDraft={tile:Number(data.get('tile')),factor:data.get('factor'),prediction:data.get('prediction'),explanation:data.get('explanation')};
 const submit=app.querySelector('.map-submit[data-do="submit"]');
 if(submit)submit.outerHTML=submitButton(state.turn);
}
function note(message){
 clearNotice();
 noticeLabel.textContent=message;
 noticeTimer=setTimeout(clearNotice,3500);
}
async function api(path,body,key=session?.key){
 const headers={...(body?{'Content-Type':'application/json'}:{}),...(key?{Authorization:'Bearer '+key}:{})};
 const res=await fetch('/api/'+path,{method:body?'POST':'GET',headers,body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(7000)});
 const serverTime=res.headers.get('X-Atlas-Time');
 if(serverTime)clockOffset=Number(serverTime)-Date.now();
 const data=await res.json();
 if(!res.ok)throw Object.assign(new Error(data.error),{status:res.status});
 return data;
}
function apply(next){
 const previous=state;
 const changed=previous?.turn!==next.turn;
 if(changed){
  allocation=next.me?.draft?.slice()??empty();
  placementDraft=next.me?.placementNote??null;
  mapPanel=null;
  eventOpen=Boolean(next.needsConfirm);
  delete roundDialog.dataset.turn;
  if(forceTurn!==null){
   forceTurn=null;
   if(modal.open)modal.close();
  }
 }
 if(JSON.stringify(state)===JSON.stringify(next))return;
 state=next;render();
 if(changed){
  window.scrollTo({top:0});
  if(previous?.turn>=0&&!solo&&next.lastAdvance&&!eventOpen){
   const reasons={all:'전원 제출 완료',timeout:'제한 시간 종료',teacher:'교사 진행'};
   note(reasons[next.lastAdvance.reason]+' · '+(next.turn===ROUND_COUNT?'탐험을 마쳤어요.':'다음 턴이 열렸어요.'));
  }
 }
}
function enter(data){
 session={key:data.key,code:data.state.code};
 try{sessionStorage.setItem('atlas:'+session.code,JSON.stringify(session))}catch{}
 history.replaceState(null,'','/?room='+session.code);
 if(modal.open)modal.close();
 apply(data.state);
}
function startSolo(name){
 solo=true;session=null;selected=22;mapMode='terrain';mapPanel=null;showGrid=false;review=ROUND_COUNT-1;reflection='';
 apply({code:'연습',turn:0,host:false,me:{id:1,pop:empty(),history:[]},players:[{id:1,name,score:0,ready:false}]});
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
  if(state.turn===turn)note('제출했어요. 전원이 제출하거나 시간이 끝나면 진행돼요.');
 }
}
async function confirmEvent(){
 eventOpen=false;
 if(state.needsConfirm){
  if(solo)apply({...state,needsConfirm:false});
  else{
   try{apply((await api(session.code+'/confirm',{turn:state.turn,eventTurn:lastEvent()})).state)}
   catch(error){eventOpen=true;roundDialog.querySelector('.round-error').textContent=error.message}
  }
 }else render();
}
async function advance(force=false){
 const turn=state.turn;
 if(force&&turn!==forceTurn)return;
 if(!force&&turn>=0&&state.players.some(p=>!p.ready)){
  forceTurn=turn;
  dialog('지금 턴을 넘길까요?','<p>지금 진행하면 제출하지 않은 배치는 반영되지 않아요.</p>'+btn('기다리기','close','button secondary')+btn('지금 넘기기','force','button primary'));
  return;
 }
 const result=await api(session.code+'/advance',{turn});
 if(modal.open)modal.close();
 apply(result.state);
}
async function copyInvite(){
 try{await navigator.clipboard.writeText(inviteURL());note('입장 링크를 복사했어요.')}
 catch{
  const input=document.querySelector('#invite');input.focus();input.select();
  const copied=document.execCommand('copy');note(copied?'입장 링크를 복사했어요.':'선택된 입장 링크를 복사해 주세요.');
 }
}
app.addEventListener('input',event=>{
 if(event.target.id==='reflection')reflection=event.target.value;
 if(event.target.form?.id==='placement-note')readPlacementDraft(event.target.form);
});
app.addEventListener('change',event=>{
 if(event.target.id==='review'){review=Number(event.target.value);render()}
 const picker=event.target;
 if(picker.name==='tile'&&picker.form?.id==='placement-note'){
  picker.form.querySelector('#placement-facts').innerHTML=placementFacts(Number(picker.value));
 }
});
app.addEventListener('submit',event=>{
 if(event.target.id!=='placement-note')return;
 event.preventDefault();
 app.querySelector('.map-submit[data-do="submit"]')?.click();
});
modal.addEventListener('submit',async event=>{
 if(!['join','create-room','start-solo'].includes(event.target.id))return;
 event.preventDefault();
 if(pending)return;
 pending=true;
 const form=event.target, data=new FormData(form), feedback=form.querySelector('#join-error');
 try{
  if(form.id==='create-room'){
   enter(await api('create',{turnSeconds:Number(data.get('turnSeconds'))},null));
   return;
  }
  const name=String(data.get('name')).trim();
  if(!name||name.length>14||/[<>]/.test(name))throw new Error('나라 이름을 1~14자로 입력해 주세요.');
  if(form.id==='start-solo'){
   modal.close();
   startSolo(name);
   await enterFullscreen();
   return;
  }
  const code=String(data.get('room')).trim().toUpperCase();
  if(!/^[A-Z2-9]{6}$/.test(code))throw new Error('6자리 방 코드를 확인해 주세요.');
  enter(await api(code+'/join',{name},null));
 }catch(error){feedback.textContent=error.message}finally{pending=false}
});
modal.addEventListener('close',()=>{
 if(modal.open)return;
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
 pending=true;
 try{
  if(action==='solo')askPlayer(true);
  else if(action==='guide')guide();
  else if(action==='join')askPlayer();
  else if(action==='close')modal.close();
  else if(action==='create')askCreate();
  else if(action==='copy')await copyInvite();
  else if(action==='home'&&state){
   if(state.turn>=0&&state.turn<ROUND_COUNT)dialog('첫 화면으로 돌아갈까요?',btn('계속하기','close','button secondary')+btn('첫 화면으로','leave','button primary'));
   else goHome();
  }else if(action==='leave')goHome();
  else if(action==='fullscreen')await toggleFullscreen();
  else if(action==='panel'){
   if(mapPanel===arg)closeMapPanel();
   else{mapPanel=arg;render();focusMapPanel()}
  }
  else if(action==='panel-close')closeMapPanel();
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
   if(left>0&&sum(allocation)===grant(state.turn))app.querySelector('#placement-note')?.scrollIntoView({block:'nearest'});
  }else if(action==='submit'){
   if(state.needsConfirm||state.waitingForConfirm||sum(allocation)!==grant(state.turn))return;
   const decision=needsPlacementNote(state.turn)?placementNote(placementDraft,allocation):null;
   if(needsPlacementNote(state.turn)&&!decision)focusPlacementNote();
   else await submitPlacement(decision);
  }else if(action==='advance')await advance();
  else if(action==='force')await advance(true);
 }catch(error){note(error.message)}finally{pending=false}
});
function goHome(){
 if(modal.open)modal.close();
 if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});
 if(!standalone){location.href='/';return}
 eventOpen=false;mapPanel=null;solo=false;state=null;render();window.scrollTo({top:0});
}
async function refresh(){
 if(!session||solo||pending||polling)return;
 polling=true;
 const active=session, current=state;
 try{
  const next=await api(active.code,undefined,active.key);
  if(session===active&&state===current&&!pending)apply(next);
 }catch(error){
  if(session===active&&(error.status===404||error.status===403)){session=null;state=null;render();note(error.message)}
 }finally{polling=false}
}
render();
if(!standalone){
 if(roomParam&&!session)askPlayer();
 await refresh();
 setInterval(refresh,1500);
 setInterval(paintClock,250);
}

