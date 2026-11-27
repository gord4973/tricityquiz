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
 const picks=await p.$$eval('[data-pick]',es=>es.map(e=>({id:e.dataset.pick,href:e.getAttribute('href'),txt:e.textContent.trim(),h:e.getBoundingClientRect().height,w:e.scrollWidth<=e.clientWidth+1})));
 ok(picks.length===2&&picks.every(x=>x.href===`/finder/trim?model=${x.id}`&&/^Choose the .+, and help me choose a trim level$/.test(x.txt)&&x.w),`${tag}: match buttons -> ${picks.map(x=>x.txt+' => '+x.href+' h'+Math.round(x.h)).join(' | ')}`);
 const fdisc=await p.$eval('.pay-disclaimer',e=>e.textContent).catch(()=>'');ok(/comparison purposes only/.test(fdisc)&&/do not include applicable taxes or other fees/.test(fdisc),`${tag}: match-card payment disclaimer present`);
 const cardWk=await p.evaluate(()=>DATA.models.map(m=>[m.id,(modelCard({model:m,why:''},'x').match(/approx\. (\$[\d,.]+) \/ week/)||[])[1]]));
 ok(!(await p.$('#trimHelpBtn')),`${tag}: old red trim button removed`);
 const el=await p.$('[data-pick]');await el.evaluate(e=>e.scrollIntoView({block:'center'}));await sleep(200);
 await p.screenshot({path:`screens/${PFX}-${tag}-finder-final.png`});
 await Promise.all([p.waitForNavigation({waitUntil:'networkidle0'}),el.click()]);await p.waitForSelector('#goBtn');
 const sel0=await p.$eval('.selected-model',e=>e.textContent);ok(sel0.includes(picks[0].id.includes('rvr')?'RVR':sel0.split(' · ')[0].slice(5)),`${tag}: clicked ${picks[0].id} -> trim quiz on ${sel0}`);
 const obt=await p.$eval('#otherBtn',e=>e.textContent);ok(obt==='Back to your matches',`${tag}: trim intro from finder offers '${obt}'`);await Promise.all([p.waitForNavigation({waitUntil:'networkidle0'}),p.click('#otherBtn')]);await sleep(400);const back=await p.$$eval('[data-pick]',e=>e.length).catch(()=>0);ok(back===2,`${tag}: browser Back returns to the matches screen (${back} cards)`);
 await p.goto(B+'/finder/trim?model='+picks[0].id,{waitUntil:'networkidle0'});
 const trimWk=await p.evaluate(()=>{const F=new Intl.NumberFormat('en-CA',{style:'currency',currency:'CAD',minimumFractionDigits:2,maximumFractionDigits:2});return TrimCore.DATA.models.map(m=>[m.id,F.format(TrimCore.weekly(m,m.trims[0]))])});
 for(const [id,w] of cardWk){const t=(trimWk.find(x=>x[0]===id)||[])[1];ok(w&&w===t,`${tag}: ${id} match card ${w}/wk == trim tool base trim ${t}/wk`)}
await p.waitForSelector('#goBtn');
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
  const pay=await p.evaluate(()=>({price:document.querySelector('.result-card .price').textContent,note:(document.querySelector('.pay-note')||{}).textContent||'',h:[...document.querySelectorAll('.result-card h3.sub')].map(e=>e.textContent).join(' / '),up:(document.querySelector('.move-up')||{}).textContent||''}));
  ok(/approx\. \$[\d,]+\.\d\d \/ week†/.test(pay.price)&&/comparison purposes only/.test(pay.note)&&/include freight & PDI.*do not include applicable taxes or other fees/.test(pay.note),`${tag}: ${id} payments: ${pay.price} | ${pay.h.split(' / ')[1]||''} | ${pay.up}`);
  if(tag==='phone')console.log('   Q:',qs.join(' | '));
  if(tag==='phone'&&id==='eclipse-sportback-2027')console.log('   DISCLAIMER:',pay.note);
  if(id==='outlander-2027'||id==='outlander-phev-2026')await p.screenshot({path:`screens/${PFX}-${tag}-trim-result-${id}.png`,fullPage:true});}
 // Exhaustive logic check in-page: every single-choice combination x a few multi patterns
 const res=await p.evaluate(()=>{const out=[];for(const m of TrimCore.DATA.models){const qs=TrimCore.questionsFor(m);let combos=[[]];
   for(const q of qs){const alts=q.type==='multi'?[[],q.options.map((_,i)=>i),[0]]:q.options.map((_,i)=>i);combos=combos.flatMap(c=>alts.map(a=>c.concat([a])))}
   const recs={};let bad=0;for(const c of combos){const r=TrimCore.recommend(m,c);if(!r||!r.rec)bad++;else recs[r.rec.name]=(recs[r.rec.name]||0)+1}
   out.push({id:m.id,combos:combos.length,bad,trims:m.trims.length,reached:Object.keys(recs).length,recs})}return out});
 for(const r of res)ok(r.bad===0,`${tag}: ${r.id} ${r.combos} answer combos all recommend a trim; ${r.reached}/${r.trims} trims reachable ${JSON.stringify(r.recs)}`);
 const exp=await p.evaluate(()=>{const ms=TrimCore.DATA.models;return ms.map(m=>[m.id,TrimCore.paymentsActive(m,new Date('2026-11-30T23:00:00-08:00')),TrimCore.paymentsActive(m,new Date('2026-12-01T00:30:00-08:00'))])});
 ok(exp.every(x=>x[1]===true&&x[2]===false),`${tag}: payments shown through Nov 30 and hidden from Dec 1 (PT) for all models`);
 // no-param picker
 await p.goto(B+'/finder/trim',{waitUntil:'networkidle0'});const cards=await p.$$eval('[data-model]',e=>e.length);ok(cards===7,`${tag}: picker shows ${cards} models`);
 for(const path of ['/trim','/finder/trim']){await p.goto(B+path,{waitUntil:'networkidle0'});await p.waitForSelector('#trimPicker');
  const pk=await p.evaluate(()=>({h1:document.querySelector('h1').textContent,title:document.title,cards:[...document.querySelectorAll('[data-model]')].map(e=>[e.dataset.model,e.querySelector('.mp-price').textContent,(e.querySelector('.mp-wk')||{}).textContent||'']),disc:(document.querySelector('.pay-disclaimer')||{}).textContent||'',link:(document.querySelector('.not-sure a')||{}).href||'',ov:document.documentElement.scrollWidth>innerWidth}));
  ok(pk.h1==='Choose your Model, get help with your trim'&&/Choose your Model/.test(pk.title),`${tag}: ${path} picker title "${pk.h1}"`);
  ok(pk.cards.length===7&&pk.cards.every(c=>{const w=(cardWk.find(x=>x[0]===c[0])||[])[1];return /From \$[\d,]+ MSRP/.test(c[1])&&c[2]===`approx. ${w} / week†`}),`${tag}: ${path} 7 cards, weekly equals match cards: ${pk.cards.map(c=>c[0]+' '+c[2].replace('approx. ','')).join(', ')}`);
  ok(/comparison purposes only/.test(pk.disc)&&/do not include applicable taxes or other fees/.test(pk.disc)&&/\/finder$/.test(pk.link)&&!pk.ov,`${tag}: ${path} disclaimer, finder link, no horizontal overflow`);
  if(path==='/trim')await p.screenshot({path:`screens/${PFX}-${tag}-trim-picker.png`,fullPage:true});
  if(path==='/trim'&&tag==='phone')await p.screenshot({path:`screens/${PFX}-phone-trim-picker-top.png`});
  await p.click('[data-model="outlander-2027"]');await p.waitForSelector('#goBtn');
  ok((await p.evaluate(()=>location.pathname+location.search))===`${path}?model=outlander-2027`&&(await p.$eval('#otherBtn',e=>e.textContent))==='Choose a different model',`${tag}: ${path} card -> ${await p.evaluate(()=>location.pathname+location.search)}`);
  await p.click('#goBtn');await p.waitForSelector('.choice');await p.click('#backBtn');await p.waitForSelector('#goBtn');await p.click('#otherBtn');await p.waitForSelector('#trimPicker');
  ok((await p.evaluate(()=>location.pathname+location.search))===path,`${tag}: ${path} in-app Back returns to picker`);
  await p.click('[data-model="rvr-2027"]');await p.waitForSelector('#goBtn');await p.goBack();await p.waitForSelector('#trimPicker');
  ok((await p.$$eval('[data-model]',e=>e.length))===7,`${tag}: ${path} browser Back returns to picker`);}
 await p.screenshot({path:`screens/${PFX}-${tag}-trim-picker.png`,fullPage:true});
 ok(errs.length===0,`${tag}: no page errors ${errs.join(';')}`);await p.close()}
await b.close();console.log(fails?`${fails} FAILED`:'ALL PASS');process.exit(fails?1:0)})();
