/* Restless Optimism: the shared behaviour for the inner pages.
   The folio names the section you are in (tap it for the contents), and the
   Thursday letter sign-up posts to the same endpoint, with the same messages,
   as the live site. */
(function(){
  var nav=document.querySelector('.folio'); if(!nav) return;
  var btn=nav.querySelector('button'), list=nav.querySelector('ol'), ti=nav.querySelector('.ftitle');
  var secs=[].slice.call(document.querySelectorAll('[data-folio]')), cur='';
  var lastY=scrollY, down=false, narrow=matchMedia('(max-width:900px)'), tight=matchMedia('(max-width:1700px)'), foot=document.querySelector('.foot');
  function upd(){ var mid=innerHeight*0.5, pick=secs[0];
    for(var i=0;i<secs.length;i++) if(secs[i].getBoundingClientRect().top<=mid) pick=secs[i];
    var f=pick.getAttribute('data-folio'); if(f!==cur){cur=f; ti.textContent=f;}
    var y=scrollY; if(Math.abs(y-lastY)>6){down=y>lastY; lastY=y;}
    /* on a phone the pill sits over the text, so it steps aside while you read down and comes back when you scroll up;
       on a laptop it tucks down to its dot, which fits in the margin; and it leaves once the footer (the full menu) is on screen */
    var away=down&&list.hidden, atFoot=!!foot&&foot.getBoundingClientRect().top<innerHeight-60;
    var r=y<80||atFoot||(narrow.matches&&away); if(r!==nav.classList.contains('rest')){nav.classList.toggle('rest',r); if(r) close();}
    nav.classList.toggle('tuck',!narrow.matches&&tight.matches&&away); }
  addEventListener('scroll',function(){requestAnimationFrame(upd);},{passive:true}); addEventListener('resize',upd); upd();
  function close(){list.hidden=true;btn.setAttribute('aria-expanded','false');}
  btn.addEventListener('click',function(e){e.stopPropagation();var o=list.hidden;list.hidden=!o;btn.setAttribute('aria-expanded',String(o));});
  list.addEventListener('click',function(e){if(e.target.closest('a'))close();});
  document.addEventListener('click',function(e){if(!nav.contains(e.target))close();});
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&!list.hidden){close();btn.focus();}});
})();

(function(){
  var MSG={sent:'Nearly there. Check your inbox for a link to confirm.',invalid:'That email doesn’t look right. Give it another go?',
    slow:'Too many tries. Give it 15 minutes and try again.',error:'Something went wrong on our end. Email sam@restlessoptimism.com and we’ll add you by hand.'};
  [].forEach.call(document.querySelectorAll('.letterform'),function(form){
    var st=form.querySelector('.fstatus'), bt=form.querySelector('button');
    form.addEventListener('submit',function(e){
      e.preventDefault(); var email=form.email.value.trim();
      if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){st.textContent=MSG.invalid;return;}
      bt.disabled=true;
      fetch('/api/newsletter/subscribe',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({email:email,source:location.pathname,website:form.website.value})})
      .then(function(r){if(r.ok){form.reset();st.textContent=MSG.sent;return;}st.textContent=r.status===400?MSG.invalid:r.status===429?MSG.slow:MSG.error;})
      .catch(function(){st.textContent=MSG.error;}).then(function(){bt.disabled=false;});
    });
  });
})();

/* numbered steps: the line draws once it is on screen */
(function(){
  var s=document.querySelector('.steps'); if(!s) return;
  if(!('IntersectionObserver' in window)){s.classList.add('drawn');return;}
  var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){s.classList.add('drawn');io.disconnect();}});},{threshold:.35});
  io.observe(s);
})();
