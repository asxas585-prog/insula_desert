import {SHIPS,RES} from './data.js';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const PROFILES={scapha:{oars:2,rows:1,color:'#b49264',small:true},barca:{oars:0,rows:0,color:'#987351',fishing:true},corbita:{oars:0,rows:0,color:'#a77e4c',merchant:true},liburna:{oars:6,rows:1,color:'#a95b48'},trireme:{oars:8,rows:3,color:'#9e4b40'},quadrireme:{oars:8,rows:4,color:'#87604d'},penteres:{oars:9,rows:5,color:'#7e4642'}};
// Small native vector illustrations: no extra WebGL context, image downloads or per-frame work.
const thumbnails=new Map();
export function shipThumbnail(type){
 if(thumbnails.has(type))return thumbnails.get(type);
 const p=PROFILES[type]||PROFILES.scapha,def=SHIPS[type];if(!def)return '';
 let oars='';for(let row=0;row<p.rows;row++)for(let i=0;i<p.oars;i++){const x=37+i*(88/Math.max(1,p.oars-1)),y=67+row*2;oars+=`<path d="M${x} ${y} l-13 13" stroke="#d5b986" stroke-width="${row===0?2:1}" opacity="${1-row*.12}"/>`;}
 const rig=p.small?'':`<path d="M78 64V16 M48 24h60" stroke="#d5b986" stroke-width="2.5"/><path d="M53 27 Q78 ${p.merchant?16:31} 105 27 L105 54 Q77 61 53 53Z" fill="${p.fishing?'#aaa489':'#e5d7b6'}" stroke="#a99572"/><path d="M79 19v-8l18 4-18 5" fill="${p.merchant?'#668c8a':'#ab5146'}"/>`;
 const hull=p.small?'M31 63Q81 69 132 58L119 72Q76 86 43 73Z':'M17 59Q77 75 147 50L135 75Q78 91 33 76Z';
 const extras=p.merchant?'<path d="M42 60V49h15v14m4-1V51h15v14" fill="#bca06e" stroke="#6c523b"/>':p.fishing?'<path d="M119 60l21-18m-5 0 7-3-3 7" stroke="#ccb99a" stroke-width="2"/><ellipse cx="49" cy="61" rx="9" ry="4" fill="#b5b39a"/>':p.small?'':`<path d="M135 73l20-4-16-3" fill="#bda270"/><path d="M37 59h96v5H37Z" fill="#c9ab7f"/>`;
 const svg=`<svg class="ship-thumb" viewBox="0 0 160 96" role="img" aria-label="${esc(def.name)}"><title>${esc(def.name)}</title><rect x="1" y="1" width="158" height="94" rx="12" fill="#1e3037"/><path d="M12 82q17-6 34 0t34 0t34 0t34 0 M24 90q16-4 32 0t32 0t32 0" fill="none" stroke="#5d898e" opacity=".55"/>${rig}<path d="${hull}" fill="${p.color}" stroke="#d1b684" stroke-width="1.2"/>${extras}${oars}<path d="M31 69q48 14 107-5" fill="none" stroke="#d3ae79" opacity=".6"/></svg>`;
 thumbnails.set(type,svg);return svg;
}
export function shipOverview(s){
 const def=SHIPS[s.type],cargo=Object.entries(s.cargo||{}).reduce((sum,[k,n])=>sum+(RES[k]?.w||1)*n,0);
 const hp=Math.max(0,Math.round(s.hp||0)),max=Math.max(1,s.maxHp||def.hp);
 return `${shipThumbnail(s.type)}<span class="ship-identity"><strong>${esc(s.name||def.name)}</strong><small>${esc(def.name)} · ${s.route?'торговый путь':s.berth?'у причала':'в море'}</small><span class="ship-metrics"><span class="${hp<max*.35?'ship-damaged':''}">Прочность ${hp}/${max}</span><span>Трюм ${Math.round(cargo)}/${def.cargo}</span><span>Ящики ${(s.crates||[]).length}/${def.crates}</span></span></span><span class="ship-chevron" aria-hidden="true">⌄</span>`;
}
export function filterFleet(ships,query=''){
 const q=query.trim().toLocaleLowerCase('ru');
 return ships.filter(s=>SHIPS[s.type]&&(!q||`${s.name||''} ${SHIPS[s.type].name}`.toLocaleLowerCase('ru').includes(q))).sort((a,b)=>String(a.name||'').localeCompare(String(b.name||''),'ru')||a.id-b.id);
}
export const shipFolds=new Map();
export function shipFold(key,title,body,open=false,cls='ship-section'){
 const expanded=shipFolds.has(key)?shipFolds.get(key):open;
 return `<details class="${cls}" data-ship-fold="${esc(key)}" ${expanded?'open':''}><summary id="shipfold-${esc(key)}">${title}</summary><div class="ship-fold-body">${body}</div></details>`;
}
export function foldShipBody(html,id){
 const parts=html.split(/<h3 class="sec">([^<]+)<\/h3>/g);let result=parts[0];
 for(let i=1;i<parts.length;i+=2)result+=shipFold(`ship:${id}:${i}`,esc(parts[i]),parts[i+1],i===1);
 return `<div class="ship-panel">${result}</div>`;
}
