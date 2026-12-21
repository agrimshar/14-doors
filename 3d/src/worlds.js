/* ---------- through the doors: fourteen small playable worlds ----------
   Two ways of moving. 'rail' carries you forward and you steer the cross-section; 'arena' is free walking.
   Everything that moves is drawn in immediate mode each frame: gem() for lights, slab() for solid things, dot() for glow. */
const W={on:false,s:null}, OVER=10;        // OVER: seconds you may stay after the door starts closing
let wScene=null, wCam=null, wBg=null, wFloor=null, wGem=null, wSlab=null, wDots=null, wTmp=null;
const WU={uT:{value:0},uM:{value:0},uM2:{value:-1},uMix:{value:0},uBeat:{value:0},uAux:{value:.5},uAsp:{value:1.6},uOff:{value:null},uDim:{value:.6},uBend:{value:null}};
const WORLD_HEAD=`uniform float uT,uBeat,uAux,uDim,uMix; uniform int uM,uM2; uniform vec2 uOff;
const int uShardN=0; const float uDawn=0.; const float uG=0.; const vec2 uPlayer=vec2(0.); const vec2 uRes=vec2(1.); uniform vec3 uShard[5];
${WORLDS}`;

/* a surface that shows a world: used by the doors in the house and in the hall */
function portalMat(i){
  return new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{uT:WU.uT,uBeat:{value:.3},uAux:{value:.5},uDim:{value:1},uMix:{value:0},uM:{value:i},uM2:{value:-1},uOff:{value:new THREE.Vector2()},uShard:{value:new Float32Array(15)},uH:{value:1},uA:{value:new THREE.Color(SUBS[i].a)}},
    vertexShader:'varying vec2 vP; varying vec3 vE; void main(){ vP=position.xy; vec4 m=modelViewMatrix*vec4(position,1.); vE=(vec4(m.xyz,0.)*modelViewMatrix).xyz; gl_Position=projectionMatrix*m; }',
    fragmentShader:WORLD_HEAD+`varying vec2 vP; varying vec3 vE; uniform float uH; uniform vec3 uA;
    void main(){ vec3 e=normalize(vE); vec2 p=(vP/uH-vec2(0.,.52))*1.7+e.xy/max(.25,abs(e.z))*.55; vec3 c=world(uM,p,uT,uAux);
      c=c*1.05+uA*.10; gl_FragColor=vec4(c*uDim,1.); }`});
}
/* an arched door: frame, a leaf on its left hinge, and the world behind it */
function mkDoor(s,w,h,lit){
  const g=new THREE.Group(), t=w*.075, col=hexN(s.a);
  const portal=new THREE.Mesh(new THREE.ShapeGeometry(archShape(w,h),20),portalMat(s.i)); portal.material.uniforms.uH.value=h; g.add(portal);
  const ringS=archShape(w+t*2,h+t); ringS.holes.push(archShape(w,h));
  const fm=lit?M(0x14101f,{rough:.35}):new THREE.MeshBasicMaterial({color:0x17122a});
  const frame=new THREE.Mesh(new THREE.ExtrudeGeometry(ringS,{depth:t*1.8,bevelEnabled:false,curveSegments:20}),fm); frame.position.z=-t*.9; g.add(frame);
  const edgeS=archShape(w+t*.5,h+t*.25); edgeS.holes.push(archShape(w,h));
  const edge=new THREE.Mesh(new THREE.ShapeGeometry(edgeS,20),new THREE.MeshBasicMaterial({color:col,side:THREE.DoubleSide})); edge.position.z=t*.92; g.add(edge);
  const hinge=new THREE.Group(); hinge.position.set(-w/2,0,t*.5); g.add(hinge);
  const tex=cTex(256,512,(c,W2,H2)=>{
    c.fillStyle='#120e20'; c.fillRect(0,0,W2,H2); const gd=c.createLinearGradient(0,0,0,H2); gd.addColorStop(0,s.a); gd.addColorStop(1,'#000'); c.globalAlpha=.28; c.fillStyle=gd; c.fillRect(0,0,W2,H2); c.globalAlpha=1;
    c.strokeStyle=s.a; c.lineWidth=4; for(const [x,y,ww,hh] of [[38,300,180,160],[38,210,180,66]]) c.strokeRect(x,y,ww,hh);
    c.fillStyle='#f7f0e3'; c.textAlign='center'; c.font='700 74px Syncopate, Arial Black, sans-serif'; c.fillText(s.code,W2/2,170);
    c.fillStyle=s.b; c.save(); c.translate(222,286); c.rotate(Math.PI/4); c.fillRect(-9,-9,18,18); c.restore();
  });
  const lg=new THREE.ExtrudeGeometry(archShape(w,h),{depth:t*.5,bevelEnabled:false,curveSegments:20}); lg.translate(w/2,0,0);
  const uv=lg.attributes.uv, ps=lg.attributes.position; for(let i=0;i<uv.count;i++) uv.setXY(i,ps.getX(i)/w,ps.getY(i)/h);
  const lm=lit?new THREE.MeshStandardMaterial({map:tex,roughness:.45,metalness:.2,emissive:0xffffff,emissiveMap:tex,emissiveIntensity:.55}):new THREE.MeshBasicMaterial({map:tex});
  const leaf=new THREE.Mesh(lg,lm); hinge.add(leaf);
  return {g,s,portal,hinge,leaf,edge,open:lit?.16:1,want:.16};
}
function tickDoor(d,dt,k=3.5){ d.open+=(d.want-d.open)*Math.min(1,dt*k); d.hinge.rotation.y=-d.open; }

/* ---------- the hall: every door at once. behind the title, and again at the end ---------- */
const HALL={scene:null,cam:null,doors:[],mode:'title',t:0};
function buildHall(){
  const sc=HALL.scene=new THREE.Scene(); sc.background=new THREE.Color(0x05040b); sc.fog=new THREE.Fog(0x05040b,7,21);
  HALL.cam=new THREE.PerspectiveCamera(48,1,.05,80);
  const real=new THREE.Group();
  SUBS.forEach((s,i)=>{
    const a=i/SUBS.length*TAU, r=8.2+(i%2)*1.5, d=mkDoor(s,1.75,3.5,false);
    d.g.position.set(Math.sin(a)*r,0,-Math.cos(a)*r); d.g.rotation.y=-a; real.add(d.g); HALL.doors.push(d);
    const pool=new THREE.Mesh(new THREE.CircleGeometry(2.3,32),new THREE.MeshBasicMaterial({color:hexN(s.a),transparent:true,opacity:.13,blending:THREE.AdditiveBlending,depthWrite:false})); pool.rotation.x=-Math.PI/2; pool.position.set(Math.sin(a)*(r-1.1),.012,-Math.cos(a)*(r-1.1)); sc.add(pool); d.pool=pool;
  });
  sc.add(real);
  const fl=new THREE.Mesh(new THREE.CircleGeometry(30,48),new THREE.MeshBasicMaterial({color:0x07060f,transparent:true,opacity:.8})); fl.rotation.x=-Math.PI/2; sc.add(fl); fl.renderOrder=2;
  // the reflection is the same doors drawn again upside down, under a dark sheet of glass
  HALL.mirror=new THREE.Group(); HALL.mirror.scale.y=-1; sc.add(HALL.mirror);
  for(const d of HALL.doors){ const c=d.g.clone(true); HALL.mirror.add(c); d.twin=c.children[3]; }
  const n=260, p=new Float32Array(n*3); for(let i=0;i<n;i++){ p[i*3]=R(-10,10); p[i*3+1]=R(0,5); p[i*3+2]=R(-10,10); }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(p,3));
  HALL.dust=new THREE.Points(g,new THREE.PointsMaterial({color:0xffd9b0,size:.022,transparent:true,opacity:.6,depthWrite:false,fog:false})); sc.add(HALL.dust);
}
function updHall(dt){
  HALL.t+=dt; const end=S.phase==='end', c=HALL.cam, asp=RW/RH, wide=asp>1.1;
  const yawH=(end?.9:0)+HALL.t*(REDUCE?.012:.045);
  c.position.set(-Math.sin(yawH)*1.6,1.62+.05*Math.sin(HALL.t*.4),Math.cos(yawH)*1.6);
  c.rotation.set(.03,-yawH+(wide?.32:0),0,'YXZ');
  c.aspect=asp; c.updateProjectionMatrix();
  HALL.doors.forEach((d,i)=>{
    const seen=end?!!S.taken[d.s.id]:true;
    d.want=end?(seen?1.9:0):1.05+.6*Math.sin(HALL.t*.35+i*1.7); tickDoor(d,dt,1.4); d.twin.rotation.y=d.hinge.rotation.y;
    const b=seen?1:.1; d.portal.material.uniforms.uDim.value=b; d.edge.material.color.setHex(hexN(d.s.a)).multiplyScalar(seen?1:.22); d.leaf.material.color.setScalar(seen?1:.4); d.pool.material.opacity=seen?.13:.02;
  });
  HALL.dust.position.y=.2*Math.sin(HALL.t*.2);
}

/* ---------- the stage ---------- */
function solidMat(o={}){
  return new THREE.ShaderMaterial({transparent:true,side:THREE.DoubleSide,uniforms:{uBend:WU.uBend,uCol:{value:new THREE.Color(o.color??0xffffff)},uEm:{value:o.em??.3},uRim:{value:o.rim??.8},uFar:{value:o.far||60},uAl:{value:o.al??1}},
    vertexShader:`varying vec3 vN,vV,vC; uniform vec2 uBend; uniform vec3 uCol; void main(){ mat4 im=mat4(1.);
      #ifdef USE_INSTANCING
      im=instanceMatrix;
      #endif
      vC=uCol;
      #ifdef USE_INSTANCING_COLOR
      vC*=instanceColor;
      #endif
      vec4 m=modelViewMatrix*im*vec4(position,1.); m.xy+=uBend*m.z*m.z; vN=mat3(modelViewMatrix)*mat3(im)*normal; vV=-m.xyz; gl_Position=projectionMatrix*m; }`,
    fragmentShader:`varying vec3 vN,vV,vC; uniform float uEm,uRim,uFar,uAl; void main(){ vec3 n=normalize(vN),v=normalize(vV); float f=1.-abs(dot(n,v)), d=length(vV);
      vec3 c=vC*mix(.18+.5*(.5+.5*n.y),1.,uEm)+vC*pow(f,2.2)*uRim; float a=uAl*(1.-smoothstep(.55,1.,d/uFar)); if(a<.01) discard; gl_FragColor=vec4(c,a); }`});
}
function mkStage(){
  WU.uOff.value=new THREE.Vector2(); WU.uBend.value=new THREE.Vector2(); wTmp=new THREE.Object3D(); wTmp.col=new THREE.Color();
  wScene=new THREE.Scene(); wCam=new THREE.PerspectiveCamera(78,1,.05,200);
  wBg=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:Object.assign({uShard:{value:new Float32Array(15)}},WU),
    vertexShader:'varying vec2 vU; void main(){ vU=position.xy; gl_Position=vec4(position.xy,1.,1.); }',
    fragmentShader:WORLD_HEAD+`uniform float uAsp; varying vec2 vU; void main(){ vec2 p=vec2(vU.x*uAsp,vU.y)+uOff; vec3 c=world(uM,p,uT,uAux); if(uM2>=0){ float m=smoothstep(.35,.65,fbm(p*1.2+uT*.08)); c=mix(c,world(uM2,p,uT,.5),m*uMix); } gl_FragColor=vec4(c*uDim,1.); }`}));
  wBg.frustumCulled=false; wBg.renderOrder=-10; wScene.add(wBg);
  wFloor=new THREE.Mesh(new THREE.PlaneGeometry(130,130,1,64),new THREE.ShaderMaterial({transparent:true,uniforms:{uBend:WU.uBend,uEye:{value:new THREE.Vector2()},uA:{value:new THREE.Color()},uB:{value:new THREE.Color()},uT:WU.uT,uBeat:WU.uBeat,uOrg:{value:new THREE.Vector2()},uKind:{value:0},uFar:{value:34}},
    vertexShader:'varying vec3 vW; uniform vec2 uBend; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vec4 m=viewMatrix*w; m.xy+=uBend*m.z*m.z; gl_Position=projectionMatrix*m; }',
    fragmentShader:`varying vec3 vW; uniform vec3 uA,uB; uniform float uT,uBeat,uKind,uFar; uniform vec2 uOrg,uEye;
      float ln(float x,float w){ float d=abs(fract(x)-.5); return smoothstep(.5-w,.5,d); }
      void main(){ vec2 p=vW.xz; vec2 q=vec2(p.x,p.y-uOrg.y); float d=length(p-uEye); vec3 c=uA*.05; float g=0.;
        if(uKind<.5){ vec2 id=floor(q/2.); float h=fract(sin(dot(id,vec2(12.9,78.2)))*43758.5); g=max(ln(q.x/2.,.03),ln(q.y/2.,.03))*.5; c+=mix(uA,uB,h)*(.08+.5*uBeat*step(.55,fract(h*7.+floor(uT*2.)*.37))); }
        else if(uKind<1.5){ float r=length(q),a=atan(q.y,q.x); g=smoothstep(.75,1.,sin(r*1.6-uT*1.4+sin(a*6.)*1.4))*.55; }
        else if(uKind<2.5){ g=max(ln(q.x/1.3,.05),0.)*.55; c+=uB*.35*smoothstep(.96,1.,sin(q.y*.5)); }
        else { g=ln(q.x+sin(q.y*.4+uT)*.3,.06)*.35; }
        c+=mix(uA,uB,.5+.5*sin(d*.3-uT))*g; c+=uA*.18*exp(-d*d*.06); gl_FragColor=vec4(c,.9*(1.-smoothstep(uFar*.35,uFar,d))); }`}));
  wFloor.rotation.x=-Math.PI/2; wScene.add(wFloor);
  const inst=(geo,n,mat)=>{ const m=new THREE.InstancedMesh(geo,mat,n); m.setColorAt(0,wTmp.col); m.frustumCulled=false; m.count=0; wScene.add(m); return m; };
  wGem=inst(new THREE.OctahedronGeometry(.24,0),420,solidMat({em:.85,rim:1.2,far:95}));
  wSlab=inst(new THREE.BoxGeometry(1,1,1),420,solidMat({em:.25,rim:1.1,far:95}));
  const N=2600, g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(N*3),3)); g.setAttribute('col',new THREE.BufferAttribute(new Float32Array(N*4),4)); g.setAttribute('sz',new THREE.BufferAttribute(new Float32Array(N),1));
  wDots=new THREE.Points(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uBend:WU.uBend,uPx:{value:600}},
    vertexShader:'attribute vec4 col; attribute float sz; uniform vec2 uBend; uniform float uPx; varying vec4 vC; void main(){ vec4 m=modelViewMatrix*vec4(position,1.); m.xy+=uBend*m.z*m.z; vC=col; gl_Position=projectionMatrix*m; gl_PointSize=min(uPx*.32,sz*uPx/max(.3,-m.z)); }',
    fragmentShader:'varying vec4 vC; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=max(0.,1.-d); gl_FragColor=vec4(vC.rgb*(a*a*a*1.3+smoothstep(.22,.0,d)*.9)*vC.a,1.); }'}));
  wDots.frustumCulled=false; wDots.renderOrder=5; wDots.max=N; wDots.n=0; wScene.add(wDots);
}
function put(m,x,y,z,sx,sy,sz,rx,ry,rz,c,k=1){
  if(m.count>=m.instanceMatrix.count) return; const o=wTmp; o.position.set(x,y,z); o.scale.set(sx,sy,sz); o.rotation.set(rx,ry,rz); o.updateMatrix();
  m.setMatrixAt(m.count,o.matrix); o.col.setRGB(c[0]*k,c[1]*k,c[2]*k); m.setColorAt(m.count,o.col); m.count++;
}
const gem=(x,y,z,s,c,k)=>put(wGem,x,y,z,s,s*1.25,s,0,G*1.6+x,0,c,k);
const slab=(x,y,z,sx,sy,sz,c,k,rz=0,ry=0)=>put(wSlab,x,y,z,sx,sy,sz,0,ry,rz,c,k);
function dot(x,y,z,s,c,a=1){
  const p=wDots, i=p.n; if(i>=p.max) return; p.n++; const A=p.geometry.attributes;
  A.position.array[i*3]=x; A.position.array[i*3+1]=y; A.position.array[i*3+2]=z; A.sz.array[i]=s; A.col.array[i*4]=c[0]; A.col.array[i*4+1]=c[1]; A.col.array[i*4+2]=c[2]; A.col.array[i*4+3]=a;
}
function label(txt,col,size=1){
  const t=cTex(256,128,(g)=>{ g.font='700 64px Syncopate, Arial Black, sans-serif'; g.textAlign='center'; g.textBaseline='middle'; g.fillStyle=col; g.shadowColor=col; g.shadowBlur=14; g.fillText(txt,128,68,240); });
  const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,depthWrite:false,fog:false})); sp.scale.set(size*2,size,1); return sp;
}
/* static scenery, thrown away when the door closes */
function scatter(geo,n,place,o){
  const m=new THREE.InstancedMesh(geo,solidMat(o),n), c=new THREE.Color(); m.frustumCulled=false; m.items=[];
  for(let i=0;i<n;i++){ const p=Object.assign({x:0,y:0,z:0,sx:1,sy:1,sz:1,rx:0,ry:0,rz:0},place(i)); m.items.push(p); c.setRGB(...(p.c||[1,1,1])); m.setColorAt(i,c); }
  setInst(m); wScene.add(m); W.deco.push(m); return m;
}
function setInst(m,f){ m.items.forEach((p,i)=>{ if(f) f(p,i); const o=wTmp; o.position.set(p.x,p.y,p.z); o.scale.set(p.sx,p.sy,p.sz); o.rotation.set(p.rx,p.ry,p.rz); o.updateMatrix(); m.setMatrixAt(i,o.matrix); }); m.instanceMatrix.needsUpdate=true; }
/* rail scenery: p.d is distance along the track and it wraps */
function stream(geo,n,span,place,o){ const m=scatter(geo,n,i=>{ const p=place(i); p.d=p.d??(i/n*span); return p; },o); m.span=span; W.streams.push(m); return m; }

/* ---------- lights ---------- */
function spawn(o){ if(W.items.length<330){ const it=Object.assign({x:0,y:1.2,z:0,d:0,v:1,s:1,c:W.ca,ph:R(TAU),home:0},o); W.items.push(it); return it; } }
function burst(x,y,z,c,n=10,sp=4){ for(let i=0;i<n&&W.parts.length<420;i++){ const a=R(TAU), b=R(-1,1), q=Math.sqrt(1-b*b); W.parts.push({x,y,z,vx:Math.cos(a)*q*sp*R(.4,1),vy:b*sp*R(.4,1)+1,vz:Math.sin(a)*q*sp*R(.4,1),l:1,c}); } }
const overK=()=>clamp((W.t-W.T)/OVER);
function gain(v,x,y,z,c){
  const m=1+1.5*overK(); W.got+=v*m; W.n++; W.combo++; W.pulse=1; burst(x,y,z,c||W.cb,8,4); sCollect();
  if(W.combo%15===0){ shout(W.combo+' in a row'); W.got+=2; }
}
function hurt(msg){ if(W.inv>0) return; W.inv=.8; W.combo=0; W.got=Math.max(0,W.got-2); W.shake=1; V.red=.55; sBoom(); if(msg) shout(msg); }
let shoutT=0;
function shout(t){ const el=$('#wShout'); el.textContent=t; el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); }

/* ---------- the fourteen ---------- */
const lathe=pts=>new THREE.LatheGeometry(pts.map(p=>new THREE.Vector2(p[0],p[1])),14);
const personGeo=()=>lathe([[0,.02],[.13,.02],[.15,.45],[.2,.86],[.17,1.02],[.22,1.2],[.29,1.36],[.27,1.43],[.09,1.48],[.075,1.54],[.12,1.6],[.145,1.7],[.12,1.81],[0,1.87]]);
const mushGeo=()=>lathe([[0,0],[.12,0],[.09,.7],[.1,.8],[.62,.72],[.58,.95],[.34,1.2],[0,1.3]]);
const grey=v=>[v,v,v];
const WD={
  md:{mode:'arena',T:20,par:40,sp:6.2,acc:7,R:15,floor:0,dim:.42,rule:'Walk up to people. They light up.',
    init(w){ w.crowd=scatter(personGeo(),54,i=>{ const a=i*2.4, r=2.8+Math.sqrt(i/54)*12.5; return {x:Math.sin(a)*r,z:Math.cos(a)*r,sx:R(.9,1.1),sy:R(.92,1.12),sz:R(.62,.74),c:grey(.3),l:0,ph:R(TAU)}; },{em:.5,rim:1.1}); w.chain=[]; },
    upd(w,dt){
      const c=new THREE.Color(), a=w.ca, b=w.cb;
      setInst(w.crowd,(p,i)=>{
        p.l=Math.max(0,p.l-dt*.085); p.y=Math.abs(Math.sin(w.t*Math.PI*124/120+p.ph*.2))*(.06+.22*p.l); p.ry=Math.sin(w.t*1.4+p.ph)*.5;
        if(p.l<=.05&&Math.hypot(p.x-w.px,p.z-w.pz)<2.3){ p.l=1; w.chain.push(p); if(w.chain.length>9) w.chain.shift(); for(let k=0;k<2;k++) spawn({x:p.x+R(-.4,.4),y:1.5+k*.4,z:p.z+R(-.4,.4),home:1,c:k?b:a}); burst(p.x,1.4,p.z,b,14,5); w.shake=.15; }
        const k=p.l; c.setRGB(lerp(.46,lerp(a[0],b[0],i%2),k),lerp(.2,lerp(a[1],b[1],i%2),k),lerp(.42,lerp(a[2],b[2],i%2),k)); w.crowd.setColorAt(i,c);
        if(k>0) dot(p.x,p.y+1.1,p.z,2.6*k,a,.4*k);
      }); w.crowd.instanceColor.needsUpdate=true;
      for(let i=1;i<w.chain.length;i++){ const p=w.chain[i-1], q=w.chain[i]; for(let k=0;k<12;k++){ const t=(k+w.t*1.5%1)/12; dot(lerp(p.x,q.x,t),1.1+Math.sin(t*Math.PI)*.8,lerp(p.z,q.z,t),.3,b,.7); } }
    }},
  ps:{mode:'arena',T:20,par:70,sp:5,acc:4,R:13,floor:1,dim:.6,rule:'Touch one light and its six mirrors come too.',
    init(w){
      w.wood=scatter(mushGeo(),48,i=>{ const k=i%6, q=i/6|0, r=3.2+q*1.6, a=k*TAU/6+(q%2?.32:0)+q*.1; return {x:Math.sin(a)*r,z:Math.cos(a)*r,sx:1,sy:1,sz:1,q,c:q%2?w.ca:w.cb}; },{em:.35,rim:.9});
      w.group=q=>{ const r=R(2,12), a=R(TAU), sp=R(-.25,.25); for(let k=0;k<6;k++) spawn({r,a:a+k*TAU/6,sp,g:q,c:k%2?w.ca:w.cb}); };
      for(let q=0;q<9;q++) w.group(q); w.gi=9; },
    upd(w,dt){
      setInst(w.wood,p=>{ const b=1+.22*Math.sin(w.t*1.5+p.q*.8); p.sx=p.sz=b*(.7+p.q*.12); p.sy=(2-b)*(.8+p.q*.22); });
      for(const it of w.items) if(it.r!==undefined&&!it.home){ it.a+=it.sp*dt; it.x=Math.sin(it.a)*it.r; it.z=Math.cos(it.a)*it.r; it.y=1.2+.3*Math.sin(w.t*2+it.r); }
      const r=Math.hypot(w.px,w.pz), a=Math.atan2(w.px,w.pz); for(let k=1;k<6;k++){ const b=a+k*TAU/6; for(let j=0;j<5;j++) dot(Math.sin(b-j*.03)*r,1.3+j*.05,Math.cos(b-j*.03)*r,1.5-j*.2,k%2?w.ca:w.cb,.5); }
    },
    got(w,it){ if(it.g===undefined||it.home) return; let n=0; for(const o of w.items) if(o!==it&&o.g===it.g&&!o.home){ o.home=1; o.wait=.07*++n; } w.group(w.gi++); }},
  cn:{mode:'arena',T:23,par:22,sp:4.2,acc:1.5,R:15,floor:3,dim:.7,rule:'They run from hurry. Drift, then let them come.',
    init(w){ w.fern=scatter(new THREE.ConeGeometry(.16,1.9,5),150,()=>{ const a=R(TAU), r=R(2.5,17); return {x:Math.sin(a)*r,z:Math.cos(a)*r,y:.7,sy:R(.5,1.7),rz0:R(-.2,.2),ph:R(TAU),c:[.06,R(.25,.5),.18]}; },{em:.4,rim:.7}); for(let i=0;i<46;i++){ const a=R(TAU), r=R(2,14); spawn({x:Math.sin(a)*r,z:Math.cos(a)*r,y:R(.8,2),c:Math.random()<.6?w.cb:w.ca}); } },
    upd(w,dt){
      setInst(w.fern,p=>{ p.rz=p.rz0+.18*Math.sin(w.t*.7+p.ph); p.rx=.12*Math.cos(w.t*.5+p.ph); });
      const v=Math.hypot(w.vx,w.vz); w.calm=lerp(w.calm||0,v<1.7?1:0,Math.min(1,dt*2.5));
      for(const it of w.items){ const dx=w.px-it.x, dz=w.pz-it.z, d=Math.hypot(dx,dz)+.01; const pull=d<6.5?(v>2.6?-3.4*(1-d/6.5):w.calm*3*(1-d/9)):0;
        it.x+=(dx/d*pull+Math.sin(w.t*.6+it.ph)*.35)*dt; it.z+=(dz/d*pull+Math.cos(w.t*.5+it.ph)*.35)*dt; it.y+=((d<3?1.3:1.3+.6*Math.sin(it.ph+w.t*.4))-it.y)*dt; const r=Math.hypot(it.x,it.z); if(r>15){ it.x*=15/r; it.z*=15/r; } }
      if(w.items.length<34){ const a=R(TAU); spawn({x:w.px+Math.sin(a)*8,z:w.pz+Math.cos(a)*8,y:1.4,c:w.cb}); }
      for(let i=0;i<60;i++){ const a=i*2.4+w.t*.03, r=2+i*.22; dot(Math.sin(a)*r,.4+(i*.37+w.t*.12)%3,Math.cos(a)*r,.22,w.ca,.45); }
    }},
  al:{mode:'rail',T:20,par:70,speed:14,flat:1,bx:3.6,gap:8,floor:2,dim:.75,rule:'Follow the amber. Mind the stools.',
    init(w){
      stream(new THREE.BoxGeometry(1,1,1),26,104,i=>({x:i%2?5.6:-5.6,y:.65,sx:1.2,sy:1.3,sz:7.6,d:(i>>1)*8,c:[.35,.12,.07]}),{em:.35,rim:.5});
      stream(lathe([[0,0],[.13,0],[.14,.45],[.05,.62],[.05,.85],[0,.86]]),120,104,i=>({x:(i%2?5.4:-5.4)+R(-.35,.35),y:1.3,sx:1.4,sy:R(1,1.7),sz:1.4,d:R(104),c:i%3?w.ca:(i%2?w.cb:[.3,.8,.5])}),{em:.55,rim:1}); w.lane=0; },
    row(w,d,i){ w.lane=clamp(w.lane+R(-1.9,1.9),-2.9,2.9); for(let k=0;k<4;k++) spawn({x:w.lane+Math.sin(k*.8)*.4,y:1,d:d+k*1.5,c:k%2?w.ca:[1,.8,.4]});
      if(i>2){ const n=Math.min(3,1+(i/7|0)); for(let k=0;k<n;k++){ let x=R(-3.4,3.4); if(Math.abs(x-w.lane)<1.35) x=w.lane+(x<w.lane?-1.6:1.6); w.rocks.push({x,y:.55,d:d+2,sx:.7,sy:1.1,sz:.7,c:[.75,.16,.12]}); } } },
    upd(w,dt){ w.drunk=clamp(w.n/34); w.tx+=Math.sin(w.t*1.25)*3.4*w.drunk*dt; w.roll=Math.sin(w.t*.95)*.24*w.drunk; w.fx.uDbl=.022*w.drunk; w.fx.uWob=1.4*w.drunk; if(!w.said&&w.drunk>.55){ w.said=1; shout('Too many'); } }},
  kt:{mode:'rail',T:21,par:20,speed:9.5,bx:3.1,by:1.9,gap:13,dim:.5,lag:.62,rule:'The ring is your hand. Your body gets there later.',
    init(w){ stream(new THREE.BoxGeometry(1,1,1),88,110,i=>{ const k=i%4, d=(i>>2)*5; return k<2?{x:k?4.6:-4.6,y:1.6,sx:.06,sy:6.2,sz:.06,d,c:w.ca}:{x:0,y:k===2?4.7:-1.5,sx:9.2,sy:.06,sz:.06,d,c:w.ca}; },{em:.9,rim:.2}); w.gates=[]; },
    row(w,d,i){ const k=Math.min(1,.45+i*.06), hx=R(-2.2,2.2)*k, hy=1.6+R(-1.3,1.3)*k; w.gates.push({d,hx,hy}); spawn({x:hx,y:hy,d,v:2,s:1.5,c:w.cb}); },
    upd(w,dt){
      for(const g of w.gates){ const z=-(g.d-w.dist); if(z>2) continue; const c=g.hit?[1,.25,.2]:[.16,.42,.45], X=4.6, T=4.7, B=-1.5, l=g.hx-1.3, r=g.hx+1.3, t=g.hy+1.05, b=g.hy-1.05;
        slab((-X+l)/2,1.6,z,l+X,6.2,.18,c); slab((X+r)/2,1.6,z,X-r,6.2,.18,c); slab(g.hx,(T+t)/2,z,2.6,T-t,.18,c); slab(g.hx,(b+B)/2,z,2.6,b-B,.18,c);
        if(!g.done&&g.d<=w.dist){ g.done=1; if(Math.abs(w.x-g.hx)>1.35||Math.abs(w.y-g.hy)>1.1){ g.hit=1; hurt(); } } }
      w.gates=w.gates.filter(g=>g.d>w.dist-4);
      for(let i=0;i<26;i++){ const a=i/26*TAU; dot(w.tx+Math.cos(a)*.42,w.ty+Math.sin(a)*.42,-3.4,.14,[1,1,1],.9); }
    }},
  cf:{mode:'rail',T:18,par:70,speed:20,ramp:.95,flat:1,bx:2.7,lanes:[-2.7,0,2.7],gap:9,floor:2,dim:.42,rule:'Three lanes. Keep up.',
    init(w){ w.lane=1; stream(new THREE.BoxGeometry(1,1,1),70,120,i=>({x:(i%2?1:-1)*R(5,12),y:R(.5,3),sx:R(.8,2.2),sy:R(1,6),sz:R(1,3),d:R(120),c:i%4?[.55,.42,.08]:w.cb}),{em:.3,rim:.7}); },
    row(w,d,i){ if(Math.random()<.62) w.lane=clamp(w.lane+(Math.random()<.5?-1:1),0,2); const L=w.def.lanes; for(let k=0;k<3;k++) spawn({x:L[w.lane],y:1,d:d+k*2.1,c:k?w.ca:w.cb});
      for(let k=0;k<3;k++) if(k!==w.lane&&i>1&&Math.random()<.3+i*.012) w.rocks.push({x:L[k],y:.6,d:d+2,sx:1.7,sy:1.2,sz:1,c:[.95,.9,.8]}); }},
  nc:{mode:'arena',T:19,par:16,sp:7.4,acc:9,R:13,floor:3,dim:.16,rule:'One ember. Reach it before it goes out.',
    init(w){ w.life=4.4; w.next=()=>{ const a=yaw+Math.PI+R(-1.3,1.3), r=R(5,8.5); let x=w.px+Math.sin(a)*r, z=w.pz+Math.cos(a)*r; const q=Math.hypot(x,z); if(q>12){ x*=-.5; z*=-.5; } w.em=spawn({x,z,y:1.3,v:2,s:1.8,c:w.ca,life:w.life,max:w.life}); }; w.next(); },
    upd(w,dt){ const e=w.em; if(e){ if(!w.items.includes(e)){ w.life=Math.max(1.75,w.life*.93); w.next(); } else { e.life-=dt; const k=clamp(e.life/e.max); e.s=.5+1.4*k; dot(e.x,e.y,e.z,7*k+1,w.ca,.75); for(let i=0;i<9;i++) dot(e.x+Math.sin(w.t+i)*.12*i,e.y+i*.42,e.z,.5+.2*i,w.cb,.12*k); if(e.life<=0){ w.items.splice(w.items.indexOf(e),1); w.combo=0; sTick(); shout(pick(['Again','One more','Again?'])); w.next(); } } }
      for(let i=0;i<70;i++){ const a=i*2.4, r=1.5+i*.17; dot(Math.sin(a+w.t*.04)*r,(i*.41+w.t*.35)%4,Math.cos(a+w.t*.04)*r,1.1,[.35,.4,.46],.1); } }},
  co:{mode:'rail',T:18,par:23,speed:17,flat:1,bx:3.4,gap:15,floor:2,dim:.3,rule:'Each one is worth less than the last.',
    init(w){ w.worth=1; w.lane=-2; stream(new THREE.TetrahedronGeometry(1),90,120,i=>({x:(i%2?1:-1)*R(4.6,12),y:R(-.5,6),sx:R(.4,2),sy:R(1,4),sz:R(.2,.6),rx:R(TAU),ry:R(TAU),d:R(120),c:i%5?[.55,.65,.72]:[1,1,1]}),{em:.12,rim:1.6}); },
    row(w,d){ let n; do n=pick([-2.8,-1,1,2.8]); while(n===w.lane); w.lane=n; for(let k=0;k<8;k++) spawn({x:n,y:.9,d:d+k*1.35,s:.7,c:[1,1,1]}); w.rocks.push({x:n+(n>0?-1.9:1.9),y:1,d:d+6,sx:.9,sy:2,sz:.25,c:[.5,.75,.9]}); if(w.dist>90) w.rocks.push({x:-n,y:1,d:d+9,sx:1,sy:2,sz:.25,c:[.5,.75,.9]}); },
    upd(w,dt){ w.speed=17+w.n*.16; w.shake=Math.max(w.shake,clamp(w.n/140)*.5); w.fx.uCA=.004+.0001*w.n; },
    val(w){ const v=w.worth; w.worth=Math.max(.12,w.worth*.965); return v; }},
  ad:{mode:'arena',T:21,par:18,sp:7,acc:14,R:11,floor:0,dim:.35,rule:'One to nine. In that order.',
    init(w){ w.nums=[]; for(let i=1;i<=9;i++){ const l=label(String(i),'#ffffff',1.5); wScene.add(l); w.trash.push(l); w.nums.push({l,x:0,z:0}); }
      w.deal=()=>{ const c=[]; for(let i=0;i<16;i++) c.push(i); for(const n of w.nums){ const k=c.splice(R(c.length)|0,1)[0]; n.x=(k%4-1.5)*4.6; n.z=((k/4|0)-1.5)*4.6; n.done=0; } w.at=0; w.cd=0; w.since=0; }; w.deal(); },
    upd(w,dt){ w.cd-=dt; w.since+=dt; w.nums.forEach((n,i)=>{ const nx=i===w.at, d=Math.hypot(n.x-w.px,n.z-w.pz), c=n.done?[.05,.08,.2]:nx?w.cb:w.ca; const h=n.done?.12:1; slab(n.x,h/2,n.z,1.1,h,1.1,c,nx?1.2:.55); n.l.position.set(n.x,2,n.z); n.l.material.opacity=n.done?0:nx?1:.45; n.l.material.color.setRGB(...(nx&&w.since>1.1?w.cb:[1,1,1]));
          if(nx&&w.since>1.1) for(let k=0;k<14;k++) dot(n.x,1+k*.42,n.z,.7,w.cb,.5*(1-k/14));
          if(!n.done&&d<1.45){ if(nx){ n.done=1; w.at++; w.since=0; gain(2,n.x,1.4,n.z,w.cb); if(w.at>=9){ w.got+=4; shout('List done. New list.'); w.deal(); } } else if(w.cd<=0&&d<1.1){ w.cd=1.2; hurt('Not yet'); } } }); }},
  dx:{mode:'rail',T:19,par:38,speed:16,bx:3.8,by:2.2,gap:12,dim:.32,rule:'Stay on the thread.',
    init(w){ stream(new THREE.BoxGeometry(1,1,1),70,120,i=>({x:(i%2?1:-1)*R(5,11),y:R(-3,7),sx:.03,sy:.03,sz:R(8,26),d:R(120),c:i%3?[.6,.5,.45]:w.ca}),{em:.8,rim:0}); w.at=d=>{ const a=clamp(.35+d/330,.35,1.15); return [Math.sin(d*.085)*2.5*a+Math.sin(d*.19)*.9*a,1.6+Math.cos(d*.07)*1.5*a]; }; w.held=0; w.tick=0; },
    row(){},
    upd(w,dt){ const [x,y]=w.at(w.dist+1), on=Math.hypot(w.x-x,w.y-y)<.95; w.held=on?w.held+dt:0; w.on2=lerp(w.on2||0,on?1:0,Math.min(1,dt*8));
      if(on){ w.tick-=dt; if(w.tick<=0){ w.tick=.24; gain(.32+Math.min(.5,w.held*.06),x,y,-1.6,w.cb); } } else if(w.combo){ if(w.combo>8) shout('Lost it'); w.combo=0; }
      for(let i=0;i<170;i++){ const d=Math.ceil(w.dist*2.4)/2.4+i*.4167, p=w.at(d), z=-(d-w.dist); dot(p[0],p[1],z,.34+.2*w.on2,i%6?w.ca:w.cb,.95); } }},
  xn:{mode:'rail',T:22,par:24,speed:6.5,bx:3.4,by:1.8,gap:6,dim:.62,rule:'Nothing here can hurt you. Try to stay awake.',
    init(w){ w.lid=0; w.puffs=Array.from({length:90},()=>({x:R(-9,9),y:R(-4,6),d:R(70),s:R(3,7)})); },
    row(w,d){ spawn({x:R(-2.8,2.8),y:1.6+R(-1.4,1.4),d,s:1.2,c:Math.random()<.5?w.ca:w.cb}); spawn({x:R(-3,3),y:1.6+R(-1.5,1.5),d:d+3,s:1,c:w.cb}); },
    upd(w,dt){ for(const p of w.puffs){ if(p.d<w.dist-1) p.d+=70; dot(p.x,p.y,-(p.d-w.dist),p.s,p.x>0?w.ca:w.cb,.10); }
      w.lid+=dt*(.1+.004*w.t); w.fx.uBlack=clamp(w.lid*w.lid*.8,0,.86);
      if(w.lid>=1){ w.lid=.3; w.t+=3; S.clock+=5; w.dist+=16; w.combo=0; fade=1.6; for(const it of w.items) if(Math.random()<.6) it.gone=1; shout('What was I saying'); } },
    got(w){ w.lid=Math.max(0,w.lid-.2); }},
  cb:{mode:'arena',T:20,par:50,sp:7.6,acc:7,R:14,floor:0,dim:.4,rule:'Draw loops. Your trail gathers too.',
    init(w){ w.trail=[]; w.tt=0; w.geo=scatter(new THREE.TorusGeometry(1,.05,6,6),28,i=>{ const a=i*2.4, r=19+i*.4; return {x:Math.sin(a)*r,z:Math.cos(a)*r,y:R(1,9),sx:R(1,3),sy:1,sz:1,k:R(-1,1),c:i%2?w.ca:w.cb}; },{em:.95,rim:0}); w.geo.items.forEach(p=>{ p.sy=p.sz=p.sx; });
      w.drop=()=>{ const a=R(TAU), r=R(3,13), b=R(TAU); spawn({x:Math.sin(a)*r,z:Math.cos(a)*r,y:1.1,vx:Math.sin(b)*1.6,vz:Math.cos(b)*1.6,c:Math.random()<.5?w.ca:w.cb}); }; for(let i=0;i<40;i++) w.drop(); },
    upd(w,dt){ setInst(w.geo,p=>{ p.rx+=p.k*dt*.7; p.ry+=p.k*dt; });
      w.tt-=dt; if(w.tt<=0){ w.tt=.06; w.trail.push({x:w.px,z:w.pz}); if(w.trail.length>75) w.trail.shift(); }
      w.trail.forEach((p,i)=>{ const k=i/w.trail.length; dot(p.x,.9,p.z,.5+.5*k,i%8<4?w.ca:w.cb,.25+.6*k); });
      for(const it of w.items) if(!it.home){ it.x+=it.vx*dt; it.z+=it.vz*dt; if(Math.hypot(it.x,it.z)>13.5){ it.vx=-it.x*.12; it.vz=-it.z*.12; }
        for(let i=0;i<w.trail.length-14;i+=2){ const p=w.trail[i]; if(Math.abs(p.x-it.x)<.75&&Math.abs(p.z-it.z)<.75){ it.home=1; break; } } }
      while(w.items.length<38) w.drop(); }},
  mm:{mode:'rail',T:20,par:48,speed:18,bx:3.8,by:1.7,gap:44,dim:.6,rule:'Every wave is smaller. AGAIN brings it back, and costs.',
    init(w){ w.k=0; w.rings=[]; w.lb=label('AGAIN','#ffffff',1.2); wScene.add(w.lb); w.trash.push(w.lb); stream(new THREE.BoxGeometry(1,1,1),110,110,i=>({x:((i%10)-4.5)*2.6,y:-2,sx:2.4,sy:.08,sz:.5,d:(i/10|0)*10,c:i%2?w.ca:w.cb}),{em:.6,rim:.5}); },
    row(w,d){ const n=Math.max(2,Math.round(15*Math.pow(.66,w.k))), ph=R(TAU); w.k++; for(let i=0;i<n;i++) spawn({x:Math.sin(ph+i*.36)*2.9,y:1.6+Math.sin(i/n*Math.PI)*1.4,d:d+i*1.7,s:.8+.6*Math.pow(.7,w.k),c:i%2?w.ca:w.cb}); w.rings.push({x:R()<.5?-2.9:2.9,y:1.5,d:d+34}); },
    upd(w,dt){ w.streams[0].items.forEach(p=>{ p.y=-2.1+Math.sin(p.d*.12-w.t*2)*.7; });
      w.lb.visible=false;
      for(const r of w.rings){ const z=-(r.d-w.dist); if(z<-75) continue; for(let i=0;i<30;i++){ const a=i/30*TAU+w.t; dot(r.x+Math.cos(a)*1.25,r.y+Math.sin(a)*1.25,z,.5,r.hit?[.3,.3,.3]:[1,.35,.75],1); } if(!r.hit&&z<0){ w.lb.visible=true; w.lb.position.set(r.x,r.y+2,z); }
        if(!r.done&&r.d<=w.dist){ r.done=1; if(Math.hypot(r.x-w.x,r.y-w.y)<1.6){ r.hit=1; w.k=0; S.well=clamp(S.well-.05); S.habit=clamp(S.habit+.012); shout('Again'); sWhoosh(.7); V.flash=.12; } } }
      w.rings=w.rings.filter(r=>r.d>w.dist-3); }},
  dm:{mode:'rail',T:15,par:70,speed:30,bx:3,by:2,gap:4.2,dim:.95,noOver:1,rule:'Let go of everything.',
    init(w){ stream(new THREE.TorusGeometry(5.2,.09,5,8),26,104,i=>({x:0,y:1.6,sx:1,sy:1,sz:1,d:i*4,k:i%2?1:-1,c:i%2?w.ca:w.cb}),{em:.9,rim:.4}); w.still=0; w.quiet=0; },
    row(w,d,i){ for(let k=0;k<3;k++){ const a=i*.42+k*TAU/3; spawn({a,r:2.9,x:Math.cos(a)*2.9,y:1.6+Math.sin(a)*2.9,d,v:.3,c:k%2?w.ca:k?[1,1,1]:w.cb}); } },
    upd(w,dt){ w.streams[0].items.forEach(p=>{ p.rz=w.t*.5*p.k+p.d*.05; p.sx=p.sy=1+.12*Math.sin(w.t*2+p.d); });
      const mv=w.moved>.05; w.quiet=mv?0:w.quiet+dt; w.still=clamp(w.still+(mv?-2.5:.9)*dt); if(w.quiet>.3){ w.tx*=1-dt*2.5; w.ty+=(1.6-w.ty)*dt*2.5; }
      for(const it of w.items){ const z=it.d-w.dist; if(z>42||z<0) continue; const r=2.9*(1-w.still*ease(clamp((42-z)/30)))+(mv?.8:0), a=it.a+(42-z)*.05; const k=Math.min(1,dt*7); it.x+=(w.x+Math.cos(a)*r-it.x)*k; it.y+=(w.y+Math.sin(a)*r-it.y)*k; }
      w.fx.uKal=.5*w.still; w.speed=30+14*w.still; }}
};
const WMUL={dm:{uTrail:.45},ps:{uTrail:.4,uWob:.5},cn:{uTrail:.6},kt:{uScan:.5,uPix:.12,uTrail:.35},xn:{uTrail:.7,uSat:.75},cb:{uTrail:.5},co:{uSat:.55},cf:{uTrail:0},ad:{uVig:.75}};

/* ---------- in and out ---------- */
function enterDoor(s,forced){
  if(W.on||S.tr) return; const tk=tokens[s.id];
  S.tr={t:0,s,forced,x:P.x,z:P.z,dx:tk.g.position.x,dz:tk.g.position.z,y:tk.g.position.y+tk.h*.52}; hold=0; P.vx=P.vz=0; keys.KeyE=keys.Space=false;
  tk.want=2; sndFx('door',.9); sWhoosh();
  const seer=visibleNpc(7*(S.perk==='quiet'?.5:1)); if(seer&&s.x.load>=.3){ S.worry+=18; say(seer,pick(SAY.caught),3.5); breakFlow(); }
}
function beginWorld(s,forced){
  const def=WD[s.id], dom=dominant(), o=dom&&dom.s!==s?dom.s:null; S.tr=null;
  Object.assign(W,{on:true,s,def,forced,other:o,t:0,T:def.T,got:0,n:0,combo:0,best:0,items:[],rocks:[],parts:[],deco:[],streams:[],trash:[],x:0,y:def.flat?1.5:1.6,vx:0,vy:0,vz:0,tx:0,ty:1.6,px:0,pz:0,dist:0,speed:def.speed||0,nextRow:26,rowI:0,shake:0,inv:0,roll:0,fx:{},hist:[],moved:0,mx:0,my:0,pulse:0,hold:0,said:0,ca:hex3(s.a),cb:hex3(s.b),yaw0:yaw,pitch0:pitch,knock:null,bent:0,calm:0,on2:0,drunk:0,lid:0,still:0});
  yaw=0; pitch=0;
  wFloor.visible=def.floor!==undefined; if(wFloor.visible){ const u=wFloor.material.uniforms; u.uKind.value=def.floor; u.uA.value.set(s.a); u.uB.value.set(s.b); u.uFar.value=def.mode==='rail'?60:34; }
  WU.uM.value=s.i; WU.uM2.value=o?o.i:-1; WU.uMix.value=o?.8:0; WU.uDim.value=def.dim; WU.uBend.value.set(0,0);
  def.init(W); V.flash=.5; fade=0; seqPlay(s.mus); $('#play').classList.add('inw'); for(const n of npcs) n.el.classList.remove('on');
  // somebody might come looking
  const c=npcs.filter(n=>S.day>=n.d.day&&n.d.id!=='jay'&&dist(n,P)<11).sort((a,b)=>dist(a,P)-dist(b,P))[0];
  if(c&&S.perk!=='lock'&&Math.random()<.34+.22*stage()) W.knock={n:c,at:R(7,def.T-3),on:0,t:0};
  $('#wPlace').textContent=s.place; $('#wName').textContent=s.name+(o?' with '+o.name:''); $('#wRule').textContent=def.rule; $('#wRule').classList.remove('off'); $('#whud').style.setProperty('--c',s.a);
  const tot=S.taken[s.id]||0; caption(forced?STORY.compulse:s.lines[Math.min(1,tot)],4.5);
}
function leaveWorld(thrown){
  if(!W.on) return; const s=W.s, r=W.got/W.def.par, over=Math.max(0,W.t-W.T);
  W.on=false; for(const m of W.deco){ wScene.remove(m); m.geometry.dispose(); m.material.dispose(); m.dispose&&m.dispose(); } for(const m of W.trash){ wScene.remove(m); m.material.map&&m.material.map.dispose(); m.material.dispose(); } W.deco=[]; W.trash=[]; W.items=[]; W.streams=[];
  seqPlay(null); $('#play').classList.remove('inw'); fade=0; V.flash=.45; sWhoosh(.7);
  const tk=tokens[s.id]; tk.want=.16; P.x=tk.sx; P.z=tk.sz; P.vx=P.vz=0; yaw=tk.g.rotation.y+Math.PI; pitch=-.05; S.cool=Math.max(S.cool,2.5); for(const k in keys) keys[k]=false;
  if(W.knock&&W.knock.on){ const n=W.knock.n; if(W.knock.t<4.5){ say(n,pick(SAY.calm[n.d.id]),3); } else { S.worry+=8; say(n,pick(SAY.seen),3.5); } }
  book.seen[s.id]=Math.max(book.seen[s.id]||0,Math.round(W.got)); saveBook();
  takeDose(s,W.forced,{r,over,thrown,got:Math.round(W.got)});
}

/* ---------- a frame in there ---------- */
function wLook(dx,dy){ if(W.def.mode==='rail'){ W.mx+=dx; W.my+=dy; } else { yaw-=dx*.0024*OPT.look; pitch=clamp(pitch-dy*.0024*OPT.look,-1,1); } }
function wInput(){ const x=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)+STICK.x, y=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0)-STICK.y; return {x:clamp(x,-1,1),y:clamp(y,-1,1)}; }
function updWorld(dt){
  const w=W, d=w.def, rail=d.mode==='rail'; w.t+=dt; S.clock+=dt*.5*(S.perk==='early'?.8:1); for(const o of S.doses) o.t+=dt*.4;
  w.shake*=Math.exp(-dt*4); w.pulse*=Math.exp(-dt*6); w.inv-=dt; w.fx={};
  wGem.count=0; wSlab.count=0; wDots.n=0;
  const i=wInput();
  if(rail){
    w.speed+=(d.ramp||0)*dt; const ov=1+.35*overK(); w.dist+=w.speed*ov*dt; w.moved=Math.min(1,Math.abs(i.x)+Math.abs(i.y)+(Math.abs(w.mx)+Math.abs(w.my))*.12);
    const sx=i.x*8.5*dt+w.mx*.0085*OPT.look, sy=i.y*7*dt-w.my*.0085*OPT.look; w.mx=w.my=0; w.tx+=sx;
    if(d.lanes&&!i.x&&Math.abs(sx)<.02){ const n=d.lanes.reduce((a,b)=>Math.abs(b-w.tx)<Math.abs(a-w.tx)?b:a); w.tx+=(n-w.tx)*Math.min(1,dt*9); }
    if(!d.flat) w.ty+=sy; w.tx=clamp(w.tx,-d.bx,d.bx); w.ty=d.flat?1.5:clamp(w.ty,1.6-d.by,1.6+d.by);
    let gx=w.tx, gy=w.ty; if(d.lag){ w.hist.push([w.t,gx,gy]); while(w.hist.length>1&&w.hist[1][0]<w.t-d.lag) w.hist.shift(); gx=w.hist[0][1]; gy=w.hist[0][2]; }
    const ph=w.s.phys, k=Math.max(60,ph.k*1.6), c=2*Math.sqrt(k)*.85; w.vx+=((gx-w.x)*k-w.vx*c)*dt; w.vy+=((gy-w.y)*k-w.vy*c)*dt; w.x+=w.vx*dt; w.y+=w.vy*dt;
    while(w.nextRow<w.dist+88){ d.row(w,w.nextRow,w.rowI++); w.nextRow+=d.gap; }
    for(const m of w.streams) setInst(m,p=>{ if(p.d<w.dist-6) p.d+=m.span*Math.ceil((w.dist-6-p.d)/m.span); p.z=-(p.d-w.dist); });
  } else {
    const fx=-Math.sin(yaw), fz=-Math.cos(yaw), tx=(fx*i.y+Math.cos(yaw)*i.x), tz=(fz*i.y-Math.sin(yaw)*i.x), l=Math.max(1,Math.hypot(tx,tz)), k=Math.min(1,d.acc*dt);
    w.vx+=(tx/l*d.sp-w.vx)*k; w.vz+=(tz/l*d.sp-w.vz)*k; w.px+=w.vx*dt; w.pz+=w.vz*dt; const r=Math.hypot(w.px,w.pz); if(r>d.R){ w.px*=d.R/r; w.pz*=d.R/r; }
  }
  if(d.upd) d.upd(w,dt);
  // the lights
  for(const it of w.items){
    if(it.wait>0) it.wait-=dt;
    let X=it.x,Y=it.y,Z=rail?-(it.d-w.dist):it.z; const cx=rail?w.x:w.px, cy=rail?w.y-(d.flat?.45:0):1.25, cz=rail?0:w.pz;
    let dx=cx-X, dy=cy-Y, dz=cz-Z, D=Math.hypot(dx,dy,dz);
    if(it.home&&!(it.wait>0)){ it.hv=(it.hv||3)+dt*30; const m=Math.min(D,it.hv*dt)/(D||1); it.x+=dx*m; it.y+=dy*m; if(rail) it.d-=dz*m; else it.z+=dz*m; D*=1-m; }
    const hit=rail&&!it.home?(it.d<=w.dist+.9&&it.d>w.dist-1.6&&Math.hypot(dx,dy)<1.15):D<(it.home?.8:1.25);
    if(hit){ it.gone=1; gain((d.val?d.val(w):1)*it.v,X,Y,rail?-1.2:Z,it.c); if(d.got) d.got(w,it); continue; }
    if(rail&&it.d<w.dist-2){ it.gone=1; continue; }
    const b=.9+.2*Math.sin(G*4+it.ph); gem(X,Y,Z,it.s*b*(1+.35*WU.uBeat.value),it.c,1.1); dot(X,Y,Z,1.5*it.s*b,it.c,.55);
  }
  w.items=w.items.filter(o=>!o.gone);
  for(const r of w.rocks){ const z=-(r.d-w.dist); slab(r.x,r.y,z,r.sx,r.sy,r.sz,r.hit?[1,.2,.2]:r.c); if(!r.hit&&Math.abs(z)<r.sz/2+.35&&Math.abs(r.x-w.x)<r.sx/2+.32){ r.hit=1; hurt(); } }
  w.rocks=w.rocks.filter(r=>r.d>w.dist-3);
  for(const p of w.parts){ p.l-=dt*1.7; p.x+=p.vx*dt; p.y+=p.vy*dt; p.z+=p.vz*dt+(rail?w.speed*dt*.5:0); p.vy-=dt*3; if(p.l>0) dot(p.x,p.y,p.z,.35*p.l,p.c,p.l); }
  w.parts=w.parts.filter(p=>p.l>0);
  // staying past the end
  const ov=w.t-w.T;
  if(ov>0){ S.well=clamp(S.well-dt*.016*(S.perk==='water'?.5:1)); if(!w.told){ w.told=1; if(!d.noOver){ sndFx('heart',.8); caption(w.s.lines[2],4); } } } else w.told=0;
  if(w.knock) updKnock(w.knock,dt);
  if((keys.KeyE||keys.Space)&&w.t>1.2){ w.hold+=dt/.65; if(w.hold>=1) return leaveWorld(false); } else w.hold=Math.max(0,w.hold-dt*3);
  if(ov>=(d.noOver?0:OVER)) return leaveWorld(!d.noOver);
  if(w.t>5) $('#wRule').classList.add('off');
  hudWorld();
}
function updKnock(k,dt){
  if(!k.on){ if(W.t>=k.at){ k.on=1; sndFx('heart',.9); sndFx('step',1); k.line=pick(stage()?SAY.worried:SAY.seen); if(stage()) k.line=pick(SAY.worried); sndSay(k.n.d.id,k.line); } return; }
  k.t+=dt; if(k.t>4.5) S.worry+=1.8*dt;
}
function hudWorld(){
  const w=W, ov=w.t-w.T, el=$('#whud');
  $('#wGot').textContent=Math.round(w.got); $('#wPar').textContent='/ '+w.def.par; $('#wGot').style.setProperty('--p',w.pulse.toFixed(2));
  $('#wBar').style.transform=`scaleX(${ov<0?clamp(1-w.t/w.T):clamp(1-ov/OVER)})`; el.classList.toggle('over',ov>0); el.classList.toggle('par',w.got>=w.def.par);
  $('#wCombo').textContent=w.combo>=5?w.combo+' in a row':'';
  $('#wOver').textContent=ov>0&&!w.def.noOver?`The door is closing · lights ×${(1+1.5*overK()).toFixed(1)}`:'';
  $('#wKnock').textContent=w.knock&&w.knock.on?`${w.knock.n.d.name} is at the door. “${w.knock.line}”`:''; $('#wKnock').classList.toggle('on',!!(w.knock&&w.knock.on));
  $('#wLeaveF').style.transform=`scaleX(${clamp(w.hold)})`; $('#wLeave').classList.toggle('hot',ov>0||!!(w.knock&&w.knock.on));
}
function wDraw(dt){
  const w=W, d=w.def, rail=d.mode==='rail', c=wCam, u=WU;
  u.uT.value=G; u.uAsp.value=RW/RH; const bp=w.s.mus.bpm/60, at=AU.ctx&&AU.t0?Math.max(0,AU.ctx.currentTime-AU.t0):w.t; u.uBeat.value=Math.exp(-((at*bp)%1)*5)*(REDUCE?.4:1);
  u.uAux.value=w.s.id==='nc'?(w.em?clamp(w.em.life/w.em.max):0):w.s.id==='mm'?(G*.35)%1.2:w.s.id==='dx'?w.on2:.5;
  const sh=REDUCE?0:w.shake;
  if(rail){ c.position.set(w.x+R(-.1,.1)*sh,w.y+R(-.1,.1)*sh,0); c.rotation.set((d.flat?-.09:-(w.y-1.6)*.05),-w.x*.045,(w.roll||0)-w.vx*.012,'YXZ'); u.uOff.value.set(-w.x*.05,-(w.y-1.6)*.05);
    u.uBend.value.set(REDUCE?0:Math.sin(w.dist*.012)*.0016,d.flat?-.0011:Math.cos(w.dist*.009)*.0012); if(w.s.id==='kt') u.uBend.value.set(0,0); if(w.s.id==='dm') u.uBend.value.multiplyScalar(1.6); }
  else { const v=Math.hypot(w.vx,w.vz); bob+=v*dt*1.4; c.position.set(w.px+R(-.1,.1)*sh,1.6+Math.sin(bob*2)*.03,w.pz); c.rotation.set(pitch,yaw,-(w.vx*Math.cos(yaw)-w.vz*Math.sin(yaw))*.008,'YXZ'); u.uOff.value.set(Math.sin(-yaw)*1.3,pitch*1.4+.25); u.uBend.value.set(0,0); }
  const fu=wFloor.material.uniforms; fu.uOrg.value.set(0,rail?w.dist:0); fu.uEye.value.set(rail?w.x:w.px,rail?0:w.pz);
  c.aspect=RW/RH; const f=(RW<RH?92:76)+(rail?Math.min(16,w.speed*.35):0)+w.pulse*1.5+6*overK(); if(Math.abs(c.fov-f)>.05||c.a0!==c.aspect){ c.fov=f; c.a0=c.aspect; c.updateProjectionMatrix(); }
  for(const m of [wGem,wSlab]){ m.instanceMatrix.needsUpdate=true; m.instanceColor.needsUpdate=true; }
  const A=wDots.geometry.attributes; A.position.needsUpdate=A.col.needsUpdate=A.sz.needsUpdate=true; wDots.geometry.setDrawRange(0,wDots.n); wDots.material.uniforms.uPx.value=RH*.9;
}
