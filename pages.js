(function () {
  'use strict';
  const $=q=>document.querySelector(q);
  const slug=document.body.dataset.page;
  const front=$('.front');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const canvas=$('.atmosphere');
  const ctx=canvas?.getContext('2d');
  const W=()=>front.clientWidth,H=()=>front.clientHeight;
  let x=.5,y=.5;
  const TAU=Math.PI*2;

  // Make print-like plates from a shared field of pixel samples. Square, round
  // and stacked renderings share the same topology at different scales.
  function plate(mode) {
    const {w,h,rgb}=window.photoSamples, data=atob(rgb);
    const cache=document.createElement('canvas');
    const paper=cache.getContext('2d');
    const dark=mode!=='print', width=1380, height=940;
    cache.width=width;cache.height=height;
    const blues=dark?['#157bcb','#2599e8','#62cdee','#baf5fe']:['#2460a7','#1b729d','#2485ae','#0b4d89'];
    const greens=dark?['#138c97','#33b692','#57e899','#c4fcd8']:['#2a8589','#2e9d83','#268e49','#138273'];
    const delta=mode==='print'?9:mode==='field'?6:11;
    const k=mode==='print' ? .82:mode==='field' ? .48:.65;
    for(let row=0;row<height;row+=delta)for(let col=0;col<width;col+=delta) {
      const u=col/width-.5,v=row/height-.5;
      const index=3*(Math.floor(w*(.501+u*k))+w*Math.floor(h*(.451+v*k*1.1)));
      const r=data.charCodeAt(index),g=data.charCodeAt(index+1),b=data.charCodeAt(index+2);
      const power=Math.pow(Math.max(r,g,b)/255,.52);
      const a=(Math.sin(col*133.47+row*37.39)+1)*.5;
      const radius=delta*(.08+.46*power);
      if(radius<.09)continue;
      const green=g>b*.74&&g>r*.6;
      paper.fillStyle=(green?greens:blues)[Math.min(3,Math.floor(power*2.55+a*1.5))];
      paper.globalAlpha=(.15+.85*power)*(.8+a*.2);
      if(green) {
        paper.beginPath();
        paper.arc(col,row,radius,0,TAU);
        paper.fill();
      } else paper.fillRect(col-radius,row-radius,radius*2,radius*2);
    }
    return cache;
  }
  const slice=ctx && slug!=='media' && plate(slug==='publications'?'print':slug==='research'?'field':'halftone');

  // Layer phase-shifted traces into one continuous waveform, clear of the title.
  function waveform(w,h,time,dx,dy,phone) {
    const center=phone ? .43 : .51;
    const height=phone ? Math.min(h*.235,w*.32) : Math.min(h*.34,w*.21);
    const lines=phone ? 32 : 52;
    const ink=ctx.createLinearGradient(0,0,w,0);
    ink.addColorStop(0,phone?'#4293fd':'#246ad800');
    ink.addColorStop(.45,'#409dff');
    ink.addColorStop(.72,'#52e3ff');
    ink.addColorStop(1,'#8dffba');
    ctx.translate(dx,center*h+dy);
    ctx.strokeStyle=ink;
    ctx.lineWidth=phone ? .95 : 1.2;
    const swing=.32*Math.sin(time*.48),shift=.6*Math.cos(time*.34);
    const margin=Math.abs(dx)+4;
    for(let i=0;i<=lines;i++) {
      const offset=i/lines-.5;
      ctx.globalAlpha=.36+.5*Math.abs(offset);
      ctx.beginPath();
      for(let col=-margin;col<=w+margin;col+=4) {
        const u=phone ? .28+.65*col/w : col/w;
        const envelope=Math.exp(-12*(u-.79)**2);
        const phase=TAU*(u-.64)*2.16+swing;
        const a=Math.sin(phase+offset*3.2);
        const b=Math.sin(phase*1.6-offset*2+shift);
        ctx.lineTo(col,height*envelope*(.76*a+.31*b+.38*offset));
      }
      ctx.stroke();
    }
  }

  function size() {
    if(!ctx)return update();
    const w=W(),h=H();
    const ratio=Math.min(1.75,devicePixelRatio,Math.sqrt(2050000/(w*h)));
    canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
    ctx.setTransform(ratio,0,0,ratio,0,0);
    drawCover(0);
    update();
    wake();
  }
  function drawCover(time) {
    const w=W(),h=H(),phone=w/h<1.05;
    ctx.clearRect(0,0,w,h);
    const dx=(x-.5)*.048*w+Math.sin(.2*time)*9;
    const dy=(y-.5)*.06*h+Math.cos(.16*time)*7;
    ctx.save();
    if(slug==='publications') {
      const span=phone ? w*.87 : Math.min(w*.46,h*.99);
      ctx.translate(w*(phone ? .59:.79)+dx,h*(phone ? .4:.51)+dy);
      ctx.rotate(-.09+Math.sin(time*.12)*.022);
      ctx.transform(.85,.42,-.79,.43,0,0);
      for(let i=1;i>=-1;i--){
        ctx.save();
        ctx.translate(i*span*.119,i*span*.125);
        ctx.beginPath();
        ctx.roundRect(-span*.45,-span*.34,.9*span,.68*span,12);
        ctx.fillStyle='rgba(235,251,247,.67)';
        ctx.strokeStyle='rgba(15,110,137,.56)';
        ctx.lineWidth=1.1;
        ctx.fill();ctx.stroke();ctx.clip();
        ctx.globalAlpha=.95;
        ctx.drawImage(slice,-span*(.5+.045*i),-span*.42,span,span*.82);
        ctx.restore();
      }
    } else if(slug==='research' || slug==='media-talk') {
      ctx.translate(w*(phone ? .56:.7)+dx,h*.49+dy);
      ctx.rotate(-.4+Math.sin(.1*time)*.03);
      const side=Math.max(h*1.88,w*1.19);
      ctx.globalAlpha=slug==='media-talk' ? .32:.96;
      ctx.drawImage(slice,-side*.5,-side*.34,side,side*.68);
    } else if(slug==='media') {
      waveform(w,h,time,dx,dy,phone);
    } else if(slug==='news') {
      // The incomplete rings of the lab mark become a moving field of view.
      const span=phone ? Math.min(w*.88,h*.73) : Math.min(w*.57,h*1.06);
      ctx.translate(w*(phone ? .69:.78)+dx,h*(phone ? .36:.48)+dy);
      ctx.rotate(Math.sin(time*.23)*.046+.57);
      ctx.save();
      ctx.beginPath();ctx.arc(0,0,span*.461,0,TAU);ctx.clip();
      ctx.drawImage(slice,-span*.73,-span*.5,span*1.46,span);
      ctx.restore();
      for(let j=0;j<3;j++) {
        const phase=TAU*j/3+.04*time;
        ctx.beginPath();
        ctx.arc(span*.026*Math.cos(phase),span*.026*Math.sin(phase),span*.482,phase,phase+2.63);
        ctx.strokeStyle=['#98f6c7ba','#68beebc7','#effffcb3'][j];
        ctx.lineWidth=j===1?2.2:1.3;
        ctx.stroke();
      }
    }
    ctx.restore();
  }
  const cellCanvas=$('.neighborhood');
  const labs=cellCanvas && window.createField(cellCanvas,true);
  let coverVisible=false,cellsVisible=false,tick=0,last=0,px=.5,py=.5;
  function paint(t) {
    tick=0;
    if(document.hidden||(!coverVisible&&!cellsVisible))return;
    if(!reduce.matches) tick=requestAnimationFrame(paint);
    if(!reduce.matches && t-last<48)return;
    last=t;
    x+=.13*(px-x);y+=.13*(py-y);
    const time=reduce.matches?0:t/1000;
    if(coverVisible)drawCover(time);
    if(cellsVisible)labs({time,progress:.61,x,y,reduced:reduce.matches});
  }
  function wake() {if(!tick)tick=requestAnimationFrame(paint);}
  const observer=new IntersectionObserver(entries=>{
    for (const entry of entries) {
      if(entry.target===front)coverVisible=entry.isIntersecting;
      if(entry.target===cellCanvas)cellsVisible=entry.isIntersecting;
    }
    wake();
  });
  if(ctx) {
    observer.observe(front);
    if(cellCanvas)observer.observe(cellCanvas);
    document.addEventListener('visibilitychange',wake);
    reduce.addEventListener('change',wake);
    window.addEventListener('pointermove',e=>{
      if(!reduce.matches){px=e.clientX/innerWidth;py=e.clientY/innerHeight;}
    },{passive:true});
  }

  function update() {
    const bottom=front.getBoundingClientRect().bottom;
    const past=bottom<65;
    const light=front.classList.contains('light') || (past && (slug!=='team' || $('.team-statement').getBoundingClientRect().bottom<65));
    window.updateHeader(Math.max(0,scrollY),innerHeight,light);
    $('header').classList.toggle('past-cover',past);
  }
  new ResizeObserver(size).observe(front);
  window.addEventListener('scroll',update,{passive:true});
  size();

  const filters=$('.paper-filters');
  if(filters) filters.addEventListener('click',event=>{
    const button=event.target.closest('button');
    if(!button)return;
    for(const item of filters.querySelectorAll('button'))item.setAttribute('aria-pressed',item===button);
    const type=button.dataset.filter;
    let count=0;
    for(const paper of document.querySelectorAll('.paper')) {
      paper.hidden=type!=='all' && paper.dataset.type!==type;
      if(!paper.hidden)count++;
    }
    $('.readout').dataset.count=count;
    $('.readout').textContent=window.publicationCount(count);
  });

  // Third-party playback starts only on request.
  const play=$('.movie button');
  if(play) play.addEventListener('click',()=>{
    const player=$('#player').content.cloneNode(true);
    const frame=player.querySelector('iframe');
    $('.video-frame').replaceChildren(player);
    frame.focus({preventScroll:true});
  });
})();
