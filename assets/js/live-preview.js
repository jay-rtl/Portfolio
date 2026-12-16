(() => {
  const projects = window.PORTFOLIO_DATA.projects;
  const states = new Map(), watched = new Map(), visible = new Set(), pending = new Map(), failed = new WeakMap();
  document.documentElement.classList.add('has-live-previews');
  const projectFor = root => projects.find(project => project.slug === root.dataset.livePreview);
  const label = (root, text) => { const element=root.querySelector('[data-preview-label]');if(element)element.textContent=text; };
  const announce = (root, text) => { const element=root.querySelector('[data-preview-status]');if(element)element.textContent=text; };
  const stop = (root, message='') => {
    if(pending.has(root)) { clearTimeout(pending.get(root));pending.delete(root); }
    const state=states.get(root);
    if(state) {
      state.observer.disconnect();
      state.frames.forEach(({layer,timer})=>{clearTimeout(timer);layer.remove();});
      states.delete(root);
    }
    root.dataset.previewActive='false';
    root.querySelectorAll('[data-preview-screen]>a').forEach(link=>{link.inert=false;});
    root.querySelector('.phone-rig')?.setAttribute('aria-hidden','true');
    label(root,message?'Live preview unavailable.':'Website screenshot.');
    if(message)announce(root,message);
    root.dispatchEvent(new CustomEvent('preview-state-change'));
  };
  const resize = root => {
    const state=states.get(root);
    if(!state)return;
    if(!root.getClientRects().length) { stop(root);return; }
    root.dataset.previewViewport=matchMedia('(max-width:760px)').matches?'mobile':'desktop';
    state.frames.forEach(({screen,frame,kind})=>{
      const viewport=kind==='responsive'?root.dataset.previewViewport:kind;
      const width=viewport==='mobile'?390:1440;
      if(!screen.clientWidth)return;
      const scale=screen.clientWidth/width;
      frame.style.width=width+'px';
      frame.style.height=Math.floor(screen.clientHeight/scale)+'px';
      frame.style.transform='scale('+scale+')';
      frame.title=projectFor(root).title+' — interactive '+viewport+' website preview';
    });
  };
  const start = root => {
    const project=projectFor(root);
    if(states.has(root)||!visible.has(root)||document.hidden||!root.isConnected||!root.getClientRects().length||!project?.livePreview?.enabled||failed.get(root)===project.slug)return;
    if(!project.url||new URL(project.url).protocol!=='https:')return;
    const screens=[...root.querySelectorAll('[data-preview-screen]')];
    if(!screens.length)return;
    root.dataset.previewActive='true';
    root.querySelectorAll('[data-preview-screen]>a').forEach(link=>{link.inert=true;});
    root.querySelector('.phone-rig')?.removeAttribute('aria-hidden');
    const state={frames:[],observer:new ResizeObserver(()=>resize(root))};
    states.set(root,state);
    label(root,'Loading live website…');
    screens.forEach(screen=>{
      const kind=screen.dataset.previewScreen;
      const layer=document.createElement('div');layer.className='live-preview-layer';
      const frame=document.createElement('iframe');
      frame.loading='lazy';frame.referrerPolicy='no-referrer';
      frame.setAttribute('sandbox','allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox');
      frame.setAttribute('allow',"camera 'none'; microphone 'none'; geolocation 'none'; payment 'none'");
      const entry={screen,frame,layer,kind};state.frames.push(entry);
      const fail=()=>{
        if(states.get(root)!==state)return;
        failed.set(root,project.slug);
        stop(root,'The live preview could not load. The screenshot is available; use Visit website to open the project.');
      };
      frame.addEventListener('error',fail,{once:true});
      frame.addEventListener('load',()=>{
        if(states.get(root)!==state)return;
        clearTimeout(entry.timer);layer.classList.add('is-loaded');
        if(state.frames.every(item=>item.layer.classList.contains('is-loaded'))) {
          label(root,'Live website · Scroll inside the screen'+(screens.length>1?'s.':'.'));
          announce(root,project.title+' live preview is available. Tab into a screen to explore.');
        }
      },{once:true});
      entry.timer=setTimeout(fail,25000);
      frame.src=project.url;layer.append(frame);screen.append(layer);state.observer.observe(screen);
    });
    resize(root);root.dispatchEvent(new CustomEvent('preview-state-change'));
  };
  const schedule = root => {
    if(pending.has(root)||states.has(root))return;
    // Preserve the initial portfolio render, then initialize only visible screens.
    const prepare=()=>{
      if(!visible.has(root)||!root.isConnected)return;
      pending.set(root,setTimeout(()=>{
        pending.delete(root);
        if('requestIdleCallback' in window)requestIdleCallback(()=>start(root),{timeout:1200});
        else start(root);
      },120));
    };
    if(document.readyState==='complete')prepare();
    else addEventListener('load',prepare,{once:true});
  };
  const intersection=new IntersectionObserver(entries=>{
    entries.forEach(entry=>{
      const root=entry.target.closest('[data-live-preview]');
      if(!root)return;
      if(entry.isIntersecting&&entry.intersectionRatio>0) { visible.add(root);schedule(root); }
      else { visible.delete(root);stop(root); }
    });
  },{threshold:0});
  const watch = () => {
    for(const [root,target] of watched)if(!root.isConnected) {stop(root);visible.delete(root);intersection.unobserve(target);watched.delete(root);}
    document.querySelectorAll('[data-live-preview]').forEach(root=>{
      if(watched.has(root))return;
      const target=root.querySelector('.device-composition,[data-preview-screen]');
      if(target) {watched.set(root,target);intersection.observe(target);}
    });
  };
  watch();
  const explorer=document.querySelector('[data-explorer]');
  if(explorer)new MutationObserver(watch).observe(explorer,{childList:true,subtree:true});
  document.addEventListener('preview-project-change',()=>{
    document.querySelectorAll('[data-art-directed-hero]').forEach(root=>{stop(root);failed.delete(root);});
  });
  document.addEventListener('preview-project-ready',event=>schedule(event.target));
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden)[...states.keys()].forEach(root=>stop(root));
    else visible.forEach(schedule);
  });
  // Cross-origin key events stay in their own document; native Tab/Shift+Tab
  // navigation and the external Visit website links are retained.
  addEventListener('pagehide',()=>[...states.keys()].forEach(root=>stop(root)));
  addEventListener('pageshow',()=>visible.forEach(schedule));
})();
