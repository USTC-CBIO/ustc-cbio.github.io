(() => {
  'use strict';
  const tau = Math.PI * 2;
  const { sin, cos, abs, max, min, hypot } = Math;
  const unit = n => max(0, min(n, 1));
  const mix = (a, b, t) => a + (b - a) * t;
  function smooth(a, b, v) {
    const t = unit((v - a) / (b - a));
    return t * t * (3 - 2 * t);
  }
  // Art direction in a 1265 x 800 viewport. The last two pairs are
  // projected offsets of the two satellites at the end of the tumble.
  const layout = [
    [97,75,43,0,0,60,15],[303,69,58,-59,14,-38,47],
    [563,77,45,-56,31,0,35],[752,77,54,-2,-75,12,45],
    [1018,96,44,19,-34,4,48],[603,32,40,17,-42,-15,13],
    [124,289,35,-18,45,39,23],[566,251,45,-26,-51,-18,-11],
    [128,421,37,-56,24,-16,-8],[432,451,33,-34,-33,-2,2],
    [951,424,40,-9,-53,-20,7],[1150,402,47,-40,-36,18,33],
    [1244,478,40,-4,66,-15,7],[-3,547,37,-25,23,12,-8],
    [384,666,48,-45,27,28,-31],[549,673,40,-42,-36,-10,24],
    [716,625,33,-2,1,33,32],[831,559,33,-35,17,24,-9],
    [1051,566,56,-31,21,23,74],[343,817,32,22,-34,3,9],
    [629,777,28,-18,22,22,-12],[1028,810,31,-26,-5,2,-7]
  ];
  const near = [[-48,295],[332,312],[632,428],[881,229],[1196,145],[962,758]];
  const colors = [
    [[157,57,51],[166,71,62],[173,76,64],[198,102,85],[194,130,122],[225,215,212]],
    [[115,86,117],[120,92,120],[140,111,136],[175,148,166],[157,135,152],[224,220,222]],
    [[57,96,155],[71,105,158],[99,129,174],[145,169,199],[141,159,187],[219,221,224]]
  ];
  const marine=[
    [[3,24,48],[5,42,69],[7,64,80],[2,25,43]],
    [[5,28,56],[11,55,96],[12,76,118],[3,30,51]],
    [[4,34,55],[8,65,84],[6,89,94],[3,38,56]]
  ];
  const stains=[
    ['#9bfff0','#37e1cc','#238f8b','#094a59'],
    ['#caffbe','#70ed91','#2fa94f','#095749'],
    ['#b9f0ff','#56baff','#1f67aa','#0b3766']
  ];
  function palette(v, tones=colors) {
    const i = v<1 ? 0 : 1;
    return tones[i].map((a,j) => 'rgb(' + a.map((q,k) =>
      Math.round(mix(q, tones[i+1][j][k], v-i))).join(',') + ')');
  }
  function surface(size) {
    const el = document.createElement('canvas');
    el.width = el.height = size;
    return el.getContext('2d');
  }
  function sphere(dark, light, kind) {
    const c = surface(kind === 2 ? 384 : 152), mid = c.canvas.width/2;
    c.translate(mid,mid);
    c.scale(mid-1,mid-1);
    const soft = kind === 1;
    const g = soft ? c.createRadialGradient(0,0,0,0,0,1) :
      kind === 2 ? c.createRadialGradient(.56,-.69,0,.48,-.52,1.77) :
      c.createRadialGradient(.38,.86,0,.29,.81,1.85);
    g.addColorStop(0,light);
    if (soft) {
      g.addColorStop(.64,'#d9dce1cb');
      g.addColorStop(.91,'#c2cddd92');
      g.addColorStop(1,'#bcc6da00');
    } else if (kind === 2) {
      g.addColorStop(.39,'#ccd6e6');
      g.addColorStop(.74,'#a2b5d2');
      g.addColorStop(.94,'#738aaa');
      g.addColorStop(1,dark);
    } else {
      g.addColorStop(.635,dark);
      g.addColorStop(1,light);
    }
    c.fillStyle = g;
    c.beginPath();c.arc(0,0,1,0,tau);c.fill();
    return c.canvas;
  }
  function lattice() {
    const rows = [[-1,0,1],[-1,0,1,2],[-2,-1,0,1,2],[-2,-1,0,1,2,3],[-3,-2,-1,0,1,2],[-3,-2,-1,0,1,2,3],[1,2]];
    const spots = [];
    rows.forEach((cols,i) => cols.forEach(j=>{
      const x = 694 + j*116 - (i%2)*56;
      const y = [183,219,284,315,379,413,475][i];
      spots.push({x,y,r:26});
      if(i<rows.length-1){
        const links = i%2 ? [j-1] : [j,j+1];
        links.forEach(k=>{
          if(!rows[i+1].includes(k))return;
          const xx=694+k*116-((i+1)%2)*56;
          spots.push({x:(xx+x)*.5,y:(y+[183,219,284,315,379,413,475][i+1])*.5,r:14});
        });
      }
    }));
    return spots;
  }
  function cellSprite(type, random, large = false) {
    const d = large ? 448 : 164;
    const c = surface(d), a = type*2.47;
    c.translate(d/2,d/2);c.scale(d*.38,d*.38);
    const [light,bright,base,deep]=stains[type%3];
    function bloom(x,y,r,color){
      const g=c.createRadialGradient(x,y,0,x,y,r);
      g.addColorStop(0,color+'cc');g.addColorStop(.36,color+'58');g.addColorStop(1,color+'00');
      c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
    }
    bloom(0,0,1.31,bright);
    const membrane = new Path2D();
    for(let i=0;i<=120;i++) {
      const t=i*tau/120, r=.98+.092*sin(3*t+a)+.05*sin(4*t-.4)+.033*cos(6*t+a)+.012*cos(13*t+a);
      membrane.lineTo(cos(t)*r,sin(t)*r*(.89+.065*cos(a)));
    }
    membrane.closePath();
    const cytoplasm = c.createRadialGradient(.34,-.57,.03,.25,-.18,1.21);
    cytoplasm.addColorStop(0,bright+'98');
    cytoplasm.addColorStop(.4,base+'b3');
    cytoplasm.addColorStop(.8,deep+'cb');
    cytoplasm.addColorStop(1,bright+'85');
    c.fillStyle=cytoplasm;c.fill(membrane);
    const rim=c.createLinearGradient(-.65,-.8,.7,.8);
    [light+'e7',bright+'54',light+'bc',bright+'55'].forEach((v,i)=>rim.addColorStop(i/3,v));
    c.strokeStyle=bright+'30';c.lineWidth=.085;c.stroke(membrane);
    c.strokeStyle=rim;c.lineWidth=.018;c.stroke(membrane);
    c.save();c.clip(membrane);
    for(let j=0;j<220;j++) {
      const f=random()*tau, m=Math.sqrt(random()),r=.004+.026*random()**4;
      if(j%17===0)bloom(m*cos(f),m*sin(f),.075,bright);
      c.beginPath();c.arc(m*cos(f),m*sin(f),r,0,tau);
      c.fillStyle=j%4?light+'9b':deep+'b6';c.fill();
    }
    c.translate(.11*cos(a),.12*sin(a));
    bloom(0,0,.74,bright);
    const nucleus=c.createRadialGradient(.12,-.18,0,.025,-.05,.45);
    nucleus.addColorStop(0,light);
    nucleus.addColorStop(.54,bright);
    nucleus.addColorStop(.87,base);
    nucleus.addColorStop(1,deep);
    c.fillStyle=nucleus;c.beginPath();c.ellipse(0,0,.425,.355,.74,0,tau);c.fill();
    c.strokeStyle=light+'a8';c.lineWidth=.014;c.stroke();c.clip();
    for(let j=0;j<145;j++){
      const angle=random()*tau, r=.43*Math.sqrt(random());
      c.fillStyle=j%3?light+'72':deep+'39';
      c.beginPath();c.arc(r*cos(angle),r*sin(angle),.004+.026*random()**3,0,tau);c.fill();
    }
    c.beginPath();c.arc(-.095,.065,.092,0,tau);c.fillStyle=deep+'92';c.fill();
    bloom(.14,-.083,.082,light);
    c.restore();
    return c.canvas;
  }
  // Resample the same cell sprite at fixed coordinates. Keeping the two
  // textures registered lets the graph emerge without a separate overlay.
  function dotSprite(sprite,step) {
    const d=sprite.width, c=surface(d);
    const rgba=sprite.getContext('2d').getImageData(0,0,d,d).data;
    for(let y=step/2;y<d;y+=step)for(let x=step/2;x<d;x+=step){
      const i=4*(Math.floor(y)*d+Math.floor(x));
      const alpha=rgba[i+3]/255;
      if(alpha<.14)continue;
      const light=Math.max(rgba[i],rgba[i+1],rgba[i+2])/255;
      const side=(.38+.44*light)*step;
      c.fillStyle='rgba('+[rgba[i]*1.25,rgba[i+1]*1.3,rgba[i+2]*1.4,alpha].join(',')+')';
      c.fillRect(x-side*.5,y-side*.5,side,side);
    }
    return c.canvas;
  }

  window.createField = function createField(canvas,isCbio,{graph=false}={}) {
    const ctx=canvas.getContext('2d',{alpha:false});
    let seed = 3481;
    function random() {
      seed = (Math.imul(seed,1664525)+1013904223)>>>0;
      return seed/4294967296;
    }
    const mist=Array.from({length:280},()=>[random(),random(),31+random()*25,random()]);
    const group=Array.from({length:65},(_,i)=>{
      const [x,y,r,h1,v1,h2,v2]=layout[i%layout.length];
      const a=random()*tau;
      return {x,y,r,h1,v1,h2,v2,phi:a,phase:random()*tau,spin:random()-.5,
        ax:random()*966-70,ay:random()*645-40,
        bx:random()*1100-40,by:random()*715+35,
        startR:8+random()*22, endR:13+random()*19};
    });
    const cluster=lattice();
    const ice=sphere('', '#e0e0e2',1);
    const glass=sphere('#5d7499','#dce2eb',2);
    const cells = isCbio ? [0,1,2,3,4,5].map(i=>cellSprite(i,random)) : [];
    const closeCells = isCbio ? [0,1,2].map(i=>cellSprite(i,random,true)) : [];
    const matrix=graph?dotSprite(closeCells[0],8):null;
    const nodes=graph?cells.map(cell=>dotSprite(cell,10)):[];
    const neighborhood = [[-137,-81,43],[-45,-115,51],[73,-85,57],[154,-31,37],
      [99,63,47],[-5,101,52],[-125,52,50],[0,0,61]];
    const links = [[0,1],[0,6],[1,2],[2,3],[3,4],[4,5],[5,6],[2,7],[5,7],[6,7],[1,7]];
    function drawNeighborhood(cx,cy,scale,amount,t,view) {
      ctx.save();ctx.translate(cx,cy);ctx.scale(scale,scale);
      const pulse=smooth(15.1,16.8,view)*(1-smooth(20.6,23.9,view));
      const types=[2,0,1,0,1,1,2,0];
      const link=graph?smooth(14.4,19.3,view):0;
      ctx.lineWidth=.8+link*.42;
      for(let i=0;i<links.length;i++){
        const [p,q]=links[i], [ax,ay]=neighborhood[p], [bx,by]=neighborhood[q];
        const bend=.095*sin(2.37*i+1)*(1-link);
        const ux=(ax+bx)/2+(ay-by)*bend,uy=(ay+by)/2+(bx-ax)*bend;
        const light=stains[types[p]][0];
        ctx.strokeStyle=light;ctx.globalAlpha=(.12+.21*pulse+link*.34)*amount;
        ctx.beginPath();ctx.moveTo(ax,ay);ctx.quadraticCurveTo(ux,uy,bx,by);ctx.stroke();
        if(!pulse)continue;
        const travel=(.33*t+i*.213)%1;
        for(let j=0;j<3;j++){
          const f=unit(travel-j*.054), b=1-f;
          const px=ax*b*b+2*b*f*ux+bx*f*f,py=ay*b*b+2*b*f*uy+by*f*f;
          ctx.globalAlpha=amount*pulse*Math.sin(f*Math.PI)*(1-j*.28);
          if(!j)stamp(flare,px,py,10-link*5.7);
          ctx.fillStyle=light;ctx.beginPath();ctx.arc(px,py,2.3-j*.56,0,tau);ctx.fill();
        }
      }
      neighborhood.forEach(([px,py,r],i)=>{
        const respond=pulse*max(0,sin(2.073*t+i*.8))**5;
        ctx.globalAlpha=amount*(.91+.09*respond);
        const id=types[i]+(i%2)*3, angle=i+.08*sin(i+t*.33);
        const size=r*(1.04+.04*respond)*(1-link*.37);
        ctx.globalAlpha*=1-link*.93;
        stamp(cells[id],px,py,size,angle);
        if(link){
          ctx.globalAlpha=amount*link;
          stamp(nodes[id],px,py,size);
          ctx.fillStyle=stains[types[i]][0];
          ctx.beginPath();ctx.arc(px,py,(i===7?6:3.5)+1.5*respond,0,tau);ctx.fill();
        }
      });
      ctx.restore();
    }
    const flare=isCbio?sphere('', '#c5fff4',1):null;
    let tone=-1, dots, col, backdrop, edge, previousW, previousH;
    const pattern=surface(180), noise=pattern.createImageData(180,180);
    for(let i=0;i<noise.data.length;i+=4) {
      const v=(random()+random()+random()-1.5);
      noise.data[i]=noise.data[i+1]=noise.data[i+2]=v>0?255:0;
      noise.data[i+3]=Math.round(abs(v)*(isCbio?7:15));
    }
    pattern.putImageData(noise,0,0);
    const grain=ctx.createPattern(pattern.canvas,'repeat');
    function stamp(sprite,x,y,r,angle=0) {
      if(angle===0){ctx.drawImage(sprite,x-r,y-r,2*r,2*r);return;}
      ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.drawImage(sprite,-r,-r,2*r,2*r);ctx.restore();
    }
    return function draw({progress=0,time=0,x=.5,y=.5,reduced=false}) {
      const w=canvas.clientWidth, h=canvas.clientHeight;
      if(!w||!h)return;
      const dpr=min(window.devicePixelRatio||1,1.7,Math.sqrt(1520000/(w*h)));
      const view=4+24*unit(progress);
      const hue = isCbio ? Math.round((smooth(5,12,view)+smooth(14,25,view))*80)/80 :
        Math.round((smooth(6.1,10,view)+smooth(10,13.3,view))*80)/80;
      if(w!==previousW||h!==previousH||hue!==tone) {
        if(w!==previousW||h!==previousH){
          canvas.width=Math.round(w*dpr);
          canvas.height=Math.round(h*dpr);
          previousW=w;previousH=h;
          ctx.setTransform(dpr,0,0,dpr,0,0);
          if(isCbio){
            edge=ctx.createRadialGradient(.62*w,.383*h,0,.62*w,.4*h,max(w,h)*.71);
            edge.addColorStop(0,'#37e8c922');edge.addColorStop(.4,'#147ab10b');edge.addColorStop(1,'#011322a9');
          } else {
          edge=ctx.createLinearGradient(0,0,w,0);
          edge.addColorStop(0,'#fff1ec13');edge.addColorStop(.14,'#ffefe900');
          edge.addColorStop(.86,'#ffefe900');edge.addColorStop(1,'#fff1ec13');
          }
        }
        tone=hue;
        col=palette(hue,isCbio?marine:colors);
        if(!isCbio)dots=sphere(col[4],col[5],0);
        backdrop=ctx.createLinearGradient(0,0,0,h);
        [0,.175,.469,1].forEach((q,i)=>backdrop.addColorStop(q,col[i]));
      }
      ctx.globalAlpha=1;ctx.fillStyle=backdrop;ctx.fillRect(0,0,w,h);
      ctx.fillStyle=edge;ctx.fillRect(0,0,w,h);
      const s=min(w/1265,h/800), k=Math.sqrt(w*h/(1265*800));
      const t=reduced?0:time, mx=reduced?0:x-.5, my=reduced?0:y-.5;
      const dissolve=1-smooth(5.9,8.2,view);
      if(isCbio) {
        for(const [u,v,r,f] of mist){
          ctx.globalAlpha=.14+.27*f;
          ctx.fillStyle=f>.5?'#8bffd1':'#79d5fc';
          const px=u*w+7*k*sin(t*.19+v*57),py=v*h+6*k*cos(t*.24+u*21);
          ctx.beginPath();ctx.arc(px,py,(.52+1.35*f*f)*k,0,tau);ctx.fill();
          if(f<.115){
            ctx.globalAlpha=.055+.04*dissolve;
            stamp(cells[Math.floor(v*6)],px,py,r*k);
          }
        }
      } else if(dissolve>0){
        ctx.fillStyle='#fff8ec';
        for(const [u,v,r,f] of mist){
          const amount=unit((hypot((u-.37)*1.5,v-.49)-.30)*3.2);
          if(amount<.02)continue;
          ctx.globalAlpha=amount*(.016+f*.032)*dissolve;
          ctx.beginPath();ctx.arc(u*w+12*k*sin(t*.34+v*57),v*h+9*k*cos(t*.45+u*21),r*k,0,tau);ctx.fill();
        }
      }
      const move1=smooth(5.3,10.3,view), move2=smooth(9.3,14.3,view);
      const frame=1-.19*(1-smooth(12,22,view))+.02*smooth(22,26,view);
      const free=1-smooth(7.4,14.3,view);
      const grow=smooth(13,21.3,view);
      const opacity=smooth(19,20.9,view)*(1-smooth(22.5,24.6,view));
      if(opacity>0 && !isCbio){
        const zoom=.92+.25*smooth(19,24,view);
        for(const p of cluster){
          const phase=.24*sin(p.x*77+p.y*63);
          ctx.globalAlpha=unit(opacity*(1.3+phase));
          stamp(ice,w*.55+(p.x-696)*s*zoom,h*.407+(p.y-327)*s*zoom,p.r*zoom*s);
        }
      }
      const graphIn=graph?smooth(11.9,15.25,view):0;
      const sampled=graph?smooth(8.3,13,view)*(1-smooth(24,27.8,view)):0;
      for(let i=group.length-1;i>=0;i--){
        const n=group[i];
        const alpha=i<layout.length?1:1-smooth(i<34?10.1:6.35,i<34?13.6:9.7,view);
        if(alpha<=.001)continue;
        const r=mix(mix(n.startR,n.endR,move1),n.r*(.755+grow*.245),move2)*k;
        const px=mix(mix(n.ax,n.bx,move1),632+(n.x-632)*frame,move2);
        const py=mix(mix(n.ay,n.by,move1),323+(n.y-323)*frame,move2);
        const drift=t*(.57+n.phase*.047);
        const ux=px*w/1265+k*(free*(46*sin(drift+n.phi)+23*sin(1.22*drift+n.phase))+mx*(10+free*30)*n.r/46);
        const uy=py*h/800+k*(free*34*cos(.83*drift+n.phi)+my*(8+free*24)*n.r/46);
        const angle=free*(n.phi+.45*view+1.7*n.spin*t);
        const roll=n.phase+free*.32*t;
        if(isCbio) {
          const signal=(graph?graphIn:smooth(12.9,18,view))*(1-smooth(23,25,view));
          const dx=ux-.54*w,dy=uy-.416*h;
          const push=signal*.46*(1-smooth(100,300,hypot(dx,dy)/k));
          const focus=smooth(6.6,8.7,view)*(1-smooth(11.6,14.2,view));
          const contrast=1-.74*smooth(.67,.88,uy/h)*(1-smooth(.28,.74,ux/w));
          const inside=1-smooth(165,325,hypot(dx,dy)/k);
          ctx.globalAlpha=.92*alpha*contrast*(1-.84*inside*max(signal,focus));
          const cx=ux+dx*push+5*k*sin(.38*t+n.phase),cy=uy+dy*push+6*k*sin(.29*t+n.phi);
          const alphaCell=ctx.globalAlpha;
          ctx.globalAlpha*=1-sampled*.94;
          stamp(cells[i%6],cx,cy,r*1.73,roll+.12*sin(.52*t+n.phi));
          if(sampled){
            ctx.globalAlpha=alphaCell*sampled*(1-signal*.63);
            stamp(nodes[i%6],cx,cy,r*1.73);
          }
          continue;
        }
        ctx.globalAlpha=.89*alpha;
        stamp(dots,ux,uy,r,roll);
        for(let j=0;j<2;j++){
          const a=j?n.h2:n.h1,b=j?n.v2:n.v1;
          const size=mix(hypot(a,b)/n.r,1.19,free);
          const dir=Math.atan2(b,a)+angle;
          const tx=r*size*cos(dir),ty=r*size*sin(dir);
          const tilt=1-free*.78*abs(sin(roll+view*.62));
          const lx=ux+tx*tilt,ly=uy+ty;
          ctx.globalAlpha=.80*alpha;
          stamp(dots,lx,ly,r*.69,roll-.15+j*.13);
        }
      }
      if(isCbio&&view>6.6&&view<14.2){
        const focus=smooth(6.6,8.7,view)*(1-smooth(11.6,14.2,view));
        const cx=w*.54+mx*16*k,cy=h*.416+my*16*k;
        const size=min(w*.39,h*.31)*(.75+.25*focus);
        const angle=.15*sin(.34*t);
        ctx.globalAlpha=focus;
        if(graph){
          // Reveal a single registered sample grid, moving left on scroll.
          const cut=cx+size*(1-2*smooth(8.1,11.9,view));
          ctx.save();ctx.beginPath();ctx.rect(0,0,cut,h);ctx.clip();
          stamp(closeCells[0],cx,cy,size,angle);
          ctx.restore();
          ctx.save();ctx.beginPath();ctx.rect(cut,0,w-cut,h);ctx.clip();
          stamp(matrix,cx,cy,size,angle);
          ctx.restore();
        }else stamp(closeCells[0],cx,cy,size,angle);
      }
      if(isCbio&&(graph?graphIn>0:view>13)&&view<25) {
        const amount=(graph?graphIn:smooth(13,17,view))*(1-smooth(23,25,view));
        const radius=min(w/(graph?480:560),h/440)*(.67+.38*smooth(13,23,view));
        drawNeighborhood(w*.54+mx*k*16,h*.416+my*k*16,radius,amount,t,view);
      }
      const forward=smooth(23.45,25.8,view);
      if(forward>0) {
        ctx.globalAlpha=forward;
        const magnify=.75+.25*forward+smooth(26.1,28,view)*2.7;
        for(let j=0;j<near.length;j++) {
          const [u,v]=near[j];
          const a=w*(.5+(u/1265-.5)*magnify)+mx*13*k;
          const b=h*(.538+(v/800-.538)*magnify)+my*13*k;
          if(isCbio) {
            if(graph)ctx.globalAlpha=forward*(1-.78*smooth(.66,.94,b/h));
            stamp(closeCells[j%3],a,b,117*k*magnify,j+.05*sin(t*.2+j));
          }
          else stamp(glass,a,b,101*k*magnify);
        }
      }
      ctx.globalAlpha=1;
      ctx.fillStyle=grain;ctx.fillRect(0,0,w,h);
    };
  };
})();
