import {G,D,now,send,announce} from './state.js';
import {familyOf,officer} from './families.js';
import {FAMILY,familyLevel} from '../public/rpg/family-rules.js';
import {spawnMob} from './combat.js';
import {capture,cityInfo} from './campaign.js';
const battles=new Map();
const alive=ids=>ids.filter(id=>{const m=G.mobs.get(id);return m&&m.hp>0&&!m.kneel;});
export function familySiege(p,city){
 const f=familyOf(p.char),C=G.world.cities.find(c=>c.id===city),s=G.W.cityState?.[city];
 const fail=text=>send(p,{type:'log',text,kind:'warn'});
 if(!f||!officer(f,p.char))return fail('Штурм начинает глава или помощник семьи.');
 if(!C||!s||city==='messana')return fail('Мессину нельзя захватить.');
 if(!p.alive||p.inst||p.ship||Math.hypot(p.x-C.x,p.z-C.z)>C.R+80)return fail('Подойдите к городу пешком.');
 if(s.family===f.id)return fail('Город уже принадлежит вашей семье.');
 if(battles.has(city)||s.familySiege||cityInfo()[city]?.assault)return fail('За город уже идёт бой.');
 if((s.familyProtectedUntil||0)>now())return fail('После последнего штурма действует получасовое перемирие.');
 const players=[...G.players.values()].filter(q=>q.alive&&!q.inst&&familyOf(q.char)?.id===f.id&&Math.hypot(q.x-C.x,q.z-C.z)<C.R+150);
 const level=Math.max(1,Math.min(10,Math.round(players.reduce((n,q)=>n+q.char.level,0)/Math.max(1,players.length)*.65)+1));
 const ids=[],count=Math.min(18,6+players.length*2),forum=C.layout.find(b=>['forum','forum_m'].includes(b.type))||C;
 for(let i=0;i<count+1;i++){
  const a=i/count*Math.PI*2,r=i===count?0:18+(i%3)*4,type=i===count?'punic_officer':i%3===0?'punic_slinger':'punic_inf';
  const m=spawnMob(type,forum.x+Math.sin(a)*r,forum.z+Math.cos(a)*r,{lvl:level,leash:C.R+35,src:{kind:'familySiege',city}});if(!m)continue;
  m.familyAttack=f.id;m.faction='familyGuard';m.gname=`Гарнизон ${C.name}`;m.kneelDone=true;ids.push(m.id);
 }
 if(!ids.length)return fail('Не удалось подготовить гарнизон. Попробуйте позже.');
 battles.set(city,{family:f.id,ids,until:now()+FAMILY.siegeSeconds});s.familySiege={family:f.id,name:f.name,until:now()+FAMILY.siegeSeconds};
 announce('siege',`⚔ Семья «${f.name}» штурмует ${C.name}! Победите весь гарнизон за 15 минут.`);G.dirtyWorld=true;
}
export function siegeTick(){
 for(const [city,battle] of battles){
  const f=G.W.families?.[battle.family],C=G.world.cities.find(c=>c.id===city),s=G.W.cityState[city];
  const nearby=f&&[...G.players.values()].some(p=>p.alive&&!p.inst&&familyOf(p.char)?.id===f.id&&Math.hypot(p.x-C.x,p.z-C.z)<C.R+150);
  if(f&&!alive(battle.ids).length&&nearby){
   if(s.owner!=='rome')capture(C);
   s.family=f.id;s.familyProtectedUntil=now()+FAMILY.cityCooldown;f.xp+=180;
   const names=Object.values(G.chars).filter(c=>familyOf(c)?.id===f.id);
   for(const c of names)c.familyCaptures=(c.familyCaptures||0)+1;
   announce('capture',`🏛 ${C.name} теперь под управлением семьи «${f.name}». Мессина остаётся неприкосновенной.`);
   G.dirtyRoster=true;
  }else if(f&&now()<battle.until&&nearby)continue;
  else announce('siege',`🛡 Семейный штурм ${C.name} завершился без захвата.`);
  for(const id of battle.ids)G.mobs.delete(id);delete s.familySiege;battles.delete(city);G.dirtyWorld=true;
  for(const p of G.players.values())if(p.char?.familyId===battle.family)p.dirtyChar=true;
 }
}
export function clearSieges(){battles.clear();for(const s of Object.values(G.W.cityState||{}))delete s.familySiege;}
