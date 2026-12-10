import crypto from 'node:crypto';
import {G,D,now,send,announce,addRes,canTake,hasAll,payAll} from './state.js';
import {FAMILY,FAMILY_SHOP,FAMILY_QUESTS,familyLevel,familyMintCap,familyMemberCap,validHeraldry,DEFAULT_HERALDRY} from '../public/rpg/family-rules.js';
const combatSession=crypto.randomUUID();
const all=()=>G.W.families||(G.W.families={});
export function familyOf(c){const f=c&&all()[c.familyId];return f&&Object.hasOwn(f.members||{},c.id)?f:null;}
export const officer=(f,c)=>!!f&&['leader','officer'].includes(f.members[c.id]?.role);
const say=(p,text,kind='info')=>send(p,{type:'log',text,kind});
function dirty(f,world=false){for(const p of G.players.values())if(p.char&&(p.char.familyId===f?.id||f?.invites?.[p.char.id]))p.dirtyChar=true;if(world){G.dirtyWorld=true;G.dirtyRoster=true;}}
function record(f,c,text){G.dirtyWorld=true;(f.history||=[]).unshift({at:now(),by:c.name,text});f.history=f.history.slice(0,30);dirty(f);}
function daily(f){const day=G.W.day||1;if(f.day!==day){f.day=day;f.quests={};f.seen=[];f.purchases={};}}
export function progress(p,event,data={}){
 const f=familyOf(p?.char);if(!f)return;daily(f);
 const unique=event==='kill'?`kill:${combatSession}:${data.mob?.id}`:event==='camp'?`camp:${data.camp}:${G.W.camps?.[data.camp]?.destroyedAt}`:null;
 if(unique){if(f.seen.includes(unique))return;f.seen.push(unique);f.seen=f.seen.slice(-2000);}
 for(const q of FAMILY_QUESTS){
  if(q.event!==event||f.quests[q.id]?.done)continue;
  if(q.id==='pirates'&&D.ENEMIES[data.type]?.faction!=='pirate')continue;
  const amount=event==='gather'?Math.max(0,Math.floor(data.n||0)):1;if(!amount)continue;
  const s=f.quests[q.id]||(f.quests[q.id]={n:0,done:false});s.n=Math.min(q.need,s.n+amount);
  if(s.n>=q.need){s.done=true;f.xp+=q.xp;f.completed++;f.den+=q.den;record(f,p.char,`Выполнено: ${q.name}. +${q.xp} опыта, +${q.den} ден. в казну, лимит чеканки вырос.`);}
  dirty(f);
 }
}
export function familiesTick(){const t=now();for(const f of Object.values(all())){if(f.day!==(G.W.day||1)){daily(f);dirty(f);}for(const [id,invite] of Object.entries(f.invites)){if(invite.until>t)continue;delete f.invites[id];for(const p of G.players.values())if(p.char?.id===id)p.dirtyChar=true;}}}
export function familyPublic(f){return{id:f.id,name:f.name,level:familyLevel(f.xp),members:Object.keys(f.members).length,heraldry:f.heraldry,cities:Object.entries(G.W.cityState||{}).filter(([,s])=>s.family===f.id).map(([id])=>id)};}
export const directory=()=>Object.values(all()).map(familyPublic);
export function familyPacket(c){
 const f=familyOf(c),invites=Object.values(all()).filter(f=>f.invites?.[c.id]?.until>now()).map(f=>({id:f.id,name:f.name}));
 if(!f)return {invites,own:null};daily(f);
 return{invites,own:{...familyPublic(f),xp:f.xp,completed:f.completed,den:f.den,coins:f.coins,issued:f.issued,cap:familyMintCap(f),memberCap:familyMemberCap(f),wallet:f.wallets[c.id]||0,role:f.members[c.id].role,leader:f.leader,
 members:Object.entries(f.members).map(([id,m])=>({id,name:G.chars[id]?.name||'Гражданин',role:m.role,online:[...G.players.values()].find(p=>p.char?.id===id)?.id||null,wallet:f.wallets[id]||0})),
 quests:FAMILY_QUESTS.map(q=>({...q,n:f.quests[q.id]?.n||0,done:!!f.quests[q.id]?.done})),history:f.history||[],cloak:c.familyCloak===f.id}};
}
export function familyLook(c){const f=familyOf(c);return f&&!c.hideFamilyCloak&&c.familyCloak===f.id?{id:f.id,...f.heraldry}:null;}
export function sailLook(s){const c=G.chars[s.owner],f=familyOf(c);return f&&s.sailFamily===f.id?{id:f.id,...f.heraldry}:null;}
export function familyMsg(p,m){
 const c=p.char;if(!c||!p.alive||p.inst)return;let f=familyOf(c);const amount=Number(m.n);
 if(m.type==='familyCreate'){
  const name=String(m.name||'').trim().slice(0,30);if(f)return say(p,'Вы уже в семье.','warn');
  if(name.length<3||Object.values(all()).some(f=>f.name.toLocaleLowerCase()===name.toLocaleLowerCase()))return say(p,'Выберите свободное название от 3 до 30 символов.','warn');
  if(c.den<FAMILY.createCost)return say(p,`Создание семьи стоит ${FAMILY.createCost} денариев.`,'warn');
  c.den-=FAMILY.createCost;const id='family-'+crypto.randomUUID();
  f=all()[id]={id,name,leader:c.id,members:{[c.id]:{role:'leader'}},invites:{},wallets:{[c.id]:0},xp:0,completed:0,coins:0,issued:0,den:0,heraldry:{...DEFAULT_HERALDRY},history:[]};c.familyId=id;record(f,c,'Основана семья.');dirty(f,true);return;
 }
 if(m.type==='familyAccept'){
  if(f)return say(p,'Сначала выйдите из нынешней семьи.','warn');const invited=all()[m.fid];
  if(!invited||!(invited.invites?.[c.id]?.until>now()))return say(p,'Приглашение истекло.','warn');
  if(Object.keys(invited.members).length>=familyMemberCap(invited))return say(p,'В семье нет свободных мест.','warn');
  delete invited.invites[c.id];invited.members[c.id]={role:'member'};invited.wallets[c.id]||=0;c.familyId=invited.id;record(invited,c,'Вступил(а) в семью.');dirty(invited,true);return;
 }
 if(!f)return say(p,'Для этого вступите в семью.','warn');daily(f);
 if(m.type==='familyInvite'){
  if(!officer(f,c))return say(p,'Приглашать могут глава и помощники.','warn');
  const target=G.players.get(Number(m.player));if(!target?.char||target.char===c||familyOf(target.char))return say(p,'Выберите свободного игрока онлайн.','warn');
  f.invites[target.char.id]={by:c.id,until:now()+FAMILY.inviteSeconds};target.dirtyChar=true;dirty(f);return say(target,`${c.name} приглашает вас в семью «${f.name}». Откройте «Семья» (F2).`);
 }
 if(m.type==='familyLeave'||m.type==='familyKick'){
  const target=m.type==='familyLeave'?c.id:m.member;
  if(!Object.hasOwn(f.members,target)||target!==c.id&&(!officer(f,c)||f.members[target].role!=='member'&&c.id!==f.leader))return say(p,'Недостаточно прав.','warn');
  if(target===f.leader&&Object.keys(f.members).length>1)return say(p,'Передайте главенство другому участнику.','warn');
  f.coins+=f.wallets[target]||0;delete f.wallets[target];delete f.members[target];if(G.chars[target]){delete G.chars[target].familyId;delete G.chars[target].familyCloak;}
  for(const q of G.players.values())if(q.char?.id===target)q.dirtyChar=true;
  if(!Object.keys(f.members).length){for(const s of Object.values(G.W.cityState||{}))if(s.family===f.id)delete s.family;delete all()[f.id];G.dirtyWorld=true;G.dirtyRoster=true;}else{record(f,c,'Изменён состав семьи.');dirty(f,true);}return;
 }
 if(m.type==='familyRole'){
  if(c.id!==f.leader||!Object.hasOwn(f.members,m.member)||m.member===c.id||!['leader','officer','member'].includes(m.role))return;
  if(m.role==='leader'){f.members[c.id].role='officer';f.leader=m.member;}f.members[m.member].role=m.role;record(f,c,'Назначены семейные роли.');return;
 }
 if(m.type==='familyHeraldry'){
  if(!officer(f,c)||!validHeraldry(m.heraldry))return;f.heraldry={color:m.heraldry.color,ink:m.heraldry.ink,symbol:m.heraldry.symbol,pattern:m.heraldry.pattern};record(f,c,'Изменены герб и семейные цвета.');G.dirtyRoster=true;dirty(f,true);return;
 }
 if(m.type==='familyCloak'){
  if(c.familyCloak!==f.id)return say(p,'Сначала получите плащ в семейном магазине.','warn');c.hideFamilyCloak=!c.hideFamilyCloak;p.dirtyChar=true;G.dirtyRoster=true;return;
 }
 if(m.type==='familySail'){
  const s=G.W.ships.find(s=>s.id===Number(m.sid)&&s.owner===c.id);if(!s||Math.hypot(s.x-p.x,s.z-p.z)>D.SHIPS[s.type].len/2+15)return say(p,'Подойдите к своему кораблю.','warn');
  if(['scapha','barca'].includes(s.type))return say(p,'У этого корабля нет паруса.','warn');s.sailFamily=m.off?null:f.id;dirty(f,true);return;
 }
 if(['familyDeposit','familyWithdraw','familyMint','familyAllocate'].includes(m.type)){
  if(!Number.isSafeInteger(amount)||amount<1||amount>1000000)return;
  if(m.type==='familyDeposit'){if(c.den<amount)return say(p,'Недостаточно денариев.','warn');c.den-=amount;f.den+=amount;record(f,c,`Внёс(ла) ${amount} ден. в казну.`);}
  else{
   if(!officer(f,c))return say(p,'Эта операция доступна главе и помощникам.','warn');
   if(m.type==='familyWithdraw'){if(f.den<amount)return say(p,'В казне недостаточно денариев.','warn');f.den-=amount;c.den+=amount;record(f,c,`Взял(а) ${amount} ден. из казны.`);}
   if(m.type==='familyMint'){
    const silver=Math.ceil(amount/25);if(f.issued+amount>familyMintCap(f))return say(p,'Достигнут общий лимит эмиссии. Повышайте уровень и выполняйте задания.','warn');
    if(f.den<amount||!hasAll(c,{silver}))return say(p,`Нужно ${amount} ден. из казны и ${silver} серебра у чеканщика.`,'warn');
    f.den-=amount;payAll(c,{silver});f.coins+=amount;f.issued+=amount;record(f,c,`Отчеканено ${amount} семейных монет.`);
   }
   if(m.type==='familyAllocate'){if(!Object.hasOwn(f.members,m.member)||f.coins<amount)return say(p,'Не хватает монет или участник вышел.','warn');f.coins-=amount;f.wallets[m.member]=(f.wallets[m.member]||0)+amount;record(f,c,`Выдано ${amount} монет: ${G.chars[m.member]?.name||'участник'}.`);}
  }p.dirtyChar=true;return;
 }
 if(m.type==='familyBuy'){
  const item=FAMILY_SHOP[m.k],balance=f.wallets[c.id]||0;if(!item||balance<item.price)return say(p,'Не хватает семейных монет на личном счёте.','warn');
  if(m.k==='blueprint'&&f.purchases[c.id+':blueprint'])return say(p,'Этот чертёж уже куплен сегодня.','warn');
  if(m.k==='cloak'&&c.familyCloak===f.id)return say(p,'Фамильный плащ уже получен.','warn');
  if(m.k==='supplies'&&(canTake(c,'bread',10)<10||canTake(c,'bandage',5)<5||canTake(c,'bread',10)*D.RES.bread.w+canTake(c,'bandage',5)*D.RES.bandage.w>D.derived(c).bag-(Object.entries(c.bag).reduce((a,[k,n])=>a+(D.RES[k]?.w||0)*n,0))))return say(p,'Освободите место для всего набора припасов.','warn');
  f.wallets[c.id]=balance-item.price;
  if(m.k==='blueprint'){c.quadScraps=(c.quadScraps||0)+4;f.purchases[c.id+':blueprint']=true;}
  if(m.k==='cloak'){c.familyCloak=f.id;c.hideFamilyCloak=false;G.dirtyRoster=true;}
  if(m.k==='supplies'){addRes(c,'bread',10);addRes(c,'bandage',5);}
  record(f,c,`Куплено: ${item.name} (${item.price} монет).`);p.dirtyChar=true;return;
 }
}
