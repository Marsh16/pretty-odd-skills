#!/usr/bin/env node
/* Usage: node handoff.mjs <video.mp4> <caption.txt> [--check]
   Checks the files, copies the caption, shows the video in Finder and opens TikTok's upload page. It never logs in or posts.
   --check  only check the files */
import{execFileSync as run}from'node:child_process';import{existsSync,readFileSync}from'node:fs';import{resolve}from'node:path';
const args=process.argv.slice(2),check=args.includes('--check'),[video,captionFile]=args.filter(a=>a!=='--check').map(a=>resolve(a));
const die=m=>{console.error('error: '+m);process.exit(1)},warn=m=>console.warn('warning: '+m);
if(!video||!captionFile)die('usage: handoff.mjs <video.mp4> <caption.txt> [--check]');
for(const f of[video,captionFile])if(!existsSync(f))die('no such file: '+f);

const caption=readFileSync(captionFile,'utf8').trim(),tags=caption.match(/#[\p{L}\p{N}_]+/gu)??[];
if(!caption)die('the caption is empty');
if(caption.length>2200)die(`the caption has ${caption.length} characters. Keep it under 2200`);
if(tags.length>5)die(`the caption has ${tags.length} hashtags. TikTok limits a post to 5`);

let info;try{info=JSON.parse(run('ffprobe',['-v','error','-show_streams','-show_format','-of','json',video],{encoding:'utf8'}))}catch{die('ffprobe cannot read the video (it comes with ffmpeg)')}
const pic=info.streams.find(s=>s.codec_type==='video'),mark=info.format.tags?.comment??'';
if(!pic)die('the file has no picture');
if(/huss: own recording/.test(mark))warn('this video has a recording from --clips. Post it only if the recording is yours')
if(pic.height<=pic.width)warn(`the video is ${pic.width}x${pic.height}, not vertical`);
if(!info.streams.some(s=>s.codec_type==='audio'))warn('the video has no sound. Add one in TikTok');
console.log(`ok: ${pic.width}x${pic.height}, ${(+info.format.duration).toFixed(1)} s, ${caption.length} characters, ${tags.length} hashtags`);
if(check)process.exit(0);

if(process.platform!=='darwin')die('the hand-over is made for Mac. Copy the caption yourself and open https://www.tiktok.com/tiktokstudio/upload');
run('pbcopy',{input:caption,env:{...process.env,LC_ALL:'en_US.UTF-8'}});
run('open',['-R',video]);
run('open',['https://www.tiktok.com/tiktokstudio/upload']);
console.log('caption copied, video shown in Finder, upload page opened');
