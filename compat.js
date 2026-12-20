(function(){
 const root=document.documentElement, stack=[];
 if(!CSS.supports('height','100dvh')||!CSS.supports('width','1cqw')||!CSS.supports('aspect-ratio','1')){
  function size(){
   const w=Math.min(innerWidth*.91,(innerHeight-116)*.82);
   root.style.setProperty('--cw',w/100+'px');
   root.style.setProperty('--screen',innerHeight+'px');
   for(const x of document.querySelectorAll('.binding,#reopen')){
    x.style.width=w+'px';x.style.height=w/.662162+'px';
   }
  }
  size();window.addEventListener('resize',size)
 }
 for(const d of document.querySelectorAll('dialog')){
  if(typeof d.showModal==='function')continue;
  let prev;
  d.setAttribute('data-fallback','');d.setAttribute('role','dialog');d.tabIndex=-1;
  Object.defineProperty(d,'open',{get(){return this.hasAttribute('open')}});
  d.showModal=function(){
   if(this.open)return;
   prev=document.activeElement;stack.push(this);
   this.style.zIndex=10000+stack.length;this.setAttribute('aria-modal','true');this.setAttribute('open','');
   (this.querySelector('button:not([disabled])')||this).focus()
  };
  d.close=function(){
   if(!this.open)return;
   stack.splice(stack.indexOf(this),1);this.removeAttribute('open');this.removeAttribute('aria-modal');
   if(prev&&prev.isConnected)prev.focus();
   this.dispatchEvent(new Event('close'))
  }
 }
 document.addEventListener('keydown',function(e){
  const d=stack[stack.length-1];if(!d)return;
  if(e.key==='Escape'){
   e.preventDefault();const ev=new Event('cancel',{cancelable:true});
   if(d.dispatchEvent(ev))d.close()
  }
  if(e.key==='Tab'){
   const a=[...d.querySelectorAll('button,a[href],select,input,[tabindex="0"]')].filter(x=>x.offsetWidth&&!x.disabled);
   const i=a.indexOf(document.activeElement);
   if(a.length&&(i<0||i===(e.shiftKey?0:a.length-1))){e.preventDefault();a[e.shiftKey?a.length-1:0].focus()}
  }
 });
})();
