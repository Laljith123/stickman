import {spawnSync} from "node:child_process";
import {readFile,writeFile,mkdir,copyFile} from "node:fs/promises";
const key=process.env.SKETCHFAB_API_KEY;

await mkdir("public/indiana-bell-1930",{recursive:true}); await mkdir("results/indiana-bell-test",{recursive:true});
const report=[];
for(const [role,queries] of Object.entries(key?{telephone:["vintage rotary telephone","1930 telephone"]}:{})){
 let selected=false;
 for(const q of queries){
  const run=(mode,value)=>spawnSync(process.execPath,["scripts/sketchfab.mjs",mode,value],{stdio:"inherit",timeout:150000});
  if(run("search",q).status!==0)continue;
  const result=JSON.parse(await readFile("results/search.json","utf8"));
  const ids=[...new Set(result.content.flatMap(c=>[...String(c.text??"").matchAll(/^ID: ([a-f0-9]{32})$/gmi)].map(m=>m[1])))];
  for(const uid of ids.slice(0,3)){
   try{
    const res=await fetch("https://api.sketchfab.com/v3/models/"+uid,{headers:{Authorization:"Token "+key}});
    if(!res.ok)continue;
    const m=await res.json();
    if(!m.isDownloadable||!/^https?:\/\/(?:www\.)?creativecommons\.org\/(?:publicdomain\/zero\/1\.0|licenses\/by\/[1-4]\.0)\/?$/i.test(m.license?.url??""))continue;
    if((m.faceCount??0)>250000)continue;
    if(run("download",uid).status!==0)continue;
    const path="assets/"+uid+"/model.glb";
    const b=await readFile(path); if(b.length>35e6)continue;
    const data=JSON.parse(b.toString("utf8",20,20+b.readUInt32LE(12)));
    if(!data.meshes?.length||data.extensionsRequired?.some(e=>/draco|meshopt|basisu/i.test(e)))continue;
    await copyFile(path,"public/indiana-bell-1930/"+role+".glb");
    report.push({role,uid,name:m.name,author:m.user?.username??"Unknown",license:m.license.url,url:m.viewerUrl??"https://sketchfab.com/3d-models/"+uid});
    selected=true; console.log("ASSET PASS: "+role+" "+m.name);break;
   }catch{continue;}
  }
  if(selected)break;
 }
 if(!selected)console.log("ASSET FALLBACK: "+role);
}
await writeFile("render/indiana-bell/test-assets.json",JSON.stringify(report,null,2));
await writeFile("results/indiana-bell-test/attribution.json",JSON.stringify(report,null,2));
if(!report.length)console.log("No verified period asset; original procedural prop fallback.");
