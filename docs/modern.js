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
  +'.mini .top{cursor:pointer;flex-wrap:wrap;align-content:flex-start}.mini .top>div:first-child{flex:1;min-width:0}.mini .msum,.mini .xb,.mini .xl{flex:0 0 100%;box-sizing:border-box}'
  +'.mini:not(.open) .teams{display:none}'
  +'.mini .match{margin:0;font-size:16px}'
  +'.mini:not(.open)>*:not(.top):not(.dbtn){display:none}'
  +'.mini:not(.open) .xg{padding:4px 10px}.mini:not(.open) .xg small{display:none}.mini:not(.open) .xg b{font-size:16px}'
  +'.mini:not(.open) .dbtn{margin:8px 0 0 0}'
  +'.msum{display:flex;gap:8px;align-items:center;margin-top:6px;font-size:12.5px;color:var(--mute)}'
  +'.msum .mp{background:var(--accent-bg);color:var(--accent);font-weight:700;border-radius:999px;padding:2px 10px}'
  +'.mchev{margin-left:auto;color:var(--accent);transition:transform .2s}.mini.open .mchev{transform:rotate(180deg)}'
  +'.mini.open{box-shadow:0 14px 34px rgba(160,20,70,.2)}'
  /* artistic layer */
  +'body.jpm .hero:before{content:"";position:absolute;width:300px;height:300px;right:-70px;top:-90px;border-radius:50%;background:radial-gradient(circle,rgba(242,197,124,.38),transparent 65%);animation:morb 9s ease-in-out infinite;pointer-events:none}'
  +'@keyframes morb{50%{transform:translate(-34px,24px) scale(1.12)}}'
  +'@keyframes mup{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}'
  +'.mini{animation:mup .5s cubic-bezier(.2,.7,.3,1) both}'
  +'.mt{animation:mup .5s cubic-bezier(.2,.7,.3,1) both}'
  +'.mt.hot{background:linear-gradient(135deg,var(--hero1),var(--hero2));border-color:transparent}.mt.hot small,.mt.hot span{color:#ffd3df}.mt.hot b{color:var(--gold)}'
  +'.ring{--p:0;--rc:var(--accent);width:38px;height:38px;border-radius:50%;background:conic-gradient(var(--rc) calc(var(--p)*1%),var(--bar) 0);display:grid;place-items:center;flex:none;position:relative;margin-left:auto}'
  +'.ring:before{content:"";position:absolute;inset:4px;background:var(--card);border-radius:50%}'
  +'.ring b{position:relative;font:800 11px Outfit,system-ui,sans-serif;color:var(--ink)}'
  +'.ring+.mchev{margin-left:4px}'
  +'.st{font-size:11px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;border-radius:999px;padding:3px 10px;background:var(--accent-bg);color:var(--accent);white-space:nowrap}'
  +'.st:empty{display:none}'
  +'.st.live{background:#FC563C;color:#fff}.st.live:before{content:"";display:inline-block;width:6px;height:6px;border-radius:50%;background:#fff;margin-right:6px;animation:mpl 1.2s infinite}'
  +'@keyframes mpl{50%{opacity:.25}}'
  +'.st.ft{background:var(--bar);color:var(--mute)}'
  +'.xb{display:flex;height:6px;border-radius:3px;overflow:hidden;margin-top:10px;background:var(--bar)}'
  +'.xb i{display:block;height:100%;transition:width .8s ease}'
  +'.xb i:first-child{background:linear-gradient(90deg,var(--accent),var(--accent2))}.xb i:last-child{background:var(--gold)}'
  +'.xl{display:flex;justify-content:space-between;gap:10px;font-size:11px;color:var(--mute);margin-top:3px}'
  +'.xl span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}';
  document.head.appendChild(st);

  /* ---- summary tiles ---- */
  function tile(label){var d=el('div','mt'),a=el('small',null,label),b=el('b',null,'–'),c=el('span',null,'');d.appendChild(a);d.appendChild(b);d.appendChild(c);return {root:d,v:b,s:c};}
  var tG=tile('Games'),tI=tile('Ideas 65%+'),tN=tile('Next kickoff'),tT=tile('Top idea');
  tT.root.classList.add('hot');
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

  var kicks=[],byName={},cards=[];
  function paint(){
    var now=Date.now();
    cards.forEach(function(c){
      var m=byName[(c.querySelector('.match')||{}).textContent],s=c.__st;if(!m||!s)return;
      var t=Date.parse(m.kickoff);if(!t)return;
      var fs=m.final&&(typeof m.final.score==='string'?m.final.score:(m.final.home!=null&&m.final.away!=null?m.final.home+'-'+m.final.away:''));
      if(fs){s.className='st ft';s.textContent='FT '+fs;}
      else if(now<t){s.className='st';s.textContent='KO '+hhmm(t);}
      else if(now<t+105*6e4){s.className='st live';s.textContent='Live';}
      else{s.className='st ft';s.textContent='FT · score soon';}
    });
  }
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
    (d.matches||[]).forEach(function(m){byName[m.match]=m;var t=Date.parse(m.kickoff);if(t)kicks.push({t:t,m:m.match||''});});
    tickNext();paint();setInterval(function(){tickNext();paint();},30000);
    setInterval(function(){          // every 5 minutes pick up new final scores without a page refresh
      fetch('data/fd_picks.json?t='+Date.now()).then(function(r){return r.json();}).then(function(d2){
        (d2.matches||[]).forEach(function(x){if(x.match&&byName[x.match]&&x.final)byName[x.match].final=x.final;});
        paint();
      }).catch(function(){});
    },300000);
  }).catch(function(){});

  function count(node,to){
    var from=parseInt(node.textContent,10)||0,t0=null;
    if(from===to){node.textContent=to;return;}
    function step(ts){if(t0===null)t0=ts;var k=Math.min(1,(ts-t0)/600);node.textContent=Math.round(from+(to-from)*k);if(k<1)requestAnimationFrame(step);}
    requestAnimationFrame(step);
  }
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
    count(tG.v,n);tG.s.textContent=Object.keys(leagues).length+' leagues';
    count(tI.v,ideas);tI.s.textContent='shortlist markets';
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
      var sum=el('div','msum'),stt=el('span','st','');
      sum.appendChild(stt);c.__st=stt;cards.push(c);
      sum.appendChild(el('span',null,n?n+' idea'+(n>1?'s':''):'No ideas'));
      if(best){var rg=el('span','ring'),rb=el('b',null,best+'%');rg.style.setProperty('--p',best);rg.style.setProperty('--rc',best>=80?'#2e9e6b':best>=72?'#FC563C':'#6E7575');rg.appendChild(rb);rg.title='Strongest idea: '+best+'%';sum.appendChild(rg);}
      sum.appendChild(el('span','mchev','\u25be'));
      top.appendChild(sum);
      var xn=((c.querySelector('.xg b')||{}).textContent||'').match(/[\d.]+/g);
      if(xn&&xn.length>=2){
        var xh=+xn[0],xa=+xn[1],tot=(xh+xa)||1,nm=(mt.textContent||'').split(' v ');
        var xb=el('div','xb'),i1=el('i'),i2=el('i');i1.style.width=(xh/tot*100)+'%';i2.style.width=(xa/tot*100)+'%';xb.appendChild(i1);xb.appendChild(i2);
        var xl=el('div','xl');xl.appendChild(el('span',null,(nm[0]||'')+' '+xn[0]));xl.appendChild(el('span',null,xn[1]+' '+(nm[1]||'')));
        xb.title='Share of expected goals';top.appendChild(xb);top.appendChild(xl);
      }
      c.style.animationDelay=Math.min(cards.length*60,600)+'ms';
      top.addEventListener('click',function(){c.classList.toggle('open');});
    });
    refreshTiles();paint();
  }
  var tm=null;
  new MutationObserver(function(){clearTimeout(tm);tm=setTimeout(mini,40);}).observe(out,{childList:true});
  mini();
}
})();
