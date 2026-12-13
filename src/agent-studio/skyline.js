// A deterministic painted layer. Build only at the resolution of the scene
// when the viewport changes. The foreground actors are drawn independently.
function paintSkyline(g,w,h,glow) {
  let seed=89582;
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  const box=(x,y,a,b,col)=>{g.fillStyle=col;g.fillRect(Math.round(x),Math.round(y),a,b);};
  const sky=g.createLinearGradient(0,0,0,h);
  ['#050c24','#102154','#393777','#a660ad','#372e6b','#141e44','#080d23'].forEach((col,i)=>sky.addColorStop(i/6,col));
  g.fillStyle=sky;g.fillRect(0,0,w,h);
  glow(w*.22,334,470,'#267fff61',g);
  glow(w*.86,342,410,'#ed7ac872',g);
  glow(w*.54,280,370,'#141749dc',g);
  // Low, irregular ribbons of starlight.
  for(let i=0;i<2800;i++){
    const x=rand()*w,y=285-(x/w)*294+(rand()+rand()+rand()-1.5)*155;
    const col=i%2?'#99c4ff':'#faafeb';
    if(i%3===0)glow(x,y,rand()*62+13,col+'06',g);
    g.globalAlpha=.58*rand()**2;
    box(x,y,1+rand(),1+rand(),col);
  }
  for(let i=0;i<1050;i++){
    const x=rand()*w,y=rand()*410,sz=.8+rand()**3*2.1;
    g.globalAlpha=.14+rand()*.86;
    box(x,y,sz,sz,i%4?'#e9ebff':'#9dfcff');
    if(i%43===0){
      glow(x,y,21,'#62cbff90',g);
      box(x-5,y,12,1,'#caf4ff');box(x,y-5,1,12,'#f1ffff');
    }
  }
  g.globalAlpha=1;
  // A ringed planet. Back ring, shaded body and foreground ring are separate.
  const radius=Math.min(72,w*.045);
  g.save();g.translate(w*(w<1120?.705:.658),91);g.rotate(-.28);g.scale(radius/70,radius/70);
  glow(-24,-22,182,'#ae83ff93',g);
  function rings(start){
    for(let i=0;i<8;i++){
      g.beginPath();g.ellipse(0,0,108+6*i,19+i,0,start,start+Math.PI);
      g.strokeStyle=['#ffcee87d','#f8adffca','#b1b2ffc2','#a7b3ff28'][i%4];
      g.lineWidth=i===2?5:1.8;g.stroke();
    }
  }
  rings(Math.PI);
  g.save();g.beginPath();g.arc(0,0,70,0,Math.PI*2);g.clip();
  const disc=g.createRadialGradient(-49,-54,4,-49,-54,138);
  ['#ffddf4','#d69bfc','#9269dc','#443799','#231c62','#12133b'].forEach((col,i)=>disc.addColorStop(i/5,col));
  g.fillStyle=disc;g.fillRect(-72,-72,144,144);
  for(let i=0;i<90;i++){
    const y=rand()*140-70;
    g.globalAlpha=.04+rand()**3*.12;
    box(-92,y,180,1+Math.floor(rand()*6),i%3?'#b7b7ff':'#36208d');
  }
  g.restore();g.strokeStyle='#edbaff82';g.lineWidth=2;
  g.beginPath();g.arc(0,0,69,1.9,5.6);g.stroke();rings(0);g.restore();
  // Wind-stretched cloud banks, kept at the distant horizon.
  for(let j=0;j<34;j++){
    const ox=rand()*w,oy=219+rand()*220,span=40+rand()*210;
    for(let i=0;i<26;i++){
      const x=rand()-.5,y=Math.floor((oy+rand()*13+x*x*55)/3)*3;
      box(ox+x*span,y,5+Math.floor(rand()*80),3,i%2?'#e998e62c':'#ffceec21');
    }
  }
  // Four planes of rooftops. Far buildings share the sky's atmospheric haze.
  const faces=['#574a91','#353678','#182853','#0d1739'];
  const sides=['#65569e','#424282','#243468','#15214a'];
  const lights=['#fbabcb','#b2bcff','#9baaff','#73ccff','#ffd3ac'];
  for(let layer=0;layer<4;layer++){
    let x=-70;
    while(x<w){
      const bw=Math.floor(17+rand()*(26+layer*24)), stripe=Math.round(bw*.25);
      const edge=Math.abs(x/w-.5)*2;
      const y=Math.round(410+layer*94+rand()*85-rand()*(90+layer*20)-edge**5*layer*42);
      box(x,y,bw+1,h-y,faces[layer]);
      box(x,y,stripe,h-y,sides[layer]);
      box(x,y,bw,2,'#c5b2ff59');
      if(rand()<.62){
        box(x+6,y-8,Math.floor(bw*.5),8,sides[layer]);
        const top=y-14-Math.floor(rand()*66);
        box(x+10,top,2,y-top,faces[layer]);box(x+9,top,4,4,'#ff9eae');
        glow(x+11,top,10,'#ff7eaf9a',g);
      }
      const col=lights[Math.floor(rand()*lights.length)],gap=6+layer,step=10+layer;
      const band=rand()<.3;
      for(let top=y+9;top<Math.min(y+250,h);top+=step){
        if(band&&rand()<.64){
          box(x+3,top,bw-6,3,col+'56');
          continue;
        }
        for(let dx=4;dx<bw-5;dx+=gap){
          if(rand()>.57)continue;
          box(x+dx,top,layer<2?2:4,layer<2?3:5,col+(rand()<.15?'af':'4f'));
        }
      }
      if(layer>1&&rand()<.42)box(x+bw-5,y+3,3,40+Math.floor(rand()*110),col+'af');
      x+=bw;
    }
  }
  const fade=g.createLinearGradient(0,150,0,h);
  fade.addColorStop(0,'#0b0f3500');fade.addColorStop(.45,'#090f335f');fade.addColorStop(1,'#040c21f0');
  g.fillStyle=fade;g.fillRect(0,0,w,h);
  // The tower casts a deep silhouette over distant roofs.
  glow(w*.5,498,370,'#0d1338f0',g);
}

// Tiny commuter craft crossing behind the agents. Time is the shared
// playback clock, so pausing and scrubbing never desynchronise the layers.
function skyTraffic(ctx,w,t,glow,polygon){
  for(let i=0;i<11;i++){
    const dir=i%2?1:-1,u=(t/[9,12,18][i%3]+i*.361)%1;
    const x=(dir===1?u:1-u)*(w+220)-110;
    const y=340+i*36+(u-.5)*(i%2?48:-70);
    const color=i%3?'#71ceff':'#ff97cf';
    ctx.save();ctx.translate(x,y);ctx.scale(dir,1);
    const tail=ctx.createLinearGradient(-72,0,0,0);
    tail.addColorStop(0,color+'00');tail.addColorStop(1,color+'d4');
    ctx.fillStyle=tail;ctx.fillRect(-72,-1,72,2);
    glow(0,0,13,color+'b3');
    if(i%4===0){
      polygon([[-1,-5],[6,-5],[13,-1],[18,0],[14,4],[1,4]],'#172553',color,1);
      ctx.fillStyle=color;ctx.fillRect(3,-3,4,2);
    }
    ctx.fillStyle='#faffff';ctx.fillRect(-2,-1,5,2);
    ctx.restore();
  }
  for(let i=0;i<2;i++){
    const p=(t/6+i*.5+.11)%1;
    if(p>.22)continue;
    const x=w*(i?.975:.5)-p*1490,y=12+p*678;
    ctx.globalAlpha=Math.sin(Math.PI*p/.22)*.85;
    const tail=ctx.createLinearGradient(x,y,x+115,y-52);
    tail.addColorStop(0,'#e9faff');tail.addColorStop(1,'#aceaff00');
    polygon([[x,y-2],[x+115,y-52],[x,y+2]],tail);
    glow(x,y,20,'#c7edffbb');ctx.globalAlpha=1;
  }
}
