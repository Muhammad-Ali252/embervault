// Embervault hero: one full-screen WebGL2 fragment shader (sphere-traced SDF "ember core" + sparks).
// No libraries. Falls back silently (CSS background stays) if WebGL2 is missing.
const VS = `#version 300 es
in vec2 p;void main(){gl_Position=vec4(p,0.,1.);}`;

const FS = `#version 300 es
precision highp float;
uniform vec2 uRes;uniform float uT;uniform vec2 uM;uniform vec3 uObj; // xy centre (ndc), z scale
uniform float uDim;
out vec4 o;
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float sdOcta(vec3 p,float s){p=abs(p);return (p.x+p.y+p.z-s)*.57735027;}
float sdTorus(vec3 p,vec2 t){vec2 q=vec2(length(p.xz)-t.x,p.y);return length(q)-t.y;}
float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
vec3 Q;float MAT;
float map(vec3 p){
  p.xz*=rot(uT*.35+uM.x*.9);p.yz*=rot(.35+uM.y*.6);
  float core=sdOcta(p,.62)-.05;
  vec3 a=p;a.xy*=rot(uT*.5);
  vec3 b=p;b.yz*=rot(1.05+uT*.3);
  vec3 c=p;c.xy*=rot(-1.0);c.xz*=rot(-uT*.4);
  float r1=sdTorus(a,vec2(1.08,.045));
  float r2=sdTorus(b,vec2(1.32,.035));
  float r3=sdTorus(c.yxz,vec2(1.56,.028));
  float rings=min(r1,min(r2,r3));
  MAT=rings<core?1.:0.;
  Q=p;
  return smin(core,rings,.02);
}
vec3 nrm(vec3 p){vec2 e=vec2(.0015,-.0015);return normalize(e.xyy*map(p+e.xyy)+e.yyx*map(p+e.yyx)+e.yxy*map(p+e.yxy)+e.xxx*map(p+e.xxx));}
vec3 env(vec3 d){
  float y=d.y*.5+.5;
  vec3 ink=vec3(.03,.035,.05);
  vec3 em=vec3(1.,.36,.12),ic=vec3(.21,.9,.82);
  vec3 c=mix(ink,em*.9,smoothstep(.35,1.,y)*.9);
  c+=ic*pow(max(0.,-d.x*.8+.2),3.)*.9;
  c+=em*pow(max(0.,d.x),4.)*.7;
  float st=smoothstep(.96,1.,sin(d.y*24.+d.x*4.)); // studio strip lights
  c+=vec3(1.,.92,.85)*st*.55*smoothstep(-.2,.6,d.y);
  return c;
}
vec3 sparks(vec2 uv,float t){
  vec3 acc=vec3(0);
  for(int i=0;i<3;i++){
    float fi=float(i),sc=7.+fi*6.;
    vec2 g=uv*sc;g.y-=t*(.25+.12*fi);
    vec2 id=floor(g),f=fract(g)-.5;
    float h=hash(id+fi*17.);
    vec2 off=(vec2(hash(id+3.1),hash(id+7.7))-.5)*.6;
    float d=length(f-off);
    float tw=.5+.5*sin(t*(1.5+h*3.)+h*40.);
    float s=smoothstep(.07-fi*.015,0.,d)*step(.55,h)*tw;
    acc+=mix(vec3(1.,.45,.16),vec3(.3,.95,.85),step(.82,h))*s*(.8-fi*.18);
  }
  return acc;
}
void main(){
  vec2 uv=(gl_FragCoord.xy*2.-uRes)/uRes.y;
  vec3 col=sparks(uv,uT)*.9*uDim;
  float alpha=clamp(max(col.r,max(col.g,col.b)),0.,1.);
  vec2 q=(uv-vec2(uObj.x*uRes.x/uRes.y,uObj.y))/uObj.z;
  vec3 ro=vec3(0,0,4.2),rd=normalize(vec3(q,-2.2));
  float t=0.,glow=0.,hit=0.;
  for(int i=0;i<64;i++){
    float d=map(ro+rd*t);
    glow+=.012/(.04+d*d*3.);
    if(d<.0012){hit=1.;break;}
    t+=d*.9;if(t>9.)break;
  }
  vec3 g=mix(vec3(1.,.36,.12),vec3(.21,.9,.82),.5+.5*sin(uT*.4))*glow*.05*uDim;
  col+=g;alpha=max(alpha,clamp(glow*.05*uDim,0.,.9));
  if(hit>.5){
    vec3 p=ro+rd*t;float m=MAT;vec3 n=nrm(p);
    vec3 v=-rd,r=reflect(rd,n);
    float fr=pow(1.-max(dot(n,v),0.),3.);
    vec3 base=m>.5?vec3(.9,.93,.97):mix(vec3(1.,.42,.14),vec3(1.,.18,.3),.5+.5*n.y);
    vec3 e=env(r);
    vec3 c=base*(.22+.95*e)+e*(.45+1.1*fr);
    if(m<.5)c+=vec3(1.,.35,.1)*(.25+.35*sin(uT*1.3+n.y*4.))*(.4+.6*fr);
    c+=vec3(.21,.9,.82)*fr*(m>.5?.35:.8);
    c+=pow(max(dot(r,normalize(vec3(.5,.8,.6))),0.),40.)*.8;
    if(m<.5){float fac=abs(fract(dot(Q,vec3(3.))*.9)-.5);c*=.82+.5*smoothstep(.0,.06,fac);} // facet banding
    col=mix(col,c*uDim+(1.-uDim)*c*.2,1.);alpha=1.;
  }
  col=col/(1.+col*.35);col=pow(col,vec3(.92));
  o=vec4(col*alpha,alpha);
}`;

export function startGL(canvas, getLayout) {
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' });
  if (!gl) return { setPulse() {} };
  const mk = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(s)); return null; } return s; };
  const vs = mk(gl.VERTEX_SHADER, VS), fs = mk(gl.FRAGMENT_SHADER, FS);
  if (!vs || !fs) return { setPulse() {} };
  const pr = gl.createProgram(); gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return { setPulse() {} };
  gl.useProgram(pr);
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = (n) => gl.getUniformLocation(pr, n);
  const uRes = U('uRes'), uT = U('uT'), uM = U('uM'), uObj = U('uObj'), uDim = U('uDim');

  let w = 0, h = 0, mx = 0, my = 0, tx = 0, ty = 0, pulse = 0;
  const cur = { x: 0.5, y: 0, s: 1, d: 1 };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const scale = () => Math.min(devicePixelRatio || 1, 2) * (innerWidth < 760 ? 0.55 : 0.6);
  const fit = () => {
    const k = scale(); w = Math.max(2, Math.floor(innerWidth * k)); h = Math.max(2, Math.floor(innerHeight * k));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    gl.viewport(0, 0, w, h);
  };
  addEventListener('resize', fit); fit();
  addEventListener('pointermove', (e) => { tx = (e.clientX / innerWidth - 0.5) * 2; ty = (e.clientY / innerHeight - 0.5) * 2; }, { passive: true });
  let last = performance.now(), T = 0, vis = true;
  document.addEventListener('visibilitychange', () => { vis = !document.hidden; if (vis) { last = performance.now(); loop(); } });
  function loop(now = performance.now()) {
    if (!vis) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now; T += reduce ? 0 : dt;
    const L = getLayout(); // {x,y,s,d}
    const k = 1 - Math.pow(0.001, dt);
    cur.x += (L.x - cur.x) * k; cur.y += (L.y - cur.y) * k; cur.s += (L.s - cur.s) * k; cur.d += (L.d - cur.d) * k;
    mx += (tx - mx) * k * 0.6; my += (ty - my) * k * 0.6; pulse *= 0.94;
    gl.uniform2f(uRes, w, h); gl.uniform1f(uT, T + pulse * 0.4);
    gl.uniform2f(uM, mx, my); gl.uniform3f(uObj, cur.x, cur.y, cur.s * (1 + pulse * 0.06)); gl.uniform1f(uDim, cur.d);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    requestAnimationFrame(loop);
  }
  loop();
  return { setPulse() { pulse = 1; } };
}
