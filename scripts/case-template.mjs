// Initial shell for a new case study. Existing page metadata is preserved by the generator.
export function caseTemplate(p) {
  const e=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const canonical='https://francisjaywork.tech/work/'+p.slug+'/';
  const title=p.title+' | '+p.projectType+' | Francis Jay D. Rotol';
  const image='https://francisjaywork.tech/'+p.image;
  const scripts=['data','ui','workspace-data','workspace-components','obsidian-components','site','case'];
  const schema={'@context':'https://schema.org','@type':'CreativeWork',name:p.title,description:p.description,url:canonical,image,creator:{'@type':'Person',name:'Francis Jay D. Rotol'}};
  return `<!doctype html><html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<script src="../../assets/js/theme.js?v=60"></script>
<title>${e(title)}</title><meta name="description" content="${e(p.description)}">
<link rel="canonical" href="${canonical}"><meta name="theme-color" content="#000000">
<link rel="icon" type="image/svg+xml" href="../../img/favicon/fjr-mark.svg"><link rel="apple-touch-icon" href="../../img/favicon/fjr-mark-180.png">
<link rel="stylesheet" href="../../assets/css/workspace-bundle.css?v=60"><link rel="stylesheet" href="../../assets/css/case-systems.css?v=35">
<meta property="og:title" content="${e(title)}"><meta property="og:description" content="${e(p.description)}"><meta property="og:type" content="article">
<meta property="og:url" content="${canonical}"><meta property="og:image" content="${image}"><meta property="og:image:alt" content="${e(p.imageAlt)}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${e(title)}"><meta name="twitter:description" content="${e(p.description)}">
<meta name="twitter:image" content="${image}"><meta name="twitter:image:alt" content="${e(p.imageAlt)}">
<script type="application/ld+json">${JSON.stringify(schema).replaceAll('<','\\u003c')}</script>
</head><body class="obsidian" data-workspace="projects" data-case="${e(p.slug)}"><a class="skip-link" href="#main">Skip to content</a><div data-header></div><main id="main" data-case tabindex="-1"></main><div data-footer></div>
${scripts.map(name=>'<script src="../../assets/js/'+name+'.js?v=60"></script>').join('')}
<script src="../../assets/vendor/gsap.min.js"></script><script src="../../assets/vendor/ScrollTrigger.min.js"></script>
${['workspace','motion','refinement','obsidian'].map(name=>'<script src="../../assets/js/'+name+'.js?v=60"></script>').join('')}
</body></html>`;
}
