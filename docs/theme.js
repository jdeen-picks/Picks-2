(function(){
  /* Palette from your reference: navy #172A39, off-white #E9E4E0, orange #FC563C, grey #6E7575 */
  try{
    var lk=document.createElement('link');lk.rel='stylesheet';
    lk.href='https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,100..900&display=swap';
    document.head.appendChild(lk);
    var tc=document.querySelector('meta[name="theme-color"]');if(tc)tc.setAttribute('content','#172A39');
  }catch(e){}

  var css=
  /* ---------- colours: light ---------- */
  ':root{--bg:#E9E4E0;--card:#F5F2EF;--ink:#172A39;--mute:#6E7575;--line:#D3CCC5;--accent:#FC563C;--accent2:#FF8A70;--gold:#FC563C;--accent-bg:#F3DDD6;--bad:#B3261E;--bad-bg:#F6DEDB;--bar:#D9D2CB;--hero1:#1E374A;--hero2:#0F1D29;--shadow:0 10px 26px rgba(23,42,57,.14)}'
  /* ---------- colours: dark ---------- */
  +'@media (prefers-color-scheme:dark){:root{--bg:#0C1822;--card:#142636;--ink:#E9E4E0;--mute:#9AA8AA;--line:#243D50;--accent:#FC563C;--accent2:#FF8A70;--gold:#FC563C;--accent-bg:#2C2A30;--bad:#FF8A80;--bad-bg:#3A2326;--bar:#264156;--hero1:#1E374A;--hero2:#0A141C;--shadow:0 10px 28px rgba(0,0,0,.5)}}'
  /* ---------- fonts ---------- */
  +'*{font-family:Archivo,"Helvetica Neue",Arial,system-ui,sans-serif!important}'
  +'h1,h2,h3,.match,.mt b,.pct,.xg b,.tot b,.li .r b,.dhd h3,.dc b,.dbx b{font-stretch:112%}'
  +'h2,.sec,.dh,.vs,h1 em{font-style:normal!important}'
  /* ---------- sizes and weight ---------- */
  +'body{font-size:16px;font-weight:500}'
  +'h1{font-weight:900!important;text-transform:uppercase;letter-spacing:-.02em;line-height:.92!important}'
  +'body.jpm .hero h1,.hero h1{font-size:clamp(38px,12.5vw,76px)!important;margin:0 0 10px!important}'
  +'h1 em{color:transparent!important;-webkit-text-stroke:2px #E9E4E0;font-weight:900!important}'
  +'.tag{font-size:14px!important;color:#C9D3D6!important;max-width:30ch!important}'
  +'.sub{color:#9FB0B5!important;font-size:12px;letter-spacing:.04em}'
  +'.match{font-size:19px!important;font-weight:800;line-height:1.15}'
  +'.meta{font-size:13px;font-weight:600;text-transform:uppercase;letter-spacing:.05em}'
  +'.pct{font-size:24px!important;font-weight:900}'
  +'.xg b{font-size:22px!important;font-weight:900}'
  +'.xg small{font-weight:700}'
  +'h2,.sec,.dh{font-size:13px!important;font-weight:800;text-transform:uppercase;letter-spacing:.1em;color:var(--accent)}'
  +'h3{font-weight:900;text-transform:uppercase;letter-spacing:-.005em}'
  +'#slip h3{font-size:25px!important}'
  +'.mt b{font-size:30px!important;font-weight:900}'
  +'.mt small{font-weight:700}'
  +'.name{font-weight:700}'
  +'.chip,.dbtn,.mctl button{text-transform:uppercase;letter-spacing:.06em;font-weight:700!important;font-size:12px!important}'
  /* ---------- shape ---------- */
  +'.card,.mt,.mini,#slip{border-radius:16px!important}'
  +'.chip,.dbtn,.mctl button,.lgbar .chip{border-radius:999px}'
  /* ---------- hero: navy with an orange disc ---------- */
  +'.hero{background:radial-gradient(120% 100% at 20% 0%,var(--hero1),var(--hero2))!important}'
  +'.hero:after{content:"";position:absolute;inset:-100px -100px auto auto!important;width:230px;height:230px;border-radius:50%;background:#FC563C!important;opacity:.95;pointer-events:none;z-index:1}'
  +'body.jpm .hero:before{display:none!important}'
  /* ---------- hard-coded colours in the pages ---------- */
  +'.chip.on{background:#E9E4E0!important;color:#172A39!important}'
  +'.lgbar .chip.on{background:#172A39!important;color:#E9E4E0!important;border-color:#172A39!important}'
  +'@media (prefers-color-scheme:dark){.lgbar .chip.on{background:#FC563C!important;color:#fff!important;border-color:#FC563C!important}}'
  +'#slip{background:linear-gradient(135deg,var(--hero1),var(--hero2))!important}'
  +'#slip .win,#slip .hint,#slip .tot{color:#C9D3D6!important}'
  +'#slip .hl{color:#FF7A5C!important}'
  +'.acct .who,.acct .tier{color:#FF7A5C!important;border-color:#FF7A5C!important}'
  +'.acct .who{border:0!important}'
  +'.acct button{border-color:rgba(233,228,224,.6)!important}'
  +'.xb i:first-child{background:linear-gradient(90deg,#FC563C,#FF8A70)!important}.xb i:last-child{background:#6E7575!important}'
  +'.st.live{background:#FC563C!important}'
  +'.frm{color:var(--mute)!important}'
  +'.brand:before,.brand:after{display:none!important}'
  +'.ring b{color:var(--ink)}';

  var st=document.createElement('style');st.id='jp-theme';st.textContent=css;document.head.appendChild(st);

  /* remove the ball logo beside the site name (the name text stays) */
  var tries=0;
  function dropLogo(){
    var b=document.querySelector('.brand');
    if(!b){if(++tries<40)setTimeout(dropLogo,100);return;}
    Array.prototype.slice.call(b.querySelectorAll('img,svg,canvas,picture')).forEach(function(n){n.style.display='none';});
    Array.prototype.slice.call(b.children).forEach(function(n){
      if(!(n.textContent||'').trim()&&n.tagName!=='BR')n.style.display='none';
    });
    if(++tries<40)setTimeout(dropLogo,100);   // keep checking briefly in case nav.js draws it late
  }
  dropLogo();

  /* remove the stake notes (10-15 cedis wording, and 'A N cedi stake would return...') */
  var busy=false,tm=null;
  function tidy(){
    if(busy)return;busy=true;
    try{
      Array.prototype.slice.call(document.querySelectorAll('#slip p')).forEach(function(p){
        if(/^A 10 cedi stake would return/i.test((p.textContent||'').trim()))p.parentNode.removeChild(p);
      });
      var w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT,null),n,list=[];
      while((n=w.nextNode())){
        var pn=n.parentNode&&n.parentNode.nodeName;if(pn==='SCRIPT'||pn==='STYLE')continue;
        if(/stake 10 to 15 cedis|cedi stake would return/i.test(n.nodeValue))list.push(n);
      }
      list.forEach(function(t){
        t.nodeValue=t.nodeValue
          .replace(/\s*\u00b7\s*stake 10 to 15 cedis/gi,'')
          .replace(/A \d+ cedi stake would return about \d+ cedis\.\s*/gi,'');
      });
    }catch(e){}
    busy=false;
  }
  function later(){clearTimeout(tm);tm=setTimeout(tidy,40);}
  function startTidy(){tidy();new MutationObserver(later).observe(document.body,{childList:true,subtree:true,characterData:true});}
  if(document.body)startTidy();else document.addEventListener('DOMContentLoaded',startTidy);
})();
