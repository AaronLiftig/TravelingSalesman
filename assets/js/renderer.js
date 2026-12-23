// Draws every tour on one canvas. layers: [{id, route, color, dashed}], drawn in
// order; the highlighted layer is drawn last, thicker and opaque, the rest dimmed.
class Renderer {
  constructor(canvas){this.canvas=canvas;this.ctx=canvas.getContext("2d")}
  resize(){const d=window.devicePixelRatio||1,w=this.canvas.clientWidth,h=this.canvas.clientHeight;this.canvas.width=Math.round(w*d);this.canvas.height=Math.round(h*d);this.ctx.setTransform(d,0,0,d,0,0)}
  draw(points,layers=[],highlight=null,marker=-1){
    if(!this.canvas.clientWidth)return;
    this.resize();const c=this.ctx,w=this.canvas.clientWidth,h=this.canvas.clientHeight;
    c.clearRect(0,0,w,h);
    const n=points.length,dot=n>60?3:4,base=Math.max(2.5,Math.min(3.2,w/200));
    const hi=layers.find(l=>l.id===highlight)||null;
    const path=route=>{c.beginPath();route.forEach((i,k)=>{const p=points[i],x=p.x*w,y=p.y*h;k?c.lineTo(x,y):c.moveTo(x,y)});c.closePath()};
    c.lineJoin="round";c.lineCap="round";
    for(const l of layers){
      if(l===hi||l.route.length<2)continue;
      c.globalAlpha=hi?0.14:(l.dashed?0.75:0.9);
      c.strokeStyle=l.color;c.lineWidth=base;c.setLineDash(l.dashed?[7,6]:[]);
      path(l.route);c.stroke();
    }
    if(hi&&hi.route.length>1){
      c.globalAlpha=1;c.strokeStyle=hi.color;c.lineWidth=base*2;c.setLineDash(hi.dashed?[10,6]:[]);
      path(hi.route);c.stroke();
    }
    c.setLineDash([]);c.globalAlpha=1;
    c.fillStyle="#f2f5fa";
    points.forEach((p,i)=>{if(i===marker)return;c.beginPath();c.arc(p.x*w,p.y*h,dot,0,Math.PI*2);c.fill()});
    if(marker>=0){const p=points[marker];c.beginPath();c.arc(p.x*w,p.y*h,dot+3,0,Math.PI*2);c.fillStyle="#ffffff";c.fill();c.lineWidth=2;c.strokeStyle="#0c1016";c.stroke()}
  }
}
