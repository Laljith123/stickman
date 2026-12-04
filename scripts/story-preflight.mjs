import {readFile,readdir} from 'node:fs/promises';
import {join} from 'node:path';
const requested=process.argv.slice(2);
const paths=requested.length?requested:(await readdir('stories',{withFileTypes:true})).filter(e=>e.isDirectory()).map(e=>join('stories',e.name,'story.json')).sort();
if(!paths.length)throw Error('No story manifests found');
for(const path of paths){
const s=JSON.parse(await readFile(path,'utf8'));
const fail=m=>{throw new Error('Story preflight: '+m)};
const f=s.format;
if(!/^[a-z0-9-]+$/.test(s.slug)||!s.title)fail('slug/title');
if(f.width!==1080||f.height!==1920||f.fps!==30||f.duration!==60||f.beatSeconds!==2)fail('format');
if(s.chapters.length!==10||s.chapters.some(c=>c.length!==3||c.some(t=>typeof t!=='string'||!t.trim())))fail('10 chapters, three caption phrases each');
if(s.beats.length!==30)fail('30 beats required');
const actions=new Set(),cameras=new Set();
for(let i=0;i<30;i++){const b=s.beats[i];if(b.id!==i+1||b.start!==2*i||b.end!==2*i+2)fail('timing '+i);
 for(const k of ['set','action','camera','sound','caption'])if(typeof b[k]!=='string'||!b[k].trim())fail(k+' missing '+i);
 if(!b.cast.length||b.cast.some(k=>!s.cast[k]))fail('cast '+i);
 if(b.caption!==s.chapters[Math.floor(i/3)][i%3])fail('caption mismatch '+i);
 actions.add(b.action);cameras.add(b.camera);
}
if(actions.size!==30||cameras.size!==30)fail('duplicate action/camera descriptions');
if(s.sources.length<2||s.sources.some(x=>!x.url.startsWith('https://')))fail('sources');
console.log(JSON.stringify({slug:s.slug,beats:30,seconds:60,frames:1800,sets:new Set(s.beats.map(b=>b.set)).size,cast:Object.keys(s.cast).length,storyPreflight:'PASS',visualVerification:'PENDING'},null,2));

}
