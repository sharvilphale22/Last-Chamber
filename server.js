const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const ROOT = __dirname;
const dbPath = path.join(process.env.CHAMBER_DATA_DIR || path.join(ROOT, 'data'), 'profiles.json');
fs.mkdirSync(path.dirname(dbPath), { recursive: true });
let profiles = {};
const pairHistory = new Map();
try { profiles = JSON.parse(fs.readFileSync(dbPath, 'utf8')); } catch (e) { if (e.code !== 'ENOENT') throw e; }
const rooms = new Map();
const queue = [];
const TURN_MS = Math.max(5000, Math.min(60000, Number(process.env.TURN_SECONDS || 10) * 1000 || 10000));
const SEATS = 2;
const roles = ['Observer', 'Manipulator', 'Survivor', 'Hunter'];
const defaults = { body:'Phantom', eyes:'#42b9d5', aura:'#42b9d5', mantle:'Cowl', mask:'Visor', particles:true, victory:'Ascend' };
const rank = p => ['Rookie','Contender','Challenger','Elite','Master','Grandmaster','Legend'][[500,1000,1500,2200,3000,4000].filter(n=>p>=n).length];
const id = () => crypto.randomBytes(16).toString('hex');
const rand = n => crypto.randomInt(n);
const playerId = token => crypto.createHash('sha256').update(token).digest('hex').slice(0,24);
function save() {
  fs.writeFileSync(dbPath + '.tmp', JSON.stringify(profiles, null, 2));
  fs.renameSync(dbPath + '.tmp', dbPath);
}
function profile(token) {
  if (!token || !profiles[token]) throw Error('Session expired. Reload to start a new profile.');
  return profiles[token];
}
function publicProfile(p) {
  return {name:p.name, points:p.points, rank:rank(p.points), games:p.games, wins:p.wins, cosmetic:p.cosmetic, unlocked:Math.min(4,1+p.games),
    history:p.history||[], achievements:[p.games>=1?'First encounter':null,p.games>=5?'Seasoned presence':null,p.wins>=1?'Last presence':null,p.points>=500?'Contender':null].filter(Boolean)};
}
function actor(token, bot=false) {
  const p = bot ? {name:'Echo',cosmetic:{...defaults,eyes:'#d94350',aura:'#d94350',body:'Smoke'},points:0,games:0} : profile(token);
  return { id:bot?'bot':playerId(token), name:p.name, cosmetic:p.cosmetic, role:bot?'Observer':roles[0], bot, hp:3, focus:3, ready:bot, used:false, shield:false, charge:true, clue:'', prediction:null, claim:null, bonus:0, eliminated:0 };
}
function newRoom(mode, token) {
  let code;
  do { code = crypto.randomBytes(3).toString('hex').toUpperCase(); } while (rooms.has(code));
  const r = {code,mode,host:playerId(token),players:[actor(token)],phase:'lobby',turn:0,round:1,log:[],deadline:0,created:Date.now(),events:true};
  rooms.set(code,r);
  return r;
}
function log(r, message) {
  r.log.unshift({message, at:Date.now()});
  r.log = r.log.slice(0,40);
}
function resetChamber(r) { r.slots = 6; r.flare = rand(6); }
const personalities=['Aggressive','Strategist','Deceptive'];
const botLooks=[
  {body:'Shadow',eyes:'#d94350',aura:'#d94350',mantle:'Armor',mask:'Crown'},
  {body:'Crystal',eyes:'#ac8be3',aura:'#ac8be3',mantle:'Mantle',mask:'Visor'},
  {body:'Smoke',eyes:'#d5ab67',aura:'#d5ab67',mantle:'Cowl',mask:'Hollow'}
];
function fillSeats(r) {
  r.players=r.players.filter(p=>!p.bot);
  for(let i=0;i<personalities.length && r.players.length<SEATS;i++) {
    const personality=personalities[i];
    r.players.push({id:'bot-'+i,name:personality+' Echo',cosmetic:{...defaults,...botLooks[i]},
      role:['Hunter','Observer','Manipulator'][i],personality,bot:true,ready:true,
      hp:3,focus:3,used:false,shield:false,charge:true,clue:'',prediction:null,bonus:0,eliminated:0,veil:false});
  }
}
function recordMatch(pr,entry) {
  pr.history=[entry,...(pr.history||[])].slice(0,20);
}
function begin(r) {
  fillSeats(r);r.matchId=Date.now();
  for(const p of r.players) p.lastSeen=Date.now();
  r.phase='countdown'; r.opens=Date.now()+3000; r.lastResult=null; r.round=1; r.turn=0; r.order=r.players.map(p=>p.id); r.index=rand(r.order.length); r.winner=null;
  r.log=[]; r.event=''; r.publicClaim=null; r.interference=null;
  const humans=r.players.filter(p=>!p.bot).map(p=>p.id).sort();
  const key=humans.join(':');
  const recent=(pairHistory.get(key)||[]).filter(t=>Date.now()-t<86400000);
  r.unranked=r.mode!=='practice' && recent.length>=3;
  if(r.mode!=='practice' && !r.unranked) {recent.push(Date.now());pairHistory.set(key,recent);}
  for (const p of r.players) Object.assign(p,{hp:3,focus:3,used:false,shield:false,charge:true,clue:'',prediction:null,claim:null,bonus:0,eliminated:0,veil:false});
  resetChamber(r); event(r); r.deadline=r.opens;
}
function event(r) {
  const list = ['Blackout','Double points','Silent round','Chaos round','Mystery round'];
  r.event = r.events && r.round>1 && r.round%2===0 ? list[(Math.floor(r.round/2)-1)%list.length] : '';
  if(r.event==='Chaos round') {
    for(let i=r.order.length-1;i>0;i--){const j=rand(i+1);[r.order[i],r.order[j]]=[r.order[j],r.order[i]];}
  }
  if(r.event) log(r, 'Arena event: '+r.event+(r.event==='Mystery round'?' — first self release earns a bonus.':''));
}
function current(r) { return r.players.find(p=>p.id===r.order[r.index]); }
function startTurn(r) {
  const p=current(r);
  if(!p) return;
  p.used=false; p.clue=''; p.claim=null;r.aim=null;
  r.turnAt=Date.now();r.deadline=r.turnAt+TURN_MS;
}
function finish(r) {
  r.phase='finished'; r.deadline=0;r.aim=null;
  const standings=[...r.players].sort((a,b)=> b.hp-a.hp || b.eliminated-a.eliminated || b.focus-a.focus);
  r.standings=standings.map((p,i)=>{
    const reward=p.bot||p.left||r.mode==='practice'||r.unranked?0:10+([100,50,25,0][i]||0)+Math.min(30,p.bonus);
    if(!p.bot && !p.left) {
      const pr=profiles[Object.keys(profiles).find(t=>playerId(t)===p.id)]; pr.games++;
      recordMatch(pr,{at:Date.now(),mode:r.mode,place:i+1,reward,opponents:standings.filter(x=>x!==p).map(x=>x.name)}); if(r.mode!=='practice' && !r.unranked) {pr.rankedGames=(pr.rankedGames||0)+1;if(i===0) pr.wins++;pr.points+=reward;}
    }
    return {name:p.name, reward, id:p.id, hp:p.hp};
  });
  save(); r.winner=standings[0].id;
  log(r,standings[0].name+' is the last presence.');
}
function advance(r) {
  if(r.players.filter(p=>p.hp>0).length<=1) return finish(r);
  do {
    r.index++;
    if(r.index>=r.order.length) { r.index=0; r.round++; event(r); }
  } while(current(r).hp<=0);
  startTurn(r);
  r.turnAt=Date.now()+1600;r.deadline=r.turnAt+TURN_MS;
}
function intelligence(r,p, action, targetId, value) {
  if(r.phase!=='duel' || Date.now()<r.turnAt || Date.now()>=r.deadline || current(r)!==p || p.used) throw Error('Intelligence is unavailable on this turn.');
  if(!['analyse','observe','predict','challenge','ability'].includes(action)) throw Error('Unknown action.');
  if(action==='analyse') {
    if(p.focus<1) throw Error('Analysis requires one focus.');
    p.focus--; p.clue='The flare is in the '+(r.flare<Math.ceil(r.slots/2)?'first':'second')+' half of the remaining sequence.';
  } else if(action==='observe') {
    p.clue='Public record: '+r.slots+' pulses remain. '+(r.publicClaim?'Last claim: '+r.publicClaim.text+'.':'No active claim.');
  } else if(action==='predict') {
    const t=r.players.find(x=>x.id===targetId && x.hp>0 && x!==p);
    if(!t || !['self','rival'].includes(value) || p.focus<1) throw Error('Choose a rival and prediction; one focus is required.');
    p.focus--; p.prediction={target:t.id,value}; p.clue='Prediction recorded for '+t.name+'.';
  } else if(action==='challenge') {
    if(!r.publicClaim || r.publicClaim.owner===p.id) throw Error('There is no rival claim to challenge.');
    const correct=r.publicClaim.value!==(r.flare===0?'surge':'quiet');
    if(correct) {p.bonus+=15;p.focus=Math.min(5,p.focus+1);}
    p.clue=correct?'Challenge succeeded: the claim was false.':'Challenge failed: the claim was true.';
    log(r,p.name+' challenged the last claim.');
  } else {
    if(!p.charge) throw Error('Role ability already spent.');
    p.charge=false;
    if(p.role==='Observer') {
      if(r.interference===p.id) {p.clue='Reading distorted by a rival: the next pulse is '+(r.flare===0?'quiet':'a flare')+'.';r.interference=null;}
      else p.clue='True reading: the next pulse is '+(r.flare===0?'a flare':'quiet')+'.';
    }
    if(p.role==='Survivor') {p.shield=true;p.focus=Math.min(5,p.focus+1);p.clue='A ward will absorb one flare; one focus restored.';}
    if(p.role==='Manipulator') {p.clue='Veil active: your next public claim can be inverted.';p.veil=true;}
    if(p.role==='Hunter') {
      const t=r.players.find(x=>x.id===targetId && x!==p && x.hp>0);
      if(!t || !['self','rival'].includes(value)) {p.charge=true;throw Error('Choose a rival and a prediction.');}
      p.prediction={target:t.id,value,hunter:true};p.clue='Hunter mark placed on '+t.name+'.';
    }
  }
  p.used=true;
}
function release(r,p,targetId,claim) {
  if(r.phase!=='duel' || Date.now()<r.turnAt || Date.now()>=r.deadline || current(r)!==p || p.hp<=0) throw Error('It is not your turn.');
  const t=r.players.find(x=>x.id===targetId && x.hp>0);
  if(!t) throw Error('Choose a living target.');
  if(claim && !['quiet','surge'].includes(claim)) throw Error('Invalid claim.');
  const choice=t===p?'self':'rival';
  if(r.event==='Mystery round' && choice==='self' && r.mysteryWinner!==r.round) {p.bonus+=10;r.mysteryWinner=r.round;log(r,p.name+' completed the mystery objective.');}
  if(r.event==='Double points') p.bonus+=10;
  for(const q of r.players) if(q.prediction?.target===p.id) {
    if(q.prediction.value===choice && q.hp>0) {q.bonus+=q.prediction.hunter?15:10;q.focus=Math.min(5,q.focus+1);log(r,q.name+' predicted the decision.');}
    q.prediction=null;
  }
  const surge=r.flare===0;
  r.lastResult={surge, target:t.name, targetId:t.id, at:Date.now()};
  if(surge) {
    if(t.shield) {t.shield=false;log(r,t.name+' absorbed the flare with a ward.');}
    else {t.hp--;if(!t.hp) t.eliminated=Date.now();log(r,t.name+' lost a soul shard.');}
    resetChamber(r);
  } else {r.slots--;r.flare--;p.focus=Math.min(5,p.focus+(t===p?2:1));log(r,'Quiet pulse. '+p.name+' recovered focus.');}
  r.publicClaim=claim?{owner:p.id,value:p.veil?(claim==='quiet'?'surge':'quiet'):claim,text:p.name+' predicts '+(p.veil?(claim==='quiet'?'surge':'quiet'):claim)}:null;
  if(p.veil && t!==p) r.interference=t.id;
  p.veil=false;
  advance(r);
}
function botTurn(r) {
  const p=current(r);
  if(!p?.bot || Date.now()<r.turnAt) return;
  const rivals=r.players.filter(q=>q.hp>0&&q!==p);
  if(!rivals.length) return;
  const target=[...rivals].sort((a,b)=>a.hp-b.hp)[0];
  const hard=r.difficulty==='Hard', easy=r.difficulty==='Easy';
  if(!p.used) {
    if(p.personality==='Strategist' && p.charge) intelligence(r,p,'ability');
    else if(p.personality==='Aggressive' && p.charge && rand(easy?4:2)===0)
      intelligence(r,p,'ability',target.id,'rival');
    else if(p.personality==='Deceptive' && p.charge && rand(3)===0) intelligence(r,p,'ability');
    else if(p.focus>0 && !easy && p.personality==='Strategist') intelligence(r,p,'analyse');
    else if(p.focus>0 && p.personality==='Aggressive' && !easy) intelligence(r,p,'predict',target.id,'rival');
    else intelligence(r,p,'observe');
  }
  // Decisions use only the bot's own clue and public state.
  let self=false;
  if(p.clue.includes('True reading')) self=p.clue.includes('quiet');
  else if(easy) self=rand(2)===0;
  else if(p.personality==='Deceptive') self=rand(hard?4:3)===0;
  else if(p.personality==='Strategist') self=p.clue.includes('second half') && p.focus<4;
  else self=rand(6)===0;
  let claim=p.personality==='Deceptive' ? (rand(4)?'quiet':'surge') : (rand(2)?'quiet':'surge');
  release(r,p,self?p.id:target.id,claim);
}
function join(r,token) {
  if(r.players.some(p=>p.id===playerId(token))) return;
  if(r.phase!=='lobby' || r.players.length>=SEATS) throw Error('Room is full or already playing.');
  r.players.push(actor(token));
}
function getRoom(code,token) {
  const r=rooms.get(String(code).toUpperCase());
  if(!r || !r.players.some(p=>p.id===playerId(token))) throw Error('Room not found.');
  return r;
}
function view(r,token) {
  const duel=r.phase==='duel';
  return {code:r.code,mode:r.mode,phase:r.phase,selfId:playerId(token),host:r.host,round:r.round,event:r.event,events:r.events,
    matchId:r.matchId||0,deadline:r.deadline,turnAt:r.turnAt||0,unranked:!!r.unranked,lastResult:r.lastResult||null,aim:r.aim||null,difficulty:r.difficulty||'Normal', turn:duel?current(r)?.id:null,slots:duel?(r.event==='Blackout'?null:r.slots):null,
    players:r.players.map(p=>({id:p.id,name:p.name,cosmetic:p.cosmetic,role:p.role,bot:p.bot,seat:r.players.indexOf(p),personality:p.personality,hp:p.hp,focus:p.focus,ready:p.ready,shield:p.shield,
      ...(p.id===playerId(token)?{used:p.used,charge:p.charge,clue:p.clue,prediction:p.prediction}: {})})),
    claim:r.publicClaim?.text||'',log:r.log,standings:r.standings,winner:r.winner};
}
setInterval(()=>{
  const now=Date.now();
  for(const [code,r] of rooms) {
    if(now-r.created>6*60*60*1000) {rooms.delete(code);continue;}
    if(r.phase==='countdown' && now>=r.opens) {r.phase='duel';startTurn(r);}
    if(r.phase==='duel') {
      const lost=r.players.filter(p=>!p.bot && p.hp>0 && now-(p.lastSeen||now)>60000);
      for(const p of lost) {p.hp=0;p.left=true;p.eliminated=now;log(r,p.name+' disconnected.');}
      if(lost.length) {
        if(r.players.filter(p=>p.hp>0).length<=1) {finish(r);continue;}
        if(lost.includes(current(r))) advance(r);
        if(r.phase!=='duel') continue;
      }
      if(current(r)?.bot && now>r.turnAt+900) botTurn(r);
      else if(now>r.deadline) {
        const p=current(r);
        if(p) {log(r,p.name+' passed the turn after timeout.');advance(r);}
      }
    }
  }
  for(let i=queue.length-1;i>=0;i--) if(now-queue[i].at>45000) queue.splice(i,1);
},500);
function matchQueue() {
  while(queue.length>=2) {
    const a=queue.shift(),b=queue.shift(),r=newRoom('quick',a.token);
    join(r,b.token);
    matches.set(a.token,r.code); matches.set(b.token,r.code);
  }
}
const matches=new Map();
function api(req,body) {
  const token=body.token;
  if(req==='session') {
    if(token && profiles[token]) return {token,id:playerId(token),profile:publicProfile(profiles[token])};
    const t=id(); profiles[t]={name:'Wraith '+(1000+rand(9000)),points:0,games:0,wins:0,cosmetic:{...defaults}};save();
    return {token:t,id:playerId(t),profile:publicProfile(profiles[t])};
  }
  const p=profile(token);
  if(req==='profile') return {profile:publicProfile(p)};
  if(req==='update') {
    if(typeof body.name==='string') p.name=body.name.trim().replace(/[^a-zA-Z0-9 _-]/g,'').slice(0,18)||p.name;
    if(body.cosmetic) {
      const c=body.cosmetic;
      for(const [key,allowed] of Object.entries({body:['Phantom','Smoke','Crystal','Shadow'],mantle:['Cowl','Mantle','Armor'],mask:['Visor','Crown','Hollow'],victory:['Ascend','Scatter']}))
        if(allowed.includes(c[key])) p.cosmetic[key]=c[key];
      for(const key of ['eyes','aura']) if(/^#[0-9a-f]{6}$/i.test(c[key])) p.cosmetic[key]=c[key];
      if(typeof c.particles==='boolean') p.cosmetic.particles=c.particles;
    }
    save();return {profile:publicProfile(p)};
  }
  if(req==='leaderboard') return {leaders:Object.values(profiles).filter(x=>x.rankedGames>0).sort((a,b)=>b.points-a.points).slice(0,50).map(publicProfile)};
  if(req==='create' || req==='practice' || req==='quick' || req==='join') {
    if(req==='quick') {
      if(matches.has(token)) {const code=matches.get(token);matches.delete(token);return {room:view(getRoom(code,token),token)};}
      if(!queue.some(q=>q.token===token)) queue.push({token,at:Date.now()});
      matchQueue();
      if(matches.has(token)) {const code=matches.get(token);matches.delete(token);return {room:view(getRoom(code,token),token)};}
      return {queued:true};
    }
    let r;
    if(req==='join') {r=rooms.get(String(body.code).trim().toUpperCase());if(!r) throw Error('Room code not found.');join(r,token);}
    else {
      r=newRoom(req==='practice'?'practice':'private',token);
      if(req==='practice') r.players[0].ready=true;
    }
    return {room:view(r,token)};
  }
  if(req==='cancelQueue') {const i=queue.findIndex(q=>q.token===token);if(i>=0) queue.splice(i,1);matches.delete(token);return {};}
  if(req==='leave') {
    const r=getRoom(body.code,token);
    if(r.phase==='countdown') {r.phase='duel';startTurn(r);}
    if(r.phase==='duel') {
      const q=r.players.find(x=>x.id===playerId(token));q.hp=0;q.left=true;q.eliminated=Date.now();
      log(r,q.name+' left the chamber.');
      if(r.host===q.id) {const next=r.players.find(x=>x.hp>0&&!x.bot);if(next) r.host=next.id;}
      if(current(r)===q) advance(r); else if(r.players.filter(x=>x.hp>0).length<=1) finish(r);
    } else if(r.phase==='finished') {
      const q=r.players.find(x=>x.id===playerId(token));q.left=true;
      if(r.host===q.id) {const next=r.players.find(x=>!x.left&&!x.bot);if(next) r.host=next.id;}
    } else if(r.phase==='lobby') {
      r.players=r.players.filter(x=>x.id!==playerId(token));
      if(!r.players.length || r.mode==='practice') rooms.delete(r.code);
      else if(r.host===playerId(token)) r.host=r.players[0].id;
    }
    return {};
  }
  const r=getRoom(body.code,token), q=r.players.find(x=>x.id===playerId(token));
  q.lastSeen=Date.now();
  if(req==='state') return {room:view(r,token)};
  if(req==='lobby') {
    if(r.phase!=='lobby') throw Error('Lobby is closed.');
    if(roles.includes(body.role)) {
      if(roles.indexOf(body.role)>p.games) throw Error('Play more matches to unlock this role.');
      q.role=body.role;
    }
    if(typeof body.ready==='boolean') q.ready=body.ready;
    if(r.mode==='practice' && r.host===playerId(token) && ['Easy','Normal','Hard'].includes(body.difficulty)) r.difficulty=body.difficulty;
    if(r.mode==='quick' && r.players.every(x=>x.ready)) begin(r);
    if(typeof body.events==='boolean' && r.host===playerId(token)) r.events=body.events;
  } else if(req==='start') {
    if(r.host!==playerId(token) || r.phase!=='lobby' || (r.mode!=='practice' && r.players.length<2) || !r.players.every(x=>x.ready)) throw Error('At least two ready players are required.');
    begin(r);
  } else if(req==='intel') intelligence(r,q,body.action,body.target,body.value);
  else if(req==='aim') {
    if(r.phase!=='duel' || current(r)!==q || q.hp<=0 || Date.now()<r.turnAt || Date.now()>=r.deadline) throw Error('It is not your turn.');
    const t=r.players.find(x=>x.id===body.target && x.hp>0);
    if(!t) throw Error('Choose a living target.');
    r.aim={source:q.id,target:t.id};
  }
  else if(req==='release') {
    if(!r.aim || r.aim.source!==q.id || r.aim.target!==body.target) throw Error('Set your pulse target first.');
    release(r,q,body.target,body.claim);
  }
  else if(req==='emote') {
    if(r.phase!=='duel' || r.event==='Silent round' || q.hp<=0) throw Error('Emotes are unavailable.');
    const emotes=['a quiet salute','a spectral laugh','a defiant flare'];
    if(!Number.isInteger(body.index) || !emotes[body.index]) throw Error('Unknown emote.');
    if(q.lastEmote && Date.now()-q.lastEmote<10000) throw Error('Wait before sending another emote.');
    q.lastEmote=Date.now();log(r,q.name+' sends '+emotes[body.index]+'.');
  } else if(req==='rematch') {
    if(r.phase!=='finished' || r.host!==playerId(token)) throw Error('Only the host can reopen the lobby.');
    r.players=r.players.filter(x=>!x.left&&!x.bot);
    r.phase='lobby';r.players.forEach(x=>{x.ready=x.bot;x.hp=3;});r.log=[];r.standings=null;
  } else throw Error('Unknown request.');
  return {room:view(r,token)};
}
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.json':'application/json'};
http.createServer((req,res)=>{
  const url=new URL(req.url,'http://localhost');
  if(url.pathname==='/health' && req.method==='GET') {
    res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'});
    res.end(JSON.stringify({status:'ok',service:'last-chamber'}));return;
  }
  if(url.pathname.startsWith('/api/') && req.method==='POST') {
    let data='';
    req.on('data',chunk=>{data+=chunk;if(data.length>16000) req.destroy();});
    req.on('end',()=>{
      try {const result=api(url.pathname.slice(5),JSON.parse(data||'{}'));res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify(result));}
      catch(e) {res.writeHead(400,{'Content-Type':'application/json'});res.end(JSON.stringify({error:e.message}));}
    });return;
  }
  const name=url.pathname==='/'?'index.html':url.pathname.slice(1);
  const file=path.resolve(ROOT,'public',name);
  if(!file.startsWith(path.join(ROOT,'public')+path.sep)) {res.writeHead(404);res.end();return;}
  fs.readFile(file,(err,data)=>{
    if(err) {res.writeHead(404);res.end('Not found');return;}
    res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream'});res.end(data);
  });
}).listen(process.env.PORT||3000,'0.0.0.0',()=>console.log('LAST CHAMBER listening on http://localhost:'+(process.env.PORT||3000)));
