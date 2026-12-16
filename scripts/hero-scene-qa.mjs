import {chromium} from 'playwright';
import AxeBuilder from '@axe-core/playwright';
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
const base=process.env.PREVIEW_URL||'http://localhost:4321';
mkdirSync('.preview',{recursive:true});
const browser=await chromium.launch({channel:'chrome',headless:true});
const context=await browser.newContext({viewport:{width:1440,height:900}});
// Exercise the retained screenshot/animation fallback independently of live sites.
await context.route('**/assets/js/live-preview.js*',route=>route.fulfill({body:'',contentType:'application/javascript'}));
const page=await context.newPage();
const checks=[],errors=[];
page.on('pageerror',e=>errors.push(e.message));
page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
const check=text=>{checks.push(text);console.log('PASS:',text);};
const visit=async()=>{const r=await page.goto(base+'/');assert.equal(r.status(),200);await page.evaluate(()=>document.fonts.ready);};
const settle=()=>page.waitForFunction(()=>{
  const root=document.querySelector('[data-art-directed-hero]');
  const hero=root.closest('.cinematic-hero');
  return hero.dataset.sceneReady==='true'&&root.getAttribute('aria-busy')!=='true'&&[...hero.querySelectorAll('.desktop-rig,.phone-rig,.hero-name-line>span')].every(el=>!el.style.transform&&!el.style.opacity);
},{},{timeout:8000});
try {
  await visit();await settle();
  assert.equal(await page.locator('[data-hero-project-title]').innerText(),'Quality General Services');
  assert.equal(await page.locator('[data-hero-phone-image]').evaluate(i=>i.decode().then(()=>i.naturalWidth)),390);
  assert(await page.locator('.desktop-device').evaluate(el=>getComputedStyle(el).transform.startsWith('matrix3d')));
  assert(await page.locator('.phone-device').evaluate(el=>getComputedStyle(el).transform.startsWith('matrix3d')));
  assert(await page.locator('.hero-name-line>span').first().evaluate(el=>!el.style.transform));
  check('Entrance finishes cleanly; real desktop and mobile captures have independent perspective');
  await page.mouse.move(1000,350);await page.mouse.move(1280,620);await page.waitForTimeout(600);
  const offsets=await page.evaluate(()=>[...document.querySelectorAll('[data-parallax]')].map(el=>({x:gsap.getProperty(el,'x'),y:gsap.getProperty(el,'y')})));
  assert(Math.abs(offsets[0].x)>1&&Math.abs(offsets[1].x)>1);
  assert(offsets[0].x*offsets[1].x<0,'Layer directions provide depth');
  assert(Math.abs(offsets[0].x)<=13&&Math.abs(offsets[1].x)<=20);
  await page.mouse.move(700,40);await page.waitForTimeout(1100);
  assert(await page.evaluate(()=>[...document.querySelectorAll('[data-parallax]')].every(el=>Math.abs(gsap.getProperty(el,'x'))<.15&&Math.abs(gsap.getProperty(el,'y'))<.15)));
  check('Cursor parallax moves in opposite bounded layers and settles on exit');
  for(const [i,slug] of [[1,'tastar'],[2,'davis-pest-solutions'],[0,'quality-general-services']]) {
    await page.locator('[data-hero-select="'+i+'"]').click();await settle();
    assert((await page.locator('[data-hero-phone-image]').getAttribute('src')).includes(slug+'-hero-mobile.webp'));
    await page.locator('[data-hero-phone-image]').evaluate(i=>i.decode());
    assert((await page.locator('[data-hero-screen-link]').getAttribute('href')).endsWith('/work/'+slug+'/'));
    await page.screenshot({path:'.preview/hero-scene-'+slug+'-1440.png'});
  }
  for(let i=0;i<12;i++)await page.locator('[data-hero-next]').click();
  await page.locator('[data-hero-select="0"]').click();await settle();
  assert((await page.locator('[data-hero-project-image]').getAttribute('src')).includes('quality-general-services'));
  assert((await page.locator('[data-hero-phone-image]').getAttribute('src')).includes('quality-general-services'));
  check('Paired GSAP project changes, links, all three captures and interrupted transitions');
  await page.locator('[data-hero-next]').focus();await page.keyboard.press('ArrowRight');await settle();
  assert.equal(await page.locator('[data-hero-project-title]').innerText(),'TASTAR');
  await page.locator('[data-hero-prev]').click();await page.emulateMedia({reducedMotion:'reduce'});await settle();
  assert.equal(await page.locator('[data-hero-project-title]').innerText(),'Quality General Services');
  assert(await page.evaluate(()=>[...document.querySelectorAll('[data-parallax],.desktop-rig,.phone-rig')].every(el=>!el.style.transform)));
  check('Keyboard project selection and live reduced-motion interruption');
  for(const [width,height] of [[1920,1080],[1440,900],[1280,800],[1024,900],[850,900],[768,1000],[600,390],[430,932],[390,844],[320,800]]) {
    await page.setViewportSize({width,height});await visit();await settle();
    await page.locator('[data-hero-phone-image]').evaluate(i=>i.decode());
    const geometry=await page.evaluate(()=>{
      const rect=selector=>document.querySelector(selector).getBoundingClientRect();
      const caption=rect('.scene-project-details');
      const hardware=['.desktop-device','.laptop-deck','.laptop-lip','.phone-device'].map(rect);
      return {overflow:document.documentElement.scrollWidth>innerWidth,left:caption.left,right:caption.right,
        hardwareFits:hardware.every(part=>part.left>=0&&part.right<=innerWidth),
        gap:caption.top-Math.max(...hardware.map(part=>part.bottom)),
        controls:[...document.querySelectorAll('[data-hero-next],[data-hero-prev],[data-hero-select]')].map(el=>({w:el.offsetWidth,h:el.offsetHeight}))};
    });
    assert(!geometry.overflow,'Horizontal overflow '+width);
    assert(geometry.hardwareFits,'Device hardware visible '+width);
    assert(geometry.left>=0&&geometry.right<=width+1,'Caption visible '+width);
    assert(geometry.gap>=0,'Devices clear caption '+width+': '+geometry.gap);
    assert(geometry.controls.every(el=>el.w>=44&&el.h>=44),'44px controls '+width);
    await page.screenshot({path:'.preview/hero-scene-'+width+'.png',fullPage:height>=800});
  }
  check('Composition, caption clearance, touch targets and overflow at ten viewport sizes');
  for(const width of [1440,390,320]) {
    await page.setViewportSize({width,height:900});await visit();
    const result=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa','wcag22aa']).analyze();
    assert.deepEqual(result.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)})),[]);
  }
  check('Homepage axe checks at desktop, phone and narrow reflow widths');
  await page.emulateMedia({reducedMotion:'no-preference'});await page.setViewportSize({width:1440,height:900});await visit();await settle();
  await page.mouse.move(1230,500);await page.waitForTimeout(150);
  await page.evaluate(()=>{
    const spacer=document.createElement('div');spacer.style.height='1000px';document.body.append(spacer);
    window.scrollTo({top:1100,behavior:'instant'});
  });
  await page.waitForFunction(()=>document.querySelector('.cinematic-hero').getBoundingClientRect().bottom<=0&&[...document.querySelectorAll('[data-parallax]')].every(el=>!el.style.transform));
  check('Offscreen scene stops parallax work');
  const staticContext=await browser.newContext({viewport:{width:390,height:844}});
  const staticPage=await staticContext.newPage();
  await staticPage.route('**/assets/vendor/gsap.min.js',route=>route.fulfill({body:'',contentType:'application/javascript'}));
  await staticPage.goto(base+'/');
  await staticPage.locator('[data-hero-next]').click();
  await staticPage.waitForFunction(()=>document.querySelector('[data-art-directed-hero]').getAttribute('aria-busy')==='false');
  assert.equal(await staticPage.locator('[data-hero-project-title]').innerText(),'TASTAR');
  assert(await staticPage.locator('[data-hero-screen-link]').isVisible());
  check('Without GSAP, project selection and static mockups remain usable');
  assert.deepEqual(errors,[]);
  check('No runtime or console errors');
} finally {
  writeFileSync('.preview/hero-scene-qa.json',JSON.stringify({checks,errors},null,2));
  await browser.close();
}
