#!/usr/bin/env node
/* Usage: node fit.mjs <video.mp4> <folder>
   Puts a copy of the video that fits the browser tool's upload limit in <folder>, with the same name. The original is not changed.
   Small enough: a plain copy. A little too big: only the sound is compressed. Bigger: the picture too, in two passes. */
import{execFileSync as run}from'node:child_process';import{copyFileSync,existsSync,mkdirSync,mkdtempSync,rmSync,statSync}from'node:fs';import{tmpdir}from'node:os';import{basename,join,resolve}from'node:path';
const LIMIT=10.36e6,[video,folder]=process.argv.slice(2).map(a=>resolve(a));
const die=m=>{console.error('error: '+m);process.exit(1)},mb=f=>(statSync(f).size/1e6).toFixed(1)+' MB';
if(!video||!folder)die('usage: fit.mjs <video.mp4> <folder>');
if(!existsSync(video))die('no such file: '+video);
const out=join(folder,basename(video));
if(out===video)die('choose another folder, so the original stays as it is');
mkdirSync(folder,{recursive:true});
const ff=(...a)=>run('ffmpeg',['-v','error','-y','-i',video,...a],{stdio:['ignore','inherit','inherit']}),fits=()=>statSync(out).size<=LIMIT;
const done=how=>{console.log(`ok: ${how}, ${mb(video)} -> ${mb(out)}\n${out}`);process.exit(0)};

if(statSync(video).size<=LIMIT){copyFileSync(video,out);done('plain copy')}
ff('-map','0:v:0','-map','0:a?','-c:v','copy','-c:a','aac','-b:a','96k','-movflags','+faststart',out);
if(fits())done('sound compressed, picture untouched');

const seconds=+run('ffprobe',['-v','error','-show_entries','format=duration','-of','csv=p=0',video],{encoding:'utf8'});
const rate=Math.floor(LIMIT*8*.97/seconds-128e3);
if(rate<9e5)die(`the video is ${seconds.toFixed(0)} s long, so a copy this small would look bad. The user must add the file by hand`);
const tmp=mkdtempSync(join(tmpdir(),'fit-')),pass=n=>['-c:v','libx264','-preset','slow','-pix_fmt','yuv420p','-b:v',String(rate),'-pass',n,'-passlogfile',join(tmp,'log')];
try{ff('-map','0:v:0',...pass('1'),'-f','null','-');ff('-map','0:v:0','-map','0:a?',...pass('2'),'-c:a','aac','-b:a','128k','-movflags','+faststart',out)}finally{rmSync(tmp,{recursive:true,force:true})}
if(!fits())die(`the copy is still ${mb(out)}. The user must add the file by hand`);
done('picture and sound compressed');
