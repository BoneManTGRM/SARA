// Coordinates are in the deck artwork's native pixels. Each crew member has
// a station and a handoff point on their own side of the central projector.
const crew = [
  {name:'Sage', role:'Orchestrator', tint:'#70f2bd', mid:'#31be95', low:'#1b756d', x:560,y:380,to:[634,516]},
  {name:'Nova', role:'Research', tint:'#c6a0ff', mid:'#9b6ee4', low:'#634ba0', x:306,y:545,to:[469,652]},
  {name:'Atlas', role:'Architecture', tint:'#79ceff', mid:'#449be6', low:'#3d5d9f', x:1276,y:552,to:[1120,650]},
  {name:'Pico', role:'Engineering', tint:'#ffbd70', mid:'#ee8744', low:'#a35048', x:629,y:850,to:[505,748]},
  {name:'Iris', role:'Verification', tint:'#ff93c5', mid:'#e6579c', low:'#933b79', x:958,y:850,to:[1080,748]},
  {name:'Bolt', role:'Reliability', tint:'#ffe57a', mid:'#e8b93e', low:'#ae6a3c', x:1024,y:382,to:[953,519]}
];
const floor = document.getElementById('st-canvas');
const brush = floor.getContext('2d');
const wave = (t,period) => Math.sin(t*Math.PI*2/period);
const clamp = x => Math.min(1,Math.max(0,x));
const smooth = x => x*x*(3-2*x);
const ink='#10122b', slate='#333654', steel='#777f9f', white='#fff9e9';
function robot(g, index, t, stride, working, portrait=false) {
  const {tint,mid,low}=crew[index];
  const px=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
  const blink = !portrait && (t+index*1.07)%3.35<.12;
  const step=Math.round(wave(t,.34)*stride*2);
  const nod=portrait?0:Math.round(wave(t+index,1.7)*.64-Math.abs(step)*.35);
  g.save();
  // Articulated boots, shoulder pads and chassis.
  for(const side of [-1,1]){
    const x=side<0?8:17,y=26+side*step;
    px(x+1,y-3,5,6,ink);px(x,y,7,5,ink);px(x+1,y,5,3,low);
    px(x+1,y,4,2,tint);px(x+1,y+4,5,1,slate);
  }
  px(8,15,16,12,ink);px(10,26,12,2,ink);px(10,18,12,8,low);
  px(10,19,12,5,mid);px(10,21,12,3,tint);
  px(13,20,6,4,ink);px(14,21,4,2,slate);px(14,21,2,1,white);
  px(12,25,8,1,steel);px(13,26,6,1,slate);
  for(const side of [-1,1]){
    const x=side<0?4:22;
    const y=18-side*step+(working?Math.round(wave(t+side,.38)) : 0);
    px(x,y,6,7,ink);px(x+1,y+4,5,5,ink);
    px(x+1,y+1,4,4,mid);px(x+1,y+1,3,2,tint);
    px(x+2,y+6,3,2,steel);px(x+2,y+5,3,1,'#c7cde3');
  }
  // Dome, bevel, headphones and black glass.
  g.translate(0,nod);
  px(8,4,16,17,ink);px(6,5,20,15,ink);px(4,7,24,11,ink);
  px(5,7,22,10,low);px(7,6,18,13,mid);px(9,5,14,15,low);
  px(6,7,20,9,tint);px(8,6,16,3,tint);
  px(9,5,13,1,tint);px(8,6,9,1,white);px(6,8,2,4,white);
  px(11,5,6,1,white);px(24,8,2,8,mid);
  px(6,17,20,1,low);px(10,18,12,1,mid);px(11,19,8,1,tint);
  for(const x of [2,26]){
    px(x,10,4,7,ink);px(x+1,11,2,5,mid);px(x+1,11,2,2,tint);
    if(index===2||index===5)px(x,11,2,4,tint);
  }
  const offset=portrait?0:Math.round(wave(t+index,4)*.8);
  g.save();g.translate(offset,0);
  px(8,9,16,9,ink);px(7,10,18,7,ink);
  px(9,10,14,7,'#141d37');px(9,10,5,1,'#445578');px(8,11,2,1,slate);
  for(const x of [11,19]){
    if(blink)px(x,14,2,1,tint);
    else {px(x,12,2,4,tint);px(x,12,2,1,white);}
  }
  if(index===4){px(9,15,2,1,mid);px(21,15,2,1,mid);}
  if(index===2){px(9,11,5,1,mid);px(18,11,5,1,mid);}
  g.restore();
  if(index===0){
    px(15,1,2,4,ink);px(12,1,3,2,mid);px(11,0,4,2,tint);
    px(17,0,4,3,mid);px(18,-1,4,2,tint);px(16,2,2,2,tint);
  }else if(index===1){
    for(const x of [6,21]){px(x,1,5,6,ink);px(x+1,2,3,5,mid);px(x+1,2,2,3,tint);}
    px(14,6,4,2,white);
  }else if(index===3){
    px(6,6,20,4,ink);px(7,5,18,4,mid);px(10,3,12,4,ink);px(11,4,10,4,tint);
    px(15,3,3,5,mid);px(5,8,23,2,mid);px(5,8,22,1,'#ffde92');
  }else if(index===4){
    px(22,3,5,5,ink);px(23,3,3,6,tint);px(21,5,7,2,tint);px(24,5,2,2,white);
  }else{
    const x=index===2?10:20;
    px(x,0,2,6,ink);px(x-1,0,4,3,mid);px(x-1,-1,3,3,tint);px(x,0,1,1,white);
    if(index===5){px(12,5,4,2,low);px(11,7,4,1,low);}
  }
  g.restore();
  if(working&&!portrait){
    // A lit data slate with a three-frame key press.
    const tap=Math.round(wave(t,.31));
    px(14,21,13,8,ink);px(15,22,11,5,slate);px(16,22,9,4,'#12596d');
    px(16,23,5+tap,1,tint);px(16,25,3,1,white);
    px(12,24+tap,4,3,ink);px(13,24+tap,3,2,tint);
    px(24,24-tap,4,3,ink);px(25,24-tap,2,2,tint);
  }
}
function avatar(canvas,i){
  const g=canvas.getContext('2d');
  g.translate(0,5);g.scale(2,2);
  robot(g,i,0,0,false,true);
}
function halo(x,y,r,color){
  const grad=brush.createRadialGradient(x,y,0,x,y,r);
  grad.addColorStop(0,color);grad.addColorStop(1,color.slice(0,7)+'00');
  brush.fillStyle=grad;brush.fillRect(x-r,y-r,2*r,2*r);
}
function scene(t,active,phase,reduced,participants){
  const g=brush;
  g.clearRect(0,0,floor.width,floor.height);
  // Scintillation through the observation windows and motes over the seed.
  for(let i=1;i<32;i++){
    const x=105+(i*113)%1340,y=64+(i*i*31)%159;
    const v=wave(t+i*.8,2.5+i%4);
    if(v<.5)continue;
    g.fillStyle='#fafaff';g.globalAlpha=(v-.5)*1.5;
    g.fillRect(x-1,y-5,2,10);g.fillRect(x-5,y-1,10,2);
  }
  g.globalAlpha=1;
  halo(792,463,140+10*wave(t,2),'#3ffaca42');
  for(let i=1;i<23;i++){
    const phase=(t*.29+i*.16)%1;
    g.globalAlpha=1-phase;g.fillStyle='#84ffdb';
    g.fillRect(714+(i*43)%150+wave(t+i,2)*5,513-172*phase,4,4);
  }
  g.globalAlpha=1;
  const actors=crew.map((a,i)=>{
    const lead=participants.includes(i);
    const p=lead&&!reduced?smooth(clamp(Math.min((phase-.09)*5,(.92-phase)*5))):0;
    const work=lead&&p>=1;
    const idle=!reduced&&active!==-1&&!lead?wave(t+i,6+i/7):0;
    const x=a.x+(a.to[0]-a.x)*p+idle*23;
    const y=a.y+(a.to[1]-a.y)*p+Math.abs(idle)*15;
    const tag=a.tag;
    tag.style.left=x/15.86+'%';
    tag.style.top=(y-165)/9.92+'%';
    return {i,x,y,work,lead,moving:(p>0&&p<1)||Math.abs(idle)>.1&&Math.abs(idle)<.7};
  });
  for(const {i,x,y,work,lead,moving} of actors.sort((a,b)=>a.y-b.y)){
    const a=crew[i];
    g.save();
    g.translate(Math.round(x),Math.round(y));
    g.fillStyle='#06082199';g.beginPath();g.ellipse(0,1,62,15,0,0,Math.PI*2);g.fill();
    if(lead){
      halo(0,-20,110,a.tint+'55');
      g.beginPath();g.ellipse(0,0,70+wave(t,1.6)*6,20,0,0,Math.PI*2);
      g.lineWidth=3;g.strokeStyle=a.tint;g.stroke();
    }
    g.translate(-72,-136);g.scale(4.5,4.5);
    robot(g,i,t,moving?1:0,work);
    g.restore();
    if(work){
      const f=clamp((phase-.33)/.36);
      // Animate small role-specific glyphs above the active worker's slate.
      const bx=x+(x<790?78:-132), by=y-112+Math.round(wave(t,.9)*4);
      g.fillStyle='#0b112e';g.fillRect(bx-4,by-4,63,49);
      g.fillStyle=a.tint;g.fillRect(bx,by,55,41);
      g.fillStyle='#111c38';g.fillRect(bx+3,by+3,49,35);
      g.fillStyle=a.tint;
      if(i===2||i===5){
        for(let col=0;col<4;col++){const h=12+Math.round(7*wave(t+col*.12,.7))+col*2;g.fillRect(bx+8+col*11,by+33-h,7,h);}
      }else if(i===4){
        g.beginPath();g.moveTo(bx+12,by+21);g.lineTo(bx+22,by+30);g.lineTo(bx+42,by+10);g.strokeStyle=a.tint;g.lineWidth=6;g.stroke();
      }else{
        for(let line=0;line<3;line++){
          g.fillRect(bx+8,by+9+line*10,5,5);
          g.fillRect(bx+18,by+9+line*10,Math.round(16+12*wave(t+line,.62)),4);
        }
      }
      const xx=x+(789-x)*f,yy=(y-57)+(435-y)*f-90*Math.sin(f*Math.PI);
      for(let j=1;j<8;j++){
        const tail=f-j*.019;
        if(tail>0&&f<1){
          g.globalAlpha=1-j/8;
          g.fillStyle=a.tint;g.fillRect(x+(789-x)*tail-4,(y-57)+(435-y)*tail-90*Math.sin(tail*Math.PI)-4,8,8);
        }
      }
      g.globalAlpha=1;
      halo(xx,yy,45,a.tint+'ad');
      g.fillStyle=a.tint;g.fillRect(xx-9,yy-9,18,18);g.fillStyle=white;g.fillRect(xx-6,yy-6,8,8);
    }
  }
}
