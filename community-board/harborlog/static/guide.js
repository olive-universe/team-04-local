document.documentElement.classList.add('js')
;

(()=>{
  const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const store={get(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch(_){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(_){}}};

  /* reveal */
  if(!reduce&&'IntersectionObserver' in window){
    const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:.08,rootMargin:'0px 0px -5% 0px'});
    $$('.rv').forEach(el=>io.observe(el));
  }else{$$('.rv').forEach(el=>el.classList.add('in'))}

  /* toc 하이라이트 */
  const links=$$('.toc a, .mtoc a'), secs=$$('main section');
  const mark=id=>links.forEach(a=>{const on=a.getAttribute('href')==='#'+id;a.classList.toggle('on',on);
    if(on&&a.closest('.mtoc')){const box=a.parentElement;box.scrollTo({left:a.offsetLeft-24,behavior:reduce?'auto':'smooth'})}});
  if('IntersectionObserver' in window){
    const so=new IntersectionObserver(es=>{es.forEach(e=>{if(e.isIntersecting)mark(e.target.id)})},{rootMargin:'-20% 0px -70% 0px'});
    secs.forEach(s=>so.observe(s));
  }

  /* 계산기 */
  const calcEls=$$('[data-calc]'), KEY='harborlog.guide.calc';
  const saved=store.get(KEY,null);
  if(saved)calcEls.forEach(el=>{if(saved[el.id]!=null)el.value=saved[el.id]});
  const num=el=>{const n=parseFloat(String(el.value).replace(/,/g,''));return isFinite(n)&&n>=0?n:0};
  const fmt=n=>Math.round(n).toLocaleString('ko-KR');
  const calc=()=>{
    const p=num($('#c-price')), y=num($('#c-store'))+num($('#c-fuel'))+num($('#c-ins'))+num($('#c-maint'));
    $('#r-year').textContent=fmt(y);$('#r-month').textContent=fmt(y/12);
    $('#r-first').textContent=fmt(p+y);$('#r-three').textContent=fmt(p+3*y);
    $('#r-ratio').textContent=p>0?fmt(y/p*100):'0';
    const o={};calcEls.forEach(el=>o[el.id]=el.value);store.set(KEY,o);
  };
  calcEls.forEach(el=>el.addEventListener('input',calc));calc();

  /* 점검 체크리스트 */
  const CK='harborlog.guide.checks', boxes=$$('input[data-k]');
  const done=new Set(store.get(CK,[]));
  boxes.forEach(b=>{b.checked=done.has(b.dataset.k);
    b.addEventListener('change',()=>{b.checked?done.add(b.dataset.k):done.delete(b.dataset.k);store.set(CK,[...done]);update()})});
  const update=()=>{
    const total=boxes.length, n=boxes.filter(b=>b.checked).length;
    $('#prog-txt').textContent=`${n} / ${total} 확인`;$('#prog-bar').style.width=(total?n/total*100:0)+'%';
    $$('ul[data-group]').forEach(ul=>{const g=ul.dataset.group,bs=[...ul.querySelectorAll('input')],c=bs.filter(b=>b.checked).length;
      const tag=$(`[data-cl="${g}"]`);if(tag)tag.textContent=`${c} / ${bs.length}`});
  };
  $('#prog-reset').addEventListener('click',()=>{if(!confirm('체크한 항목을 모두 지울까요?'))return;done.clear();boxes.forEach(b=>b.checked=false);store.set(CK,[]);update()});
  update();
})();
