/* Speaks lines with the free Kokoro voice. Usage: node voice.mjs <jobs.json> <cache folder>
   It is its own process because the speech library crashes when a program ends with process.exit(). */
import{readFileSync}from'node:fs';import{createRequire}from'node:module';import{join}from'node:path';
const{voice,jobs}=JSON.parse(readFileSync(process.argv[2],'utf8')),{KokoroTTS}=createRequire(join(process.argv[3],'package.json'))('kokoro-js');
const tts=await KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX',{dtype:'q8',device:'cpu'});
if(tts.voices[voice])for(const j of jobs)await(await tts.generate(j.text,{voice,speed:j.speed})).save(j.file);
else{console.error(`error: no voice "${voice}". Use one of: ${Object.keys(tts.voices).join(', ')}`);process.exitCode=1}
await tts.model.dispose();
