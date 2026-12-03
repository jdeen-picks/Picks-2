(function(){
  var tries=0;
  function boot(){
    var o=document.getElementById('out');
    if(o&&document.getElementById('slip')&&document.querySelector('.wrap')){init(o);return;}
    if(++tries<50)setTimeout(boot,100);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();

function init(out){
  document.body.classList.add('jpm');
  var wrap=document.querySelector('.wrap'),slip=document.getElementById('slip');
  function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e;}

  var st=document.createElement('style');
  st.textContent=
   /* smaller hero so the dashboard shows sooner */
   'body.jpm .hero{padding:16px 18px 58px}'
  +'body.jpm .hero h1{font-size:clamp(28px,7.5vw,44px);margin:0 0 6px}'
  +'body.jpm .hero .nav{margin-bottom:16px}'
  +'body.jpm .tag{font-size:13px;margin:0 0 8px}'
  /* summary tiles */
  +'.mstrip{display:grid;grid-template-columns:repeat(2,1fr);gap:10px;margin:0 0 14px}'
  +'@media(min-width:640px){.mstrip{grid-template-columns:repeat(4,1fr)}}'
  +'.mt{background:var(--card);border:1px solid var(--line);border-radius:18px;padding:12px 14px;box-shadow:var(--shadow);min-width:0}'
  +'.mt small{display:block;font-size:11px;letter-spacing:.1em;text-transform:uppercase;color:var(--mute)}'
  +'.mt b{display:block;font:800 26px/1.15 "Playfair Display",Georgia,serif;color:var(--accent);margin-top:2px}'
  +'.mt span{display:block;font-size:12px;color:var(--mute);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
  +'.mctl{display:flex;justify-content:flex-end;margin:0 0 10px}'
  +'.mctl button{border:1px solid var(--line);background:var(--card);color:var(--accent);font:600 13px Outfit,system-ui,sans-serif;border-radius:999px;padding:7px 14px;cursor:pointer}'
  /* sticky, swipeable league bar */
  +'body.jpm .lgbar{position:sticky;top:0;z-index:30;flex-wrap:nowrap;overflow-x:auto;padding:8px 0;margin:0 0 10px;background:var(--bg);scrollbar-width:none}'
  +'body.jpm .lgbar::-webkit-scrollbar{display:none}'
  +'body.jpm .lgbar .chip{flex:none;white-space:nowrap}'
  /* compact match rows */
  +'body.jpm .card.mini{padding:12px 14px 12px 18px;border-radius:18px;margin:0 0 10px}'
  +'.mini .top{cursor:pointer}.mini .top>div:first-child{flex:1;min-width:0}'
  +'.mini:not(.open) .teams{display:none}'
  +'.mini .match{margin:0;font-size:16px}'
  +'.mini:not(.open)>*:not(.top):not(.dbtn){display:none}'
  +'.mini:not(.open) .xg{padding:4px 10px}.mini:not(.open) .xg small{display:none}.mini:not(.open) .xg b{font-size:16px}'
  +'.mini:not(.open) .dbtn{margin:8px 0 0 0}'
  +'.msum{display:flex;gap:8px;align-items:center;margin-top:6px;font-size:12.5px;color:var(--mute)}'
  +'.msum .mp{background:var(--accent-bg);color:var(--accent);font-weight:700;border-radius:999px;padding:2px 10px}'
  +'.mchev{margin-left:auto;color:var(--accent);transition:transform .2s}.mini.open .mchev{transform:rotate(180deg)}'
  +'.mini.open{box-shadow:0 14px 34px rgba(160,20,70,.2)}';
  document.head.appendChild(st);

  /* ---- summary tiles ---- */
  function tile(label){var d=el('div','mt'),a=el('small',null,label),b=el('b',null,'–'),c=el('span',null,'');d.appendChild(a);d.appendChild(b);d.appendChild(c);return {root:d,v:b,s:c};}
  var tG=tile('Games'),tI=tile('Ideas 65%+'),tN=tile('Next kickoff'),tT=tile('Top idea');
  var strip=el('div','mstrip');[tG,tI,tN,tT].forEach(function(t){strip.appendChild(t.root);});
  wrap.insertBefore(strip,slip);
  var ctl=el('div','mctl'),eb=el('button',null,'Expand all');ctl.appendChild(eb);
  wrap.insertBefore(ctl,out);
  eb.addEventListener('click',function(){
    var cs=out.querySelectorAll('.card.mini'),allOpen=true,i;
    for(i=0;i<cs.length;i++)if(!cs[i].classList.contains('open'))allOpen=false;
    for(i=0;i<cs.length;i++)cs[i].classList[allOpen?'remove':'add']('open');
    eb.textContent=allOpen?'Expand all':'Collapse all';
  });

  var kicks=[];
  function hhmm(ms){try{return new Date(ms).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit',timeZone:'Africa/Accra'});}catch(e){return '';}}
  function tickNext(){
    var now=Date.now(),next=null;
    kicks.forEach(function(k){if(k.t>now&&(!next||k.t<next.t))next=k;});
    if(!next){tN.v.textContent='–';tN.s.textContent='no games left';return;}
    var m=Math.round((next.t-now)/6e4),h=Math.floor(m/60);
    tN.v.textContent=hhmm(next.t);
    tN.s.textContent='in '+(h?h+'h ':'')+(m%60)+'m · '+next.m;
  }
  fetch('data/fd_picks.json?t='+Date.now()).then(function(r){return r.json();}).then(function(d){
    (d.matches||[]).forEach(function(m){var t=Date.parse(m.kickoff);if(t)kicks.push({t:t,m:m.match||''});});
    tickNext();setInterval(tickNext,30000);
  }).catch(function(){});

  function refreshTiles(){
    var cs=out.querySelectorAll('.card.mini'),n=cs.length,ideas=0,best=null,leagues={};
    Array.prototype.forEach.call(cs,function(c){
      var lg=c.getAttribute('data-lg');if(lg)leagues[lg]=1;
      Array.prototype.forEach.call(c.querySelectorAll('.row'),function(r){
        ideas++;
        var p=parseInt((r.querySelector('.pct')||{}).textContent,10)||0;
        if(!best||p>best.p)best={p:p,n:(r.querySelector('.name')||{}).textContent||'',m:(c.querySelector('.match')||{}).textContent||''};
      });
    });
    tG.v.textContent=n;tG.s.textContent=Object.keys(leagues).length+' leagues';
    tI.v.textContent=ideas;tI.s.textContent='shortlist markets';
    if(best){tT.v.textContent=best.p+'%';tT.s.textContent=best.n+' · '+best.m;}
    else{tT.v.textContent='–';tT.s.textContent='none yet';}
  }

  /* ---- compact rows ---- */
  function mini(){
    Array.prototype.forEach.call(out.children,function(c){
      if(!c.classList||!c.classList.contains('card')||c.getAttribute('data-mn'))return;
      var top=c.querySelector('.top'),mt=c.querySelector('.match');
      if(!top||!mt)return;
      c.setAttribute('data-mn','1');c.classList.add('mini');
      var left=top.firstElementChild||top,n=c.querySelectorAll('.row').length,best=0;
      Array.prototype.forEach.call(c.querySelectorAll('.pct'),function(p){var v=parseInt(p.textContent,10)||0;if(v>best)best=v;});
      var sum=el('div','msum');
      sum.appendChild(el('span',null,n?n+' idea'+(n>1?'s':''):'No ideas'));
      if(best){sum.appendChild(el('span','mp','top '+best+'%'));}
      sum.appendChild(el('span','mchev','▾'));
      left.appendChild(sum);
      top.addEventListener('click',function(){c.classList.toggle('open');});
    });
    refreshTiles();
  }
  var tm=null;
  new MutationObserver(function(){clearTimeout(tm);tm=setTimeout(mini,40);}).observe(out,{childList:true});
  mini();
}
})();
