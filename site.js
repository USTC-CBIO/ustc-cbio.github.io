(function () {
  'use strict';
  const $ = s => document.querySelector(s);
  const cbio = document.documentElement.dataset.edition==='lab';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const vertical = matchMedia('(max-width:760px)');
  const short = matchMedia('(max-height:579px)');
  const clamp = x => Math.max(0,Math.min(1,x));
  function smooth(a,b,x) {const f=clamp((x-a)/(b-a));return f*f*(3-2*f);}
  const hero=$('#top'), scene=$('.scene');
  const photo=$('#photo'), points=$('#points'), field=$('#field'), sunset=$('.sunset');
  const opening=$('.opening'), shade=$('.shade'), gauge=$('.gauge'), gaugeText=$('.gauge span');
  const needle=$('.gauge i'), mission=$('.mission');
  const science=$('#science'), pan=$('.pan'), specimen=$('.specimen'), sample=$('.specimen img');
  const left=$('.copy.left'), right=$('.copy.right');
  const intensity=cbio ? window.createIntensityMap($('.intensity'),window.photoSamples) : null;
  const cues=cbio ? [] : window.referenceCues.map(([start,end,line,style])=>{
    const p=document.createElement('p');
    p.innerHTML=line;p.className=style||'';
    $('.script').append(p);
    return {p,start,end};
  });
  if (!cbio) window.buildEnding($('#ending'));

  right.addEventListener('focusin',()=>{
    if(!reduced.matches && !short.matches) window.scrollTo(0,panStart+panTravel);
  });

  // The same 32 beats are distributed over a shorter scroll for the lab.
  let width,height,travel,panTravel,panStart;
  let x=.5,y=.5,tx=.5,ty=.5,push=0,pointerUntil=0;
  let frameId=0,dirty=true,previous=0;
  let portrait, micro, imageMode=false, imageMix=0;
  const switches=document.querySelectorAll('.view-modes button');
  for(const button of switches)button.addEventListener('click',()=>{
    imageMode=button.dataset.view==='image';
    for(const b of switches)b.setAttribute('aria-pressed',b===button);
    wake();
  });
  function wake() {
    dirty=true;
    if(!frameId) frameId=requestAnimationFrame(frame);
  }
  function measure() {
    width=scene.clientWidth;
    height=$('#mission').offsetHeight;
    travel=hero.offsetHeight-height;
    panStart=science.offsetTop;
    panTravel=science.offsetHeight-height;
    wake();
  }
  $('.discover').addEventListener('click',()=>{
    window.scrollTo({top:reduced.matches?travel:travel*5.4/32,behavior:reduced.matches?'instant':'smooth'});
  });
  window.addEventListener('resize',measure);
  reduced.addEventListener('change',measure);
  document.addEventListener('cbio-language',measure);
  new ResizeObserver(measure).observe(scene);
  window.addEventListener('pointermove',e=>{
    if(scrollY>=travel||reduced.matches||e.pointerType==='touch')return;
    tx=e.clientX/width;ty=e.clientY/height;
    pointerUntil=performance.now()+1400;
  },{passive:true});
  window.addEventListener('scroll',wake,{passive:true});
  document.addEventListener('visibilitychange',wake);
  function captions(v) {
    const alpha=1-smooth(.05,1.1,v);
    opening.style.opacity=alpha;
    opening.style.visibility=alpha>.01?'visible':'hidden';
    opening.style.transform='translateY('+((1-alpha)*14)+'px)';
    for(const {p,start,end} of cues) {
      const show=smooth(start,start+.55,v),hide=smooth(end-.49,end,v);
      p.style.opacity=show-hide;
      if(show>hide)p.style.transform='translateY('+((1-show-hide)*24)+'px)';
    }
    const at=clamp((v-6)/20);
    gauge.style.opacity=smooth(5.6,6.6,v)*(1-smooth(26,27.3,v));
    const label=v<12?'Cell':v<20?'Graph':'Prediction';
    gaugeText.textContent=cbio ? (document.documentElement.lang==='zh-CN'?window.cbioZh[label]:label) :
      (37-167*Math.pow(at,1.11)).toFixed(1)+'°C';
    needle.style.top=(at*99.5)+'%';
    sunset.style.opacity=smooth(27,28.3,v);
    shade.style.opacity=1-smooth(1,4,v)+smooth(29.7,31,v);
    mission.style.opacity=smooth(30.9,31.97,v);
  }
  function panorama(scroll) {
    const stacked=reduced.matches || short.matches;
    const p=stacked?0:clamp((scroll-panStart)/panTravel);
    const fixedCopy=vertical.matches&&!stacked;
    const microscope=cbio&&!stacked&&!vertical.matches;
    for (const side of [left,right]) {
      let opacity=1;
      if(fixedCopy) opacity=side===left ? 1-smooth(.23,.36,p) : smooth(.36,.49,p);
      if(microscope) opacity=side===left ? 1-smooth(.18,.35,p) : smooth(.65,.82,p);
      side.style.opacity=opacity;
      side.style.pointerEvents=opacity>.5?'auto':'none';
    }
    pan.style.transform=cbio||stacked||fixedCopy?'none':'translate3d('+(-50*p)+'%,0,0)';
    pan.style.setProperty('--cursor',(1+98*p)+'%');
    if(cbio) {
      pan.style.setProperty('--specimen-offset',(36-72*smooth(.18,.82,p))+'%');
      specimen.style.transform='scale('+(1+Math.sin(p*Math.PI)*.13)+')';
      const zoom=stacked?1.8:1+smooth(.1,.81,p)*.8;
      sample.style.transform='scale('+zoom+')';
      if(scroll+height>=panStart && scroll<=panStart+panTravel+height)intensity(p,zoom,stacked);
    } else sample.nextElementSibling.style.opacity=smooth(.34,.73,p);
  }
  function render(v,t) {
    const fade=smooth(3.76,4.8,v)*(1-smooth(29.88,31,v));
    if(fade<1) {
      if(!portrait) portrait=window.createPortrait(points,photo,cbio);
      const z=v<15?v:Math.max(.85,32-v)*1.67;
      const zoom=1+.115*z*z+.043*Math.pow(Math.max(0,z-1.5),3.7);
      const spread=smooth(3.36,4.76,z);
      const goal=imageMode ? 1-smooth(.9,3.5,v) : 0;
      imageMix=reduced.matches ? goal : imageMix+(goal-imageMix)*.21;
      portrait({width,height,time:t,x,y,push,zoom,spread,fade,imageMix});
    } else {
      photo.style.opacity=0;points.style.opacity=0;
    }
    const showField=v>1.2&&v<28.3;
    field.style.opacity=showField?smooth(1.2,2.95,v):0;
    if (showField) {
      if(!micro)micro=window.createField(field,cbio,{graph:cbio});
      micro({progress:clamp((v-4)/24),time:t,x,y,reduced:false});
    }
  }
  function frame(now) {
    frameId=0;
    if(document.hidden)return;
    const scroll=Math.max(0,window.scrollY);
    const v=reduced.matches?0:32*clamp(scroll/travel);
    const animated=!reduced.matches&&v<31.98;
    if(animated)frameId=requestAnimationFrame(frame);
    if(!dirty && now-previous<32)return;
    previous=now;
    if(dirty) {
      window.updateHeader(scroll,height,reduced.matches?scroll>height-78:v>31.27);
      captions(v);panorama(scroll);
      if(reduced.matches) mission.style.opacity=1;
      dirty=false;
    }
    x+=.14*(tx-x);y+=.14*(ty-y);push+=.12*((now<pointerUntil?1:0)-push);
    if(scroll<=travel+height)render(v,reduced.matches?0:now*.001);
  }
  measure();
})();
