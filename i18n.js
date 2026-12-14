// Keep links, focus, paper filters and model state intact while changing language.
(() => {
  'use strict';
  const table=window.cbioZh;
  const switcher=document.querySelector('.language');
  const trigger=switcher.querySelector('.language-trigger');
  const popup=switcher.querySelector('.language-menu');
  const choices=Array.from(popup.querySelectorAll('[data-lang]'));
  const key='cbio.language';
  const root=document.documentElement;
  const changes=[];
  const value=text=>Object.hasOwn(table,text.trim())?text.replace(text.trim(),table[text.trim()]):text;
  function scan(scope) {
    const walker=document.createTreeWalker(scope,NodeFilter.SHOW_TEXT);
    for(let node=walker.nextNode();node;node=walker.nextNode()){
      if(node.parentElement?.closest('script,style,svg,.language'))continue;
      const original=node.nodeValue,translated=value(original);
      if(original!==translated)changes.push(zh=>{node.nodeValue=zh?translated:original});
    }
    for(const element of scope.querySelectorAll('[aria-label],[alt],[title],meta[name=description]')){
      if(element.closest('.language,.toggle'))continue;
      for(const attr of ['aria-label','alt','title','content']){
        if(!element.hasAttribute(attr))continue;
        const original=element.getAttribute(attr),translated=value(original);
        if(original!==translated)changes.push(zh=>element.setAttribute(attr,zh?translated:original));
      }
    }
  }
  scan(document);
  const player=document.querySelector('#player');
  if(player)scan(player.content);
  const offline=location.protocol==='about:' && parent!==window;
  const url=new URL(offline?parent.location.href:location.href);
  const query=url.searchParams.get('lang');
  function stored(){
    try{return localStorage.getItem(key)}catch{return null}
  }
  window.publicationCount=count=>root.lang==='zh-CN'?count+' 篇论文':count+(count===1?' publication':' publications');
  function apply(lang){
    const zh=lang==='zh';
    root.lang=zh?'zh-CN':'en';
    for(const change of changes)change(zh);
    const language=zh?'中文':'English';
    trigger.querySelector('span').textContent=language;
    trigger.setAttribute('aria-label',zh?'语言：中文':'Language: English');
    popup.setAttribute('aria-label',zh?'语言':'Language');
    for(const choice of choices)choice.setAttribute('aria-checked',String(choice.dataset.lang===lang));
    const status=document.querySelector('.readout[data-count]');
    if(status)status.textContent=window.publicationCount(Number(status.dataset.count));
    const frame=document.querySelector('.video-frame iframe');
    if(frame&&player)frame.title=player.content.querySelector('iframe').title;
    if(offline){
      parent.cbioLanguage=lang;
      parent.document.title=document.title;
      parent.document.documentElement.lang=root.lang;
      if(window.frameElement)window.frameElement.title=document.title;
    }
    try{localStorage.setItem(key,lang)}catch{}
    document.dispatchEvent(new Event('cbio-language'));
  }
  apply((offline&&parent.cbioLanguage)||(['zh','en'].includes(query)?query:stored())||'en');
  function openMenu(item){
    popup.hidden=false;
    trigger.setAttribute('aria-expanded','true');
    item.focus({preventScroll:true});
  }
  function closeMenu(restoreFocus=false){
    if(popup.hidden)return;
    popup.hidden=true;
    trigger.setAttribute('aria-expanded','false');
    if(restoreFocus)trigger.focus({preventScroll:true});
  }
  trigger.addEventListener('click',()=>{
    if(popup.hidden)openMenu(popup.querySelector('[aria-checked=true]'));
    else closeMenu(true);
  });
  for(const choice of choices)choice.addEventListener('click',()=>{
    closeMenu(true);
    if(choice.getAttribute('aria-checked')==='true')return;
    // Keep the visible Faculty or Updates links clear of the fixed header
    // when translated paragraphs above them change height.
    const heading=Array.from(document.querySelectorAll('.section-heading')).find(el=>{
      const {top,bottom}=el.getBoundingClientRect();
      return bottom>0 && top<innerHeight;
    });
    const top=heading?.getBoundingClientRect().top;
    apply(choice.dataset.lang);
    if(heading)window.scrollBy(0,heading.getBoundingClientRect().top-top);
    if(!offline&&query){
      const next=new URL(location.href);
      next.searchParams.set('lang',choice.dataset.lang);
      history.replaceState(history.state,'',next);
    }
  });
  switcher.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&!popup.hidden){
      event.preventDefault();
      closeMenu(true);
      return;
    }
    const index=choices.indexOf(document.activeElement);
    const last=choices.length-1;
    let next;
    switch(event.key){
      case 'ArrowDown': next=index===last?0:index+1;break;
      case 'ArrowUp': next=index<=0?last:index-1;break;
      case 'Home': next=0;break;
      case 'End': next=last;break;
      default:return;
    }
    event.preventDefault();
    openMenu(choices[next]);
  });
  switcher.addEventListener('focusout',event=>{
    if(event.relatedTarget&&!switcher.contains(event.relatedTarget))closeMenu();
  });
  document.addEventListener('click',event=>{
    if(!switcher.contains(event.target))closeMenu();
  });
  window.addEventListener('scroll',()=>closeMenu(),{passive:true});
  window.addEventListener('pageshow',event=>{
    if(event.persisted&&stored())apply(stored());
  });
})();
