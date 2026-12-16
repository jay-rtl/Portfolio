import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
const base=process.env.PREVIEW_URL||'http://localhost:4322';
const browser=await chromium.launch({channel:'chrome',headless:true});
const page=await browser.newPage({viewport:{width:1440,height:1000},reducedMotion:'reduce'});
const checks=[];
const pointFor=async(frame,point)=>(await frame.frameElement()).evaluate((element,point)=>{
  const scale=Number(element.style.transform.match(/scale\(([^)]+)\)/)[1]);
  const marker=document.createElement('span');Object.assign(marker.style,{position:'absolute',left:point.x*scale+'px',top:point.y*scale+'px',width:'0',height:'0',pointerEvents:'none'});element.parentElement.append(marker);const r=marker.getBoundingClientRect();marker.remove();return{x:r.x,y:r.y};
},point);
try {
  await page.goto(base+'/');
  for(const[index,slug,anchor]of[[0,'quality-general-services','#intro'],[1,'tastar','#services']]) {
    if(index)await page.locator('[data-hero-select="'+index+'"]').click();
    await page.locator('.device-composition').scrollIntoViewIfNeeded();
    await page.waitForFunction(()=>document.querySelectorAll('.is-loaded iframe').length===2);
    await page.waitForTimeout(1500);
    const frames=await Promise.all((await page.locator('iframe').elementHandles()).map(element=>element.contentFrame()));
    for(const[device,frame]of frames.entries()) {
      assert.equal(await frame.evaluate(()=>innerWidth),device?390:1440);
      const point=await pointFor(frame,{x:device?220:700,y:device?300:400});
      await page.mouse.move(point.x,point.y);await page.mouse.wheel(0,600);await page.waitForTimeout(800);
      const down=await frame.evaluate(()=>scrollY);assert(down>0,slug+' '+device+' down');
      await page.mouse.wheel(0,-400);await page.waitForTimeout(800);assert(await frame.evaluate(()=>scrollY)<down,slug+' '+device+' up');
      await frame.evaluate(()=>scrollTo({top:0,behavior:'instant'}));
    }
    const link=frames[0].locator('a[href="'+anchor+'"]').first();
    const point=await pointFor(frames[0],await link.evaluate(element=>{const r=element.getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2};}));
    await page.mouse.click(point.x,point.y);await page.waitForTimeout(1000);
    assert(await frames[0].evaluate(()=>scrollY>0||location.hash.length>1),'Public anchor click '+slug);
    await frames[0].evaluate(()=>scrollTo({top:0,behavior:'instant'}));await page.waitForTimeout(250);
    for(const width of[1440,768,390]) {
      await page.setViewportSize({width,height:1000});await page.locator('.device-composition').scrollIntoViewIfNeeded();await page.waitForTimeout(300);
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      await page.screenshot({path:'.preview/default-public-'+slug+'-'+width+'.png',fullPage:true});
    }
    await page.setViewportSize({width:1440,height:1000});
    checks.push(slug+': real public iframe content, both device wheel directions, desktop anchor interaction, and desktop/tablet/mobile screenshots');
    console.log('PASS:',checks.at(-1));
  }
  await page.locator('[data-hero-select="2"]').click();await page.waitForTimeout(300);
  assert.equal(await page.locator('iframe').count(),0);
  assert.equal(await page.locator('.live-preview-note a').getAttribute('href'),'https://davispestsol.co.nz/');
  checks.push('Davis retains screenshot and real live URL; embedding restriction respected');
} finally {
  writeFileSync('.preview/live-preview-public-qa.json',JSON.stringify({checks},null,2));await browser.close();
}
