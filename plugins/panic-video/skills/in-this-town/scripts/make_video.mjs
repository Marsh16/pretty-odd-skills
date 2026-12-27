#!/usr/bin/env node
/* Usage: node make_video.mjs <spec.json> <out.mp4> [--sheet] [--mute] [--clips <folder>]
   --sheet  only write <out>-sheet.jpg, one still per beat (fast check before the full render)
   --check  only test that this computer has what it needs
   --mute   no sound, for adding a sound inside TikTok, Reels or Shorts. A beat with "seconds" then needs no voice
   --clips  your own recordings: 01.wav, 02.wav... for beat 1, 2..., and huss.wav for the whole chant
   --audio  only write <out>.wav (fast check of the sound)
   Needs ffmpeg, Node 22+ and Google Chrome. The first run installs the free Kokoro voice in ~/.cache/in-this-town (about 600 MB). */
import{spawn,spawnSync,execFileSync as run}from'node:child_process';import{readFileSync,writeFileSync,mkdtempSync,mkdirSync,rmSync,existsSync,readdirSync}from'node:fs';import{tmpdir,homedir}from'node:os';import{join,dirname,resolve}from'node:path';import{fileURLToPath,pathToFileURL}from'node:url';
const args=process.argv.slice(2),flag=f=>args.includes(f),opt=f=>flag(f)?args[args.indexOf(f)+1]:null;
const die=m=>{console.error('error: '+m);process.exit(1)};
/* ---------- what this computer needs ---------- */
const WIN=process.platform==='win32',CACHE=join(homedir(),'.cache/in-this-town');
function findChrome(){const pw=[join(homedir(),'Library/Caches/ms-playwright'),join(homedir(),'.cache/ms-playwright')].filter(existsSync).flatMap(d=>readdirSync(d).filter(x=>/^chromium-/.test(x)).flatMap(x=>['chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing','chrome-mac/Chromium.app/Contents/MacOS/Chromium','chrome-linux/chrome','chrome-linux64/chrome'].map(y=>join(d,x,y))));
 const mac=n=>[`/Applications/${n}.app/Contents/MacOS/${n}`,join(homedir(),`Applications/${n}.app/Contents/MacOS/${n}`)],win=[process.env.PROGRAMFILES,process.env['PROGRAMFILES(X86)'],process.env.LOCALAPPDATA].filter(Boolean).flatMap(d=>[join(d,'Google/Chrome/Application/chrome.exe'),join(d,'Microsoft/Edge/Application/msedge.exe')]);
 return[process.env.CHROME,...mac('Google Chrome'),...mac('Microsoft Edge'),...mac('Chromium'),...win,'/usr/bin/google-chrome','/usr/bin/google-chrome-stable','/usr/bin/chromium','/usr/bin/chromium-browser','/snap/bin/chromium','/usr/bin/microsoft-edge',...pw].find(p=>p&&existsSync(p))}
const bin=findChrome(),has=c=>spawnSync(c,['-version']).status===0,missing=[];
if(+process.versions.node.split('.')[0]<22)missing.push(`Node 22 or later (this is ${process.versions.node}): https://nodejs.org`);
for(const c of['ffmpeg'])if(!has(c))missing.push(`${c}: ${process.platform==='darwin'?'brew install ffmpeg':WIN?'winget install Gyan.FFmpeg':'sudo apt install ffmpeg'}`);
if(!bin)missing.push('Google Chrome: https://www.google.com/chrome (or set CHROME to its path)');
if(missing.length)die('this computer still needs:\n  - '+missing.join('\n  - '));
if(flag('--check')){console.log(`ready: Node ${process.versions.node}, ffmpeg, ${bin}`);console.log(existsSync(join(CACHE,'node_modules/kokoro-js'))?'narrator voice: installed':'narrator voice: installs by itself on the first video (about 600 MB)');process.exit(0)}
const [specPath,outPath]=args;if(!specPath||!outPath||outPath.startsWith('--'))die('usage: make_video.mjs <spec.json> <out.mp4> [--sheet] [--mute] [--clips <folder>]');
const spec=JSON.parse(readFileSync(specPath,'utf8')),clips=opt('--clips'),SR=44100,FPS=30,W=1080,H=1920,REP=.97/3,HUSS=.192;
const tmp=mkdtempSync(join(tmpdir(),'in-this-town-'));let chrome;process.on('exit',()=>{chrome?.kill();try{rmSync(tmp,{recursive:true,force:true,maxRetries:5,retryDelay:100})}catch{}});

/* ---------- sound ---------- */
/* The sound of these videos: a deep, flat voice played about 1.3x faster like tape, so the pitch rises with the speed. */
const V={name:'am_michael',speed:1.05,tape:1.45,huss:1,...spec.voice};
const spoken=new Map(),timed=b=>flag('--mute')&&b.seconds>0;
function record(jobs){if(!jobs.length)return;const dir=CACHE,pkg=join(dir,'package.json');
 if(!existsSync(join(dir,'node_modules/kokoro-js'))){console.log('first run: installing the narrator voice in '+dir);mkdirSync(dir,{recursive:true});if(!existsSync(pkg))writeFileSync(pkg,'{"private":true}');run('npm',['install','--no-fund','--no-audit','--loglevel=error','kokoro-js@1.2.1'],{cwd:dir,stdio:'inherit',shell:WIN})}
 jobs.forEach((j,i)=>{j.file=join(tmp,`v${i}.wav`);spoken.set(j.text,j.file)});const f=join(tmp,'jobs.json');writeFileSync(f,JSON.stringify({voice:V.name,jobs}));
 try{run(process.execPath,[join(dirname(fileURLToPath(import.meta.url)),'voice.mjs'),f,dir],{stdio:'inherit'})}catch{die('the narrator voice failed')}}
const pcm=(f,af='anull')=>{const b=run('ffmpeg',['-v','error','-i',f,'-af',af,'-ac','1','-ar',SR,'-f','f32le','-'],{maxBuffer:1<<29});return new Float32Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.length))};
const TRIM='silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse';
const norm=(a,p=.8)=>{let m=0;for(const v of a)m=Math.max(m,Math.abs(v));return m?a.map(v=>v*p/m):a};
function speak(text,trim=TRIM,tape=V.tape){const o=pcm(spoken.get(text),`aresample=${SR},asetrate=${Math.round(SR*tape)},aresample=${SR},${trim}`);if(o.length<SR*.05)die(`no sound for "${text}"`);return norm(o)}
const clip=n=>{const f=clips&&['wav','m4a','mp3','aiff'].map(e=>join(clips,`${n}.${e}`)).find(existsSync);return f?norm(pcm(f,TRIM)):null};
const HIT=[0,.207,.395];
let burst;const bursts=a=>burst??=(c=>[c.slice(0,.68*SR|0),c.slice(.96*SR|0)])(clean(a,[0,.97].flatMap(g=>HIT.map(h=>g+h))));
const hussClip=()=>clip('huss');
let seed=5;const rnd=()=>(seed=(seed*16807)%2147483647)/1073741823.5-1;
function band(f,q){let a=0,b=0;const w=2*Math.PI*f/SR,al=Math.sin(w)/(2*q),c=2*Math.cos(w),n=1+al;let x1=0,x2=0;return x=>{const y=(al*x-al*x2+c*a-(1-al)*b)/n;x2=x1;x1=x;b=a;a=y;return y}}
/* One chipmunk "huss", synthesised here. In 50 ms the pitch jumps up and the vowel sweeps from a dark "uh" to a bright squeak,
   then the pitch falls into a short, thin "ss". Keep the "ss" above 6 kHz: lower or longer, it is a "sh" and sounds like a swish. Without it the word is "huy". Tables are [seconds, value]. voice.huss multiplies the pitch. */
const line=(p,t)=>{for(let i=1;i<p.length;i++)if(t<p[i][0]){const[a,b]=p[i-1],[c,d]=p[i];return b+(d-b)*Math.max(0,t-a)/(c-a)}return p.at(-1)[1]};
const PRE=.03,GLIDE=[[0,370],[.01,400],[.022,456],[.045,473],[.06,443],[.075,353],[.095,292]],
 LOUD=[[0,0],[.004,1],[.05,.95],[.065,.6],[.08,.32],[.1,.14],[.12,0]],LOW=[[0,.7],[.012,.6],[.022,.35],[.06,.35],[.1,.4]],
 F1=[[0,920],[.03,900],[.06,680]],G1=[[0,.8],[.012,.75],[.03,.34],[.05,.13],[.08,.1]],F2=[[0,1600],[.015,1780],[.03,1980],[.045,2200],[.06,2150],[.08,2000]],G2=[[0,.5],[.015,.8],[.03,1.15],[.05,.95],[.07,.45],[.1,.2]],G3=[[0,.42],[.05,.42],[.08,.2]],
 HISS=[[0,0],[.055,0],[.075,.2],[.12,.2],[.15,0]],AIR=[[-PRE,0],[-.004,.2],[.03,.16],[.06,.04],[.085,0]];
function huss(n){const v=n%3,up=[1,1.015,1.03][v],wide=[1.04,1,.96][v],f1=band(1300,1),f2=band(3400,1),s1=band(7600,2.2),s2=band(7600,2.2),L=(.18+PRE)*SR|0,o=new Float32Array(L);let ph=0;
 for(let i=0;i<L;i++){const t=i/SR-PRE,u=t/wide,x=rnd(),f=line(GLIDE,u)*up*V.huss*(1+rnd()*.01);ph+=2*Math.PI*f/SR;let y=0;const loud=u>0?line(LOUD,u):0;
  if(loud){const a=line(F1,u),b=line(F2,u),ga=line(G1,u),gb=line(G2,u),gc=line(G3,u);for(let h=1;h*f<9000;h++){const q=h*f,g=(h===1?line(LOW,u):0)+ga/(1+((q-a)/130)**2)+gb/(1+((q-b)/210)**2)+gc/(1+((q-3700)/520)**2)+.07/(1+((q-5200)/1200)**2);y+=Math.sin(h*ph+h*h*.4)*g}}
  o[i]=y*loud*.5+(f1(x)+f2(x))*line(AIR,t)*.8+s2(s1(x))*1.6*line(HISS,Math.max(0,u))}return norm(o,.95)}
/* A quiet original tune: slow, lonely, D minor over a low D, soft keys with a little bell on top. */
function tune(len){const o=new Float32Array(len*SR|0),STEP=.53,N=[74,0,69,0,70,67,0,65,0,72,69,0,65,0,64,0,77,0,74,72,0,69,0,70,0,67,65,0,69,0,62,0],hz=m=>440*2**((m-69)/12);
 const note=(m,s,g,hold)=>{hold=Math.min(hold,len-s);const f=hz(m),q=s*SR|0;for(let i=0;i<hold*SR&&q+i<o.length;i++){const t=i/SR,e=Math.min(1,t/.012)*Math.min(1,(hold-t)/.25);o[q+i]+=g*e*((Math.sin(2*Math.PI*f*t+.004*f/440*Math.sin(t*30))+.28*Math.sin(4*Math.PI*f*t))*Math.exp(-t*1.2)+.16*Math.sin(8*Math.PI*f*t)*Math.exp(-t*3.5))}};
 /* The tune stops early and lands on a home chord, so the end sounds like an end. */
 const last=Math.max(0,len-1.7);[38,50,57,62,65,74].forEach((m,i)=>note(m,last+i*.04,m<60?.9:.7,1.7));
 for(let k=0;k*STEP<last-.2;k++){const m=N[k%N.length];if(m)note(m,k*STEP,1,1.9);if(k%8===0){note(50,k*STEP,.9,4.4);note([57,58,53,57][(k/8|0)%4],k*STEP+.02,.55,4.2)}}return norm(o,.25)}
/* a light tune in C major for the explain style */
const bounce=len=>{const o=new Float32Array(len*SR|0),S=.268,hz=m=>440*2**((m-69)/12),note=(m,s,g,d)=>{const q=s*SR|0,f=hz(m);for(let i=0;i<d*SR&&q+i<o.length;i++){const t=i/SR,e=Math.min(1,t/.004)*Math.exp(-t*7);o[q+i]+=g*e*(Math.sin(2*Math.PI*f*t)+.3*Math.sin(4*Math.PI*f*t)*Math.exp(-t*9))}},C=[[60,64,67,72],[57,60,64,69],[53,57,60,65],[55,59,62,67]],P=[0,2,1,3,2,1,3,2];
 for(let k=0;k*S<len-.9;k++){const c=C[(k/8|0)%4];if(k%8!==5)note(c[P[k%8]]+12,k*S,.5,.6);if(k%4===0)note(c[0]-24,k*S,1,.7)}for(const m of[60,64,67,72])note(m,Math.max(0,len-.85),.6,.8);return norm(o,.2)};
const thud=()=>Float32Array.from({length:SR*.16|0},(_,i)=>{const t=i/SR;return(Math.sin(2*Math.PI*(95*t+3*(1-Math.exp(-t*50))))*Math.exp(-t*30)+rnd()*.25*Math.exp(-t*180))*.7});
const clank=()=>Float32Array.from({length:SR*.25|0},(_,i)=>{const t=i/SR;return(Math.sin(t*2*Math.PI*1870)+Math.sin(t*2*Math.PI*2790)*.7+Math.sin(t*2*Math.PI*4130)*.4)*Math.exp(-t*22)*.14});

/* ---------- check the spec, then lay the beats on a timeline ---------- */
if(!Array.isArray(spec.beats)||!spec.beats.length)die('spec.beats is empty');
const EXPLAIN=spec.style==='explain'; /* fun-facts and coding-tips: a host with a card, no town story */
const first=spec.beats.find(b=>b.say);if(!EXPLAIN&&!/^in this (town|\w+)/i.test(first?.say||''))console.warn('warning: the first line does not open with "In this town"');
if(!EXPLAIN&&!spec.beats.some(b=>/except me/i.test(b.say||'')))console.warn('warning: no "except me" turn');
{const own=new Set(spec.beats.map((b,i)=>b.say&&clip(String(i+1).padStart(2,'0'))?i:-1)),jobs=[...new Set(spec.beats.filter((b,i)=>b.say&&!own.has(i)&&!timed(b)).map(b=>b.say))].map(text=>({text,speed:V.speed}));record(jobs)}
/* Cleans a recorded huss so it sits on the tune: learns its background from the pause between the two bursts, takes that out
   of the shouts, and fades each shout out dry, like the narrator. Do not add echo: it sounds like an empty room. */
function fft(re,im,inv){const n=re.length;for(let i=1,j=0;i<n;i++){let b=n>>1;for(;j&b;b>>=1)j^=b;j^=b;if(i<j){[re[i],re[j]]=[re[j],re[i]];[im[i],im[j]]=[im[j],im[i]]}}
 for(let l=2;l<=n;l<<=1){const w=(inv?2:-2)*Math.PI/l;for(let i=0;i<n;i+=l)for(let k=0;k<l/2;k++){const c=Math.cos(w*k),d=Math.sin(w*k),p=i+k,q=p+l/2,x=re[q]*c-im[q]*d,y=re[q]*d+im[q]*c;re[q]=re[p]-x;im[q]=im[p]-y;re[p]+=x;im[p]+=y}}if(inv)for(let i=0;i<n;i++)re[i]/=n}
function clean(a,hits){const n=1024,hop=256,win=Float64Array.from({length:n},(_,i)=>Math.sqrt(.5-.5*Math.cos(2*Math.PI*i/n))),pad=new Float32Array(a.length+2*n);pad.set(a,n);const F=[];
 for(let s=0;s+n<=pad.length;s+=hop){const re=Float64Array.from(win,(w,i)=>w*pad[s+i]),im=new Float64Array(n);fft(re,im);F.push({s,re,im,t:(s-n/2)/SR})}
 const rest=F.filter(f=>f.t>hits[2]+.24&&f.t<hits[3]-.03),bg=Float64Array.from({length:n},(_,k)=>rest.reduce((q,f)=>q+Math.hypot(f.re[k],f.im[k]),0)/Math.max(1,rest.length));
 const o=new Float32Array(pad.length);let prev=new Float64Array(n);for(const f of F){const g=new Float64Array(n);for(let k=0;k<n;k++){const hz=Math.min(k,n-k)*SR/n,m=Math.hypot(f.re[k],f.im[k]);g[k]=hz<260?0:Math.max(.02,1-2.2*bg[k]/(m+1e-9));g[k]=Math.max(g[k],prev[k]*.25)}prev=g;/* 0.1 s into a shout only the "sss" is left, so what is still low then is music */const since=f.t-(hits.filter(h=>h<=f.t+.012).at(-1)??-1),low=Math.max(0,Math.min(1,(.125-since)/.035));for(let k=0;k<n;k++){const v=(g[k]+g[(k+1)%n]+g[(k+n-1)%n])/3*(Math.min(k,n-k)*SR/n<3000?low:1);f.re[k]*=v;f.im[k]*=v}fft(f.re,f.im,true);for(let i=0;i<n;i++)o[f.s+i]+=f.re[i]*win[i]/2}
 const dry=new Float32Array(a.length+SR*.3|0);for(let i=0;i<dry.length;i++){const t=i/SR;let g=0;for(const h of hits)g=Math.max(g,Math.min(1,(t-h+.012)/.012)*(t<h-.012?0:t<h+.085?1:Math.exp(-(t-h-.085)*16))*Math.max(0,Math.min(1,(h+.24-t)/.05)));dry[i]=(o[i+n]||0)*Math.max(0,g)}
 return norm(dry,.68)}
const mix=[],tl=[];let t=0;const at=(a,s,g=1)=>mix.push([a,s,g]);
for(const[i,raw]of spec.beats.entries()){const b={set:EXPLAIN?'explain':'town',sky:'day',shot:EXPLAIN?'host':'mid',do:'idle',crowdDo:'idle',...raw,start:t,rep:REP},n=i+1;
 if(!b.say===!b.huss)die(`beat ${n} needs either "say" or "huss"`);let len;
 if(b.huss){const own=hussClip(),d=own?own.length/SR:0,pair=d>1.35&&d<1.9; /* pair: two bursts of three with the usual timing */
  b.rep=own&&!pair?d/b.huss:REP;b.hits=Array.from({length:b.huss},(_,k)=>own&&!pair?k*b.rep:(k/3|0)*.97+HIT[k%3]);len=own&&!pair?d:b.hits.at(-1)+(b.huss%3?HUSS:HUSS*1.6);
  if(pair)for(let k=0;k*3<b.huss;k++){const w=bursts(own)[k%2],c=b.huss-k*3;at(c<3?w.slice(0,HIT[c]*SR-300|0):w,t+k*.97)}else if(own)at(own,t);else for(const[k,h]of b.hits.entries())at(huss(k),Math.max(0,t+h-PRE))}
 else{const a=timed(b)?null:clip(String(n).padStart(2,'0'))||speak(b.say);len=a?a.length/SR:b.seconds*.94;if(a)at(a,t);
  const ws=b.say.split(/\s+/),g=[];for(const w of ws){const c=g.at(-1);if(c&&c.length<3&&!/[.,!?:]$/.test(c.at(-1))&&(c.join(' ')+w).length<15)c.push(w);else g.push([w])}
  const wt=c=>c.join('').length+(/[.,!?:]$/.test(c.at(-1))?4:1),sum=g.reduce((s,c)=>s+wt(c),0);let p=0;b.words=g.map(c=>{const a=p;p+=wt(c)/sum*len;return{t:c.join(' ').replace(/[.,:]$/,''),a,b:p}})}
 b.end=t+(b.seconds??len+(b.huss?.06:.13)+(b.hold||0));if(b.seconds&&b.seconds<len-.05)console.warn(`warning: beat ${n} is ${b.seconds} s, but its sound is ${len.toFixed(2)} s`);
 const fx={dribble:thud,lift:clank}[b.hero===false?'':b.do];if(fx)for(let k=0;t+k*b.rep<b.end-.05;k++)at(fx(),t+k*b.rep,b.huss?.35:.3);
 if(b.set==='party'&&spec.music===false)for(let k=0;k*.475<b.end-t-.1;k++)at(thud(),t+k*.475,.6);
 t=b.end;tl.push(b)}
/* Written into the MP4, so the tiktok-upload skill can warn about a video with a recording from --clips. */
const HUSS_MARK='huss: '+(flag('--mute')||!spec.beats.some(b=>b.huss)?'none':clip('huss')?'own recording':'built in');
const total=t;if(spec.beats.some(b=>b.huss)&&!clip('huss')&&!flag('--mute'))console.log('huss: built in');if(spec.music!==false){at((EXPLAIN?bounce:tune)(total),0);if(spec.theme==='christmas'){const h=band(7200,3),b=Float32Array.from({length:SR*.12|0},(_,i)=>h(rnd())*Math.min(1,i/90)*Math.exp(-i/SR*38));for(let k=0;k*.265<total-.15;k++)at(b,k*.265,k%2?.1:.2)}}console.log(tl.map((b,i)=>`${String(i+1).padStart(2)}  ${b.start.toFixed(2).padStart(6)}s  ${b.set}/${b.do}/${b.shot}  ${b.say||'huss ×'+b.huss}`).join('\n'));
console.log(`length ${total.toFixed(1)} s`);if(EXPLAIN){if(spec.beats.some(b=>b.do==='jump'))console.warn('warning: a jump hides the host behind the card. Use "point"');if(total>45||total<15)console.warn('warning: aim for 18 to 40 s')}else if(total>75)console.warn('warning: over 75 s. Aim for 45 to 70 s');else if(total<40)console.warn('warning: under 40 s. A full story needs 45 to 70 s');
const wav=join(tmp,'mix.f32');{const o=new Float32Array(Math.ceil(total*SR));for(const[a,s,g]of mix){const q=Math.round(s*SR);for(let i=0;i<a.length&&q+i<o.length;i++)o[q+i]+=a[i]*g}writeFileSync(wav,Buffer.from(o.map(v=>Math.tanh(v*.9)).buffer))}

/* One fixed gain for the whole mix. A moving gain makes the background swell and drop. */
const I=+(spawnSync('ffmpeg',['-hide_banner','-f','f32le','-ar',String(SR),'-ac','1','-i',wav,'-af','ebur128=framelog=quiet','-f','null','-'],{encoding:'utf8'}).stderr.match(/I:\s+(-?[\d.]+) LUFS/)?.[1]??-14),LEVEL=`volume=${(-14-I).toFixed(2)}dB,alimiter=limit=0.84:level=false`;
if(flag('--audio')){const f=resolve(outPath).replace(/\.mp4$/,'')+'.wav';run('ffmpeg',['-v','error','-y','-f','f32le','-ar',SR,'-ac','1','-i',wav,'-af',LEVEL,'-ar','48000',f].map(String));console.log('wrote '+f);process.exit(0)}

/* ---------- picture: Chrome draws each frame, ffmpeg joins them ---------- */
const stage=pathToFileURL(join(dirname(fileURLToPath(import.meta.url)),'stage.html')).href;
chrome=spawn(bin,['--headless=new','--remote-debugging-port=0',`--user-data-dir=${join(tmp,'chrome')}`,'--no-first-run','--no-default-browser-check','--mute-audio','--hide-scrollbars','--ignore-gpu-blocklist','--enable-unsafe-swiftshader',stage],{stdio:['ignore','ignore','pipe']});
const port=await new Promise((ok,no)=>{let s='';chrome.stderr.on('data',d=>{s+=d;const m=s.match(/ws:\/\/[^:]+:(\d+)/);m&&ok(m[1])});chrome.on('exit',()=>no(Error('Chrome closed: '+s.slice(-400))));setTimeout(()=>no(Error('Chrome did not start')),20000)}).catch(e=>die(e.message));
let page;for(let i=0;i<50&&!page;i++){page=(await(await fetch(`http://127.0.0.1:${port}/json`)).json()).find(p=>p.type==='page'&&p.url===stage);page||await new Promise(r=>setTimeout(r,100))}
if(!page)die('the stage page did not open');
const ws=new WebSocket(page.webSocketDebuggerUrl);await new Promise((r,n)=>{ws.onopen=r;ws.onerror=()=>n(Error('no connection to Chrome'))});
let mid=0;const wait=new Map();ws.onmessage=e=>{const m=JSON.parse(e.data);wait.get(m.id)?.(m);wait.delete(m.id)};
const js=x=>new Promise(r=>{wait.set(++mid,r);ws.send(JSON.stringify({id:mid,method:'Runtime.evaluate',params:{expression:x,awaitPromise:true,returnByValue:true}}))}).then(m=>{const e=m.error||m.result.exceptionDetails;if(e)die('stage: '+(e.exception?.description||e.message||e.text));return m.result.result.value});
for(let i=0;i<150&&!await js('document.readyState==="complete"');i++)await new Promise(r=>setTimeout(r,100));
if(!await js('typeof THREE==="object"'))die('assets/three.min.js did not load. Reinstall the skill');
const L=await js('lists');tl.forEach((b,i)=>{for(const k of['set','do','shot','sky'])if(!L[k].includes(b[k]))die(`beat ${i+1}: ${k} "${b[k]}" does not exist. Use one of: ${L[k].join(', ')}`);if(!L.do.includes(b.crowdDo))die(`beat ${i+1}: crowdDo "${b.crowdDo}" does not exist`)});
await js(`setup(${JSON.stringify(spec)},${JSON.stringify(tl)},${W},${H})`);
const shot=async t=>Buffer.from((await js(`renderAt(${t})`)).split(',')[1],'base64');
const enc=a=>{const p=spawn('ffmpeg',['-v','error','-y',...a],{stdio:['pipe','inherit','inherit']});const done=new Promise(r=>p.on('close',r));return{put:b=>new Promise(r=>p.stdin.write(b,r)),end:async()=>{p.stdin.end();if(await done)die('ffmpeg failed')}}};
const out=resolve(outPath);
if(flag('--sheet')){const f=out.replace(/\.mp4$/,'')+'-sheet.jpg',c=Math.min(5,tl.length),e=enc(['-f','image2pipe','-c:v','mjpeg','-i','-','-vf',`scale=360:-1,tile=${c}x${Math.ceil(tl.length/c)}:padding=8`,'-frames:v','1','-q:v','3',f]);for(const b of tl)await e.put(await shot(b.start+(b.end-b.start)*.62));await e.end();console.log('wrote '+f)}
else{const N=Math.round(total*FPS),e=enc(['-f','image2pipe','-framerate',FPS,'-c:v','mjpeg','-i','-',...(flag('--mute')?['-an']:['-f','f32le','-ar',SR,'-ac','1','-i',wav,'-af',LEVEL,'-ar','48000','-ac','2','-c:a','aac','-b:a','192k']),'-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-c:v','libx264','-crf','18','-preset','medium','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-metadata','comment='+HUSS_MARK,'-movflags','+faststart',out].map(String));
 for(let i=0;i<N;i++){await e.put(await shot(i/FPS));if(i%150===0)console.log(`frame ${i} / ${N}`)}await e.end();console.log('wrote '+out)}
await new Promise(r=>{chrome.removeAllListeners('exit');chrome.once('exit',r);chrome.kill();setTimeout(r,4000)});
process.exit(0);
