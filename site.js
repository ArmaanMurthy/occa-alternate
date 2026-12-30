'use strict';
const one = s => document.querySelector(s);
const all = s => [...document.querySelectorAll(s)];
const menu = one('#menu');
function navigation(open) {
  menu.setAttribute('aria-expanded', String(open));
  one('nav').classList.toggle('open',open);
}
menu.onclick = () => navigation(menu.getAttribute('aria-expanded') !== 'true');
document.addEventListener('click',event => {
  if (!menu.contains(event.target)) navigation(false);
});
document.querySelector('header').addEventListener('focusout',event => {
  if (!event.currentTarget.contains(event.relatedTarget)) navigation(false);
});
// Anchor tracking uses the viewport height, including on wide screens.
const sections = all('nav a, header .signup').map(link=>[link,one(link.hash)]);
sections.sort((a,b)=>a[1].compareDocumentPosition(b[1]) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1);
let updating=false;
function trackSection(){
  if(updating)return;
  updating=true;
  requestAnimationFrame(()=>{
    updating=false;
    const edge=Math.max(85,innerHeight*.24);
    const atEnd=scrollY+innerHeight>=document.documentElement.scrollHeight-2;
    const current=atEnd?sections.at(-1):sections.filter(([,el])=>el.getBoundingClientRect().top<=edge).pop();
    for(const section of sections){
      const [link]=section;
      const active=current===section;
      link.classList.toggle('current',active);
      if(active)link.setAttribute('aria-current','location');
      else link.removeAttribute('aria-current');
    }
  });
}
addEventListener('scroll',trackSection,{passive:true});
addEventListener('resize',trackSection);
trackSection();

document.addEventListener('keydown',e=>{
  if(e.key==='Escape' && menu.getAttribute('aria-expanded')==='true'){
    navigation(false);
    menu.focus();
  }
});
// The example shows the current setpoint throughout, never an ambient reading.
const buttons=all('.states button');
const lab=one('#lab');
const states=[
  ['OFF','Empty room · AC off','Three minutes after everyone leaves.'],
  ['25°C','Two people · Cooling','Fewer people, less cooling.'],
  ['23°C','Six people · Cooling','A cooler setting for a full meeting room.']
];
function updateRoom(i) {
  const [display,title,detail]=states[i];
  buttons.forEach((b,n)=>b.setAttribute('aria-pressed',String(n===i)));
  lab.dataset.state=i;
  lab.dataset.mode=i===0?'off':'cool';
  one('#unit-setting').textContent=display;
  one('.readout').textContent=display;
  one('.response strong').textContent=title;
  one('.response p').textContent=detail;

}
buttons.forEach((button,i)=>button.onclick=()=>updateRoom(i));
updateRoom(2);
// Cross each meeting milestone once. Interacting with the controls takes
// priority until the next milestone. The document always scrolls normally.
const moments=[one('#why'),one('#empty')];
let chapter=2, framePending=false;
function followMeeting(){
 framePending=false;
 if(motion.matches || innerHeight<=620)return;
 const mobile=matchMedia('(max-width: 760px)').matches;
 const line=mobile ? Math.min(innerHeight*.79,lab.offsetHeight+innerHeight*.20) : innerHeight*.57;
 let next=2;
 for(const m of moments)if(m.getBoundingClientRect().top<=line)next--;
 if(mobile && one('.welcome').getBoundingClientRect().top> -12)next=2;
 if(next===chapter)return;
 chapter=next;
 if(lab.matches(':focus-within')&&lab.querySelector(':focus-visible'))return;

 updateRoom(next);
}
function requestMeeting(){
 if(!framePending){framePending=true;requestAnimationFrame(followMeeting)}
}
addEventListener('scroll',requestMeeting,{passive:true});
addEventListener('resize',requestMeeting);
requestMeeting();
document.documentElement.classList.add('js');

// No scroll interception. Reduced motion and unsupported devices keep the photograph.
const motion=matchMedia('(prefers-reduced-motion: reduce)');
const canvas=one('#model');
let engine,loading=false;
async function selectView(){
  if(motion.matches){engine?.suspend();return}
  if(engine){engine.resume();return}
  if(loading)return;
  loading=true;
  try{
    const context=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'});
    if(!context && (navigator.connection?.saveData || navigator.hardwareConcurrency < 4))return;
    const cpu=context?null:(await import('./software.js')).software;
    const {start}=await import('./product.js?v=1a03a6ca1');
    engine=start(canvas,context,cpu);
    if(!motion.matches)engine.resume();
  }catch{
    engine?.suspend();
  }finally{loading=false}
}
motion.addEventListener('change',selectView);
canvas.addEventListener('webglcontextrestored',selectView);
selectView();

// Keep trial details on this device until the visitor sends the email.
const trial = one('#trial');
const backup = one('#backup');
const trialNote = one('#form-note');
const hint = trialNote.textContent;
trial.addEventListener('input', () => {
  backup.hidden = true;
  trialNote.textContent = hint;
});
trial.addEventListener('submit', event => {
  event.preventDefault();
  const fields = new FormData(trial);
  const get = name => fields.get(name).trim();
  const request = [
    'Hello OCCA team,', '',
    'I’d like to request a free two-week OCCA trial for our ' + get('space').toLowerCase() + '.',
    'Business: ' + get('business'), 'City: ' + get('city'), '',
    'Please reply to this email to arrange the trial.', '',
    'Thank you,', get('contact')
  ].join('\r\n');
  one('#backup textarea').value = request;
  backup.hidden = false;
  trialNote.textContent = 'Send the draft in your email app to finish. If it didn’t open, email the text below to OCCA.business.mail@gmail.com.';
  window.location.href = one('.email').href + '?subject=OCCA%20free%20trial%20request&body=' + encodeURIComponent(request);
});
trial.hidden = false;

// Keep one semantic copy of every quotation. The other rows only fill the edges.
function setupQuotes(){
  const band=one('#testimonials');
  const viewport=one('.quotes-viewport');
  const row=one('.quotes-row');
  const controls=one('.voice-controls');
  const play=one('.playback');
  const count=row.children.length;
  let visible=false, paused=false, hovering=false, drag=null, frame=0;
  let last=0, offset=0, stride=0, inset=0, slide=null, dwell=0;
  const phone=matchMedia('(max-width:760px)');
  function paint(){
    const cycle=stride*count;
    if(!cycle)return;
    const x=inset-((offset%count+count)%count)*stride;
    for(const el of viewport.children)el.style.transform='translate3d('+x+'px,0,0)';
  }
  function measure(){
    if(motion.matches)return;
    stride=row.getBoundingClientRect().width/count;
    if(!stride)return;
    inset=one('.voices-head').getBoundingClientRect().left;
    // Leave a card at the left edge while aligning the first quote with the heading.
    const copies=Math.ceil(viewport.clientWidth/(stride*count))+2;
    while(viewport.children.length>copies)viewport.lastElementChild.remove();
    while(viewport.children.length<copies){
      const copy=row.cloneNode(true);
      copy.setAttribute('aria-hidden','true');
      copy.inert=true;
      viewport.append(copy);
    }
    inset-=stride*count;
    paint();
  }
  function run(now){
    frame=0;
    const dt=last?Math.min(64,now-last):0;
    last=now;
    if(slide){
      slide.elapsed+=dt;
      const t=Math.min(1,slide.elapsed/slide.duration);
      offset=slide.from+(slide.to-slide.from)*(1-Math.cos(t*Math.PI))/2;
      if(t===1){slide=null;dwell=0}
      paint();
    }else if(phone.matches){
      // At narrow widths a reader needs the whole sentence to stay in view.
      dwell+=dt;
      if(dwell>5700)slide={from:offset,to:Math.floor(offset+.001)+1,duration:1100,elapsed:0};
    }else{
      offset+=dt*.022/stride;
      offset%=count;
      paint();
    }
    schedule();
  }
  function schedule(){
    const active=visible && !document.hidden && !motion.matches && stride && !drag &&
      (slide || (!paused && !hovering));
    if(active && !frame)frame=requestAnimationFrame(run);
    if(!active){cancelAnimationFrame(frame);frame=last=0}
  }
  function setPaused(value){
    paused=value;
    play.classList.toggle('stopped',paused);
    play.setAttribute('aria-label',paused?'Resume scrolling':'Pause scrolling');
    schedule();
  }
  function step(by){
    const start=slide?slide.to:offset;
    const to=by>0?Math.floor(start+.01)+1:Math.ceil(start-.01)-1;
    slide={from:offset,to,duration:480,elapsed:0};
    setPaused(true);
  }
  for(const button of controls.querySelectorAll('[data-shift]')){
    button.onclick=()=>step(Number(button.dataset.shift));
  }
  play.onclick=()=>{
    if(!paused && slide){
      offset=Math.round(offset);
      slide=null;
      paint();
    }
    dwell=0;
    setPaused(!paused);
  };
  controls.onkeydown=e=>{
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault();
      step(e.key==='ArrowLeft'?-1:1);
    }
  };
  viewport.onpointerenter=e=>{if(e.pointerType==='mouse'){hovering=true;schedule()}};
  viewport.onpointerleave=()=>{hovering=false;schedule()};
  viewport.onpointerdown=e=>{
    if(motion.matches||!e.isPrimary||e.button!==0)return;
    drag={x:e.clientX,from:offset,id:e.pointerId,moved:false};
    viewport.setPointerCapture(e.pointerId);
    schedule();
  };
  viewport.onpointermove=e=>{
    if(!drag||e.pointerId!==drag.id)return;
    const dx=drag.x-e.clientX;
    if(Math.abs(dx)<6&&!drag.moved)return;
    drag.moved=true;slide=null;
    offset=drag.from+dx/stride;
    paint();
  };
  viewport.onlostpointercapture=e=>{
    if(!drag||e.pointerId!==drag.id)return;
    const {from,moved}=drag;
    drag=null;
    if(moved){
      const dist=offset-from;
      const target=Math.round(from)+(Math.abs(dist)>.14?Math.sign(dist)*Math.max(1,Math.round(Math.abs(dist))):0);
      slide={from:offset,to:target,duration:310,elapsed:0};
      setPaused(true);
    }else schedule();
  };
  function layout(){
    controls.hidden=motion.matches;
    band.classList.toggle('moving',!motion.matches);
    offset=dwell=0;slide=drag=null;hovering=false;
    if(motion.matches){
      while(viewport.children.length>1)viewport.lastElementChild.remove();
      row.style.transform='';
    }else measure();
    schedule();
  }
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;schedule()}).observe(band);
  new ResizeObserver(()=>{measure();schedule()}).observe(viewport);
  document.addEventListener('visibilitychange',schedule);
  motion.addEventListener('change',layout);
  phone.addEventListener('change',layout);
  layout();
}
setupQuotes();
