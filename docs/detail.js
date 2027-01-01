(function(){
  var tries=0;
  function boot(){
    var o=document.getElementById('out');
    if(o&&document.getElementById('slip')){init(o);return;}
    if(++tries<50)setTimeout(boot,100);                       // page still loading, try again
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
function init(out){
  var data=null,byName={};
  function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e;}
  function pct(x){return Math.round(x*100)+'%';}
  function fmt(iso){try{return new Date(iso).toLocaleString('en-GB',{weekday:'short',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',timeZone:'Africa/Accra'});}catch(e){return iso||'';}}

  var st=document.createElement('style');
  st.textContent='.dbtn{display:inline-block;margin:8px 0 0 6px;font:600 13px Outfit,system-ui,sans-serif;color:var(--accent);background:var(--accent-bg);border:0;border-radius:999px;padding:7px 14px;cursor:pointer}'
  +'.dov{position:fixed;inset:0;background:rgba(20,5,10,.6);z-index:9999;display:flex;align-items:flex-end;justify-content:center}'
  +'.dpan{background:var(--card);color:var(--ink);width:100%;max-width:640px;max-height:92vh;overflow:auto;border-radius:22px 22px 0 0;padding:18px 18px 28px;box-shadow:0 -10px 40px rgba(0,0,0,.35)}'
  +'@media(min-width:700px){.dov{align-items:center}.dpan{border-radius:22px}}'
  +'.dhd{display:flex;justify-content:space-between;align-items:flex-start;gap:10px}'
  +'.dhd h3{font:800 21px/1.2 "Playfair Display",Georgia,serif;margin:0}'
  +'.dx{border:0;background:var(--accent-bg);color:var(--accent);width:34px;height:34px;border-radius:50%;font:700 18px Outfit,sans-serif;cursor:pointer;flex:none}'
  +'.dsub{color:var(--mute);font-size:13px;margin:4px 0 12px}'
  +'.fcl{font-size:12.5px;color:var(--mute);margin:4px 0}.fcb{color:#14804a}.fcm{color:#8a6a14}.fca{color:#b3261e}'
  +'.story{font-weight:600;font-size:14px;line-height:1.4;margin:8px 0;padding:8px 12px;border-left:3px solid #c9a24a;background:rgba(201,162,74,.10);border-radius:0 10px 10px 0}'
  +'.rk{font-size:11px;font-weight:700;padding:2px 7px;border-radius:999px;margin-left:7px;white-space:nowrap}.rk-low{background:rgba(20,160,90,.16);color:#14804a}.rk-medium{background:rgba(201,162,74,.20);color:#8a6a14}.rk-high{background:rgba(208,69,95,.16);color:#b3261e}'
  +'.dh{font:italic 600 16px "Playfair Display",serif;color:var(--accent);margin:16px 0 6px}'
  +'.dbx{display:flex;justify-content:space-between;gap:10px;background:var(--accent-bg);border-radius:14px;padding:10px 14px}'
  +'.dbx div{text-align:center;flex:1}.dbx b{display:block;font:800 22px "Playfair Display",serif;color:var(--accent)}.dbx small{font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:var(--mute)}'
  +'.dg{display:grid;grid-template-columns:1fr 1fr;gap:8px}'
  +'.dc{background:var(--accent-bg);border-radius:12px;padding:8px 12px}.dc small{display:block;color:var(--mute);font-size:12px}.dc b{font:800 19px "Playfair Display",serif;color:var(--accent)}'
  +'.dsn{font-size:12px;color:var(--mute);margin:8px 0 0}'
  +'.dli{display:flex;justify-content:space-between;gap:10px;border-top:1px dashed var(--line);padding:8px 0;font-size:14px}.dli:first-child{border-top:0}.dli b{color:var(--accent);white-space:nowrap}'
  +'.dfd{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin:6px 0 0}.dfd .fn{width:100%;font-weight:600;font-size:13px}'
  +'.dfx{font-size:12.5px;color:var(--mute);min-height:18px;margin:4px 0 0;width:100%}'
  +'.dfn{background:var(--accent-bg);border-radius:12px;padding:8px 12px;font-size:13px}.dfn.bad{background:var(--bad-bg);color:var(--bad)}';
  document.head.appendChild(st);

  // Poisson from expected goals
  function pois(l,n){var p=[],i;p[0]=Math.exp(-l);for(i=1;i<=n;i++)p[i]=p[i-1]*l/i;return p;}
  function chances(xh,xa){
    var N=12,ph=pois(xh,N),pa=pois(xa,N),H=0,D=0,A=0,o15=0,o25=0,o35=0,bt=0,i,j;
    for(i=0;i<=N;i++)for(j=0;j<=N;j++){
      var p=ph[i]*pa[j];
      if(i>j)H+=p;else if(i===j)D+=p;else A+=p;
      if(i+j>=2)o15+=p;if(i+j>=3)o25+=p;if(i+j>=4)o35+=p;
      if(i>0&&j>0)bt+=p;
    }
    return {H:H,D:D,A:A,o15:o15,o25:o25,o35:o35,bt:bt,csH:ph[0]*1,csA:pa[0]*1,c0:Math.exp(-xh)};
  }
  window.__jpChances=chances;

  function close(){var o=document.getElementById('dov');if(o)o.parentNode.removeChild(o);document.body.style.overflow='';}
  document.addEventListener('keydown',function(e){if(e.key==='Escape')close();});

  function formSection(m,pan){
    if(!m.form)return;
    var pr=(m.match||'').split(' v '),sides=[['home',pr[0]],['away',pr[1]]],any=false;
    sides.forEach(function(sd){
      var arr=m.form[sd[0]]||[];if(!arr.length)return;
      if(!any){pan.appendChild(el('div','dh','Recent form'));any=true;}
      var wrap=el('div','dfd');wrap.appendChild(el('span','fn',sd[1]||sd[0]));
      var fx=el('div','dfx','Tap a circle to see that game.');
      arr.forEach(function(g){var d=el('span','fd '+String(g[0]).toLowerCase(),g[0]);d.addEventListener('click',function(){fx.textContent=g[1];});wrap.appendChild(d);});
      pan.appendChild(wrap);pan.appendChild(fx);
    });
  }

  function h2hSection(m,pan,h,a2){
    var L=m.h2h;if(!L||!L.length)return;
    var hw=0,dr=0,aw=0;L.forEach(function(g){if(g.hw)hw++;else if(g.aw)aw++;else dr++;});
    pan.appendChild(el('div','dh','Head to head'));
    var bx=el('div','dbx'),x1=el('div'),x2=el('div'),x3=el('div');
    x1.appendChild(el('b',null,String(hw)));x1.appendChild(el('small',null,h+' wins'));
    x2.appendChild(el('b',null,String(dr)));x2.appendChild(el('small',null,'Draws'));
    x3.appendChild(el('b',null,String(aw)));x3.appendChild(el('small',null,a2+' wins'));
    bx.appendChild(x1);bx.appendChild(x2);bx.appendChild(x3);pan.appendChild(bx);
    L.forEach(function(g){
      var row=el('div','dli'),t=el('span',null,(g.date?g.date+' \u00b7 ':'')+g.home+' v '+g.away);
      row.appendChild(t);row.appendChild(el('b',null,g.hg+'-'+g.ag));pan.appendChild(row);});
    pan.appendChild(el('p','dsn','Last '+L.length+' meetings found. Older meetings and different venues can change the picture.'));
  }

  function open(m){
    close();
    var ov=el('div','dov');ov.id='dov';
    ov.addEventListener('click',function(e){if(e.target===ov)close();});
    var pan=el('div','dpan'),hd=el('div','dhd');
    hd.appendChild(el('h3',null,m.match||'Match'));
    var x=el('button','dx','\u00d7');x.setAttribute('aria-label','Close');x.addEventListener('click',close);hd.appendChild(x);
    pan.appendChild(hd);
    pan.appendChild(el('div','dsub',(m.league||'')+(m.kickoff?' \u00b7 '+fmt(m.kickoff)+' (Ghana time)':'')));

    // full time
    var fs=m.final&&(typeof m.final.score==='string'?m.final.score:(m.final.home!=null&&m.final.away!=null?m.final.home+'-'+m.final.away:''));
    if(fs){var fb=el('div','dbx'),fa=el('div');fa.appendChild(el('b',null,fs));fa.appendChild(el('small',null,'Full time'));fb.appendChild(fa);pan.appendChild(fb);}

    var pr=(m.match||'').split(' v '),h=pr[0]||'Home',a2=pr[1]||'Away';
    if(m.xg&&m.xg.length===2&&m.xg[0]>=0&&m.xg[1]>=0){
      var xh=+m.xg[0],xa=+m.xg[1],c=chances(xh,xa);
      pan.appendChild(el('div','dh','Expected goals'));
      var bx=el('div','dbx'),l=el('div'),r=el('div');
      l.appendChild(el('b',null,xh.toFixed(2)));l.appendChild(el('small',null,h));
      r.appendChild(el('b',null,xa.toFixed(2)));r.appendChild(el('small',null,a2));
      bx.appendChild(l);bx.appendChild(r);pan.appendChild(bx);

      pan.appendChild(el('div','dh','Chances from the goals model'));
      var g=el('div','dg');
      [[h+' win',c.H],['Draw',c.D],[a2+' win',c.A],['Both teams score',c.bt],['Over 1.5 goals',c.o15],['Over 2.5 goals',c.o25],['Over 3.5 goals',c.o35],['Under 2.5 goals',1-c.o25]].forEach(function(z){
        var d=el('div','dc');d.appendChild(el('small',null,z[0]));d.appendChild(el('b',null,pct(z[1])));g.appendChild(d);});
      pan.appendChild(g);
      pan.appendChild(el('p','dsn','Worked out from the expected goals above. The shortlist chances can differ a little because the main model blends in more data.'));
    }else{
      pan.appendChild(el('p','dsn','No expected-goals figure for this game yet.'));
    }

    formSection(m,pan);
    h2hSection(m,pan,h,a2);

    var fg=m.form_games||[0,0];
    if(m.story)pan.appendChild(el('p','story',m.story));
    pan.appendChild(el('p','dsn','Based on the last '+fg[0]+' / '+fg[1]+' games and '+(m.h2h_games||0)+' head-to-head games.'));

    if(m.shortlist&&m.shortlist.length){
      pan.appendChild(el('div','dh','Shortlist ideas for this game'));
      m.shortlist.slice(0,10).forEach(function(s){
        var row=el('div','dli'),t=el('span',null,s.name||s.market);
        if(s.risk){var rk=el('span','rk rk-'+String(s.risk).toLowerCase(),s.risk+' risk');rk.title=(s.risk_why||[]).join('; ');t.appendChild(rk);}
        var rt=el('b',null,pct(s.chance)+' \u00b7 min '+Number(s.min_odds).toFixed(2));
        row.appendChild(t);row.appendChild(rt);pan.appendChild(row);
        if(s.form_check){var pp=(m.match||'').split(' v '),fc=s.form_check,tt={backs:['Form backs it','fcb'],mixed:['Form is mixed','fcm'],against:['Form does not back it','fca'],thin:['Too few recent games','fcm']}[fc.v]||['','fcm'];
          var fl=el('div','fcl','Last games this would have landed: '+(pp[0]||'Home')+' '+fc.h+'/'+fc.hn+', '+(pp[1]||'Away')+' '+fc.a+'/'+fc.an+' \u00b7 ');fl.appendChild(el('b',tt[1],tt[0]));pan.appendChild(fl);}});
    }else if(m.data_ok){
      pan.appendChild(el('p','dsn','No market reaches the 65% shortlist line for this game.'));
    }

    pan.appendChild(el('div','dh','Team news'));
    var n=m.news;
    if(n&&n.checked){
      function who(list){var k=(list||[]).filter(function(q){return q.key;});return k.length?k.map(function(q){return q.name+' ('+q.status+')';}).join(', '):'no key absences reported';}
      pan.appendChild(el('div','dfn',h+': '+who(n.home)+'. '+a2+': '+who(n.away)+'. Check line-ups about an hour before kickoff.'));
    }else{
      pan.appendChild(el('div','dfn bad','Team news not available for this game. Check injuries yourself before betting.'));
    }
    pan.appendChild(el('p','dsn','Model estimates only. Any bet can lose. For 18+ only.'));

    ov.appendChild(pan);document.body.appendChild(ov);document.body.style.overflow='hidden';
  }

  function decorate(){
    if(!data)return;
    Array.prototype.forEach.call(out.querySelectorAll('.card'),function(c){
      if(c.getAttribute('data-dt'))return;
      var mt=c.querySelector('.match');if(!mt)return;
      var m=byName[mt.textContent];if(!m)return;
      c.setAttribute('data-dt','1');
      var b=el('button','dbtn','Match details');
      b.addEventListener('click',function(){open(m);});
      var top=c.querySelector('.top');
      if(top&&top.nextSibling)c.insertBefore(b,top.nextSibling);else c.appendChild(b);
    });
  }

  fetch('data/fd_picks.json?t='+Date.now()).then(function(r){return r.json();}).then(function(d){
    data=d;(d.matches||[]).forEach(function(m){if(m.match)byName[m.match]=m;});
    decorate();
    new MutationObserver(decorate).observe(out,{childList:true});
  }).catch(function(){});
}
})();
