let ctx, master, ambience, effects, reverb, ambienceNodes, enabled=false;
let ambientLevel=.35, effectLevel=.65, heard=0, previous=null;
try {
 const saved=JSON.parse(localStorage.getItem('chamber-volume')||'{}');
 if(Number.isFinite(saved.ambient)) ambientLevel=Math.max(0,Math.min(1,saved.ambient));
 if(Number.isFinite(saved.effects)) effectLevel=Math.max(0,Math.min(1,saved.effects));
} catch {}
function noiseBuffer(seconds,decay=0) {
 const length=Math.floor(ctx.sampleRate*seconds), b=ctx.createBuffer(1,length,ctx.sampleRate), a=b.getChannelData(0);
 let seed=4517, low=0;
 for(let i=0;i<length;i++){
  seed=(seed*16807)%2147483647;
  const white=(seed/2147483647)*2-1;
  low=.78*low+.22*white;
  a[i]=(decay?white:low)*Math.pow(1-i/length,decay);
 }
 return b;
}
function init() {
 if(ctx) return true;
 const AC=window.AudioContext||window.webkitAudioContext;
 if(!AC) return false;
 ctx=new AC();
 master=ctx.createGain();master.gain.value=0;master.connect(ctx.destination);
 ambience=ctx.createGain();effects=ctx.createGain();
 ambience.connect(master);effects.connect(master);
 reverb=ctx.createConvolver();
 const impulse=ctx.createBuffer(2,Math.floor(ctx.sampleRate*.85),ctx.sampleRate);
 let seed=71;
 for(let ch=0;ch<2;ch++){
  const a=impulse.getChannelData(ch);
  for(let i=0;i<a.length;i++){seed=(seed*16807)%2147483647;a[i]=((seed/2147483647)*2-1)*Math.pow(1-i/a.length,3)*.48;}
 }
 reverb.buffer=impulse;const wet=ctx.createGain();wet.gain.value=.23;reverb.connect(wet);wet.connect(effects);
 return true;
}
function startAmbience() {
 if(ambienceNodes) return;
 const nodes=[];
 const noise=ctx.createBufferSource();noise.buffer=noiseBuffer(4);noise.loop=true;
 const filter=ctx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=260;
 const level=ctx.createGain();level.gain.value=.25;noise.connect(filter);filter.connect(level);level.connect(ambience);noise.start();nodes.push(noise);
 for(const [hz,vol] of [[43,.045],[86.7,.012],[129.4,.006]]){
  const osc=ctx.createOscillator(),g=ctx.createGain();osc.type='sine';osc.frequency.value=hz;g.gain.value=vol;
  osc.connect(g);g.connect(ambience);osc.start();nodes.push(osc);
 }
 ambienceNodes=nodes;
}
export function soundEnabled(){return enabled;}
export function audioState(){return enabled?(ctx?.state||'unavailable'):'off';}
export function volumes(){return {ambient:ambientLevel,effects:effectLevel};}
export function setVolume(kind,value){
 const v=Math.max(0,Math.min(1,Number(value)||0));
 if(kind==='ambient') ambientLevel=v; else if(kind==='effects') effectLevel=v;
 if(ctx){ambience.gain.setTargetAtTime(ambientLevel,ctx.currentTime,.08);effects.gain.setTargetAtTime(effectLevel,ctx.currentTime,.08);}
 try{localStorage.setItem('chamber-volume',JSON.stringify(volumes()));}catch{}
}
export async function toggleSound(){
 if(!init()) return false;
 enabled=!enabled;
 try{if(enabled){await ctx.resume();startAmbience();}}
 catch{enabled=false;return false;}
 const now=ctx.currentTime;
 ambience.gain.setTargetAtTime(ambientLevel,now,.08);effects.gain.setTargetAtTime(effectLevel,now,.08);
 master.gain.cancelScheduledValues(now);master.gain.setTargetAtTime(enabled?1:0,now,.09);
 return enabled;
}
function route(node,pan=0) {
 const p=ctx.createStereoPanner?ctx.createStereoPanner():ctx.createGain();
 if(p.pan) p.pan.value=Math.max(-1,Math.min(1,pan));
 node.connect(p);p.connect(effects);p.connect(reverb);
}
function tone(now,duration,frequency,endFrequency,level,pan=0,type='sine') {
 const osc=ctx.createOscillator(),g=ctx.createGain();osc.type=type;
 osc.frequency.setValueAtTime(frequency,now);osc.frequency.exponentialRampToValueAtTime(Math.max(20,endFrequency),now+duration);
 g.gain.setValueAtTime(.0001,now);g.gain.exponentialRampToValueAtTime(level,now+Math.min(.025,duration*.15));
 g.gain.exponentialRampToValueAtTime(.0001,now+duration);
 osc.connect(g);route(g,pan);osc.start(now);osc.stop(now+duration+.02);
}
function air(now,duration,frequency,level,pan=0) {
 const src=ctx.createBufferSource();src.buffer=noiseBuffer(duration,1.6);
 const f=ctx.createBiquadFilter();f.type='bandpass';f.frequency.value=frequency;f.Q.value=.8;
 const g=ctx.createGain();g.gain.setValueAtTime(.0001,now);g.gain.exponentialRampToValueAtTime(level,now+.018);
 g.gain.exponentialRampToValueAtTime(.0001,now+duration);
 src.connect(f);f.connect(g);route(g,pan);src.start(now);src.stop(now+duration);
}
export function soundCue(kind,pan=0){
 if(!enabled||!ctx||ctx.state!=='running') return;
 const n=ctx.currentTime+.008;
 if(kind==='turn'){air(n,.22,420,.055,pan);tone(n,.24,110,72,.035,pan);}
 if(kind==='select'){air(n,.16,1150,.065,pan);tone(n,.18,190,125,.03,pan);}
 if(kind==='table'){air(n,.1,650,.045,pan);tone(n,.21,125,65,.065,pan);tone(n+.015,.12,310,170,.018,pan);}
 if(kind==='rotate'){
  air(n,1.15,780,.13,pan);
  for(let i=0;i<7;i++) tone(n+i*.105,.105,250+i*22,150+i*12,.026,pan,'triangle');
 }
 if(kind==='flare'){
  air(n,.45,930,.23,pan);tone(n,.72,145,35,.22,pan);
  for(const f of [224,371,613]) tone(n+.012,.46,f,f*.73,.027,pan,'triangle');
 }
 if(kind==='quiet'){air(n,.65,560,.09,pan);tone(n,.48,240,108,.035,pan);}
 if(kind==='reaction'){air(n,.5,1500,.09,pan);tone(n,.45,340,170,.025,pan);}
 if(kind==='elimination'){air(n,1.1,1900,.13,pan);tone(n,.95,160,38,.08,pan);}
 if(kind==='victory'||kind==='defeat'){
  const notes=kind==='victory'?[146,219,292]:[146,119,87];
  notes.forEach((f,i)=>tone(n+i*.12,1.1,f,f*.98,.045,0,'triangle'));air(n,.7,600,.045);
 }
}
export function syncSound(room) {
 const old=previous;previous=room;
 if(!room||room.preview) return;
 const result=room.lastResult;
 if(result && result.at!==heard && Date.now()-result.at<3000) {
  heard=result.at;
  const seat=room.players.findIndex(p=>p.id===result.targetId),pan=[-.65,.65,-.4,.4][seat]||0;
  soundCue('rotate');soundCue(result.surge?'flare':'quiet',pan);
  if(result.surge) {
   soundCue('reaction',pan);
   if(room.players[seat]?.hp===0) soundCue('elimination',pan);
  }
 }
 if(room.phase==='duel' && old?.turn!==room.turn) soundCue('turn');
 if(room.phase==='finished' && old?.phase!=='finished') soundCue(room.winner===room.selfId?'victory':'defeat');
}
