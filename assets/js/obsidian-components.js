(() => {
  const C = window.WORKSPACE_COMPONENTS;
  const {escape: e, href} = window.PORTFOLIO_UI;
  const data = window.PORTFOLIO_DATA;
  const profile = window.WORKSPACE_DATA.profile;
  const originalShell = C.shell;
  const originalExplorer = C.projectExplorer;
  const icon = C.icon;
  const nav = [['overview','Home'],['about','About'],['projects','Projects'],['services','Services'],['stack','Skills'],['systems','Systems'],['testimonials','Testimonials'],['contact','Contact']];
  const brand = '<span class="fjr-monogram" aria-hidden="true">FJR<span>.</span></span>';
  C.nav = nav;
  Object.assign(C.routes,{stack:'/skills/',testimonials:'/testimonials/'});
  C.shell = (home,active) => {
    const link = id => href(C.routes[id]);
    const navLink = ([id,label]) => '<a href="'+link(id)+'" data-nav="'+id+'"'+(id===active?' aria-current="page"':'')+'><span>'+label+'</span></a>';
    return {
      top: '<header class="app-topbar"><a class="app-brand" href="'+href('/')+'" aria-label="FJR, Francis Jay Rotol, home">'+brand+'</a><nav class="pill-navigation" aria-label="Primary navigation">'+[['overview','Home'],['projects','Work'],['about','About'],['services','Services']].map(navLink).join('')+'</nav><div class="app-breadcrumb"><strong data-current-view>'+e(active)+'</strong></div><div class="topbar-tools"><a class="pill-contact" href="'+link('contact')+'">Let’s talk '+icon('external')+'</a><button type="button" class="command-trigger" data-open-command aria-label="Search pages and projects">'+icon('search')+'</button><button class="sidebar-toggle" type="button" aria-label="Open navigation" aria-expanded="false" aria-controls="workspace-sidebar"><span class="menu-icon" aria-hidden="true"><i></i><i></i></span></button></div></header>',
      side: '<button class="sidebar-backdrop" type="button" aria-label="Close navigation" tabindex="-1"></button><aside class="app-sidebar" id="workspace-sidebar" aria-label="All portfolio pages"><span class="sidebar-caption">EXPLORE THE PORTFOLIO</span><nav class="workspace-nav" aria-label="Main navigation">'+nav.map(navLink).join('')+'</nav><div class="sidebar-resources"><a href="'+href('/resume/')+'">Resume '+icon('external')+'</a><a href="'+href('/pricing/')+'">Project pricing '+icon('external')+'</a></div><div class="sidebar-bottom"><span class="sidebar-location">Philippines / Working worldwide</span></div></aside>',
      bottom: '<nav class="mobile-navigation" aria-label="Mobile quick navigation" hidden></nav><footer class="obsidian-footer"><div class="footer-heading"><a href="'+href('/')+'" class="footer-brand">'+brand+'<span>'+e(profile.name)+'</span></a><p>Web Developer &amp; Business Systems Developer</p></div><nav aria-label="Footer navigation">'+nav.map(navLink).join('')+'<a href="'+href('/resume/')+'">Resume</a><a href="'+href('/pricing/')+'">Pricing</a></nav><div class="footer-social"><a href="'+e(profile.github)+'" target="_blank" rel="noopener">GitHub '+icon('external')+'</a><a href="'+e(profile.linkedin)+'" target="_blank" rel="noopener">LinkedIn '+icon('external')+'</a><a href="mailto:'+e(profile.email)+'">Email '+icon('external')+'</a></div><span>Based in the Philippines. Working worldwide.</span><span class="footer-time"><time data-local-time aria-label="Current time in the Philippines"></time> PHT</span></footer>',
      dialog: originalShell(home,active).dialog
    };
  };
  C.projectExplorer = () => originalExplorer() + '<section class="upcoming-projects"><div><span class="eyebrow">ALSO IN THE PORTFOLIO</span><h2>More work, on the way.</h2></div><ul>'+data.upcomingProjects.map(p=>'<li><span>'+e(p.title)+'</span><small>'+e(p.status)+'</small></li>').join('')+'</ul></section>';
  C.overview = () => {
    const p = data.projects.find(project=>project.slug==='quality-general-services');
    const featured = ['quality-general-services','tastar','davis-pest-solutions'];
    return `<div class="obsidian-hero cinematic-hero">
      <div class="studio-ribbon" aria-hidden="true"></div>
      <div class="scene-light" aria-hidden="true"></div>
      <div class="hero-copy">
        <p class="hero-intro">Independent developer. Thoughtful by design.</p>
        <h1 class="hero-name"><span class="hero-name-line"><span>Francis Jay</span></span><span class="hero-name-line hero-surname"><span>Rotol<span class="hero-period">.</span></span></span></h1>
        <p class="hero-role">Web Developer &amp;<br>Business Systems Developer</p>
        <p class="hero-statement">The website people see.<br>The systems that make it work.</p>
        <div class="actions hero-actions"><a class="button button-primary" href="${href('/work/')}">Explore my work ${icon('external')}</a><a class="hero-contact-link" href="${href('/contact/')}">Let’s talk</a></div>
        <p class="hero-location">Based in Cebu, Philippines. Working worldwide.</p>
      </div>
      <div class="hero-stage" data-hero-stage>
        <section class="hero-showcase" data-hero-showcase data-art-directed-hero data-live-preview="${p.slug}" aria-label="Featured projects" aria-roledescription="carousel">
          <div class="device-composition" data-device-composition>
            <div class="scene-floor" aria-hidden="true"></div>
            <div class="desktop-rig" data-scene-layer="desktop">
              <div class="device-float" data-parallax="desktop"><div class="laptop-pose"><div class="desktop-device" data-device-surface>
                <span class="desktop-camera" aria-hidden="true"></span>
                <div class="showcase-image" data-preview-screen="desktop"><a class="preview-screenshot-link" data-hero-project-link href="${href('/work/'+p.slug+'/')}" aria-label="Explore Quality General Services project" data-hero-screen-link>
                  <picture><source data-hero-project-thumb media="(max-width:760px)" srcset="${href('/'+p.image.replace('.webp','-small.webp'))}"><img data-hero-project-image src="${href('/'+p.image)}" alt="${e(p.imageAlt)}" width="1440" height="1000" fetchpriority="high" decoding="async"></picture>
                </a></div>
                <span class="device-sheen" aria-hidden="true"></span>
              </div>
              <div class="laptop-deck" aria-hidden="true"><span class="laptop-keys"></span><span class="laptop-trackpad"></span><span class="laptop-lip"></span></div>
              </div></div>
            </div>
            <div class="phone-rig" data-scene-layer="phone" aria-hidden="true">
              <div class="device-float" data-parallax="phone"><div class="phone-device" data-device-surface>
                <div class="phone-screen" data-preview-screen="mobile"><img data-hero-phone-image src="${href('/img/quality-general-services-hero-mobile.webp')}" alt="" width="390" height="844" decoding="async" fetchpriority="low"></div>
                <span class="phone-camera"></span><span class="phone-home"></span><span class="device-sheen"></span>
              </div></div>
            </div>
          </div>
          <div class="scene-project-details">
            <div class="scene-project-copy"><p class="scene-project-kicker">Selected work <span aria-hidden="true">/</span> <span data-hero-project-location>Canada</span></p><h2><a data-hero-project-link data-hero-project-title href="${href('/work/'+p.slug+'/')}" >Quality General Services</a></h2><p data-hero-project-category>Full-Stack Website &amp; Business Management System</p></div>
            <div class="scene-project-controls"><div class="showcase-controls"><button type="button" data-hero-prev aria-label="Previous featured project">${icon('left')}</button><span class="showcase-counter"><span data-hero-project-number>01</span><span class="scene-count-divider" aria-hidden="true"></span><span class="sr-only">of </span>03</span><button type="button" data-hero-next aria-label="Next featured project">${icon('right')}</button></div><div class="hero-project-selector" aria-label="Choose a featured project">${featured.map((slug,i)=>'<button type="button" data-hero-select="'+i+'" aria-pressed="'+(i===0)+'" aria-label="Show '+e(data.projects.find(project=>project.slug===slug).title)+'"><span aria-hidden="true">'+String(i+1).padStart(2,'0')+'</span></button>').join('')}</div></div>
          </div>
          ${C.previewCaption(p)}
          <p class="sr-only" aria-live="polite" data-hero-project-status></p>
        </section>
      </div>
    </div><section class="home-practice"><div><span class="eyebrow">BEYOND THE HOMEPAGE</span><h2>The experience up front.<br>The system behind it.</h2></div><div><p>I build <a href="${href('/services/')}">business websites and redesigns</a> alongside the booking, enquiry and admin systems your team uses every day.</p><a class="text-link" href="${href('/systems/')}">Explore business systems ${icon('external')}</a></div></section>`;
  };
})();
