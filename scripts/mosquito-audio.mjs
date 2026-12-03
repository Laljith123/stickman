import {spawnSync} from "node:child_process";
import {readFile,mkdir,writeFile} from "node:fs/promises";
const story=JSON.parse(await readFile(process.argv[2]||"render/mosquito-story.json","utf8")).flat();
await mkdir("public",{recursive:true});await mkdir("tmp-audio",{recursive:true});
const run=(cmd,args)=>{const p=spawnSync(cmd,args,{stdio:"inherit"});if(p.status!==0)throw new Error(cmd+" failed");};
const clips=[];
for(let i=0;i<story.length;i++){
 const line=story[i];
 const raw="tmp-audio/raw"+i+".wav", clip="tmp-audio/clip"+i+".wav";
 run("espeak-ng",["-v","en-us","-s","158","-p","43","-w",raw,line]);
 const p=spawnSync("ffprobe",["-v","error","-show_entries","format=duration","-of","default=nw=1:nk=1",raw],{encoding:"utf8"});
 const duration=Number(p.stdout);if(!duration)throw new Error("Invalid voice duration");
 const tempo=Math.max(1,duration/2.72);
 run("ffmpeg",["-y","-loglevel","error","-i",raw,"-af","atempo="+tempo+",adelay=100,apad,atrim=duration=3","-ar","48000","-ac","1",clip]);
 clips.push("file 'clip"+i+".wav'");
}
await writeFile("tmp-audio/list.txt",clips.join("\n"));
run("ffmpeg",["-y","-loglevel","error","-f","concat","-safe","0","-i","tmp-audio/list.txt","-c:a","pcm_s16le","public/narration.wav"]);
