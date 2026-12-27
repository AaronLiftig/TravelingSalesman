// Unit checks for the landing page: formatting (R5), benchmark tours (R12) and
// the 100-seed aggregation (R13). Loads the same browser files the page uses.
//
//   node tests/units.js
const vm=require("vm"),fs=require("fs"),path=require("path"),assert=require("assert");
for(const f of["geometry","generator","metrics","vacuum","solver","exact","twoopt","savings","format","palette"])
  vm.runInThisContext(fs.readFileSync(path.join(__dirname,"../assets/js",f+".js"),"utf8"),{filename:f+".js"});
const g=vm.runInThisContext("({isShown,bulkChoice,PALETTE,PALETTE_BG,PALETTE_GROUPS,defaultPicks,formatSpeedup,formatGap,aggregateGaps,generatePoints,heldKarp,twoOpt,savings,nearestNeighbourTour,routeLength,rng,solve,metrics,cross})");
let failures=0;
function check(name,fn){try{fn();console.log("ok   "+name)}catch(e){failures++;console.log("FAIL "+name+"\n     "+e.message)}}

// ---- R5: speed-up formatter ------------------------------------------------------
for(const [x,want] of [[0.5,"2.0× slower"],[1,"same speed"],[3456.7,"3,500× faster"],[0.25,"4.0× slower"]])
  check(`formatSpeedup(${x}) = "${want}"`,()=>assert.strictEqual(g.formatSpeedup(x),want));
check("formatSpeedup never prints Infinity/NaN",()=>{for(const x of[0,Infinity,NaN,-1])assert.strictEqual(g.formatSpeedup(x),"—")});
check("formatGap: 0 → optimal, 0.0005 → 0.05% off",()=>{assert.strictEqual(g.formatGap(0),"optimal");assert.strictEqual(g.formatGap(0.0005),"0.05% off")});

// ---- R12: benchmarks -------------------------------------------------------------
function valid(route,n){if(route.length!==n)return false;const s=new Uint8Array(n);for(const i of route){if(!(i>=0&&i<n)||s[i])return false;s[i]=1}return true}
const r=g.rng(20261224);let cases=0,twoBetterThanNN=0;
for(let k=0;k<50;k++){
  const n=8+Math.floor(r()*5),seed=1+Math.floor(r()*1e9),pts=g.generatePoints(n,seed);
  const opt=g.heldKarp(pts).length,t=g.twoOpt(pts),s=g.savings(pts);
  const tl=g.routeLength(t.route,pts),sl=g.routeLength(s.route,pts),nl=g.routeLength(g.nearestNeighbourTour(pts),pts);
  check(`n=${n} seed=${seed}: 2-opt valid, ≤ NN, ≥ optimum; Savings valid, ≥ optimum`,()=>{
    assert(valid(t.route,n),"2-opt route is not a permutation");
    assert(valid(s.route,n),"Savings route is not a permutation");
    assert(tl<=nl+1e-12,`2-opt ${tl} > NN ${nl}`);
    assert(tl>=opt-1e-9,`2-opt ${tl} < optimum ${opt}`);
    assert(sl>=opt-1e-9,`Savings ${sl} < optimum ${opt}`);
  });
  cases++;if(tl<nl-1e-12)twoBetterThanNN++;
}
console.log(`     (${cases} instances; 2-opt strictly improved on NN in ${twoBetterThanNN})`);
check("small inputs (3–5 points) give valid tours",()=>{for(let n=3;n<=5;n++){const p=g.generatePoints(n,7);assert(valid(g.twoOpt(p).route,n));assert(valid(g.savings(p).route,n))}});

check("vacuum preserves the uncrossed tour on the rescaled audit example", () => {
  const points = g.generatePoints(8, 200);
  const original = g.solve(points, g.metrics.vacuum);
  const scaled = points.map(({x, y}) => ({x: x * 1e-7, y: y * 1e-7}));
  const {route, steps} = g.solve(scaled, g.metrics.vacuum);
  assert.deepStrictEqual(route, original.route);
  assert(valid(route, scaled.length));
  assert(!steps.some(step => step.fallback));
  for (let i = 0; i < route.length; i++) {
    const a = scaled[route[i]], b = scaled[route[(i + 1) % route.length]];
    for (let j = i + 2; j < route.length; j++) {
      if (i === 0 && j === route.length - 1) continue;
      const c = scaled[route[j]], d = scaled[route[(j + 1) % route.length]];
      assert(!(g.cross(a, b, c) * g.cross(a, b, d) < 0 && g.cross(c, d, a) * g.cross(c, d, b) < 0));
    }
  }
});

// ---- R13: aggregation ------------------------------------------------------------
check("aggregateGaps: average, worst, ties count as wins",()=>{
  const a=g.aggregateGaps([{a:0,b:0,c:0.1},{a:0.02,b:0.01,c:0.03},{a:0.04,b:0.05,c:0.04}]);
  const near=(x,y)=>Math.abs(x-y)<1e-12;
  assert(near(a.a.avg,0.02)&&near(a.a.worst,0.04)&&a.a.wins===2,"a: "+JSON.stringify(a.a));
  assert(near(a.b.avg,0.02)&&near(a.b.worst,0.05)&&a.b.wins===2,"b: "+JSON.stringify(a.b));
  assert(near(a.c.avg,0.17/3)&&near(a.c.worst,0.1)&&a.c.wins===1,"c: "+JSON.stringify(a.c));
  assert(a.a.count===3&&a.c.count===3);
});

// ---- R14: default picks ----------------------------------------------------------
check("defaultPicks: best Benchmark and best Proposed by value",()=>{
  const p=g.defaultPicks([{id:"cheapest",tag:"Benchmark",value:3.5},{id:"twoopt",tag:"Benchmark",value:3},{id:"vacuum",tag:"Proposed",value:2.5},{id:"savings",tag:"Benchmark",value:2.9},{id:"segment",tag:"Proposed",value:2.6}]);
  assert.deepStrictEqual(p,{benchmark:"savings",proposed:"vacuum"});
});
check("defaultPicks: Cheapest Insertion is in the benchmarks group and can be the pick",()=>{
  const p=g.defaultPicks([{id:"cheapest",tag:"Benchmark",value:2.0},{id:"twoopt",tag:"Benchmark",value:2.2},{id:"savings",tag:"Benchmark",value:2.4},{id:"vacuum",tag:"Proposed",value:2.1}]);
  assert.deepStrictEqual(p,{benchmark:"cheapest",proposed:"vacuum"});
});
check("defaultPicks: a tie goes to the first row in scoreboard order",()=>{
  const p=g.defaultPicks([{id:"midpoint",tag:"Proposed",value:2},{id:"trig",tag:"Proposed",value:2},{id:"savings",tag:"Benchmark",value:2.1},{id:"twoopt",tag:"Benchmark",value:2.1+1e-12}]);
  assert.deepStrictEqual(p,{benchmark:"savings",proposed:"midpoint"});
});
check("defaultPicks: missing values are skipped; none → null",()=>{
  const p=g.defaultPicks([{id:"vacuum",tag:"Proposed",value:undefined},{id:"segment",tag:"Proposed",value:4}]);
  assert.deepStrictEqual(p,{benchmark:null,proposed:"segment"});
});

// ---- R19: All / None / Defaults ---------------------------------------------------
{
  const ids=["exact","cheapest","twoopt","savings","segment","midpoint","trig","vacuum"];
  const drawn=(choice,auto)=>ids.filter(id=>g.isShown(id,new Set(auto),choice.userOn,choice.userOff));
  const autoA=["exact","twoopt","midpoint"],autoB=["exact","cheapest","vacuum"];   // picks of two runs
  check("All draws every row, and still does after a new run's picks",()=>{const c=g.bulkChoice("all",ids);assert.strictEqual(drawn(c,autoA).length,8);assert.strictEqual(drawn(c,autoB).length,8)});
  check("None draws nothing, and still nothing after a new run's picks",()=>{const c=g.bulkChoice("none",ids);assert.deepStrictEqual(drawn(c,autoA),[]);assert.deepStrictEqual(drawn(c,autoB),[])});
  check("Defaults draws exactly the current run's auto picks",()=>{const c=g.bulkChoice("defaults",ids);assert.deepStrictEqual(drawn(c,autoA),["exact","twoopt","midpoint"]);assert.deepStrictEqual(drawn(c,autoB),["exact","cheapest","vacuum"])});
  check("After All, one untick hides just that row",()=>{const c=g.bulkChoice("all",ids);c.userOn.delete("savings");c.userOff.add("savings");assert.strictEqual(drawn(c,autoB).length,7)});
}

// ---- R17: palette contrast and spacing --------------------------------------------
{
  const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
  const lin=c=>c<=0.04045?c/12.92:((c+0.055)/1.055)**2.4;
  const lum=h=>{const [r,gg,b]=hex(h).map(lin);return .2126*r+.7152*gg+.0722*b};
  const contrast=(a,b)=>{const x=lum(a),y=lum(b);return(Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
  const lab=h=>{const [r,gg,b]=hex(h).map(lin);const f=t=>t>216/24389?Math.cbrt(t):(24389/27*t+16)/116;
    const X=f((r*.4124+gg*.3576+b*.1805)/.95047),Y=f(r*.2126+gg*.7152+b*.0722),Z=f((r*.0193+gg*.1192+b*.9505)/1.08883);
    return[116*Y-16,500*(X-Y),200*(Y-Z)]};
  const dE=(a,b)=>{const p=lab(a),q=lab(b);return Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2])};
  for(const [grp,ids] of Object.entries(g.PALETTE_GROUPS)){
    for(const id of ids){const c=contrast(g.PALETTE[id],g.PALETTE_BG);
      check(`${grp} ${id} ${g.PALETTE[id]}: contrast ${c.toFixed(1)}:1 ≥ 3:1`,()=>assert(c>=3))}
    for(let x=0;x<ids.length;x++)for(let y=x+1;y<ids.length;y++){const a=g.PALETTE[ids[x]],b=g.PALETTE[ids[y]],d=dE(a,b);
      check(`${grp} ${ids[x]}↔${ids[y]}: ΔE76 ${d.toFixed(1)} ≥ 25`,()=>assert(d>=25))}
    for(const id of ids){const d=dE(g.PALETTE[id],g.PALETTE.exact);
      check(`${grp} ${id} vs optimum: ΔE76 ${d.toFixed(1)} ≥ 25`,()=>assert(d>=25))}
  }
  const ce=contrast(g.PALETTE.exact,g.PALETTE_BG);
  check(`exact ${g.PALETTE.exact}: contrast ${ce.toFixed(1)}:1 ≥ 3:1`,()=>assert(ce>=3));
}

console.log(failures?`\n${failures} FAILED`:"\nall checks passed");
process.exit(failures?1:0);
