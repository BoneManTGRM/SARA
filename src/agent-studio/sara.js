// SARA's living crown. Coordinates are local to the building centerline.
// Cache the intricate branches and blossom clusters once per studio.
function paintSakura(){
  const crown=document.createElement('canvas');
  crown.width=760;crown.height=680;
  const g=crown.getContext('2d');
  g.scale(2,2);g.translate(190,0);
  let seed=8796;
  const rnd=()=>((seed=seed*16807%2147483647)/2147483647);
  const fill=(d,color)=>{g.fillStyle=color;g.fill(new Path2D(d));};
  const wood=g.createLinearGradient(-8,179,12,310);
  wood.addColorStop(0,'#561345');wood.addColorStop(.6,'#923458');wood.addColorStop(1,'#251545');
  // A sinuous trunk and the exposed roots on the garden terrace.
  fill('M-72 313 Q-30 305 -18 284 Q-33 258 -5 223 L-41 181 L-10 187 L2 209 Q14 176 2 139 Q27 169 20 203 L65 163 L54 192 Q-21 257 17 284 Q29 303 74 316 Q30 311 12 308 L24 318 L-19 318 L-9 308Z',wood);
  fill('M-74 314Q-30 307 -20 285Q-32 258 -7 225L-28 197L1 224Q-21 268 -11 287Q-29 307 -74 314','#ff9279');
  fill('M51 311Q-12 288 5 245L30 211Q-8 281 51 311','#ffba8a');
  fill('M-18 317Q6 285 -6 263Q18 284 -18 317','#eb5481');
  const flowers=[];
  function limb(x,y,tx,ty,r,bend){
    const mx=(x+tx)/2+bend,my=(y+ty)/2+Math.abs(bend);
    g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(mx,my,tx,ty);
    g.strokeStyle='#47123e';g.lineWidth=r+2;g.stroke();
    g.strokeStyle='#a33c5a';g.lineWidth=r;g.stroke();
    g.strokeStyle='#ffb493';g.lineWidth=r*.22;g.stroke();
    return [.25*(x+2*mx+tx),.25*(y+2*my+ty)];
  }
  g.lineCap='round';
  for(const [x,y,tx,ty,r,bend] of [
    [-8,249,-121,201,11,-31],[-7,225,-101,142,12,15],
    [4,214,-49,102,11,0],[10,200,27,93,9,19],
    [14,206,111,146,13,23],[0,251,131,198,11,37],
    [-12,273,-93,242,6,-22],[19,209,71,124,7,-15]
  ]){
    const [mx,my]=limb(x,y,tx,ty,r,bend);
    for(let i=0;i<4;i++){
      const ex=tx+(rnd()-.5)*48,ey=ty+(rnd()-.55)*34;
      limb(mx,my,ex,ey,2+rnd()*3,(rnd()-.5)*29);
      flowers.push([ex,ey,18+15*rnd()]);
    }
    flowers.push([tx,ty,33]);
  }
  // Blossoms are sorted into overlapping tiers. Bright loose petals sit
  // over darker shaded tufts. Each run uses the same seed.
  flowers.push([-84,123,27],[-8,84,37],[-22,147,27],[43,145,35],[116,213,22],
    [80,229,21],[73,110,30],[-84,178,31],[-58,180,23],[7,163,23],[-110,242,15]);
  for(const [x,y,r] of flowers.sort((a,b)=>a[1]-b[1])){
    const dark=['#5c1859','#922071','#c63679','#ed5188','#ff829f','#ffb6b7','#fff2de'];
    for(let i=0;i<15;i++){
      const theta=rnd()*Math.PI*2,dist=rnd()*r*.9;
      const px=x+Math.cos(theta)*dist*1.19,py=y+Math.sin(theta)*dist*.58;
      const size=(.34+rnd()*.3)*r;
      g.beginPath();g.ellipse(px,py,size,size*.71,0,0,Math.PI*2);
      g.fillStyle=dark[py>y?1:3];g.fill();
    }
    for(let i=0;i<280;i++){
      const a=rnd()*Math.PI*2,dist=Math.sqrt(rnd());
      const ox=Math.cos(a)*dist,oy=Math.sin(a)*dist;
      const px=x+ox*r*1.49,py=y+oy*r*.99;
      const light=(1-oy)*2.34-ox*.65+Math.sin(ox*9)*.65+rnd()*2.6;
      g.fillStyle=dark[Math.min(6,Math.max(0,Math.floor(light)))];
      const size=1.6+rnd()*3.7;
      g.fillRect(Math.round(px),Math.round(py),size*1.34,size);
    }
  }
  return crown;
}

function createSara(ctx,{polygon,stroke,glow,ring}){
  const tree=paintSakura();
  const tau=Math.PI*2;
  const glass='#b1f7ff',ice='#66ebff',rose='#ff8eac';
  const gradient=(x1,y1,x2,y2,colors)=>{
    const g=ctx.createLinearGradient(x1,y1,x2,y2);
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
    return g;
  };
  function ellipse(y,r,d,fill,line,width=1){
    ctx.beginPath();ctx.ellipse(0,y,r,d,0,0,tau);
    ctx.fillStyle=fill;ctx.fill();
    if(line){ctx.strokeStyle=line;ctx.lineWidth=width;ctx.stroke();}
  }
  function star(x,y,r,color){
    glow(x,y,r*2.35,color+'77');
    polygon([[x,y-r],[x+r*.17,y-r*.19],[x+r*.83,y],[x+r*.16,y+r*.15],
      [x,y+r],[x-r*.17,y+r*.18],[x-r*.85,y],[x-r*.19,y-r*.19]],'#fffcef');
  }
  // A circular terrace with a beveled metallic rim and a band of windows.
  function terrace(y,r,d,depth,trim,windows,t){
    const edge=gradient(-r,0,r,0,['#131f4c','#4f658d','#142852','#101531','#545886','#111637']);
    ellipse(y+depth,r,d,edge,trim,2);
    ctx.fillStyle=edge;ctx.fillRect(-r,y,r*2,depth);
    if(windows){
      const shell=gradient(-r,0,r,0,['#16245b','#091936','#233258','#080e2c','#192154']);
      ctx.beginPath();ctx.ellipse(0,y+depth-5,r-1,d,0,0,Math.PI);
      ctx.ellipse(0,y+3,r-1,d,0,Math.PI,0,true);ctx.fillStyle=shell;ctx.fill();
      for(let i=0;i<windows;i++){
        const a=(i+.2)*Math.PI/windows,b=(i+.8)*Math.PI/windows;
        const pane=(angle,dy)=>[(r-2)*Math.cos(angle),y+d*Math.sin(angle)+dy];
        const lit=(i*19+7)%13;
        const color=lit<4?'#364379':lit<7?'#ffd392':lit<10?trim:glass;
        ctx.globalAlpha=lit<4?.68:.77+.2*wave(t+i,3);
        polygon([pane(a,6),pane(b,6),pane(b,depth-8),pane(a,depth-8)],color);
      }
      ctx.globalAlpha=1;
    }
    ring(0,y+depth-3,r,d,trim,2,0,Math.PI);
    ellipse(y,r,d,gradient(-r,0,r,0,['#536090','#232e5b','#294170','#152754','#576499']),glass,1.6);
    ring(0,y,r-6,d-2,trim,2.4);
  }

  // Tilted ring split along the camera plane. Points on the far arc
  // disappear behind the glass dome as they orbit.
  function halo(t,front,accent){
    const tilt=-.27;
    ctx.save();ctx.translate(0,200);ctx.rotate(tilt);
    const arc=front?0:Math.PI;
    for(const [r,d,col,line] of [[237,54,'#b490ff58',1],[221,48,'#f8d5ff99',2],[216,47,accent+'96',1]]){
      ring(0,0,r,d,col,line,arc,arc+Math.PI);
    }
    for(let i=0;i<4;i++){
      const a=t*tau/12+i*Math.PI/2;
      if((Math.sin(a)>=0)!==front)continue;
      const x=Math.cos(a)*221,y=Math.sin(a)*48;
      ring(0,0,221,48,accent,3,a-.18,a);
      star(x,y,i%2?6:10,accent);
    }
    ctx.restore();
  }

  function garden(t,accent){
    glow(0,201,274,'#4599ffc4');
    halo(t,false,accent);
    ctx.save();
    ctx.beginPath();ctx.arc(0,209,178,0,tau);ctx.clip();
    const dome=ctx.createRadialGradient(-30,183,8,0,202,192);
    ['#d8879d','#a0448c','#601c71','#1b194e','#10245a','#439fe5'].forEach((c,i)=>dome.addColorStop(i/5,c));
    ctx.fillStyle=dome;ctx.fillRect(-180,30,360,360);
    glow(-12,202,163,'#ff769faf');
    glow(0,318,170,accent+'88');
    ring(0,209,109,178,'#8acfef70',1.5);
    for(const i of [-1,1]){
      ctx.save();ctx.scale(i,1);
      polygon([[28,304],[53,279],[77,281],[86,266],[119,264],[151,234],[179,214],[179,317]],'#162657');
      for(let j=0;j<16;j++){
        const x=45+j*8,top=302-j*2.4-((j*13)%21);
        ctx.fillStyle=j%3?'#244851':'#13535c';ctx.fillRect(x,top,7,50);
        ctx.fillStyle=j%4?ice:'#ffe28b';ctx.fillRect(x+2,top+3,3,5);
      }
      ctx.restore();
    }
    // Plant the roots on a lit terrace above the observation gallery.
    terrace(304,157,20,30,accent,33,t);
    ellipse(302,145,18,gradient(0,284,0,320,['#125a72','#228f87','#0c435e','#10234d']),'#78ffe2',2);
    ring(0,302,96,12,'#8deeda',2.4);
    ellipse(298,77,11,'#1b2542');
    glow(0,293,77,'#ffa96996');
    ctx.drawImage(tree,-182,6,364,316);
    for(let i=0;i<82;i++){
      const a=i*tau/82;
      const x=Math.cos(a)*(129+(i*17%13)),y=298+Math.sin(a)*14;
      ctx.fillStyle=['#123956','#22997e','#6fe1a4','#164660'][i%4];
      ctx.fillRect(x-5,y-5,10,(i*13)%7+3);
      ctx.fillStyle=i%4?'#fce7a9':rose;ctx.fillRect(x,y-8,3,3);
    }
    // Floating blossoms, reflected light and moving fireflies.
    for(let i=0;i<75;i++){
      const f=(i*.619+t/(i%2?6:9))%1;
      const x=(i*137)%325-162+16*wave(t+i,6),y=74+f*244;
      const lum=Math.sin(Math.PI*f);
      ctx.globalAlpha=lum;
      if(i%5===0)star(x,y,4+wave(t+i,2)*2,rose);
      else{
        ctx.fillStyle=i%2?'#fff7ca':'#ff8bac';
        ctx.fillRect(x,y,4+2*wave(t+i,2),3);
      }
    }
    ctx.globalAlpha=1;
    const sheen=ctx.createLinearGradient(-142,70,155,280);
    [[0,'#bbfbff9f'],[.15,'#c1e6ff0f'],[.35,'#dae8ff00'],[.76,'#3db8ff00'],[1,'#94c9ff42']].forEach(([n,c])=>sheen.addColorStop(n,c));
    ctx.fillStyle=sheen;ctx.fillRect(-180,30,360,320);
    ring(0,209,166,166,'#f4ffffbc',6,3.58,4.15);
    ring(0,209,157,157,'#f4ffff84',2,3.72,4.36);
    ring(0,209,168,168,'#d2ffff82',4,5.82,6.42);
    ctx.restore();
    ring(0,209,179,179,'#91edff',3);
    ring(0,209,183,183,'#47ceff73',2);
    star(-98,58,14,ice);
    halo(t,true,accent);
  }

  // The central crystal rotates about its vertical axis. The visible facets
  // are projected from two polygonal rings at different elevations.
  function crystal(t,left,right){
    const y=533+wave(t,3)*6;
    glow(0,y,128,left+'99');
    glow(15,y,90,right+'b0');
    // Light from the split plinth rises in two opposing helices.
    for(let i=0;i<2;i++){
      const col=i?right:left;
      const f=(t/3+i*.5)%1;
      ctx.globalAlpha=Math.sin(Math.PI*f)*.6;
      ring(0,618-152*f,48+f*10,14,col,2);
      ctx.globalAlpha=1;
      for(let j=0;j<16;j++){
        const u=(t/3+j/16)%1,a=(1-i*2)*u*tau+t*tau/6;
        const x=52*Math.cos(a),py=615-u*155+12*Math.sin(a);
        ctx.globalAlpha=Math.sin(Math.PI*u);
        ctx.fillStyle=col;ctx.fillRect(x-1,py-2,3,5);
      }
      ctx.globalAlpha=1;
    }
    const point=(a,r,dy)=>[r*Math.cos(a),y+dy+r*.32*Math.sin(a)];
    const angle=t*tau/9;
    const upper=[0,y-74],lower=[0,y+70];
    for(let i=0;i<8;i++){
      const a=angle+i*tau/8,b=a+tau/8;
      if(Math.sin((a+b)/2)<0)continue;
      const u=point(a,40,-15),v=point(b,40,-15);
      const p=point(a,33,11),q=point(b,33,11);
      const colors=['#574ac4',left,'#cfffff',right];
      polygon([upper,u,v],colors[(i+1)%4],'#edffff',1);
      polygon([u,v,q,p],colors[i%4],glass,1);
      polygon([p,q,lower],gradient(p[0],p[1],0,y+65,[colors[(i+2)%4],'#2544a3']),glass,1);
    }
    star(-22,y-24,7+4*wave(t,1.5),glass);
    ring(0,y+8,69,16,left+'b2',2,0,Math.PI,-.2);
  }

  // The two arms fan out at the top and bottom. Their outer, windowed
  // edges stay in perspective while the central opening frames the seed.
  function wing(side,accent,t){
    ctx.save();ctx.scale(side,1);
    const metal=gradient(65,570,170,540,['#344781','#a4c9e9','#455493','#14254b','#9aa3d4']);
    const shell=new Path2D('M36 428L182 372 Q156 446 108 513 Q89 554 158 643 L76 641 Q44 558 61 511Z');
    ctx.fillStyle=metal;ctx.strokeStyle=glass;ctx.lineWidth=2;ctx.fill(shell);ctx.stroke(shell);
    const curve=(path,color,size)=>{
      ctx.strokeStyle=color;ctx.lineWidth=size;ctx.stroke(new Path2D(path));
    };
    curve('M64 444 Q42 504 137 630','#39528d',13);
    const half=(u,offset)=>[100+offset+u*u*53-18*u,531+u*108+offset*.18];
    for(let i=0;i<11;i++){
      const a=i*2/11-1,b=(i+1)*2/11-1;
      polygon([half(a,-31),half(a,10),half(b,10),half(b,-31)],'#101937','#7c9bcc',1.25);
      for(let j=0;j<4;j++){
        const x=j*9-27;
        const color=(j+i)%3===0?'#ffc67d':(i*3+j)%4===0?accent:'#3678aa';
        polygon([half(a+.05,x),half(a+.05,x+6),half(b-.04,x+6),half(b-.04,x)],color);
      }
    }
    curve('M168 407 C126 475 49 534 153 642','#122b5e',12);
    curve('M168 407 C126 475 49 534 153 642',accent,5);
    curve('M168 407 C126 475 49 534 153 642','#f3ffff',1.5);
    curve('M144 416 C118 456 58 501 68 557','#9dcef9',3);
    // A moving lift follows the same cubic as the illuminated outer edge.
    const u=(t/6+(side===1?.5:0))%1,v=1-u;
    const cubic=(a,b,c,d)=>a*v**3+3*b*v*v*u+3*c*v*u*u+d*u**3;
    star(cubic(153,49,126,168),cubic(642,534,475,407),8,accent);
    ctx.restore();
  }

  function foundation(t,left,right){
    glow(0,635,254,'#477cff73');
    for(const side of [-1,1]){
      const col=side===-1?left:right;
      for(let i=0;i<3;i++){
        const x=side*(32+i*42),y=674-i*4;
        const beam=gradient(0,y,0,807,[col+'c0',col+'3a',col+'00']);
        polygon([[x-17,y],[x+17,y],[x+8,787],[x-8,787]],beam);
        for(let j=0;j<6;j++){
          const f=(j*.39+i*.23+t/1.5)%1;
          ctx.globalAlpha=.86*(1-f);ctx.fillStyle=col;
          ctx.fillRect(x+(j*9)%23-11,y+f*108,2,17);
        }
        ctx.globalAlpha=1;
        glow(x,y+13,33,col+'a2');
      }
    }
    for(let i=0;i<3;i++){
      ring(0,651,181+i*22,44+i*8,'#6e95ff65',1.6);
      const a=t*tau/9+2*i;
      ring(0,651,181+i*22,44+i*8,i%2?left:right,3,a,a+.91);
    }
    terrace(680,80,16,16,ice,12,t);
    terrace(666,127,23,14,right,0,t);
    terrace(629,163,31,31,left,37,t);
    terrace(618,143,27,12,ice,0,t);
    ellipse(618,87,16,'#0a1435',right,2);
    ellipse(618,54,11,'#73dfff',glass,3);
    glow(0,616,68,left+'b2');
  }

  // Cut-metal letterforms on the skybridge, drawn directly in scene units.
  // The notched A's and the split crossbar remain visible at phone scale.
  const glyphs={
    S:new Path2D('M54 1H10L1 10V25L9 33H43V43H1V54H46L55 45V30L47 22H13V12H54Z'),
    A:new Path2D('M0 54L23 1H36L60 54H46L30 15L14 54ZM21 44L25 34H35L39 44Z'),
    R:new Path2D('M2 54V1H45L55 11V27L46 36H41L57 54H41L25 35H20V25H42V12H14V54Z')
  };
  function bridge(t,left,right){
    terrace(341,179,10,17,right,0,t);
    terrace(385,181,43,24,ice,38,t);
    const steel=gradient(-202,0,202,0,['#8797bd','#242b5c','#afc0ec','#f8f3ff','#62769f','#192043','#d7efff']);
    const plate=gradient(-196,0,196,0,['#13224a','#061734','#08122b','#100d30','#273361']);
    const edge=gradient(-185,0,185,0,[left,glass,right]);
    const outer=[[-199,332],[-143,352],[143,352],[199,332],[173,411],[134,435],[-134,435],[-173,411]];
    polygon(outer,steel,'#131332',4);
    polygon([[-192,339],[-139,356],[139,356],[192,339],[168,405],[132,429],[-132,429],[-168,405]],plate,edge,3);
    for(const side of [-1,1]){
      const c=side<0?left:right;
      ctx.save();ctx.scale(side,1);
      for(let i=0;i<3;i++){
        const x=146+i*10;
        stroke([[x,368-i*2],[x-10,406-i*4]],c,4);
      }
      glow(155,383,24,c+'67');
      ctx.restore();
    }
    ctx.save();ctx.translate(-133,365);
    ctx.shadowBlur=13;ctx.shadowColor='#4df1ff';
    const faces=gradient(0,0,0,55,['#ffffff','#faffff','#9afbee']);
    for(const [letter,x] of [['S',0],['A',67],['R',139],['A',207]]){
      ctx.save();ctx.translate(x,0);
      ctx.fillStyle=faces;ctx.fill(glyphs[letter]);ctx.restore();
    }
    ctx.restore();
    const u=(t/6)%1;
    star(u*254-127,354,6,ice);
  }

  function draw(t,x,scale,active){
    const left=crew[active[0]]?.tint??'#6bffe3';
    const right=crew[active.at(-1)]?.tint??'#75dfff';
    ctx.save();ctx.translate(x,0);ctx.scale(scale,1);
    foundation(t,left,right);
    crystal(t,left,right);
    wing(-1,left,t);wing(1,right,t);
    garden(t,left);
    bridge(t,left,right);
    ctx.restore();
  }
  return draw;
}
