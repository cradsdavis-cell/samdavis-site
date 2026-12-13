/* range.js: the range (the proof slides) on the home page and the Projects page.
   Styles in range.css. Load it after ScrollCraft.mount(); it reads the section's --sc-p. */
/* ---------------------------------------------------------------------------
   THE RANGE. Eight photographs as a deck of full-screen prints. The top print
   fills the screen with its words on it, and the photograph drifts in a little
   while they are read; then the scroll slides it off to the right with a turn,
   words and all, its bone border showing, and the next print rises off the
   pile underneath until it fills the screen. Scroll drives all of it, so it runs at the
   reader's pace and reverses on the way back up. */
(function(){
  var sec=document.getElementById('range'), stage=sec.querySelector('.rstage'), RM=sec.classList.contains('rm');
  var rail=[].slice.call(sec.querySelectorAll('.rail b'));
  var F=[].slice.call(sec.querySelectorAll('.rf')).map(function(el){
    function pair(a,d){var v=(el.getAttribute(a)||'').split(' ').map(parseFloat);return v.length===2&&!isNaN(v[0])?v:d}
    return {el:el, cam:el.querySelector('.cam'), img:el.querySelector('.cam img'), cap:el.querySelector('.rcopy'),
      txt:el.querySelector('.txt'), iw:+el.getAttribute('data-iw'), ih:+el.getAttribute('data-ih'), earth:el.hasAttribute('data-earth'),
      ax:parseFloat(el.getAttribute('data-ax')||0.5), ay:parseFloat(el.getAttribute('data-ay')||0.5), plume:pair('data-plume',null),
      cropX:el.hasAttribute('data-crop-x')?parseFloat(el.getAttribute('data-crop-x')):0.5, canvas:el.querySelector('canvas')};
  });
  var PL=F.filter(function(f){return f.plume})[0], PI=F.indexOf(PL);   // the print with the boat's plume
  var N=F.length, U=1.15, HOLD=0.62, LAST=0.75, DEPTH=3.6, TRAVEL=(N-1)*U+LAST;
  // how each print lies in the pile when it is not on top: its tilt (degrees) and offset (share of the screen)
  var ROT=[-2.6,2.1,-1.6,2.8,-2.2,1.7,-2.9,1.4], JX=[.010,-.012,.013,-.008,.011,-.013,.008,-.010], JY=[.012,.016,-.010,.014,.013,-.011,.015,.010];
  var W=0,H=0,dpr=1;

  function layout(){
    dpr=Math.min(2,window.devicePixelRatio||1);
    W=stage.clientWidth; H=stage.clientHeight;
    F.forEach(function(f){
      var w=RM?f.el.clientWidth:W, h=RM?f.el.clientHeight:H, L; f.w=w; f.h=h;
      if(f.earth){ var D=w>=h?h:Math.min(w*1.18,h*0.78); L={l:w>=h?w-D*0.947:(w-D)/2, t:w>=h?0:h*0.06, dw:D, dh:D}; }
      else{ var k=Math.max(w/f.iw,h/f.ih), dw=f.iw*k, dh=f.ih*k;
        // portrait shows a narrow slice: centre it on the subject (data-crop-x)
        L={l:w<h?Math.min(0,Math.max(w-dw,w/2-f.cropX*dw)):(w-dw)*f.ax, t:(h-dh)*f.ay, dw:dw, dh:dh}; }
      f.L=L; var st=f.img.style; st.left=L.l+'px'; st.top=L.t+'px'; st.width=L.dw+'px'; st.height=L.dh+'px';
      st.transformOrigin=(w/2-L.l)+'px '+(h/2-L.t)+'px';                // drift about the screen's centre, like the overlays
      if(f.canvas){ f.canvas.width=Math.round(w*dpr); f.canvas.height=Math.round(h*dpr); f.canvas.style.transformOrigin='50% 50%'; }
    });
  }

  /* --- motion inside two prints: FLEX's orbit, and the plume off the boat --- */
  function drawOrbit(f,ms){
    var x=f.canvas.getContext('2d'), L=f.L, cx=L.l+0.503*L.dw, cy=L.t+0.4996*L.dh, R=0.4096*L.dw, a=R*1.13, b=a*0.5, rot=0.12, T=8000;
    function pt(t){var ex=b*Math.cos(t), ey=-a*Math.sin(t);return {x:cx+ex*Math.cos(rot)-ey*Math.sin(rot), y:cy+ex*Math.sin(rot)+ey*Math.cos(rot), front:Math.cos(t)<0};}
    function hid(p){return !p.front&&Math.hypot(p.x-cx,p.y-cy)<R;}
    x.setTransform(dpr,0,0,dpr,0,0); x.clearRect(0,0,f.w,f.h);
    for(var i=0;i<360;i++){var p0=pt(i/360*6.2832), p1=pt((i+1)/360*6.2832); if(hid(p0)) continue;
      x.strokeStyle=p0.front?'rgba(255,255,255,.42)':'rgba(255,255,255,.16)'; x.lineWidth=p0.front?1.3:1;
      x.beginPath(); x.moveTo(p0.x,p0.y); x.lineTo(p1.x,p1.y); x.stroke();}
    var t=(RM?1.15:(0.55+(ms%T)/T))*6.2832;
    for(var k=0;k<110;k++){var p=pt(t-k*0.01); if(hid(p)) continue;
      x.fillStyle='rgba(255,214,150,'+(0.7*(1-k/110))+')'; x.beginPath(); x.arc(p.x,p.y,2.6*(1-k/140),0,7); x.fill();}
    var s=pt(t); if(!hid(s)){x.save(); x.shadowColor='rgba(255,190,110,.95)'; x.shadowBlur=26; x.fillStyle='#FFE2B8'; x.beginPath(); x.arc(s.x,s.y,5,0,7); x.fill(); x.restore();}
  }
  var P=[], plast=0;
  function gauss(){var u=0,v=0;while(!u)u=Math.random();while(!v)v=Math.random();return Math.sqrt(-2*Math.log(u))*Math.cos(6.2832*v);}
  function drawPlume(f,now,emit){
    var x=f.canvas.getContext('2d'), L=f.L, sc=L.dw/1440, bx=L.l+f.plume[0]*L.dw, by=L.t+f.plume[1]*L.dh;
    var wx=-0.72, wy=-0.69, px=-wy, py=wx, U2=46*sc, life=7.5;
    var dt=Math.max(0,Math.min(.05,(now-plast)/1000)); plast=now;
    if(emit&&P.length===0) for(var m0=0;m0<1400;m0++) P.push({age:Math.random()*life,g:gauss(),h:gauss()*0.35,sz:0.6+Math.random()*0.8});
    if(emit) for(var n=0;n<14;n++) P.push({age:0,g:gauss(),h:gauss()*0.35,sz:0.6+Math.random()*0.8});
    x.setTransform(dpr,0,0,dpr,0,0); x.clearRect(0,0,f.w,f.h); x.globalCompositeOperation='lighter';
    for(var i=P.length-1;i>=0;i--){var q=P[i]; q.age+=dt; if(q.age>life){P.splice(i,1);continue;}
      var d=U2*q.age/sc, sig=(3+0.42*Math.pow(d,1.08))*sc, wob=Math.sin(q.age*1.7+q.g*3)*sig*0.08; d*=sc;
      var X=bx+wx*d+px*(q.g*sig+wob), Y=by+wy*d+py*(q.g*sig+wob)+q.h*sig*0.3;
      var fr=q.age/life, al=0.2*(1-fr*0.85)*(fr<0.05?fr/0.05:1), r=(2.5+17*fr)*q.sz*sc;
      var gr=x.createRadialGradient(X,Y,0,X,Y,r); gr.addColorStop(0,'rgba(235,248,255,'+al+')'); gr.addColorStop(1,'rgba(235,248,255,0)');
      x.fillStyle=gr; x.beginPath(); x.arc(X,Y,r,0,7); x.fill();}
    x.globalCompositeOperation='source-over';
    x.fillStyle='rgba(255,255,255,.95)'; x.beginPath(); x.ellipse(bx,by,5*sc+1,2.2*sc+.5,-0.75,0,7); x.fill();
    x.strokeStyle='rgba(255,255,255,.35)'; x.lineWidth=1; x.beginPath(); x.moveTo(bx+5*sc,by+5*sc); x.lineTo(bx+26*sc,by+24*sc); x.stroke();
  }

  function clamp(v){return v<0?0:v>1?1:v}
  function smooth(v){v=clamp(v);return v*v*v*(v*(v*6-15)+10)}
  function win(v,a,b){return clamp((v-a)/(b-a))}

  /* one print, words and all, at depth d in the pile (0 = on top and full screen, below 0 = sliding off); hold drifts the photograph in */
  function place(f,i,d,hold){
    var tx, ty, r, sc, br=1, op=1;
    if(d<0){ var e=smooth(-d), rad; r=10*e; rad=r*Math.PI/180;
      tx=e*(W/2+(W*Math.cos(rad)+H*Math.sin(rad))/2+40); ty=-0.06*H*e; sc=1-0.02*e; }
    else{ var m=Math.min(d,1), dd=Math.min(d,3); r=ROT[i]*m; tx=JX[i]*W*dd; ty=JY[i]*H*dd; sc=1-0.08*m-0.035*(dd-m); br=1-0.38*m-0.12*(dd-m); op=clamp(DEPTH-d); }
    var c=f.el.style;
    c.transform=d===0?'none':'translate('+tx.toFixed(1)+'px,'+ty.toFixed(1)+'px) rotate('+r.toFixed(2)+'deg) scale('+sc.toFixed(4)+')';
    c.filter=br<0.999?'brightness('+br.toFixed(3)+')':'none'; c.opacity=op.toFixed(3);
    var z='scale('+(1+0.035*smooth(hold)).toFixed(4)+')'; f.img.style.transform=z; if(f.canvas) f.canvas.style.transform=z;
  }

  layout(); addEventListener('resize',layout);

  if(RM){ // eight still photographs, each with its words; one still frame of each overlay
    F.forEach(function(f,i){f.el.classList.add('on'); place(f,i,0,0);});
    document.fonts&&document.fonts.ready.then(layout);
    setTimeout(function(){ drawOrbit(F[0],0); for(var j=0;j<2600;j++)P.push({age:Math.random()*7.5,g:gauss(),h:gauss()*.35,sz:.6+Math.random()*.8}); plast=performance.now(); drawPlume(PL,plast,false); },300);
    return;
  }

  var lastSig='';
  function tick(now){
    var p=parseFloat(sec.style.getPropertyValue('--sc-p'))||0, s=p*TRAVEL;
    var k=Math.min(N-1,Math.floor(s/U)), last=k===N-1, local=clamp(last?(s-(N-1)*U)/LAST:(s-k*U)/U);
    var h=last?local:clamp(local/HOLD), fl=last?0:win(local,HOLD,1), e=smooth(fl);
    for(var i=0;i<N;i++){
      var f=F[i], d=i<k?-1:(i===k?-fl:i-k-e), vis=i>=k&&d<DEPTH&&!(i===k&&fl>=1);
      if(f.el.classList.contains('on')!==vis) f.el.classList.toggle('on',vis);
      f.el.style.zIndex=N-i;
      if(vis) place(f,i,d,i===k?h:0);
    }
    // overlays: the orbit while FLEX is showing, the plume while its print is on or nearly on top
    if(F[0].el.classList.contains('on')) drawOrbit(F[0],now);
    if(PL.el.classList.contains('on')&&PI-k-e<0.5) drawPlume(PL,now,true); else plast=now;

    rail.forEach(function(b,i){var o=i===(fl>0.5?k+1:k); if(b.classList.contains('on')!==o) b.classList.toggle('on',o);});
    var sig=k+':'+h.toFixed(2)+':'+fl.toFixed(2);
    if(sig!==lastSig){ stage.setAttribute('data-sc-verify-state',sig); lastSig=sig; }
    requestAnimationFrame(tick);
  }
  document.fonts&&document.fonts.ready.then(layout);
  requestAnimationFrame(tick);
})();

/* ---------------------------------------------------------------------------
   The range's photographs (about 3.9 MB) load once the reader is within two
   screens of it, not on arrival. Native lazy loading can't do this here: the
   zoom scales the prints up, so the browser counts them as near the screen. */
(function(){
  var r=document.getElementById('range'); if(!r) return;
  var imgs=[].slice.call(r.querySelectorAll('img[data-src]'));
  function go(){imgs.forEach(function(i){i.src=i.getAttribute('data-src');i.removeAttribute('data-src');});}
  if(!('IntersectionObserver' in window)){go();return;}
  var io=new IntersectionObserver(function(es){if(es.some(function(e){return e.isIntersecting;})){go();io.disconnect();}},{rootMargin:'200% 0px 200% 0px'});
  io.observe(r);
})();
