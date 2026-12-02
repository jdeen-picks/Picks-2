(function(){
  var host=document.getElementById('nav');if(!host)return;
  var LOGO='<svg viewBox="0 0 40 40" width="34" height="34" aria-hidden="true"><circle cx="20" cy="20" r="18" fill="#5c0a24" stroke="#f0c674" stroke-width="2"/><path d="M17 11h10M23 11v12a5 5 0 0 1-10 0" fill="none" stroke="#f0c674" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var st=document.createElement('style');
  st.textContent='.brand{display:inline-flex;align-items:center;gap:10px;margin:0 0 14px;font-family:"Playfair Display",Georgia,serif;font-weight:700;font-size:20px;color:#fff;text-decoration:none}.brand i{color:#f0c674;font-style:italic}.brand svg{flex:none}';
  document.head.appendChild(st);
  var ic=document.createElement('link');ic.rel='icon';ic.type='image/svg+xml';ic.href='data:image/svg+xml,'+encodeURIComponent(LOGO.replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" '));document.head.appendChild(ic);
  var b=document.createElement('a');b.className='brand';b.href='./#today';b.innerHTML=LOGO+'<span>Jdeen <i>Picks</i></span>';
  host.parentNode.insertBefore(b,host);
  var items=[['today','Today','./#today'],['short','Shortlist','./#short'],['value','Value check','./#value'],['results','Results','results.html'],['mybets','My bets','mybets.html'],['news','Team news','news.html'],['score','Scorecard','scorecard.html']];
  var on=host.getAttribute('data-on')||'';
  host.textContent='';
  items.forEach(function(it){
    var a=document.createElement('a');a.className='chip'+(it[0]===on?' on':'');a.textContent=it[1];a.href=it[2];
    a.setAttribute('data-v',it[0]);a.style.textDecoration='none';host.appendChild(a);
  });
})();
