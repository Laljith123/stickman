import {Client} from "@modelcontextprotocol/sdk/client/index.js";
import {StdioClientTransport} from "@modelcontextprotocol/sdk/client/stdio.js";
import {resolve} from "node:path";
import {mkdir,writeFile,stat} from "node:fs/promises";
const plate=resolve(process.argv[2]||"effectcraft-input/shot01.mp4"),out=resolve("effectcraft-results");
await mkdir(out,{recursive:true});
const binary=process.env.EFFECTCRAFT_CLI;
if(!binary)throw Error("EFFECTCRAFT_CLI missing");
const client=new Client({name:"stickman-postproduction",version:"1.0.0"},{capabilities:{}});
const transport=new StdioClientTransport({command:binary,args:["mcp","--automation-read-root",resolve("effectcraft-input"),"--automation-write-root",out],stderr:"inherit"});
const report={input:plate,steps:[]};
async function call(name,args={}){
 const r=await client.callTool({name,arguments:args},undefined,{timeout:180000});
 if(r.isError)throw Error(name+": "+JSON.stringify(r.content));
 let data=r.structuredContent;
 if(!data){const t=r.content?.find(c=>c.type==="text")?.text;try{data=JSON.parse(t)}catch{data=t}}
 report.steps.push({name,args,result:data});return data;
}
const cmd=(command,params)=>call("execute_command",{command,params});
try{
 await client.connect(transport);
 const tools=await client.listTools();
 for(const n of ["execute_command","add_effect","render_frame","save_project","get_comp"])if(!tools.tools.some(t=>t.name===n))throw Error("Missing EffectCraft MCP tool "+n);
 await cmd("file.import",{paths:[plate],newComp:true});
 const comp=await call("get_comp");
 console.log("EFFECTCRAFT COMP "+JSON.stringify(comp).slice(0,2000));
 await call("render_frame",{time:.8,max_side:720,path:resolve(out,"before.png")});
 await call("add_effect",{layer:"#1",effect:"ec.color.lumetri",values:{"basicCorrection/tone/contrast":12,"basicCorrection/saturation":108,"basicCorrection/tone/highlights":-8,"basicCorrection/tone/shadows":-4,"vignette/vignetteAmount":-.8,"vignette/vignetteFeather":75}});
 await call("render_frame",{time:.8,max_side:720,path:resolve(out,"after.png")});
 await call("save_project",{path:resolve(out,"shot01-grade.ecproj")});
 for(const f of ["before.png","after.png","shot01-grade.ecproj"])if(!(await stat(resolve(out,f))).size)throw Error("Missing "+f);
 const compRef=comp?.name??comp?.comp?.name??comp?.id??comp?.comp?.id;
 if(compRef===undefined)throw Error("Could not resolve active comp name from get_comp");
 await cmd("renderQueue.add",{comp:compRef,format:"h264",output:resolve(out,"shot01-graded.mp4")});
 await cmd("renderQueue.render",{wait:true});
 if(!(await stat(resolve(out,"shot01-graded.mp4"))).size)throw Error("Missing rendered grade");
 report.status="PASS";console.log("EFFECTCRAFT ACTUAL FOOTAGE GRADE AND EXPORT PASS");
}catch(e){report.status="FAIL";report.error=e.message;console.error(e.message);process.exitCode=1}
finally{await writeFile(resolve(out,"report.json"),JSON.stringify(report,null,2));await client.close().catch(()=>{});}
