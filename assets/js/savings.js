// Clarke–Wright savings benchmark, O(n² log n). The depot is the point nearest
// the centroid. Joining i and j directly instead of returning to the depot in
// between saves d(h,i) + d(h,j) − d(i,j); pairs are taken largest saving first,
// linking two chain ends that are not already in the same chain. The finished
// chain is closed through the depot. It does not use the convex hull.

function* savingsSteps(points){
  const n=points.length;
  if(n<=3)return{route:points.map((_,i)=>i),steps:[]};
  let cx=0,cy=0;for(const p of points){cx+=p.x;cy+=p.y}cx/=n;cy/=n;
  let h=0,hd=Infinity;
  for(let i=0;i<n;i++){const d=Math.hypot(points[i].x-cx,points[i].y-cy);if(d<hd){hd=d;h=i}}
  const dh=points.map(p=>distance(p,points[h]));
  const pairs=[];
  for(let i=0;i<n;i++)if(i!==h)for(let j=i+1;j<n;j++)if(j!==h)
    pairs.push({i,j,s:dh[i]+dh[j]-distance(points[i],points[j])});
  pairs.sort((a,b)=>b.s-a.s||a.i-b.i||a.j-b.j);
  yield{done:1,total:2};
  const deg=new Uint8Array(n),adj=points.map(()=>[]),parent=points.map((_,i)=>i);
  const find=x=>{while(parent[x]!==x){parent[x]=parent[parent[x]];x=parent[x]}return x};
  let links=0;
  for(const {i,j} of pairs){
    if(links===n-2)break;
    if(deg[i]>=2||deg[j]>=2)continue;
    const ri=find(i),rj=find(j);if(ri===rj)continue;
    parent[ri]=rj;deg[i]++;deg[j]++;adj[i].push(j);adj[j].push(i);links++;
  }
  // Walk the single chain from one of its ends.
  let start=-1;for(let i=0;i<n;i++)if(i!==h&&deg[i]<=1){start=i;break}
  const route=[h];let prev=-1,cur=start;
  while(cur>=0){route.push(cur);const next=adj[cur].find(x=>x!==prev);prev=cur;cur=next===undefined?-1:next}
  return{route,steps:[]};
}

function savings(points){
  const it=savingsSteps(points);let r;
  while(!(r=it.next()).done);
  return r.value;
}
