
// EVENT label removed 25 Aug 2026: cohorts are separated by timestamp window, so the per-wave
// label carried no information the record does not already hold. The DB column stays for the
// historical waves and defaults to '' (collect.php already tolerates the missing field).
let step=0, results=[], totals={}, core={};   // totals=all 10 trials (raw record); core=the 8 dimension trials that determine the result
let profile={age:null,play:[],pref:[]}, consent={agreed:false,version:"v2",ts:null};
const SCREEN_BG={attract:"scene_hub",prologue:"scene_approach",consent:"scene_consent",bio:"scene_ledger",reveal:"scene_reveal"};
function show(id){document.querySelectorAll(".screen").forEach(s=>s.classList.remove("on"));document.getElementById(id).classList.add("on");
  [...document.body.classList].filter(c=>c.indexOf("scr-")===0).forEach(c=>document.body.classList.remove(c));document.body.classList.add("scr-"+id);
  document.getElementById("progress").style.display=(id==="trial")?"block":"none";if(id!=="trial")stopPaint();_rstReset();
  document.getElementById("rst").style.display=(id==="attract"||id==="reveal")?"none":"block";
  document.getElementById("brand").style.display=(id==="reveal")?"none":"flex";
  const bg=SCREEN_BG[id];if(bg){document.getElementById("stage").style.backgroundImage=`url(assets/${bg}.jpg)`;}
  cueFor(scrollerFor(id));}
// Which element actually scrolls on a given screen. The consent and bio cards scroll
// inside .card2 (max-height:92vh); their .center wrapper is inset:0 and always fits, so
// watching .center meant the cue never appeared and the button below the fold looked
// like the end of the screen.
function scrollerFor(id){
  if(id==="reveal")return document.getElementById("scroll");
  if(id==="attract")return null;
  if(id==="trial"){const c=document.getElementById("card");return (c&&c.style.display!=="none")?c:document.getElementById("framing");}
  return document.querySelector("#"+id+" .card2")||document.querySelector("#"+id+" .center");
}
function resetParticipant(){
  profile={age:null,play:[],pref:[]};
  consent={agreed:false,version:"v2",ts:null};
  document.querySelectorAll("#q-age .chip.on,#q-play .chip.on").forEach(c=>c.classList.remove("on"));
  const k=document.getElementById("chk");if(k){k.classList.remove("on");k.textContent="";}
  const b=document.getElementById("enterBtn");if(b){b.disabled=true;b.style.opacity=.5;}
}
function toAttract(){resetParticipant();show("attract");}
document.getElementById("attract").addEventListener("click",()=>show("prologue"));
function toggleAgree(){consent.agreed=!consent.agreed;consent.ts=consent.agreed?new Date().toISOString():null;
  const k=document.getElementById("chk");k.classList.toggle("on",consent.agreed);k.textContent=consent.agreed?"✓":"";
  const b=document.getElementById("enterBtn");b.disabled=!consent.agreed;b.style.opacity=consent.agreed?1:.5;}
function pick(el,q,multi){const g=el.parentNode;
  if(multi){el.classList.toggle("on");profile[q]=[...g.querySelectorAll(".chip.on")].map(c=>c.dataset.v);}
  else{g.querySelectorAll(".chip").forEach(c=>c.classList.remove("on"));el.classList.add("on");profile[q]=el.dataset.v;}}
// build bio chips
for(const q in BIOQ){document.getElementById("q-"+q).innerHTML=BIOQ[q].map(v=>`<span class="chip" data-v="${v}" onclick="pick(this,'${q}',${q==='play'||q==='pref'?1:0})">${v}</span>`).join("");}
function start(){step=0;results=[];totals={};core={};show("trial");trial();}
function trial(){
  const D=ALL[step];
  document.getElementById("stage").style.backgroundImage=`url(assets/${D.img}.jpg)`;
  document.getElementById("teb").textContent=step<DIMS.length?`Floor ${step+1} of ${DIMS.length}`:"The summit";
  document.getElementById("tttl").textContent=D.room;
  document.getElementById("progress").style.width=(100*step/ALL.length)+"%";
  playPaint(D.img);
  document.getElementById("falcon").style.opacity=1;
  const fr=document.getElementById("framing");fr.style.display="block";fr.className="panel fade";
  fr.innerHTML=`<div class="who">${D.who}</div><div class="say">${D.framing}</div><button class="btn go" onclick="approach()">${D.mix?"Step to the nexus ▸":"Step to the shard ▸"}</button>`;
  const c=document.getElementById("card");c.style.display="none";c.innerHTML="";cueFor(fr);
}
function approach(){
  stopPaint();
  const D=ALL[step];window._t0=Date.now();document.getElementById("framing").style.display="none";
  const c=document.getElementById("card");
  let h=`<div class="room">${D.room}</div><div class="q">${D.q}</div>`;
  D.o.forEach((o,i)=>{h+=`<button class="opt" onclick="choose(${i})"><b class="onum">${i+1}</b>${o[0]}</button>`;});
  c.innerHTML=h;c.style.display="block";c.className="panel fade";c.scrollTop=0;cueFor(c);
}
function add(pole,pts){totals[pole]=(totals[pole]||0)+pts;}
function choose(i){
  const D=ALL[step],o=D.o[i];
  if(D.mix){for(const p in o[1])add(p,o[1][p]);results.push({step,dimension:D.id,type:"mixed",choice:o[0],scores:o[1],latency_ms:Date.now()-(window._t0||Date.now())});}
  else{add(o[1],o[2]);core[o[1]]=(core[o[1]]||0)+o[2];const side=o[1]===D.L?"left":"right";results.push({step,dimension:D.id,type:"single",choice:o[0],pole:o[1],score:o[2],side,latency_ms:Date.now()-(window._t0||Date.now())});}
  document.getElementById("card").style.display="none";
  document.getElementById("falcon").style.opacity=1;
  const FB={learning:{left:"The floating pages settle into ordered rows, runes aligning neatly as you pass.",right:"Loose pages whirl up around you, rearranging in playful new patterns."},deciding:{left:"The hourglass slows, as if honoring a choice well weighed.",right:"The sand leaps through the glass in one bright arc, swift as your call."},creating:{left:"Half-built devices turn toward you, sparks sketching shapes never seen.",right:"The workshop hums as familiar tools fall perfectly into line."},contributing:{left:"A dozen crests on the war-map glow softly, each a place you could stand.",right:"One crest on the war-map blazes bright and steady, claiming you completely."},coping:{left:"The storm softens where you stand; your companions breathe again.",right:"The storm breaks against you and parts; the way ahead stands clear."},communicating:{left:"Your words catch the light and linger, like sparks of a story.",right:"Your words set into the stone in clean, exact lines, made to last."},collaborating:{left:"The hearth flares warm, and the circle around it draws closer.",right:"Far sending-stones wake one by one, answering toward the horizon."},leading:{left:"The five mages stir, each lifting their own light a little higher.",right:"The five mages fall into formation, the ritual snapping into shape."},summit1:"The nexus steadies under your hand, all eight shards burning as one.",summit2:"Dawn light gathers in the keystone; what you leave behind takes shape."};
  const beats=["The shard flares, drinks in your choice, and dissolves into warm light.","The keystone settles, and the way above unseals.","Light pools upward; the next trial opens to you.","The chamber exhales. You climb on."];
  const _sc=ALL[step],_fb=FB[_sc.id],_side=(results[results.length-1]||{}).side;const _msg=_fb?(typeof _fb==="string"?_fb:(_fb[_side]||beats[step%beats.length])):beats[step%beats.length];
  const _last=step>=ALL.length-1;const fr=document.getElementById("framing");fr.style.display="block";fr.className="panel fade";
  fr.innerHTML=`<div class="say">${_last?"The Tower falls silent, and turns its gaze upon you…":_msg}</div><button class="btn go" onclick="afterBeat()">${_last?"Receive your reading ▸":"Climb on ▸"}</button>`;cueFor(fr);
}
function afterBeat(){document.getElementById("framing").style.display="none";step++;if(step<ALL.length)trial();else reveal();}
function _fnv(s){let x=2166136261>>>0;for(let i=0;i<s.length;i++){x^=s.charCodeAt(i);x=Math.imul(x,16777619)>>>0;}return x>>>0;}
// primary/secondary come from the 8 balanced dimension trials only (fair across all 16 poles);
// ties are broken by a hash of the whole response vector, not by chamber order, so no dimension is favored.
function ranked(){const sig=POLES.map(p=>core[p]||0).join(",");return Object.keys(core).sort((a,b)=>(core[b]-core[a])||(_fnv(a+"#"+sig)-_fnv(b+"#"+sig)));}
// ---- metaframe spider chart (same geometry as the metaframe.alsob.de report) ----
const DIRS={PM:[["learning",[0,-1]],["deciding",[1,0]],["creating",[0,1]],["contributing",[-1,0]]],
            TS:[["coping",[0.7071,-0.7071]],["communicating",[0.7071,0.7071]],["collaborating",[-0.7071,0.7071]],["leading",[-0.7071,-0.7071]]]};
const DIMEXPLAIN={learning:"Learning, how you take on new knowledge: structured study (Scholar) or bold exploration (Explorer).",deciding:"Deciding, how you commit: weighing the evidence (Analyst) or trusting instinct (Intuitionist).",creating:"Creating, how you make: dreaming up new ideas (Visionary) or perfecting what works (Executor).",contributing:"Contributing, how you add value: many skills (Generalist) or deep mastery (Specialist).",coping:"Coping, how you hold under pressure: steadying emotions (Healer) or absorbing the hit (Tank).",communicating:"Communicating, how your voice carries: vivid stories (Bard) or precise clarity (Lore Keeper).",collaborating:"Collaborating, where your team energy goes: inward bonds (Settler) or outward reach (Scout).",leading:"Leading, how you steer a group: empowering others (Enabler) or calling the shots (Shotcaller)."};
const DIMBY=Object.fromEntries(DIMS.map(d=>[d.id,d]));
function spokeVals(totals){const o={};DIMS.forEach(d=>{const net=(totals[d.R]||0)-(totals[d.L]||0);o[d.id]=Math.max(4,Math.min(96,50+net*50/8));});return o;}
function quad(group,totals){
  // bipolar spectrum: each dimension is one axis, its two poles at opposite ends, balance at the centre.
  const U=a=>{const r=a*Math.PI/180;return [Math.cos(r),-Math.sin(r)];};
  const AX={PM:[["learning",90],["creating",45],["deciding",0],["contributing",135]],
            TS:[["coping",90],["collaborating",45],["communicating",0],["leading",135]]};
  const col=group==="PM"?"#b8862e":"#4a6fb0",fill=group==="PM"?"rgba(184,134,46,0.20)":"rgba(74,111,176,0.18)";
  const R=78,padX=104,padY=64,cx=R+padX,cy=R+padY,W=cx*2,H=cy*2,ax=AX[group];let s="";
  const net=k=>(totals[DIMBY[k].R]||0)-(totals[DIMBY[k].L]||0);
  [0.5,1].forEach(fr=>{s+=`<circle cx="${cx}" cy="${cy}" r="${(R*fr).toFixed(1)}" fill="none" stroke="#cdbb95" stroke-width="1" ${fr===0.5?'stroke-dasharray="3 3"':''}/>`;});
  ax.forEach(([k,a])=>{const u=U(a);s+=`<line x1="${(cx+u[0]*R).toFixed(1)}" y1="${(cy+u[1]*R).toFixed(1)}" x2="${(cx-u[0]*R).toFixed(1)}" y2="${(cy-u[1]*R).toFixed(1)}" stroke="${col}" stroke-width="1.6" opacity="0.45"/>`;});
  const D=ax.map(([k,a])=>{const u=U(a),n=net(k),mag=Math.min(1,Math.abs(n)/8),dir=n<0?1:-1;return [cx+u[0]*R*mag*dir,cy+u[1]*R*mag*dir];});
  const poly=D.slice().sort((p,q)=>Math.atan2(p[1]-cy,p[0]-cx)-Math.atan2(q[1]-cy,q[0]-cx)); // connect in angular order so the web never self-crosses
  s+=`<polygon points="${poly.map(p=>p[0].toFixed(1)+","+p[1].toFixed(1)).join(" ")}" fill="${fill}" stroke="${col}" stroke-width="2.2"/>`;
  s+=`<circle cx="${cx}" cy="${cy}" r="2.4" fill="#8a7a5c"/>`;
  D.forEach(p=>{s+=`<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="4" fill="${col}"/>`;});
  ax.forEach(([k,a])=>{const Dm=DIMBY[k],u=U(a),n=net(k);
    const tip=(vec,name,lean)=>{const off=R+12+(Math.abs(vec[1])>0.4?9:0),lx=cx+vec[0]*off,ly=cy+vec[1]*off,anc=vec[0]>0.3?"start":vec[0]<-0.3?"end":"middle",w=lean?"700":"400",f=lean?col:"#6b5d42";
      return `<text class="dimlbl" data-k="${k}" x="${lx.toFixed(1)}" y="${(ly+3).toFixed(1)}" text-anchor="${anc}" font-size="11" font-weight="${w}" fill="${f}">${name}</text>`;};
    s+=tip(u,Dm.L,n<-1)+tip([-u[0],-u[1]],Dm.R,n>1);});
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" style="max-width:300px;display:block;margin:2px auto 0" font-family="Alegreya,Georgia,serif">${s}</svg>`;
}

// 1.11: "Where you stand" renders each dimension as a centre-line bar, both poles named,
// with the leaning pole's one-liner beneath. Added after first-cohort feedback (people were
// unsure where exactly they stand in the metaframe) and the Barnum-arm result: the response
// is more model information, not more flattery. The dot alone carries the lean, matching the
// charts; there are deliberately no strength words. The balanced branch cannot occur with the
// festival short form (one graded trial per dimension, net is never 0) but guards the long form.
function wys(dims){
  const PMD={learning:1,deciding:1,creating:1,contributing:1};
  const rows=dims.map(d=>{
    const g=PMD[d.dimension]?"pm":"ts";
    const pos=(50+(d.net/8)*50).toFixed(1);
    const lean=d.strength===0?null:d.dominant;
    const flav=lean?FLAV[lean]:FLAV_BAL;
    return `<div class="wysrow">
      <div class="wysgrid">
        <span class="wysdim ${g}">${DIMLABEL[d.dimension]}</span>
        <span class="wystrack"><i class="wysmid"></i><i class="wysdot ${g}" style="left:${pos}%"></i>
          <em class="wyspole l${lean===d.left?" on":""}">${d.left}</em>
          <em class="wyspole r${lean===d.right?" on":""}">${d.right}</em></span>
      </div>
      <div class="wysflav">${lean?"":"<b>Balanced</b> \u00b7 "}${flav}</div>
    </div>`;}).join("");
  return `<div class="pill"><div class="lab">\u2756 Where you stand</div><div class="val">${rows}
    <div class="wysnote">Eight spectrums, no better side. Your dot shows the way you lean, and the line beneath is what that style brings.</div></div></div>`;
}
function reveal(){
  window._kept=0;window._finWarned=0;
  const r=ranked();const primary=r[0],secondary=r[1]||COMP[primary];
  const aan=w=>/^[AEIOUaeiou]/.test(w||"")?"an":"a";
  const cap=w=>(w||"").charAt(0).toUpperCase()+(w||"").slice(1);
  // per-dimension dominant for the record
  const dims=DIMS.map(D=>{const net=(core[D.R]||0)-(core[D.L]||0);return {dimension:D.id,left:D.L,right:D.R,net,dominant:net>=0?D.R:D.L,strength:Math.abs(net)};});
  const careers=[...new Set([...CAREERS[primary],...CAREERS[secondary]])].slice(0,6);
  // best teammates = complementary opposites (synergy). Keep ally 1 as your defining opposite; if your two
  // styles share a meta-category, pull ally 2 to the other half so the party covers both sides of the model.
  const _PM={learning:1,deciding:1,creating:1,contributing:1};
  const _clOf=p=>{const D=DIMS.find(d=>d.L===p||d.R===p);return D&&_PM[D.id]?"PM":"TS";};
  let mate1=COMP[primary], mate2=COMP[secondary];
  if(_clOf(primary)===_clOf(secondary)){const _o=_clOf(primary)==="PM"?"TS":"PM";const _q=Object.keys(core).filter(p=>_clOf(p)===_o).sort((a,b)=>core[b]-core[a])[0];if(_q)mate2=COMP[_q];}
  const aspects=dims.map(d=>({dimension:DIMLABEL[d.dimension],pole:d.dominant}));
  const head=p=>`assets/ui/head_${SPRITE[p]}.png`;
  const ap=AUG.poles[primary]||{schoolFit:[],studyMoves:[],youShine:[],nextMoves:[]};
  const reading=ARCHDESC[primary+"|"+secondary]||DESC[primary]||ap.description||"";
  const top=r.slice(0,3);
  let worlds=Object.keys(AUG.jobWorlds).map(w=>[w,AUG.jobWorlds[w].filter(p=>top.includes(p)).length]).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]).slice(0,2).map(x=>x[0]);
  if(!worlds.length)worlds=[Object.keys(AUG.jobWorlds).find(w=>AUG.jobWorlds[w].includes(primary))||"Build, Design & Create"];
  const archetype=ARCH[primary+"|"+secondary]||"";
  // the readings are third-person fragments without terminal punctuation; give them one
  const _stop=t=>{t=(t||"").trim();return t&&!/[.!?]$/.test(t)?t+".":t;};
  const summary={title:TITLE[primary],archetype,poetic:POETIC[primary+"|"+secondary]||"",primary,secondary,champion:CH[primary],pop:POP[primary],real:REAL[primary],description:DESC[primary]||ap.description||"",sublabel:SUB[primary],line:`You are ${archetype?`<b>${archetype}</b>, ${aan(primary)}`:aan(primary)} ${primary} with a streak of the ${secondary}.`,reading:_stop(reading),strengths:[cap(STRENGTH[primary])+".",cap(STRENGTH[secondary])+"."],careers,teammates:[mate1,mate2],aspects,worlds,schoolFit:ap.schoolFit,studyMoves:ap.studyMoves,youShine:ap.youShine,nextMoves:ap.nextMoves,image:SPRITE[primary]};
  // NOTE: never put the inlined base64 head (head(primary)) in the record. At 129-245 KB it
  // blows past the collector’s 128 KB MAX_BYTES (every POST got 400 err:size) and bloats localStorage.
  window._record={id:_uuid(),timestamp:new Date().toISOString(),app_version:APP_VERSION,consent,profile,responses:results,totals,coreTotals:core,primary,secondary,dimensions:dims,summary};
  const jobs=careers.slice(0,3).join(" · ");
  const shine=(ap.youShine||[]).slice(0,2);
  document.getElementById("scroll").innerHTML=`
    <button class="backtocard" onclick="showHero(1)">↺ Back to my card</button>
    <div class="cardhd">
      <div class="kick">your metaframe character</div>
      <div class="ttl">${POETIC[primary+"|"+secondary]||TITLE[primary]}</div>
      <div class="kick">${primary} · ${secondary}</div>
      <div class="rule"></div>
    </div>
    <div class="essence">${summary.line}</div>
    <div class="reading">${summary.reading}</div>
    <div class="cardbody">
      <div class="cardport">
        <div class="frame" style="background-image:url(${head(primary)})"></div>
        <div class="kin"><span class="ttl2">kindred spirits</span><b>${POP[primary]}</b> &amp; <b>${REAL[primary]}</b><br>champion kin: <b>${CH[primary]}</b></div>
        <div class="cc pm"><h4>Personal Mastery<small>+ what you bring</small></h4>${quad("PM",core)}</div>
        <div class="cc ts"><h4>Team Synergy<small>× how you multiply</small></h4>${quad("TS",core)}</div>
        <div class="spokenote">Each line runs between two opposite strengths, and your dot shows which way you lean.</div>
      </div>
      <div class="cardcol">
        <div class="pill"><div class="lab">★ Approaches to explore</div><div class="val">${cap(STRENGTH[primary])}, and also ${STRENGTH[secondary]}.</div></div>
        ${wys(dims)}
        <div class="pillrow">
        ${shine.length?`<div class="pill"><div class="lab">☀ You shine when</div><div class="val"><ul class="mini">${shine.map(x=>`<li>${x}</li>`).join("")}</ul></div></div>`:""}
        <div class="pill"><div class="lab">✦ You could flourish in</div><div class="val"><b>${worlds.join(" · ")}</b><br>For example: ${jobs}</div></div>
        </div>
        <div class="pill"><div class="lab">⚔ Who to look out for</div>
          <div class="mate"><i style="background-image:url(${head(mate1)})"></i><div>${cap(aan(mate1))} <b>${mate1}</b>, who ${FLAV[mate1].charAt(0).toLowerCase()+FLAV[mate1].slice(1)}</div></div>
          <div class="mate"><i style="background-image:url(${head(mate2)})"></i><div>${cap(aan(mate2))} <b>${mate2}</b>, who ${FLAV[mate2].charAt(0).toLowerCase()+FLAV[mate2].slice(1)}</div></div>
          <div class="matenote">They come at the work from your other side, so they could help you. How well you work together depends on the task and how you coordinate.</div></div>
      </div>
    </div>
    <div class="cardfoot">
      ${resultQR()}
      <div class="foot-btns">
        <button class="btn ghost" onclick="window._kept=1;downloadCard()">⬇ Save my card</button>
        <button class="btn" id="finishbtn" onclick="finish()">Finish ▸</button>
      </div>
      <div class="finnote" id="finnote">Your card lives only on this screen. Keep it first, or tap Finish again.</div>
    </div>
    <div class="hint">Every type is equally valuable. This is a reflection, not a ranking.</div>
    <div class="cav">This result describes indicative behavioral preferences, for reflection and team conversation. This instrument has not yet established reliability or validity. It does not measure ability or predict how well two people will work together, and it must not be used for hiring, selection, promotion or any other high-stakes decision about a person.</div>
    <div class="cav ainote">Illustrations made with AI image tools and reviewed by the metaframe team.</div>
    <div class="cardbrand"><span><img class="uia" src="assets/ui/logo_uia.png" alt="University of Agder"/></span><span><img class="mg" src="assets/ui/logo_meta.png" alt="metagame"/></span></div>`;
  window._rev=Date.now();show("reveal");document.getElementById("scroll").scrollTop=0;showHero();
  commitRun();   // collect at reveal: the run is saved + queued the moment the result is shown (no Finish tap needed)
}
// Save the current run locally and queue it for the collector. Runs once per record
// (guarded by id), so a second call can never double-store or double-send.
function commitRun(){
  const rec=window._record;if(!rec||window._committed===rec.id)return;window._committed=rec.id;
  try{const all=JSON.parse(localStorage.getItem("mf_runs")||"[]");all.push(rec);localStorage.setItem("mf_runs",JSON.stringify(all));}catch(e){_storageWarn();}
  enqueue(rec);   // syncs now if online, automatically later if not (server also dedupes by client_id)
}
let _bt=0,_btT;
function brandTap(){_bt++;clearTimeout(_btT);_btT=setTimeout(()=>{_bt=0;},1200);if(_bt>=3){_bt=0;exportAll();}}
function exportAll(){if(!OPERATOR_PIN||prompt("Operator PIN")!==OPERATOR_PIN)return;const raw=localStorage.getItem("mf_runs")||"[]";const n=JSON.parse(raw).length;const b=new Blob([raw],{type:"application/json"});const a=document.createElement("a");a.href=URL.createObjectURL(b);a.download="metaframe_runs_export.json";a.click();const t=document.getElementById("toast");if(t){t.textContent=n+" runs exported from this iPad";t.style.display="block";t.className="fade";setTimeout(()=>{t.style.display="none";},2600);}}
// ---- durable offline queue: every finished run is stored on-device and synced to SQL when online ----
let _memq=[];
function _q(){try{const s=JSON.parse(localStorage.getItem("mf_queue")||"[]");return _memq.length>s.length?_memq.slice():s;}catch(e){return _memq.slice();}}
function _uuid(){try{if(self.crypto&&crypto.randomUUID)return crypto.randomUUID();}catch(e){}return "r-"+Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,10);}
function _storageWarn(){const t=document.getElementById("toast");if(t){t.textContent="This device is low on storage. Please ask a keeper for help.";t.style.display="block";t.className="fade";setTimeout(()=>{t.style.display="none";},3600);}}
function _qs(a){try{localStorage.setItem("mf_queue",JSON.stringify(a));_memq=[];}catch(e){_memq=a.slice();_storageWarn();}}
let _flushing=false;
// 25 Sep 2026 (review fix, folded into the undeployed 1.11): the queue is re-read from storage after every
// response and the sent item is removed by identity, so a run enqueued while a POST is in flight can no
// longer be overwritten by the stale copy; every POST gives up after 20 s, so a hanging connection cannot
// hold the queue; and a timer retries every 60 s while anything is queued.
function _same(a,b){return a===b||(!!a&&!!b&&(a.id&&b.id?a.id===b.id:JSON.stringify(a)===JSON.stringify(b)));}
function _drop(item){const cur=_q();const i=cur.findIndex(x=>_same(x,item));if(i>=0){cur.splice(i,1);_qs(cur);}return cur;}
async function _post(body){
  const ac=(typeof AbortController==="function")?new AbortController():null;
  const tm=ac?setTimeout(()=>ac.abort(),20000):null;
  try{const r=await fetch(CLOUD_ENDPOINT,{method:"POST",headers:{"Content-Type":"text/plain;charset=utf-8"},body,signal:ac?ac.signal:undefined});return r?r.status:0;}
  catch(e){return 0;}
  finally{if(tm)clearTimeout(tm);}
}
async function flushQueue(){
  if(_flushing||!CLOUD_ENDPOINT||!navigator.onLine)return;
  _flushing=true;
  try{let q=_q();
    while(q.length){
      const item=q[0];
      const st=await _post(JSON.stringify(item));
      if(st>=200&&st<300){q=_drop(item);if(q.length&&_same(q[0],item))break;continue;}
      if(st>=400&&st<500){           // the server will NEVER accept this item as-is; do not let it block the queue
        if(item&&item.summary&&item.summary.imageData){const cur=_q();const i=cur.findIndex(x=>_same(x,item));if(i>=0&&cur[i].summary){delete cur[i].summary.imageData;_qs(cur);}q=cur;continue;}  // heal legacy v1.0 records (base64 head made them oversized)
        try{const rej=JSON.parse(localStorage.getItem("mf_rejected")||"[]");rej.push(item);localStorage.setItem("mf_rejected",JSON.stringify(rej));}catch(e){}
        q=_drop(item);if(q.length&&_same(q[0],item))break;continue;   // parked in mf_rejected (and still in mf_runs); recover via triple-tap export
      }
      break;                         // offline or server down (5xx/network): keep the queue, retry later
    }
  }finally{_flushing=false;}
}
setInterval(()=>{try{if(_q().length)flushQueue();}catch(e){}},60000);
function enqueue(rec){const q=_q();q.push(rec);_qs(q);flushQueue();}
window.addEventListener("online",flushQueue);
function finish(){
  if(Date.now()-(window._rev||0)<900)return;
  if(_isPhone()&&!window._kept&&!window._finWarned){window._finWarned=1;const n=document.getElementById("finnote");if(n)n.style.display="block";const b=document.getElementById("finishbtn");if(b)b.textContent="Finish anyway ▸";return;}   // ignore a stray click/key that cascaded in from the result transition
  commitRun();                      // belt-and-braces: no-op if the reveal already committed this run
  const t=document.getElementById("toast");t.textContent="Thank you for climbing. May your strengths serve you well!";t.style.display="block";t.className="fade";
  setTimeout(()=>{t.style.display="none";toAttract();},2600);
}
function downloadCard(){
  // the trading card, both sides on one image (drawn by mfcard.js, the same picture as on screen)
  const d=cardData();if(!d||!window.MFCard)return;MFCard.save(d);
}
// take-home QR: encodes primary/secondary + the 16 pole totals in the URL fragment.
// Nothing is sent to the server by scanning; the result page renders entirely from the fragment.
function resultPayload(){
  const r=ranked();const p=POLES.indexOf(r[0]),s=POLES.indexOf(r[1]||COMP[r[0]]);
  return "v1."+p+"."+s+"."+POLES.map(x=>core[x]||0).join(".");
}
function resultQR(){
  if(!RESULT_URL||typeof qrcode!=="function")return "";
  try{const u=RESULT_URL+"#"+resultPayload();const q=qrcode(0,"M");q.addData(u);q.make();
    if(_isPhone()){return `<div class="qrwrap"><a class="btn keepbtn" href="${u}" target="_blank" rel="noopener" onclick="window._kept=1">Open my card to keep ▸</a><div class="qrnote">Opens your card as its own page. Bookmark it or add it to your home screen. The whole result lives in the link, stored nowhere else.</div>${q.createImgTag(3,4,"QR code that opens your card on another phone")}<div class="qrnote">Or let a friend scan this code.</div></div>`;}
    return `<div class="qrwrap">${q.createImgTag(4,6,"QR code that opens your card on your phone")}<div class="qrnote">Scan the code above with your phone camera to take your card home. The whole result lives in the link, stored nowhere else.</div></div>`;
  }catch(e){return "";}
}

// ---- 1.12 design helpers ------------------------------------------------------------------------
function _isPhone(){return !!(window.matchMedia&&matchMedia("(max-width:680px)").matches);}
function _reduced(){return !!(window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches);}
// restart asks once: an accidental tap mid-climb no longer throws the run away
let _rstT=null;
function _rstReset(){const b=document.getElementById("rst");if(!b)return;clearTimeout(_rstT);b.classList.remove("confirm");b.textContent="↺";}
function rstTap(){const b=document.getElementById("rst");if(b.classList.contains("confirm")){_rstReset();toAttract();return;}
  b.classList.add("confirm");b.textContent="↺ Tap again to restart";clearTimeout(_rstT);_rstT=setTimeout(_rstReset,3500);}
// painted backgrounds. The title screen plays an inlined timelapse (INTRO_SRC); each chamber plays its own
// short timelapse from tl/<chamber>.mp4 when it has been fetched (in the background after load, cached by the
// service worker). Every video ends on the exact painting that is already set as the stage background, so
// stopping or hiding it changes nothing on screen. Nothing plays with reduced motion, and the chamber
// timelapse is always stopped before the answer options appear.
const INTRO_SRC="assets/intro_scene_hub.mp4";
const PAINT_RATE=2.5;   // playback speed of the paint-ins: intro 8.5 s and chambers 6 s play in about 3.4 s and 2.4 s
function _rate(v){try{v.defaultPlaybackRate=PAINT_RATE;v.playbackRate=PAINT_RATE;}catch(e){}}
// WebKit does not always fire "ended" for these videos, so the end is also taken from the playback position
function _onEnd(v,fn){v.onended=fn;v.ontimeupdate=()=>{if(v.duration&&v.currentTime>=v.duration-0.1)fn();};}
const _tl={};let _introURL=null;
function _blobURL(src){if(src.indexOf("data:")!==0)return src;const b=atob(src.split(",")[1]),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return URL.createObjectURL(new Blob([u],{type:"video/mp4"}));}
function endIntro(){clearTimeout(window._introT);document.body.classList.remove("intro");const v=document.getElementById("intro");v.ontimeupdate=null;try{v.pause();}catch(e){}v.style.display="none";}
function playIntro(){try{if(_reduced())return;const v=document.getElementById("intro");if(!_introURL)_introURL=_blobURL(INTRO_SRC);
  if(v.src!==_introURL)v.src=_introURL;
  const cc=[document.querySelector("#attract .center"),document.getElementById("brand"),document.getElementById("vignette")];
  cc.forEach(x=>x&&(x.style.transition="none"));document.body.classList.add("intro");void document.body.offsetWidth;cc.forEach(x=>x&&(x.style.transition=""));
  v.style.display="block";v.currentTime=0;_rate(v);_onEnd(v,endIntro);const p=v.play();if(p&&p.catch)p.catch(endIntro);
  clearTimeout(window._introT);window._introT=setTimeout(endIntro,5000);}catch(e){endIntro();}}
document.addEventListener("click",e=>{if(document.body.classList.contains("intro")&&e.target.closest&&e.target.closest("#attract")){e.stopPropagation();e.preventDefault();endIntro();}},true);
function stopPaint(){const v=document.getElementById("paint");if(!v)return;v.ontimeupdate=null;try{v.pause();}catch(e){}v.style.display="none";}
function playPaint(img){stopPaint();if(_reduced()||!_tl[img])return;const v=document.getElementById("paint");
  v.src=_tl[img];v.currentTime=0;_rate(v);v.style.display="block";_onEnd(v,stopPaint);const p=v.play();if(p&&p.catch)p.catch(stopPaint);}
async function prefetchPaint(){if(_reduced()||!window.fetch||_saveData())return;
  for(const D of ALL){if(_tl[D.img])continue;try{const r=await fetch("tl/"+D.img+".mp4");if(!r.ok)continue;_tl[D.img]=URL.createObjectURL(await r.blob());}catch(e){}}}
const _toAttract0=toAttract;toAttract=function(){_toAttract0();playIntro();};
