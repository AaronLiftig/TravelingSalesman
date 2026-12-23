// Number formatting and aggregation for the scoreboard and headline.
function sig2(x){return x.toLocaleString("en-US",{minimumSignificantDigits:2,maximumSignificantDigits:2})}

// ratio = exact runtime / heuristic runtime.
function formatSpeedup(ratio){
  if(!Number.isFinite(ratio)||ratio<=0)return"—";
  if(ratio>=1){const s=sig2(ratio);return s==="1.0"?"same speed":s+"× faster"}
  const s=sig2(1/ratio);return s==="1.0"?"same speed":s+"× slower";
}

// gap = (length − optimal) / optimal.
function formatPct(gap){
  if(!Number.isFinite(gap))return"—";
  if(gap<1e-9)return"0%";
  const p=(100*gap).toFixed(2);
  return(p==="0.00"?"<0.01":p)+"%";
}
function formatGap(gap){
  if(!Number.isFinite(gap))return"—";
  return gap<1e-9?"optimal":formatPct(gap)+" off";
}

function formatMs(ms){
  if(!Number.isFinite(ms))return"—";
  if(ms>=1000)return(ms/1000).toFixed(1)+" s";
  return sig2(ms)+" ms";
}

// instances: [{id: gap, ...}, ...], one object per instance, gaps of the
// heuristics run on it. Returns {id: {avg, worst, wins, count}}. An instance is
// a win for every heuristic whose gap equals the smallest gap (ties all win).
function aggregateGaps(instances,tol=1e-9){
  const out={};
  for(const inst of instances){
    const ids=Object.keys(inst);if(!ids.length)continue;
    const min=Math.min(...ids.map(id=>inst[id]));
    for(const id of ids){
      const g=inst[id],o=out[id]||(out[id]={sum:0,worst:-Infinity,wins:0,count:0});
      o.sum+=g;o.count++;if(g>o.worst)o.worst=g;if(g-min<=tol)o.wins++;
    }
  }
  const res={};
  for(const id in out){const o=out[id];res[id]={avg:o.sum/o.count,worst:o.worst,wins:o.wins,count:o.count}}
  return res;
}

// Default drawn set (R14). rows: [{id, tag: "Proposed"/"Benchmark", value}] in scoreboard order, value =
// tour length (single run) or average gap (100 seeds); missing values are
// skipped. Returns the best Benchmark and the best Proposed row by value; on a tie
// the earlier row in scoreboard order wins.
function defaultPicks(rows,tol=1e-9){
  const best={};
  for(const r of rows){
    if(!Number.isFinite(r.value))continue;
    const b=best[r.tag];
    if(!b||r.value<b.value-tol)best[r.tag]=r;
  }
  return{benchmark:best.Benchmark?best.Benchmark.id:null,proposed:best.Proposed?best.Proposed.id:null};
}

// Drawn set (R14, R15, R19). A row is drawn when the user ticked it, or when it is
// an auto pick the user has not unticked. Bulk actions set the user choices:
// "all" ticks every row, "none" unticks every row, "defaults" clears all choices.
function isShown(id,auto,userOn,userOff){return !userOff.has(id)&&(userOn.has(id)||auto.has(id))}
function bulkChoice(action,ids){
  if(action==="all")return{userOn:new Set(ids),userOff:new Set()};
  if(action==="none")return{userOn:new Set(),userOff:new Set(ids)};
  return{userOn:new Set(),userOff:new Set()};
}
