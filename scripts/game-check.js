const assert=require('node:assert/strict');
const {spawn,spawnSync}=require('node:child_process');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
// Browser modules are served as ES modules even though the server uses CommonJS.
for(const file of ['arena3d.js','soundscape.js']){
 const source=fs.readFileSync(path.join(__dirname,'..','public',file),'utf8');
 const check=spawnSync(process.execPath,['--input-type=module','--check'],{input:source,encoding:'utf8'});
 if(check.status!==0) throw Error(file+' failed to parse:\n'+check.stderr);
}
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'chamber-check-'));
const port=String(18000+Math.floor(Math.random()*10000));
const proc=spawn(process.execPath,['server.js'],{cwd:path.join(__dirname,'..'),env:{...process.env,PORT:port,CHAMBER_DATA_DIR:dir}});
let output='';proc.stderr.on('data',d=>output+=d);
const delay=ms=>new Promise(r=>setTimeout(r,ms));
async function call(route,token,data={}){
 const res=await fetch('http://127.0.0.1:'+port+'/api/'+route,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token,...data})});
 const result=await res.json();if(!res.ok)throw Error(result.error);return result;
}
(async()=>{
 try{
  let ready=false;
  for(let i=0;i<50;i++){try{await fetch('http://127.0.0.1:'+port);ready=true;break;}catch{await delay(100);}}
  assert(ready,'server did not start: '+output);
  const a=await call('session'),b=await call('session');
  let {room}=await call('create',a.token);const code=room.code;
  await call('join',b.token,{code});
  await call('lobby',a.token,{code,ready:true});
  await call('lobby',b.token,{code,ready:true});
  ({room}=await call('start',a.token,{code}));
  assert.equal(room.players.length,2);assert.equal(room.players.filter(p=>p.bot).length,0);
  assert.equal(room.phase,'countdown');
  for(let i=0;i<50;i++){await delay(150);({room}=await call('state',a.token,{code}));if(room.phase==='duel')break;}
  assert.equal(room.phase,'duel');
  const active=room.turn===a.id?a:b, rival=active===a?b:a;
  assert.equal(room.turn,active.id);
  await assert.rejects(()=>call('aim',rival.token,{code,target:active.id}));
  await call('intel',active.token,{code,action:'ability'});
  await call('aim',active.token,{code,target:rival.id});
  assert.equal((await call('state',rival.token,{code})).room.aim.target,rival.id);
  ({room}=await call('release',active.token,{code,target:rival.id,claim:'quiet'}));
  await assert.rejects(()=>call('release',active.token,{code,target:rival.id}));
  const other=(await call('state',b.token,{code})).room;
  assert.deepEqual(room.lastResult,other.lastResult);assert.equal(room.turn,other.turn);
  assert.equal(room.turn,rival.id);
  assert.equal(room.players.find(p=>p.id===rival.id).hp,room.lastResult.surge?2:3);
  await call('leave',b.token,{code});
  ({room}=await call('state',a.token,{code}));
  assert.equal(room.phase,'finished');assert.equal(room.winner,a.id);
  ({room}=await call('rematch',a.token,{code}));
  assert.equal(room.phase,'lobby');assert.equal(room.players.length,1);
  const q=await call('quick',a.token);assert(q.queued);
  const matched=await call('quick',b.token);assert(matched.room);
  assert.equal((await call('quick',a.token)).room.code,matched.room.code);
  console.log('Game check passed: private seats, countdown, role action, synchronized outcome, quick queue.');
 }catch(e){console.error(e);process.exitCode=1;}
 finally{proc.kill();proc.on('exit',()=>fs.rmSync(dir,{recursive:true,force:true}));}
})();
