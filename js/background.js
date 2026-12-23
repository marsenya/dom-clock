// Фон: кольца, лучи, пузыри и искры одним фрагментным шейдером (GLSL).
const Background = (() => {
  const vs = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  const fs = `
  #ifdef GL_FRAGMENT_PRECISION_HIGH
  precision highp float;
  #else
  precision mediump float;
  #endif
  uniform vec2 res;uniform float time,scale,mixT,palA,palB;
  uniform vec3 A[6],B[6];
  float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
  float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
  // цвет слоя: при смене сцены внешние кольца перекрашиваются первыми
  vec3 layer(int l){
    for(int i=0;i<5;i++) if(i==l){
      float k=smoothstep(0.,1.,clamp((mixT-float(4-i)*.13)/.45,0.,1.));
      return mix(A[i],B[i],k);
    }
    return A[0];
  }
  void main(){
    vec2 p=(gl_FragCoord.xy-res*.5)/scale;   // 720 ед. = высота кадра 16:9, y вверх
    float pulse=sin(3.14159*clamp(mixT,0.,1.));
    float pal=mixT<.6?palA:palB;
    vec3 glow=mix(A[5],B[5],clamp(mixT,0.,1.));
    vec3 col=layer(0);
    // центральный круг
    float tl=clamp(dot(p,vec2(-.6,.8))/300.,0.,1.);
    if(pal<.5) col=mix(col,vec3(.96,.48,.42),tl*tl*.8);
    else if(pal<1.5) col=mix(col,vec3(.09,.84,.87),exp(-length(p-vec2(0.,90.))/170.));
    else col=mix(col,vec3(.47,.59,.86),smoothstep(-5.,15.,-dot(p,vec2(.45,.9))-45.));
    float R0=310.+7.*sin(time*.7);
    R0*=1.-.5*pulse*pulse;
    for(int i=0;i<9;i++){
      float fi=float(i);
      float r=i==0?R0:i==1?510.:i==2?650.:i==3?735.:735.+(fi-3.)*140.;
      if(i>0) r=(r+9.*sin(time*.5+fi*1.7))*(1.-pulse*(.3-.03*min(fi,8.)));
      vec2 c=vec2(sin(time*.23+fi)*7.,cos(time*.19+fi*2.)*5.);
      float d=length(p-c)-r;
      int l=i<4?i+1:(mod(fi,2.)<.5?3:4);
      vec3 up=layer(l);
      float a=atan(p.y-c.y,p.x-c.x);
      up*=1.+.07*sin(a*2.+fi+time*.15);
      // тень верхнего кольца на нижнем
      if(i>0) col*=1.-.22*exp(min(d,0.)/26.)*step(d,0.);
      // лучи из-под края
      if(i<2 && d>0.){
        float n=noise(vec2(a*38.+fi*9.,time*.35))*.65+noise(vec2(a*95.,time*.6))*.35;
        float low=.2+.8*smoothstep(.5,-.9,sin(a));
        float ray=pow(n,2.2)*exp(-d/(i==0?120.:90.))*low*(i==0?1.35:.6);
        up=mix(up,glow,clamp(ray+.35*exp(-d/22.)*low,0.,.92));
      }
      col=mix(col,up,smoothstep(-1.2/scale,1.2/scale,d));
    }
    // пузыри
    for(int i=0;i<24;i++){
      float fi=float(i);
      vec2 h=vec2(hash(vec2(fi,1.3)),hash(vec2(fi,7.7)));
      float side=i<19?-1.:1.;
      vec2 c=vec2(side*(230.+h.x*420.)+22.*sin(time*.4+fi),
                  mod(h.y*900.+time*(8.+h.x*14.),900.)-450.);
      float r=13.+34.*hash(vec2(fi,3.1));
      float d=length(p-c);
      if(d<r){
        vec2 q=(p-c)/r;
        float z=sqrt(max(0.,1.-dot(q,q)));
        float n=noise(vec2(q.x*2.+fi,q.y*7./(z+.5)+time*.5));
        vec3 iri=.5+.5*cos(6.283*(n+vec3(0.,.33,.67)));
        vec3 b=mix(glow,iri,.35)*(.55+n*.7)+pow(max(0.,1.-length(q-vec2(-.35,.4))),3.);
        float alpha=(.12+.46*hash(vec2(fi,9.)))*smoothstep(r,r-3.,d);
        col=mix(col,b,alpha*(.45+.55*n));
      }
    }
    // искры
    vec2 g=(p+vec2(time*6.,-time*11.))/11.;
    vec2 id=floor(g);
    float s=hash(id);
    if(s>.93){
      float dot_=smoothstep(.22,0.,length(fract(g)-.5));
      float zone=smoothstep(100.,-320.,p.y)*smoothstep(240.,380.,length(p));
      col+=glow*dot_*zone*(pal>1.5?.9:.4)*(.5+.5*sin(time*3.+s*90.));
    }
    // мягкий отсвет слева и виньетка
    col=mix(col,glow,.1*exp(-length(p-vec2(-420.,200.))/240.));
    col*=1.-.18*smoothstep(500.,1100.,length(p));
    gl_FragColor=vec4(col,1.);
  }`;

  let gl, u, canvas;
  const rgb = h => [1,3,5].map(i => parseInt(h.slice(i,i+2),16)/255);
  const pals = CONFIG.palettes.map(p => new Float32Array(p.flatMap(rgb)));

  function init(el){
    canvas = el;
    gl = el.getContext('webgl', {antialias:false, powerPreference:'low-power'});
    if(!gl) return false;
    const prog = gl.createProgram();
    for(const [type,src] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
      const s = gl.createShader(type);
      gl.shaderSource(s,src); gl.compileShader(s);
      if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){ console.error(gl.getShaderInfoLog(s)); return false; }
      gl.attachShader(prog,s);
    }
    gl.linkProgram(prog);
    if(!gl.getProgramParameter(prog,gl.LINK_STATUS)) return false;
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,3,-1,-1,3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
    u = {};
    for(const n of ['res','time','scale','mixT','palA','palB','A','B']) u[n] = gl.getUniformLocation(prog,n);
    return true;
  }

  // sec: секунда внутри минуты (0..60)
  function draw(time, sec, scale){
    if(!gl) return;
    const tl = CONFIG.timeline;
    let i = 0;
    while(i+1 < tl.length && sec >= tl[i+1][0]) i++;
    const cur = tl[i][1], prev = tl[(i+tl.length-1)%tl.length][1];
    const k = (sec - tl[i][0]) / CONFIG.transition;
    const changing = cur !== prev && k < 1;
    const a = changing ? prev : cur;
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.uniform2f(u.res,canvas.width,canvas.height);
    gl.uniform1f(u.time,time % 3600);
    gl.uniform1f(u.scale,scale);
    gl.uniform1f(u.mixT,changing ? k : 0);
    gl.uniform1f(u.palA,a);
    gl.uniform1f(u.palB,cur);
    gl.uniform3fv(u.A,pals[a]);
    gl.uniform3fv(u.B,pals[cur]);
    gl.drawArrays(gl.TRIANGLES,0,3);
  }
  return {init, draw};
})();
