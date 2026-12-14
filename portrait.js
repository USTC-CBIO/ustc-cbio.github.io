// Each point corresponds to a location in the photograph. The small RGB tables
// let the study run from file:// without granting access to local image pixels.
(function () {
  'use strict';
  const vertex = `
    precision highp float;
    attribute vec2 position;
    attribute vec3 pigment;
    attribute vec3 seed;
    uniform vec2 resolution, pointer;
    uniform float size, pitch, time, push, zoom, spread, vivid;
    varying vec4 ink;
    varying float softness, mark;
    void main() {
      vec2 p = position;
      float depth = seed.x;
      mark=0.;
      float rim = smoothstep(.24, .55, length(p-.5));
      float dist = length((p-pointer)*resolution)/min(resolution.x,resolution.y);
      float gust = push*(1.-smoothstep(.0,.19,dist));
      float phase = time * (.36 + .44*depth) + seed.y*6.28;
      vec2 wind = vec2(sin(phase+p.y*18.), cos(1.2*phase+p.x*16.));
      p += (wind*(.28+.65*rim+2.5*gust) + (p-pointer)*gust*93.)/resolution;
      p += (pointer-.5) * (depth-.5) * .019 * push * rim;
      // The right side of the field settles onto a sampling grid. Moving
      // through it releases the same particles, leaving the raw photo intact.
      float grid = 0.;
      if (vivid > .5) {
        float front=.57+.07*sin(time*.38+p.y*4.)-.22*(p.y-.5);
        grid=smoothstep(front-.19,front+.12,p.x)*(1.-smoothstep(1.08,2.8,zoom))*(1.-gust);
        vec2 stepSize=3.*pitch/resolution;
        vec2 center=(floor(position/stepSize)+.5)*stepSize;
        p=mix(p,center,.97*grid);
      }
      float scale = zoom*(1.+(depth-.5)*.46*spread);
      vec2 target = vec2(.49,.448);
      p = (p-target)*scale + target;
      p += (seed.yz-.5)*spread*spread*1.15;
      gl_Position = vec4(p*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
      float bokeh = smoothstep(.94,1.,depth) * rim;
      float diameter = size*(1.04+.72*seed.z + (2.65+3.6*vivid)*bokeh)*(1.+gust*.32);
      gl_Position.xy += (.009*wind + .055*(pointer-.5))*vivid*bokeh*push;
      gl_PointSize = diameter*sqrt(zoom)*(1.+spread*depth*1.15);
      // The CBIO mark moves from blue squares to green circles. Here each
      // sample retains its location, while its colour controls the geometry.
      if (vivid > .5) {
        float intensity=max(max(pigment.r,pigment.g),pigment.b);
        float light=pow(intensity,.63);
        float balance=clamp((pigment.g-.32*pigment.b)/(intensity+.001),0.,1.);
        mark=.18+.82*balance;
        float hue=clamp(pigment.r/(intensity+.02),0.,1.);
        vec3 blue=mix(vec3(.12,.48,.99),vec3(.08,.92,.99),seed.z*.87);
        vec3 green=mix(vec3(.02,.74,.69),vec3(.42,1.,.48),seed.y);
        vec3 dye=mix(blue,green,balance);
        dye=mix(dye,vec3(.82,.99,.99),.74*hue+.16*light);
        float sparkle=.9+.1*sin(phase*1.35);
        float focal=smoothstep(.79,1.,seed.z)*rim;
        float width=(.48+.67*light+.48*seed.y)*(1.+.24*gust);
        gl_PointSize=size*width*sqrt(zoom)*(1.+1.4*spread+1.6*focal);
        softness=mix(.19,.88,focal);
        ink=vec4(dye*min(1.2,.76+.65*light)*sparkle,
                 smoothstep(.012,.72,light)*(.54+.46*seed.z)*(1.-focal*.24));
        gl_PointSize*=1.+grid*.6;
        ink.a*=1.-grid*.65;
        softness=mix(softness,.14,grid);
        if (intensity < .006) gl_Position.xy=vec2(2.);
        return;
      }
      vec3 color = pigment;
      float lum = dot(color,vec3(.23,.64,.13));
      color = mix(vec3(lum),color,1.+vivid*.69);
      color += vivid*(.065*sqrt(max(color,vec3(0.))) + bokeh*vec3(.15,.12,.09));
      color *= .96 + .19*(seed.y-.32) + .08*bokeh;
      color = mix(color,vec3(.67,.24,.18),spread*.24);
      ink = vec4(color, (.82+.18*seed.x)*(1.-bokeh*.3));
      softness = min(.95, .22 + .7*bokeh + .25*spread);
    }`;
  const fragment = `
    precision mediump float;
    varying vec4 ink;
    varying float softness, mark;
    void main() {
      vec2 uv=abs(gl_PointCoord*2.-1.);
      float radius=length(uv);
      if(mark>0.) radius=mix(max(uv.x,uv.y),radius,smoothstep(.25,.78,mark));
      float alpha = 1.-smoothstep(1.-softness,1.,radius);
      gl_FragColor = vec4(ink.rgb,ink.a*alpha);
    }`;

  function renderer(canvas) {
    const gl = canvas.getContext('webgl',{alpha:true,antialias:false,depth:false,powerPreference:'low-power'});
    if (!gl) return null;
    const program = gl.createProgram();
    for(const [type,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader,src);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) return null;
      gl.attachShader(program,shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) return null;
    gl.useProgram(program);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    for (const [name,width,offset] of [['position',2,0],['pigment',3,2],['seed',3,5]]) {
      const location = gl.getAttribLocation(program,name);
      gl.enableVertexAttribArray(location);
      gl.vertexAttribPointer(location,width,gl.FLOAT,false,32,offset*4);
    }
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    const uniform = Object.fromEntries(['resolution','size','pitch','time','pointer','push','zoom','spread','vivid']
      .map(n=>[n,gl.getUniformLocation(program,n)]));
    let count;
    function resize(data,w,h,spacing,cbio) {
      gl.viewport(0,0,canvas.width,canvas.height);
      gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
      count=data.length/8;
      gl.uniform2f(uniform.resolution,w,h);
      gl.uniform1f(uniform.size,spacing*canvas.width/w);
      gl.uniform1f(uniform.pitch,spacing);
      gl.uniform1f(uniform.vivid,cbio?1:0);
    }
    function draw(t,x,y,push,zoom,spread) {
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(uniform.time,t);
      gl.uniform2f(uniform.pointer,x,y);
      gl.uniform1f(uniform.push,push);
      gl.uniform1f(uniform.zoom,zoom);
      gl.uniform1f(uniform.spread,spread);
      gl.drawArrays(gl.POINTS,0,count);
    }
    return {resize,draw};
  }

  window.createPortrait=function(canvas,photo,cbio) {
    const {w:cols,h:rows,rgb} = window.photoSamples;
    const colors=atob(rgb);
    let gpu=renderer(canvas);
    canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();gpu=null;});
    canvas.addEventListener('webglcontextrestored',()=>{gpu=renderer(canvas);w=0;});
    let w=0,h=0;
    function fit(width,height) {
      w=width; h=height;
      const aspect=cbio ? cols/rows : 1.6;
      const mobile=w/h<.82;
      const focusX = cbio ? (mobile ? .465 : .525) : (mobile ? .456 : .495);
      const focusY = cbio ? (mobile ? .46 : .51) : .506;
      const imageWidth=Math.max(w/(cbio ? .62 : .954),h*aspect/(cbio ? (mobile ? .633 : .71) : .879));
      const imageHeight=imageWidth/aspect;
      const left=w*.5-imageWidth*focusX, top=h*.5-imageHeight*focusY;
      Object.assign(photo.style,{left:left+'px',top:top+'px',width:imageWidth+'px',height:imageHeight+'px'});
      // Transform origins are measured in image pixels, the shader uses viewport coordinates.
      photo.style.transformOrigin=(.49*w-left)+'px '+(.448*h-top)+'px';
      const ratio=Math.min(devicePixelRatio,1.8,Math.sqrt(2100000/(w*h)));
      canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
      let state=973;
      function rand() { state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296; }
      const gap=cbio ? Math.max(mobile?1.54:1.88,Math.sqrt(w*h/218000)) :
        Math.max(mobile?2.55:3.25,Math.sqrt(w*h/89000));
      const nx=Math.ceil(w/gap),ny=Math.ceil(h/gap);
      const samples=new Float32Array(nx*ny*8);
      let k=0;
      for(let j=0;j<ny;j++) for(let i=0;i<nx;i++) {
        const px=(i+.5+.76*(rand()-.5))*gap;
        const py=(j+.5+.76*(rand()-.5))*gap;
        const ix=Math.floor(cols*(px-left)/imageWidth);
        const iy=Math.floor(rows*(py-top)/imageHeight);
        const id=(iy*cols+ix)*3;
        samples[k++]=px/w;samples[k++]=py/h;
        samples[k++]=colors.charCodeAt(id)/255;
        samples[k++]=colors.charCodeAt(id+1)/255;
        samples[k++]=colors.charCodeAt(id+2)/255;
        samples[k++]=rand();samples[k++]=rand();samples[k++]=rand();
      }
      if(gpu) gpu.resize(samples,w,h,gap,cbio);
      else if(cbio) {
        // A static, sampled plate for browsers without accelerated graphics.
        const ctx=canvas.getContext('2d');
        if(!ctx)return;
        ctx.scale(ratio,ratio);
        for(let i=0;i<samples.length;i+=8){
          const [, ,r,g,b,rand]=samples.subarray(i,i+6);
          const light=Math.pow(Math.max(r,g,b),.63);
          if(light<.065) continue;
          ctx.globalAlpha=Math.min(1,light*1.3);
          ctx.fillStyle=r>g&&r>b?'#bff6f2':g>b?(rand>.4?'#5be29b':'#24c4aa'):'#40bffc';
          const d=(.8+.6*rand)*gap;
          ctx.fillRect(samples[i]*w,samples[i+1]*h,d,d);
        }
      }
    }
    return function draw({width,height,time,x,y,push,zoom,spread,fade,imageMix=0}) {
      if(w!==width || h!==height) fit(width,height);
      photo.style.transform='scale('+zoom+')';
      if(cbio){
        const visible=1-fade;
        const original=imageMix;
        photo.style.opacity=visible*original;
        canvas.style.opacity=visible*(1-original);
        canvas.style.transform=gpu?'none':'scale('+zoom+')';
        if(gpu && visible>0 && original<.999)gpu.draw(time,x,y,push,zoom,spread);
        return;
      }
      photo.style.opacity=(1-fade)*(gpu ? (cbio ? .84 : .94)*Math.max(0,1-spread*2.9) : 1);
      canvas.style.opacity=gpu ? (1-fade)*((cbio ? .87 : .56)+(cbio ? .13 : .44)*Math.min(1,spread*4)) : 0;
      if(gpu && fade<1) gpu.draw(time,x,y,push,zoom,spread);
    };
  };
})();
