#!/usr/bin/env node
/* The queue of videos that wait for a review. One folder per video: caption.txt, video.mp4, state.json, and
   spec.json (an in-this-town video, which render can make) or meta.json (any other video, from add).
   Usage: node queue.mjs <command> [--dir <folder>]      default folder: ~/Movies/in-this-town
     render [--jobs 2]     makes every video that is missing or older than its spec.json
     add <video.mp4> [--caption <file>] [--title <text>]   puts a copy of any finished video in the queue
     studio [--port 4747]  serves the studio page on this computer only, and opens it. --no-open does not open it
     list [status]         prints the videos as JSON. An approval counts only for the exact video and caption that were approved
     mark <id> <status>    posting, posted, waiting */
import{spawn,spawnSync,execFileSync}from'node:child_process';import{createHash}from'node:crypto';import{createServer}from'node:http';import{copyFileSync,createReadStream,existsSync,mkdirSync,readFileSync,readdirSync,renameSync,rmSync,statSync,writeFileSync}from'node:fs';import{homedir}from'node:os';import{basename,dirname,join,resolve}from'node:path';import{fileURLToPath}from'node:url';
const HERE=dirname(fileURLToPath(import.meta.url)),SKILLS=resolve(HERE,'../..'),MAKE=join(SKILLS,'in-this-town/scripts/make_video.mjs'),CHECK=join(SKILLS,'tiktok-upload/scripts/handoff.mjs');
const argv=process.argv.slice(2),opt=(n,d)=>{const i=argv.indexOf(n);return i<0?d:argv.splice(i,2)[1]},DIR=resolve(opt('--dir',join(homedir(),'Movies/in-this-town'))),JOBS=Math.max(1,Math.min(3,+opt('--jobs',2)||2)),PORT=+opt('--port',4747),CAPTION=opt('--caption'),TITLE=opt('--title'),noOpen=argv.includes('--no-open'),[cmd,...rest]=argv.filter(a=>a!=='--no-open');
const die=m=>{console.error('error: '+m);process.exit(1)};
mkdirSync(DIR,{recursive:true});

const ids=()=>readdirSync(DIR,{withFileTypes:true}).filter(d=>d.isDirectory()&&/^[a-z0-9][a-z0-9-]*$/.test(d.name)&&['spec.json','video.mp4'].some(f=>existsSync(join(DIR,d.name,f)))).map(d=>d.name).sort();
const file=(id,n)=>join(DIR,id,n),read=(f,d='')=>{try{return readFileSync(f,'utf8')}catch{return d}};
const save=(f,s)=>{writeFileSync(f+'.tmp',s);renameSync(f+'.tmp',f)};
const hash=id=>createHash('sha256').update(readFileSync(file(id,'video.mp4'))).update(read(file(id,'caption.txt'))).digest('hex');
const state=id=>({status:'waiting',note:'',...JSON.parse(read(file(id,'state.json'),'{}'))});
const setState=(id,s)=>save(file(id,'state.json'),JSON.stringify({...state(id),...s,at:new Date().toISOString()},null,1)+'\n');
const fresh=id=>existsSync(file(id,'video.mp4'))&&(!existsSync(file(id,'spec.json'))||statSync(file(id,'video.mp4')).mtimeMs>=statSync(file(id,'spec.json')).mtimeMs);
function item(id){let spec={};for(const f of['meta.json','spec.json'])try{spec={...spec,...JSON.parse(read(file(id,f)))}}catch{}
 let s=state(id);if(s.status==='approved'&&(!fresh(id)||hash(id)!==s.hash)){setState(id,{status:'waiting',hash:null,note:'Changed after the approval. Look again.'});s=state(id)}
 return{id,title:spec.title||id,point:spec.point||'',lines:(spec.beats||[]).map(b=>b.say||'huss '.repeat(b.huss||0).trim()),caption:read(file(id,'caption.txt')).trim(),video:existsSync(file(id,'video.mp4'))?file(id,'video.mp4'):null,version:existsSync(file(id,'video.mp4'))?statSync(file(id,'video.mp4')).mtimeMs:0,...s}}

function add(src){
 if(!src||!existsSync(src=resolve(src)))die('usage: add <video.mp4> [--caption <file>] [--title <text>]');if(!/\.mp4$/i.test(src))die('the video must be an .mp4. Convert it with ffmpeg first');
 const name=basename(src).replace(/\.mp4$/i,''),id=name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'video',side=src.replace(/\.mp4$/i,'.caption.txt');
 if(existsSync(join(DIR,id)))die(`${id} is in the queue already`);if(CAPTION&&!existsSync(CAPTION))die('no such caption file: '+CAPTION);
 mkdirSync(join(DIR,id));copyFileSync(src,file(id,'video.mp4'));save(file(id,'caption.txt'),read(CAPTION||side));save(file(id,'meta.json'),JSON.stringify({title:TITLE||name.replace(/[-_]+/g,' ')})+'\n');console.log(`ok ${id}${read(file(id,'caption.txt')).trim()?'':', no caption yet'}`)}

async function render(){
 const todo=ids().filter(id=>!fresh(id)&&!['posting','posted','rejected'].includes(state(id).status));if(!todo.length)return console.log('nothing to render');
 let bad=0;const next=async()=>{for(let id;id=todo.shift();){const out=file(id,'new.mp4'),t=Date.now();let log='';
  const code=await new Promise(r=>{const p=spawn(process.execPath,[MAKE,file(id,'spec.json'),out]);p.stdout.on('data',d=>log+=d);p.stderr.on('data',d=>log+=d);p.on('close',r)});
  if(code||!existsSync(out)){bad++;rmSync(out,{force:true});console.log(`FAILED ${id}\n${log.trim().split('\n').slice(-4).join('\n')}`);continue}
  renameSync(out,file(id,'video.mp4'));setState(id,{status:'waiting',hash:null,note:''});console.log(`ok ${id} ${((Date.now()-t)/1e3).toFixed(0)} s ${(log.match(/^(length.*|warning:.*)$/gm)||[]).join(' | ')}`)}};
 await Promise.all(Array.from({length:JOBS},next));if(bad)process.exit(1)}

function change(id,b){
 const s=state(id);if(['posting','posted'].includes(s.status))throw Error('This video is posted already.');
 if(typeof b.caption==='string'&&b.caption.trim()!==read(file(id,'caption.txt')).trim()){save(file(id,'caption.txt'),b.caption.trim()+'\n');if(s.status==='approved')setState(id,{status:'waiting',hash:null})}
 if(b.status===undefined)return;
 if(!['waiting','approved','changes','rejected'].includes(b.status))throw Error('Unknown status.');
 const note=String(b.note||'').slice(0,2000);
 if(b.status==='changes'&&!note.trim())throw Error('Say what to change.');
 if(b.status!=='approved')return setState(id,{status:b.status,note,hash:null});
 if(!fresh(id))throw Error('The video is not rendered yet.');
 const c=spawnSync(process.execPath,[CHECK,file(id,'video.mp4'),file(id,'caption.txt'),'--check'],{encoding:'utf8'});if(c.status)throw Error(c.stderr.replace(/^error: /,'').trim()||'The check failed.');
 setState(id,{status:'approved',note:'',hash:hash(id)})}

function studio(){
 const hosts=[`127.0.0.1:${PORT}`,`localhost:${PORT}`];
 const srv=createServer(async(q,r)=>{
  const send=(c,b,t='application/json')=>{r.writeHead(c,{'content-type':t+'; charset=utf-8','cache-control':'no-store','x-frame-options':'DENY'});r.end(typeof b==='string'?b:JSON.stringify(b))};
  try{ /* Only this page may approve: another website must not be able to do it through the browser. */
   if(!hosts.includes(q.headers.host))return send(403,{error:'wrong host'});
   const[,a,b,c]=new URL(q.url,'http://x').pathname.split('/');
   if(q.method==='GET'&&!a)return send(200,readFileSync(join(HERE,'studio.html'),'utf8'),'text/html');
   if(q.method==='GET'&&a==='font.ttf'){r.writeHead(200,{'content-type':'font/ttf'});return r.end(readFileSync(join(SKILLS,'in-this-town/assets/LilitaOne.ttf')))}
   if(q.method==='GET'&&a==='api')return send(200,ids().map(item).map(({video,hash,...i})=>({...i,ready:!!video})));
   if(a==='poster'&&q.method==='GET'){const v=file(b,'video.mp4'),p=file(b,'poster.jpg');if(!ids().includes(b)||!existsSync(v))return send(404,{error:'no video'});
    if(!existsSync(p)||statSync(p).mtimeMs<statSync(v).mtimeMs){const c=spawnSync('ffmpeg',['-v','error','-y','-ss','1','-i',v,'-frames:v','1','-vf','scale=480:-2','-q:v','4',p]);if(c.status||c.error)return send(500,{error:'ffmpeg could not make the cover'})}
    r.writeHead(200,{'content-type':'image/jpeg','cache-control':'no-store'});return r.end(readFileSync(p))}
   if(a==='video'&&q.method==='GET'){if(!ids().includes(b)||!existsSync(file(b,'video.mp4')))return send(404,{error:'no video'});const f=file(b,'video.mp4'),n=statSync(f).size,m=/^bytes=(\d*)-(\d*)$/.exec(q.headers.range||'');let s=0,e=n-1;if(m&&(m[1]||m[2])){if(m[1]){s=+m[1];if(m[2])e=Math.min(e,+m[2])}else s=Math.max(0,n-m[2])}if(s>e){r.writeHead(416,{'content-range':`bytes */${n}`});return r.end()}
    r.writeHead(m?206:200,{'content-type':'video/mp4','accept-ranges':'bytes','content-length':e-s+1,'cache-control':'no-store',...(m?{'content-range':`bytes ${s}-${e}/${n}`}:{})});const st=createReadStream(f,{start:s,end:e});r.on('close',()=>st.destroy());return st.pipe(r)}
   if(q.method==='POST'&&a==='api'&&b==='items'){if(!hosts.some(h=>q.headers.origin==='http://'+h)||!/^application\/json/.test(q.headers['content-type']||''))return send(403,{error:'wrong origin'});if(!ids().includes(c))return send(404,{error:'no such video'});let d='';for await(const x of q){d+=x;if(d.length>2e4)return send(413,{error:'too long'})}
    try{change(c,JSON.parse(d))}catch(e){return send(400,{error:e.message})}const{video,hash,...i}=item(c);return send(200,{...i,ready:!!video})}
   send(404,{error:'not found'})}catch(e){if(!r.headersSent)send(500,{error:e.message});else r.destroy()}});
 const url=`http://127.0.0.1:${PORT}/`,show=()=>noOpen||execFileSync(process.platform==='darwin'?'open':'xdg-open',[url]);
 srv.on('error',e=>{if(e.code!=='EADDRINUSE')die(e.message);die(`port ${PORT} is in use. If the studio is open already, use ${url}, or choose another --port`)});
 srv.listen(PORT,'127.0.0.1',()=>{console.log('studio: '+url);show()})}

if(cmd==='render')await render();
else if(cmd==='add')add(rest[0]);
else if(cmd==='studio')studio();
else if(cmd==='list')console.log(JSON.stringify(ids().map(item).filter(i=>!rest[0]||i.status===rest[0]).map(({lines,version,hash,...i})=>i),null,1));
else if(cmd==='mark'){const[id,s]=rest;if(!ids().includes(id))die('no such video: '+id);if(!['posting','posted','waiting'].includes(s))die('status must be posting, posted or waiting');const now=item(id).status;if(s==='posting'&&now!=='approved')die(`${id} is "${now}", not approved. Do not post it`);if(s==='posted'&&now!=='posting')die(`${id} is "${now}", not posting`);setState(id,{status:s});console.log(`${id}: ${s}`)}
else die('usage: queue.mjs render | add <video> | studio | list [status] | mark <id> <status>');
