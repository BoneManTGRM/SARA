// Orthographic orbital view. All coordinates below are in scene units.
// Static sky and city use a single cached layer. Each frame projects the
// tower's faces, links, moving packets and the same sprites as the deck.
function createNetwork(canvas) {
  const ctx=canvas.getContext('2d'), sky=document.createElement('canvas');
  const tau=Math.PI*2, h=820;
  let w=1500, cx=w/2, scale=1, dirty=true;
  new ResizeObserver(()=>{dirty=true;}).observe(canvas);
  const path=(g,points)=>{
    g.beginPath();
    points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));
  };
  function polygon(points,fill,line,width=1) {
    path(ctx,points);ctx.closePath();
    if(fill){ctx.fillStyle=fill;ctx.fill();}
    if(line){ctx.lineWidth=width;ctx.strokeStyle=line;ctx.stroke();}
  }
  function stroke(points,color,width=1,g=ctx) {
    path(g,points);g.strokeStyle=color;g.lineWidth=width;g.stroke();
  }
  function glow(x,y,r,color,g=ctx) {
    const grad=g.createRadialGradient(x,y,0,x,y,r);
    grad.addColorStop(0,color);grad.addColorStop(1,color.slice(0,7)+'00');
    g.fillStyle=grad;g.fillRect(x-r,y-r,2*r,2*r);
  }
  function ring(x,y,rx,ry,col,width=1,begin=0,end=tau,tilt=0) {
    ctx.beginPath();ctx.ellipse(x,y,rx,ry,tilt,begin,end);
    ctx.lineWidth=width;ctx.strokeStyle=col;ctx.stroke();
  }
  function backdrop() {
    const {clientWidth:width,clientHeight:height}=canvas;
    if(!height||!width)return;
    w=Math.round(width*h/height);cx=w/2;
    scale=Math.min(1.6,Math.max(.9,height*2/h));
    sky.width=canvas.width=Math.round(w*scale);
    sky.height=canvas.height=Math.round(h*scale);
    ctx.setTransform(scale,0,0,scale,0,0);
    const g=sky.getContext('2d');
    g.scale(scale,scale);
    paintSkyline(g,w,h,glow);
    dirty=false;
  }

  const headquarters=createSara(ctx,{polygon,stroke,glow,ring});

  function stream(x,y,endY,color,t,powered,send) {
    const dx=cx-x;
    const start=x+Math.sign(dx)*80;
    const c1=x+.53*dx,c2=x+.32*dx;
    const bz=(a,b,c,d,u)=>a*(1-u)**3+3*b*(1-u)**2*u+3*c*(1-u)*u*u+d*u**3;
    const pt=u=>[bz(start,c1,c2,cx,u),bz(y,y,endY,endY,u)];
    ctx.beginPath();ctx.moveTo(start,y);ctx.bezierCurveTo(c1,y,c2,endY,cx,endY);
    ctx.strokeStyle='#090d30b8';ctx.lineWidth=powered?11:6;ctx.stroke();
    ctx.strokeStyle=color+(powered?'ff':'9d');ctx.lineWidth=powered?4:2;ctx.stroke();
    if(!powered)return;
    for(let j=0;j<3;j++){
      let u=(t*.5+j/3)%1;if(!send)u=1-u;
      const [a,b]=pt(u);
      glow(a,b,35,color+'dd');
      const [c,d]=pt(u+(send?.015:-.015));
      ctx.save();ctx.translate(a,b);ctx.rotate(Math.atan2(d-b,c-a));
      polygon([[-13,-8],[6,0],[-13,8],[-8,0]],'#edffff');
      ctx.restore();
    }
  }

  // A workstation unfolds from each moving pod. Its symbol follows the
  // agent's real assignment. The dial is replay progress, never job progress.
  const tools=[
    'M4 9h6V3H4zM14 9h6V3h-6zM9 22h6v-6H9zM7 9v3h10V9m-5 3v4',
    'M6 2h8l5 5v15H6zM14 2v6h5M9 12h7M9 16h5',
    'M8 2h8M10 2v7L4 19q-1 3 2 3h12q3 0 2-3L14 9V2M8 14h8',
    'M7 5l-6 7 6 7M17 5l6 7-6 7M14 3l-4 18',
    'M3 5L12 2l9 3v6q0 7-9 11-9-4-9-11zM8 12l3 3 5-6',
    'M3 12h4l3-8 4 16 3-8h4'
  ].map(d=>new Path2D(d));
  function instrument(i,x,y,t,side,col,reveal){
    if(reveal<=0)return;
    const dx=side*(w<1120?96:108);
    const sy=y-88+wave(t,2.4)*4;
    glow(x+dx,sy,86,col+'65');
    polygon([[x+side*39,y-9],[x+dx-28,sy+22],[x+dx+28,sy+22]],col+'31');
    ctx.save();ctx.translate(x+dx,sy);ctx.scale(reveal,reveal);
    const points=[[-41,-34],[31,-34],[41,-24],[41,34],[-41,34]];
    polygon(points,'#080f29ec',col,2.5);
    polygon([[-40,-33],[30,-33],[39,-24],[-40,-24]],col+'55');
    for(let n=0;n<3;n++){
      ctx.fillStyle=col;ctx.fillRect(-35+n*8,-30,4,3);
    }
    ctx.save();ctx.translate(-31,-13);ctx.scale(1.42,1.42);
    ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle=col;ctx.lineWidth=2;
    ctx.stroke(tools[i]);ctx.restore();
    for(let n=0;n<4;n++){
      ctx.fillStyle=n===0?'#e5ffff':col;
      ctx.fillRect(10,-13+n*10,14+7*wave(t+n*.2,1.2),4);
    }
    ctx.restore();
  }
  function pod(i,x,y,t,active,standby,reveal){
    const a=crew[i],col=a.tint,side=x<cx?1:-1;
    const r=w<1050?78:87;
    const off=wave(t+i*.6,3.6)*4;
    if(standby)ctx.globalAlpha=.72;
    glow(x,y-54,151,col+(active?'70':'27'));
    const hull=(yy,rx,ry,color,line)=>{
      ctx.beginPath();ctx.ellipse(x,yy,rx,ry,0,0,tau);
      ctx.fillStyle=color;ctx.fill();
      if(line){ctx.strokeStyle=line;ctx.lineWidth=2;ctx.stroke();}
    };
    for(const s of [-1,1]){
      const ox=x+s*r*.62;
      const height=(active?38:21)+wave(t+i,.53)*3;
      const plume=ctx.createLinearGradient(ox,y+30,ox,y+30+height);
      plume.addColorStop(0,col);plume.addColorStop(.25,col+'80');plume.addColorStop(1,col+'00');
      polygon([[ox-11,y+27],[ox+11,y+27],[ox+5,y+30+height],[ox-5,y+30+height]],plume);
    }
    hull(y+13,r-4,28,'#0d1229',a.low);
    hull(y+8,r,29,col);
    hull(y+4,r+1,30,'#121935');
    hull(y,r,29,'#1a2340',col);
    ring(x,y,r-11,24,col+'7c',2);
    for(let j=0;j<7;j++){
      const x0=x+(j-3)*16;
      const y0=y+35-((j-3)**2)*.68;
      ctx.fillStyle=j%2?a.low:'#1c2848';ctx.fillRect(x0-4,y0,8,4);
    }
    if(active){
      glow(x,y,106,col+'75');
      ring(x,y,r+12,39,col+'88',2);
      for(let j=0;j<3;j++){
        const begin=t*1.2+j*tau/3;
        ring(x,y,r+12,39,col,4,begin,begin+.76);
      }
      instrument(i,x,y,t,w<1250&&i%3===0?-side:side,col,reveal);
    }
    hull(y-3,46,11,'#060c29ad');
    ctx.save();
    const size=active?4.35:3.83;
    ctx.translate(x-size*16,y-size*31-5+off);
    ctx.scale(size,size);
    robot(ctx,i,t,0,active);
    ctx.restore();
    ctx.globalAlpha=1;
    a.tag.style.left=x/w*100+'%';
    a.tag.style.top=(y+41)/h*100+'%';
  }
  return function draw(t,active,unused,send,progress,still){
    if(dirty)backdrop();
    ctx.drawImage(sky,0,0,w,h);
    skyTraffic(ctx,w,t,glow,polygon);
    const travel=still?1:smooth(clamp(Math.min(progress,1-progress)*4.8));
    const reveal=still?1:smooth(clamp((Math.min(progress,1-progress)-.12)*9));
    const nodes=crew.map((_,i)=>{
      const row=i%3,side=i<3?1:-1;
      const edge=w<1120?[.173,.129,.173][row]:[.233,.129,.233][row];
      const dx=active.includes(i)?w*[.028,.041,.018][row]*travel:0;
      const x=(side===1?w*edge:w*(1-edge))+side*dx;
      const y=(w<1120?[196,449,692]:[220,453,683])[row];
      return {x,y};
    });
    const ports=[251,322,568,251,438,583];
    nodes.forEach(({x,y},i)=>stream(x,y,ports[i],crew[i].tint,t,active.includes(i),send));
    const factor=Math.min(1.07,w/1200);
    headquarters(t,cx,factor,active);
    nodes.forEach(({x,y},i)=>pod(i,x,y,t,active.includes(i),unused.includes(i),reveal));
  };
}
