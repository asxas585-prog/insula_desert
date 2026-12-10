// Resolve the browser's vendored Three.js for model tests, without a second package.
const base=new URL('../public/',import.meta.url);
export function resolve(specifier,context,next){
 if(specifier==='three')return{url:new URL('vendor/three.module.js',base).href,shortCircuit:true};
 if(specifier.startsWith('three/addons/'))return{url:new URL('addons/'+specifier.slice(13),base).href,shortCircuit:true};
 return next(specifier,context);
}
