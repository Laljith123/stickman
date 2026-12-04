import {spawnSync} from 'node:child_process';
import {readFile,writeFile,mkdir,access} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
const manifest=JSON.parse(await readFile(process.argv[2]||'stories/indiana-bell-1930/story.json','utf8'));
const slug=manifest.slug;if(!/^[a-z0-9-]+$/.test(slug))throw Error('Invalid slug');
const provider=process.env.TTS_PROVIDER||'mistral';
const key=process.env.MISTRAL_API_KEY,model=process.env.MISTRAL_TTS_MODEL||'voxtral-mini-tts-3-0',voice=process.env.MISTRAL_TTS_VOICE||'gb_jane_neutral';
if(!['mistral','offline'].includes(provider))throw Error('Unsupported TTS_PROVIDER');
if(provider==='mistral'&&!key)throw Error('Add repository Actions secret MISTRAL_API_KEY; or explicitly set TTS_PROVIDER=offline for draft');
const dir=join('tmp-narration',slug),cache=join(dir,'cache'),out=join('public',slug),reportDir=join('results',slug);
for(const p of [dir,cache,out,reportDir])await mkdir(p,{recursive:true});
const run=(cmd,args)=>{const p=spawnSync(cmd,args,{stdio:'inherit'});if(p.status!==0)throw Error(cmd+' failed')};
const duration=path=>{const p=spawnSync('ffprobe',['-v','error','-show_entries','format=duration','-of','default=nw=1:nk=1',path],{encoding:'utf8'});const n=Number(p.stdout);if(p.status!==0||!Number.isFinite(n)||n<=0)throw Error('Invalid audio duration');return n;};
const clips=[],cues=[],chapters=[];
for(let i=0;i<manifest.chapters.length;i++){
 const parts=manifest.chapters[i],input=parts.join(' '),id=createHash('sha256').update(JSON.stringify({provider,model,voice,input})).digest('hex'),raw=join(cache,id+'.wav'),trim=join(dir,'trim'+i+'.wav'),clip=join(dir,'clip'+i+'.wav');
 let cached=false;try{await access(raw);duration(raw);cached=true}catch{}
 if(!cached){if(provider==='mistral'){
  const res=await fetch('https://api.mistral.ai/v1/audio/speech',{method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify({model,input,voice_id:voice,response_format:'wav'}),signal:AbortSignal.timeout(90000)});
  if(!res.ok)throw Error('Mistral TTS HTTP '+res.status+' at chapter '+(i+1)+'; no automatic retry or silent fallback');
  const j=await res.json();if(typeof j.audio_data!=='string')throw Error('Mistral audio_data missing');const b=Buffer.from(j.audio_data,'base64');if(b.length<44||b.toString('ascii',0,4)!=='RIFF')throw Error('Expected WAV data');await writeFile(raw,b);
 }else run('espeak-ng',['-v','en-us','-s','155','-w',raw,input]);}
 run('ffmpeg',['-y','-loglevel','error','-i',raw,'-af','silenceremove=start_periods=1:start_duration=0.012:start_threshold=-55dB,areverse,silenceremove=start_periods=1:start_duration=0.012:start_threshold=-55dB,areverse',trim]);
 const d=duration(trim),tempo=d/5.92;if(tempo<.55||tempo>1.65)throw Error('Chapter '+(i+1)+' requires excessive retiming '+tempo.toFixed(2)+'; rewrite for natural delivery');
 run('ffmpeg',['-y','-loglevel','error','-i',trim,'-af','atempo='+tempo+',adelay=15,apad,atrim=duration=6,afade=t=in:d=0.008,afade=t=out:st=5.96:d=0.03','-ar','48000','-ac','1',clip]);
 const first=parts[0].length/input.length*5.92,second=(parts[0].length+parts[1].length+1)/input.length*5.92;
 cues.push([first,second]);clips.push("file 'clip"+i+".wav'");chapters.push({index:i+1,sourceSeconds:d,tempo,cached});
}
await writeFile(join(dir,'concat.txt'),clips.join('\n'));
const wav=join(out,'narration.wav');
run('ffmpeg',['-y','-loglevel','error','-f','concat','-safe','0','-i',join(dir,'concat.txt'),'-af','highpass=f=70,loudnorm=I=-16:TP=-2:LRA=7,aresample=48000,apad,atrim=duration=60','-ar','48000','-ac','1','-c:a','pcm_s16le',wav]);
if(Math.abs(duration(wav)-60)>.05)throw Error('Narration duration mismatch');
await writeFile(join(out,'caption-times.json'),JSON.stringify(cues));
await writeFile(join(reportDir,'voice-report.json'),JSON.stringify({provider,model:provider==='mistral'?model:'espeak-ng',voice:provider==='mistral'?voice:'en-us',duration:60,chapters,captionTiming:'estimated; verify against actual speech',listeningVerified:false},null,2));
console.log('Narration generated:',provider,'; audible quality pending');
