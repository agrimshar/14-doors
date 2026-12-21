/* ---------- what my hands can do: a different small game for every ordinary thing ----------
   Each job draws on one canvas panel, takes one or two keys, and ends with a score 0..1.
   Whatever is in the blood bends all of them through checkMods(). */
const J={on:false}; let jg=null, jc=null;
const JW=640, JH=300, PAPER='#f7f0e3', NEON='#ff2e93', DAWN='#ffb46a', DIMC='rgba(247,240,227,.45)', FAINT='rgba(247,240,227,.16)';
const busy=()=>K.on||J.on;

/* ---- words: one page for each day, and what she asks ---- */
const PAGES=['balance is not standing still','a loan feels like a gift at first','the body keeps careful accounts','level ground is still ground'];
// each answer: [what it is, what I say]. true costs a little cover and pays the most. shut does the opposite.
const TABLE=[
 [['How was the week?',['true','Long. I have been hiding in my room.'],['kind','Better, now there is toast.'],['shut','Fine.']],
  ['You sleeping all right?',['true','Not really. It gets loud in my head.'],['kind','Like the cat. All day, in patches.'],['shut','Yeah.']],
  ['Your dad worries, you know.',['true','I know. I worry too.'],['kind','He worries about the thermostat.'],['shut','About what?']]],
 [['You were up late.',['true','I could not switch off.'],['kind','I was winning an argument in my head.'],['shut','Was I?']],
  ['Are you still playing guitar?',['true','Yes. It is the one hour that is mine.'],['kind','You mean you cannot hear it?'],['shut','Sometimes.']],
  ['You would tell me, if something was wrong?',['true','I would want to. I am working on it.'],['kind','You would know before I did.'],['shut','Nothing is wrong.']]],
 [['Is Jay coming over?',['true','Yes. I am not sure he is good for me.'],['kind','He is mostly here for your cooking.'],['shut','Maybe.']],
  ['You used to eat two of these.',['true','I have not been hungry lately.'],['kind','I am pacing myself. Greatness takes time.'],['shut','I ate already.']],
  ['What is it like, being you lately?',['true','Like watching it through a window.'],['kind','Loud. Good hair, though.'],['shut','Normal.']]],
 [['Nearly Monday.',['true','I am a bit scared of it.'],['kind','We could simply not have one.'],['shut','Yep.']],
  ['I found the shoebox. I did not open it.',['true','Thank you. I think I wanted you to find it.'],['kind','It is mostly shoes. Mostly.'],['shut','You went in my room?']],
  ['What do you need from me?',['true','This. Just this, more often.'],['kind','Seconds. And maybe a hug.'],['shut','Nothing. I am fine.']]]
];
const VOX=['REF!','OFFSIDE!','GO ON!','OH COME ON!','YES!','NO WAY!'];

/* ---- running a job ---- */
function startJob(t){
  const def=JOBS[t.id]; hold=0; for(const k in keys) keys[k]=false;
  Object.assign(J,{on:true,id:t.id,t:0,def,task:t,hits:[],end:0,msg:'',msgT:0,flash:0,parts:[],hard:1+.13*S.day,down:false,label:t.name,over:false,avg:0});
  def.init(J); $('#job').className='job on '+t.id; $('#jName').textContent=t.name; $('#jHint').textContent=TOUCH&&def.touch||def.hint; jobDots();
}
function jobDots(){ $('#jHits').innerHTML=J.hits.map(h=>`<i class="${h>=1?'perf':h>0?'good':'miss'}"></i>`).join(''); }
function mark(v,x,y,msg){
  J.hits.push(v); jobDots(); J.flash=v>0?1:-1; say2(msg||(v>=1?'Perfect':v>0?'Good':'Miss'));
  for(let i=0;i<(v>=1?22:v>0?10:0);i++){ const a=R(TAU), s=R(40,200); J.parts.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-50,l:1,c:v>=1?NEON:PAPER}); }
  sndFx(v>=1?'shard':v>0?'task':'step',v>=1?.7:v>0?.45:.6);
}
function say2(m){ J.msg=m; J.msgT=1; }
function endJob(avg){ if(J.over) return; J.over=true; J.avg=clamp(avg); J.end=.75; say2(avg>=.95?'Perfect':avg>=.7?'Good':avg>=.4?'All right':'Sloppy'); }
function cancelJob(){ if(!J.on) return; J.on=false; $('#job').classList.remove('on'); }
function updJob(dt){
  if(!J.on) return; const m=J.m=checkMods(); J.t+=dt; J.flash*=Math.exp(-dt*5); J.msgT=Math.max(0,J.msgT-dt*1.3);
  for(const p of J.parts){ p.x+=p.vx*dt; p.y+=p.vy*dt; p.vy+=260*dt; p.l-=dt*1.6; } J.parts=J.parts.filter(p=>p.l>0);
  if(!J.over) J.def.upd(J,dt,m); else { J.end-=dt; if(J.def.after) J.def.after(J,dt); }
  drawJob(m);
  if(J.over&&J.end<=0){ const t=J.task, a=J.avg, h=J.hits.slice(); cancelJob(); for(const k in keys) keys[k]=false; doTask(t,a,h); }
}
function drawJob(m){
  const cvj=$('#jCan'); if(!jg){ jc=cvj; jg=cvj.getContext('2d'); }
  const dpr=Math.min(2,devicePixelRatio||1), W2=Math.round(JW*dpr), H2=Math.round(JH*dpr); if(jc.width!==W2){ jc.width=W2; jc.height=H2; }
  jfs=clamp(560/(jc.clientWidth||640),1,1.6); const g=jg; g.setTransform(dpr,0,0,dpr,0,0); g.clearRect(0,0,JW,JH);
  g.save(); if(m.sway&&!REDUCE){ g.translate(JW/2,JH/2); g.rotate(Math.sin(G*1.7)*m.sway*.22); g.translate(-JW/2+Math.sin(G*2.3)*m.sway*60,-JH/2); }
  J.def.draw(J,g,m); g.restore();
  for(const p of J.parts){ g.globalAlpha=p.l; g.fillStyle=p.c; g.save(); g.translate(p.x,p.y); g.rotate(Math.PI/4+p.l*3); g.fillRect(-3,-3,6,6); g.restore(); } g.globalAlpha=1;
  if(J.msgT>0){ g.globalAlpha=Math.min(1,J.msgT*2); txt(g,J.msg.toUpperCase(),JW/2,34-10*(1-J.msgT),J.msg==='Perfect'?NEON:PAPER,'700 20px Syncopate, sans-serif'); g.globalAlpha=1; }
  $('#jMod').textContent=m.why||''; const el=$('#job'); el.style.setProperty('--hit',J.flash>0?J.flash:0); el.style.setProperty('--miss',J.flash<0?-J.flash:0);
}
let jfs=1;   // small type grows on narrow screens
function txt(g,s,x,y,c,font,al='center',mw){ font=font||'600 16px "Chakra Petch", sans-serif'; g.font=jfs>1?font.replace(/(\d+)px/,(m,n)=>n<30?Math.round(n*jfs)+'px':m):font; g.textAlign=al; g.textBaseline='middle'; g.fillStyle=c||PAPER; mw?g.fillText(s,x,y,mw):g.fillText(s,x,y); }
function rr(g,x,y,w,h,c){ g.fillStyle=c; g.fillRect(x,y,w,h); }
const mean=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:0;
const isAct=c=>c==='KeyE'||c==='Space'||c==='Enter';

const JOBS={
  /* coursework: type the line */
  work:{hint:'Type the line. Spaces take care of themselves.',touch:'Tap in rhythm to write',
    init(j){ j.s=PAGES[S.day]; j.i=0; j.bad=0; j.T=j.s.length*.36/(1+.08*S.day); j.shk=0; },
    key(j,code,key,down){ if(!down) return; let k=key.toLowerCase(); if(code==='Tap'){ const g=j.t-(j.lt||0); j.lt=j.t; k=g>.09?j.s[j.i]:'~'; } if(!/^[a-z~]$/.test(k)) return;
      if(k===j.s[j.i]){ j.i++; while(j.s[j.i]===' ') j.i++; sTick(); j.flash=.25; if(j.i>=j.s.length){ const a=Math.pow(1-Math.min(.6,j.bad/j.s.length*1.6),1.4); j.hits=[a>.93?1:.6,j.bad<3?1:.6,j.t<j.T*.72?1:.6]; jobDots(); endJob(a*(j.t<j.T*.72?1:.88)+.0); if(a>.93&&j.t<j.T*.72) j.avg=1; } }
      else { j.bad++; j.flash=-1; j.shk=1; sndFx('step',.5); } },
    upd(j,dt,m){ j.shk*=Math.exp(-dt*9); const f=m.why==='sharp'?.72:m.why==='flat'||m.why==='tired'?1.25:1; j.T-=dt*(f-1); if(j.t>=j.T){ j.hits=[.6,0,0].map((v,i)=>i/3<j.i/j.s.length?.6:0); jobDots(); endJob(j.i/j.s.length*.62); } },
    draw(j,g,m){ rr(g,40,58,560,190,'rgba(247,240,227,.05)'); for(let y=96;y<240;y+=34) rr(g,60,y+12,520,1,FAINT);
      const words=j.s.split(' '); let x=70,y=102,i=0; g.font='500 31px "Chakra Petch", sans-serif';
      for(const w of words){ const ww=g.measureText(w).width; if(x+ww>575){ x=70; y+=50; }
        for(const ch of w){ const cur=i===j.i, dn=i<j.i, cw=g.measureText(ch).width; let ox=cur?Math.sin(j.t*70)*j.shk*5:0, oy=0; if(!dn&&m.drift) oy=Math.sin(G*1.3+i)*m.drift*40; if(!dn&&m.sway) ox+=Math.sin(G*2+i*.7)*m.sway*24;
          if(cur) rr(g,x-1,y+20,cw+2,3,NEON);
          g.save(); g.translate(x+ox,y+oy); if(m.mirror>.5&&!dn&&!cur){ g.translate(cw,0); g.scale(-1,1); } txt(g,ch,0,0,dn?DAWN:cur?PAPER:DIMC,'500 31px "Chakra Petch", sans-serif','left'); g.restore(); x+=cw; i++; }
        x+=13; i++; }
      rr(g,40,262,560,4,FAINT); rr(g,40,262,560*clamp(1-j.t/j.T),4,j.t>j.T*.75?'#ff6b5d':PAPER); }},

  /* guitar: four strings, notes fall to the line */
  guitar:{hint:'A S D F, or the arrow keys, as the notes land',touch:'Tap the strings as the notes land',
    init(j){ const bpm=[96,104,112,120][S.day], b=60/bpm; j.fall=1.5; j.notes=[]; const pat=[[0,1,2,3,2,1,0,2],[0,2,1,3,0,2,3,1],[3,1,2,0,3,2,1,0],[0,3,1,2,3,0,2,1]][S.day], prog=[[0,3,4,0],[0,5,3,4],[5,3,0,4],[0,4,5,3]][S.day];
      let t=1.7, n=0; for(let bar=0;bar<4;bar++){ for(let k=0;k<4;k++){ j.notes.push({t,l:pat[(bar*3+k)%8],d:prog[bar]+[0,2,4,7][k]}); if(k===3&&bar%2&&S.day>0) j.notes.push({t,l:(pat[(bar*3+k)%8]+2)%4,d:prog[bar]+9}); if(k===1&&S.day>1){ j.notes.push({t:t+b/2,l:pat[(bar+n)%8],d:prog[bar]+5}); } t+=b; n++; } } j.notes.sort((a,b2)=>a.t-b2.t); j.last=j.notes[j.notes.length-1].t; j.str=[0,0,0,0]; j.sc=[]; },
    key(j,code,key,down){ if(!down) return; let l={KeyA:0,KeyS:1,KeyD:2,KeyF:3,ArrowLeft:0,ArrowDown:1,ArrowUp:2,ArrowRight:3}[code]; if(code==='Tap') l=clamp((j.tx-140)/90|0,0,3); if(l===undefined) return; if(j.m&&j.m.mirror>.5) l=3-l;
      j.str[l]=1; let b=null,bd=.2; for(const n of j.notes) if(!n.hit&&n.l===l){ const d=Math.abs(n.t-(j.t-(j.m?j.m.lag*.3:0))); if(d<bd){ bd=d; b=n; } }
      if(b){ const v=bd<.07?1:.6; b.hit=v; j.sc.push(v); mark(v,140+l*90+45,232); if(sfxOK()) pluck(deg({root:52,sc:SC.maj},b.d),AU.ctx.currentTime,.34,{wave:'triangle',cut:4200,dur:.7,rev:.35}); } else { j.sc.push(0); j.flash=-1; if(sfxOK()) pluck(40,AU.ctx.currentTime,.12,{dur:.05,cut:500}); } },
    upd(j,dt){ for(let i=0;i<4;i++) j.str[i]*=Math.exp(-dt*7); for(const n of j.notes) if(!n.hit&&n.hit!==0&&j.t-n.t>.2){ n.hit=0; j.sc.push(0); j.hits.push(0); jobDots(); } if(j.t>j.last+.45) endJob(mean(j.sc)*1.03); },
    draw(j,g,m){ const mir=m.mirror>.5; for(let l=0;l<4;l++){ const x=140+(mir?3-l:l)*90+45, a=j.str[l]; g.strokeStyle=a>.05?NEON:DIMC; g.lineWidth=1.5+a*3; g.beginPath(); for(let y=20;y<=270;y+=5) g.lineTo(x+Math.sin(y*.12+G*60)*a*7,y); g.stroke();
          g.strokeStyle=PAPER; g.lineWidth=2; g.save(); g.translate(x,232); g.rotate(Math.PI/4); g.strokeRect(-15,-15,30,30); g.restore(); txt(g,'ASDF'[mir?3-l:l],x,283,DIMC,'700 13px "Chakra Petch", sans-serif'); }
      for(const n of j.notes){ if(n.hit) continue; const y=232-(n.t-j.t)/j.fall*230*(m.drift?1+.12*Math.sin(G*2+n.t):1); if(y<-20||y>300) continue; const x=140+(mir?3-n.l:n.l)*90+45+(m.sway?Math.sin(G*2.4+n.t*3)*m.sway*70:0); g.save(); g.translate(x,y); g.rotate(Math.PI/4); g.shadowColor=DAWN; g.shadowBlur=14; rr(g,-11,-11,22,22,n.hit===0?'rgba(255,107,93,.4)':DAWN); g.restore(); } }},

  /* eating with mom: three questions, and how much of the truth to say */
  eat:{hint:'1, 2 or 3 to answer. Silence is an answer too.',touch:'Tap an answer',
    init(j){ j.q=0; j.v=[]; j.deal=()=>{ const q=TABLE[S.day][j.q]; j.ask=q[0]; j.opt=q.slice(1).sort(()=>Math.random()-.5); j.left=j.lim=8.5; j.pick=-1; j.wait=0; j.sel=-1; say(npcs[0],j.ask,6); }; j.deal(); },
    key(j,code,key,down){ if(!down||j.pick>=0) return; let i={Digit1:0,Digit2:1,Digit3:2,Numpad1:0,Numpad2:1,Numpad3:2}[code]; if(code==='Tap') i=Math.floor((j.ty-92)/58); if(i===undefined||i<0||i>2) return; this.take(j,i); },
    take(j,i){ j.pick=i; const k=i<0?'shut':j.opt[i][0], open=S.total>0; j.v.push({true:1,kind:.66,shut:.1}[k]); mark(k==='true'?1:k==='kind'?.66:0,JW/2,92+Math.max(0,i)*58+20,{true:'True',kind:'Kind',shut:i<0?'Silence':'A door shut'}[k]);
      if(k==='true'){ S.worry=clamp(S.worry+(open?4:-4),0,100); S.habit=clamp(S.habit-.015); } if(k==='shut') S.worry=Math.max(0,S.worry-3); j.wait=1.05; },
    upd(j,dt){ if(j.pick<0&&!j.wait){ j.left-=dt*(j.m.speed>1?1.2:1); if(j.left<=0) this.take(j,-1); } else { j.wait-=dt; if(j.wait<=0){ j.wait=0; j.q++; if(j.q>=3) endJob(mean(j.v)); else j.deal(); } } },
    draw(j,g,m){ txt(g,'“'+j.ask+'”',JW/2,62,DAWN,'600 22px "Chakra Petch", sans-serif','center',560); j.opt.forEach((o,i)=>{ const y=92+i*58, on=j.pick===i; rr(g,50,y,540,46,on?PAPER:'rgba(247,240,227,.07)'); rr(g,50,y,3,46,on?NEON:FAINT); txt(g,String(i+1),74,y+24,on?'#06050c':NEON,'700 15px Syncopate, sans-serif');
          let s=o[1]; if(m.mirror>.5||m.why==='over') s=s.replace(/[a-z]{4,}/g,w=>Math.sin(G*.8+w.length*3+i)>.3?w[0]+w.slice(1,-1).split('').reverse().join('')+w[w.length-1]:w); txt(g,s,100+(m.drift||m.sway?Math.sin(G*1.4+i)*18*(m.drift+m.sway)*3:0),y+24,on?'#06050c':PAPER,'500 18px "Chakra Petch", sans-serif','left',470); });
      rr(g,50,274,540,4,FAINT); rr(g,50,274,540*clamp(j.left/j.lim),4,j.left<2.5?'#ff6b5d':PAPER); }},

  /* the plant: pour to the line and stop */
  plant:{hint:'Hold E to pour. Let go at the line.',touch:'Hold to pour. Let go at the line.',
    init(j){ j.k=0; j.v=[]; j.pots=[0,1,2].map(()=>({lv:R(.05,.2),at:R(.55,.86),done:0})); j.pour=0; j.began=0; },
    key(j,code,key,down){ if(!isAct(code)&&code!=='Tap') return; const p=j.pots[j.k]; if(!p||p.done) return; if(down){ j.pour=1; j.began=1; } else if(j.pour){ j.pour=0; this.stop(j,p); } },
    stop(j,p){ p.done=1; const d=Math.abs(p.lv-p.at), w=.05*(j.m?j.m.width:1); const v=d<w*.5?1:d<w*1.7?.6:0; j.v.push(v); mark(v,140+j.k*180,150,v?undefined:p.lv>p.at?'Too much':'Too little'); j.k++; if(j.k>2) endJob(mean(j.v)); },
    upd(j,dt,m){ const p=j.pots[j.k]; if(!p) return; if(j.pour){ p.rate=(p.rate||.22)+dt*.5*j.hard; p.lv+=p.rate*dt*m.speed; if(p.lv>=1){ p.lv=1; j.pour=0; this.stop(j,p); } } if(m.sway) p.lv+=Math.sin(G*5)*.0006; if(j.t>14&&!j.over){ while(j.v.length<3){ j.v.push(0); j.hits.push(0); } jobDots(); endJob(mean(j.v)); } },
    draw(j,g,m){ j.pots.forEach((p,i)=>{ const x=140+i*180, w=96, y0=246, h=130, on=i===j.k; const ly=y0-h*p.lv+(m.sway?Math.sin(G*3+i)*m.sway*22:0);
        g.fillStyle='rgba(95,232,255,.55)'; g.fillRect(x-w/2+4,ly,w-8,y0-ly); g.strokeStyle=on?PAPER:DIMC; g.lineWidth=2; g.beginPath(); g.moveTo(x-w/2,y0-h-8); g.lineTo(x-w/2+4,y0); g.lineTo(x+w/2-4,y0); g.lineTo(x+w/2,y0-h-8); g.stroke();
        const ty=y0-h*(p.at+(m.drift?Math.sin(G+i)*m.drift*.15:0)); rr(g,x-w/2-8,ty-4,w+16,8,'rgba(255,180,106,.4)'); rr(g,x-w/2-8,ty-1,w+16,2,DAWN);
        g.strokeStyle='#35d07f'; g.lineWidth=3; const gr=p.done?1:.45, sw=Math.sin(G*1.2+i)*4; g.beginPath(); g.moveTo(x,y0-h-4); g.quadraticCurveTo(x+sw,y0-h-24*gr,x+sw*2,y0-h-46*gr); g.stroke(); g.fillStyle='#35d07f'; for(const s of [-1,1]){ g.beginPath(); g.ellipse(x+sw+s*11,y0-h-30*gr,11*gr,5*gr,s*-.5,0,TAU); g.fill(); }
        if(on&&j.pour){ g.strokeStyle='rgba(95,232,255,.8)'; g.lineWidth=4; g.beginPath(); g.moveTo(x+26,60); g.lineTo(x+22+Math.sin(G*30)*1.5,ly); g.stroke(); } }); }},

  /* the shower: keep it warm */
  shower:{hint:'A and D turn the tap. Stay in the warm.',touch:'Press left or right to turn the tap',
    init(j){ j.p=.2; j.v0=0; j.c=.5; j.good=0; j.T=8; j.at=0; j.th=[0,0,0]; },
    key(j,code,key,down){ if(code==='Tap'){ j.push=down?(j.tx<JW/2?-1:1):0; } },
    upd(j,dt,m){ const inp=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)||(j.push||0); j.v0+=inp*1.9*dt+Math.sin(j.t*2.1+S.day)*.42*dt*j.hard*m.speed+(m.sway?Math.sin(G*3)*m.sway*3*dt:0); j.v0*=Math.exp(-dt*1.5); j.p+=j.v0*dt; if(j.p<0||j.p>1){ j.p=clamp(j.p); j.v0*=-.3; }
      j.c=.5+.24*Math.sin(j.t*.8*j.hard)+.08*Math.sin(j.t*1.9); const w=.145*m.width; j.inn=Math.abs(j.p-j.c)<w; const k=Math.min(2,j.t/j.T*3|0); if(j.inn&&j.t>1) j.th[k]+=dt; if(j.t>=j.T){ const f=[(j.th[0])/(j.T/3-1),j.th[1]/(j.T/3),j.th[2]/(j.T/3)].map(v=>clamp(v)); j.hits=f.map(v=>v>.9?1:v>.45?.6:0); jobDots(); endJob(mean(f)*1.06); } },
    draw(j,g,m){ const x0=60, w=520, y=196; const gd=g.createLinearGradient(x0,0,x0+w,0); gd.addColorStop(0,'#3d6bff'); gd.addColorStop(.5,'#ffb46a'); gd.addColorStop(1,'#ff3b2f'); g.globalAlpha=.4; rr(g,x0,y,w,26,gd); g.globalAlpha=1; const zw=.29*m.width*w; rr(g,x0+j.c*w-zw/2,y-6,zw,38,j.inn?'rgba(247,240,227,.5)':'rgba(247,240,227,.22)'); const nx=x0+j.p*w; rr(g,nx-2.5,y-14,5,54,j.inn?PAPER:'#ff6b5d');
      for(let i=0;i<46;i++){ const xx=x0+((i*97)%w), yy=40+((i*53+G*420)%140); g.strokeStyle=j.inn?'rgba(255,210,160,.5)':j.p<j.c?'rgba(110,160,255,.5)':'rgba(255,110,90,.5)'; g.lineWidth=2; g.beginPath(); g.moveTo(xx,yy); g.lineTo(xx-2,yy+14); g.stroke(); }
      rr(g,x0,262,w*clamp(j.t/j.T),4,PAPER); }},

  /* the game with dad: shout together */
  tv:{hint:'Press E as each ring closes. Shout with him.',touch:'Tap as each ring closes',
    init(j){ j.r=[]; let t=1.5; for(let i=0;i<6;i++){ j.r.push({t,x:120+((i*197+S.day*90)%400),y:90+((i*83+S.day*40)%120),w:VOX[(i+S.day)%6]}); t+=[1.05,.8,.62][i%3]*(1.15-.07*S.day); } j.v=[]; },
    key(j,code,key,down){ if(!down||!(isAct(code)||code==='Tap')) return; const n=j.r.find(r=>r.v===undefined); if(!n) return; const d=Math.abs(n.t-(j.t-(j.m?j.m.lag*.3:0))); if(n.t-j.t>.5) return; const wd=j.m?j.m.width:1; n.v=d<.075*wd?1:d<.19*wd?.6:0; j.v.push(n.v); mark(n.v,n.x,n.y,n.v?n.w:'Too early'); if(n.v&&n.v>=1) sBoom(); },
    upd(j,dt){ for(const r of j.r) if(r.v===undefined&&j.t-r.t>.22){ r.v=0; j.v.push(0); mark(0,r.x,r.y,'Late'); } if(j.t>j.r[5].t+.5) endJob(mean(j.v)); },
    draw(j,g,m){ rr(g,50,44,540,212,'rgba(53,208,127,.10)'); g.strokeStyle='rgba(247,240,227,.25)'; g.lineWidth=2; g.strokeRect(50,44,540,212); g.beginPath(); g.moveTo(320,44); g.lineTo(320,256); g.stroke(); g.beginPath(); g.arc(320,150,38,0,TAU); g.stroke(); g.strokeRect(50,100,56,100); g.strokeRect(534,100,56,100);
      for(let i=0;i<12;i++){ g.fillStyle=i%2?'#5fe8ff':NEON; g.globalAlpha=.55; g.beginPath(); g.arc(320+Math.sin(G*.6+i*2.1)*230,150+Math.cos(G*.8+i*1.7)*85,5,0,TAU); g.fill(); } g.globalAlpha=1;
      let first=true; for(const r of j.r){ const u=r.t-j.t; if(u>1.15) continue; if(r.v===undefined){ const o=m.sway?Math.sin(G*3)*m.sway*60:0; g.globalAlpha=first?1:.4; g.strokeStyle=DAWN; g.lineWidth=3; g.beginPath(); g.arc(r.x+o,r.y,22,0,TAU); g.stroke(); g.strokeStyle=PAPER; g.beginPath(); g.arc(r.x+o,r.y,22+Math.max(-6,u)*78,0,TAU); g.stroke(); g.globalAlpha=1; first=false; } else if(r.v>0&&j.t-r.t<.8) txt(g,r.w,r.x,r.y-34*(j.t-r.t),r.v>=1?NEON:PAPER,'700 22px Syncopate, sans-serif'); } }},

  /* hoops: hold, release, and watch it go */
  hoops:{hint:'Hold E for power. Let go in the band.',touch:'Hold for power. Let go in the band.',
    init(j){ j.v=[]; j.n=0; j.pw=0; j.dir=1; j.ch=0; j.ball=null; j.next=()=>{ j.at=R(.45,.85); j.wd=.13-.012*S.day; j.pw=0; j.ch=0; j.from=0; const a=[-.7,-.3,.1,.45,.8][j.n]*(.7+S.day*.12), r=4.3+j.n*.45; j.px=HOOP.x+Math.cos(a)*r; j.pz=HOOP.z+Math.sin(a)*r; }; j.next(); },
    key(j,code,key,down){ if(!(isAct(code)||code==='Tap')||j.ball) return; if(down){ j.ch=1; j.pw=0; j.dir=1; } else if(j.ch){ j.ch=0; const c=this.at(j), d=Math.abs(j.pw-c), w=j.wd*(j.m?j.m.width:1); const v=d<w*.36?1:d<w*.85?.6:0; j.ball={t:0,v,err:clamp((j.pw-c)*2.6,-.7,.7),x:P.x,z:P.z}; sWhoosh(.5); } },
    at(j){ return j.at+(j.m&&j.m.drift?Math.sin(G*1.4)*.12*j.m.drift*4:0)+(j.m&&j.m.sway?Math.sin(G*2.6)*j.m.sway*.7:0)+Math.sin(G*1.1)*.03*S.day; },
    upd(j,dt,m){ const k=Math.min(1,dt*6); P.x+=(j.px-P.x)*k; P.z+=(j.pz-P.z)*k; P.vx=P.vz=0; let a=Math.atan2(-(HOOP.x-P.x),-(HOOP.z-P.z))-yaw; a=Math.atan2(Math.sin(a),Math.cos(a)); yaw+=a*k; pitch+=(.16-pitch)*k;
      if(j.ch){ j.pw+=j.dir*dt*.95*m.speed*j.hard; if(j.pw>1){ j.pw=1; j.dir=-1; } if(j.pw<0){ j.pw=0; j.dir=1; } }
      this.fly(j,dt); if(j.t>26&&!j.ball){ while(j.v.length<5) j.v.push(0); endJob(mean(j.v)); } },
    fly(j,dt){ const b=j.ball; if(!b) return; const T=.95; b.t+=dt; const q=b.t/T, tx=HOOP.x+(b.x-HOOP.x)*b.err*.35, tz=HOOP.z+(b.z-HOOP.z)*b.err*.35; BALL.visible=true;
      if(q<1) BALL.position.set(lerp(b.x,tx,q),lerp(1.5,HOOP.y,q)+Math.sin(q*Math.PI)*1.5,lerp(b.z,tz,q));
      else { const u=b.t-T; if(!b.hit){ b.hit=1; j.v.push(b.v); mark(b.v,JW/2,150,b.v>=1?'Nothing but net':b.v>0?'Off the glass':b.err>0?'Too long':'Too short'); if(b.v) bloom('yard',1.2); }
        const s=b.v>0?0:1; BALL.position.set(tx+s*(b.x-HOOP.x)*.3*u,Math.max(.14,HOOP.y-4.9*u*u+(s?1.4*u:0)),tz+s*(b.z-HOOP.z)*.3*u);
        if(u>.75){ j.ball=null; BALL.visible=false; j.n++; if(j.n>=5) endJob(mean(j.v)); else j.next(); } }
      BALL.rotation.x+=dt*9; },
    after(){ BALL.visible=false; },
    draw(j,g,m){ const x=575, y0=270, h=240, c=this.at(j), w=j.wd*m.width; rr(g,x,y0-h,22,h,'rgba(6,5,12,.7)'); rr(g,x,y0-h*(c+w*.85),22,h*w*1.7,'rgba(255,180,106,.45)'); rr(g,x,y0-h*(c+w*.36),22,h*w*.72,DAWN); rr(g,x-8,y0-h*j.pw-2,38,4,NEON); g.strokeStyle=DIMC; g.strokeRect(x,y0-h,22,h); txt(g,`${Math.min(5,j.n+1)} / 5`,x+11,y0+16,PAPER,'600 13px "Chakra Petch", sans-serif'); }}
};
addEventListener('keydown',e=>{ if(!J.on||J.over||S.paused||e.repeat) return; if(e.code!=='Escape') e.preventDefault(); J.def.key(J,e.code,e.key,true); });
addEventListener('keyup',e=>{ if(!J.on||J.over||S.paused) return; J.def.key(J,e.code,e.key,false); });
function jobTap(e,down){ if(!J.on||J.over||S.paused) return; const r=$('#jCan').getBoundingClientRect(); J.tx=(e.clientX-r.left)/r.width*JW; J.ty=(e.clientY-r.top)/r.height*JH; J.def.key(J,'Tap','',down); }
