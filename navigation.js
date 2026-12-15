(function () {
  'use strict';
  const $=s=>document.querySelector(s);
  const header=$('header'), toggle=$('.toggle');
  if(document.body.dataset.page==='news' && ['#alphagenome-2','#media'].includes(location.hash)){
    location.replace('media.html'+location.search+location.hash);
  }
  if(document.documentElement.dataset.edition==='lab'){
    // Darken the green while preserving the source logo's blue and white.
    header.insertAdjacentHTML('beforebegin',
      '<svg aria-hidden="true" width="0" height="0" style="position:absolute"><defs>'+
      '<filter id="lab-ink" color-interpolation-filters="sRGB">'+
      '<feColorMatrix values="1 -.14 .081 0 0   0 .80 .115 0 0   0 -.016 1.009 0 0   0 0 0 1 0"/>'+
      '</filter></defs></svg>');
  }
  const compact=matchMedia('(max-width:1050px)');
  let lastScroll=0, foldPoint=0;

  function menu(open) {
    toggle.setAttribute('aria-expanded',String(open));
    const label=open?'Close menu':'Open menu';
    toggle.setAttribute('aria-label',document.documentElement.lang==='zh-CN'?window.cbioZh[label]:label);
    header.classList.toggle('open',open);
    if (open) $('#menu a').focus({preventScroll:true});
  }
  document.addEventListener('cbio-language',()=>menu(header.classList.contains('open')));
  header.querySelector('.language')?.addEventListener('focusin',()=>{
    if(header.classList.contains('open'))menu(false);
  });
  toggle.addEventListener('click',()=>menu(!header.classList.contains('open')));
  document.addEventListener('click',e=>{if(!header.contains(e.target)||e.target.closest('a'))menu(false);});
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape' && header.classList.contains('open')) {menu(false);toggle.focus();}
  });
  header.addEventListener('focusout',e=>{if(!header.contains(e.relatedTarget))menu(false);});
  compact.addEventListener('change',()=>menu(false));

  window.updateHeader=function(scroll,height,light) {
    if(scroll<36 || scroll<foldPoint-28) {
      header.classList.remove('folded');foldPoint=scroll;
    } else if(scroll>lastScroll) {
      if(scroll>height*.18) header.classList.add('folded');
      foldPoint=scroll;
    }
    header.classList.toggle('pale',light);
    lastScroll=scroll;
  };
})();
