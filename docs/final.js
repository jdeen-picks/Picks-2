(function(){
  var out=document.getElementById('out');if(!out||!document.getElementById('slip'))return;
  function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e;}
  var st=document.createElement('style');
  st.textContent='.fin{margin:12px 0 4px;padding:12px 14px;border-radius:14px;background:var(--accent-bg);border:1px solid var(--line)}.fin .ft{display:flex;justify-content:space-between;align-items:baseline;gap:8px;font-weight:700}.fin .ft b{font:800 26px "Playfair Display",Georgia,serif;color:var(--accent)}.fin .ft span{font-size:12.5px;letter-spacing:.06em;text-transform:uppercase;color:var(--mute)}.fin .sc{font-size:13px;color:var(--mute);margin:6px 0 4px}.fin .id{display:flex;justify-content:space-between;gap:8px;font-size:13.5px;padding:3px 0}.fin .id b.w{color:#0a7a45}.fin .id b.l{color:var(--bad)}';
  document.head.appendChild(st);
  function block(f){
    var b=el('div','fin'),h=el('div','ft');
    if(f.status!=='FINISHED'){h.appendChild(el('span',null,'Full time'));h.appendChild(el('b',null,f.status==='POSTPONED'?'Postponed':f.status==='CANCELLED'?'Cancelled':'Not played'));b.appendChild(h);return b;}
    h.appendChild(el('span',null,'Full time'));h.appendChild(el('b',null,f.home+' - '+f.away));b.appendChild(h);
    var rows=(f.rows||[]).filter(function(r){return r.res===0||r.res===1;}),hit=rows.filter(function(r){return r.res===1;}).length;
    if(rows.length){b.appendChild(el('div','sc','Shortlist ideas that hit: '+hit+' of '+rows.length));
      rows.forEach(function(r){var d=el('div','id'),n=el('span',null,r.name),v=el('b',r.res===1?'w':'l',r.res===1?'Hit':'Missed');d.appendChild(n);d.appendChild(v);b.appendChild(d);});}
    return b;}
  function apply(d){
    var ms=(d.matches||[]).filter(function(m){return m.final;});if(!ms.length)return;
    var cards=Array.prototype.slice.call(out.querySelectorAll('.card'));if(!cards.length)return false;
    ms.forEach(function(m){
      var c=cards.filter(function(x){return x.textContent.indexOf(m.match)>=0&&!x.querySelector('.fin');})[0];
      if(!c)return;c.insertBefore(block(m.final),c.children[2]||null);
    });
    return true;}
  fetch('data/fd_picks.json?t='+Date.now()).then(function(r){return r.json();}).then(function(d){
    var n=0;(function t(){var ok=apply(d);if(ok===false&&n++<12)setTimeout(t,400);})();}).catch(function(){});
})();
