import { chromium } from 'playwright';
import AxeBuilder from '@axe-core/playwright';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { portfolioData } from './project.mjs';
const base=process.env.PREVIEW_URL||'http://localhost:4321';
mkdirSync('.preview',{recursive:true});
const browser=await chromium.launch({channel:'chrome',headless:true});
const checks=[],errors=[];
const check=text=>{checks.push(text);console.log('PASS:',text);};
// Public-site checks use real, unmodified responses in check-preview-compatibility.mjs.
const fixture='<!doctype html><html lang="en"><head><meta name="viewport" content="width=device-width,initial-scale=1"><title>Preview interaction fixture</title><style>body{margin:0;font:20px sans-serif;background:#f4f4f4;color:#111}main{min-height:2800px;padding:24px}h1{font-size:24px}button,a{display:block;margin:20px 0}section{margin-top:700px}</style></head><body><main><h1>Interactive website</h1><button onclick="this.textContent=\'Clicked\'">Try interaction</button><a href="#details">Explore details</a><section id="details"><h2>More information</h2></section></main></body></html>';
const context=await browser.newContext({viewport:{width:1440,height:1000},reducedMotion:'reduce'});
await context.route('https://**',route=>route.fulfill({body:fixture,contentType:'text/html'}));
const page=await context.newPage();page.on('pageerror',error=>errors.push(error.message));
const visit=async route=>assert.equal((await page.goto(base+route)).status(),200);
const ready=async root=>{
  await root.locator('[data-preview-screen]').first().scrollIntoViewIfNeeded();
  await root.locator('.is-loaded iframe').first().waitFor();
  await root.locator('iframe').first().evaluate(frame=>frame.getAttribute('title'));
  // Cross-origin compositor registration follows the DOM load event in Chrome.
  await page.waitForTimeout(1200);
};
const frameFor=async(root,index=0)=>(await root.locator('iframe').nth(index).elementHandle()).contentFrame();
// The marker accounts for perspective; Playwright's cross-frame locator click
// coordinates do not fully account for these CSS transforms.
const pointerAt=async(frame,locator)=>{
  const point=await locator.evaluate(element=>{const r=element.getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2};});
  return(await frame.frameElement()).evaluate((element,point)=>{
    const scale=Number(element.style.transform.match(/scale\(([^)]+)\)/)[1]);
    const marker=document.createElement('span');Object.assign(marker.style,{position:'absolute',left:point.x*scale+'px',top:point.y*scale+'px',width:'0',height:'0',pointerEvents:'none'});element.parentElement.append(marker);
    const box=marker.getBoundingClientRect();marker.remove();return{x:box.x,y:box.y};
  },point);
};
const alignment=async root=>{
  const dimensions=await root.locator('[data-preview-screen]').evaluateAll(screens=>screens.map(screen=>{
    const frame=screen.querySelector('iframe');const scale=Number(frame.style.transform.match(/scale\(([^)]+)\)/)[1]);
    return{gapX:Math.abs(screen.clientWidth-parseFloat(frame.style.width)*scale),gapY:Math.abs(screen.clientHeight-parseFloat(frame.style.height)*scale),border:getComputedStyle(frame).borderWidth};
  }));assert(dimensions.every(d=>d.gapX<1&&d.gapY<1&&d.border==='0px'),JSON.stringify(dimensions));
};
try{
  await visit('/');const hero=page.locator('[data-art-directed-hero]');await ready(hero);
  assert.equal(await page.locator('[data-preview-toggle]').count(),0);
  assert.equal(await hero.locator('iframe').count(),2);
  const desktop=await frameFor(hero),phone=await frameFor(hero,1);
  assert.equal(await desktop.evaluate(()=>innerWidth),1440);assert.equal(await phone.evaluate(()=>innerWidth),390);assert.equal(await phone.evaluate(()=>innerHeight),844);
  assert(await page.locator('[data-hero-screen-link]').evaluate(link=>link.inert));
  check('Homepage automatically embeds desktop and mobile websites with no activation button');
  for(const frame of[desktop,phone]){
    let point=await pointerAt(frame,frame.getByRole('button'));await page.mouse.click(point.x,point.y);
    assert.equal(await frame.getByRole('button').innerText(),'Clicked');
    point=await pointerAt(frame,frame.getByRole('heading',{name:'Interactive website',exact:true}));await page.mouse.move(point.x,point.y);
    await page.mouse.wheel(0,450);await page.waitForTimeout(250);const down=await frame.evaluate(()=>scrollY);assert(down>0);
    await page.mouse.wheel(0,-250);await page.waitForTimeout(250);assert(await frame.evaluate(()=>scrollY)<down);
  }
  check('Pointer clicks and wheel scrolling DOWN and UP reach both perspective device screens');
  await desktop.getByRole('button').focus();await page.keyboard.press('Enter');
  assert.equal(await desktop.getByRole('button').innerText(),'Clicked');
  const safety=await hero.locator('iframe').first().evaluate(frame=>({sandbox:frame.getAttribute('sandbox'),referrer:frame.referrerPolicy,lazy:frame.loading}));
  assert(!safety.sandbox.includes('allow-top-navigation'));assert.equal(safety.referrer,'no-referrer');assert.equal(safety.lazy,'lazy');
  check('Native keyboard interaction works; sandbox, lazy loading and no-referrer protections remain');
  for(const[width,height]of[[1920,1080],[1440,1000],[1024,900],[768,1024],[600,900],[390,844],[320,800]]){
    await page.setViewportSize({width,height});await page.waitForTimeout(120);
    // Keep the screens in view; offscreen previews intentionally release resources.
    await hero.locator('.device-composition').scrollIntoViewIfNeeded();await ready(hero);await alignment(hero);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Overflow '+width);
    await page.screenshot({path:'.preview/default-preview-hero-'+width+'.png',fullPage:true});
  }
  check('Screen scaling remains aligned without overflow at seven desktop/tablet/mobile widths');
  await page.setViewportSize({width:1440,height:1000});
  await page.locator('[data-hero-select="2"]').click();
  await page.waitForFunction(()=>document.querySelector('[data-art-directed-hero]').getAttribute('aria-busy')==='false');
  assert.equal(await page.locator('iframe').count(),0);
  assert.equal(await hero.locator('.live-preview-note a').getAttribute('href'),'https://davispestsol.co.nz/');
  assert(!await page.locator('[data-hero-screen-link]').evaluate(link=>link.inert));
  await page.locator('[data-hero-select="1"]').click();await ready(hero);assert.equal(await page.locator('iframe').count(),2);
  assert((await page.locator('iframe').first().getAttribute('src')).includes('tastar.com.au'));
  await page.evaluate(()=>{const spacer=document.createElement('div');spacer.style.height='1200px';document.body.append(spacer);scrollTo(0,document.documentElement.scrollHeight);});
  await page.waitForFunction(()=>document.querySelectorAll('iframe').length===0);
  check('Project changes reload eligible previews, Davis stays static, and offscreen frames unload');
  await visit('/work/');const panel=page.locator('.explorer-detail');
  for(const[index,project]of portfolioData().projects.entries()){
    await page.locator('[data-project-index="'+index+'"]').click();
    await panel.locator('[data-preview-screen]').scrollIntoViewIfNeeded();
    if(project.livePreview.enabled){await ready(panel);assert.equal(await panel.locator('iframe').count(),1);assert.equal(await panel.locator('iframe').getAttribute('src'),project.url);assert.equal(await(await frameFor(panel)).evaluate(()=>innerWidth),1440);await alignment(panel);}
    else{await page.waitForTimeout(150);assert.equal(await panel.locator('iframe').count(),0);}
    if(project.url)assert.equal(await panel.getByRole('link',{name:/Visit website|View public preview/i}).last().getAttribute('href'),project.url);
  }
  check('All fourteen explorer projects automatically use ten compatible sites or four static fallbacks; visit links preserved');
  await page.setViewportSize({width:390,height:844});await visit('/work/');
  const card=page.locator('[data-mobile-project-index="0"]');await card.locator('[data-preview-screen]').scrollIntoViewIfNeeded();await ready(card);
  assert.equal(await(await frameFor(card)).evaluate(()=>innerWidth),390);await alignment(card);
  const farCard=page.locator('[data-mobile-project-index="13"]');assert.equal(await farCard.locator('iframe').count(),0);
  await page.locator('.explorer-search input').fill('TASTAR');
  const tastarCard=page.locator('[data-live-preview="tastar"]').filter({visible:true});await tastarCard.locator('[data-preview-screen]').scrollIntoViewIfNeeded();await ready(tastarCard);
  assert.equal(await card.locator('iframe').count(),0);
  await page.screenshot({path:'.preview/default-preview-explorer-phone.png',fullPage:true});
  check('Mobile viewport is automatic; hidden and offscreen cards do not keep live iframes');
  for(const width of[1440,390,320])for(const route of['/','/work/']){
    await page.setViewportSize({width,height:900});await visit(route);await page.waitForTimeout(450);
    const result=await new AxeBuilder({page}).exclude('iframe').withTags(['wcag2a','wcag2aa','wcag21aa','wcag22aa']).analyze();
    assert.deepEqual(result.violations.map(v=>({id:v.id,targets:v.nodes.map(n=>n.target)})),[]);
  }
  check('Portfolio axe checks pass at desktop, mobile and 320px reflow widths; third-party documents excluded');
  const touchContext=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  await touchContext.route('https://**',route=>route.fulfill({body:fixture,contentType:'text/html'}));const touchPage=await touchContext.newPage();await touchPage.goto(base+'/work/');
  const touchCard=touchPage.locator('[data-mobile-project-index="0"]');await touchCard.locator('[data-preview-screen]').scrollIntoViewIfNeeded();await touchCard.locator('.is-loaded iframe').waitFor();await touchPage.waitForTimeout(1200);
  const touchFrame=await(await touchCard.locator('iframe').elementHandle()).contentFrame();const tap=await pointerAt(touchFrame,touchFrame.getByRole('button'));await touchPage.touchscreen.tap(tap.x,tap.y);assert.equal(await touchFrame.getByRole('button').innerText(),'Clicked');
  const cdp=await touchContext.newCDPSession(touchPage),box=await touchCard.locator('[data-preview-screen]').boundingBox(),x=box.x+box.width/2,y=Math.min(box.y+box.height-15,800);
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
  for(let step=1;step<=6;step++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-step*20}]});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await touchPage.waitForTimeout(250);assert(await touchFrame.evaluate(()=>scrollY>0));await touchPage.screenshot({path:'.preview/default-preview-touch.png'});await touchContext.close();
  check('Emulated mobile touch taps and drag scrolling work without an activation button');
  const noJsContext=await browser.newContext({javaScriptEnabled:false,viewport:{width:390,height:844}}),noJsPage=await noJsContext.newPage();
  for(const route of['/','/work/']){await noJsPage.goto(base+route);assert.equal(await noJsPage.locator('iframe').count(),0);assert(await noJsPage.locator('main img').first().isVisible());}
  await noJsContext.close();check('JavaScript-disabled screenshot and navigation fallback remains available');
  await page.setViewportSize({width:1440,height:1000});await context.unroute('https://**');await context.route('https://**',()=>{});await page.clock.install();await visit('/');await page.clock.runFor(1500);
  await page.locator('iframe').first().waitFor({state:'attached'});
  await page.clock.fastForward(28000);assert.equal(await page.locator('iframe').count(),0);assert.match(await page.locator('[data-preview-status]').innerText(),/could not load/);assert(await page.locator('[data-hero-screen-link]').isVisible());await page.clock.resume();
  check('A stalled external load leaves the static screenshot available');
  assert.deepEqual(errors,[]);check('No portfolio JavaScript runtime errors in affected flows');
}finally{writeFileSync('.preview/live-preview-qa.json',JSON.stringify({checks,errors,environment:'Windows / installed Chrome / Playwright; local response fixtures for interactions; real public URL checks recorded separately'},null,2));await context.close();await browser.close();}
