'use strict';
const $=id=>document.getElementById(id), zone='Asia/Taipei';
const day=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const ordinal=s=>Date.parse(s+'T00:00:00Z')/86400000;
// Virtual pet: local-only, backwards-compatible care state.
const PET_KEY='maplestar-virtual-pet-v1', HOUR=3600000;
const clamp=n=>Math.max(0,Math.min(100,n));
const initialPet=now=>({hp:80,mp:80,happy:85,hygiene:90,xp:0,startedAt:now,updatedAt:now});
function validPet(raw,now){
 if(!raw||!['hp','mp','happy','updatedAt'].every(k=>Number.isFinite(raw[k])))return initialPet(now);
 const updatedAt=Math.min(now,Math.max(0,raw.updatedAt));
 return {hp:clamp(raw.hp),mp:clamp(raw.mp),happy:clamp(raw.happy),hygiene:Number.isFinite(raw.hygiene)?clamp(raw.hygiene):90,xp:Number.isSafeInteger(raw.xp)&&raw.xp>=0?Math.min(raw.xp,100000000):0,startedAt:Number.isFinite(raw.startedAt)?Math.min(now,Math.max(0,raw.startedAt)):now,updatedAt};
}
function advancePet(raw,now){const p=validPet(raw,now),hours=Math.min(12,Math.max(0,(now-p.updatedAt)/HOUR)); const decay=(v,r)=>Math.max(Math.min(v,30),v-hours*r);return {...p,hp:decay(p.hp,2),mp:decay(p.mp,1.5),happy:decay(p.happy,1.25),hygiene:decay(p.hygiene,1.2),updatedAt:now};}
function petAction(raw,action,now){const p=advancePet(raw,now);let message='',effect='',applied=true;
 switch(action){
 case 'feed':if(p.hp>=99.5){message='肚子飽飽的，謝謝羅貓貓！♡';effect='♡';applied=false;break;}p.hp=clamp(p.hp+22);p.happy=clamp(p.happy+3);message='喵嗚！吃飽飽了，謝謝你！';effect='🐟';break;
 case 'play':if(p.mp<15||p.hp<20){message='先吃點魚魚、休息一下，再一起玩吧！';effect='💤';applied=false;break;}p.mp=clamp(p.mp-15);p.hp=clamp(p.hp-5);p.hygiene=clamp(p.hygiene-5);p.happy=clamp(p.happy+18);message='喵！毛線球好好玩～';effect='🧶';break;
 case 'pat':applied=p.happy<99.5;p.happy=clamp(p.happy+12);message='呼嚕呼嚕～最喜歡你的摸摸！♡';effect='♡';break;
 case 'clean':applied=p.hygiene<99.5;p.hygiene=clamp(p.hygiene+24);message=applied?'泡泡浴好舒服，香香的黃貓貓！':'已經香香又乾淨啦！';effect='🫧';break;
 case 'rest':applied=p.mp<99.5;p.mp=clamp(p.mp+25);message=applied?'睡個小覺，精力恢復啦！':'睡飽了，現在精神滿滿！';effect='💤';break;
 default:applied=false;message='今天也一起冒險吧！♡';
 }if(applied){const level=Math.floor(p.xp/100);p.xp=Math.min(100000000,p.xp+5);message+=' +5 XP';if(Math.floor(p.xp/100)>level)message+=' · 升級了！';}return {state:p,message,effect,applied};
}
const petDate=ms=>new Intl.DateTimeFormat('sv-SE',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(ms));
const togetherDays=(start,now)=>Math.max(1,ordinal(petDate(now))-ordinal(petDate(start))+1);
let petState=initialPet(Date.now()),petStorage=true,petAnimation;
function readPet(){try{const raw=localStorage.getItem(PET_KEY);return raw?validPet(JSON.parse(raw),Date.now()):null;}catch{petStorage=false;return null;}}
function savePet(){try{localStorage.setItem(PET_KEY,JSON.stringify(petState));petStorage=true;}catch{petStorage=false;} $('pet-save-note').textContent=petStorage?'照顧狀態儲存在此裝置 · 不影響遊戲內數值':'此瀏覽器無法儲存，狀態僅保留於此頁。';}
function moodOf(p){return p.hp<45?'肚子餓了':p.mp<30?'有點累':p.hygiene<45?'想洗澡':p.happy<45?'想要摸摸':p.happy>=85?'超開心':'心情不錯';}
function renderPet(){for(const [id,value] of [['hp',petState.hp],['mp',petState.mp],['happy',petState.happy],['hygiene',petState.hygiene]]){const n=Math.round(value);$(id).value=value;$(id+'text').textContent=n+'%';}$('pet-day').textContent='陪伴第 '+togetherDays(petState.startedAt,Date.now())+' 天';$('pet-level').textContent='Lv. '+(1+Math.floor(petState.xp/100))+' · '+petState.xp%100+'/100 XP';$('pet-mood').textContent=moodOf(petState);$('pet-play').disabled=petState.mp<15||petState.hp<20;$('pet-play').title=$('pet-play').disabled?'先餵食或休息，恢復體力後再玩':'玩耍消耗 15 MP、5 HP、5 清潔度，增加 18 心情';$('pet-stage').dataset.mood=petState.mp<30?'tired':petState.happy>=85?'happy':'normal';}
function refreshPet(){const saved=readPet();if(saved&&saved.updatedAt>=petState.updatedAt)petState=saved;petState=advancePet(petState,Date.now());renderPet();savePet();}
function interactPet(action){const saved=readPet();if(saved&&saved.updatedAt>=petState.updatedAt)petState=saved;const r=petAction(petState,action,Date.now());petState=r.state;renderPet();savePet();$('dialogue').textContent=r.message;const stage=$('pet-stage');stage.dataset.action='idle';void stage.offsetWidth;stage.dataset.action=action;$('pet-effect').textContent=r.effect;clearTimeout(petAnimation);petAnimation=setTimeout(()=>{stage.dataset.action='idle';$('pet-effect').textContent='';},1300);}
petState=advancePet(readPet()||petState,Date.now());renderPet();savePet();
for(const action of ['feed','play','pat','clean','rest'])$('pet-'+action).addEventListener('click',()=>interactPet(action));
setInterval(refreshPet,60000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshPet();});window.addEventListener('storage',e=>{if(e.key===PET_KEY&&e.newValue){try{const incoming=validPet(JSON.parse(e.newValue),Date.now());if(incoming.updatedAt>=petState.updatedAt){petState=advancePet(incoming,Date.now());renderPet();}}catch{}}});
// Independent daily and weekly task state, using the existing Asia/Taipei calendar.
const dailyBase=['陪伴黃貓貓','完成每日活動任務','領取活動獎勵','記得喝水'];
const weeklyQuests=['攻略周王','領取周王獎勵','記得分寶','完成一條龍'];
const affectionGroups=[
 ['給黃貓貓一個抱抱','給黃貓貓一句情話','給黃貓貓一個摸摸','給黃貓貓一個甜甜的笑容'],
 ['給黃貓貓一個親親','給黃貓貓一個晚安吻','給黃貓貓一個愛心','給黃貓貓一句我愛你']
];
// A date-seeded choice is stable on reload and cannot repeat on consecutive days.
function dailyAffection(date){const n=ordinal(date),group=affectionGroups[((n%2)+2)%2];let x=(n^0x9e3779b9)>>>0;x=Math.imul(x^(x>>>16),0x21f0aaad);x=Math.imul(x^(x>>>15),0x735a2d97);x=(x^(x>>>15))>>>0;return group[x%group.length];}
// MapleStar weekly reset: Thursday 08:00 Asia/Taipei (also Singapore).
function questDate(now=Date.now()){return petDate(now-8*HOUR);}
function weekStart(now=Date.now()){const shiftedDate=questDate(now),n=ordinal(shiftedDate),dow=new Date(n*86400000).getUTCDay();return new Date((n-((dow+3)%7))*86400000).toISOString().slice(0,10);}
function weekEnd(start){return new Date((ordinal(start)+7)*86400000).toISOString().slice(0,10);}
const dailyState={period:'',key:'',items:[],done:[],root:'quests',count:'count',bar:'questbar'};
const weeklyState={period:'',key:'',items:weeklyQuests,done:[],root:'weekly-quests',count:'weekly-count',bar:'weekly-questbar'};
function readQuestState(key,size){try{const v=JSON.parse(localStorage.getItem(key));if(Array.isArray(v)&&v.length===size&&v.every(x=>typeof x==='boolean'))return v;}catch{}return null;}
function writeQuestState(state){try{localStorage.setItem(state.key,JSON.stringify(state.done));}catch{}}
function updateQuestProgress(state){const n=state.done.filter(Boolean).length,total=state.items.length,complete=n===total;$(state.count).textContent=n+'/'+total;$(state.bar).value=n;if(state===dailyState){$('rewardtitle').textContent=complete?'🏆 恭喜完成所有任務！':'🎁 今日任務獎勵';$('rewardnote').textContent=complete?'成功解鎖永久愛情祝福！':'完成所有任務即可解鎖';}else{$('weekly-rewardtitle').textContent=complete?'🏆 本週冒險完成！':'本週冒險進度';$('weekly-rewardnote').textContent=complete?'羅貓貓本週辛苦了！♡':'完成所有每週任務';}}
function renderQuestState(state){const root=$(state.root),period=state.period;root.replaceChildren();state.items.forEach((q,i)=>{const label=document.createElement('label'),box=document.createElement('input'),name=document.createElement('span');box.type='checkbox';box.checked=state.done[i];if(state===dailyState&&i===0){name.append(document.createTextNode('陪伴'));const strong=document.createElement('strong');strong.textContent='黃貓貓';name.append(strong);}else name.textContent=q;box.onchange=()=>{refreshQuestPeriods();if(period!==state.period)return;state.done[i]=box.checked;writeQuestState(state);updateQuestProgress(state);};label.append(box,name);root.append(label);});updateQuestProgress(state);}
function loadQuestState(state,period){state.period=period;state.key=(state===dailyState?'maple-daily-quests-v2-':'maple-weekly-quests-v2-')+period;state.items=state===dailyState?[...dailyBase,dailyAffection(period)]:weeklyQuests;let stored=readQuestState(state.key,state.items.length);
 if(!stored){stored=state.items.map(()=>false);if(state===dailyState){const legacy=readQuestState('maple-quests-'+period,5);if(legacy)stored[1]=legacy[1];}else if(period==='2026-12-24'){stored=readQuestState('maple-weekly-quests-v1-2026-12-21',4)||stored;}state.done=stored;writeQuestState(state);}else state.done=stored;
 if(state===weeklyState)$('week-period').textContent=period+' 08:00 ～ '+weekEnd(period)+' 08:00（UTC+8）';renderQuestState(state);
}
function refreshQuestPeriods(){const today=questDate(),weeklyStart=weekStart();if(dailyState.period!==today)loadQuestState(dailyState,today);if(weeklyState.period!==weeklyStart)loadQuestState(weeklyState,weeklyStart);}
function resetQuestState(state){refreshQuestPeriods();state.done=state.items.map(()=>false);writeQuestState(state);renderQuestState(state);}
$('reset').onclick=()=>resetQuestState(dailyState);$('weekly-reset').onclick=()=>resetQuestState(weeklyState);refreshQuestPeriods();setInterval(refreshQuestPeriods,60000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshQuestPeriods();});
window.addEventListener('storage',e=>{for(const state of [dailyState,weeklyState]){if(e.key===state.key){const incoming=readQuestState(state.key,state.items.length);if(incoming){state.done=incoming;renderQuestState(state);}}}});
let data;function el(tag,text,cls){const x=document.createElement(tag);x.textContent=text;if(cls)x.className=cls;return x;}function render(){const now=day(),[y,m]=now.split('-').map(Number),first=now.slice(0,7)+'-01',lastDay=new Date(Date.UTC(y,m,0)).toISOString().slice(0,10);$('today').textContent=new Intl.DateTimeFormat('zh-TW',{timeZone:zone,dateStyle:'full'}).format(new Date());$('month').textContent='📜 '+m+'月活動公告板';refreshQuestPeriods();if(!data)return;const events=data.events.filter(e=>e.start<=lastDay&&e.end&&e.end>=first).sort((a,b)=>a.end.localeCompare(b.end));$('total').textContent=events.length;$('ending').textContent=events.filter(e=>e.start<=now&&ordinal(e.end)-ordinal(now)>=0&&ordinal(e.end)-ordinal(now)<=7).length;$('updated').textContent='資料日期：'+(data.updated_at||'未知');$('status').textContent=data.status==='verified'?'官方公告已擷取；僅列有明確起訖日期的活動。':'目前使用上次資料（尚未重新驗證）。請以官方公告為準。';const root=$('events');root.replaceChildren();if(!events.length)root.append(el('section','目前沒有已收錄的本月限時活動。'));for(const e of events){const left=ordinal(e.end)-ordinal(now),s=document.createElement('section');s.append(el('h2',e.title),el('p',left<0?'活動已結束':e.start>now?'即將開始':'● 活動進行中','state'),el('p','📅 活動日期：'+e.start+' – '+e.end,'date'));const d=el('div','', 'days'+(left>=0&&left<=7?' soon':''));d.append(el('small',left<0?'活動已結束':e.start>now?'距離開始':'冒險倒數'),el('strong',left<0?'—':(e.start>now?ordinal(e.start)-ordinal(now):left)+' 天'));s.append(d);const a=el('a','查看官方活動公告 ↗','link');a.href=e.url;a.target='_blank';a.rel='noopener noreferrer';s.append(a);root.append(s);}}async function refresh(){try{const r=await fetch('events.json',{cache:'no-store'});if(!r.ok)throw Error(r.status);data=await r.json();render();}catch{$('status').textContent='無法讀取活動資料，請稍後重試。';}}render();refresh();setInterval(()=>{render();refresh()},300000);document.addEventListener('visibilitychange',()=>{if(!document.hidden){render();refresh();}});



