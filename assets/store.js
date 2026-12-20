window.WB=(function(){
  var NS='wb2:';
  function get(k,d){
    try{ var v=localStorage.getItem(NS+k); return v==null?d:JSON.parse(v); }catch(e){ return d; }
  }
  function set(k,v){
    try{ localStorage.setItem(NS+k,JSON.stringify(v)); return true; }catch(e){ return false; }
  }
  function del(k){ try{ localStorage.removeItem(NS+k); }catch(e){} }
  return {get:get,set:set,del:del,NS:NS};
})();

(function(){
  var KEY='basket', MAX=4;
  function list(){ var a=WB.get(KEY,[]); return Object.prototype.toString.call(a)==='[object Array]'?a:[]; }
  function save(a){ WB.set(KEY,a.slice(0,MAX)); paint(); }
  function has(id){ return list().indexOf(id)>-1; }
  function add(id){ var a=list(); if(a.indexOf(id)>-1) return; if(a.length>=MAX) a.shift(); a.push(id); save(a); }
  function del(id){ save(list().filter(function(x){ return x!==id; })); }

  /* 浮条：只在篮子里有东西时出现，固定左下角，和右下角的工具条分开，
     免得两个胶囊叠在一起。 */
  var bar=null;
  function paint(){
    var a=list();
    var btns=document.querySelectorAll('[data-basket]');
    for(var i=0;i<btns.length;i++){
      var on=has(btns[i].getAttribute('data-basket'));
      btns[i].classList.toggle('on',on);
      btns[i].textContent=on?'已加入对比':'加入对比';
      btns[i].setAttribute('aria-pressed',on?'true':'false');
    }
    if(!a.length){ if(bar){ bar.parentNode.removeChild(bar); bar=null; } return; }
    if(!bar){
      bar=document.createElement('div');
      bar.className='bbar';
      bar.innerHTML='<span class="bt"></span><a class="bg" href="">去两校对照</a><button type="button" class="bc">清空</button>';
      document.body.appendChild(bar);
      bar.querySelector('.bg').addEventListener('click',function(e){
        var L=list();
        if(L.length<2){ e.preventDefault(); return; }
        e.preventDefault();
        location.href=PRE()+('pair.html?a='+encodeURIComponent(L[0])+'&b='+encodeURIComponent(L[1]));
      });
      bar.querySelector('.bc').addEventListener('click',function(){ save([]); });
    }
    bar.querySelector('.bt').textContent='已选 '+a.length+' 所';
    var g=bar.querySelector('.bg');
    if(a.length<2){ g.textContent='再选一所才能对照'; g.classList.add('dis'); }
    else { g.textContent='去两校对照'; g.classList.remove('dis'); }
  }
  function PRE(){
    var a=document.querySelector('.nav a');
    var h=a?a.getAttribute('href')||'index.html':'index.html';
    return h.replace(/index\.html.*$/,'');
  }
  document.addEventListener('click',function(e){
    var b=e.target.closest?e.target.closest('[data-basket]'):null;
    if(!b) return;
    var id=b.getAttribute('data-basket');
    if(has(id)) del(id); else add(id);
  });
  paint();
})();
