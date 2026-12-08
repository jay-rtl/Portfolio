(() => {
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const {href}=window.PORTFOLIO_UI;
  const gsap=window.gsap;
  const trigger=window.ScrollTrigger;
  if(gsap&&trigger)gsap.registerPlugin(trigger);
  let context;
  const animate=()=>{
    context?.revert();
    if(!gsap||reduced.matches)return;
    context=gsap.context(()=>{
      if(document.body.hasAttribute('data-hero-home')&&!document.querySelector('[data-art-directed-hero]')&&matchMedia('(min-width:761px)').matches) {
        gsap.fromTo('.hero-name-line>span',{yPercent:105},{yPercent:0,duration:.9,ease:'power4.out',stagger:.1,clearProps:'transform'});
        gsap.fromTo('.hero-role,.hero-statement,.hero-actions,.hero-location',{y:14,opacity:.5},{y:0,opacity:1,duration:.65,ease:'power3.out',stagger:.07,delay:.15,clearProps:'transform,opacity'});
        gsap.fromTo('.hero-showcase',{y:20},{y:0,duration:1,ease:'power3.out',clearProps:'transform'});
      } else if(!document.body.hasAttribute('data-hero-home'))gsap.fromTo('main',{y:12,opacity:.7},{y:0,opacity:1,duration:.5,ease:'power3.out',clearProps:'transform,opacity'});
      if(trigger)document.querySelectorAll('.home-practice,.service-module,.biography,.founder-note,.stack-catalog article,.profile-timeline li,.case-section,.feedback-panel').forEach(el=>{
        gsap.fromTo(el,{y:20},{y:0,duration:.7,ease:'power3.out',scrollTrigger:{trigger:el,start:'top 95%',once:true},clearProps:'transform'});
      });
    });
  };
  animate();reduced.addEventListener('change',animate);

  const showcase=document.querySelector('[data-hero-showcase]');
  if(showcase&&!showcase.hasAttribute('data-art-directed-hero')) {
    const featured=['quality-general-services','tastar','davis-pest-solutions'].map(slug=>window.PORTFOLIO_DATA.projects.find(p=>p.slug===slug));
    const selectors=[...document.querySelectorAll('[data-hero-select]')];
    const image=showcase.querySelector('[data-hero-project-image]');
    reduced.addEventListener('change',()=>{if(reduced.matches){gsap?.killTweensOf(image);image.style.clipPath='';}});
    let index=0;
    const select=next=>{
      index=(next+featured.length)%featured.length;
      const p=featured[index];
      // Cancel the previous reveal before rapidly selecting another project.
      gsap?.killTweensOf(image);
      image.style.clipPath='';image.width=p.imageWidth||1200;image.height=p.imageHeight||650;image.src=href('/'+p.image);image.alt=p.imageAlt||p.title+' public website screenshot';
      showcase.querySelector('[data-hero-project-thumb]').srcset=href('/'+p.image.replace('.webp','-small.webp'));
      showcase.querySelector('[data-hero-project-title]').textContent=p.title;
      showcase.querySelector('[data-hero-project-domain]').textContent=new URL(p.url).hostname;
      showcase.querySelector('[data-hero-project-category]').textContent=p.projectType||p.category;
      showcase.querySelector('[data-hero-project-location]').textContent=p.location||'';
      showcase.querySelector('[data-hero-project-number]').textContent=String(index+1).padStart(2,'0');
      showcase.querySelector('[data-hero-project-status]').textContent='Project '+(index+1)+' of '+featured.length+': '+p.title;
      showcase.querySelectorAll('[data-hero-project-link]').forEach(link=>{link.href=href('/work/'+p.slug+'/');});
      selectors.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===index)));
      if(gsap&&!reduced.matches)gsap.fromTo(image,{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0 0% 0 0)',duration:.5,ease:'power3.inOut',clearProps:'clipPath'});
    };
    showcase.querySelector('[data-hero-prev]').addEventListener('click',()=>select(index-1));
    showcase.querySelector('[data-hero-next]').addEventListener('click',()=>select(index+1));
    selectors.forEach((button,i)=>button.addEventListener('click',()=>select(i)));
    showcase.addEventListener('keydown',event=>{
      if(event.key==='ArrowRight'||event.key==='ArrowLeft'){event.preventDefault();select(index+(event.key==='ArrowRight'?1:-1));}
    });
    let touch;
    showcase.addEventListener('touchstart',event=>{if(event.touches.length===1)touch={x:event.touches[0].clientX,y:event.touches[0].clientY};},{passive:true});
    showcase.addEventListener('touchend',event=>{
      if(!touch||!event.changedTouches.length)return;
      const dx=event.changedTouches[0].clientX-touch.x,dy=event.changedTouches[0].clientY-touch.y;
      touch=null;
      if(Math.abs(dx)>60&&Math.abs(dx)>Math.abs(dy)*1.5)select(index+(dx<0?1:-1));
    },{passive:true});
    // Warm the next screenshot only after the main image has loaded.
    const warm=()=>{featured.slice(1).forEach(p=>{const img=new Image();img.src=href('/'+p.image);});};
    if(matchMedia('(min-width:761px) and (pointer:fine)').matches) {
      if(image.complete)warm();else image.addEventListener('load',warm,{once:true});
    }
  }

  const sidebar=document.querySelector('.app-sidebar');
  const layout=document.querySelector('.app-layout');
  const toggle=document.querySelector('.sidebar-toggle');
  const main=document.querySelector('main');
  const footer=document.querySelector('.obsidian-footer');
  const headerNav=document.querySelector('.pill-navigation');
  const headerLinks=document.querySelectorAll('.app-brand,.pill-contact,.command-trigger');
  const setMenu=(open,restore=false)=>{
    layout.classList.toggle('sidebar-collapsed',!open);
    toggle.setAttribute('aria-expanded',String(open));
    toggle.setAttribute('aria-label',open?'Close navigation':'Open navigation');
    document.body.classList.toggle('mobile-menu-open',open);
    main.inert=open;footer.inert=open;headerNav.inert=open;
    headerLinks.forEach(el=>{el.inert=open;});
    if(open)sidebar.querySelector('a')?.focus();
    else if(restore)toggle.focus();
  };
  setMenu(false);
  toggle.addEventListener('click',()=>setMenu(layout.classList.contains('sidebar-collapsed')));
  document.querySelector('.sidebar-backdrop').addEventListener('click',()=>setMenu(false,true));
  sidebar.querySelectorAll('a').forEach(link=>link.addEventListener('click',()=>setMenu(false)));
  document.addEventListener('keydown',event=>{
    if(layout.classList.contains('sidebar-collapsed'))return;
    if(event.key==='Escape'){event.preventDefault();setMenu(false,true);return;}
    if(event.key!=='Tab')return;
    const items=[toggle,...sidebar.querySelectorAll('a')].filter(el=>el.getClientRects().length);
    if(event.shiftKey&&document.activeElement===items[0]){event.preventDefault();items.at(-1).focus();}
    else if(!event.shiftKey&&document.activeElement===items.at(-1)){event.preventDefault();items[0].focus();}
  });

  // Keep native URLs, history, modifier clicks, downloads, and in-page anchors.
  let leaving=false;
  document.addEventListener('click',event=>{
    const anchor=event.target.closest('a[href]');
    if(!anchor||event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.altKey||event.shiftKey||anchor.hasAttribute('download')||anchor.target==='_blank'||!gsap||reduced.matches)return;
    const target=new URL(anchor.href,location.href);
    if(target.origin!==location.origin||!['http:','https:'].includes(target.protocol)||target.pathname===location.pathname)return;
    if(leaving){event.preventDefault();return;}
    event.preventDefault();leaving=true;
    const navigate=()=>location.assign(target.href);
    gsap.to(main,{opacity:.4,y:-7,duration:.16,ease:'power2.in',onComplete:navigate});
    setTimeout(navigate,500);
  });
  addEventListener('pageshow',()=>{leaving=false;if(gsap)gsap.set(main,{clearProps:'opacity,transform'});});
})();
