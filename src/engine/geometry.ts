import type { Point, Parameters, Section, SurveyPoint, ProfilePoint } from './types';
const EPS = 1e-9;
export function interpolate(points: Point[], x: number): number {
  if (points.length < 2 || x < points[0].x - EPS || x > points.at(-1)!.x + EPS) throw new Error('Interpolation outside supplied coverage.');
  for (let i = 1; i < points.length; i++) if (x <= points[i].x + EPS) {
    const a = points[i - 1], b = points[i];
    return a.y + (b.y - a.y) * (x - a.x) / (b.x - a.x);
  }
  return points.at(-1)!.y;
}
export function splitSurfaces(ground: Point[], design: Point[]): { x: number; ground: number; design: number }[] {
  const lo = Math.max(ground[0].x, design[0].x), hi = Math.min(ground.at(-1)!.x, design.at(-1)!.x);
  if (lo >= hi) return [];
  const xs = [...new Set([lo, hi, ...ground.map(p => p.x), ...design.map(p => p.x)].filter(x => x >= lo && x <= hi))].sort((a,b) => a-b);
  const roots: number[] = [];
  for (let i=1;i<xs.length;i++) {
    const a=xs[i-1],b=xs[i], da=interpolate(ground,a)-interpolate(design,a),db=interpolate(ground,b)-interpolate(design,b);
    if (da*db < 0) roots.push(a+(b-a)*da/(da-db));
  }
  return [...xs,...roots].sort((a,b)=>a-b).map(x=>({x,ground:interpolate(ground,x),design:interpolate(design,x)}));
}
export function areas(ground: Point[], design: Point[]) {
  const ps=splitSurfaces(ground,design); let cut=0,fill=0;
  for(let i=1;i<ps.length;i++) { const a=ps[i-1],b=ps[i],v=(b.x-a.x)*((a.ground-a.design)+(b.ground-b.design))/2; if(v>0)cut+=v;else fill-=v; }
  return {cut,fill};
}
function daylight(ground: Point[], edge: Point, side: -1|1, p: Parameters): Point | undefined {
  const d=interpolate(ground,edge.x)-edge.y;
  if(Math.abs(d)<EPS)return edge;
  const gradient=(d>0?1/p.cutSlope:-1/p.fillSlope);
  const outward=ground.filter(q=>side*(q.x-edge.x)>EPS).sort((a,b)=>side*(a.x-b.x));
  let prev=edge.x, pd=d;
  for(const q of outward) {
    const dy=q.y-(edge.y+Math.abs(q.x-edge.x)*gradient);
    if(pd*dy<=0) { const x=prev+(q.x-prev)*pd/(pd-dy);return {x,y:interpolate(ground,x)}; }
    prev=q.x;pd=dy;
  }
}
export function section(chainage: number, ground: Point[], rl: number, p: Parameters): Section {
  const warnings:string[]=[];
  const base={chainage,ground,rl,cut:null,fill:null,complete:false,warnings,design:[] as Point[]};
  if(ground.length<2||ground[0].x>-p.leftWidth||ground.at(-1)!.x<p.rightWidth) { warnings.push('Survey does not cover the formation edges.');return base; }
  const left={x:-p.leftWidth,y:rl-p.leftWidth*p.leftCrossfall/100},right={x:p.rightWidth,y:rl-p.rightWidth*p.rightCrossfall/100};
  const l=daylight(ground,left,-1,p),r=daylight(ground,right,1,p);
  if(!l||!r) { warnings.push('Daylight outside surveyed limits; section excluded from quantities.');return {...base,design:[left,{x:0,y:rl},right]}; }
  const design=[l,left,{x:0,y:rl},right,r].filter((q,i,all)=>i===0||q.x>all[i-1].x+EPS);
  return {...base,...areas(ground,design),design,complete:true,leftDaylight:l,rightDaylight:r};
}
export function formation(profile: ProfilePoint[], s:number, shift=0) { return interpolate(profile.map(q=>({x:q.chainage_m,y:q.formation_rl_m})),s)+shift; }
export function groupSurvey(survey:SurveyPoint[]) {
  const map=new Map<number,Point[]>();
  survey.forEach(q=>map.set(q.chainage_m,[...(map.get(q.chainage_m)||[]),{x:q.offset_m,y:q.ground_rl_m}]));
  return [...map].sort((a,b)=>a[0]-b[0]).map(([chainage,ground])=>({chainage,ground:ground.sort((a,b)=>a.x-b.x)}));
}
export const aea=(a:number,b:number,L:number)=>L*(a+b)/2;
export const prismoidal=(a:number,m:number,b:number,L:number)=>L*(a+4*m+b)/6;
