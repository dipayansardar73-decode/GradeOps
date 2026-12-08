import type { TransportNode, Route, Allocation, SolveResult } from './types';
const EPS=1e-7;
export type Options={rate:number;handling:number;maxHaul:number;routes:Route[]};
type Arc={to:number;rev:number;cap:number;cost:number;initial:number};
export function permitted(s:TransportNode,t:TransportNode,o:Options) {
  if(s.kind==='borrow'&&t.kind==='waste')return null;
  if(t.kind==='fill'&&t.accepts!=='any'&&s.material!==t.accepts)return null;
  const custom=o.routes.find(r=>r.source===s.id&&r.target===t.id);
  const distance=custom?.distance??Math.abs(s.chainage-t.chainage)/1000;
  if(custom?.prohibited||distance>o.maxHaul)return null;
  const rate=custom?.rate??o.rate,handling=custom?.handling??o.handling;
  return {distance,rate,handling,procurement:s.kind==='borrow'?(s.unitCost??0):0,disposal:t.kind==='waste'?(t.unitCost??0):0};
}
export function summarise(allocations:Allocation[],status:'optimal'|'infeasible',unmet=0,excess=0,messages:string[]=[]):SolveResult {
  const sum=(f:(a:Allocation)=>number)=>allocations.reduce((n,a)=>n+f(a),0),volume=sum(a=>a.quantity);
  const workload=sum(a=>a.quantity*a.distance);
  return {status,allocations,cost:sum(a=>a.cost),haulCost:sum(a=>a.haulCost),workload,meanDistance:volume?workload/volume:0,internal:sum(a=>a.sourceKind==='cut'&&a.targetKind==='fill'?a.quantity:0),borrow:sum(a=>a.sourceKind==='borrow'?a.quantity:0),waste:sum(a=>a.targetKind==='waste'?a.quantity:0),unmet,excess,residual:Math.max(unmet,excess),messages};
}
export function allocation(s:TransportNode,t:TransportNode,q:number,r:NonNullable<ReturnType<typeof permitted>>):Allocation {
  const bank=q/(s.compacted??1),loose=bank*(s.loose??1);
  const haulCost=q*r.distance*r.rate,handlingCost=q*r.handling,procurementCost=q*r.procurement,disposalCost=q*r.disposal;
  return {source:s.id,target:t.id,sourceKind:s.kind,targetKind:t.kind,quantity:q,distance:r.distance,rate:r.rate,haulCost,handlingCost,procurementCost,disposalCost,cost:haulCost+handlingCost+procurementCost+disposalCost,bank,loose};
}
/** Continuous min-cost flow, successive shortest augmenting paths with Bellman–Ford.
 * Reverse residual arcs permit undoing earlier allocations (unlike nearest-pair greedy).
 * Reservoir balances optional borrow and waste; no borrow-to-waste arcs exist. */
export function solve(nodes:TransportNode[],o:Options):SolveResult {
  if(![o.rate,o.handling,o.maxHaul].every(v=>Number.isFinite(v)&&v>=0)||new Set(nodes.map(n=>n.id)).size!==nodes.length||nodes.some(n=>!Number.isFinite(n.quantity)||n.quantity<0||!Number.isFinite(n.chainage)||!['cut','borrow','fill','waste'].includes(n.kind)||(n.unitCost!==undefined&&(!Number.isFinite(n.unitCost)||n.unitCost<0))||(n.compacted!==undefined&&(!Number.isFinite(n.compacted)||n.compacted<=0))||(n.loose!==undefined&&(!Number.isFinite(n.loose)||n.loose<=0))))throw new Error('Invalid transport units, capacities, costs, factors or IDs.');
  for(const r of o.routes)for(const v of [r.distance,r.rate,r.handling])if(v!==undefined&&(!Number.isFinite(v)||v<0))throw new Error('Route values must be finite and nonnegative.');
  const N=nodes.length,R=N,SS=N+1,TT=N+2,g:Arc[][]=Array.from({length:N+3},()=>[]);
  const add=(a:number,b:number,cap:number,cost:number)=>{const f:Arc={to:b,rev:g[b].length,cap,cost,initial:cap},back:Arc={to:a,rev:g[a].length,cap:0,cost:-cost,initial:0};g[a].push(f);g[b].push(back);return f;};
  const b=Array(N+1).fill(0) as number[]; let supply=0,demand=0;
  nodes.forEach((n,i)=>{if(n.kind==='cut'){b[i]=n.quantity;supply+=n.quantity;}if(n.kind==='fill'){b[i]=-n.quantity;demand+=n.quantity;}if(n.kind==='borrow')add(R,i,n.quantity,0);if(n.kind==='waste')add(i,R,n.quantity,0);});
  b[R]=demand-supply;
  const tracked:{s:TransportNode;t:TransportNode;arc:Arc;route:NonNullable<ReturnType<typeof permitted>>}[]=[];
  nodes.forEach((s,i)=>{if(!['cut','borrow'].includes(s.kind))return;nodes.forEach((t,j)=>{if(!['fill','waste'].includes(t.kind))return;const r=permitted(s,t,o);if(r)tracked.push({s,t,arc:add(i,j,Math.min(s.quantity,t.quantity),r.distance*r.rate+r.handling+r.procurement+r.disposal),route:r});});});
  const supplyArcs:Arc[]=[],demandArcs:Arc[]=[];let required=0;
  b.forEach((v,i)=>{if(v>EPS){supplyArcs[i]=add(SS,i,v,0);required+=v;}if(v<-EPS)demandArcs[i]=add(i,TT,-v,0);});
  let sent=0;
  while(sent<required-EPS) {
    const dist=Array(N+3).fill(Infinity),prevN=Array(N+3).fill(-1),prevA=Array(N+3).fill(-1);dist[SS]=0;
    for(let pass=0;pass<N+2;pass++){let changed=false;for(let u=0;u<g.length;u++){if(!Number.isFinite(dist[u]))continue;g[u].forEach((a,k)=>{if(a.cap>EPS&&dist[a.to]>dist[u]+a.cost+1e-10){dist[a.to]=dist[u]+a.cost;prevN[a.to]=u;prevA[a.to]=k;changed=true;}});}if(!changed)break;}
    if(!Number.isFinite(dist[TT]))break;
    let q=required-sent;for(let v=TT;v!==SS;v=prevN[v])q=Math.min(q,g[prevN[v]][prevA[v]].cap);
    for(let v=TT;v!==SS;v=prevN[v]){const a=g[prevN[v]][prevA[v]];a.cap-=q;g[v][a.rev].cap+=q;}sent+=q;
  }
  const allocations=tracked.filter(t=>t.arc.initial-t.arc.cap>EPS).map(t=>allocation(t.s,t.t,t.arc.initial-t.arc.cap,t.route));
  let unmet=0,excess=0;
  nodes.forEach((n,i)=>{if(n.kind==='fill')unmet+=demandArcs[i]?.cap??0;if(n.kind==='cut')excess+=supplyArcs[i]?.cap??0;});
  const ok=sent>=required-EPS;
  const result=summarise(allocations,ok?'optimal':'infeasible',unmet,excess,ok?[]:['No feasible allocation under the declared routes, material rules and capacities. Partial flows are diagnostic only; check unmet fill and unassigned cut.']);
  if(ok){result.residual=Math.max(0,...nodes.filter(n=>['cut','fill'].includes(n.kind)).map(n=>Math.abs(n.quantity-allocations.filter(a=>n.kind==='cut'?a.source===n.id:a.target===n.id).reduce((s,a)=>s+a.quantity,0))));}
  return result;
}
/** Globally nearest permitted pair baseline. It may fail even when min-cost flow succeeds. */
export function greedy(nodes:TransportNode[],o:Options):SolveResult {
  const remaining=new Map(nodes.map(n=>[n.id,n.quantity]));const out:Allocation[]=[];
  for(const phase of ['cut-fill','borrow-fill','cut-waste']) {
    const [sk,tk]=phase.split('-');const pairs:{s:TransportNode;t:TransportNode;r:NonNullable<ReturnType<typeof permitted>>}[]=[];
    nodes.filter(n=>n.kind===sk).forEach(s=>nodes.filter(n=>n.kind===tk).forEach(t=>{const r=permitted(s,t,o);if(r)pairs.push({s,t,r});}));
    pairs.sort((a,b)=>a.r.distance-b.r.distance);
    pairs.forEach(({s,t,r})=>{const q=Math.min(remaining.get(s.id)!,remaining.get(t.id)!);if(q>EPS){out.push(allocation(s,t,q,r));remaining.set(s.id,remaining.get(s.id)!-q);remaining.set(t.id,remaining.get(t.id)!-q);}});
  }
  const unmet=nodes.filter(n=>n.kind==='fill').reduce((s,n)=>s+remaining.get(n.id)!,0),excess=nodes.filter(n=>n.kind==='cut').reduce((s,n)=>s+remaining.get(n.id)!,0);
  return summarise(out,unmet+excess<EPS?'optimal':'infeasible',unmet,excess);
}
