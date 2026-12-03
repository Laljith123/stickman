import {spawnSync} from "node:child_process";
import {readFile,writeFile,mkdir,copyFile} from "node:fs/promises";
const report={};
await mkdir("results",{recursive:true});
const save=()=>writeFile("results/e2e-report.json",JSON.stringify(report,null,2));
const run=(mode,value)=>spawnSync(process.execPath,["scripts/sketchfab.mjs",mode,...(value?[value]:[])],{stdio:"inherit",timeout:180000});
try {
  if(run("tools").status!==0) throw new Error("Tool discovery failed");
  report.discovery="PASS"; await save();
  if(run("search","wooden barrel").status!==0) throw new Error("Search failed");
  const result=JSON.parse(await readFile("results/search.json","utf8"));
  const str=result.content.filter(c=>c.type==="text").map(c=>c.text).join("\n");
  const ids=[...new Set([...str.matchAll(/^ID: ([a-f0-9]{32})$/gmi)].map(m=>m[1]))];
  if(!ids.length) throw new Error("No actual model IDs found");
  report.search={status:"PASS",models:ids.length}; console.log("SEARCH PASS: "+ids.length+" real model IDs"); await save();
  let chosen;
  for(const uid of ids){
    if(run("details",uid).status!==0) continue;
    const m=JSON.parse(await readFile("results/model.json","utf8"));
    report.details="PASS";
    if(m.downloadable && /^https?:\/\/(?:www\.)?creativecommons\.org\/(?:publicdomain\/zero\/1\.0|licenses\/by\/[1-4]\.0)\/?$/i.test(m.license)) {chosen=m;break;}
  }
  if(!chosen) throw new Error("No model with independently verified CC0/CC BY license found");
  report.license={status:"PASS",...chosen}; await save();
  console.log("LICENSE PASS: "+chosen.license);
  if(run("download",chosen.uid).status!==0) throw new Error("Original MCP download or GLB validation failed");
  const file="assets/"+chosen.uid+"/model.glb";
  const glb=await readFile(file);
  const length=glb.readUInt32LE(12);
  if(glb.toString("ascii",16,20)!=="JSON" || 20+length>glb.length) throw new Error("Missing valid GLB JSON chunk");
  const data=JSON.parse(glb.toString("utf8",20,20+length));
  if(!data.meshes?.length || !data.scenes?.length) throw new Error("GLB has no scene geometry");
  report.download={status:"PASS",bytes:glb.length,meshes:data.meshes.length};
  await mkdir("public",{recursive:true});
  await copyFile(file,"public/test-model.glb");
  console.log("GLB PASS: "+glb.length+" bytes; "+data.meshes.length+" meshes");
} catch(e) {
  report.failure=e.message;
  console.log("ASSET TEST FAILED: "+e.message);
  process.exitCode=1;
} finally {await save();}
