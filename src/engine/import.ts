import type { Project, SurveyPoint, ProfilePoint } from './types';
export function chainage(value:string):number {
  const v=value.trim();
  if(/^\d+\+\d{1,3}(\.\d+)?$/.test(v)) {const [a,b]=v.split('+');return +a*1000 + +b;}
  if(!/^\d+(\.\d+)?$/.test(v))throw new Error(`Invalid chainage: ${value}`);
  return +v;
}
export function readCsv(text:string):string[][] {
  text=text.replace(/^\uFEFF/,'');
  const rows:string[][]=[];let row:string[]=[],cell='',quoted=false;
  for(let i=0;i<text.length;i++) {
    const c=text[i];
    if(c==='"') {if(quoted&&text[i+1]==='"'){cell+='"';i++;}else if(quoted||cell==='')quoted=!quoted;else throw new Error('Malformed CSV quote.');}
    else if(c===','&&!quoted){row.push(cell);cell='';}
    else if((c==='\n'||c==='\r')&&!quoted){if(c==='\r'&&text[i+1]==='\n')i++;row.push(cell);if(row.some(x=>x.trim()))rows.push(row);row=[];cell='';}
    else cell+=c;
  }
  if(quoted)throw new Error('Unclosed CSV quote.');
  row.push(cell);if(row.some(x=>x.trim()))rows.push(row);
  if(rows.length<2)throw new Error('CSV requires a header and data.');
  if(rows.some(r=>r.length!==rows[0].length))throw new Error('CSV rows have inconsistent column counts.');
  return rows;
}
function records(text:string,headers:string[]) {
  const [head,...rows]=readCsv(text); const h=head.map(x=>x.trim());
  if(new Set(h).size!==h.length)throw new Error('Duplicate CSV columns.');
  headers.forEach(k=>{if(!h.includes(k))throw new Error(`Missing ${k}. Use metric columns ending in _m; coordinate imports are not supported in release 1.`);});
  if(h.some(k=>/(_ft|_feet|_cm)$/.test(k)))throw new Error('Unknown units: metres required.');
  return rows.map(row=>Object.fromEntries(h.map((k,i)=>[k,row[i].trim()])));
}
const number=(v:string,k:string)=>{if(v===''||!Number.isFinite(Number(v)))throw new Error(`Missing or invalid ${k}.`);return Number(v);};
export function parseSurvey(text:string):SurveyPoint[] {
  const data=records(text,['point_id','chainage_m','offset_m','ground_rl_m','source']).map(r=>({point_id:r.point_id,chainage_m:chainage(r.chainage_m),offset_m:number(r.offset_m,'offset_m'),ground_rl_m:number(r.ground_rl_m,'ground_rl_m'),source:r.source}));
  if(data.length>50000)throw new Error('Limit: 50,000 survey points.');
  const seen=new Set<string>(),ids=new Set<string>(),counts=new Map<number,number>();
  for(const p of data){const key=`${p.chainage_m}/${p.offset_m}`;if(seen.has(key))throw new Error(`Duplicate offset at chainage ${p.chainage_m}.`);seen.add(key);if(!p.source||!p.point_id||ids.has(p.point_id))throw new Error('Point IDs must be unique and source must be supplied.');ids.add(p.point_id);counts.set(p.chainage_m,(counts.get(p.chainage_m)||0)+1);}
  if(counts.size<2||counts.size>500||[...counts.values()].some(n=>n<2))throw new Error('Supply 2–500 sections with at least two offsets each.');
  return data.sort((a,b)=>a.chainage_m-b.chainage_m||a.offset_m-b.offset_m);
}
export function parseProfile(text:string):ProfilePoint[] {
  const data=records(text,['chainage_m','formation_rl_m']).map(r=>({chainage_m:chainage(r.chainage_m),formation_rl_m:number(r.formation_rl_m,'formation_rl_m')})).sort((a,b)=>a.chainage_m-b.chainage_m);
  if(data.length<2||new Set(data.map(x=>x.chainage_m)).size!==data.length)throw new Error('Formation needs at least two unique chainages.');
  return data;
}
export function csv(rows:unknown[][]):string {return rows.map(r=>r.map(v=>{let s=String(v??'');if(/^[=+@]/.test(s)||/^-[^\d.]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"';}).join(',')).join('\n');}
export function validateProject(p:Project):void {
  if(!p||p.version!==1||typeof p.name!=='string'||!p.name.trim()||typeof p.provenance!=='string')throw new Error('Invalid project identity/version.');
  if(!Array.isArray(p.survey)||!Array.isArray(p.profile)||!Array.isArray(p.borrow)||!Array.isArray(p.waste)||!Array.isArray(p.routes))throw new Error('Missing project data.');
  parseSurvey(csv([['point_id','chainage_m','offset_m','ground_rl_m','source'],...p.survey.map(q=>[q.point_id,q.chainage_m,q.offset_m,q.ground_rl_m,q.source])]));
  parseProfile(csv([['chainage_m','formation_rl_m'],...p.profile.map(q=>[q.chainage_m,q.formation_rl_m])]));
  const v=p.params;if(!v||Object.values(v).some(x=>typeof x==='number'&&!Number.isFinite(x)))throw new Error('Parameters must be finite.');
  for(const k of ['leftWidth','rightWidth','cutSlope','fillSlope','maxGap','loose','compacted','truckCapacity'] as const)if(!(v[k]>0))throw new Error(`${k} must be positive.`);
  for(const k of ['rate','handling','maxHaul','excavationRate','compactionRate','payload','density'] as const)if(!(v[k]>=0))throw new Error(`${k} must be nonnegative.`);
  if(!(v.reuse>=0&&v.reuse<=1)||!['aea','prismoidal'].includes(v.method)||!Number.isFinite(v.shift)||!Number.isFinite(v.leftCrossfall)||!Number.isFinite(v.rightCrossfall))throw new Error('Invalid material fraction, method or geometry.');
  if(!Number.isFinite(p.start)||!Number.isFinite(p.end)||p.start>=p.end)throw new Error('Invalid chainage limits.');
  if(typeof p.fillMaterial!=='string'||!p.fillMaterial)throw new Error('Fill material compatibility is required.');
  const ids=new Set<string>();
  for(const site of [...p.borrow,...p.waste]) {if(!site.id||ids.has(site.id)||!/^[A-Za-z][\w-]*$/.test(site.id)||/^[CF]\d+$/.test(site.id))throw new Error('Site IDs must be unique; C/F interval IDs are reserved.');ids.add(site.id);for(const k of ['chainage','capacity','unitCost','loose','compacted'] as const)if(!Number.isFinite(site[k])||site[k]<0)throw new Error(`Invalid site ${k}.`);if(site.loose===0||site.compacted===0||typeof site.material!=='string')throw new Error('Invalid site factors/material.');if(site.unsuitableBankCapacity!==undefined&&(!Number.isFinite(site.unsuitableBankCapacity)||site.unsuitableBankCapacity<0))throw new Error('Invalid unsuitable bank capacity.');}
  for(const r of p.routes){if(typeof r.source!=='string'||typeof r.target!=='string'||(r.prohibited!==undefined&&typeof r.prohibited!=='boolean'))throw new Error('Invalid route IDs.');for(const k of ['distance','rate','handling'] as const)if(r[k]!==undefined&&(!Number.isFinite(r[k])||r[k]!<0))throw new Error(`Invalid route ${k}.`);}
}
export function parseProject(text:string):Project {const p=JSON.parse(text) as Project;validateProject(p);return p;}
