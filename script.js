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
function advancePet(raw,now){const p=validPet(raw,now);return {...p,updatedAt:now};}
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
 const bond=bondOf(g.count),bondCard=$('pet-bond-card'),bondLabel=$('pet-bond-level'),bondCount=$('pet-bond-count'),bondProgress=$('pet-bond-progress'),bondNext=$('pet-bond-next');
 if(bondCard)bondCard.hidden=!bond.unlocked;
 if(bondLabel)bondLabel.textContent='Bond Lv. '+bond.level;
 if(bondCount)bondCount.textContent=bond.unlocked?'累計照顧 '+g.count.toLocaleString('zh-TW')+' 次':'星光伴侶後開啟';
 if(bondProgress){bondProgress.max=bond.max;bondProgress.value=bond.progress;}
 if(bondNext)bondNext.textContent=bond.unlocked?'再照顧 '+(bond.next-g.count)+' 次，升級至 Bond Lv. '+(bond.level+1):'達到 240 次照顧，解鎖陪伴等級';
}
// Each care action has a small dialogue pool. Avoid repeating the same line for the same action twice in a row.
const CARE_DIALOGUES=Object.freeze({
 feed:[
  '咕嚕咕嚕～這口魚魚好好吃！羅貓貓也要一起吃點心嗎？♡',
  '謝謝你準備的小魚！黃貓貓把最後一口也吃得乾乾淨淨。',
  '吃飽了，現在有力氣陪你曬太陽啦！',
  '喵～今天的飯飯有幸福的味道。可以再陪我坐一會兒嗎？',
  '小魚收到了！黃貓貓滿足地舔舔嘴巴，尾巴開心地晃了晃。'
 ],
 feedFull:[
  '肚肚已經圓滾滾了！先陪我消化一下嘛～',
  '暫時吃不下啦……不過你的陪伴我還是照單全收！♡',
  '呼～真的飽了。讓我靠在你旁邊休息一下。',
  '再吃下去就要變成圓球貓了！先摸摸頭就好。'
 ],
 play:[
  '抓到了！這次的小球是我的戰利品，送給你看一下！🧶',
  '再丟一次嘛！黃貓貓還有好多力氣想跟你玩。',
  '嘿嘿，這次我跑得超快吧？快稱讚我！',
  '玩到尾巴都翹起來了～和你一起最有趣。',
  '小球滾到花叢旁邊了！我們一起去找找看？'
 ],
 clean:[
  '泡泡好多呀～洗完香香的，想要第一個給你聞聞！🫧',
  '洗澡時間完成！黃貓貓甩甩耳朵，變成蓬鬆小雲朵。',
  '暖暖的水好舒服……下次也一起慢慢洗，好不好？',
  '香噴噴報到！現在最適合窩在柔軟的小毯子裡。',
  '把小爪爪也洗乾淨了！可以領取一個抱抱嗎？'
 ],
 rest:[
  '眼皮有點重了……讓我在你旁邊睡個香香的午覺。💤',
  '充電中……夢裡也要記得和你一起去森林散步。',
  '呼……睡醒之後，又是精神滿滿的小貓咪！',
  '今天先休息一下吧。你也要記得讓自己放鬆喔。',
  '找到最舒服的姿勢了！這個位置要留給你。'
 ],
 hug:[
  '唔……被你抱住就覺得整個世界都軟綿綿的。♡',
  '再抱五秒……不對，再多五秒嘛！',
  '黃貓貓把臉埋進你的懷裡，偷偷發出呼嚕聲。',
  '這個抱抱我收藏起來了！下次還可以再換一個嗎？',
  '好溫暖呀。今天也謝謝你來陪我。'
 ],
 belly:[
  '欸！肚肚不是給人隨便摸的啦……咳，只准你摸一下。',
  '才、才沒有很享受喔！只是剛好呼嚕聲停不下來。',
  '手手先等一下！讓我做好心理準備……好啦。',
  '這裡有點癢啦！黃貓貓扭了扭身體，還是沒有躲開。',
  '哼，今天心情好，特別批准你摸摸肚肚。♡',
  '……再摸一下就好。只有一下下！'
 ],
 pat:[
  '呼嚕嚕～這個摸摸位置剛剛好！',
  '黃貓貓把頭湊近你的手，主動討一點溫柔。',
  '耳朵也想被摸摸……對，就是這裡！',
  '被摸摸之後，心情像曬過太陽一樣暖暖的。',
  '再摸一下嘛，我還沒有呼嚕夠呢！♡'
 ]
});
const lastCareDialogue=Object.create(null);
function variedCareDialogue(action){
 const options=CARE_DIALOGUES[action]||CARE_DIALOGUES.pat;
 const pool=action==='feed'&&petState.hp>=99.5?CARE_DIALOGUES.feedFull:options;
 const previous=lastCareDialogue[action];
 const choices=pool.filter(line=>line!==previous);
 const line=(choices.length?choices:pool)[Math.floor(Math.random()*(choices.length||pool.length))];
 lastCareDialogue[action]=line;
 return line;
}
function petAction(raw,action,now){const p=advancePet(raw,now),beforeGrowth=growthOf(p).index,beforeBond=bondOf(careCount(p)).level;const isCareAction=['feed','play','pat','clean','rest','hug'].includes(action);if(isCareAction)p.careCount=careCount(p)+1;let message='',effect='',applied=true;
 switch(action){
 case 'feed':if(p.hp>=99.5){message='羅貓貓～肚肚已經飽飽了，但還想再黏你一下！♡';effect='♡';applied=false;break;}p.hp=clamp(p.hp+22);p.happy=clamp(p.happy+3);p.lastFedAt=now;p.teaReminderShownFor=0;message='謝謝羅貓貓餵我！吃飽飽就有力氣窩在你旁邊，陪你一整天～♡';effect='🐟';break;
 case 'play':p.happy=clamp(p.happy+8);message='追到小球了！黃貓貓得意地把玩具推到你旁邊，邀請你一起欣賞戰利品～♡';effect='🧶';break;
 case 'belly':p.happy=clamp(p.happy+8);message='欸、欸！肚肚只能摸一下下……呼嚕嚕，好啦，再給你摸一下。♡';effect='♡';break;
 case 'pat':applied=p.happy<99.5;p.happy=clamp(p.happy+12);message='呼嚕嚕……就是這個摸摸！羅貓貓的手手最溫柔了，再摸摸頭、摸摸下巴嘛～我還沒摸夠呢♡';effect='♡';break;
 case 'clean':applied=p.hygiene<99.5;p.hygiene=clamp(p.hygiene+24);message=applied?'洗香香之後，第一件事就是跑來找羅貓貓討抱抱！香香的我可以黏著你了嗎？♡':'我已經香噴噴了！快來抱抱我嘛，我想窩在羅貓貓懷裡～♡';effect='🫧';break;
 case 'rest':applied=p.mp<99.5;p.mp=clamp(p.mp+25);message=applied?'羅貓貓陪我睡一下嘛……我要靠著你睡，醒來第一個還要討摸摸！':'睡飽飽了！我又有精神黏著羅貓貓了，先討一個抱抱充電♡';effect='💤';break;
 case 'hug':applied=p.happy<99.5;p.happy=clamp(p.happy+16);message='呀——羅貓貓抱抱！我要把臉埋進你懷裡呼嚕呼嚕……再抱久一點嘛，我最喜歡黏著你了♡';effect='🫂';break;
 default:applied=false;message='今天也一起冒險吧！♡';
 }if(['feed','play','clean','rest','hug','belly','pat'].includes(action)){message=variedCareDialogue(action);}if(applied){const level=Math.floor(p.xp/100);p.xp=Math.min(100000000,p.xp+5);message+=' +5 XP';if(Math.floor(p.xp/100)>level)message+=' · 升級了！';}const growth=growthOf(p),bond=bondOf(growth.count);if(growth.index>beforeGrowth){message+=' · 成長解鎖：'+growth.stage.name+'！♡';effect='✦';}if(bond.level>beforeBond){message+=' · 陪伴升級：Bond Lv. '+bond.level+'！♡';effect='✧';}return {state:p,message,effect,applied};
}
const petDate=ms=>new Intl.DateTimeFormat('sv-SE',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(ms));
const togetherDays=(start,now)=>Math.max(1,ordinal(petDate(now))-ordinal(petDate(start))+1);
let petState=initialPet(Date.now()),petStorage=true,petAnimation;
let lastPetInteractionAt=Date.now(),lastActivityAt=Date.now(),idleAffectionIndex=0;
const idleAffectionLines=['黃貓貓趴在窗邊看雲，今天的雲朵好像棉花糖。','森林裡傳來小鳥的聲音，黃貓貓豎起耳朵聽了一會兒。','陽光剛好落在地毯上，這裡是最舒服的小角落。','黃貓貓把小球推到腳邊，自己玩得很開心。','今天也有好好生活呢。黃貓貓伸了個懶腰，繼續享受午後。','窗外的風輕輕吹過，黃貓貓的尾巴也跟著晃呀晃。'];
const IDLE_AUTONOMY_MS=30*60*1000;
const MEMORY_KEY='maplestar-companion-memory-v1';
function readCompanionMemory(){try{const v=JSON.parse(localStorage.getItem(MEMORY_KEY));if(v&&typeof v==='object')return {firstMetAt:Number.isFinite(v.firstMetAt)?v.firstMetAt:Date.now(),lastInteractionAt:Number.isFinite(v.lastInteractionAt)?v.lastInteractionAt:0,actionCounts:v.actionCounts&&typeof v.actionCounts==='object'?v.actionCounts:{},scrapbook:Array.isArray(v.scrapbook)?v.scrapbook.slice(-8):[]};}catch{}return {firstMetAt:Date.now(),lastInteractionAt:0,actionCounts:{},scrapbook:[]};}
let companionMemory=readCompanionMemory();
function saveCompanionMemory(action){const now=Date.now();companionMemory.lastInteractionAt=now;if(action){companionMemory.actionCounts[action]=(Number(companionMemory.actionCounts[action])||0)+1;const names={feed:'一起吃點心',play:'追逐小球',pat:'摸摸頭',clean:'洗香香',rest:'一起休息',hug:'抱抱',belly:'摸摸肚肚'};companionMemory.scrapbook.push({at:now,label:names[action]||'一起相處'});companionMemory.scrapbook=companionMemory.scrapbook.slice(-8);}try{localStorage.setItem(MEMORY_KEY,JSON.stringify(companionMemory));}catch{}renderCompanionMemory();}
function renderCompanionMemory(){const node=$('companion-memory');if(!node)return;const entries=Object.entries(companionMemory.actionCounts);const favourite=entries.sort((a,b)=>b[1]-a[1])[0];const days=togetherDays(companionMemory.firstMetAt,Date.now()),first=new Date(companionMemory.firstMetAt),now=new Date();const anniversary=first.getMonth()===now.getMonth()&&first.getDate()===now.getDate()&&now.getFullYear()>first.getFullYear();const recent=companionMemory.scrapbook.slice(-3).map(x=>x.label).join('、');node.textContent='我們一起生活第 '+days+' 天'+(anniversary?' · 今天是相遇紀念日 ♡':'')+(favourite?' · 最常一起：'+({feed:'吃點心',play:'玩小球',pat:'摸摸頭',clean:'洗香香',rest:'休息',hug:'抱抱',belly:'摸肚肚'}[favourite[0]]||'相處'):' · 正在累積第一段回憶')+(recent?' · 小小回憶：'+recent:'');}
const IDLE_DIALOGUE_INTERVAL=240000;
let holidayReminderActive=false;
let autonomousState='home';
function ambientContext(){
 const stage=$('pet-stage'),hour=Number(new Intl.DateTimeFormat('en',{timeZone:zone,hour:'2-digit',hourCycle:'h23'}).format(new Date()));
 return {hour,night:hour<6||hour>=19,afternoon:hour>=13&&hour<17,weather:stage?.dataset.weatherNow||stage?.dataset.weather||'cloudy',season:stage?.dataset.season||'spring'};
}
function chooseAutonomousState(longIdle=false){
 const c=ambientContext(),roll=Math.random();
 if(c.night){
  if(roll<(longIdle?.78:.58))return 'sleeping';
  return roll<.88?'stargazing':'tea_time';
 }
 if(['drizzle','rain','storm'].includes(c.weather)){
  if(roll<(longIdle?.62:.48))return 'watching_rain';
  return roll<.82?'tea_time':'exploring';
 }
 if(c.weather==='sunny'){
  if(roll<(longIdle?.48:.35))return 'exploring';
  return roll<.76?'sunbathing':c.afternoon?'tea_time':'playing';
 }
 if(c.afternoon&&roll<.35)return 'tea_time';
 if(c.season==='autumn'&&roll<.58)return 'exploring';
 return roll<(longIdle?.58:.42)?'exploring':'relaxing';
}
function setAutonomousState(state){
 autonomousState=state;
 const stage=$('pet-stage');
 if(!stage)return;
 if(state==='home'){
  delete stage.dataset.autonomous;
  return;
 }
 stage.dataset.autonomous=state;
 const ambientStories={sleeping:'在小屋睡了一場好夢',exploring:'森林探險：帶回一片漂亮葉子',playing:'自己追逐小球',relaxing:'在窗邊休息',affectionate:'靠過來蹭蹭手手',watching_rain:'坐在窗邊聽雨聲',sunbathing:'在暖暖的陽光下伸懶腰',tea_time:'為自己泡了一杯暖茶',stargazing:'在夜色裡看星星'};
 if(ambientStories[state]){companionMemory.scrapbook.push({at:Date.now(),label:ambientStories[state]});companionMemory.scrapbook=companionMemory.scrapbook.slice(-8);try{localStorage.setItem(MEMORY_KEY,JSON.stringify(companionMemory));}catch{}renderCompanionMemory();}
 const dialogue={sleeping:'黃貓貓打了個小呵欠，蜷進軟軟的墊子裡。呼吸慢慢變得平穩，做個好夢吧……💤',exploring:'黃貓貓沿著森林小徑散步。今天的天氣讓森林看起來有點不一樣，牠想帶片小葉子回家。🐾',playing:'黃貓貓正在追逐自己的小球，玩得不亦樂乎！🧶',relaxing:'黃貓貓在窗邊伸了個懶腰，尾巴輕輕晃動。',noticing_max:'聽到熟悉的腳步聲，黃貓貓抬起頭，眼睛亮了起來。♡',affectionate:'黃貓貓走到你旁邊坐下，輕輕蹭了蹭你的手。♡',watching_rain:'雨滴沿著窗戶慢慢滑下來。黃貓貓捧著臉，安靜地聽了一會兒雨聲。☔',sunbathing:'陽光剛好落在窗邊。黃貓貓瞇起眼睛，舒服地曬著暖暖的太陽。☀️',tea_time:'黃貓貓替自己泡了一杯熱茶，捧著小茶杯享受午後的安靜時光。🍵',stargazing:'夜空亮起一顆又一顆星星。黃貓貓抬頭看了好久，悄悄許下一個願望。🌙'};
 if(dialogue[state])$('dialogue').textContent=dialogue[state];
}
function checkIdleAutonomy(){
 if(autonomousState!=='home'||document.hidden||Date.now()-lastActivityAt<IDLE_AUTONOMY_MS)return;
 setAutonomousState(chooseAutonomousState(true));
}
function markPageActivity(){
 const now=Date.now();
 if(autonomousState!=='home'){
  setAutonomousState('noticing_max');
  setTimeout(()=>{if(autonomousState==='noticing_max')setAutonomousState('affectionate');},700);
  setTimeout(()=>{if(autonomousState==='affectionate')setAutonomousState('home');},2800);
 }
 lastActivityAt=now;
 lastPetInteractionAt=now;
}
function readPet(){try{const raw=localStorage.getItem(PET_KEY);return raw?validPet(JSON.parse(raw),Date.now()):null;}catch{petStorage=false;return null;}}
function savePet(){try{localStorage.setItem(PET_KEY,JSON.stringify(petState));petStorage=true;}catch{petStorage=false;} $('pet-save-note').textContent=petStorage?'照顧狀態儲存在此裝置 · 不影響遊戲內數值':'此瀏覽器無法儲存，狀態僅保留於此頁。';}
function moodOf(p){return p.happy>=85?'開心':p.happy<45?'安靜放鬆':'自在';}
// Banqiao, New Taipei City — Open-Meteo forecast API (no API key).
const WEATHER_KEY='maplestar-banqiao-weather-v1';
const WEATHER_URL='https://api.open-meteo.com/v1/forecast?latitude=25.0097&longitude=121.4591&current=temperature_2m,apparent_temperature,relative_humidity_2m,is_day,precipitation,weather_code,cloud_cover,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset&timezone=Asia%2FTaipei&forecast_days=1';
const WEATHER_REFRESH_MS=30*60*1000;
const WMO_WEATHER={
 0:{scene:'sunny',label:'晴朗',icon:'☀️'},1:{scene:'sunny',label:'大致晴朗',icon:'🌤️'},
 2:{scene:'cloudy',label:'局部多雲',icon:'⛅'},3:{scene:'cloudy',label:'陰天',icon:'☁️'},
 45:{scene:'fog',label:'有霧',icon:'🌫️'},48:{scene:'fog',label:'霧淞',icon:'🌫️'},
 51:{scene:'drizzle',label:'毛毛雨',icon:'🌦️'},53:{scene:'drizzle',label:'細雨',icon:'🌦️'},55:{scene:'drizzle',label:'密集細雨',icon:'🌧️'},
 56:{scene:'drizzle',label:'凍雨',icon:'🌧️'},57:{scene:'drizzle',label:'密集凍雨',icon:'🌧️'},
 61:{scene:'rain',label:'小雨',icon:'🌧️'},63:{scene:'rain',label:'中雨',icon:'🌧️'},65:{scene:'rain',label:'大雨',icon:'🌧️'},
 66:{scene:'rain',label:'凍雨',icon:'🌧️'},67:{scene:'rain',label:'強凍雨',icon:'🌧️'},
 71:{scene:'cold',label:'小雪',icon:'🌨️'},73:{scene:'cold',label:'中雪',icon:'🌨️'},75:{scene:'cold',label:'大雪',icon:'❄️'},77:{scene:'cold',label:'雪粒',icon:'❄️'},
 80:{scene:'rain',label:'短暫陣雨',icon:'🌦️'},81:{scene:'rain',label:'陣雨',icon:'🌧️'},82:{scene:'rain',label:'強陣雨',icon:'⛈️'},
 85:{scene:'cold',label:'陣雪',icon:'🌨️'},86:{scene:'cold',label:'強陣雪',icon:'🌨️'},
 95:{scene:'storm',label:'雷雨',icon:'⛈️'},96:{scene:'storm',label:'雷雨伴冰雹',icon:'⛈️'},99:{scene:'storm',label:'強雷雨伴冰雹',icon:'⛈️'}
};
function weatherForCode(code){return WMO_WEATHER[Number(code)]||{scene:'cloudy',label:'天氣變化中',icon:'☁️'};}
function readWeatherCache(){try{const v=JSON.parse(localStorage.getItem(WEATHER_KEY));if(v&&typeof v==='object'&&typeof v.date==='string'&&Number.isFinite(v.fetchedAt)&&Number.isFinite(v.code))return v;}catch{}return null;}
let weatherState=readWeatherCache(),weatherFetchInFlight=false,weatherLastError=false;
function renderWeather(){
 const stage=$('pet-stage'),node=$('pet-weather'),source=$('pet-weather-source');
 if(!stage)return;
 if(weatherState){
  const w=weatherForCode(weatherState.code),dailyW=weatherForCode(weatherState.dailyCode??weatherState.code),sameDay=weatherState.date===day();
  stage.dataset.weather=dailyW.scene;
  stage.dataset.weatherNow=w.scene;
  if(node){node.textContent='板橋 · '+w.icon+' '+w.label+(Number.isFinite(weatherState.temperature)?' '+Math.round(weatherState.temperature)+'°C':'');node.title='目前 '+w.label+' · 今日預報 '+dailyW.label+' · 高 '+Math.round(weatherState.high)+'°C · 低 '+Math.round(weatherState.low)+'°C · 降雨機率 '+Math.round(weatherState.rainChance||0)+'%';}
  if(source)source.textContent=(sameDay?'今日預報 '+dailyW.icon+' '+dailyW.label:'上次更新 '+weatherState.date)+' · 高 '+Math.round(weatherState.high)+'° / 低 '+Math.round(weatherState.low)+'°'+(weatherLastError?' · 天氣更新暫時失敗':'');
 }else{
  stage.dataset.weather='loading';
  if(node)node.textContent=weatherLastError?'板橋 · 天氣暫時無法取得':'板橋 · 正在讀取天氣…';
  if(source)source.textContent=weatherLastError?'保留中性小屋場景 · Open-Meteo':'即時天氣由 Open-Meteo 提供';
 }
}
async function fetchBanqiaoWeather(force=false){
 if(weatherFetchInFlight)return;
 const today=day();
 if(!force&&weatherState&&weatherState.date===today&&Date.now()-weatherState.fetchedAt<WEATHER_REFRESH_MS)return;
 weatherFetchInFlight=true;
 const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),10000);
 try{
  const response=await fetch(WEATHER_URL,{cache:'no-store',signal:controller.signal});
  if(!response.ok)throw new Error('Weather API HTTP '+response.status);
  const data=await response.json(),current=data.current,daily=data.daily;
  if(!current||!daily||!Number.isFinite(current.weather_code)||!Number.isFinite(current.temperature_2m)||!Array.isArray(daily.temperature_2m_max)||!Number.isFinite(daily.temperature_2m_max[0])||!Array.isArray(daily.temperature_2m_min)||!Number.isFinite(daily.temperature_2m_min[0]))throw new Error('Incomplete weather response');
  weatherState={date:today,fetchedAt:Date.now(),code:current.weather_code,temperature:current.temperature_2m,feelsLike:current.apparent_temperature,humidity:current.relative_humidity_2m,precipitation:current.precipitation,cloudCover:current.cloud_cover,windSpeed:current.wind_speed_10m,high:daily.temperature_2m_max[0],low:daily.temperature_2m_min[0],rainChance:daily.precipitation_probability_max?.[0]??0,dailyCode:daily.weather_code?.[0]??current.weather_code,sunrise:daily.sunrise?.[0]??null,sunset:daily.sunset?.[0]??null};
  try{localStorage.setItem(WEATHER_KEY,JSON.stringify(weatherState));}catch{}
  weatherLastError=false;
 }catch(error){
  weatherLastError=true;
  if(!weatherState)console.warn('Banqiao weather unavailable; showing neutral fallback.',error);
 }finally{
  clearTimeout(timeout);weatherFetchInFlight=false;renderWeather();
 }
}
function setEnvironment(){
 const now=new Date(),hour=Number(new Intl.DateTimeFormat('en',{timeZone:zone,hour:'2-digit',hourCycle:'h23'}).format(now)),month=Number(new Intl.DateTimeFormat('en',{timeZone:zone,month:'numeric'}).format(now));
 const stage=$('pet-stage');if(!stage)return;
 stage.dataset.time=hour<6||hour>=19?'night':hour<10?'morning':hour>=16?'evening':'day';
 stage.dataset.season=month<=2?'winter':month<=5?'spring':month<=8?'summer':month<=11?'autumn':'winter';
 renderWeather();
}
function renderPet(){renderGrowth(petState);for(const [id,value] of [['hp',petState.hp],['mp',petState.mp],['happy',petState.happy],['hygiene',petState.hygiene]]){const n=Math.round(value);$(id).value=value;$(id+'text').textContent=n+'%';}$('pet-day').textContent='陪伴第 '+togetherDays(petState.startedAt,Date.now())+' 天';$('pet-level').textContent='Lv. '+(1+Math.floor(petState.xp/100))+' · '+petState.xp%100+'/100 XP';$('pet-mood').textContent=moodOf(petState);$('pet-play').disabled=false;$('pet-play').title='隨時都可以一起玩，不消耗照顧數值';$('pet-stage').dataset.mood=petState.happy>=85?'happy':'normal';setEnvironment();}
function refreshPet(){const saved=readPet();if(saved&&saved.updatedAt>=petState.updatedAt)petState=saved;petState=advancePet(petState,Date.now());renderPet();savePet();}
function interactPet(action){markPageActivity();holidayReminderActive=false;$('dialogue').classList.remove('holiday-reminder');const saved=readPet();if(saved&&saved.updatedAt>=petState.updatedAt)petState=saved;const r=petAction(petState,action,Date.now());petState=r.state;renderPet();savePet();saveCompanionMemory(action);$('dialogue').textContent=r.message;const stage=$('pet-stage');stage.dataset.action='idle';void stage.offsetWidth;stage.dataset.action=action;$('pet-effect').textContent=r.effect;clearTimeout(petAnimation);petAnimation=setTimeout(()=>{stage.dataset.action='idle';$('pet-effect').textContent='';},1300);}
petState=advancePet(readPet()||petState,Date.now());companionMemory.firstMetAt=Math.min(companionMemory.firstMetAt,petState.startedAt);try{localStorage.setItem(MEMORY_KEY,JSON.stringify(companionMemory));}catch{}renderPet();savePet();renderCompanionMemory();
fetchBanqiaoWeather();
setInterval(()=>fetchBanqiaoWeather(),WEATHER_REFRESH_MS);
setInterval(setEnvironment,60000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)fetchBanqiaoWeather();});
for(const action of ['feed','play','pat','clean','rest','hug','belly'])$('pet-'+action).addEventListener('click',()=>interactPet(action));
setInterval(refreshPet,60000);document.addEventListener('visibilitychange',()=>{if(!document.hidden){refreshPet();markPageActivity();}});
['pointerdown','keydown','touchstart','scroll'].forEach(type=>document.addEventListener(type,markPageActivity,{passive:true,capture:true}));window.addEventListener('focus',markPageActivity);
setInterval(checkIdleAutonomy,15000);
setInterval(()=>{if(document.hidden||autonomousState!=='home'||Date.now()-lastActivityAt<120000)return;const state=chooseAutonomousState(false);setAutonomousState(state);setTimeout(()=>{if(autonomousState===state)setAutonomousState('home');},45000);},120000);
setInterval(()=>{if(document.hidden||autonomousState!=='home'||holidayReminderActive||Date.now()-lastPetInteractionAt<IDLE_DIALOGUE_INTERVAL)return;const line=idleAffectionLines[idleAffectionIndex++%idleAffectionLines.length];$('dialogue').textContent=line;lastPetInteractionAt=Date.now();},15000);window.addEventListener('storage',e=>{if(e.key===PET_KEY&&e.newValue){try{const incoming=validPet(JSON.parse(e.newValue),Date.now());if(incoming.updatedAt>=petState.updatedAt){petState=advancePet(incoming,Date.now());renderPet();}}catch{}}if(e.key===MEMORY_KEY){companionMemory=readCompanionMemory();renderCompanionMemory();}});
// Independent daily and weekly task state, using the existing Asia/Taipei calendar.
const dailyBase=['完成每日活動任務','領取活動獎勵','記得喝水'];
const weeklyQuests=['攻略周王','領取周王獎勵','記得分寶','完成一條龍'];
// MapleStar weekly reset: Thursday 08:00 Asia/Taipei (also Singapore).
function questDate(now=Date.now()){return petDate(now-8*HOUR);}
function weekStart(now=Date.now()){const shiftedDate=questDate(now),n=ordinal(shiftedDate),dow=new Date(n*86400000).getUTCDay();return new Date((n-((dow+3)%7))*86400000).toISOString().slice(0,10);}
function weekEnd(start){return new Date((ordinal(start)+7)*86400000).toISOString().slice(0,10);}
const dailyState={period:'',key:'',items:[],done:[],root:'quests'};
const weeklyState={period:'',key:'',items:weeklyQuests,done:[],root:'weekly-quests'};
function readQuestState(key,size){try{const v=JSON.parse(localStorage.getItem(key));if(Array.isArray(v)&&v.length===size&&v.every(x=>typeof x==='boolean'))return v;}catch{}return null;}
function writeQuestState(state){try{localStorage.setItem(state.key,JSON.stringify(state.done));}catch{}}
function renderQuestState(state){const root=$(state.root),period=state.period;root.replaceChildren();state.items.forEach((q,i)=>{const label=document.createElement('label'),box=document.createElement('input'),name=document.createElement('span');box.type='checkbox';box.checked=state.done[i];if(state===dailyState&&i===0){name.append(document.createTextNode('陪伴'));const strong=document.createElement('strong');strong.textContent='黃貓貓';name.append(strong);}else name.textContent=q;box.onchange=()=>{refreshQuestPeriods();if(period!==state.period)return;state.done[i]=box.checked;writeQuestState(state);};label.append(box,name);root.append(label);});}
function loadQuestState(state,period){state.period=period;state.key=(state===dailyState?'maple-daily-quests-v2-':'maple-weekly-quests-v2-')+period;state.items=state===dailyState?dailyBase:weeklyQuests;let stored=readQuestState(state.key,state.items.length);
 if(!stored){stored=state.items.map(()=>false);if(state===dailyState){let legacy=null;try{const sameKey=JSON.parse(localStorage.getItem(state.key));if(Array.isArray(sameKey)&&sameKey.length>=4)legacy=sameKey;}catch{}if(!legacy)legacy=readQuestState('maple-quests-'+period,5);if(legacy)stored=[!!legacy[1],!!legacy[2],!!legacy[3]];}else if(period==='2026-12-24'){stored=readQuestState('maple-weekly-quests-v1-2026-12-21',4)||stored;}state.done=stored;writeQuestState(state);}else state.done=stored;
 renderQuestState(state);
}
function refreshQuestPeriods(){const today=questDate(),weeklyStart=weekStart();if(dailyState.period!==today)loadQuestState(dailyState,today);if(weeklyState.period!==weeklyStart)loadQuestState(weeklyState,weeklyStart);}
refreshQuestPeriods();setInterval(refreshQuestPeriods,60000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshQuestPeriods();});
window.addEventListener('storage',e=>{for(const state of [dailyState,weeklyState]){if(e.key===state.key){const incoming=readQuestState(state.key,state.items.length);if(incoming){state.done=incoming;renderQuestState(state);}}}});
const TAIWAN_HOLIDAYS=[{"name":"中華民國開國紀念日","start":"2027-01-01","end":"2027-01-03","days":3},{"name":"除夕及春節","start":"2027-02-04","end":"2027-02-10","days":7,"note":"農曆初一、初二逢週末，2/9、2/10 補假。"},{"name":"和平紀念日","start":"2027-02-27","end":"2027-03-01","days":3,"note":"2/28 適逢星期日，3/1 補假。"},{"name":"兒童節及清明節","start":"2027-04-03","end":"2027-04-06","days":4,"note":"兒童節 4/4 適逢星期日，4/6 補假。"},{"name":"勞動節","start":"2027-04-30","end":"2027-05-02","days":3,"note":"5/1 適逢星期六，4/30 補假。"},{"name":"國慶日","start":"2027-10-09","end":"2027-10-11","days":3,"note":"10/10 適逢星期日，10/11 補假。"},{"name":"臺灣光復暨金門古寧頭大捷紀念日","start":"2027-10-23","end":"2027-10-25","days":3},{"name":"行憲紀念日","start":"2027-12-24","end":"2027-12-26","days":3,"note":"12/25 適逢星期六，12/24 補假。"},{"name":"2028 元旦補假","start":"2027-12-31","end":"2028-01-02","days":3,"note":"117 年元旦適逢星期六，於 2027/12/31 補假。"}];
function renderTaiwanHolidayReminder(){
 const today=day(),todayOrdinal=ordinal(today);
 const active=TAIWAN_HOLIDAYS.find(h=>ordinal(h.start)<=todayOrdinal&&ordinal(h.end)>=todayOrdinal);
 const upcoming=TAIWAN_HOLIDAYS.find(h=>ordinal(h.start)>todayOrdinal);
 const holiday=active||upcoming;
 const node=$('dialogue');if(!holiday||!node)return;
 const fmt=new Intl.DateTimeFormat('zh-TW',{timeZone:zone,month:'numeric',day:'numeric'});
 const start=new Date(holiday.start+'T12:00:00+08:00');
 const end=new Date(holiday.end+'T12:00:00+08:00');
 const range=holiday.start===holiday.end?fmt.format(start):fmt.format(start)+'–'+fmt.format(end);
 const days=ordinal(holiday.start)-todayOrdinal;
 let message;
 if(active)message='羅貓貓～台灣「'+holiday.name+'」正在放假中（'+range+'）！記得好好休息，也留一點時間陪黃貓貓玩嘛～♡';
 else if(days===3)message='羅貓貓～提醒你！台灣「'+holiday.name+'」三天後就開始放假啦（'+range+'）！記得確認 Max 的放假安排，先把休息和冒險時間留起來喔～♡';
 else if(days===1)message='羅貓貓～台灣「'+holiday.name+'」明天就開始啦（'+range+'）！記得確認 Max 的放假安排喔～♡';
 else message='羅貓貓～下一個台灣假期是「'+holiday.name+'」（'+range+'），還有 '+days+' 天！先把休息和冒險時間留起來吧～♡';
 node.textContent=message;
 node.classList.add('holiday-reminder');
 holidayReminderActive=true;
}
renderTaiwanHolidayReminder();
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




