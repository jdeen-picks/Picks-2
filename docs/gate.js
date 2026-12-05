(function(){
  var tries=0,WAIT=(window.JP_GATE_WAIT||10000)/100;
  function boot(){
    var o=document.getElementById('out'),w=document.querySelector('.wrap');
    if(w&&((o&&document.getElementById('slip'))||(document.getElementById('g')&&document.getElementById('forms')))){init(w);return;}   /* Today, or Team News */
    if(++tries<50)setTimeout(boot,100);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();

function init(wrap){
  var NEWS=!!document.getElementById('forms'),WHAT=NEWS?'team news':'today\u2019s picks';
  function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e;}
  var st=document.createElement('style');
  st.textContent=
   'body.jpgate .wrap>*:not(#jpg){display:none!important}'
  +'#jpg{background:linear-gradient(135deg,var(--hero1),var(--hero2));color:#fff;border-radius:22px;padding:26px 20px;margin:0 0 16px;box-shadow:var(--shadow);text-align:center}'
  +'#jpg h3{font:800 24px/1.2 "Playfair Display",Georgia,serif;margin:0 0 8px}'
  +'#jpg p{font-size:14px;color:#ffe3ec;margin:0 auto 14px;max-width:34ch}'
  +'#jpg button{border:0;cursor:pointer;font:700 15px Outfit,system-ui,sans-serif;background:#fff;color:#b0123f;border-radius:999px;padding:12px 24px}'
  +'#jpg button:disabled{opacity:.7;cursor:default}'
  +'#jpg .jn{font-size:12px;color:#ffd3df;margin:14px auto 0}';
  document.head.appendChild(st);

  var card=el('div',null);card.id='jpg';
  card.appendChild(el('h3',null,'Checking your sign-in...'));
  var msg=el('p',null,'One moment.');card.appendChild(msg);
  var btn=el('button',null,'Continue with Google');btn.style.display='none';card.appendChild(btn);
  var note=el('p','jn','Results and the Scorecard stay open to everyone. For 18+ only.');note.style.display='none';card.appendChild(note);
  wrap.insertBefore(card,wrap.firstChild);
  document.body.classList.add('jpgate');
  function reveal(){var x=document.getElementById('jpg0');if(x)x.parentNode.removeChild(x);}   /* early-hide style from nav.js */
  reveal();

  function say(h,t,showBtn){
    document.body.classList.add('jpgate');if(!card.parentNode)wrap.insertBefore(card,wrap.firstChild);
    card.firstChild.textContent=h;msg.textContent=t;
    btn.style.display=showBtn?'':'none';note.style.display=showBtn?'':'none';
  }
  function open(){document.body.classList.remove('jpgate');if(card.parentNode)card.parentNode.removeChild(card);}
  var sb=null,decided=0;

  btn.addEventListener('click',function(){
    if(!sb)return;btn.disabled=true;btn.textContent='Opening Google...';
    sb.auth.signInWithOAuth({provider:'google',options:{redirectTo:location.origin+location.pathname}}).then(function(r){
      if(r&&r.error){btn.disabled=false;btn.textContent='Continue with Google';msg.textContent='Could not open Google sign-in. Try again.';}
    });
  });

  function decide(session){
    if(!session||!session.user){
      document.body.classList.add('jpgate');
      if(!card.parentNode)wrap.insertBefore(card,wrap.firstChild);
      say('Sign in to see '+WHAT,'Picks are for members. Sign in with your Google account to continue.',true);return;
    }
    try{
      sb.from('members').select('status,expires_at').eq('id',session.user.id).maybeSingle().then(function(r){
        if(r&&r.error){say('Could not check your membership','Refresh the page in a moment.',false);return;}
        var d=r&&r.data,st=d&&d.status,exp=d&&d.expires_at,live=!exp||Date.parse(exp)>Date.now();
        if(st==='blocked'){say('Access paused','This account cannot view this page right now.',false);return;}
        if(st==='active'&&live){open();return;}
        if(st==='expired'||st==='active'){say('Membership ended','Your membership has ended. Ask the site owner to renew it.',false);return;}
        say((NEWS?'Team news is':'Picks are')+' for members','You are signed in, but this account is not a member yet. Ask the site owner for access.',false);
      },function(){say('Could not check your membership','Refresh the page in a moment.',false);});
    }catch(e){say('Could not check your membership','Refresh the page in a moment.',false);}
  }

  var n=0;
  (function wait(){
    sb=window.JP_SB;
    if(sb&&sb.auth){
      sb.auth.getSession().then(function(r){decide(r&&r.data&&r.data.session);});
      sb.auth.onAuthStateChange(function(ev,session){if(ev==='SIGNED_OUT'||ev==='SIGNED_IN')decide(session);});
      return;
    }
    if(++n<WAIT){setTimeout(wait,100);return;}
    say('Sign-in is not available','Could not reach the sign-in service. Refresh the page in a moment.',false);
  })();
}
})();
