'use strict';
const $=id=>document.getElementById(id), zone='Asia/Taipei';
const day=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const ordinal=s=>Date.parse(s+'T00:00:00Z')/86400000;
// Virtual pet: local-only, backwards-compatible care state.
const PET_KEY='maplestar-virtual-pet-v1', HOUR=3600000;
const clamp=n=>Math.max(0,Math.min(100,n));
const initialPet=now=>({hp:80,mp:80,happy:85,hygiene:90,xp:0,careCount:0,startedAt:now,updatedAt:now,lastFedAt:now,teaReminderShownFor:0});
function validPet(raw,now){
 if(!raw||!['hp','mp','happy','updatedAt'].every(k=>Number.isFinite(raw[k])))return initialPet(now);
 const updatedAt=Math.min(now,Math.max(0,raw.updatedAt));
 const xp=Number.isSafeInteger(raw.xp)&&raw.xp>=0?Math.min(raw.xp,100000000):0;
 return {hp:clamp(raw.hp),mp:clamp(raw.mp),happy:clamp(raw.happy),hygiene:Number.isFinite(raw.hygiene)?clamp(raw.hygiene):90,xp,careCount:Number.isSafeInteger(raw.careCount)&&raw.careCount>=0?Math.min(raw.careCount,100000000):Math.floor(xp/5),startedAt:Number.isFinite(raw.startedAt)?Math.min(now,Math.max(0,raw.startedAt)):now,updatedAt,lastFedAt:Number.isFinite(raw.lastFedAt)?Math.min(now,Math.max(0,raw.lastFedAt)):now,teaReminderShownFor:Number.isFinite(raw.teaReminderShownFor)?raw.teaReminderShownFor:0};
}
function advancePet(raw,now){const p=validPet(raw,now),hours=Math.min(12,Math.max(0,(now-p.updatedAt)/HOUR)); const decay=(v,r)=>Math.max(Math.min(v,30),v-hours*r);return {...p,hp:decay(p.hp,2),mp:decay(p.mp,1.5),happy:decay(p.happy,1.25),hygiene:decay(p.hygiene,1.2),updatedAt:now};}
// Growth is permanent and derived from every care interaction; XP remains a separate effective-action reward.
const GROWTH_STAGES=Object.freeze([
 {min:0,name:'幼幼貓',key:'kitten',icon:'♡'},
 {min:20,name:'好奇小貓',key:'curious',icon:'✿'},
 {min:60,name:'勇敢冒險貓',key:'adventurer',icon:'🍁'},
 {min:120,name:'守護貓',key:'guardian',icon:'✦'},
 {min:240,name:'星光伴侶',key:'starlight',icon:'★'}
]);
const careCount=p=>Number.isSafeInteger(p.careCount)&&p.careCount>=0?p.careCount:Math.floor(p.xp/5);
function growthOf(p){
 const count=careCount(p);let index=0;
 while(index+1<GROWTH_STAGES.length&&count>=GROWTH_STAGES[index+1].min)index++;
 const stage=GROWTH_STAGES[index],next=GROWTH_STAGES[index+1]||null;
 return {count,stage,next,index,progress:next?count-stage.min:1,max:next?next.min-stage.min:1};
}
// Bond Level begins at the permanent Starlight Companion milestone and continues forever.
const BOND_MILESTONES=Object.freeze([240,360,500,700,1000,1200,1500,2000,3000]);
function bondOf(count){
 if(count<240)return {level:0,current:0,next:240,progress:count,max:240,unlocked:false};
 for(let i=0;i<BOND_MILESTONES.length;i++){
  const current=BOND_MILESTONES[i],next=BOND_MILESTONES[i+1];
  if(next!==undefined&&count<next)return {level:i+1,current,next,progress:count-current,max:next-current,unlocked:true};
 }
 const level=9+Math.floor((count-3000)/1000),current=3000+(level-9)*1000,next=current+1000;
 return {level,current,next,progress:count-current,max:1000,unlocked:true};
}
function renderGrowth(p){
 const g=growthOf(p),label=$('pet-growth-label');
 if(!label)return; // Safe during deployment of the new HTML.
 label.textContent=g.stage.icon+' '+g.stage.name;
 $('pet-growth-count').textContent='累計照顧 '+g.count.toLocaleString('zh-TW')+' 次';
 $('pet-growth-progress').max=g.max;$('pet-growth-progress').value=g.progress;
 $('pet-growth-next').textContent=g.next?'再照顧 '+(g.next.min-g.count)+' 次，解鎖 '+g.next.name:'永久成長階段已全部解鎖 ♡';
 $('pet-stage').dataset.growth=g.stage.key;
 const bond=bondOf(g.count),bondLabel=$('pet-bond-level'),bondCount=$('pet-bond-count'),bondProgress=$('pet-bond-progress'),bondNext=$('pet-bond-next');
 if(bondLabel)bondLabel.textContent=bond.unlocked?'Bond Lv. '+bond.level:'尚未解鎖';
 if(bondCount)bondCount.textContent=bond.unlocked?'累計照顧 '+g.count.toLocaleString('zh-TW')+' 次':'星光伴侶後開啟';
 if(bondProgress){bondProgress.max=bond.max;bondProgress.value=bond.progress;}
 if(bondNext)bondNext.textContent=bond.unlocked?'再照顧 '+(bond.next-g.count)+' 次，升級至 Bond Lv. '+(bond.level+1):'達到 240 次照顧，解鎖陪伴等級';
}
function petAction(raw,action,now){const p=advancePet(raw,now),beforeGrowth=growthOf(p).index,beforeBond=bondOf(careCount(p)).level;const isCareAction=['feed','play','pat','clean','rest','hug'].includes(action);if(isCareAction)p.careCount=careCount(p)+1;let message='',effect='',applied=true;
 switch(action){
 case 'feed':if(p.hp>=99.5){message='羅貓貓～肚肚已經飽飽了，但還想再黏你一下！♡';effect='♡';applied=false;break;}p.hp=clamp(p.hp+22);p.happy=clamp(p.happy+3);p.lastFedAt=now;p.teaReminderShownFor=0;message='謝謝羅貓貓餵我！吃飽飽就有力氣窩在你旁邊，陪你一整天～♡';effect='🐟';break;
 case 'play':if(p.mp<15||p.hp<20){message='羅貓貓先陪我休息一下嘛……充飽電再一起玩！♡';effect='💤';applied=false;break;}p.mp=clamp(p.mp-15);p.hp=clamp(p.hp-5);p.hygiene=clamp(p.hygiene-5);p.happy=clamp(p.happy+18);message='耶！最喜歡跟羅貓貓玩了！玩完也要靠著你，不可以跑太遠喔～♡';effect='🧶';break;
 case 'pat':applied=p.happy<99.5;p.happy=clamp(p.happy+12);message='呼嚕嚕……就是這個摸摸！羅貓貓的手手最溫柔了，再摸摸頭、摸摸下巴嘛～我還沒摸夠呢♡';effect='♡';break;
 case 'clean':applied=p.hygiene<99.5;p.hygiene=clamp(p.hygiene+24);message=applied?'洗香香之後，第一件事就是跑來找羅貓貓討抱抱！香香的我可以黏著你了嗎？♡':'我已經香噴噴了！快來抱抱我嘛，我想窩在羅貓貓懷裡～♡';effect='🫧';break;
 case 'rest':applied=p.mp<99.5;p.mp=clamp(p.mp+25);message=applied?'羅貓貓陪我睡一下嘛……我要靠著你睡，醒來第一個還要討摸摸！':'睡飽飽了！我又有精神黏著羅貓貓了，先討一個抱抱充電♡';effect='💤';break;
 case 'hug':applied=p.happy<99.5;p.happy=clamp(p.happy+16);message='呀——羅貓貓抱抱！我要把臉埋進你懷裡呼嚕呼嚕……再抱久一點嘛，我最喜歡黏著你了♡';effect='🫂';break;
 default:applied=false;message='今天也一起冒險吧！♡';
 }if(applied){const level=Math.floor(p.xp/100);p.xp=Math.min(100000000,p.xp+5);message+=' +5 XP';if(Math.floor(p.xp/100)>level)message+=' · 升級了！';}const growth=growthOf(p),bond=bondOf(growth.count);if(growth.index>beforeGrowth){message+=' · 成長解鎖：'+growth.stage.name+'！♡';effect='✦';}if(bond.level>beforeBond){message+=' · 陪伴升級：Bond Lv. '+bond.level+'！♡';effect='✧';}return {state:p,message,effect,applied};
}
const petDate=ms=>new Intl.DateTimeFormat('sv-SE',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(ms));
const togetherDays=(start,now)=>Math.max(1,ordinal(petDate(now))-ordinal(petDate(start))+1);
let petState=initialPet(Date.now()),petStorage=true,petAnimation;
let lastPetInteractionAt=Date.now(),lastActivityAt=Date.now(),idleAffectionIndex=0;
const idleAffectionLines=['羅貓貓～可以先放下手邊的事，摸摸我嘛？我想被你寵一下♡','我沒有在偷看你喔……只是想一直待在羅貓貓旁邊嘛。','摸摸頭、摸摸臉，再抱抱！今天的撒嬌份額還沒用完呢♡','羅貓貓去哪裡，我就想跟到哪裡～讓我靠一下嘛！','呼嚕呼嚕……如果你現在有空，可以摸摸黃貓貓嗎？♡'];
const IDLE_AUTONOMY_MS=30*60*1000;
let autonomousState='home';
function setAutonomousState(state){
 autonomousState=state;
 const stage=$('pet-stage');
 if(!stage)return;
 if(state==='home'){
  delete stage.dataset.autonomous;
  return;
 }
 stage.dataset.autonomous=state;
 if(state==='sleeping')$('dialogue').textContent='呼嚕……羅貓貓還在忙嗎？黃貓貓先窩在小屋裡睡一下，醒來再來找你……💤';
 if(state==='playing')$('dialogue').textContent='喵！黃貓貓趁著空檔跑去森林探險啦！等一下就回來找羅貓貓～🐾';
}
function checkIdleAutonomy(){
 if(autonomousState!=='home'||document.hidden||Date.now()-lastActivityAt<IDLE_AUTONOMY_MS)return;
 setAutonomousState(Math.random()<0.5?'sleeping':'playing');
}
function markPageActivity(){
 const now=Date.now();
 if(autonomousState!=='home'){
  setAutonomousState('home');
  $('dialogue').textContent='咦！羅貓貓回來了！黃貓貓也回家了～快給我摸摸和抱抱嘛♡';
 }
 lastActivityAt=now;
 lastPetInteractionAt=now;
}
function readPet(){try{const raw=localStorage.getItem(PET_KEY);return raw?validPet(JSON.parse(raw),Date.now()):null;}catch{petStorage=false;return null;}}
function savePet(){try{localStorage.setItem(PET_KEY,JSON.stringify(petState));petStorage=true;}catch{petStorage=false;} $('pet-save-note').textContent=petStorage?'照顧狀態儲存在此裝置 · 不影響遊戲內數值':'此瀏覽器無法儲存，狀態僅保留於此頁。';}
function moodOf(p){return p.hp<45?'肚子餓了':p.mp<30?'有點累':p.hygiene<45?'想洗澡':p.happy<45?'想要摸摸':p.happy>=85?'超開心':'心情不錯';}
function renderPet(){renderGrowth(petState);for(const [id,value] of [['hp',petState.hp],['mp',petState.mp],['happy',petState.happy],['hygiene',petState.hygiene]]){const n=Math.round(value);$(id).value=value;$(id+'text').textContent=n+'%';}$('pet-day').textContent='陪伴第 '+togetherDays(petState.startedAt,Date.now())+' 天';$('pet-level').textContent='Lv. '+(1+Math.floor(petState.xp/100))+' · '+petState.xp%100+'/100 XP';$('pet-mood').textContent=moodOf(petState);$('pet-play').disabled=petState.mp<15||petState.hp<20;$('pet-play').title=$('pet-play').disabled?'先餵食或休息，恢復體力後再玩':'玩耍消耗 15 MP、5 HP、5 清潔度，增加 18 心情';$('pet-stage').dataset.mood=petState.mp<30?'tired':petState.happy>=85?'happy':'normal';}
function checkTeaTimeReminder(){const now=Date.now();if(now-petState.lastFedAt<48*HOUR||petState.teaReminderShownFor===petState.lastFedAt)return;petState.teaReminderShownFor=petState.lastFedAt;lastPetInteractionAt=now;$('dialogue').textContent='羅貓貓……你已經好久沒有餵我了耶！黃貓貓肚肚空空，想跟你一起去喝茶姬嘛！帶我去嘛，好不好？♡';savePet();}
function refreshPet(){const saved=readPet();if(saved&&saved.updatedAt>=petState.updatedAt)petState=saved;petState=advancePet(petState,Date.now());renderPet();savePet();checkTeaTimeReminder();}
function interactPet(action){markPageActivity();const saved=readPet();if(saved&&saved.updatedAt>=petState.updatedAt)petState=saved;const r=petAction(petState,action,Date.now());petState=r.state;renderPet();savePet();$('dialogue').textContent=r.message;const stage=$('pet-stage');stage.dataset.action='idle';void stage.offsetWidth;stage.dataset.action=action;$('pet-effect').textContent=r.effect;clearTimeout(petAnimation);petAnimation=setTimeout(()=>{stage.dataset.action='idle';$('pet-effect').textContent='';},1300);}
petState=advancePet(readPet()||petState,Date.now());renderPet();savePet();checkTeaTimeReminder();
for(const action of ['feed','play','pat','clean','rest','hug'])$('pet-'+action).addEventListener('click',()=>interactPet(action));
setInterval(refreshPet,60000);document.addEventListener('visibilitychange',()=>{if(!document.hidden){refreshPet();markPageActivity();}});\n['pointerdown','keydown','touchstart','scroll'].forEach(type=>document.addEventListener(type,markPageActivity,{passive:true,capture:true}));window.addEventListener('focus',markPageActivity);\nsetInterval(checkIdleAutonomy,15000);\nsetInterval(()=>{if(document.hidden||autonomousState!=='home'||Date.now()-lastPetInteractionAt<45000)return;const line=idleAffectionLines[idleAffectionIndex++%idleAffectionLines.length];$('dialogue').textContent=line;lastPetInteractionAt=Date.now();},45000);window.addEventListener('storage',e=>{if(e.key===PET_KEY&&e.newValue){try{const incoming=validPet(JSON.parse(e.newValue),Date.now());if(incoming.updatedAt>=petState.updatedAt){petState=advancePet(incoming,Date.now());renderPet();}}catch{}}});
// Independent daily and weekly task state, using the existing Asia/Taipei calendar.
const dailyBase=['陪伴黃貓貓','完成每日活動任務','領取活動獎勵','記得喝水'];
const weeklyQuests=['攻略周王','領取周王獎勵','記得分寶','完成一條龍'];
const affectionGroups=[
 ['給黃貓貓一個抱抱','給黃貓貓一個摸摸','給黃貓貓一個甜甜的笑容'],
 ['給黃貓貓一個親親','給黃貓貓一個晚安吻','給黃貓貓一個愛心','給黃貓貓一句我愛你']
];
// A date-seeded choice is stable on reload and cannot repeat on consecutive days.
function dailyAffection(date){const n=ordinal(date),group=affectionGroups[((n%2)+2)%2];let x=(n^0x9e3779b9)>>>0;x=Math.imul(x^(x>>>16),0x21f0aaad);x=Math.imul(x^(x>>>15),0x735a2d97);x=(x^(x>>>15))>>>0;return group[x%group.length];}
// MapleStar weekly reset: Thursday 08:00 Asia/Taipei (also Singapore).
function questDate(now=Date.now()){return petDate(now-8*HOUR);}
function weekStart(now=Date.now()){const shiftedDate=questDate(now),n=ordinal(shiftedDate),dow=new Date(n*86400000).getUTCDay();return new Date((n-((dow+3)%7))*86400000).toISOString().slice(0,10);}
function weekEnd(start){return new Date((ordinal(start)+7)*86400000).toISOString().slice(0,10);}
const dailyState={period:'',key:'',items:[],done:[],root:'quests'};
const weeklyState={period:'',key:'',items:weeklyQuests,done:[],root:'weekly-quests'};
function readQuestState(key,size){try{const v=JSON.parse(localStorage.getItem(key));if(Array.isArray(v)&&v.length===size&&v.every(x=>typeof x==='boolean'))return v;}catch{}return null;}
function writeQuestState(state){try{localStorage.setItem(state.key,JSON.stringify(state.done));}catch{}}
function renderQuestState(state){const root=$(state.root),period=state.period;root.replaceChildren();state.items.forEach((q,i)=>{const label=document.createElement('label'),box=document.createElement('input'),name=document.createElement('span');box.type='checkbox';box.checked=state.done[i];if(state===dailyState&&i===0){name.append(document.createTextNode('陪伴'));const strong=document.createElement('strong');strong.textContent='黃貓貓';name.append(strong);}else name.textContent=q;box.onchange=()=>{refreshQuestPeriods();if(period!==state.period)return;state.done[i]=box.checked;writeQuestState(state);};label.append(box,name);root.append(label);});}
function loadQuestState(state,period){state.period=period;state.key=(state===dailyState?'maple-daily-quests-v2-':'maple-weekly-quests-v2-')+period;state.items=state===dailyState?[...dailyBase,dailyAffection(period)]:weeklyQuests;let stored=readQuestState(state.key,state.items.length);
 if(!stored){stored=state.items.map(()=>false);if(state===dailyState){const legacy=readQuestState('maple-quests-'+period,5);if(legacy)stored[1]=legacy[1];}else if(period==='2026-12-24'){stored=readQuestState('maple-weekly-quests-v1-2026-12-21',4)||stored;}state.done=stored;writeQuestState(state);}else state.done=stored;
 renderQuestState(state);
}
function refreshQuestPeriods(){const today=questDate(),weeklyStart=weekStart();if(dailyState.period!==today)loadQuestState(dailyState,today);if(weeklyState.period!==weeklyStart)loadQuestState(weeklyState,weeklyStart);}
refreshQuestPeriods();setInterval(refreshQuestPeriods,60000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshQuestPeriods();});
window.addEventListener('storage',e=>{for(const state of [dailyState,weeklyState]){if(e.key===state.key){const incoming=readQuestState(state.key,state.items.length);if(incoming){state.done=incoming;renderQuestState(state);}}}});
let data;function el(tag,text,cls){const x=document.createElement(tag);x.textContent=text;if(cls)x.className=cls;return x;}
function activeBoardEvent(e,today,clock){
 if(e.kind&&e.kind!=='official_event')return false;
 if(typeof e.start!=='string'||e.start>today)return false;
 if(!e.end)return e.listed===true;
 return e.end>today||(e.end===today&&(!e.endTime||clock<e.endTime));
}
function render(){const now=day(),m=Number(now.slice(5,7)),clock=new Intl.DateTimeFormat('sv-SE',{timeZone:zone,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date());$('today').textContent=new Intl.DateTimeFormat('zh-TW',{timeZone:zone,dateStyle:'full'}).format(new Date());$('month').textContent='📜 '+m+'月活動公告板';refreshQuestPeriods();if(!data)return;
 const events=data.events.filter(e=>activeBoardEvent(e,now,clock)).sort((a,b)=>(a.end||'9999').localeCompare(b.end||'9999'));
 $('total').textContent=events.length;$('ending').textContent=events.filter(e=>e.end&&e.start<=now&&ordinal(e.end)-ordinal(now)>=0&&ordinal(e.end)-ordinal(now)<=7).length;
 $('status').textContent='官網活動列表資料：'+(data.updated_at||'未知')+' · '+(data.status==='verified'?'僅顯示進行中活動；個別獎勵請見上方明細。':'尚未重新驗證。');
 const root=$('events');root.replaceChildren();if(!events.length)root.append(el('section','目前沒有進行中的活動。'));
 for(const e of events){const left=e.end?ordinal(e.end)-ordinal(now):null,s=document.createElement('section');s.append(el('h2',e.title),el('p','● 活動進行中','state'),el('p','📅 活動日期：'+e.start+' – '+(e.end||'截止日未公告'),'date'));
 const d=el('div','', 'days'+(left!==null&&left>=0&&left<=7?' soon':''));d.append(el('small',left===null?'截止日期':'冒險倒數'),el('strong',left===null?'—':left+' 天'));s.append(d);
 try{const u=new URL(e.url);if(u.protocol==='https:'&&['maplestar.io','www.maplestar.io','tw.maplestar.io','www.tw.maplestar.io','ww.tw.maplestar.io'].includes(u.hostname)){const a=el('a','查看官方活動公告 ↗','link');a.href=u.href;a.target='_blank';a.rel='noopener noreferrer';s.append(a);}}catch{}root.append(s);}}
async function refresh(){try{const r=await fetch('events.json',{cache:'no-store'});if(!r.ok)throw Error(r.status);data=await r.json();render();}catch{$('status').textContent='無法讀取活動資料，請稍後重試。';}}render();refresh();setInterval(()=>{render();refresh()},300000);document.addEventListener('visibilitychange',()=>{if(!document.hidden){render();refresh();}});




