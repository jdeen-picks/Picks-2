(function(){
  /* Picks data comes from Supabase: signed-in users get everything, signed-out visitors only finished results. */
  var RF=window.fetch;if(!RF||window.__jpFetch)return;window.__jpFetch=1;var cache=null;
  function load(){
    if(cache)return cache;
    cache=new Promise(function(res){
      var n=0;
      (function w(){
        var sb=window.JP_SB;
        if(sb&&sb.auth){
          function row(id){return sb.from('picks').select('data').eq('id',id).maybeSingle().then(function(q){return q&&q.data&&q.data.data?q.data.data:null;});}
          sb.auth.getSession().then(function(r){
            var s=r&&r.data&&r.data.session;
            return (s?row('current'):Promise.resolve(null)).then(function(d){return d||row('public');});   /* members get everything, others only finished results */
          }).then(res).catch(function(){res(null);});
          return;
        }
        if(++n<250)setTimeout(w,100);else res(null);
      })();
    });
    cache.then(function(d){if(!d)cache=null;});          /* a failed load is not remembered: the next request tries again */
    return cache;
  }
  window.fetch=function(u){
    var url=typeof u==='string'?u:(u&&u.url)||'',self=this,args=arguments;
    if(url.indexOf('data/fd_picks.json')<0)return RF.apply(self,args);
    return load().then(function(d){
      if(d)return new Response(JSON.stringify(d),{status:200,headers:{'Content-Type':'application/json'}});
      return RF.apply(self,args);
    });
  };
})();
(function(){
  var host=document.getElementById('nav');if(!host)return;
  var LOGO='<svg viewBox="0 0 48 48" width="50" height="50" aria-hidden="true"><defs><clipPath id="jc"><circle cx="24" cy="24" r="21.5"/></clipPath></defs><circle cx="24" cy="24" r="21.5" fill="#fff6f0"/><g clip-path="url(#jc)"><polygon points="33.8,10.6 31.4,3.2 37.6,-1.4 43.9,3.2 41.5,10.6" fill="#4a0a1f"/><polygon points="39.8,29.1 46.1,24.6 52.3,29.1 49.9,36.5 42.2,36.5" fill="#4a0a1f"/><polygon points="24,40.6 30.3,45.2 27.9,52.5 20.1,52.5 17.7,45.2" fill="#4a0a1f"/><polygon points="8.2,29.1 5.8,36.5 -1.9,36.5 -4.3,29.1 1.9,24.6" fill="#4a0a1f"/><polygon points="14.2,10.6 6.5,10.6 4.1,3.2 10.4,-1.4 16.6,3.2" fill="#4a0a1f"/></g><path d="M24 17.6L24 10.4M30.1 22L36.9 19.8M27.8 29.2L32 35M20.2 29.2L16 35M17.9 22L11.1 19.8" fill="none" stroke="#4a0a1f" stroke-width="1.5" stroke-linecap="round"/><polygon points="24,17.6 30.1,22 27.8,29.2 20.2,29.2 17.9,22" fill="#4a0a1f" stroke="#4a0a1f" stroke-width="1" stroke-linejoin="round"/><circle cx="24" cy="24" r="21.5" fill="none" stroke="#f0c674" stroke-width="2.6"/></svg>';
  var st=document.createElement('style');
  st.textContent='.brand{display:inline-flex;align-items:center;gap:12px;margin:0 0 16px;font-family:"Playfair Display",Georgia,serif;font-weight:700;font-size:24px;color:#fff;text-decoration:none}.brand i{color:#f0c674;font-style:italic}.brand svg{flex:none}html{scroll-behavior:smooth;-webkit-tap-highlight-color:transparent}#nav{gap:8px}#nav .chip{font-size:13px;padding:8px 14px}a:focus-visible,button:focus-visible,input:focus-visible{outline:2px solid #f2c57c;outline-offset:2px}.btn,.chip{transition:transform .12s,opacity .12s}.btn:active,.chip:active{transform:scale(.97)}@media(min-width:720px){.card{padding:20px 24px}.hero{padding-top:34px}}@media(prefers-reduced-motion:reduce){html{scroll-behavior:auto}*{transition:none!important}}';
  document.head.appendChild(st);
  var ic=document.createElement('link');ic.rel='icon';ic.type='image/svg+xml';ic.href='data:image/svg+xml,'+encodeURIComponent(LOGO.replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" '));document.head.appendChild(ic);
  var b=document.createElement('a');b.className='brand';b.href='./#today';b.innerHTML=LOGO+'<span>Jdeen <i>Picks</i></span>';
  host.parentNode.insertBefore(b,host);
  var items=[['today','Today','./#today'],['finder','Pick finder','finder.html'],['short','Shortlist','./#short'],['value','Value check','./#value'],['results','Results','results.html'],['history','History','history.html'],['leaders','Top of table','leaders.html'],['leaguestats','League stats','leagues.html'],['mybets','My bets','mybets.html'],['news','Team news','news.html'],['score','Scorecard','scorecard.html']];
  var on=host.getAttribute('data-on')||'';
  host.textContent='';
  items.forEach(function(it){
    var a=document.createElement('a');a.className='chip'+(it[0]===on?' on':'');a.textContent=it[1];a.href=it[2];
    a.setAttribute('data-v',it[0]);a.style.textDecoration='none';host.appendChild(a);
  });
  document.addEventListener('DOMContentLoaded',function(){
    var foot=document.querySelector('.foot');if(!foot)return;
    var t=foot.textContent.replace(/For 18\+ only\.?/g,'').replace(/Never stake money you cannot afford to lose\.?/g,'').replace(/Model estimates, not guarantees\.?/g,'').replace(/\s+/g,' ').trim();
    foot.textContent=t;
    if(t)foot.appendChild(document.createElement('br'));
    var s=document.createElement('strong');s.textContent='For 18+ only. Model estimates are not guarantees and any bet can lose. Never stake money you cannot afford to lose.';
    foot.appendChild(s);
  });
  (function(){var ls=document.createElement('script');ls.src='long.js';document.body.appendChild(ls);})();
  (function(){var ls=document.createElement('script');ls.src='final.js';document.body.appendChild(ls);})();
  (function(){var ls=document.createElement('script');ls.src='detail.js';document.body.appendChild(ls);})();
  (function(){var ls=document.createElement('script');ls.src='modern.js';document.body.appendChild(ls);})();
  (function(){var ls=document.createElement('script');ls.src='gate.js';document.body.appendChild(ls);})();
(function(){if(/\/(index\.html|news\.html)?$/.test(location.pathname)){var s=document.createElement('style');s.id='jpg0';s.textContent='.wrap{visibility:hidden}';document.head.appendChild(s);setTimeout(function(){var x=document.getElementById('jpg0');if(x)x.remove();},12000);}})();
  (function(){var ls=document.createElement('script');ls.src='theme.js';document.body.appendChild(ls);})();
  ['auth-config.js','auth.js'].forEach(function(f){var s=document.createElement('script');s.src=f;s.async=false;document.body.appendChild(s);});
})();
