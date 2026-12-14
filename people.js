// Both the home links and the Team buttons show details on hover or keyboard focus.
(() => {
  'use strict';
  let active=null;
  function reveal(card) {
    if(active===card)return;
    if(active) {
      active.classList.remove('is-open');
      active.classList.toggle('dismissed',active.matches(':hover'));
      active.querySelector('button')?.setAttribute('aria-expanded','false');
    }
    active=card;
    if(active) {
      active.classList.add('is-open');
      active.querySelector('button')?.setAttribute('aria-expanded','true');
    }
  }
  for(const card of document.querySelectorAll('.person')) {
    const button=card.querySelector('button');
    const control=button || card;
    const close=()=>{if(active===card)reveal(null);};
    const toggle=()=>reveal(active===card ? null : card);
    card.addEventListener('pointerenter',e=>{
      card.classList.toggle('touch',e.pointerType==='touch');
      if(e.pointerType!=='touch')reveal(card);
    });
    card.addEventListener('pointerleave',e=>{
      if(e.pointerType!=='touch')close();
      card.classList.remove('dismissed');
    });
    control.addEventListener('focus',()=>{
      if(!control.matches(':focus-visible'))return;
      card.scrollIntoView({block:'nearest'});
      reveal(card);
    });
    control.addEventListener('blur',close);
    if(button) {
      card.addEventListener('pointerup',e=>{if(e.pointerType==='touch')toggle();});
      button.addEventListener('click',e=>{if(e.detail===0)toggle();});
    } else {
      // On touch, preview first and follow the faculty link on the next tap.
      card.addEventListener('click',e=>{
        if(e.detail && card.classList.contains('touch') && active!==card) {
          e.preventDefault();
          reveal(card);
        }
      });
    }
  }
  document.addEventListener('pointerdown',e=>{if(active&&!active.contains(e.target))reveal(null);});
  document.addEventListener('keydown',e=>{if(e.key==='Escape')reveal(null);});
})();
