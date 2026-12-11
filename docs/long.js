(function(){
  function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e;}
  function fmt(iso){try{return new Date(iso).toLocaleString('en-GB',{weekday:'short',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',timeZone:'Africa/Accra'});}catch(e){return iso||'';}}
  function day(s){try{return new Date(s+'T12:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'short',timeZone:'UTC'});}catch(e){return s;}}
  function weekLabel(ws){var e=new Date(Date.parse(ws+'T12:00:00Z')+6*864e5).toISOString().slice(0,10);return day(ws)+' to '+day(e);}
  function monday(){var t=new Date(),wd=(t.getUTCDay()+6)%7;return new Date(Date.UTC(t.getUTCFullYear(),t.getUTCMonth(),t.getUTCDate()-wd)).toISOString().slice(0,10);}
  function state(x){var L=x.legs||[];if(x.skipped||!L.length)return 'skip';if(L.some(function(l){return l.res===0;}))return 'lost';if(L.every(function(l){return l.res===1;}))return 'won';return 'wait';}
  var NAME={won:'Won',lost:'Lost',wait:'Waiting',skip:'Skipped'};
  var st=document.createElement('style');
  st.textContent='.lb h3{font:700 20px "Playfair Display",Georgia,serif;margin:0 0 2px}.lb .sm{font-size:12.5px;color:var(--mute);margin:0 0 10px}.lb .lg{display:flex;justify-content:space-between;gap:8px;padding:8px 0;border-top:1px dashed var(--line);font-size:14.5px}.lb .lg small{display:block;color:var(--mute);font-size:12.5px}.lb .lg .r{text-align:right;white-space:nowrap}.lb .tt{display:flex;justify-content:space-between;align-items:baseline;margin-top:10px;font-size:13.5px}.lb .tt b{font:800 24px "Playfair Display",Georgia,serif;color:var(--accent)}.lb .hl{font-size:13px;font-weight:700;background:var(--accent-bg);color:var(--accent);border-radius:12px;padding:8px 10px;margin:10px 0 0}.lb .tag{display:inline-block;font-size:12px;font-weight:700;border-radius:999px;padding:3px 10px}.lb .tag.won{color:#0a7a45;background:#dff5e9}.lb .tag.lost{color:var(--bad);background:var(--bad-bg)}.lb .tag.wait,.lb .tag.skip{color:var(--mute);background:var(--accent-bg)}.lb .w{color:#0a7a45;font-weight:700}.lb .l{color:var(--bad);font-weight:700}.lb .wk{border-top:1px solid var(--line);padding-top:12px;margin-top:12px}.lb .wk:first-of-type{border-top:0;padding-top:0;margin-top:0}.lb .wh{display:flex;justify-content:space-between;align-items:center;gap:8px;margin:0 0 4px;font-weight:700}';
  document.head.appendChild(st);
  function legRow(box,l){var r=el('div','lg'),a=el('div');a.appendChild(document.createTextNode(l.match+' · '+l.name));a.appendChild(el('small',null,fmt(l.kickoff)+' · @ '+Number(l.odds).toFixed(2)));
    var x=el('div','r'),s=l.res===1?el('b','w','Won'):l.res===0?el('b','l','Lost'):el('b',null,'');x.appendChild(s);if(l.score)x.appendChild(el('small',null,'Score '+l.score));r.appendChild(a);r.appendChild(x);box.appendChild(r);}
  function weekBlock(box,x,full){
    var wk=el('div','wk'),h=el('div','wh');h.appendChild(el('span',null,weekLabel(x.week)));var s=state(x);h.appendChild(el('span','tag '+s,NAME[s]+(s==='skip'?'':' · @'+Number(x.odds).toFixed(2))));wk.appendChild(h);
    if(s==='skip'){wk.appendChild(el('p','sm','No mix of 10 to 20 odds, or about 5 odds, passed the rules this week.'));box.appendChild(wk);return;}
    if(x.kind==='five')wk.appendChild(el('p','sm','Fallback slip of about 5 odds: no mix of 10 to 20 odds passed this week.'));
    if(full)wk.appendChild(el('p','sm',x.legs.length+' legs · model chance about '+Math.round(x.chance*100)+'%'));
    x.legs.forEach(function(l){legRow(wk,l);});box.appendChild(wk);}
  function render(d){
    var H=(d.long_history||[]).slice().sort(function(a,b){return a.week<b.week?-1:1;});
    var card=el('div','card lb');
    var today=!!document.getElementById('slip'),results=/results\.html/.test(location.pathname)&&document.getElementById('out');
    if(!today&&!results)return;
    if(today){
      card.appendChild(el('h3',null,'Weekly long bet'));
      card.appendChild(el('p','sm','Monday to Sunday · one slip of 10 to 20 odds (or about 5 odds if none passes) · games kept apart from your 2.0 slips'));
      var cur=H.filter(function(x){return x.week===monday();})[0];
      if(!cur){card.appendChild(el('p','sm','No long bet for this week yet. It is built after the morning update, on the first day a mix of 10 to 20 odds (or about 5 odds) passes.'));}
      else if(cur.skipped){card.appendChild(el('p','sm','Nothing has passed the rules so far this week, not even the 5-odds fallback. It will try again after each update.'));}
      else{
        var w=el('div');card.appendChild(w);weekBlock(w,cur,true);
        var t=el('div','tt');t.appendChild(el('span',null,'Total odds · model chance about '+Math.round(cur.chance*100)+'%'));t.appendChild(el('b',null,Number(cur.odds).toFixed(2)));card.appendChild(t);
        if(cur.kind==='five')card.appendChild(el('p','sm','No mix of 10 to 20 odds passed, so this is your weekly slip of about 5 odds. It is replaced by a 10 to 20 slip if one passes before its games start.'+(cur.gap&&cur.gap>0.16?' To find one, the rule on how far the model may sit above the bookmaker price was relaxed to '+Math.round(cur.gap*100)+' points, so treat it with extra care.':'')));
        card.appendChild(el('p','sm','A 5 cedi stake would return about '+(5*cur.odds).toFixed(0)+' cedis. Long bets lose most weeks, so keep the stake small. Prices are reference averages: confirm each one on your bookmaker.'));
      }
      var s=document.getElementById('slip');s.parentNode.insertBefore(card,s.nextSibling);
    }else{
      card.appendChild(el('h3',null,'Weekly long bets'));
      card.appendChild(el('p','sm','Monday to Sunday, 10 to 20 odds. Kept separate from the daily 2.0 slips.'));
      if(!H.length)card.appendChild(el('p','sm','No long bets yet.'));
      var won=0,lost=0;H.forEach(function(x){var s=state(x);if(s==='won')won++;if(s==='lost')lost++;});
      if(won+lost)card.appendChild(el('div','hl',won+' won · '+lost+' lost so far'));
      var box=el('div');H.slice().reverse().forEach(function(x){weekBlock(box,x,true);});card.appendChild(box);
      var o=document.getElementById('out');o.parentNode.insertBefore(card,o);
    }
  }
  function go(){fetch('data/fd_picks.json?t='+Date.now()).then(function(r){return r.json();}).then(render).catch(function(){});}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',go);else go();
})();
