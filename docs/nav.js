(function(){
  var items=[['today','Today','./#today'],['short','Shortlist','./#short'],['value','Value check','./#value'],['results','Results','results.html'],['mybets','My bets','mybets.html'],['news','Team news','news.html'],['score','Scorecard','scorecard.html']];
  var host=document.getElementById('nav');if(!host)return;
  var on=host.getAttribute('data-on')||'';
  host.textContent='';
  items.forEach(function(it){
    var a=document.createElement('a');a.className='chip'+(it[0]===on?' on':'');a.textContent=it[1];a.href=it[2];
    a.setAttribute('data-v',it[0]);a.style.textDecoration='none';host.appendChild(a);
  });
})();
