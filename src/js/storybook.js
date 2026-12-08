

// ---- storybook: trading card and two-step reveal --------------------------------------------------
const _pt={};   // card portraits fetched after load (blob URLs), so the card also works offline later
const CARD_ASSETS={paper:"assets/sb/card_paper.jpg",frame:"assets/sb/card_frame.png",wash:"assets/sb/card_wash.png",divider:"assets/sb/divider.png"};
function cardData(){
  const R=window._record;if(!R)return null;const p=R.primary,s=R.secondary,c=R.coreTotals||{};
  return {primary:p,secondary:s,title:POETIC[p+"|"+s]||TITLE[p],archetype:ARCH[p+"|"+s]||"",reading:(R.summary&&R.summary.reading)||"",
    mates:(R.summary&&R.summary.teammates)||[],mateSubs:((R.summary&&R.summary.teammates)||[]).map(m=>SUB[m]||""),
    matePortraits:((R.summary&&R.summary.teammates)||[]).map(m=>_pt[SPRITE[m]]||("cards/portrait_"+SPRITE[m]+".png")),mateFallbacks:((R.summary&&R.summary.teammates)||[]).map(m=>HEADS[SPRITE[m]]),mateSymbols:((R.summary&&R.summary.teammates)||[]).map(symbolOf),dims:DIMS.map(D=>({id:D.id,L:D.L,R:D.R,net:(c[D.R]||0)-(c[D.L]||0)})),
    portrait:_pt[SPRITE[p]]||("cards/portrait_"+SPRITE[p]+".png"),portraitFallback:`assets/ui/head_${SPRITE[p]}.png`,assets:CARD_ASSETS};
}
function flipCard(){document.getElementById("tcard").classList.toggle("flipped");}
function showHero(again){
  const rv=document.getElementById("reveal"),tc=document.getElementById("tcard");if(!rv||!tc)return;
  rv.classList.add("hero");document.body.classList.add("heroon");const rc=rv.querySelector(".center");if(rc)rc.setAttribute("aria-hidden","true");const cue=document.getElementById("scue");if(cue)cue.style.display="none";
  const hm=document.getElementById("heromates"),tm=(window._record&&window._record.summary&&window._record.summary.teammates)||[];
  if(hm)hm.innerHTML=tm.length===2?`Look out for <b>${/^[AEIOU]/.test(tm[0])?"an":"a"} ${tm[0]}</b> and <b>${/^[AEIOU]/.test(tm[1])?"an":"a"} ${tm[1]}</b>: they could help you.`:"";
  if(again){tc.classList.remove("flipped","deal");return;}
  tc.classList.remove("deal");tc.classList.add("flipped");
  const d=cardData();if(!d||!window.MFCard)return;const rid=window._record&&window._record.id;
  MFCard.render(d).then(r=>{
    if(!window._record||window._record.id!==rid)return;            // a new climb started meanwhile
    [["tfront",r.front,"tface front"],["tback",r.back,"tface back"]].forEach(([id,cv,cls])=>{const o=document.getElementById(id);cv.id=id;cv.className=cls;o.replaceWith(cv);});
    if(_reduced()){tc.classList.remove("flipped");return;}
    void tc.offsetWidth;tc.classList.add("deal");setTimeout(()=>tc.classList.remove("flipped"),700);
  }).catch(()=>tc.classList.remove("flipped"));
}
function heroDone(){const rv=document.getElementById("reveal");rv.classList.remove("hero");document.body.classList.remove("heroon");const rc=rv.querySelector(".center");if(rc)rc.removeAttribute("aria-hidden");
  const sc=document.getElementById("scroll");if(sc){sc.scrollTop=0;if(typeof cueFor==="function")cueFor(sc);}}
const _show1=show;show=function(id){_show1(id);if(id!=="reveal"){const rv=document.getElementById("reveal");if(rv)rv.classList.remove("hero");document.body.classList.remove("heroon");}};
function _saveData(){try{return !!(navigator.connection&&navigator.connection.saveData);}catch(e){return false;}}
function _kiosk(){try{return !!(navigator.standalone||(window.matchMedia&&matchMedia("(display-mode: standalone)").matches));}catch(e){return false;}}
// all sixteen portraits only where the app may run offline (an installed kiosk, or a tablet or desktop);
// a phone in a browser loads just the three its card needs, at the reveal
async function prefetchPortraits(){if(!window.fetch||_saveData()||(_isPhone()&&!_kiosk()))return;
  for(const p of POLES){const k=SPRITE[p];if(_pt[k])continue;try{const r=await fetch("cards/portrait_"+k+".png");if(r.ok)_pt[k]=URL.createObjectURL(await r.blob());}catch(e){}}
  for(const u of Object.values(CARD_ASSETS)){try{await new Promise(res=>{const i=new Image();i.onload=i.onerror=res;i.src=u;});}catch(e){}}}
window.addEventListener("load",()=>setTimeout(prefetchPortraits,1500));
// ---- boot: register the offline service worker, and push any runs left from a previous offline session ----
if("serviceWorker" in navigator){window.addEventListener("load",()=>navigator.serviceWorker.register("sw.js").then(r=>r.update()).catch(()=>{}));   // ask for a newer build on every start (fails quietly offline)
  // a newer build has taken over (every build has its own cache name): show it, but never in the middle of a climb.
  // On the title screen the page reloads at once; otherwise it reloads the next time the game returns to the title.
  const _hadSW=!!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener("controllerchange",()=>{if(!_hadSW||window._swReload)return;window._swReload=1;
    if(document.querySelector("#attract.on"))location.reload();});
  const _toAttract1=toAttract;toAttract=function(){if(window._swReload===1){window._swReload=2;location.reload();return;}_toAttract1();};}
flushQueue();
document.getElementById("stage").style.backgroundImage=`url(${SCENES.scene_hub})`;
document.getElementById("falcon").src=document.querySelector("#attract .fal").src;
document.body.classList.add("scr-attract");playIntro();
// ---- keyboard controls (for desktop / public web): number keys pick an option, Enter/Space advances ----
document.addEventListener("keydown",e=>{
  if(e.metaKey||e.ctrlKey||e.altKey||e.repeat)return;
  const on=(document.querySelector(".screen.on")||{}).id;
  const card=document.getElementById("card"),framing=document.getElementById("framing");
  if(on==="trial"&&card&&card.style.display!=="none"&&card.querySelector(".opt")){
    const opts=card.querySelectorAll(".opt"),n=parseInt(e.key,10);
    if(n>=1&&n<=opts.length){opts[n-1].click();e.preventDefault();}
    return;
  }
  if(e.key==="Enter"||e.key===" "){
    let b=null;
    if(on==="attract"){if(document.body.classList.contains("intro"))endIntro();else show("prologue");e.preventDefault();return;}
    else if(on==="trial"&&framing&&framing.style.display!=="none")b=framing.querySelector("button");
    else if(on==="reveal")b=document.getElementById("finishbtn");
    else if(on==="consent")b=document.getElementById("enterBtn");
    else b=document.querySelector(".screen.on .btn:not([disabled])");
    if(b&&!b.disabled){b.click();e.preventDefault();}
  }
});
// ---- scroll cue: shows on any scrollable screen until you reach the bottom ----
function cueFor(el){const cue=document.getElementById("scue");if(!el){cue.style.display="none";return;}const upd=()=>{cue.style.display=(el.scrollHeight-el.scrollTop-el.clientHeight>34)?"block":"none";};el.onscroll=upd;requestAnimationFrame(()=>setTimeout(upd,40));}
window.addEventListener("resize",()=>{const on=(document.querySelector(".screen.on")||{}).id;cueFor(on?scrollerFor(on):null);});
// ---- instant tooltip for the spider-web dimension labels (no native title lag) ----
const _tip=document.getElementById("tip");
function _moveTip(x,y){_tip.style.left=Math.max(8,Math.min(x+14,innerWidth-_tip.offsetWidth-10))+"px";_tip.style.top=Math.max(8,Math.min(y+16,innerHeight-_tip.offsetHeight-10))+"px";}
function _showTip(k,x,y){if(!DIMEXPLAIN[k])return;_tip.textContent=DIMEXPLAIN[k];_tip.style.display="block";_moveTip(x,y);}
document.addEventListener("mouseover",e=>{const t=e.target.closest&&e.target.closest(".dimlbl");if(t)_showTip(t.getAttribute("data-k"),e.clientX,e.clientY);});
document.addEventListener("mousemove",e=>{if(_tip.style.display!=="block")return;const t=e.target.closest&&e.target.closest(".dimlbl");if(t)_moveTip(e.clientX,e.clientY);else _tip.style.display="none";});
document.addEventListener("click",e=>{const t=e.target.closest&&e.target.closest(".dimlbl");if(t){if(_tip.style.display==="block")_tip.style.display="none";else _showTip(t.getAttribute("data-k"),e.clientX,e.clientY);}else if(_tip.style.display==="block")_tip.style.display="none";});
