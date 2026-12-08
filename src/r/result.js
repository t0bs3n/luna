
// Take-home page logic. The poles, archetypes and texts come from ../js/content.js, shared with the game.
const DIMS=[
 {id:"learning",label:"Learning",L:"Scholar",R:"Explorer"},
 {id:"deciding",label:"Deciding",L:"Analyst",R:"Intuitionist"},
 {id:"creating",label:"Creating",L:"Visionary",R:"Executor"},
 {id:"contributing",label:"Contributing",L:"Generalist",R:"Specialist"},
 {id:"coping",label:"Coping",L:"Healer",R:"Tank"},
 {id:"communicating",label:"Communicating",L:"Bard",R:"Lore Keeper"},
 {id:"collaborating",label:"Collaborating",L:"Settler",R:"Scout"},
 {id:"leading",label:"Leading",L:"Enabler",R:"Shotcaller"}
];
function parsePayload(h){
  const m=(h||"").replace(/^#/,"").split(".");
  if(m.length!==19||m[0]!=="v1")return null;
  const p=POLES[+m[1]],s=POLES[+m[2]];if(!p||!s)return null;
  const totals={};POLES.forEach((x,i)=>{const v=+m[3+i];if(!isFinite(v))return;if(v>0)totals[x]=v;});
  return {primary:p,secondary:s,totals};
}
const head=p=>"heads/head_"+SPRITE[p]+".png";
const esc=x=>String(x).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));

// ===== stat chart: two quad radars, same geometry/reading as metaframe.alsob.de =====
// Each dimension is one axis through the centre: its LEFT pole at one end, its RIGHT pole at the
// other, balance at the centre; the dashed ring marks a lean of 4 (comment corrected 25 Sep 2026,
// it described an earlier geometry). spokeVals(): v = 50 + net*50/8 (net = R-L), clipped to 4..96.
const DIRS={PM:[["learning",[0,-1]],["deciding",[1,0]],["creating",[0,1]],["contributing",[-1,0]]],
            TS:[["coping",[0.7071,-0.7071]],["communicating",[0.7071,0.7071]],["collaborating",[-0.7071,0.7071]],["leading",[-0.7071,-0.7071]]]};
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
      return `<text x="${lx.toFixed(1)}" y="${(ly+3).toFixed(1)}" text-anchor="${anc}" font-size="11" font-weight="${w}" fill="${f}">${name}</text>`;};
    s+=tip(u,Dm.L,n<-1)+tip([-u[0],-u[1]],Dm.R,n>1);});
  return `<svg viewBox="0 0 ${W} ${H}" width="270" style="max-width:100%" font-family="Alegreya,Georgia,serif">${s}</svg>`;
}

// 1.11: pole one-liners, verbatim from the deployed metaframe.alsob.de v3 copy (same
// constant as in index_src.html; keep the two in sync).
const symbolOf=p=>"../mf/symbol_"+SPRITE[p]+".png";   // metaframe Style symbols, see LICENSE-CONTENT.md
function wys(totals){
  const PMD={learning:1,deciding:1,creating:1,contributing:1};
  const rows=DIMS.map(D=>{
    const net=(totals[D.R]||0)-(totals[D.L]||0);
    const g=PMD[D.id]?"pm":"ts";
    const pos=(50+(net/8)*50).toFixed(1);
    const lean=net===0?null:(net>0?D.R:D.L);
    const flav=lean?FLAV[lean]:FLAV_BAL;
    return `<div class="wysrow">
      <div class="wysgrid">
        <span class="wysdim ${g}">${lean?`<img class="sym" src="${symbolOf(lean)}" alt="${lean} symbol" width="32" height="32">`:`<i class="sym"></i>`}<span>${D.label}</span></span>
        <span class="wystrack"><i class="wysmid"></i><i class="wysdot ${g}" style="left:${pos}%"></i>
          <em class="wyspole l${lean===D.L?" on":""}">${D.L}</em>
          <em class="wyspole r${lean===D.R?" on":""}">${D.R}</em></span>
      </div>
      <div class="wysflav">${lean?"":"<b>Balanced</b> \u00b7 "}${flav}</div>
    </div>`;}).join("");
  return `<div class="pill"><div class="lab">\u2756 Where you stand</div><div class="val">${rows}
    <div class="wysnote">Eight spectrums, no better side. Your dot shows the way you lean, and the line beneath is what that style brings.</div></div></div>`;
}
function render(r){
  const {primary,secondary,totals}=r;
  const ap=AUG.poles[primary]||{schoolFit:[],studyMoves:[],youShine:[],nextMoves:[],description:""};
  const careers=[...new Set([...(CAREERS[primary]||[]),...(CAREERS[secondary]||[])])].slice(0,6);
  // best teammates = complementary opposites; if both your styles share a meta-category, pull ally 2 to the other half
  const _PM={learning:1,deciding:1,creating:1,contributing:1};
  const _clOf=p=>{const D=DIMS.find(d=>d.L===p||d.R===p);return D&&_PM[D.id]?"PM":"TS";};
  let mate1=COMP[primary], mate2=COMP[secondary];
  if(_clOf(primary)===_clOf(secondary)){const _o=_clOf(primary)==="PM"?"TS":"PM";const _q=Object.keys(totals).filter(p=>_clOf(p)===_o).sort((a,b)=>(totals[b]||0)-(totals[a]||0))[0];if(_q)mate2=COMP[_q];}
  // must match ranked() in index_src.html exactly: same base set (poles actually
  // scored), same FNV tie-break, same signature string. Scores are only ever 2/4/6,
  // so ties for third place are the rule, not the exception.
  const _fnv=s=>{let x=2166136261>>>0;for(let i=0;i<s.length;i++){x^=s.charCodeAt(i);x=Math.imul(x,16777619)>>>0;}return x>>>0;};
  const _sig=POLES.map(p=>totals[p]||0).join(",");
  const ranked=POLES.filter(p=>(totals[p]||0)>0)
    .sort((a,b)=>((totals[b]||0)-(totals[a]||0))||(_fnv(a+"#"+_sig)-_fnv(b+"#"+_sig)));
  const top=ranked.slice(0,3);
  let worlds=Object.keys(AUG.jobWorlds).map(w=>[w,AUG.jobWorlds[w].filter(p=>top.includes(p)).length]).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]).slice(0,2).map(x=>x[0]);
  if(!worlds.length)worlds=[Object.keys(AUG.jobWorlds).find(w=>AUG.jobWorlds[w].includes(primary))||"Build, Design & Create"];
  const SC=spokeVals(totals);
  const li=a=>(a||[]).map(x=>"<li>"+esc(x)+"</li>").join("");
  const aan=w=>/^[AEIOUaeiou]/.test(w||"")?"An":"A";
  const aan1=w=>/^[AEIOUaeiou]/.test(w||"")?"an":"a";   // 25 Sep 2026: the essence line now reads exactly as on the card
  const _stop=t=>{t=(t||"").trim();return t&&!/[.!?]$/.test(t)?t+".":t;};
  document.getElementById("scroll").innerHTML=`
    <div class="kick">you cleared the tower · your character</div>
    <div class="ttl">${esc(POETIC[primary+"|"+secondary]||TITLE[primary])}</div>
    <div class="kick">${esc(primary)} · ${esc(secondary)}</div>
    <div class="rule"></div>
    <div class="portrait">
      <div class="frame" style="background-image:url(${head(primary)})"></div>
      <div class="kin"><span class="t">kindred spirits</span><b>${esc(POP[primary])}</b> &amp; <b>${esc(REAL[primary])}</b><br>champion kin: <b>${esc(CH[primary])}</b></div>
    </div>
    <div class="essence">You are ${ARCH[primary+"|"+secondary]?`<b>${esc(ARCH[primary+"|"+secondary])}</b>, ${aan1(primary)}`:aan1(primary)} ${esc(primary)} with a streak of the ${esc(secondary)}.</div>
    <div class="reading">${esc(_stop(ARCHDESC[primary+"|"+secondary]||DESC[primary]||ap.description||""))}</div>
    <div class="pill"><div class="lab">❖ Your stat chart</div><div class="val">
      <div class="charts">
        <div class="cc pm"><h4>Personal Mastery<small>+ what you bring</small></h4>${quad("PM",totals)}</div>
        <div class="cc ts"><h4>Team Synergy<small>× how you multiply</small></h4>${quad("TS",totals)}</div>
      </div>
      <div class="spokenote">Each line runs between two opposite strengths, and your dot shows which way you lean.</div>
    </div></div>
    <div class="pill"><div class="lab">★ Approaches to explore</div><div class="val">${(s=>s.charAt(0).toUpperCase()+s.slice(1))(esc(STRENGTH[primary]))}, and also ${esc(STRENGTH[secondary])}.</div></div>
    ${wys(totals)}
    <div class="pillrow">
    <div class="pill"><div class="lab">☀ You shine when</div><div class="val"><ul>${li((ap.youShine||[]).slice(0,2))}</ul></div></div>
    <div class="pill"><div class="lab">✦ You could flourish in</div><div class="val"><b>${esc(worlds.join(" · "))}</b><br>For example: ${esc(careers.slice(0,3).join(" · "))}</div></div>
    </div>
    <div class="pill"><div class="lab">⚔ Who to look out for</div>
      <div class="mate"><i style="background-image:url(${head(mate1)})"></i><div>${aan(mate1)} <b>${esc(mate1)}</b>, who ${esc(FLAV[mate1].charAt(0).toLowerCase()+FLAV[mate1].slice(1))}</div></div>
      <div class="mate"><i style="background-image:url(${head(mate2)})"></i><div>${aan(mate2)} <b>${esc(mate2)}</b>, who ${esc(FLAV[mate2].charAt(0).toLowerCase()+FLAV[mate2].slice(1))}</div></div>
      <div class="matenote">They come at the work from your other side, so they could help you. How well you work together depends on the task and how you coordinate.</div></div>
    <div class="hint">Screenshot or bookmark this page, your whole result lives in this link and is stored nowhere else. Every build is equally strong, this is a reflection, not a ranking or a tier list.</div>
    <div class="cav">This result describes indicative behavioral preferences, for reflection and team conversation. This instrument has not yet established reliability or validity. It does not measure ability or predict how well two people will work together, and it must not be used for hiring, selection, promotion or any other high-stakes decision about a person.</div>
    <div class="cav" style="font-size:11px;opacity:.85;margin-top:3px">Illustrations made with AI image tools and reviewed by the metaframe team.</div>
    <div class="brand"><span><img src="heads/logo_meta.png" alt="metaframe"/><img src="heads/logo_uia.png" alt="UiA"/></span></div>`;
  document.getElementById("scroll").style.display="block";
  document.getElementById("savebar").style.display="block";
}
const r=parsePayload(location.hash);
if(r)render(r);else document.getElementById("oops").style.display="block";
