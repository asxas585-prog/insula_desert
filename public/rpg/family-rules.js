export const FAMILY = {createCost:300,maxLevel:10,inviteSeconds:600,siegeSeconds:900,cityCooldown:1800,baseRespawn:1800};
export const familyLevel = xp => Math.min(FAMILY.maxLevel,1+Math.floor(Math.sqrt(Math.max(0,xp)/180)));
export const familyMintCap = f => familyLevel(f.xp||0)*1000+(f.completed||0)*250;
export const familyMemberCap = f => Math.min(32,8+familyLevel(f.xp||0)*2);
export const FAMILY_SHOP = {
 blueprint:{name:'Полный чертёж квадриремы',price:120,desc:'Четыре лоскута — на строительство одной квадриремы. Не больше одного на участника за игровой день.'},
 cloak:{name:'Фамильный плащ',price:40,desc:'Плащ с цветом и гербом вашей семьи. Косметический предмет, без боевых бонусов.'},
 supplies:{name:'Походные припасы',price:25,desc:'10 хлеба и 5 перевязок.'},
};
export const FAMILY_QUESTS = [
 {id:'gather',name:'Общее хозяйство',desc:'Добудьте вместе 100 единиц сырья.',event:'gather',need:100,xp:80,den:100},
 {id:'trade',name:'Торговый дом',desc:'Продайте торговцам 3 ящика.',event:'familyTrade',need:3,xp:100,den:140},
 {id:'pirates',name:'Охотники на пиратов',desc:'Победите 8 пиратов на суше.',event:'kill',need:8,xp:100,den:120},
 {id:'camp',name:'Совместный поход',desc:'Разгромите лагерь или пиратскую базу.',event:'camp',need:1,xp:140,den:180},
];
export const HERALDRY_SYMBOLS = {eagle:'Орёл',wolf:'Волк',lion:'Лев',anchor:'Якорь',laurel:'Лавр',sun:'Солнце'};
export const HERALDRY_PATTERNS = {plain:'Одно поле',split:'Два поля',cross:'Крест',diagonal:'Перевязь'};
export function validHeraldry(v){return !!v&&/^#[a-f0-9]{6}$/i.test(v.color||'')&&/^#[a-f0-9]{6}$/i.test(v.ink||'')&&Object.hasOwn(HERALDRY_SYMBOLS,v.symbol)&&Object.hasOwn(HERALDRY_PATTERNS,v.pattern);}
export const DEFAULT_HERALDRY={color:'#853e36',ink:'#ead6a4',symbol:'eagle',pattern:'plain'};
