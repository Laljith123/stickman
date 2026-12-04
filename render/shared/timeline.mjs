// Deterministic shared timing and transform helpers. No randomness or per-frame allocations of scene geometry here.
export const clamp=x=>Math.max(0,Math.min(1,x));
export const ease=x=>{x=clamp(x);return x*x*(3-2*x)};
export const lerp=(a,b,u)=>a+(b-a)*u;
export function beatAt(frame){const f=Math.max(0,Math.min(1799,Math.trunc(frame))),index=Math.floor(f/60);return {index,chapter:Math.floor(index/3),localFrame:f%60,u:(f%60)/59,t:f/30};}
export function orbitPosition(target,radius,angle,elevation){return [target[0]+radius*Math.cos(elevation)*Math.sin(angle),target[1]+radius*Math.sin(elevation),target[2]+radius*Math.cos(elevation)*Math.cos(angle)];}
export function buildingPose(p){p=clamp(p);if(p<1/3)return {x:0,z:52*ease(p*3),yaw:0};if(p<2/3)return {x:0,z:52,yaw:Math.PI/2*ease(p*3-1)};return {x:-100*ease(p*3-2),z:52,yaw:Math.PI/2};}
// Coordinates are feet in this illustrative plan; conversion and scene scale are the renderer's responsibility.
