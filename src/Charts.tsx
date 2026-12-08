import type { Point, Section } from './engine/types';
import type { Computed } from './engine/project';
import { splitSurfaces, interpolate } from './engine/geometry';
import { ch, fmt } from './engine/export';
const colors={cut:'#d88c48',fill:'#5b987a',ground:'#707c78',design:'#4a7dbe',mass:'#396f5c'};
export function Plot({series,areas:shades=[],selected,onSelect,xLabel='Chainage (m)',yLabel='Elevation (m RL)',zero=false,height=310}: {series:{name:string;color:string;points:Point[];dashed?:boolean}[];areas?:{points:Point[];color:string}[];selected?:number;onSelect?:(x:number)=>void;xLabel?:string;yLabel?:string;zero?:boolean;height?:number}) {
  const all=series.flatMap(s=>s.points).filter(p=>Number.isFinite(p.x)&&Number.isFinite(p.y));if(!all.length)return <div className="empty">No complete data available for this plot.</div>;
  let xmin=Math.min(...all.map(p=>p.x)),xmax=Math.max(...all.map(p=>p.x)),ymin=Math.min(...all.map(p=>p.y)),ymax=Math.max(...all.map(p=>p.y));
  if(zero){ymin=Math.min(0,ymin);ymax=Math.max(0,ymax);}if(xmin===xmax)xmax++;const pad=Math.max((ymax-ymin)*.18,.5);ymin-=pad;ymax+=pad;
  const W=1000,H=height,L=68,R=28,T=28,B=54,x=(n:number)=>L+(n-xmin)/(xmax-xmin)*(W-L-R),y=(n:number)=>H-B-(n-ymin)/(ymax-ymin)*(H-T-B);
  const path=(ps:Point[])=>ps.map(p=>`${x(p.x)},${y(p.y)}`).join(' ');
  return <div className="chart"><svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${yLabel} versus ${xLabel}`}>
    {[0,1,2,3,4,5].map(i=>{const xx=L+i*(W-L-R)/5,yy=T+i*(H-T-B)/5;return <g key={i}><line x1={xx} x2={xx} y1={T} y2={H-B} stroke="#dfe6e1" strokeDasharray="3 5"/><line x1={L} x2={W-R} y1={yy} y2={yy} stroke="#dfe6e1"/><text x={xx} y={H-B+23} textAnchor="middle">{fmt(xmin+i*(xmax-xmin)/5,0)}</text><text x={L-12} y={yy+4} textAnchor="end">{fmt(ymax-i*(ymax-ymin)/5,1)}</text></g>;})}
    <text x={L} y={15} className="axis-label">{yLabel}</text><text x={(L+W-R)/2} y={H-8} textAnchor="middle" className="axis-label">{xLabel}</text>
    {zero&&<line x1={L} x2={W-R} y1={y(0)} y2={y(0)} stroke="#99a9a0"/>}
    {shades.map((a,i)=><polygon key={i} points={path(a.points)} fill={a.color} opacity=".22"/>)}
    {series.map((s,i)=><polyline key={i} points={path(s.points)} fill="none" stroke={s.color} strokeWidth="2.5" strokeDasharray={s.dashed?'7 5':undefined}/>)}
    {selected!==undefined&&selected>=xmin&&selected<=xmax&&<g><line x1={x(selected)} x2={x(selected)} y1={T} y2={H-B} stroke="#2d5b49" strokeDasharray="4 4"/><rect x={Math.max(L,Math.min(W-115,x(selected)-44))} y={T} width="90" height="23" rx="5" fill="#e5eee8"/><text x={Math.max(L+45,Math.min(W-70,x(selected)+1))} y={T+16} textAnchor="middle" fill="#24513d">{xLabel.includes('Offset')?fmt(selected):ch(selected)}</text></g>}
    {onSelect&&series[0].points.map((p,i)=><g key={i} role="button" tabIndex={0} aria-label={`Select station ${p.x}`} onClick={()=>onSelect(p.x)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' ')onSelect(p.x);}}><rect x={x(p.x)-12} y={T+25} width="24" height={H-B-T-25} fill="transparent"/><circle cx={x(p.x)} cy={y(p.y)} r={selected===p.x?5:3} fill={selected===p.x?'#24513d':series[0].color}/></g>)}
  </svg><div className="legend">{series.map(s=><span key={s.name}><i style={{background:s.color}}/>{s.name}</span>)}</div></div>;
}
export function Profile({c,selected,onSelect}:{c:Computed;selected:number;onSelect:(s:number)=>void}) {
  const points=c.sections.filter(s=>s.ground[0].x<=0&&s.ground.at(-1)!.x>=0).map(s=>({x:s.chainage,y:interpolate(s.ground,0)}));
  const f=c.sections.filter(s=>s.design.length).map(s=>({x:s.chainage,y:s.rl}));
  const shades:{points:Point[];color:string}[]=[];
  for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i],fa=f.find(q=>q.x===a.x),fb=f.find(q=>q.x===b.x);if(!fa||!fb)continue;const split=splitSurfaces([a,b],[fa,fb]);for(let j=1;j<split.length;j++){const u=split[j-1],v=split[j];shades.push({points:[{x:u.x,y:u.ground},{x:v.x,y:v.ground},{x:v.x,y:v.design},{x:u.x,y:u.design}],color:(u.ground+v.ground>u.design+v.design)?colors.cut:colors.fill});}}
  return <Plot series={[{name:'Natural ground at CL',color:colors.ground,points},{name:'Formation at CL',color:colors.design,points:f}]} areas={shades} selected={selected} onSelect={onSelect}/>;
}
export function CrossSection({s}:{s:Section}) {
  const ps=s.complete?splitSurfaces(s.ground,s.design):[];
  const shades=ps.slice(1).map((b,i)=>{const a=ps[i];return {points:[{x:a.x,y:a.ground},{x:b.x,y:b.ground},{x:b.x,y:b.design},{x:a.x,y:a.design}],color:a.ground+b.ground>a.design+b.design?colors.cut:colors.fill};});
  return <Plot series={[{name:'Natural ground',color:colors.ground,points:s.ground},{name:'Formation + side slopes',color:colors.design,points:s.design}]} areas={shades} selected={0} xLabel="Offset from centreline (m)" height={330}/>;
}
export function Mass({c}:{c:Computed}) {return <Plot series={[{name:'Pre-allocation cumulative balance',color:colors.mass,points:c.intervals.length?[{x:c.intervals[0].start,y:0},...c.intervals.map(q=>({x:q.end,y:q.cumulative}))]:[]}]} zero yLabel="Compacted-equivalent volume (m³)"/>;}
export function Quantities({c}:{c:Computed}) {const max=Math.max(1,...c.intervals.flatMap(q=>[q.cut,q.fill]));return <div className="chart"><svg viewBox="0 0 1000 260" role="img" aria-label="Interval cut and fill volumes"><text x="55" y="20">Interval quantities (m³)</text>{c.intervals.map((q,i)=>{const step=900/c.intervals.length,x=60+i*step,w=Math.max(2,step*.32);return <g key={q.id}><rect x={x} y={117-q.cut/max*85} width={w} height={q.cut/max*85} fill={colors.cut}/><rect x={x+w+2} y="120" width={w} height={q.fill/max*85} fill={colors.fill}/>{i%Math.max(1,Math.ceil(c.intervals.length/10))===0&&<text x={x} y="230">{ch(q.start)}</text>}<title>{ch(q.start)}–{ch(q.end)}: cut {fmt(q.cut)} bank m³; fill {fmt(q.fill)} compacted m³</title></g>;})}<line x1="55" x2="970" y1="119" y2="119" stroke="#b7c6bd"/></svg><div className="legend"><span><i style={{background:colors.cut}}/>Cut · bank m³</span><span><i style={{background:colors.fill}}/>Fill · compacted m³</span></div></div>;}
