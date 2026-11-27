// Puppeteer check for the finder + trim quiz. Usage: node test-trim.js [baseUrl] [shotPrefix]
const P=require('puppeteer-core');const B=process.argv[2]||'http://localhost:3461',PFX=process.argv[3]||'local';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
(async()=>{const b=await P.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
for(const [vw,vh,tag] of [[412,915,'phone'],[1024,1366,'ipad']]){
 const p=await b.newPage();await p.setViewport({width:vw,height:vh,isMobile:vw<500,hasTouch:true,deviceScaleFactor:vw<500?2:1});
 const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto(B+'/finder',{waitUntil:'networkidle0'});await p.waitForFunction(()=>!document.getElementById('startBtn').disabled);
 await p.click('#startBtn');const qtexts=[];
 while(await p.$('.choice')){const t=await p.$eval('h2',e=>e.textContent);const st=await p.$eval('.step',e=>e.textContent).catch(()=>'');
  if(await p.$('.selected-model'))break;qtexts.push(t+' ['+st+']');await p.click('.choice');await sleep(60)}
 ok(!qtexts.some(t=>/weekly payment/i.test(t)),`${tag}: stage1 has no weekly-payment question (${qtexts.length} qs: ${qtexts.map(t=>t.split(' [')[1]).join(',')})`);
 const picked=await p.$eval('[data-pick]',e=>e.dataset.pick);await p.click('[data-pick]');await sleep(100);
 while(await p.$('.choice')){await p.click('.choice');await sleep(60)}
 const href=await p.$eval('#trimHelpBtn',e=>e.getAttribute('href')).catch(()=>null);
 ok(href===`/finder/trim?model=${picked}`,`${tag}: final finder screen has trim button -> ${href}`);
 await p.screenshot({path:`screens/${PFX}-${tag}-finder-final.png`});
 await p.click('#trimHelpBtn');await p.waitForSelector('#goBtn');
 const sel=await p.$eval('.selected-model',e=>e.textContent);ok(/Outlander|RVR|Eclipse/.test(sel),`${tag}: trim quiz preloaded with ${sel}`);
 await p.screenshot({path:`screens/${PFX}-${tag}-trim-intro.png`});
 // Run every model through the UI with a mixed answer pattern
 const models=await p.evaluate(()=>TrimCore.DATA.models.map(m=>m.id));
 for(const id of models){await p.goto(B+'/finder/trim?model='+id,{waitUntil:'networkidle0'});await p.waitForSelector('#goBtn');await p.click('#goBtn');
  let n=0,qs=[];while(!(await p.$('#trimResult'))&&n<12){n++;qs.push(await p.$eval('h2',e=>e.textContent));
   const multi=await p.$('.choice.multi');const ch=await p.$$('.choice');
   if(multi){await ch[n%ch.length].click();if(ch.length>2)await ch[(n+1)%ch.length].click();
     if(id==='outlander-2027'&&n===4)await p.screenshot({path:`screens/${PFX}-${tag}-trim-question-multi.png`});await p.click('#nextBtn')}
   else{if(id==='outlander-2027'&&n===2)await p.screenshot({path:`screens/${PFX}-${tag}-trim-question.png`});await ch[Math.min(ch.length-1,n%3)].click()}await sleep(50)}
  const rec=await p.$eval('.rec-name',e=>e.textContent).catch(()=>null);ok(!!rec,`${tag}: ${id} ${qs.length} questions -> ${rec}`);
  if(tag==='phone')console.log('   Q:',qs.join(' | '));
  if(id==='outlander-2027'||id==='outlander-phev-2026')await p.screenshot({path:`screens/${PFX}-${tag}-trim-result-${id}.png`,fullPage:true});}
 // Exhaustive logic check in-page: every single-choice combination x a few multi patterns
 const res=await p.evaluate(()=>{const out=[];for(const m of TrimCore.DATA.models){const qs=TrimCore.questionsFor(m);let combos=[[]];
   for(const q of qs){const alts=q.type==='multi'?[[],q.options.map((_,i)=>i),[0]]:q.options.map((_,i)=>i);combos=combos.flatMap(c=>alts.map(a=>c.concat([a])))}
   const recs={};let bad=0;for(const c of combos){const r=TrimCore.recommend(m,c);if(!r||!r.rec)bad++;else recs[r.rec.name]=(recs[r.rec.name]||0)+1}
   out.push({id:m.id,combos:combos.length,bad,trims:m.trims.length,reached:Object.keys(recs).length,recs})}return out});
 for(const r of res)ok(r.bad===0,`${tag}: ${r.id} ${r.combos} answer combos all recommend a trim; ${r.reached}/${r.trims} trims reachable ${JSON.stringify(r.recs)}`);
 // no-param picker
 await p.goto(B+'/finder/trim',{waitUntil:'networkidle0'});const cards=await p.$$eval('[data-model]',e=>e.length);ok(cards===7,`${tag}: picker shows ${cards} models`);
 await p.screenshot({path:`screens/${PFX}-${tag}-trim-picker.png`,fullPage:true});
 ok(errs.length===0,`${tag}: no page errors ${errs.join(';')}`);await p.close()}
await b.close();console.log(fails?`${fails} FAILED`:'ALL PASS');process.exit(fails?1:0)})();
