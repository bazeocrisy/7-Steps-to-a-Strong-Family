'use strict';
/* Shared image layer. A mode is measured in physical screen pixels per source pixel. */
window.Optics=(()=>{
 const density=()=>Math.max(.01,window.devicePixelRatio||1)
 const fit=(width,height,W,H,mode,dpr=density())=>mode==='fit'?Math.min(width/W,height/H):Number(mode)/dpr
 const clamp=n=>Math.max(0,Math.min(1,n))
 const srcset=row=>row.display.map(d=>d.src+' '+d.width+'w').join(', ')
 function preview(img,rec,width) {
  img.width=rec.native[0];img.height=rec.native[1];img.decoding='async';if(img.fetchPriority!=='low')img.fetchPriority='high'
  img.sizes=Math.max(1,Math.ceil(width))+'px'
  // If a remote responsive image fails, retain the approved local display
  // asset. The full-resolution master remains available through explicit zoom.
  const fallback=rec.display.filter(d=>!/^https?:\/\//i.test(d.src)).sort((a,b)=>b.width-a.width)[0]
  img.onerror=()=>{
   img.removeAttribute('srcset')
   const fail=()=>{img.onerror=null;img.alt='Image unavailable. Open to retry. '+img.alt}
   if(fallback&&img.currentSrc!==new URL(fallback.src,document.baseURI).href){
    img.onerror=fail;img.src=fallback.src
   }else fail()
  }
  img.srcset=srcset(rec);img.src=rec.display.find(v=>v.width>=width)?.src||rec.display[rec.display.length-1].src
 }
 async function hash(bytes){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('')}
 async function verified(rec,signal){
  const response=await fetch(rec.src,{signal,cache:this?.retry?'reload':'default'})
  if(!response.ok)throw Error('Missing master')
  const bytes=await response.arrayBuffer()
  const digest=await hash(bytes)
  if(digest!==rec.sha256)throw Error('Unexpected master')
  const url=URL.createObjectURL(new Blob([bytes],{type:'image/png'}))
  try{const im=new Image();im.src=url;await im.decode()
   if(im.naturalWidth!==rec.width||im.naturalHeight!==rec.height||signal.aborted)throw Error('Wrong dimensions or cancelled')
   return {im,url}
  }catch(err){URL.revokeObjectURL(url);throw err}
 }
 class Frame {
  constructor(node,onchange=()=>{}){
   this.node=node;this.onchange=onchange;this.mode='fit';this.x=this.y=.5;this.seq=0
   node.addEventListener('scroll',()=>{if(this.ignore||!this.im)return;this.record()})
   node.addEventListener('pointerdown',e=>{
    if(e.pointerType!=='mouse'||e.button!==0)return
    e.preventDefault();node.setPointerCapture(e.pointerId);this.drag=[e.clientX+node.scrollLeft,e.clientY+node.scrollTop]
   })
   node.addEventListener('pointermove',e=>{if(this.drag&&node.hasPointerCapture(e.pointerId))node.scrollTo(this.drag[0]-e.clientX,this.drag[1]-e.clientY)})
   node.addEventListener('lostpointercapture',()=>this.drag=null)
   node.addEventListener('keydown',e=>{const d={ArrowLeft:[-65,0],ArrowRight:[65,0],ArrowUp:[0,-65],ArrowDown:[0,65]}[e.key];if(!d)return;e.preventDefault();node.scrollBy(...d)})
   this.ro=new ResizeObserver(()=>this.draw());this.ro.observe(node)
   this.resize=()=>this.draw();window.addEventListener('resize',this.resize)
   const watch=()=>{this.dpr=matchMedia('(resolution: '+density()+'dppx)');this.dpr.addEventListener('change',()=>{watch();this.draw()},{once:true})};watch()
  }
  record(){
   const v=this.node
   if(v.scrollWidth>v.clientWidth+1)this.x=clamp((v.scrollLeft+v.clientWidth/2)/v.scrollWidth)
   if(v.scrollHeight>v.clientHeight+1)this.y=clamp((v.scrollTop+v.clientHeight/2)/v.scrollHeight)
  }
  clear(){
   this.seq++;this.controller?.abort();if(this.url)URL.revokeObjectURL(this.url)
   this.url=null;this.im=null;this.node.replaceChildren();this.state='empty';this.drag=null
  }
  set(im,W,H,mode='fit',state='display',x=.5,y=.5){
   this.clear();Object.assign(this,{im,W,H,mode,state,x,y})
   im.draggable=false;this.node.replaceChildren(im);this.draw()
  }
  async upgrade(rec){
   if(this.state==='verified'||this.state==='loading')return
   const retrying=this.state==='failed',seq=this.seq;this.controller=new AbortController();this.state='loading';this.draw()
   try{
    const {im,url}=await verified.call({retry:retrying},rec,this.controller.signal)
    if(this.seq!==seq){URL.revokeObjectURL(url);return}
    this.url=url;im.alt=this.im.alt;im.draggable=false;this.im=im;this.state='verified';this.node.replaceChildren(im)
   }catch(e){if(this.seq!==seq)return;this.state='failed'}
   this.draw()
  }
  select(mode,x,y){
   if(!this.im)return
   if(x==null&&!this.ignore)this.record()
   if(x!=null){this.x=x;this.y=y}
   this.mode=mode;this.draw()
  }
  draw(){
   const v=this.node;if(!this.im||!v.clientWidth||!v.clientHeight)return
   const ratio=fit(v.clientWidth,v.clientHeight,this.W,this.H,this.mode)
   this.scale=ratio;this.ignore=true
   Object.assign(this.im.style,{width:this.W*ratio+'px',height:this.H*ratio+'px'})
   v.scrollLeft=this.x*v.scrollWidth-v.clientWidth/2;v.scrollTop=this.y*v.scrollHeight-v.clientHeight/2
   cancelAnimationFrame(this.raf);this.raf=requestAnimationFrame(()=>this.ignore=false)
   this.onchange(this)
  }
 }
 return {Frame,fit,density,preview,srcset,hash}
})()
