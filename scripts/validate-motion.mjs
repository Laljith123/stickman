import {readFile,writeFile,mkdir} from "node:fs/promises";
const source=await readFile("render/puppet-v2.jsx","utf8");
const math=source.slice(source.indexOf("export const clamp"),source.indexOf('const ink=')).replace(/\bexport\s+/g,"");
const {poseAt,stepPose,solve,contact,px,blendPose}=new Function(math+";return {poseAt,stepPose,solve,contact,px,blendPose};")();
let min=Infinity,maxLen=0,slip=0,bladeErr=0,railMin=Infinity;
const check=(p)=>{
 const s=solve(p);
 min=Math.min(min,s.legR.joint[0]-s.legL.joint[0],s.legR.end[0]-s.legL.end[0]);
 for(const [a,o,l1,l2] of [[s.hL,s.legL,101,100],[s.hR,s.legR,101,100],[s.sL,s.l,96,100],[s.sR,s.r,96,100]])maxLen=Math.max(maxLen,Math.abs(Math.hypot(a[0]-o.joint[0],a[1]-o.joint[1])-l1),Math.abs(Math.hypot(o.end[0]-o.joint[0],o.end[1]-o.joint[1])-l2));
};
for(let i=0;i<=240;i++){
 const t=i/30;
 for(const name of ["rest","saw","recoil","reach","hold","place","point","celebrate"])check(poseAt(name,t));
 check(blendPose(poseAt("rest",0),poseAt("recoil",0),i/240));
 if(t<2.6){const c=contact("saw",t);const bladeBottom=.02+c[1]-.0836785714285714-.0175;bladeErr=Math.max(bladeErr,Math.abs(bladeBottom-.2775));const hand=-1.55+c[0];railMin=Math.min(railMin,-.8-(hand+.01),hand+.77-(-.8));}
}
for(const dir of [-1,1]){
 const last={};
 for(let i=0;i<=240;i++){
  const w=stepPose(i/240,dir,2,true),s=solve(w.pose);check(w.pose);
  for(const k of ["legL","legR"]){const v=s[k].end,x=w.x+v[0]*px,grounded=Math.abs(v[1]-5)<.0001;if(grounded&&last[k]?.grounded)slip=Math.max(slip,Math.abs(x-last[k].x));last[k]={grounded,x};}
 }
}
const report={minimumKneeAndFootSeparationPx:min,maximumSegmentLengthErrorPx:maxLen,maximumPlantedFootSlipWorldUnits:slip,sawBladeRailHeightErrorWorldUnits:bladeErr,minimumBladeContactSpanMarginWorldUnits:railMin};
console.log(JSON.stringify(report,null,2));
if(min<30||maxLen>1e-6||slip>1e-5||bladeErr>1e-5||railMin<0)throw new Error("Motion geometry validation failed");
await mkdir("results",{recursive:true});await writeFile("results/motion-audit.json",JSON.stringify(report,null,2));
console.log("MOTION GEOMETRY PASS; visual review still required");
