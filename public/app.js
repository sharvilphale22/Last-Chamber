let world=null;
import('./arena3d.js').then(m=>{world=m;if(profile) render();}).catch(e=>console.error('3D module unavailable',e));
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let token=localStorage.getItem('lc-session'), me='', profile=null, room=null, page='arena', modal='', draft=null, queued=false, lastState='', busy=false, lastPulse='', toastTimer, modalReturn='';
const roleInfo={
 Observer:['eye','Read the chamber','Reveal the true next pulse once per match.'],
 Manipulator:['spark','Distort the record','Invert your next claim and distort a targeted Observer’s reading.'],
 Survivor:['shield','Hold the line','Gain a ward and recover one focus once per match.'],
 Hunter:['target','Read your rival','Mark a rival’s decision for a larger prediction reward.']
};
async function api(route,data={}) {
 const res=await fetch('/api/'+route,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...data,token})});
 const out=await res.json();
 if(!res.ok) throw Error(out.error||'Request failed.');
 return out;
}
function toast(msg) {
 const t=$('#toast');t.textContent=msg;t.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('show'),3200);
}
async function perform(fn) {
 if(busy) return;
 busy=true;
 try {await fn();} catch(e){toast(e.message||'Connection lost. Try again.');} finally{busy=false;}
}
function setRoom(r) {
 const changed=!room||room.phase!==r.phase;
 room=r;sessionStorage.setItem('lc-room',r.code);page='match';queued=false;lastState=JSON.stringify(r);render();if(changed) window.scrollTo(0,0);
}
async function roomAction(route,data={}) {
 const out=await api(route,{code:room?.code,...data});
 if(out.room) setRoom(out.room);
}
function button(label,action,kind='secondary',extra='') {
 return `<button class="btn ${kind}" data-act="${action}" ${extra}>${label}</button>`;
}
function header() {
 const nav=[['arena','Arena'],['collection','Ghost forge'],['rankings','Rankings'],['guide','Field guide']];
 return `<header class="topbar"><div class="top-inner">
 <button class="brand" data-act="nav" data-page="arena" aria-label="Last Chamber home">${emblem(39)}<span>LAST<span class="brand-second"> CHAMBER</span></span></button>
 <nav aria-label="Main navigation">${nav.map(([k,l])=>`<button data-act="nav" data-page="${k}" class="nav-link ${page===k||(page==='match'&&k==='arena')?'active':''}">${l}</button>`).join('')}</nav>
 <button class="profile-pill" data-act="profile"><span class="profile-avatar">${emblem(25)}</span><span><b>${esc(profile.name)}</b><small>${esc(profile.rank)} · ${profile.points} pts</small></span></button>
 </div></header>`;
}
function sigil(type) {
 const color=type==='practice'?'#42b9d5':type==='private'?'#bd9de2':'#d94350';
 const center=type==='practice'?'<path d="m40 20 10 20-10 20-10-20Z"/><path d="M40 20v40M30 40h20"/>':type==='private'?'<path d="m40 22 16 9v18l-16 9-16-9V31Z"/><path d="m40 29 10 6v11l-10 6-10-6V35Z"/>':'<path d="m44 19-19 24h15l-4 18 20-26H41Z"/>';
 return `<svg class="sigil" viewBox="0 0 80 80" aria-hidden="true" style="color:${color}"><circle cx="40" cy="40" r="35" fill="currentColor" fill-opacity=".045" stroke="currentColor" stroke-opacity=".25"/><circle cx="40" cy="40" r="29" fill="none" stroke="currentColor" stroke-opacity=".4" stroke-dasharray="2 5"/><g stroke="currentColor" stroke-width="1.6" fill="currentColor" fill-opacity=".12" stroke-linejoin="round">${center}</g></svg>`;
}
function arenaPage() {
 return `<main class="shell chamber-home">
 <div class="chamber-heading"><div><div class="eyebrow"><span class="tiny-diamond"></span> UNDERGROUND ARENA</div><h1>The Chamber</h1></div><span class="online"><i></i> SERVER ONLINE</span></div>
 <div class="world-host" data-world><div class="world-hud"><span class="pill">Arena preview</span><span class="pill">2 seats</span></div></div>
 <div class="entry-strip"><div><h2>Enter the chamber</h2><p class="subtle">Choose a match and take your seat.</p></div>
 <div class="row">${button(icon('play',18)+' Practice','practice','primary')}${button(icon('users',18)+' Private room','private','secondary')}${button(icon('bolt',18)+' Quick match','quick','secondary')}</div></div>
 <div class="home-links">${button(icon('sliders',17)+' Ghost forge','forge','text-btn')}${button(icon('book',17)+' Field guide','guide','text-btn')}</div>
 </main>`;
}
function previewRoom() {
 const looks=[profile.cosmetic,{body:'Shadow',aura:'#d94350',eyes:'#d94350',mantle:'Armor',mask:'Crown'},
 {body:'Crystal',aura:'#ac8be3',eyes:'#ac8be3',mantle:'Mantle',mask:'Visor'},
 {body:'Smoke',aura:'#d5ab67',eyes:'#d5ab67',mantle:'Cowl',mask:'Hollow'}];
 return {preview:true,players:looks.slice(0,2).map((cosmetic,i)=>({id:'preview-'+i,name:i===0?profile.name:'Echo '+(i+1),role:['Observer','Hunter'][i],cosmetic,hp:3}))};
}
function forgePage() {
 const c=draft||profile.cosmetic;
 return `<main class="shell inner-page"><div class="eyebrow"><span class="tiny-diamond"></span> CHARACTER STUDIO</div><h1 class="page-title">Ghost forge</h1><p class="lead">Shape your spectral presence. Cosmetics are purely visual.</p>
 <div class="forge-layout"><div class="forge-preview"><div class="preview-ring"></div><div class="preview-ghost">${ghost(c,0,0,300,430)}</div><div class="preview-caption">LIVE PREVIEW <span> / ${esc(c.body.toUpperCase())}</span></div></div>
 <section class="panel forge-controls"><h2>Appearance</h2>
 ${[['body','Body style',['Phantom','Smoke','Crystal','Shadow']],['mantle','Cloak & armor',['Cowl','Mantle','Armor']],['mask','Mask',['Visor','Crown','Hollow']],['victory','Victory animation',['Ascend','Scatter']]].map(([key,label,opts])=>`<label class="field">${label}<select data-cosmetic="${key}">${opts.map(o=>`<option ${c[key]===o?'selected':''}>${o}</option>`).join('')}</select></label>`).join('')}
 <div class="color-fields">${[['eyes','Eye color'],['aura','Aura color']].map(([k,l])=>`<label class="field">${l}<input type="color" data-cosmetic="${k}" value="${esc(c[k])}"></label>`).join('')}</div>
 <label class="check"><input type="checkbox" data-cosmetic="particles" ${c.particles?'checked':''}> Floating particles</label>
 <div class="row">${button('Save appearance','save-forge','primary')}${button('Reset preview','reset-forge','secondary')}</div></section></div></main>`;
}
function guidePage() {
 const items=[
 ['01','The pulse cycle','A chamber holds up to six pulses, with one hidden flare. Each release consumes a pulse. A quiet pulse advances the cycle; a flare costs the target one soul shard and resets the chamber. Each ghost begins with three shards.'],
 ['02','Choose a target','On your turn, release toward yourself or a rival. A quiet release restores focus, with a larger recovery when aimed at yourself. A flare can eliminate a ghost. The last surviving presence wins.'],
 ['03','Gather intelligence','Before releasing, take one intelligence action. Analyse costs one focus and reveals which half contains the flare. Observe shows public information. Predict costs one focus and records a rival’s self or rival choice. Challenge checks the previous public claim.'],
 ['04','Choose a role','Roles are locked for the match. Observer reveals the next pulse; Manipulator inverts a claim; Survivor gains a ward and focus; Hunter earns a larger prediction bonus. Each role ability is usable once per match. Finish matches to unlock roles.'],
 ['05','Read the arena','Blackout hides the pulse count. Double points awards extra bonus points. Silent round mutes emotes. Chaos round shuffles turn order. Mystery round rewards the first self release. Bonuses are capped per match.']
 ];
 return `<main class="shell inner-page"><div class="eyebrow"><span class="tiny-diamond"></span> ARENA ARCHIVE</div><h1 class="page-title">Field guide</h1><p class="lead">Everything you need to enter the chamber.</p><div class="guide-list">${items.map(([n,t,d])=>`<article class="guide-item"><span>${n}</span><div><h3>${t}</h3><p>${d}</p></div></article>`).join('')}</div>${button('Enter practice '+icon('arrow',17),'practice','primary')}</main>`;
}
async function rankingsPage() {
 $('#app').innerHTML=header()+`<main class="shell inner-page"><div class="eyebrow">COMPETITIVE RECORD</div><h1 class="page-title">Rankings</h1><p class="lead">The highest ranked presences in the chamber.</p><div class="panel">Loading standings…</div></main>`;
 const {leaders}=await api('leaderboard');
 if(page!=='rankings') return;
 $('#app').innerHTML=header()+`<main class="shell inner-page"><div class="eyebrow"><span class="tiny-diamond"></span> COMPETITIVE RECORD</div><h1 class="page-title">Rankings</h1><p class="lead">The highest ranked presences in the chamber.</p><div class="panel leaderboard"><div class="table-head"><span>PLACE</span><span>GHOST</span><span>RANK</span><span>POINTS</span></div>
 ${leaders.length?leaders.map((p,i)=>`<div class="table-row"><span>#${i+1}</span><span class="leader-name"><i style="--a:${p.cosmetic.aura}">${emblem(23)}</i>${esc(p.name)}</span><span>${esc(p.rank)}</span><b>${p.points}</b></div>`).join(''):'<p class="empty">No completed matches yet. Enter the chamber to claim the first place.</p>'}</div></main>`;
}
function lobbyPage() {
 const self=room.players.find(p=>p.id===me), host=room.host===me;
 return `<main class="shell inner-page"><div class="section-bar"><div class="eyebrow"><span class="tiny-diamond"></span> PRE MATCH LOBBY</div>${button('Leave lobby','leave','text-btn')}</div>
 <h1 class="page-title">${room.mode==='practice'?'Practice chamber':room.mode==='quick'?'Match lobby':'Room lobby'}</h1><p class="lead">Choose your role and prepare for the duel.</p>
 ${room.unranked?'<div class="clue">Practice rematch limit reached: this match awards no ranking points.</div>':''}
 <div class="lobby-layout"><section class="panel"><div class="panel-head"><h2>Chamber roster</h2><span class="pill">${room.players.length} / 2</span></div>
 ${room.mode==='private'?`<div class="room-code"><span>ROOM CODE <b>${room.code}</b></span>${button('Copy code','copy','secondary')}</div>`:''}
 <div class="roster">${room.players.map(p=>`<div class="roster-row"><div class="roster-ghost">${ghost(p.cosmetic,0,0,42,54)}</div><div><b>${esc(p.name)} ${p.id===me?'(you)':''}</b><small>${esc(p.role)} · ${p.bot?'AI echo':p.id===room.host?'Host':'Player'}</small></div><span class="status ${p.ready?'ready':''}">${p.ready?'Ready':'Waiting'}</span></div>`).join('')}
 ${Array.from({length:Math.max(0,2-room.players.length)},()=>'<div class="roster-row empty-slot">'+(room.mode==='practice'?'Echo fills this seat at match start':'Waiting for another player')+'</div>').join('')}</div>
 ${host&&room.mode==='practice'?`<label class="field">Echo difficulty<select data-difficulty>${['Easy','Normal','Hard'].map(d=>`<option ${room.difficulty===d?'selected':''}>${d}</option>`).join('')}</select></label>`:''}
 ${host&&room.mode==='private'?`<label class="check"><input type="checkbox" data-events ${room.events?'checked':''}> Enable arena events</label>`:''}
 <div class="row">${button(self.ready?'Set not ready':'Ready up','ready','secondary')}${host&&room.mode!=='quick'?button('Start duel '+icon('arrow',18),'start','primary',(room.mode!=='practice'&&room.players.length<2)||!room.players.every(p=>p.ready)?'disabled':''):''}</div></section>
 <section class="panel"><h2>Select role</h2><p class="subtle">Your role stays fixed during the match.</p><div class="role-list">
 ${Object.entries(roleInfo).map(([name,[ic,title,desc]],i)=>`<button class="role-option ${self.role===name?'selected':''}" data-act="role" data-role="${name}" ${i>=profile.unlocked?'disabled':''}><span class="role-icon">${icon(i>=profile.unlocked?'lock':ic,22)}</span><span><b>${name}</b><small>${i>=profile.unlocked?'Unlock after '+i+' completed matches':desc}</small></span></button>`).join('')}</div></section></div></main>`;
}
function countdownPage() {
 return `<main class="shell match-page"><div class="world-host" data-world></div><section class="countdown panel"><div class="eyebrow">CHAMBER OPENING</div><div class="countdown-number" id="timer">3s</div><h2>Prepare your presence</h2><p class="subtle">The spectral cycle begins shortly.</p></section></main>`;
}
function playerHint(self) {
 const raw=self.clue||'';
 if(!raw) return null;
 let kind='info', text='';
 if(raw.startsWith('The flare is in the ')) {
  kind='warning';text='The danger is in the '+(raw.includes('first')?'first':'second')+' half of the remaining pulses.';
 } else if(raw.startsWith('Public record:')) {
  const count=raw.match(/(\d+) pulses remain/);
  text=count?count[1]+' pulses remain in the chamber.':'The public record is available.';
 } else if(raw.startsWith('True reading:')) {
  const flare=raw.includes('a flare');
  kind=flare?'warning':'info';text=flare?'The next pulse is dangerous.':'The next pulse is quiet.';
 } else if(raw.startsWith('Reading distorted')) {
  kind='prediction';text=raw.includes('a flare')?'Your reading suggests danger.':'Your reading suggests a quiet pulse.';
 } else if(raw.startsWith('Prediction recorded for ')) {
  kind='prediction';text=raw;
 } else if(raw.startsWith('Hunter mark placed on ')) {
  kind='prediction';text=raw.replace('Hunter mark placed on ','Your prediction marks ');
 } else if(raw.startsWith('Challenge succeeded')) {
  kind='warning';text='The last public claim was false.';
 } else if(raw.startsWith('Challenge failed')) {
  text='The last public claim was true.';
 } else if(raw.startsWith('A ward will')) {
  text='Your ward will absorb one flare.';
 } else if(raw.startsWith('Veil active')) {
  text='Your next public claim can be inverted.';
 } else return null;
 return {kind,text,subject:self.name};
}
function tableHints(self) {
 const hint=room.turn===self.id?playerHint(self):null;
 const claim=room.claim?.match(/^(.*) predicts (quiet|surge)$/);
 const card=(kind,subject,text)=>`<div class="table-hint ${kind}"><span class="hint-icon">${icon(kind==='warning'?'shield':kind==='prediction'?'target':'eye',18)}</span><span><b>${esc(subject)} · ${kind==='prediction'?'Uncertain':kind==='warning'?'Warning':'Information'}</b><small>${esc(text)}</small></span></div>`;
 return `<div class="table-hints" aria-live="polite">${hint?card(hint.kind,hint.subject,hint.text):''}
 ${claim?card('prediction',claim[1],'This player predicts a '+(claim[2]==='surge'?'dangerous':'quiet')+' pulse.'):''}</div>`;
}
function duelPage() {
 const self=room.players.find(p=>p.id===me), turn=room.players.find(p=>p.id===room.turn), mine=room.turn===me && self.hp>0 && Date.now()>=(room.turnAt||0);
 const rivals=room.players.filter(p=>p.id!==me&&p.hp>0);
 const hp=p=>`<span class="shards">${[0,1,2].map(i=>`<i class="${i<p.hp?'filled':''}"></i>`).join('')}</span>`;
 return `<main class="shell match-page"><div class="section-bar"><div class="eyebrow"><span class="tiny-diamond"></span> LIVE DUEL / ROUND ${room.round}</div>${button('Leave duel','leave','text-btn')}</div>
 <div class="world-host" data-world><div class="world-hud"><span class="pill">${esc(room.event||(room.unranked?'Unranked':'Spectral chamber'))}</span><span class="pill" id="timer">30s</span></div>${tableHints(self)}${button(icon('sliders',16)+(world?.soundEnabled()?' Audio on':' Audio off'),'audio-settings','sound-toggle')}</div>
 <div class="duel-layout"><section class="panel action-panel"><div class="panel-head"><div><div class="eyebrow muted">TURN CONTROL</div><h2>${self.hp<=0?'Spectating':mine?'Your move':esc(turn?.name||'Rival')+' is choosing'}</h2></div><span class="pill">${room.slots===null?'Count hidden':room.slots+' pulses left'}</span></div>
 <div class="resource-line">Focus <b>${self.focus} / 5</b> <span>·</span> ${self.shield?'Ward active':'No ward'}</div>
 <div class="intel-grid">${[['analyse','spark','Analyse · 1'],['observe','eye','Observe'],['predict','target','Predict · 1'],['challenge','shield','Challenge'],['ability',roleInfo[self.role][0],self.role+' ability']].map(([a,ic,l])=>button(icon(ic,17)+' '+l,'intel','secondary',`data-intel="${a}" ${!mine||self.used||(a==='ability'&&!self.charge)||((a==='analyse'||a==='predict')&&!self.focus)||(a==='challenge'&&!room.claim)?'disabled':''}`)).join('')}</div>
 <div class="release-row">${button('Aim pulse','aim-modal','secondary',!mine?'disabled':'')}${button('Release pulse '+icon('arrow',17),'release-modal','primary',!mine||!room.aim?'disabled':'')}${button('Emote','emote','secondary',room.event==='Silent round'?'disabled':'')}</div>
 ${room.aim?'<p class="subtle">Pulse target · '+esc(room.players.find(p=>p.id===room.aim.target)?.name||'')+'</p>':''}
 </section><details class="panel log-panel"><summary>Chamber record</summary>${room.claim?'<div class="claim">'+esc(room.claim)+'</div>':''}
 <div class="log-list">${room.log.slice(0,8).map(l=>`<div class="log-item"><i></i><span>${esc(l.message)}</span></div>`).join('')||'<p class="subtle">Awaiting the first release.</p>'}</div></details></div>
 ${room.players.length>2?`<div class="all-presences">${room.players.map(p=>`<span>${esc(p.name)} ${hp(p)}</span>`).join('')}</div>`:''}</main>`;
}
function finishPage() {
 const win=room.players.find(p=>p.id===room.winner), mine=room.standings?.find(p=>p.id===me);
 return `<main class="shell inner-page"><div class="world-host" data-world></div><section class="finish panel"><div class="eyebrow">DUEL COMPLETE</div><div class="finish-ghost ${win?.cosmetic?.victory==='Scatter'?'scatter':'ascend'}">${ghost(win?.cosmetic,0,0,160,220)}</div><h1 class="page-title">${win?.id===me?'Victory':esc(win?.name||'Winner')+' survives'}</h1><p class="lead">${mine?'You earned '+mine.reward+' points.':''}</p>
 <div class="standings">${(room.standings||[]).map((p,i)=>`<div><span>#${i+1} · ${esc(p.name)}</span><b>+${p.reward} pts</b></div>`).join('')}</div>
 <div class="row">${room.host===me?button('Rematch','rematch','primary'):''}${button('Return to arena','leave','secondary')}</div></section></main>`;
}
function render() {
 if(!profile) return;
 if(page==='rankings') {world?.unmountArena();rankingsPage().catch(e=>toast(e.message));return;}
 const content=page==='arena'?arenaPage():page==='collection'?forgePage():page==='guide'?guidePage():page==='match'&&room?(room.phase==='lobby'?lobbyPage():room.phase==='countdown'?countdownPage():room.phase==='duel'?duelPage():finishPage()):arenaPage();
 $('#app').innerHTML=header()+content;
 const host=$('[data-world]');
 if(host&&world) world.mountArena(host,page==='arena'?previewRoom():room);
 else if(!host) world?.unmountArena();
 tick();
}
let unlockTurn='';
function tick() {
 if(room?.phase==='duel' && room.turn===me && room.turnAt && Date.now()>=room.turnAt && unlockTurn!==String(room.turnAt)) {
  unlockTurn=String(room.turnAt);render();
 }
 const timer=$('#timer');
 if(timer&&room) timer.textContent=Math.max(0,Math.ceil((room.deadline-Date.now())/1000))+'s';
}
function showModal(type) {
 modal=type;
 const root=$('#modal-root'), self=room?.players.find(p=>p.id===me);
 let title='', body='';
 if(type==='private') {
  title='Private room';
  body=`<p class="subtle">Create a chamber for friends or enter a shared code.</p><form data-form="join"><label class="field">Room code<input name="code" placeholder="6-character code" maxlength="6" required autocomplete="off"></label><button class="btn secondary" type="submit">Join room ${icon('arrow',17)}</button></form><div class="divider">OR</div>${button('Create room '+icon('arrow',17),'create','primary')}`;
 } else if(type==='profile') {
  title='Presence profile';
  body=`<div class="profile-stats"><span><b>${profile.rank}</b>Rank</span><span><b>${profile.points}</b>Points</span><span><b>${profile.games}</b>Matches</span><span><b>${profile.wins}</b>Wins</span></div><div class="record-list"><h3>Achievements</h3><p class="subtle">${profile.achievements?.map(esc).join(' · ')||'Complete a match to earn your first achievement.'}</p><h3>Recent matches</h3>${(profile.history||[]).slice(0,5).map(h=>`<p class="subtle">${esc(h.mode)} · Place ${h.place} · +${h.reward} pts</p>`).join('')||'<p class="subtle">No completed matches yet.</p>'}</div><form data-form="profile"><label class="field">Display name<input name="name" maxlength="18" value="${esc(profile.name)}" required></label><button class="btn primary" type="submit">Save name</button></form>`;
 } else if(type==='audio-settings') {
  title='Audio settings';
  const v=world?.volumes()||{ambient:.35,effects:.65};
  body=`<p class="subtle">Audio engine · ${esc(world?.audioState()||'unavailable')}</p>
  ${button(world?.soundEnabled()?'Disable audio':'Enable audio','audio-enable','primary')}
  <label class="field volume-field">Ambient volume<input type="range" min="0" max="100" value="${Math.round(v.ambient*100)}" data-volume="ambient"></label>
  <label class="field volume-field">Effects volume<input type="range" min="0" max="100" value="${Math.round(v.effects*100)}" data-volume="effects"></label>`;
 } else if(type==='queue') {
  title='Finding a rival';
  body=`<div class="queue-visual"><span class="spinner"></span> Searching public matchmaking…</div><p class="subtle">A match begins when another presence joins the queue.</p>${button('Cancel search','cancel-queue','secondary')}`;
 } else if(type==='aim') {
  title='Aim spectral pulse';
  body=`<p class="subtle">Choose where to direct your next pulse.</p><form data-form="aim">
  <label class="field">Target<select name="target">${room.players.filter(p=>p.hp>0).map(p=>`<option value="${p.id}" ${p.id===room.aim?.target?'selected':''}>${p.id===me?'Yourself':esc(p.name)}</option>`).join('')}</select></label>
  <button class="btn primary" type="submit">Set target</button></form>`;
 } else if(type==='release') {
  title='Confirm release';
  body=`<p class="subtle">Choose a living target. A flare costs the target one shard; a quiet pulse restores your focus.</p>
  <form data-form="release"><p class="field">Target · ${esc(room.players.find(p=>p.id===room.aim?.target)?.name||'None')}</p><input type="hidden" name="target" value="${esc(room.aim?.target||'')}">
  <label class="field">Public claim<select name="claim"><option value="">No claim</option><option value="quiet">Claim: quiet</option><option value="surge">Claim: surge</option></select></label>
  <button class="btn primary" type="submit">Release pulse ${icon('arrow',17)}</button></form>`;
 } else if(type==='predict'||type==='hunter') {
  title=type==='hunter'?'Hunter prediction':'Record prediction';
  body=`<p class="subtle">Predict whether a rival will target themselves or another presence on their next turn.</p><form data-form="${type}">
  <label class="field">Rival<select name="target">${room.players.filter(p=>p.id!==me&&p.hp>0).map(p=>`<option value="${p.id}">${esc(p.name)}</option>`).join('')}</select></label>
  <label class="field">Prediction<select name="value"><option value="self">Targets self</option><option value="rival">Targets a rival</option></select></label>
  <button class="btn primary" type="submit">Record prediction</button></form>`;
 } else if(type==='leave') {
  title='Leave the chamber?';
  body=`<p class="subtle">${room?.phase==='duel'?'Leaving an active duel eliminates your presence.':'Your current room will be closed for you.'}</p><div class="row">${button('Leave chamber','confirm-leave','primary')}${button('Stay','close','secondary')}</div>`;
 } else if(type==='emote') {
  title='Spectral emote';
  body=`<div class="emote-list">${['A quiet salute','A spectral laugh','A defiant flare'].map((e,i)=>button(esc(e),'send-emote','secondary',`data-index="${i}"`)).join('')}</div>`;
 }
 root.innerHTML=`<div class="modal-backdrop" data-act="backdrop"><section class="modal" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="modal-head"><h2>${esc(title)}</h2>${button(icon('close',20),'close','icon-btn')}</div>${body}</section></div>`;
 root.querySelector('input,select,button')?.focus();
}
function closeModal() {modal='';$('#modal-root').innerHTML='';}
async function enter(route,data={}) {
 const out=await api(route,data);
 closeModal();
 if(out.room) setRoom(out.room);
 else if(out.queued) {queued=true;showModal('queue');}
}
async function leaveRoom() {
 if(room) await api('leave',{code:room.code});
 room=null;sessionStorage.removeItem('lc-room');profile=(await api('profile')).profile;lastState='';page=modalReturn||'arena';modalReturn='';closeModal();render();window.scrollTo(0,0);
}
async function navigate(p) {
 if(room) {modalReturn=p;showModal('leave');return;}
 page=p;draft=null;render();window.scrollTo(0,0);
}
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-act]');if(!el||el.disabled) return;
 const a=el.dataset.act;
 if(!['audio-enable','audio-settings','backdrop'].includes(a)) world?.soundCue(['seat-target','release-modal'].includes(a)?'table':'select');
 if(a==='backdrop') {if(e.target===el && modal!=='queue') closeModal();return;}
 if(a==='close') {if(modal==='queue') perform(async()=>{await api('cancelQueue');queued=false;closeModal();});else {modalReturn='';closeModal();}return;}
 if(a==='seat-target') {
  if(room?.phase==='duel' && room.turn===me && Date.now()>=(room.turnAt||0)) {
   showModal('aim');const select=$('[data-form="aim"] select[name="target"]');
   if(select&&Array.from(select.options).some(o=>o.value===el.dataset.player)) select.value=el.dataset.player;
  } return;
 }
 if(a==='audio-settings') {showModal('audio-settings');return;}
 if(a==='audio-enable') {perform(async()=>{
  const on=await world?.toggleSound();
  if(on) world?.soundCue('select');
  showModal('audio-settings');render();
 });return;}
 if(a==='nav') {perform(()=>navigate(el.dataset.page));return;}
 if(a==='forge') {perform(()=>navigate('collection'));return;}
 if(a==='guide') {perform(()=>navigate('guide'));return;}
 if(['private','profile','emote'].includes(a)) {showModal(a);return;}
 if(a==='practice') {perform(()=>enter('practice'));return;}
 if(a==='create') {perform(()=>enter('create'));return;}
 if(a==='quick') {perform(()=>enter('quick'));return;}
 if(a==='cancel-queue') {perform(async()=>{await api('cancelQueue');queued=false;closeModal();});return;}
 if(a==='leave') {modalReturn='';showModal('leave');return;}
 if(a==='confirm-leave') {perform(leaveRoom);return;}
 if(a==='copy') {perform(async()=>{await navigator.clipboard.writeText(room.code);toast('Room code copied.');});return;}
 if(a==='role') {perform(()=>roomAction('lobby',{role:el.dataset.role}));return;}
 if(a==='ready') {perform(()=>roomAction('lobby',{ready:!room.players.find(p=>p.id===me).ready}));return;}
 if(a==='start'||a==='rematch') {perform(()=>roomAction(a));return;}
 if(a==='release-modal') {showModal('release');return;}
 if(a==='aim-modal') {showModal('aim');return;}
 if(a==='intel') {
  const action=el.dataset.intel;
  if(action==='predict') {showModal('predict');return;}
  if(action==='ability'&&room.players.find(p=>p.id===me).role==='Hunter') {showModal('hunter');return;}
  perform(()=>roomAction('intel',{action}));return;
 }
 if(a==='send-emote') {perform(async()=>{await roomAction('emote',{index:Number(el.dataset.index)});closeModal();});return;}
 if(a==='save-forge') {perform(async()=>{const out=await api('update',{cosmetic:draft||profile.cosmetic});profile=out.profile;draft=null;toast('Appearance saved.');render();});return;}
 if(a==='reset-forge') {draft=null;render();return;}
});
document.addEventListener('input',e=>{
 if(e.target.dataset.volume) world?.setVolume(e.target.dataset.volume,Number(e.target.value)/100);
});
document.addEventListener('change',e=>{
 const el=e.target;
 if(el.dataset.cosmetic) {
  if(!draft) draft={...profile.cosmetic};
  draft[el.dataset.cosmetic]=el.type==='checkbox'?el.checked:el.value;
  render();
 }
 if(el.hasAttribute('data-difficulty')) perform(()=>roomAction('lobby',{difficulty:el.value}));
 if(el.hasAttribute('data-events')) perform(()=>roomAction('lobby',{events:el.checked}));
});
document.addEventListener('submit',e=>{
 const form=e.target.closest('[data-form]');if(!form) return;
 e.preventDefault();
 const data=Object.fromEntries(new FormData(form)), type=form.dataset.form;
 perform(async()=>{
  if(type==='join') await enter('join',data);
  if(type==='profile') {profile=(await api('update',data)).profile;closeModal();render();toast('Profile saved.');}
  if(type==='release') {await roomAction('release',data);closeModal();}
  if(type==='aim') {await roomAction('aim',data);closeModal();}
  if(type==='predict'||type==='hunter') {await roomAction('intel',{action:type==='hunter'?'ability':'predict',...data});closeModal();}
 });
});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&modal) {if(modal==='queue') perform(async()=>{await api('cancelQueue');queued=false;closeModal();});else {modalReturn='';closeModal();}}
});
async function poll() {
 if(busy) return;
 try {
  if(queued) {
   const out=await api('quick');
   if(out.room) {closeModal();setRoom(out.room);}
  } else if(room) {
   const out=await api('state',{code:room.code});
   const sig=JSON.stringify(out.room);
   if(sig!==lastState) {
    const oldPhase=room.phase, oldTurn=room.turn;
    room=out.room;lastState=sig;
    if(oldPhase!==room.phase) {closeModal();window.scrollTo(0,0);}
    else if(oldTurn!==room.turn && ['aim','release','predict','hunter'].includes(modal)) closeModal();
    render();
   }
   if(room.phase==='finished'&&oldPhaseRefresh!==room.code+room.matchId) {
    oldPhaseRefresh=room.code+room.matchId;
    profile=(await api('profile')).profile;render();
   }
  }
 } catch(e) { if(!connectionWarned) {toast('Connection interrupted. Reconnecting…');connectionWarned=true;} return; }
 connectionWarned=false;
}
let connectionWarned=false, oldPhaseRefresh='';
async function init() {
 try {
  const out=await api('session');
  token=out.token;me=out.id;profile=out.profile;localStorage.setItem('lc-session',token);
  const saved=sessionStorage.getItem('lc-room');
  if(saved) {
   try {setRoom((await api('state',{code:saved})).room);}
   catch(e) {sessionStorage.removeItem('lc-room');render();}
  } else render();
 } catch(e) {
  $('#app').innerHTML='<div class="loading">Unable to connect. <button class="btn primary" onclick="location.reload()">Retry</button></div>';
 }
}
init();
setInterval(poll,700);
setInterval(tick,250);
