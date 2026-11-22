/** Gate A: inspect the responsive prototype before product composition. */
import {promises as fs} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {launchChrome,pause} from './helpers/chrome.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),out=path.join(root,'qa/design');
const report={gate:'A',scope:'Design prototype only; no functional workflow claims',reviewer:'Independent product QA agent',in_app_browser:'Fresh root attempt failed before navigation: Cannot redefine property: process. Native Chrome CDP used.',checks:[],screenshots:[]};
const c=await launchChrome(root,out);
async function check(name,expression){const detail=await c.evaluate(expression),passed=typeof detail==='boolean'?detail:!!detail.passed;report.checks.push({name,passed,detail});if(!passed)throw new Error(name+': '+JSON.stringify(detail));}
try {
 report.browser=c.version;
 report.prototype_sha256=createHash('sha256').update(await fs.readFile(path.join(root,'design/index.html'))).digest('hex');
 report.tokens_sha256=createHash('sha256').update(await fs.readFile(path.join(root,'src/product/tokens.css'))).digest('hex');
 await c.command('Page.navigate',{url:c.base+'/design/index.html'});await c.waitFor('document.querySelector("[data-page=welcome]") && !document.querySelector("[data-page=welcome]").hidden');
 await check('Five primary destinations use one navigation region','document.querySelectorAll(".nav [data-view]").length===5');
 await check('First use explicitly offers blank, fictional and import choices',`document.querySelectorAll('[data-start]').length===2&&document.body.textContent.includes('fictional')&&document.querySelector('[data-page=welcome]').textContent.toLowerCase().includes('import')`);
 await check('Prototype is visibly labelled as a design illustration',`document.querySelector('.review-note').textContent.toLowerCase().includes('prototype')`);
 for(const view of ['welcome','overview','explore','compare','investigate','reports','methods','files']){
   await c.command('Page.navigate',{url:c.base+'/design/index.html?view='+view});await c.waitFor(`!document.querySelector('[data-page=${view}]').hidden`);
   await check('Desktop '+view+' stays inside viewport',`({passed:document.documentElement.scrollWidth<=innerWidth,width:innerWidth,scrollWidth:document.documentElement.scrollWidth})`);
   if(['welcome','overview','explore','investigate','reports'].includes(view)){const name='desktop_'+view+'.png';await c.screenshot(name);report.screenshots.push(name);}
 }
 await c.click('.nav [data-view="explore"]');await c.click('[data-explore="facilities"]');await check('Facility context is an Explore subview',`!document.getElementById('prototype-facilities').hidden&&document.getElementById('prototype-areas').hidden`);
 await c.click('.nav [data-view="investigate"]');await c.click('[data-investigate="assessments"]');await check('Assessment is an Investigate subview',`!document.getElementById('prototype-assessments').hidden&&document.getElementById('prototype-enquiries').hidden`);
 await c.click('.nav [data-view="reports"]');await c.click('[data-open-assessments]');await check('Report empty state opens the assessment subview',`!document.querySelector('[data-page=investigate]').hidden&&!document.getElementById('prototype-assessments').hidden`);
 await c.viewport(820,1180);await c.command('Page.navigate',{url:c.base+'/design/index.html?view=explore'});await pause(120);await check('Tablet layout has no page overflow','document.documentElement.scrollWidth<=innerWidth');await c.screenshot('tablet_explore.png');report.screenshots.push('tablet_explore.png');
 await c.viewport(390,844,true);
 for(const view of ['welcome','overview','explore','investigate','reports']){
   await c.command('Page.navigate',{url:c.base+'/design/index.html?view='+view});await c.waitFor(`!document.querySelector('[data-page=${view}]').hidden`);
   await check('Mobile '+view+' stays inside viewport',`({passed:document.documentElement.scrollWidth<=innerWidth,width:innerWidth,scrollWidth:document.documentElement.scrollWidth})`);
   if(['welcome','overview','explore'].includes(view)){const name='mobile_'+view+'.png';await c.screenshot(name);report.screenshots.push(name);}
 }
 await c.evaluate(`document.querySelector('.nav button').focus()`);await c.command('Input.dispatchKeyEvent',{type:'keyDown',key:'Tab',code:'Tab',windowsVirtualKeyCode:9});await c.command('Input.dispatchKeyEvent',{type:'keyUp',key:'Tab',code:'Tab',windowsVirtualKeyCode:9});
 await check('Keyboard-focused navigation has a visible outline',`document.activeElement.matches('.nav button')&&getComputedStyle(document.activeElement).outlineStyle!=='none'`);
 report.passed=report.checks.every(x=>x.passed)&&c.errors.length===0&&c.consoleErrors.length===0;
}catch(error){report.passed=false;report.error=error.stack;await c.screenshot('failure.png');}
finally{report.application_errors=c.errors;report.console_errors=c.consoleErrors;report.check_count=report.checks.length;await fs.writeFile(path.join(out,'browser_review.json'),JSON.stringify(report,null,2)+'\n');await c.close();}
console.log(JSON.stringify({passed:report.passed,checks:report.check_count,error:report.error||null}));if(!report.passed)process.exitCode=1;
