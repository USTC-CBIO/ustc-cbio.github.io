// A row of the fluorescence image becomes a line of heights. Work from the
// same RGB samples as the opening so the file:// and inline versions agree.
window.createIntensityMap = function (canvas, samples) {
  'use strict';
  const ctx=canvas.getContext('2d');
  const {w,h}=samples;
  let values, previous, size;
  function prepare() {
    const data=atob(samples.rgb);
    const gray=new Float32Array(w*h);
    values=new Float32Array(w*h);
    for(let i=0;i<gray.length;i++){
      const j=i*3;
      gray[i]=(.2126*data.charCodeAt(j)+.7152*data.charCodeAt(j+1)+.0722*data.charCodeAt(j+2))/255;
    }
    // Smooth over a small neighborhood before plotting the ridges, so
    // single bright pixels do not obscure fainter features behind them.
    const kernel=[1,4,7,10,12,10,7,4,1], blur=new Float32Array(w*h);
    for(let i=4;i<gray.length-4;i++){
      for(let j=0;j<9;j++)blur[i]+=gray[i+j-4]*kernel[j]/56;
    }
    for(let i=4*w;i<gray.length-4*w;i++){
      let sum=0;
      for(let j=0;j<9;j++)sum+=blur[i+(j-4)*w]*kernel[j];
      values[i]=Math.sqrt(sum/56);
    }
  }
  function height(x,y) {
    if(x<0||x>=w-1||y<0||y>=h-1)return 0;
    const u=Math.floor(x),v=Math.floor(y),i=v*w+u;
    const a=x-u,b=y-v;
    return ((1-a)*values[i]+a*values[i+1])*(1-b)+((1-a)*values[i+w]+a*values[i+w+1])*b;
  }
  function ease(a,b,p) {
    const t=Math.max(0,Math.min(1,(p-a)/(b-a)));
    return t*t*(3-2*t);
  }
  return function draw(progress,zoom,stacked) {
    if(!ctx)return;
    const p=stacked?1:progress;
    const alpha=ease(.22,.6,p);
    canvas.style.opacity=alpha;
    if(!alpha)return;
    const d=Math.min(1260,Math.round(canvas.clientWidth*Math.min(2,Math.max(1.5,devicePixelRatio))));
    if(!d||(previous===p && size===d))return;
    if(!values)prepare();
    previous=p;
    if(size!==d){size=d;canvas.width=canvas.height=d}
    const tilt=ease(.28,.9,p);
    const pitch=tilt*1.03, depth=Math.cos(pitch), rise=Math.sin(pitch)*.345;
    const span=h/zoom,cx=w*.5+h*.03*(1-1/zoom),cy=h*(.44+.06/zoom);
    const lines=80, steps=208;
    ctx.setTransform(d,0,0,d,0,0);
    ctx.fillStyle='#041d32';ctx.fillRect(0,0,1,1);
    ctx.translate(.5,.5+tilt*.115);
    ctx.rotate(-.13*tilt);
    ctx.lineWidth=.0026;
    ctx.lineJoin='round';
    for(let j=-lines;j<lines;j++){
      const y=j/lines,base=y*depth;
      if(base>.56)break;
      const band=ctx.createLinearGradient(0,base,0,base-.195);
      band.addColorStop(0,'#1e669a');
      band.addColorStop(.16,'#1cb0d5');
      band.addColorStop(.46,'#44ebbb');
      band.addColorStop(.72,'#a0f6b5');
      band.addColorStop(1,'#eefff8');
      ctx.beginPath();ctx.moveTo(-.625,base);
      for(let i=-steps*.625;i<=steps*.625;i++){
        const x=i/steps;
        ctx.lineTo(x,base-height(cx+x*span,cy+y*span)*rise);
      }
      ctx.lineTo(.625,base);
      ctx.fillStyle='rgba(2,26,47,.84)';
      ctx.fill();
      ctx.strokeStyle=band;
      ctx.stroke();
    }
  };
};
