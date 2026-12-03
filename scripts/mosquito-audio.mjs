import {spawnSync} from "node:child_process";
import {readFile,mkdir,writeFile} from "node:fs/promises";
const story=JSON.parse(await readFile(process.argv[2]||"render/mosquito-full-story.json","utf8"));
await mkdir("public",{recursive:true});await mkdir("tmp-audio",{recursive:true});
const run=(cmd,args)=>{const p=spawnSync(cmd,args,{stdio:"inherit"});if(p.status!==0)throw Error(cmd+" failed");};
const duration=path=>{const p=spawnSync("ffprobe",["-v","error","-show_entries","format=duration","-of","default=nw=1:nk=1",path],{encoding:"utf8"});const n=Number(p.stdout);if(!n||p.status!==0)throw Error("Invalid audio duration");return n;};
const clips=[],times=[];
for(let i=0;i<story.length;i++){
 const line=story[i].join(" "),raw="tmp-audio/raw"+i+".wav",clip="tmp-audio/clip"+i+".wav";
 run("espeak-ng",["-v","en-us","-s","153","-p","43","-w",raw,line]);
 const trimmed="tmp-audio/trim"+i+".wav";
 run("ffmpeg",["-y","-loglevel","error","-i",raw,"-af","silenceremove=start_periods=1:start_duration=0.015:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_duration=0.015:start_threshold=-50dB,areverse",trimmed]);
 const d=duration(trimmed),tempo=d/5.93;
 if(tempo<.5||tempo>2)throw Error("Narration tempo out of range "+i);
 run("ffmpeg",["-y","-loglevel","error","-i",trimmed,"-af","atempo="+tempo+",adelay=15,apad,atrim=duration=6,afade=t=in:d=0.008,afade=t=out:st=5.96:d=0.03","-ar","48000","-ac","1",clip]);
 const ratio=story[i][0].length/line.length;
 times.push(Math.max(i===0?2:1.4,Math.min(4.6,ratio*5.93)));
 clips.push("file 'clip"+i+".wav'");
}
await writeFile("tmp-audio/list.txt",clips.join("\n"));
run("ffmpeg",["-y","-loglevel","error","-f","concat","-safe","0","-i","tmp-audio/list.txt","-af","highpass=f=70,loudnorm=I=-16:TP=-2:LRA=7,aresample=48000,apad,atrim=duration=60","-ar","48000","-ac","1","-c:a","pcm_s16le","public/narration.wav"]);
await writeFile("render/mosquito-caption-times.json",JSON.stringify(times));
