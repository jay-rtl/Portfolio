import {chromium} from 'playwright';
import AxeBuilder from '@axe-core/playwright';
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import {portfolioData} from './project.mjs';
const base=process.env.PREVIEW_URL||'http://localhost:4321';
mkdirSync('.preview',{recursive:true});
const browser=await chromium.launch({channel:'chrome',headless:true});
const errors=[],checks=[],requests=[];
const context=await browser.newContext({viewport:{width:1440,height:900}});
const page=await context.newPage();
page.on('pageerror',e=>errors.push(e.message));
page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
page.on('request',r=>requests.push(r.url()));
const visit=async route=>{const r=await page.goto(base+route);assert.equal(r.status(),200,route);};
const check=label=>{checks.push(label);console.log('PASS:',label);};
try {
  await visit('/');await page.locator('[data-hero-project-image]').evaluate(i=>i.decode());
  await page.waitForTimeout(1100);
  assert.equal(await page.locator('[data-hero-project-title]').innerText(),'Quality General Services');
  await page.locator('[data-hero-next]').click();assert.equal(await page.locator('[data-hero-project-title]').innerText(),'TASTAR');
  await page.locator('[data-hero-prev]').click();assert.equal(await page.locator('[data-hero-project-title]').innerText(),'Quality General Services');
  await page.locator('[data-hero-prev]').click();assert.equal(await page.locator('[data-hero-project-title]').innerText(),'Davis Pest Solutions');
  await page.locator('[data-hero-select="1"]').click();assert.equal(await page.locator('[data-hero-project-title]').innerText(),'TASTAR');
  await page.locator('[data-hero-next]').focus();await page.keyboard.press('ArrowRight');
  assert.equal(await page.locator('[data-hero-project-title]').innerText(),'Davis Pest Solutions');
  for(let i=0;i<6;i++)await page.locator('[data-hero-next]').click();
  await page.locator('[data-hero-select="0"]').click();await page.waitForTimeout(600);
  await page.locator('[data-hero-project-image]').evaluate(i=>i.decode());
  assert.equal(await page.locator('[data-hero-project-image]').evaluate(i=>i.style.clipPath),'');
  assert((await page.locator('[data-hero-project-link]').first().getAttribute('href')).endsWith('/work/quality-general-services/'));
  assert.equal(await page.locator('[data-hero-select="0"]').getAttribute('aria-pressed'),'true');
  check('Featured project buttons, direct selection, keyboard, wrapping, rapid selection and image decoding');
  assert(requests.every(url=>new URL(url).origin===new URL(base).origin));
  check('Homepage makes only same-origin requests; no analytics, third-party font, or WebGL request');
  for(const [width,height] of [[1920,1080],[1440,900],[1024,900],[768,1000],[600,800],[390,844],[320,800]]) {
    await page.setViewportSize({width,height});await visit('/');await page.waitForTimeout(1050);
    await page.locator('[data-hero-project-image]').evaluate(i=>i.decode());
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Overflow '+width);
    const controls=await page.locator('.showcase-controls button').evaluateAll(els=>els.map(el=>({w:el.offsetWidth,h:el.offsetHeight})));
    assert(controls.every(r=>r.w>=44&&r.h>=44));
    await page.locator('.sidebar-toggle').click();
    assert.equal(await page.locator('.sidebar-toggle').getAttribute('aria-expanded'),'true');
    assert(await page.locator('main').evaluate(el=>el.inert));
    assert(await page.locator('.workspace-nav a').first().evaluate(el=>el===document.activeElement));
    await page.locator('.sidebar-resources a').last().focus();await page.keyboard.press('Tab');
    assert(await page.locator('.sidebar-toggle').evaluate(el=>el===document.activeElement));
    await page.keyboard.press('Shift+Tab');
    assert(await page.locator('.sidebar-resources a').last().evaluate(el=>el===document.activeElement));
    await page.keyboard.press('Escape');
    assert(await page.locator('.app-sidebar').isHidden());assert(!await page.locator('main').evaluate(el=>el.inert));
    assert(await page.locator('.sidebar-toggle').evaluate(el=>el===document.activeElement));
    await page.evaluate(()=>document.activeElement?.blur());
    await page.screenshot({path:'.preview/chrome-home-'+width+'.png',fullPage:true});
    check('Layout, 44px controls, navigation focus containment and Escape at '+width+'px');
  }
  await page.emulateMedia({reducedMotion:'reduce'});await visit('/');
  await page.locator('[data-hero-next]').click();
  assert.equal(await page.locator('[data-hero-project-image]').evaluate(i=>getComputedStyle(i).clipPath),'none');
  assert.equal(await page.evaluate(()=>document.getAnimations().filter(a=>a.playState==='running').length),0);
  check('Reduced-motion route and project transitions');
  const data=portfolioData();
  const routes=['/','/about/','/work/','/services/','/systems/','/skills/','/testimonials/','/contact/','/pricing/','/resume/',...data.projects.map(p=>'/work/'+p.slug+'/')];
  const titles=new Set(),canonicals=new Set();
  for(const route of routes) {
    await visit(route);assert.equal(await page.locator('h1').count(),1);
    const title=await page.title();assert(title.length>12&&!titles.has(title));titles.add(title);
    assert((await page.locator('meta[name=description]').getAttribute('content')).length>40);
    const canonical=await page.locator('link[rel=canonical]').getAttribute('href');
    assert.equal(canonical,'https://francisjaywork.tech'+route);assert(!canonicals.has(canonical));canonicals.add(canonical);
    assert(readFileSync('sitemap.xml','utf8').includes('<loc>'+canonical+'</loc>'));
    assert(await page.locator('meta[property="og:image"]').count());
    for(const s of await page.locator('script[type="application/ld+json"]').allTextContents())JSON.parse(s);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Route overflow '+route);
  }
  check('All '+routes.length+' public routes: title uniqueness, descriptions, canonicals, sitemap, sharing image and valid schema JSON');
  for(const width of [1440,390]) {
    await page.setViewportSize({width,height:900});
    for(const slug of ['quality-general-services','comfort-base','australis-live']) {
      await visit('/work/'+slug+'/');await page.locator('.case-image img').evaluate(i=>i.decode());
      const axe=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa','wcag22aa']).analyze();
      assert.deepEqual(axe.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)})),[]);
      await page.screenshot({path:'.preview/chrome-'+slug+'-'+width+'.png',fullPage:true});
    }
  }
  check('Three new public case studies: desktop/mobile axe checks and screenshots');
  const touch=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
  const phone=await touch.newPage();await phone.goto(base+'/');
  await phone.locator('[data-hero-showcase]').evaluate(el=>{
    el.dispatchEvent(new TouchEvent('touchstart',{touches:[new Touch({identifier:1,target:el,clientX:300,clientY:200})]}));
    el.dispatchEvent(new TouchEvent('touchend',{changedTouches:[new Touch({identifier:1,target:el,clientX:80,clientY:205})]}));
  });
  assert.equal(await phone.locator('[data-hero-project-title]').innerText(),'TASTAR');
  check('Mobile featured-project swipe (simulated touch)');
  const nojs=await browser.newContext({javaScriptEnabled:false,viewport:{width:390,height:844}});
  const plain=await nojs.newPage();
  for(const route of ['/','/work/','/work/quality-general-services/','/work/comfort-base/','/work/australis-live/']) {
    await plain.goto(base+route);assert(await plain.locator('h1').isVisible());assert(await plain.locator('.fallback-navigation').isVisible());
  }
  check('Static project content and fallback navigation with JavaScript disabled');
  assert.deepEqual(errors,[]);
  check('No browser runtime or console errors');
} finally {
  writeFileSync('.preview/chrome-qa.json',JSON.stringify({checks,errors},null,2));
  await browser.close();
}
