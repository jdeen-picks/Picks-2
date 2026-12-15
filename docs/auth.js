(function(){
  var C=window.JP_AUTH||{};
  if(!C.url||!C.key)return;                       // not set up yet: the site works exactly as before
  var SDK='supabase.js',SDK2='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js';   // our own copy first, the CDN only as a backup
  function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e;}
  var st=document.createElement('style');
  st.textContent='.brandrow{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin:0 0 16px}.brandrow .brand{margin:0}.acct{display:inline-flex;align-items:center;gap:8px;font:600 13px Outfit,system-ui,sans-serif}.acct button{cursor:pointer;font:600 13px Outfit,system-ui,sans-serif;border-radius:999px;padding:8px 14px;border:1px solid rgba(255,255,255,.55);background:rgba(255,255,255,.12);color:#fff}.acct button:active{transform:scale(.97)}.acct .tier{font:700 11px Outfit,system-ui,sans-serif;letter-spacing:.06em;text-transform:uppercase;border:1px solid #f0c674;color:#f0c674;border-radius:999px;padding:3px 8px}.acct .who{color:#f0c674;max-width:120px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}';
  document.head.appendChild(st);
  var brand=document.querySelector('.brand');if(!brand)return;
  var row=el('div','brandrow');brand.parentNode.insertBefore(row,brand);row.appendChild(brand);
  var box=el('div','acct');row.appendChild(box);
  var sb=null;
  function show(session){
    box.textContent='';
    if(session&&session.user){
      var m=session.user.user_metadata||{},nm=(m.given_name||m.name||m.full_name||session.user.email||'Signed in').split(' ')[0];
      box.appendChild(el('span','who',nm));
      var tg=el('span','tier','');tg.style.display='none';box.appendChild(tg);
      try{sb.from('members').select('status,expires_at').eq('id',session.user.id).maybeSingle().then(function(r){
        var d=r&&r.data;if(!d)return;
        var t=d.status==='active'?'Member':d.status==='expired'?'Expired':d.status==='blocked'?'Blocked':'Free';
        tg.textContent=t;tg.style.display='';
      },function(){});}catch(e){}
      var o=el('button',null,'Sign out');o.addEventListener('click',function(){sb.auth.signOut();});box.appendChild(o);
    }else{
      var b=el('button',null,'Sign in');
      b.addEventListener('click',function(){b.disabled=true;b.textContent='Opening Google…';
        sb.auth.signInWithOAuth({provider:'google',options:{redirectTo:location.origin+location.pathname}}).then(function(r){if(r&&r.error){b.disabled=false;b.textContent='Sign in';}});});
      box.appendChild(b);
    }
  }
  function start(){
    try{sb=window.supabase.createClient(C.url,C.key);}catch(e){return;}
    window.JP_SB=sb;                                 // later steps (members, payments) will use this
    sb.auth.getSession().then(function(r){show(r&&r.data?r.data.session:null);}).catch(function(){});
    sb.auth.onAuthStateChange(function(ev,s){show(s);});
  }
  if(window.supabase)start();
  else{var s=document.createElement('script');s.src=SDK;s.onload=start;
    s.onerror=function(){var s2=document.createElement('script');s2.src=SDK2;s2.onload=start;s2.onerror=function(){};document.head.appendChild(s2);};
    document.head.appendChild(s);}
})();
