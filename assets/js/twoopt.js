// 2-opt benchmark: a nearest-neighbour tour from point 0, then 2-opt moves
// (reverse the stretch between two edges when that shortens the tour) until no
// improving move remains. Roughly O(n²) per pass; the standard strong, cheap
// heuristic, used as a yardstick for the insertion methods.

function nearestNeighbourTour(points){
  const n=points.length;if(!n)return[];
  const used=new Uint8Array(n),route=[0];used[0]=1;
  for(let k=1;k<n;k++){
    const last=points[route[k-1]];let best=-1,bd=Infinity;
    for(let j=0;j<n;j++)if(!used[j]){const d=distance(last,points[j]);if(d<bd){bd=d;best=j}}
    route.push(best);used[best]=1;
  }
  return route;
}

// Generator so the scheduler can time-slice it; yields after each full pass.
function* twoOptSteps(points){
  const n=points.length,route=nearestNeighbourTour(points),start=route.slice();
  const d=(i,j)=>distance(points[i],points[j]);
  let improved=n>=4,passes=0;
  while(improved){
    improved=false;
    for(let i=0;i<n-2;i++){
      for(let j=i+2;j<n;j++){
        if(i===0&&j===n-1)continue;   // these two edges share a point
        const a=route[i],b=route[i+1],c=route[j],e=route[(j+1)%n];
        if(d(a,c)+d(b,e)-d(a,b)-d(c,e)<-1e-12){
          for(let l=i+1,r=j;l<r;l++,r--){const t=route[l];route[l]=route[r];route[r]=t}
          improved=true;
        }
      }
    }
    passes++;yield{done:passes,total:passes+1};
  }
  return{route,start,steps:[]};
}

function twoOpt(points){
  const it=twoOptSteps(points);let r;
  while(!(r=it.next()).done);
  return r.value;
}
