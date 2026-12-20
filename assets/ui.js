(function(){
  var T=window.__TERMS||{};

  /* 1. 页内工具条：目录 / 打印 / 回到顶部
        第 15 期改成一个胶囊：原来两个白方块竖着叠在右下角，像临时补上去的控件，
        而且一进页面就杵在那儿。现在整条一起淡入，滚过一屏才出现——
        读者在页面顶部时想看的是内容，不是打印按钮。 */
  var hasToc=!!document.querySelector('.toc');
  var bar=document.createElement('div');
  bar.className='fbar';
  bar.innerHTML=(hasToc?'<button type="button" data-act="toc">目录</button>':'')
    +'<button type="button" data-act="print">打印</button>'
    +'<button type="button" data-act="top" aria-label="回到顶部">↑</button>';
  document.body.appendChild(bar);
  function onScroll(){
    /* 用 class 而不是 display 切换：display 是硬切，看起来像页面抖了一下 */
    if((window.pageYOffset||0)>300) bar.classList.add('on'); else bar.classList.remove('on');
  }
  window.addEventListener('scroll',onScroll,{passive:true});
  onScroll();
  bar.addEventListener('click',function(e){
    var b=e.target.closest('button'); if(!b) return;
    var act=b.getAttribute('data-act');
    if(act==='print'){ window.print(); }
    else if(act==='toc'){
      /* 用 offsetTop 而不是 getBoundingClientRect：跳转条在宽屏是 sticky 的，
         滚到页面中段时它的视口位置被钉在 top:39，读出来的坐标永远是当前位置。 */
      var t=document.querySelector('.toc');
      if(t){ window.scrollTo({top:Math.max(0,t.offsetTop-46),behavior:'smooth'}); }
    }
    else { window.scrollTo({top:0,behavior:'smooth'}); }
  });

  /* 2. 打印前把折叠内容全部展开，打完恢复原样。
        只靠 CSS 管不了 details 的折叠内容，所以必须在这里展开。 */
  var reopened=[];
  window.addEventListener('beforeprint',function(){
    reopened=[];
    var ds=document.querySelectorAll('details:not([open])');
    for(var i=0;i<ds.length;i++){ ds[i].open=true; reopened.push(ds[i]); }
  });
  window.addEventListener('afterprint',function(){
    for(var i=0;i<reopened.length;i++) reopened[i].open=false;
    reopened=[];
  });

  /* 3. 术语气泡 */
  var pop=document.createElement('div');
  pop.id='gp'; pop.setAttribute('role','tooltip');
  document.body.appendChild(pop);
  var cur=null, openY=0;
  function closePop(){ pop.style.display='none'; pop.innerHTML=''; cur=null; }
  function openPop(el){
    var k=el.getAttribute('data-t'), t=T[k];
    if(!t) return;
    pop.innerHTML='<b>'+k+'</b><span>'+t.d+'</span>'+(t.s?'<em>出处：'+t.s+'</em>':'');
    pop.style.display='block';
    var r=el.getBoundingClientRect(), w=pop.offsetWidth, h=pop.offsetHeight;
    var sx=window.pageXOffset, sy=window.pageYOffset;
    var vw=document.documentElement.clientWidth;
    var x=r.left+sx; if(x+w>vw+ sx-12) x=Math.max(sx+12, vw+sx-w-14);
    var y=r.bottom+sy+8;
    if(r.bottom+h+16>window.innerHeight) y=r.top+sy-h-8;
    pop.style.left=x+'px'; pop.style.top=y+'px';
    cur=el; openY=window.pageYOffset;
  }
  document.addEventListener('click',function(e){
    var t=e.target.closest?e.target.closest('.term'):null;
    if(t){ e.preventDefault(); if(cur===t){closePop();} else {openPop(t);} return; }
    if(!e.target.closest||!e.target.closest('#gp')) closePop();
  });
  document.addEventListener('keydown',function(e){ if(e.key==='Escape') closePop(); });
  /* 滚动就收起，但要留一个余量：点按钮时浏览器会为了聚焦把元素滚进视野，
     那个 1—80px 的位移会把刚打开的气泡立刻关掉。实测焦点滚动可达 85px，
     而读者真正想关掉气泡时的滚动通常在百像素以上，所以取 120 作阈值。 */
  window.addEventListener('scroll',function(){
    if(cur && Math.abs(window.pageYOffset-openY)>120) closePop();
  },{passive:true});

  /* 4. 深链：compare.html#c-uestc-T05 / s/uestc.html#r-T05 定位并标出目标 */
  function mark(){
    var h=location.hash.replace(/^#/,'');
    if(!h) return;
    var el=null;
    try{ el=document.getElementById(decodeURIComponent(h)); }catch(err){ el=document.getElementById(h); }
    if(!el) return;
    el.classList.add('hl');
    try{ el.scrollIntoView({block:'center'}); }catch(err2){ el.scrollIntoView(); }
  }
  if(location.hash) setTimeout(mark,80);
  window.addEventListener('hashchange',mark);

  /* ==========================================================================
     5—7. 体验层（2026-10-28 第 6 期）：进度条 / 滚动进场 / 数字滚动
     三条纪律：
       ① 全部渐进增强——脚本不跑、浏览器不支持、用户要求减少动态，页面都照常完整可读；
       ② 不新增任何内容，只改变"怎么出现"；
       ③ 进场只播放一次，滚回去不复位（反复闪比不动更烦）。
     ========================================================================== */
  var RM = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var rafQ = false;

  /* 5. 顶部滚动进度 */
  var sp=document.createElement('div');
  sp.id='sp'; sp.setAttribute('aria-hidden','true');
  document.body.appendChild(sp);
  function progress(){
    rafQ=false;
    var h=document.documentElement.scrollHeight-window.innerHeight;
    var y=window.pageYOffset||document.documentElement.scrollTop||0;
    sp.style.width=(h>4?Math.min(100,Math.max(0,(y/h)*100)):0)+'%';
  }
  function queueProgress(){ if(!rafQ){ rafQ=true; requestAnimationFrame(progress); } }
  window.addEventListener('scroll',queueProgress,{passive:true});
  window.addEventListener('resize',queueProgress);
  progress();

  /* 6b. 数字滚动：只认纯整数（2—6 位），带单位、小数、区间的一律跳过 */
  function countUp(box){
    var ns=box.querySelectorAll('.stats b,.kpi b,.sum b');
    for(var i=0;i<ns.length;i++){(function(n){
      var raw=n.textContent;
      if(!/^d{2,6}$/.test(raw)) return;
      var target=parseInt(raw,10);
      if(target<20) return;
      var t0=0;
      function step(ts){
        if(!t0) t0=ts;
        var p=Math.min(1,(ts-t0)/620);
        var e=1-Math.pow(1-p,3);
        n.textContent=String(Math.round(target*e));
        if(p<1) requestAnimationFrame(step); else n.textContent=raw;
      }
      requestAnimationFrame(step);
    })(ns[i]);}
  }

  /* 6. 滚动进场 */
  var sheet=document.querySelector('.sheet');
  if(sheet && !RM && 'IntersectionObserver' in window){
    var vh=window.innerHeight||800;
    var list=[];
    for(var i=0;i<sheet.children.length;i++){
      var el=sheet.children[i];
      if(/^(SCRIPT|STYLE|NAV|HEADER)$/.test(el.tagName)) continue;
      if(el.classList && el.classList.contains('toc')) continue;
      list.push(el);
    }
    /* 首屏内已经看得到的块不加 .rv：否则一进页面全场闪一遍，反而更廉价 */
    for(var j=0;j<list.length;j++){
      var r0=list[j].getBoundingClientRect();
      if(r0.top > vh*0.92) list[j].classList.add('rv');
    }
    var io=new IntersectionObserver(function(es){
      var n=0;
      for(var k=0;k<es.length;k++){
        (function(en){
          if(!en.isIntersecting) return;
          var t=en.target;
          t.style.transitionDelay=(Math.min(n,5)*45)+'ms';
          t.classList.add('rv-in');
          if(t.matches && t.matches('.stats,.kpi,.sum')) countUp(t);
          n++;
          io.unobserve(t);
        })(es[k]);
      }
    },{rootMargin:'0px 0px -6% 0px',threshold:.05});
    for(var m=0;m<list.length;m++) if(list[m].classList.contains('rv')) io.observe(list[m]);
  }

  /* 首屏里已经露出的统计块，进页面就滚一次数字 */
  if(!RM){
    var boxes=document.querySelectorAll('.stats,.kpi,.sum');
    var vh2=window.innerHeight||800;
    for(var b=0;b<boxes.length;b++){
      var rb=boxes[b].getBoundingClientRect();
      if(rb.top < vh2*0.95 && rb.bottom > 0) countUp(boxes[b]);
    }
  }

  /* 7. 章节目录跟随滚动高亮：长页里"我现在在看第几节"不该自己去数
        第 15 期改成按位置判定而不是 IntersectionObserver：
        观察器只在「进入/离开那条带」时回调，滚回页顶时没有任何一节在带里，
        高亮就停在最后离开的那一节上——截图与实测都见过「明明在最上面，04 却是亮的」。
        改判「最后一个越过跳转条下沿的标题」，任何滚动位置都有确定答案。 */
  var tocBox=document.querySelector('.toc');
  if(tocBox){
    /* 只钉得下一行时才钉：折成两行再加上导航，等于把视口切掉 110px */
    if(tocBox.offsetHeight>60) tocBox.classList.add('toc-multi');
    var tLinks=[].slice.call(tocBox.querySelectorAll('a[href^="#"]'));
    var tTargets=[];
    for(var q=0;q<tLinks.length;q++){
      var hid=tLinks[q].getAttribute('href').slice(1);
      var hEl=document.getElementById(hid);
      if(hEl) tTargets.push({el:hEl,a:tLinks[q]});
    }
    if(tTargets.length){
      var curA=null, rafT=null;
      var tickToc=function(){
        rafT=null;
        /* 判定线不能用「跳转条下沿」：页面还没滚起来时跳转条根本不在顶部，
           它的下沿就在第一个标题上方几十像素，于是 01 一进页面就是"当前节"。
           只有跳转条真的钉住了（top≤40）才用它自己的下沿，否则用导航下沿。 */
        var tr=tocBox.getBoundingClientRect();
        var line=(tr.top<=40?tr.bottom:40)+8;
        var found=null, i;
        for(i=0;i<tTargets.length;i++){
          if(tTargets[i].el.getBoundingClientRect().top<=line) found=tTargets[i].a;
        }
        if(found===curA) return;
        curA=found;
        for(i=0;i<tLinks.length;i++) tLinks[i].classList.toggle('cur',tLinks[i]===found);
      };
      window.addEventListener('scroll',function(){
        if(rafT) return; rafT=requestAnimationFrame(tickToc);
      },{passive:true});
      window.addEventListener('resize',tickToc,{passive:true});
      tickToc();
    }
  }

  /* 8. 宽表横向滚动提示
        窄屏上宽表会被裁掉一截，没有任何视觉线索说"右边还有列"，
        读者会把「被裁掉」当成「本来就没有」。只在真的溢出时插一句。 */
  function markScrollable(){
    var ws=document.querySelectorAll('.tbl-wrap, .matrix');
    for(var i=0;i<ws.length;i++){
      var w=ws[i];
      var need=w.scrollWidth>w.clientWidth+4;
      var pv=w.previousElementSibling;
      var hint=pv&&pv.classList&&pv.classList.contains('swipe')?pv:null;
      if(need&&!hint){
        var h=document.createElement('div');
        h.className='swipe';
        h.textContent='← 左右滑动看完整表格 →';
        w.parentNode.insertBefore(h,w);
      }else if(!need&&hint){
        hint.parentNode.removeChild(hint);
      }
    }
  }
  markScrollable();
  var rz=null;
  window.addEventListener('resize',function(){
    if(rz) return; rz=setTimeout(function(){ rz=null; markScrollable(); },200);
  },{passive:true});

  /* 9. 可引用块：把「引用文本 + 日期 + 来源」原样复制走
        两个退化路径都要有：file:// 下 clipboard API 多数浏览器不给权限，
        于是退回「选中让人自己按 Ctrl+C」——总比点了没反应强。 */
  document.addEventListener('click',function(e){
    var b=e.target.closest?e.target.closest('[data-copy]'):null;
    if(!b) return;
    var box=document.getElementById(b.getAttribute('data-copy'));
    if(!box) return;
    var msg=document.getElementById('citemsg');
    var txt=box.textContent;
    function ok(){ if(msg){ msg.textContent='已复制 ' + txt.length + ' 字符'; setTimeout(function(){ if(msg) msg.textContent=''; },2000); } }
    function fallback(){
      try{
        var r=document.createRange(); r.selectNodeContents(box);
        var sel=window.getSelection(); sel.removeAllRanges(); sel.addRange(r);
        if(msg) msg.textContent='已选中，按 Ctrl+C 复制';
      }catch(err){ if(msg) msg.textContent='复制失败，请手动选择文本'; }
    }
    if(navigator.clipboard && navigator.clipboard.writeText){
      navigator.clipboard.writeText(txt).then(ok,fallback);
    }else{
      try{
        var ta=document.createElement('textarea');
        ta.value=txt; ta.style.position='fixed'; ta.style.opacity='0';
        document.body.appendChild(ta); ta.select();
        var done=document.execCommand('copy'); ta.remove();
        done?ok():fallback();
      }catch(err2){ fallback(); }
    }
  });

  /* ==========================================================================
     10. 全站搜索（第 20 期）
     为什么不在每页内联索引：376 条标题约 22KB，内联进 103 页等于全站 +2.2MB。
     （这两个数是 2026-12 的实测值；索引规模随页面增减变化，构建日志会打印现值。）
     索引做成一册 site/assets/search.js，第一次打开搜索时才注入；不开就不加载。
     为什么不是模态框：模态要焦点陷阱、要 aria-modal，做不好反而挡住键盘用户。
     这里是一个浮层，焦点从输入框进、从输入框出，Esc 关掉还回触发点。
     首页已经有自己的行内搜索（#q）：在那一页，这个按钮改成把光标送进 #q，
     不给同一个页面两套搜索结果。
     ========================================================================== */
  var GRP={event:'赛事',school:'学校',tool:'工具',method:'方法与证据',home:'首页',nav:'站点导航',term:'术语',page:'页面'};
  var sw=null, sb=null, idxReady=false, idxLoading=false, curList=[], curIdx=-1, lastFocus=null;

  /* 相对前缀：导航第一条链接形如 index.html 或 ../index.html */
  function prefix(){
    var a=document.querySelector('.nav a');
    var h=a?a.getAttribute('href')||'index.html':'index.html';
    return h.replace(/index.html.*$/,'');
  }

  function build(){
    sw=document.createElement('div');
    sw.id='schw';
    sw.innerHTML='<div id="schp" role="search">'
      +'<div class="schin"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l4.5 4.5"/></svg>'
      +'<input id="schq" type="search" autocomplete="off" placeholder="搜赛事简称、学校名、小节标题：电赛 / 蓝桥 / 杭电 / 84 名单" aria-label="全站搜索">'
      +'<span class="skbd">Esc</span></div>'
      +'<div class="slist" id="schl"></div>'
      +'<div class="sfoot"><span>只搜标题级文本，不搜正文段落——命中就是你看到的那一行。</span><span>↑↓ 选择 · Enter 打开</span></div>'
      +'</div>';
    document.body.appendChild(sw);
    sw.addEventListener('click',function(e){ if(e.target===sw) close(); });
    var q=sw.querySelector('#schq');
    q.addEventListener('input',function(){ render(q.value); });
    q.addEventListener('keydown',function(e){
      if(e.key==='Escape'){ e.preventDefault(); close(); }
      else if(e.key==='ArrowDown'){ e.preventDefault(); move(1); }
      else if(e.key==='ArrowUp'){ e.preventDefault(); move(-1); }
      else if(e.key==='Enter'){
        if(curIdx<0) curIdx=0;
        var it=curList[curIdx];
        if(it){ e.preventDefault(); location.href=prefix()+it.h; }
      }
    });
  }

  function loadIdx(){
    if(idxReady||idxLoading) return;
    idxLoading=true;
    var s=document.createElement('script');
    s.src=prefix()+'assets/search.js';
    s.onload=function(){ idxReady=!!(window.__IDX&&window.__IDX.length); idxLoading=false; paint(); };
    s.onerror=function(){ idxLoading=false; paint(); };
    document.head.appendChild(s);
  }

  function paint(){
    var box=sw.querySelector('#schl');
    if(!idxReady){ box.innerHTML='<div class="semp">搜索索引没有加载成功（同目录下的 <b>assets/search.js</b> 找不到）。<br>整站页面照常可读，只是这个入口用不了。</div>'; return; }
    render(sw.querySelector('#schq').value);
  }

  /* 排序：完全相同 > 以查询开头 > 包含。同分按标题长度，短的更可能是实体名。 */
  function render(raw){
    var box=sw.querySelector('#schl');
    var k=String(raw||'').trim().toLowerCase();
    if(!idxReady){ paint(); return; }
    if(!k){ box.innerHTML='<div class="semp">随便输点什么：赛事简称（电赛、蓝桥）、学校名、或者页面里的小节标题。</div>'; curList=[]; curIdx=-1; return; }
    var hits=[];
    for(var i=0;i<window.__IDX.length;i++){
      var it=window.__IDX[i], t=it.t.toLowerCase(), p=t.indexOf(k);
      if(p<0) continue;
      hits.push({it:it, sc:(t===k?0:p===0?1:2)*100+t.length});
    }
    hits.sort(function(a,b){ return a.sc-b.sc; });
    /* 分组要连着排。纯按分数排会出现「工具 / 赛事 / 工具」这种重复小标题，
       看着像渲染坏了。改成两级：先按「该组最好那一条的分数」给组排序，
       组内再按分数排——最相关的那一类整体排在前面，同类不拆开。 */
    var gBest={};
    for(var gi=0;gi<hits.length;gi++){
      var gg=hits[gi].it.g;
      if(!(gg in gBest)||hits[gi].sc<gBest[gg]) gBest[gg]=hits[gi].sc;
    }
    hits.sort(function(a,b){
      var ga=gBest[a.it.g], gb=gBest[b.it.g];
      if(ga!==gb) return ga-gb;
      if(a.it.g!==b.it.g) return a.it.g<b.it.g?-1:1;
      return a.sc-b.sc;
    });
    curList=hits.slice(0,40).map(function(x){ return x.it; });
    curIdx=-1;
    if(!hits.length){
      box.innerHTML='<div class="semp">没有匹配「'+escHtml(raw)+'」。<br>索引只收标题级文本（页面标题、小节名、赛事与学校的名字），<b>正文段落不在其中</b>——所以「四天三夜」这类正文里的说法搜不到，它在正文里，请在本页用浏览器自带的查找（Ctrl+F）。</div>';
      return;
    }
    /* 结果用 DOM 拼，不用字符串拼链接属性：verify_site 会把源码里任何
       带引号的链接字面量当成真链接去查文件，拼出来的模板串会被判成断链。
       首页的搜索早就踩过一次，这里沿用同一套写法。 */
    box.innerHTML='';
    var frag=document.createDocumentFragment();
    var lastG=null, P=prefix();
    for(var j=0;j<curList.length;j++){
      var e=curList[j];
      if(e.g!==lastG){
        var gh=document.createElement('div');
        gh.className='sgrp'; gh.textContent=GRP[e.g]||'页面';
        frag.appendChild(gh); lastG=e.g;
      }
      var a=document.createElement('a');
      a.className='sres';
      a.setAttribute('href',P+e.h);
      var st=document.createElement('span'); st.className='st'; st.textContent=e.t;
      var sh=document.createElement('span'); sh.className='sh'; sh.textContent=e.h;
      a.appendChild(st); a.appendChild(sh);
      frag.appendChild(a);
    }
    if(hits.length>curList.length){
      var more=document.createElement('div');
      more.className='semp';
      more.textContent='另有 '+(hits.length-curList.length)+' 条更弱的结果未显示，把词打长一点。';
      frag.appendChild(more);
    }
    box.appendChild(frag);
    box.scrollTop=0;
  }

  function move(d){
    if(!curList.length) return;
    curIdx=(curIdx+d+curList.length)%curList.length;
    var rows=sw.querySelectorAll('.sres');
    for(var i=0;i<rows.length;i++) rows[i].classList.toggle('on',i===curIdx);
    if(rows[curIdx]&&rows[curIdx].scrollIntoView) rows[curIdx].scrollIntoView({block:'nearest'});
  }

  function escHtml(s){ return String(s==null?'':s).replace(/[&<>"]/g,function(c){ return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]; }); }

  function open(){
    var q=document.getElementById('q');
    if(q&&q.focus){ q.focus(); q.select&&q.select(); return; }  /* 首页用行内搜索 */
    lastFocus=document.activeElement;
    if(!sw) build();
    sw.classList.add('on');
    document.body.style.overflow='hidden';
    loadIdx();
    var box=sw.querySelector('#schq');
    box.value=''; render('');
    setTimeout(function(){ box.focus(); },0);
  }
  function close(){
    if(!sw) return;
    sw.classList.remove('on');
    document.body.style.overflow='';
    if(lastFocus&&lastFocus.focus) lastFocus.focus();
  }

  /* 触发点一：副航右端一枚按钮（每页都有，不依赖滚动） */
  (function(){
    var sub=document.querySelector('.subnav');
    if(!sub) return;
    sb=document.createElement('button');
    sb.type='button'; sb.className='sbtn'; sb.id='sbtn';
    sb.innerHTML='搜索<kbd>/</kbd>';
    sb.setAttribute('aria-label','全站搜索（快捷键 / 或 Ctrl+K）');
    sb.addEventListener('click',open);
    sub.appendChild(sb);
  })();

  /* 触发点二：键盘。/ 与 Ctrl/Cmd+K 都要能在任何位置唤起；
     正在输入框里打字时不劫持 /（那会让人打不出斜杠）。 */
  document.addEventListener('keydown',function(e){
    var tag=(document.activeElement&&document.activeElement.tagName)||'';
    var typing=/^(INPUT|TEXTAREA|SELECT)$/.test(tag);
    if((e.key==='/'&&!typing)||((e.key==='k'||e.key==='K')&&(e.metaKey||e.ctrlKey))){
      var q=document.getElementById('q');
      if(q&&q.focus){ e.preventDefault(); q.focus(); q.select&&q.select(); return; }
      e.preventDefault(); open();
    }
  });
})();

/* ---------- 当前位置：长页滚到第几节 ----------
 * 首页近 7000px、方法页更长。滚到一半时导航只说明「你在首页」，不说明「你在第几节」。
 * 这里取最后一个越过导航下沿的 h2，把「编号 + 标题」填进导航右端。
 * 编号与标题分开取：h2 里是 <span class="n">01</span>标题，直接 textContent 会粘成「01标题」。 */
(function(){
  var el=document.getElementById('secnow');
  if(!el) return;
  /* 有章节跳转条的页面上，它俩在同一屏里说同一件事：跳转条已经把当前节填成蓝底了，
     再在导航右下角浮一个同名的标签，读者会以为那是正文的一部分。留一个就够。 */
  if(document.querySelector('.toc')){ el.parentNode.removeChild(el); return; }
  var hs=[].slice.call(document.querySelectorAll('h2'));
  if(!hs.length) return;
  var last=null;
  var tick=function(){
    var cur=null, i;
    for(i=0;i<hs.length;i++){ if(hs[i].getBoundingClientRect().top<=70) cur=hs[i]; }
    var t='';
    if(cur){
      var n=cur.querySelector('.n');
      t = n ? (n.textContent.trim()+' '+cur.textContent.replace(n.textContent,'')).replace(/s+/g,' ').trim()
            : cur.textContent.replace(/s+/g,' ').trim();
    }
    if(t!==last){
      last=t;
      el.textContent=t;
      el.classList.toggle('on', !!t);
    }
  };
  var raf=null;
  window.addEventListener('scroll',function(){
    if(raf) return;
    raf=requestAnimationFrame(function(){ raf=null; tick(); });
  },{passive:true});
  window.addEventListener('resize',tick,{passive:true});
  tick();
})();

/* 章节胶囊溢出时才加右边渐隐。
   7 个胶囊在 936px 里放不下，改成单行横滑后，右端会被硬切一刀，
   看上去像「内容没了」而不是「还能往右划」。渐隐只在真的溢出时出现——
   否则首页那种 5 个胶囊放得下的页面，最右边那颗会被无缘无故削掉一角。 */
(function(){
  var list=document.querySelectorAll('.toc');
  if(!list.length) return;
  function mark(){
    for(var i=0;i<list.length;i++){
      var t=list[i];
      t.classList.toggle('is-scroll', t.scrollWidth - t.clientWidth > 2);
    }
  }
  mark();
  window.addEventListener('resize',mark,{passive:true});
})();
