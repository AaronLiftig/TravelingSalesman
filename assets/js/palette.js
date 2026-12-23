// Line colours (R17): a warm family (yellow → red-orange) for the proposed
// methods and a cool family (cyan → blue → periwinkle) for the benchmarks, a
// distinct shade per algorithm; the optimum is a light dashed line. Canvas background for contrast checks: PALETTE_BG.
// tests/units.js checks contrast and that every pair in a group is far apart.
const PALETTE_BG="#0b0e13";
const PALETTE={
  exact:"#e6eaf0",
  segment:"#ffe14d",midpoint:"#f5a524",trig:"#ee6a1a",vacuum:"#e03a3a",
  cheapest:"#6fdcf0",twoopt:"#2e78ff",savings:"#c0a0ff",
};
const PALETTE_GROUPS={Proposed:["segment","midpoint","trig","vacuum"],Benchmark:["cheapest","twoopt","savings"]};
