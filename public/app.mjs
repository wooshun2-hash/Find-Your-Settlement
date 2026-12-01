
import {phases,chapters,ROUND_COUNT,TURN_SECONDS,DEFAULT_TURN_SECONDS,HARBOR_TURN,CONTAINER_TURN,RAIL_TURN,HIGH_SPEED_TURN,terrain,cells,empty,grant,details,sum,resolve,roadDevelopment,settlementStyle} from '/rules.mjs';
import {hasHarbor,paintMaps,settlementPoint} from '/cartography.mjs';

const app=document.querySelector('#app');
const modal=document.querySelector('#modal');
const roundDialog=document.querySelector('#round-result');
const statusLabel=document.querySelector('#status');
const standalone=document.body.hasAttribute('data-practice');
const roomParam=(new URLSearchParams(location.search).get('room')||'').toUpperCase().replace(/[^A-Z2-9]/g,'').slice(0,6);

function readSession(code){
 try{return JSON.parse(sessionStorage.getItem('atlas:'+code))}catch{return null}
}

let session=roomParam?readSession(roomParam):null;
let state=null, allocation=empty(), selected=22, solo=false, pending=false, polling=false;
let mapMode='terrain', showGrid=false, compare='world', review=ROUND_COUNT-1, reflection='', noticeTimer;
let clockOffset=0, forceTurn=null;
let eventOpen=false;
let mapPanel=null;

const number=n=>n.toLocaleString('ko-KR');
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const coord=i=>String.fromCharCode(65+cells[i].x)+(cells[i].y+1);
const icon={M:'⛰️',F:'🌾',H:'🌲',R:'💧',C:'⚓',D:'☀️'};
const names={22:'푸른강 상류',23:'물굽이 들판',31:'푸른강 중류',40:'푸른강 하류',25:'동쪽 항구',28:'서쪽 포구',43:'햇살 사막',42:'모래 언덕',4:'흰봉우리'};
const nameAt=i=>names[i]||terrain[cells[i].kind][0];
const btn=(name,action,classes='button',more='')=>'<button type="button" class="'+classes+'" data-do="'+action+'" '+more+'>'+name+'</button>';
const inviteURL=()=>location.origin+'/?room='+state.code;
const eventSites=[22,21,31,22,25,42,40,30,25,4,4,22,30,42,40,25,23,22,44,22,38,43,52,57];

function intro(){
 const action=standalone
   ?btn('혼자 연습하기','solo','button primary hero-action')
   :btn('교실 방 열기','create','button primary hero-action')+btn('학생 입장','join','button glass hero-action');
 return `<section class="hero">
   <div class="hero-content">
     <div class="hero-kicker"><span>✦</span> 6학년 사회 · 인구 분포</div>
     <h1>정착지를<br><em>찾아라!</em></h1>
     <p>이주민 100명과 아르카 대륙에 도착했어요.<br>어디에 살면 우리 마을이 가장 크게 자랄까요?</p>
     <div class="hero-actions">${action}</div>
     ${standalone?'':btn('혼자 연습하기','solo','hero-practice')}
   </div>
 </section>
 <section class="intro-steps" aria-label="게임 진행">
  <article><span class="step-icon mint" aria-hidden="true">🧭</span><div><h2>살 곳 고르기</h2><p>지형과 물을 살펴 이주민을 배치해요.</p></div></article>
  <article><span class="step-icon peach" aria-hidden="true">⛵</span><div><h2>시대의 변화 보기</h2><p>${ROUND_COUNT}턴 동안 일어난 사건이 마을의 인구를 바꿔요.</p></div></article>
  <article><span class="step-icon blue" aria-hidden="true">🌏</span><div><h2>실제 지도와 비교하기</h2><p>세계와 한국의 인구 분포를 살펴봐요.</p></div></article>
 </section>`;
}
function rank(){
 if(!state.players.length)return '<p class="empty-list">아직 입장한 탐험대가 없어요.</p>';
 return '<ol class="rank">'+state.players.map((p,i)=>`<li>
 <b class="place ${i===0?'first':''}">${i+1}</b>
 <span class="r-name">${esc(p.name)}${state.me?.id===p.id?' <small>나</small>':''}</span>
 ${state.turn>=0&&state.turn<phases.length?'<small class="ready '+(p.ready?'ok':'')+'">'+(p.ready?'제출 완료':'탐험 중')+'</small>':''}
 <strong>${number(p.score)}<small>명</small></strong></li>`).join('')+'</ol>';
}
function waiting(){
 return `<div class="waiting">
   <section class="card invite">
     <div class="invite-icon" aria-hidden="true">🧭</div>
     <h1>${state.host?'교실 방이 열렸어요':'탐험 준비 완료!'}</h1>
     <p>${state.host?'학생들에게 입장 링크나 방 코드를 알려 주세요.':'선생님이 시작하면 아르카 대륙으로 떠나요.'}</p>
     <div class="invite-code"><span>방 코드</span><strong>${state.code}</strong><small>한 턴 ${state.turnSeconds/60}분</small></div>
     ${state.host?`<label class="field">학생 입장 링크<input id="invite" readonly value="${esc(inviteURL())}"></label>
     <div class="invite-actions">${btn('링크 복사','copy','button secondary')}${btn('탐험 시작','advance','button primary',state.players.length?'':'disabled')}</div>`:''}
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
 const tiles=cells.map(({kind},i)=>{
   if(kind==='O')return '<div class="water-tile" aria-hidden="true"></div>';
   const active=interactive&&i===selected;
   const point=pop[i]?settlementPoint(i):null;
   const position=point?'style="--settlement-x:'+point[0]+'%;--settlement-y:'+point[1]+'%;"':'';
   const counts=(pop[i]?'<b class="pop '+(point?'map-pin':'')+'" '+position+'>'+number(pop[i])+'</b>':'')
       +(draft[i]?'<b class="planned">+'+draft[i]+'</b>':'');
   const appearance=settlementStyle(i,turn,pop[i]);
   const label=coord(i)+' '+nameAt(i)+', 인구 '+pop[i]+'명'+(appearance?', '+appearance.title:'')
       +(turn>=HARBOR_TURN&&hasHarbor(i)?', 항구 있음':'')+(draft[i]?', 새로 배치 '+draft[i]+'명':'');
   return interactive
     ?`<button type="button" class="tile ${active?'selected':''}" data-cell="${i}" title="${esc(label)}" aria-label="${esc(label)}" aria-pressed="${active}"><span class="coord" aria-hidden="true">${coord(i)}</span>${counts}</button>`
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
 const d=details(selected,t-1);
 const town=settlementStyle(selected,t-1,pop[selected]);
 const remaining=grant(t)-sum(allocation);
 const waiting=state.waitingForConfirm;
 return `<section class="card inspect">
  <div class="site-head"><div class="site-icon color-${cells[selected].kind}" aria-hidden="true">${icon[cells[selected].kind]}</div>
   <div><div class="site-meta">${coord(selected)} · ${d.climate}${nameAt(selected)===d.land?'':' · '+d.land}</div><h2 id="map-panel-title">${nameAt(selected)}</h2></div>
   ${panelClose()}
  </div>
  ${town?`<div class="town-preview town-${town.tone}"><span aria-hidden="true" class="town-art" style="--sprite-x:${town.sprite%4/3*100}%;--sprite-y:${Math.floor(town.sprite/4)*100}%"></span><div><strong>${town.title}</strong><span>정착 인구 ${number(pop[selected])}명</span></div></div>`:''}
  ${t-1>=HARBOR_TURN&&hasHarbor(selected)?`<div class="site-facility"><span aria-hidden="true">⚓</span> ${t-1>=CONTAINER_TURN?'컨테이너 항만':'항구'} 운영 중</div>`:''}
  <div class="factors">${scale('물',d.water,'💧')}${scale('교통',d.transit,'↔')}${scale('일자리',d.jobs,'▣')}
     <div class="factor resource"><span class="factor-name">◆ &nbsp;자원</span><strong>${d.resource}</strong></div>
  </div>
  <div class="allocation">
  ${grant(t)?`
    <div class="allocation-top"><div><h3>이주민 배치</h3><p>이 칸에 <strong>${allocation[selected]}명</strong> 배치 · 현재 ${number(pop[selected])}명 정착</p></div><div class="remaining"><strong>${remaining}</strong><small>명 남음</small></div></div>
    <progress value="${sum(allocation)}" max="${grant(t)}" aria-label="배치 진행"></progress>
    <div class="steppers">${btn('−10','amount:-10','button secondary',!waiting&&allocation[selected]?'':'disabled')}${btn('+10','amount:10','button secondary',!waiting&&remaining?'':'disabled')}${btn('+20','amount:20','button secondary',!waiting&&remaining?'':'disabled')}${btn('전부 배치','all','button secondary',!waiting&&remaining?'':'disabled')}</div>
  `:'<h3>이번 턴은 인구가 어떻게 달라질까요?</h3><p>준비를 마치면 어떤 일이 생겼는지 볼 수 있어요.</p>'}
  </div>
 </section>`;
}
function submitButton(t){
 const me=state.players.find(player=>player.id===state.me.id);
 const submitted=me?.ready&&allocation.every((n,i)=>n===(state.me.draft?.[i]??0));
 const waiting=state.waitingForConfirm;
 const remaining=grant(t)-sum(allocation);
 return btn(waiting?'확인 대기':submitted?'✓ 제출 완료':remaining?remaining+'명 배치 남음':solo?'턴 확정':me?.ready?'수정 제출':grant(t)?'배치 제출':'준비 완료','submit','button primary map-submit',remaining||submitted||waiting?'disabled':'');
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
 const old=me.history[t-1]??empty();
 const after=me.history[t]??me.pop;
 const before=old[site]+me.lastPlacement[site];
 const local=after[site]-before;
 const net=sum(after)-sum(old)-sum(me.lastPlacement);
 const signed=n=>(n>0?'+':'')+number(n)+'명';
 return `<div class="event-impact"><div><span>배치 뒤 전체 인구 변화</span><strong class="${net<0?'loss':''}">${signed(net)}</strong></div>
 <div><span>${nameAt(site)} ${number(before)}명에서</span><strong class="${local<0?'loss':''}">${number(after[site])}명</strong></div></div>`;
}
function eventCard(t){
 const phase=phases[t];
 const i=eventSites[t];
 const road=roadDevelopment(t);
 const updates=[
  road?.turn===t?`지도에서 새 도로를 확인해 보세요. (${road.label})`:'',
  t===HARBOR_TURN?'여러 해안에 항구와 항로가 열렸어요. 첫 배가 출항해요.':'',
  t===RAIL_TURN?'기차가 기존 길과 다른 선로 위를 달려요.':''
 ].filter(Boolean);
 return `<div class="round-category">${t+1}턴 결과 · ${phase[3]}</div>
  <span class="round-emblem" aria-hidden="true">${phase[4]}</span>
  <h2 id="round-result-title">${phase[1]}</h2>
  <p class="round-description">${phase[2]}</p>
  ${updates.length?`<p class="round-map-update">${updates.join(' ')}</p>`:''}
  ${eventImpact(t,i)}
  <p class="round-error" role="alert"></p>
  ${btn('확인','event-confirm','button primary full round-confirm')}`;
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
 const stats=host
  ?`<span class="headline-stat"><small>제출 완료</small><strong>${ready}/${state.players.length}<small>팀</small></strong></span>`
  :`<div class="headline-stat"><small>내 정착 인구</small><strong>${number(sum(pop))}<small>명</small></strong>${t>0?'<span class="difference '+(diff<0?'decline':'')+'">'+(diff>=0?'+':'')+number(diff)+'</span>':''}</div>`;
 return `<section class="immersion" aria-label="아르카 대륙 게임 화면"><div class="map-workspace">
  <div class="map-viewport">${mapSurface(t-1,pop,allocation,!host)}</div>
  <header class="map-head">
   <div class="map-title"><div class="turn-kicker">${host?'교사 · ':''}${t+1} / ${ROUND_COUNT}턴</div><h1>아르카 대륙</h1></div>
   <div class="play-stats">${turnClock()}${stats}${fullscreenButton()}</div>
  </header>
  <div class="map-tools">${mapControls(!host)}</div>
  ${mapPanel?mapWindow(t,pop):''}
  <footer class="map-dock">
   <div class="map-turn"><span>${grant(t)?'새 이주민 '+grant(t)+'명':'인구 변화 관찰'}</span><small>턴 마감 후 사건 공개</small></div>
   <div class="map-actions">
    ${mapPanelButton(host?'턴 진행':'지역·배치',host?'host':'inspect')}
    ${lastEvent()>=0?btn('지난 사건','event-open','map-action'):''}
    ${solo?'':mapPanelButton('인구 순위','rank')}
    ${mapPanelButton('지도 정보','legend')}
    ${mapPanelButton('메뉴','menu')}
   </div>
   ${host?(state.waitingForConfirm?btn('배치 시작','open-planning','button primary map-submit'):btn(t===ROUND_COUNT-1?'결과 보기':'턴 넘기기','advance','button primary map-submit')):submitButton(t)}
  </footer>
 </div><div id="game-overlays"></div></section>`;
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
 const west=mapPanel==='inspect'&&cells[selected].x>=5;
 return `<aside class="map-window ${west?'map-window-west':''}" aria-labelledby="map-panel-title">${mapPanel==='inspect'
  ?inspector(t,pop)
  :`<section class="card map-window-body"><header><h2 id="map-panel-title">${title}</h2>${panelClose()}</header>${content[mapPanel]()}</section>`}</aside>`;
}

const worldSource='https://worldview.earthdata.nasa.gov/?l=GPW_Population_Density_2020,Coastlines_15m&t=2021-03-09&v=-180,-63,180,83';
const korea='https://sgis.mods.go.kr/upload/edu/sgis_edu_teach.pdf#page=29';
function end(){
 const m=state.me;
 const last=m?m.history.length-1:0;
 const shown=Math.min(review,last);
 const actual=compare==='world'
  ?`<img class="actual" alt="세계 인구 밀도 지도. 동아시아와 남아시아 등에 인구가 밀집해 있어요." src="/world-density.png"><div class="map-source"><span>2020년 · 색이 진할수록 ㎢당 인구가 많아요.</span><a target="_blank" rel="noopener" href="${esc(worldSource)}">NASA 원본</a></div>`
  :`<img class="actual" alt="한국 인구 밀도 지도. 수도권과 일부 대도시의 인구 밀도가 높아요." src="/korea-density.png"><div class="map-source"><span>2020년 · 색이 진할수록 ㎢당 인구가 많아요.</span><a target="_blank" rel="noopener" href="${korea}">SGIS 원본</a></div>`;
 return `<div class="playhead"><div><div class="turn-kicker">탐험 결과</div><h1>사람들은 어디에 모였을까?</h1></div><div class="play-stats">${lastEvent()>=0?btn('마지막 사건','event-open','button secondary'):''}${m?'<div class="headline-stat"><small>최종 인구</small><strong>'+number(sum(m.pop))+'<small>명</small></strong></div>':''}${fullMode()?fullscreenButton():''}</div></div>
 ${m?`<div class="result-grid"><div>
   ${board(shown,m.history[shown]??empty(),empty(),false,'내 지도 · '+(last===ROUND_COUNT-1?phases[shown][0]:(shown+1)+'턴'))}
   <label class="card slider">시대별 지도 보기 · ${shown+1}턴<input id="review" type="range" min="0" max="${last}" value="${shown}"></label></div>
   <section class="card real-map"><div class="board-top"><h2>실제 인구 밀도</h2><div class="segment">
   ${btn('세계','compare:world',compare==='world'?'tab on':'tab','aria-pressed="'+(compare==='world')+'"')}${btn('대한민국','compare:korea',compare==='korea'?'tab on':'tab','aria-pressed="'+(compare==='korea')+'"')}</div></div>${actual}</section>
 </div><section class="card reflection"><h2>탐험 기록</h2><label class="field">처음과 마지막에 사람이 모인 곳은 어떻게 달랐나요? 실제 지도에서도 비슷한 곳을 찾아 이유를 적어 보세요.<textarea id="reflection" rows="3" placeholder="처음에는 …에, 마지막에는 …에 사람이 많이 살았어요.">${esc(reflection)}</textarea></label></section>`:''}
 ${solo?'':'<section class="card ranking"><h2>최종 인구 순위</h2>'+rank()+'</section>'}`;
}
function render(){
 const previous=document.activeElement;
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
 modal.innerHTML='<div class="dialog-top"><h2 id="dialog-title">'+title+'</h2>'+btn('×','close','close','aria-label="닫기"')+'</div>'+body;
 modal.setAttribute('aria-labelledby','dialog-title');
 if(!modal.open)openDialog(modal);
}
function askJoin(){
 dialog('교실 방 입장',`<form id="join" class="join-form">
 <label class="field">방 코드<input name="room" value="${roomParam}" maxlength="6" required autocapitalize="characters" autocomplete="off" placeholder="6자리 코드"></label>
 <label class="field">별명<input name="name" maxlength="14" required autocomplete="off" placeholder="예: 강가 탐험대"></label>
 <p class="form-error" id="join-error" role="alert"></p><button class="button primary full" type="submit">입장하기</button></form>`);
 if(roomParam)modal.querySelector('[name="name"]')?.focus();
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
 dialog('게임 방법', '<ol class="instructions"><li>지도에서 땅을 누르면 물, 교통, 일자리와 배치 버튼이 열려요.</li><li>이주민을 다 배치하면 지도 아래에서 제출해요. 이주민이 없는 턴에는 준비 완료를 눌러요.</li><li>턴이 끝나면 사건이 공개돼요. 도로, 철도, 항구와 건물이 바뀌는 모습을 살펴보세요.</li><li>'+ROUND_COUNT+'턴을 마치면 내 지도와 실제 세계·한국 지도를 비교해요.</li></ol>');
}
function note(message){
 const el=document.querySelector('#notice');el.textContent=message;
 clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>{el.textContent=''},3500);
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
  if(previous?.turn>=0&&!solo&&next.lastAdvance){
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
function startSolo(){
 solo=true;session=null;selected=22;mapMode='terrain';mapPanel=null;showGrid=false;review=ROUND_COUNT-1;reflection='';
 apply({code:'연습',turn:0,host:false,me:{id:1,pop:empty(),history:[]},players:[{id:1,name:'내 탐험대',score:0,ready:false}]});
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
});
app.addEventListener('change',event=>{
 if(event.target.id==='review'){review=Number(event.target.value);render()}
});
modal.addEventListener('submit',async event=>{
 if(!['join','create-room'].includes(event.target.id))return;
 event.preventDefault();
 if(pending)return;
 pending=true;
 const form=event.target, data=new FormData(form), feedback=form.querySelector('#join-error');
 try{
  if(form.id==='create-room'){
   enter(await api('create',{turnSeconds:Number(data.get('turnSeconds'))},null));
   return;
  }
  const code=String(data.get('room')).trim().toUpperCase();
  if(!/^[A-Z2-9]{6}$/.test(code))throw new Error('6자리 방 코드를 확인해 주세요.');
  enter(await api(code+'/join',{name:data.get('name')},null));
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
  if(action==='solo'){startSolo();await enterFullscreen()}
  else if(action==='guide')guide();
  else if(action==='join')askJoin();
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
  else if(action==='event-open'){eventOpen=true;paintEvent()}
  else if(action==='event-confirm')await confirmEvent();
  else if(action==='open-planning')apply((await api(session.code+'/open',{turn:state.turn})).state);
  else if(action==='compare'){compare=arg;render()}
  else if(action==='amount'||action==='all'){
   const left=grant(state.turn)-sum(allocation);
   const change=action==='all'?left:Number(arg);
   allocation[selected]+=Math.min(left,Math.max(-allocation[selected],change));render();
  }else if(action==='submit'){
   if(solo){
    const pop=resolve(state.me.pop,allocation,state.turn);
    apply({...state,turn:state.turn+1,needsConfirm:true,lastAdvance:{turn:state.turn,reason:'all'},players:[{...state.players[0],score:sum(pop)}],me:{...state.me,pop,lastPlacement:allocation.slice(),history:[...state.me.history,pop]}});
   }else{
    const turn=state.turn;
    apply((await api(session.code+'/submit',{turn,allocation})).state);
    if(state.turn===turn)note('제출했어요. 전원이 제출하거나 시간이 끝나면 진행돼요.');
   }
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
 if(roomParam&&!session)askJoin();
 await refresh();
 setInterval(refresh,1500);
 setInterval(paintClock,250);
}

