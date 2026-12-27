const $=id=>document.getElementById(id);
const TARGET_MS=10000;       // point limit: the full run (all methods + exact) fits in about this
const PROGRESS_DELAY_MS=400; // runs faster than this show no progress indicator
const STEP_MS=320;           // replay speed, per insertion
const BATCH_SIZE=100;

// Line colours come from palette.js (R17): shades of one warm hue for the proposed
// methods, greys for the benchmarks, a light dashed optimum. Draw order = this
// order (proposed on top).
const GROUPS=[{tag:"Exact",title:"Exact optimum"},{tag:"Proposed",title:"Proposed methods"},{tag:"Benchmark",title:"Independent benchmarks"}];
const ALGOS=[
  {id:"exact",   name:"Held–Karp",          tag:"Exact",     dashed:true,complexity:"O(n²·2ⁿ)"},
  {id:"cheapest",name:"Cheapest Insertion", tag:"Benchmark", complexity:"O(n³)"},
  {id:"twoopt",  name:"2-opt",              tag:"Benchmark", complexity:"O(n²) checks/pass"},
  {id:"savings", name:"Savings",            tag:"Benchmark", complexity:"O(n² log n)"},
  {id:"segment", name:"Segment Distance",   tag:"Proposed",      complexity:"O(n³)"},
  {id:"midpoint",name:"Midpoint Distance",  tag:"Proposed",      complexity:"O(n³)"},
  {id:"trig",    name:"Trig-Adjusted",      tag:"Proposed",      complexity:"O(n³)"},
  {id:"vacuum",  name:"Vacuum",             tag:"Proposed",      complexity:"O(n⁴) bound"},
].map(a=>({...a,color:PALETTE[a.id]}));
const BY_ID=Object.fromEntries(ALGOS.map(a=>[a.id,a]));
const HEURISTICS=ALGOS.filter(a=>a.id!=="exact");
// Drawn set (R14/R15): the auto picks (Exact, best Benchmark, best Proposed) plus rows the
// user ticked, minus rows the user unticked. User choices persist across runs.
let picks={benchmark:null,proposed:null};
let userOn=new Set(),userOff=new Set();
function autoPicked(id){return id==="exact"||id===picks.benchmark||id===picks.proposed}
function shown(id){return isShown(id,new Set(ALGOS.map(a=>a.id).filter(autoPicked)),userOn,userOff)}
// All / None / Defaults (R19): set the same user choices the row checkboxes set.
function bulk(action){({userOn,userOff}=bulkChoice(action,ALGOS.map(a=>a.id)));render()}

function runner(id,points){
  if(id==="exact")return heldKarpSteps(points);
  if(id==="twoopt")return twoOptSteps(points);
  if(id==="savings")return savingsSteps(points);
  return solveSteps(points,metrics[id]);
}

let mode="single";           // "single": one instance; "batch": 100 seeds
let state=null,batch=null,runId=0,playback=0,playing=false,timer=null,progressTimer=null;
let hoverId=null,focusId=null,pinId=null;
const rows={};

function limit(){return pointLimit(METRIC_ORDER,TARGET_MS)}
function readN(){const n=Math.floor(+$("points").value);return Number.isFinite(n)?Math.max(3,Math.min(n,limit())):3}
function readSeed(){return(+$("seed").value||1)>>>0}
function highlighted(){return hoverId??focusId??pinId}

// ---- Scoreboard ------------------------------------------------------------------

function groupList(tag){return document.querySelector(`.board[data-group="${tag}"]`)}
function boardOrder(){return GROUPS.flatMap(g=>[...groupList(g.tag).children].map(li=>li.dataset.id))}

function buildBoard(){
  for(const g of GROUPS){
    const h=document.createElement("h2");h.className="group-title";h.textContent=g.title;
    const ol=document.createElement("ol");ol.className="board";ol.dataset.group=g.tag;
    $("boardWrap").append(h,ol);
  }
  for(const a of ALGOS){
    const li=document.createElement("li");
    li.className="row";li.tabIndex=0;li.dataset.id=a.id;
    li.innerHTML=`<label class="toggle"><input type="checkbox" checked></label>
      <div class="who"><span class="nm"><span class="sample"></span><span class="nmt"></span></span><span class="meta"><span class="cx"></span><span class="pick"></span></span></div>
      <span class="v v1">—</span><span class="v v2">—</span><span class="v v3"></span>`;
    li.querySelector(".nmt").textContent=a.name;
    const smp=li.querySelector(".sample");smp.style.setProperty("--c",a.color);if(a.dashed)smp.classList.add("dashed");
    li.querySelector(".cx").textContent=a.complexity;
    const box=li.querySelector("input");box.setAttribute("aria-label","Show "+a.name);
    box.onchange=()=>{
      if(box.checked){userOn.add(a.id);userOff.delete(a.id)}else{userOff.add(a.id);userOn.delete(a.id)}
      render();
    };
    // A mouse click on the checkbox must not leave the row highlighted (R16).
    li.querySelector(".toggle").onpointerup=e=>{if(e.pointerType==="mouse")setTimeout(()=>box.blur())};
    li.onpointerenter=e=>{if(e.pointerType==="mouse"){hoverId=a.id;draw()}};
    li.onpointerleave=e=>{if(e.pointerType==="mouse"){hoverId=null;draw()}};
    li.onpointerup=e=>{if(e.pointerType!=="mouse"&&!e.target.closest(".toggle")){pinId=pinId===a.id?null:a.id;draw()}};
    // Only keyboard focus highlights; focus from a mouse click does not (R16).
    li.addEventListener("focusin",e=>{if(e.target.matches(":focus-visible")){focusId=a.id;draw()}});
    li.addEventListener("focusout",e=>{if(!li.contains(e.relatedTarget)){focusId=null;draw()}});
    li.onkeydown=e=>{if((e.key==="Enter"||e.key===" ")&&e.target===li){e.preventDefault();box.click()}};
    groupList(a.tag).append(li);
    rows[a.id]={li,box,v1:li.querySelector(".v1"),v2:li.querySelector(".v2"),v3:li.querySelector(".v3")};
  }
}

// Recompute the auto picks from the scoreboard as it is now ordered.
function updatePicks(value){
  const order=boardOrder().filter(id=>id!=="exact");
  picks=defaultPicks(order.map(id=>({id,tag:BY_ID[id].tag,value:value(id)})));
}

// Sort rows within their own section; moves only when the order changed.
function reorder(ids){
  if(boardOrder().join()===GROUPS.flatMap(g=>ids.filter(id=>BY_ID[id].tag===g.tag)).join())return;
  const active=document.activeElement;
  for(const id of ids)groupList(BY_ID[id].tag).append(rows[id].li);
  if(active&&$("boardWrap").contains(active)&&document.activeElement!==active)active.focus();
}

function renderBoard(){
  $("boardWrap").classList.toggle("batch",mode==="batch");
  const heads=mode==="batch"?["Average off","Worst off","Wins"]:["Off optimal","Speed vs exact",""];
  ["h1","h2","h3"].forEach((h,i)=>$(h).textContent=heads[i]);
  for(const a of ALGOS){
    const r=rows[a.id];
    r.li.classList.toggle("off",!shown(a.id));
    r.box.checked=shown(a.id);
    r.li.querySelector(".pick").textContent=a.id===picks.proposed?"best proposed":a.id===picks.benchmark?"best benchmark":"";
  }
  if(mode==="batch")return renderBatchBoard();
  const ex=state?.exact,res=state?.results||{};
  for(const a of ALGOS){
    const r=rows[a.id],x=res[a.id];r.v3.textContent="";
    if(a.id==="exact"){
      r.v1.textContent=ex?"length "+ex.length.toFixed(3):"…";
      r.v2.textContent=ex?formatMs(ex.ms):"…";
      continue;
    }
    if(!x||!ex){r.v1.textContent=x||!state?.computing?"—":"…";r.v2.textContent=r.v1.textContent;continue}
    r.v1.textContent=formatGap(x.gap);
    r.v2.textContent=formatSpeedup(ex.ms/x.ms);
  }
  const order=ALGOS.map((a,i)=>({id:a.id,i,len:a.id==="exact"?-Infinity:res[a.id]?res[a.id].length:Infinity,prop:a.tag==="Proposed"?0:1}))
    .sort((p,q)=>(Math.abs(p.len-q.len)>1e-9?p.len-q.len:0)||p.prop-q.prop||p.i-q.i);
  reorder(order.map(o=>o.id));
}

function renderBatchBoard(){
  const agg=batch.agg||{};
  for(const a of ALGOS){
    const r=rows[a.id],s=agg[a.id];r.v1.classList.remove("best");
    if(a.id==="exact"){r.v1.textContent=`${batch.done} of ${batch.total}`;r.v2.textContent="instances";r.v3.textContent="";continue}
    if(!s){r.v1.textContent=r.v2.textContent=r.v3.textContent="—";continue}
    r.v1.textContent=formatPct(s.avg);r.v2.textContent=formatPct(s.worst);r.v3.textContent=String(s.wins);
  }
  const order=ALGOS.map((a,i)=>({id:a.id,i,v:a.id==="exact"?-Infinity:agg[a.id]?agg[a.id].avg:Infinity,prop:a.tag==="Proposed"?0:1}))
    .sort((p,q)=>(Math.abs(p.v-q.v)>1e-12?p.v-q.v:0)||p.prop-q.prop||p.i-q.i);
  reorder(order.map(o=>o.id));
}

// ---- Headline ----------------------------------------------------------------------

function bestOf(tag,value){
  let best=null;
  for(const a of HEURISTICS){
    if(a.tag!==tag)continue;
    const v=value(a.id);if(v==null)continue;
    if(!best||v<best.v-1e-12)best={id:a.id,v};
  }
  return best;
}

function renderHeadline(){
  const el=$("headline");
  if(mode==="batch"){
    if(batch.running){el.textContent=`Running ${batch.total} random instances at ${batch.n} points…`;return}
    const agg=batch.agg,prop=bestOf("Proposed",id=>agg[id]?.avg),bench=bestOf("Benchmark",id=>agg[id]?.avg);
    if(!prop){el.textContent="";return}
    el.innerHTML="";
    el.append(`${batch.done} seeds — best proposed, `,Object.assign(document.createElement("b"),{textContent:BY_ID[prop.id].name}),
      `: ${formatPct(prop.v)} off on average`+(bench?` vs ${formatPct(bench.v)} for ${BY_ID[bench.id].name} (best benchmark)`:""));
    return;
  }
  if(!state||state.computing||!state.exact){el.textContent="Solving…";return}
  const res=state.results,prop=bestOf("Proposed",id=>res[id]?.length);
  if(!prop){el.textContent="";return}
  const x=res[prop.id];
  el.innerHTML="";
  el.append("Best proposed: ",Object.assign(document.createElement("b"),{textContent:BY_ID[prop.id].name}),
    ` — ${x.gap<1e-9?"optimal tour":formatPct(x.gap)+" off optimal"}, ${formatSpeedup(state.exact.ms/x.ms)} than exact`.replace("same speed than","same speed as"));
}

// ---- Canvas --------------------------------------------------------------------

const renderer=new Renderer($("tour"));

// Tour after the first `count` insertions (each step inserts its point before `to`).
function partialRoute(hull,steps,count){
  const r=hull.slice();
  for(let i=0;i<count;i++){const s=steps[i],j=r.indexOf(s.to);r.splice(j<0?r.length:j,0,s.point)}
  return r;
}
function maxSteps(){
  if(!state||state.computing)return 0;
  return Math.max(0,...ALGOS.filter(a=>shown(a.id)&&state.results[a.id]).map(a=>state.results[a.id].steps.length));
}

function draw(){
  for(const a of ALGOS)rows[a.id].li.classList.toggle("hl",highlighted()===a.id);
  $("boardWrap").classList.toggle("has-hl",!!highlighted());
  if(!state){renderer.draw([],[]);return}
  const layers=[];let marker=-1;const hl=highlighted();
  if(!state.computing){
    for(const a of ALGOS){
      if(!shown(a.id)&&a.id!==hl)continue;   // hover previews unchecked rows too (R16)
      let route=null;
      if(a.id==="exact"){if(state.exact)route=state.exact.route}
      else{
        const x=state.results[a.id];if(!x)continue;
        const st=x.steps,k=Math.min(playback,st.length);
        route=k>=st.length?x.route:partialRoute(state.hull,st,k);
        if(a.id===hl&&k<st.length&&k>0)marker=st[k-1].point;
      }
      if(route)layers.push({id:a.id,route,color:a.color,dashed:!!a.dashed});
    }
  }
  renderer.draw(state.points,layers,hl,marker);
}

function render(){renderBoard();renderHeadline();draw();renderButtons()}

function renderButtons(){
  const busy=!!(state?.computing||batch?.running),steps=maxSteps();
  $("playPause").disabled=$("skip").disabled=mode!=="single"||busy||!steps;
  $("playPause").textContent=playing?"Pause":playback>=steps&&steps?"Replay":"Play";
  $("batch").textContent=batch?.running?"Running…":`Run ${BATCH_SIZE} seeds`;
  $("batch").setAttribute("aria-pressed",mode==="batch");
}

// ---- Progress --------------------------------------------------------------------

function showProgress(text,frac){
  $("status").hidden=false;$("statusText").textContent=text;
  $("statusBar").style.width=Math.round(100*Math.max(0,Math.min(1,frac)))+"%";
}
function hideProgress(){clearTimeout(progressTimer);$("status").hidden=true}

// ---- Single instance -------------------------------------------------------------

function generate(){
  stop();mode="single";batch=null;
  const n=readN(),seed=readSeed();syncPoints(n);
  const run=++runId,points=generatePoints(n,seed),hull=convexHull(points);
  state={n,seed,points,hull,results:{},exact:null,computing:true};
  playback=0;hideProgress();render();
  const order=[...HEURISTICS,BY_ID.exact];
  const tasks=order.map(a=>({id:a.id,weight:a.id==="exact"?heldKarpCostMs(n):(metricCostMs(a.id,n,hull.length)||metricCostMs("cheapest",n,hull.length)),status:"queued",start:()=>runner(a.id,points)}));
  let frac=0;
  progressTimer=setTimeout(()=>{if(run===runId&&state.computing)showProgress("Finding the exact optimum…",frac)},PROGRESS_DELAY_MS);
  runTasks(tasks,{
    isCancelled:()=>run!==runId,
    onUpdate:task=>{
      if(run!==runId)return;
      let tot=0,done=0;
      for(const t of tasks){const f=t.status==="done"?1:t.status==="running"&&t.progress?t.progress.done/Math.max(1,t.progress.total):0;tot+=t.weight;done+=t.weight*f}
      frac=tot?done/tot:0;
      if(!$("status").hidden)showProgress("Finding the exact optimum…",frac);
      if(task.status!=="done")return;
      // Steady-state runtime (R5): repeat fast runs until about 5 ms has elapsed.
      const ms=task.activeMs>=5?task.activeMs:steadyMs(()=>drain(runner(task.id,points)));
      if(task.id==="exact"){if(task.result)state.exact={...task.result,ms}}
      else state.results[task.id]={...task.result,ms,length:routeLength(task.result.route,points)};
    }
  }).then(done=>{
    if(!done||run!==runId)return;
    hideProgress();state.computing=false;
    const opt=state.exact?state.exact.length:NaN;
    for(const id in state.results){const x=state.results[id];x.gap=(x.length-opt)/opt}
    renderBoard();updatePicks(id=>state.results[id]?.length);render();play();
  }).catch(err=>{console.error(err);if(run===runId){hideProgress();state.computing=false;render()}});
}

// ---- 100 seeds -------------------------------------------------------------------

function* batchSteps(n,ids,seed0,total){
  const instances=[];
  for(let i=0;i<total;i++){
    const pts=generatePoints(n,(seed0+i)>>>0);
    const it=heldKarpSteps(pts);let r;
    while(!(r=it.next()).done)yield{done:i+r.value.done/r.value.total,total,instances};
    if(!r.value)continue;
    const opt=r.value.length,gaps={};
    for(const id of ids)gaps[id]=(routeLength(drain(runner(id,pts)).route,pts)-opt)/opt;
    instances.push(gaps);
    yield{done:i+1,total,instances};
  }
  return instances;
}

function runBatch(){
  stop();
  const n=readN(),seed0=readSeed();syncPoints(n);
  const ids=HEURISTICS.map(a=>a.id);   // every algorithm always runs (R6)
  const run=++runId;
  mode="batch";batch={n,ids,total:BATCH_SIZE,done:0,agg:{},running:true};
  if(!state||state.n!==n||state.seed!==seed0)generateQuiet(n,seed0);
  showProgress(`0 of ${BATCH_SIZE} instances`,0);render();
  const task={id:"batch",start:()=>batchSteps(n,ids,seed0,BATCH_SIZE)};
  let lastPaint=0;
  runTasks([task],{
    isCancelled:()=>run!==runId,
    onUpdate:t=>{
      if(run!==runId||!t.progress)return;
      const p=t.progress,count=p.instances.length;
      showProgress(`${Math.floor(p.done)} of ${p.total} instances`,p.done/p.total);
      if(count!==batch.done&&performance.now()-lastPaint>150){batch.done=count;batch.agg=aggregateGaps(p.instances);lastPaint=performance.now();render()}
    }
  }).then(done=>{
    if(!done||run!==runId)return;
    hideProgress();batch.running=false;batch.done=task.result.length;batch.agg=aggregateGaps(task.result);renderBoard();updatePicks(id=>batch.agg[id]?.avg);render();
  }).catch(err=>{console.error(err);if(run===runId){hideProgress();batch.running=false;render()}});
}

// Draws the current seed's points on the canvas without a full run (batch backdrop).
function generateQuiet(n,seed){
  const points=generatePoints(n,seed);
  state={n,seed,points,hull:convexHull(points),results:{},exact:null,computing:false};playback=0;
}

// ---- Replay ----------------------------------------------------------------------

function stop(){playing=false;clearTimeout(timer);timer=null}
function play(){
  const m=maxSteps();if(!m||playing)return;
  if(playback>=m)playback=0;
  playing=true;tick();
}
function tick(){
  if(!playing)return;
  if(playback>=maxSteps()){stop();render();return}
  playback++;render();timer=setTimeout(tick,STEP_MS);
}

// ---- Wiring ----------------------------------------------------------------------

function syncPoints(n){$("points").value=n;$("pointsRange").value=n}
function setLimit(){const L=limit();$("pointsRange").max=L;$("points").max=L;$("maxNote").textContent="max "+L}

$("pointsRange").oninput=()=>{$("points").value=$("pointsRange").value};
$("pointsRange").onchange=generate;
$("points").onchange=generate;
$("seed").onchange=generate;
$("run").onclick=generate;
$("random").onclick=()=>{$("seed").value=1+Math.floor(Math.random()*999999);generate()};
$("showAll").onclick=()=>bulk("all");
$("showNone").onclick=()=>bulk("none");
$("showDefaults").onclick=()=>bulk("defaults");
$("batch").onclick=()=>{if(!batch?.running)runBatch()};
$("playPause").onclick=()=>{playing?(stop(),render()):play()};
$("skip").onclick=()=>{stop();playback=maxSteps();render()};
let resizeQueued=false;
addEventListener("resize",()=>{if(resizeQueued)return;resizeQueued=true;requestAnimationFrame(()=>{resizeQueued=false;draw()})});

buildBoard();calibrate(TARGET_MS);setLimit();generate();
