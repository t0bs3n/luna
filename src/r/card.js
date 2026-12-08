
// trading card for this result: same data and the same drawing as the card in the game
(function(){
  const r=parsePayload(location.hash);if(!r)return;const p=r.primary,s=r.secondary,t=r.totals;
  const _PM={learning:1,deciding:1,creating:1,contributing:1};
  const _clOf=x=>{const D=DIMS.find(d=>d.L===x||d.R===x);return D&&_PM[D.id]?"PM":"TS";};
  let m1=COMP[p],m2=COMP[s];
  if(_clOf(p)===_clOf(s)){const o=_clOf(p)==="PM"?"TS":"PM";const q=Object.keys(t).filter(x=>_clOf(x)===o).sort((a,b)=>(t[b]||0)-(t[a]||0))[0];if(q)m2=COMP[q];}
  const _stop=x=>{x=(x||"").trim();return x&&!/[.!?]$/.test(x)?x+".":x;};
  const ap=(typeof AUG!=="undefined"&&AUG.poles&&AUG.poles[p])||{};
  window._cardData={primary:p,secondary:s,title:POETIC[p+"|"+s]||TITLE[p],archetype:ARCH[p+"|"+s]||"",
    reading:_stop(ARCHDESC[p+"|"+s]||DESC[p]||ap.description||""),mates:[m1,m2],mateSubs:[SUB[m1]||"",SUB[m2]||""],
    matePortraits:["../cards/portrait_"+SPRITE[m1]+".png","../cards/portrait_"+SPRITE[m2]+".png"],mateFallbacks:["heads/head_"+SPRITE[m1]+".png","heads/head_"+SPRITE[m2]+".png"],mateSymbols:[symbolOf(m1),symbolOf(m2)],
    dims:DIMS.map(D=>({id:D.id,L:D.L,R:D.R,net:(t[D.R]||0)-(t[D.L]||0)})),
    portrait:"../cards/portrait_"+SPRITE[p]+".png",portraitFallback:"heads/head_"+SPRITE[p]+".png",
    assets:{paper:"../cards/card_paper.jpg",frame:"../cards/card_frame.png",wash:"../cards/card_wash.png",divider:"../cards/divider.png"}};
  const _a=w=>/^[AEIOU]/.test(w)?"an":"a";
  document.getElementById("mates2").innerHTML=`Look out for <b>${_a(m1)} ${m1}</b> and <b>${_a(m2)} ${m2}</b>: they could help you.`;
  document.getElementById("tcwrap").style.display="flex";
  MFCard.render(window._cardData).then(rr=>{[["tfront",rr.front,"tface front"],["tback",rr.back,"tface back"]].forEach(([id,cv,cls])=>{const o=document.getElementById(id);cv.id=id;cv.className=cls;o.replaceWith(cv);});});
})();
function flipCard(){document.getElementById("tcard").classList.toggle("flipped");}
function saveCard(){if(window._cardData&&window.MFCard)MFCard.save(window._cardData);}
