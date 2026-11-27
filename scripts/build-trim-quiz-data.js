#!/usr/bin/env node
// Builds public/finder/trim-data.json for the customer-facing trim quiz (/finder/trim).
// Facts come only from /workspace/mits-data/all-models.json (Mitsubishi Canada sources, retrieved Nov 2026)
// and the finder's own finder-data.json (names, images, links, build codes).
// The per-trim feature flags below were set by hand from each trim's headline_features /
// adds_over_trim_below in all-models.json (and the brochure notes about which trim a GT/NOIR builds on).
const fs = require('fs'), path = require('path');
const SRC = process.env.MITS || '/workspace/mits-data/all-models.json';
const FINDER = path.join(__dirname, '../public/finder/finder-data.json');
const OUT = path.join(__dirname, '../public/finder/trim-data.json');
const src = require(SRC), finder = require(FINDER);

// Feature flags each trim ADDS over the trim it is built on (buildsOn = index; default previous trim).
const FLAGS = {
  'outlander-phev-2026': [
    { add:['awd','acc'] },
    { add:['sunroof','heatWheel','keyless','liftgate','wireless'] },
    { add:['synth','nav','cam360'] },
    { add:['heatRear','vent','memory','leather'] },
    { add:['accPlus','hud','premiumAudio'] },
    { add:['semiAniline','massage'] },
    { add:['noir'] },
  ],
  'outlander-2026': [
    { add:['awd','heatFront'] },
    { add:['sunroof','heatWheel','keyless','liftgate','wireless'] },
    { add:['acc','synth','nav','cam360'] },
    { add:['heatRear','vent','memory','leather'] },
    { add:['accPlus','hud','premiumAudio'] },
    { add:['semiAniline'] },
    { add:['noir'] },
  ],
  'outlander-2027': [
    { add:['awd','heatFront','bsw'] },
    { add:['sunroof','heatWheel','keyless','liftgate','wireless'] },
    { add:['acc','synth','nav','cam360'] },
    { add:['heatRear','vent','memory','leather'] },
    { add:['accPlus','hud','premiumAudio'] },
    { add:['semiAniline'] },
    { add:['noir','semiAniline'], buildsOn:4 },
  ],
  'eclipse-cross-2026': [
    { add:['awd','heatFront'] },
    { add:['bsw','keyless','heatWheel','liftgate'] },
    { add:['acc','cam360','hud','heatRear','synth','noir'] },
    { add:['acc','cam360','hud','heatRear','sunroof','leather','premiumAudio','remoteStart'], buildsOn:1,
      adds:['Power panoramic sunroof with dual sunshades','Leather-appointed seats','Power driver\u2019s seat and 4-way power front passenger seat','Mitsubishi Power Sound System, 8 speakers','Remote engine starter','Adaptive Cruise Control','Lane Departure Warning','Multi View Camera System','Head-Up Display','Heated 2nd-row seats','Auto-dimming rearview mirror with HomeLink','Auto up/down power windows all round'] },
  ],
  'eclipse-sportback-2027': [
    { add:['heatFront','heatWheel','heatRear','synth','keyless','acc','accPlus','cam360','wireless','nav','bsw'] },
    { add:['sunroof','premiumAudio','liftgate'] },
  ],
  'rvr-2026': [
    { add:['heatFront'] },
    { add:['awd'] },
    { add:['bsw'] },
    { add:['keyless','heatWheel','synth'] },
    { add:['sunroof','noir'] },
    { add:['sunroof','leather','premiumAudio','remoteStart'], buildsOn:3,
      adds:['Forward Collision Mitigation and Lane Departure Warning','Auto LED high beams','Leather-appointed seats','6-way power driver\u2019s seat','710-watt Rockford Fosgate Punch audio, 9 speakers incl. 10-in subwoofer','Remote engine starter','Auto-dimming rearview mirror with HomeLink','Panoramic fixed glass sunroof with sunshade','Black headliner','Cargo cover'] },
  ],
  'rvr-2027': [
    { add:['heatFront'] },
    { add:['awd'] },
    { add:['bsw','keyless','heatWheel'] },
    { add:['synth'] },
    { add:['sunroof','noir'] },
    { add:['sunroof','leather','remoteStart'], buildsOn:3 },
  ],
};
const AUDIO = {
  'outlander-phev-2026':'Yamaha Ultimate 12-speaker audio',
  'outlander-2026':'Yamaha Ultimate 12-speaker audio',
  'outlander-2027':'Dynamic Sound Yamaha Ultimate 12-speaker audio',
  'eclipse-cross-2026':'Mitsubishi Power Sound System, 8 speakers',
  'eclipse-sportback-2027':'BOSE Premium Sound, 10 speakers',
  'rvr-2026':'Rockford Fosgate Punch audio, 9 speakers with subwoofer',
};
const TOW = {
  'outlander-phev-2026':'Every Outlander PHEV trim is rated to tow up to 680 kg (1,500 lb).',
  'outlander-2026':'Every 2026 Outlander trim is rated to tow up to 907 kg (2,000 lb).',
  'outlander-2027':'Every 2027 Outlander trim is rated to tow up to 907 kg (2,000 lb), with Trailer Stability Assist standard.',
  'eclipse-cross-2026':'Every Eclipse Cross trim is rated to tow up to 907 kg (2,000 lb) with 2 people aboard, or 680 kg (1,500 lb) with 5 people aboard.',
  'eclipse-sportback-2027':'Mitsubishi Canada hasn\u2019t published a towing rating for the Eclipse Sportback, so please talk to us before planning to tow with it.',
  'rvr-2026':'The RVR isn\u2019t rated for towing. If towing matters, ask us about the Outlander or Eclipse Cross.',
  'rvr-2027':'The RVR isn\u2019t rated for towing. If towing matters, ask us about the Outlander or Eclipse Cross.',
};
const CHARGE = {
  'outlander-phev-2026':{
    range:'Up to 72 km of electric driving, and up to 690 km total range with the gas engine.',
    l2:'A Level 2 (240V) home charger fills the battery in about 6.5 hours, so overnight charging is easy.',
    l1:'A regular 120V outlet works too: about 16.5 hours for a full charge, and the gas engine is always there as backup.',
    pub:'Every trim has a DC quick-charge port: about 29 minutes to 80% at a CHAdeMO fast charger.',
    none:'No problem: the Outlander PHEV drives as a regular hybrid when it isn\u2019t charged, and every trim has a DC quick-charge port for when you can plug in.'
  },
  'eclipse-sportback-2027':{
    range:'Up to 454 km of estimated range from a 75 kWh battery.',
    l2:'At home on 240V Level 2 (30A): about 6.5 hours from 20 to 80%, or about 11.5 hours from 10 to 100%. A portable Level 1/Level 2 cord is included.',
    l1:'The included portable cord also plugs into a regular 120V outlet. That is slow for daily driving, so most owners add a Level 2 charger.',
    pub:'It has a NACS port with Tesla Supercharger access: up to 150 kW, about 35 minutes from 10 to 80%.',
    none:'An EV works best with reliable charging. Public fast charging (NACS, Tesla Supercharger access, about 35 minutes from 10 to 80%) is an option, but let\u2019s talk through your routine first.'
  }
};
const clean = s => String(s)
  .replace(/\s*\((?:[^()]*(?:brochure|spec page|price ladder|new to SE for 2027|inference)[^()]*)\)/gi,'')
  .replace(/^FAST-Key$/,'FAST-Key keyless entry')
  .replace(/^ACC with Stop & Go$/,'Adaptive Cruise Control with Stop & Go')
  .replace(/^3-zone climate$/,'3-zone automatic climate control')
  .trim();
const skip = s => /brochure only|\(brochure\)|carried over|^Keeps /i.test(s);
const out = { source:'Mitsubishi Canada model, spec and brochure pages, as compiled for Tricity Mitsubishi (retrieved ' + src.meta.retrieved + ')',
  msrpNote:'MSRP is Mitsubishi Canada\u2019s suggested retail price before freight & PDI, fees and taxes. Prices can change; dealer may sell for less.',
  dealer: finder.dealer, links: finder.links, models: [] };
for (const fm of finder.models){
  const sm = src.models.find(x=>x.id===fm.id);
  const flags = FLAGS[fm.id];
  if (!sm || !flags || flags.length!==fm.trims.length || sm.trims.length!==fm.trims.length) throw new Error('mismatch '+fm.id);
  const feats = [];
  const trims = fm.trims.map((t,i)=>{
    const s = sm.trims[i], f = flags[i];
    if (s.msrp!==t.msrp) throw new Error('msrp mismatch '+fm.id+' '+t.name);
    const on = i===0 ? null : (f.buildsOn!=null ? f.buildsOn : i-1);
    const set = new Set([...(on==null?[]:feats[on]), ...f.add]);
    if (set.has('leather')) set.add('synth');
    if (set.has('semiAniline')) { set.add('leather'); set.add('synth'); }
    if (set.has('accPlus')) set.add('acc');
    feats[i] = [...set];
    const rawAdds = f.adds || (i===0 ? s.headline_features : s.adds_over_trim_below);
    return { name:t.name, short:s.name, msrp:t.msrp, drive:t.drive, buildModelCode:t.buildModelCode, inventoryTrim:t.inventoryTrim,
      buildsOn: on, features: feats[i], adds: rawAdds.filter(x=>!skip(x)).map(clean) };
  });
  out.models.push({ id:fm.id, family:fm.family, name:fm.name, year:fm.year, yearLabel:fm.yearLabel, image:fm.image,
    seats:fm.seats, powertrain:fm.powertrain, inventoryModel:fm.inventoryModel, buildAndPriceUrl:fm.buildAndPriceUrl,
    audioLabel: AUDIO[fm.id] || null, towing: TOW[fm.id], charging: CHARGE[fm.id] || null, trims });
}
fs.writeFileSync(OUT, JSON.stringify(out, null, 1));
console.log('wrote', OUT, out.models.map(m=>m.id+':'+m.trims.length).join(' '));
