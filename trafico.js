/* ============================================================
   DOCKSIM — trafico.js
   Lanchas de práctico y remolcador que cruzan frente al muelle
============================================================ */
(function(){
  const TIPOS={
    amarillo:  {nombre:'Práctico amarillo', metros:18, casco:'#f2b807', super:'#f7d34a', rotulo:'PILOT'},
    naranja:   {nombre:'Práctico naranja',  metros:19, casco:'#e4561b', super:'#f07a35', rotulo:'PILOT'},
    rojo:      {nombre:'Práctico rojo',     metros:17, casco:'#c52a24', super:'#f1f2ee', rotulo:'PILOT'},
    remolcador:{nombre:'Remolcador',        metros:30, casco:'#1d2a36', super:'#d8482f', rotulo:'TUG'}
  };
  const VELOCIDAD={lenta:55,normal:105,rapida:190};
  const zona=document.getElementById('zonaPrincipal');
  const lienzo=document.getElementById('trafico');
  const ctx=lienzo.getContext('2d');
  const quieto=matchMedia('(prefers-reduced-motion: reduce)');
  let barcos=[],gotas=[],espera=[],antes=0,proximo=8;
  window.TraficoActivo=barcos; // lo lee el agua para dibujar las estelas

  let auto=true;
  try{auto=localStorage.getItem('docksim_trafico_auto')!=='no';}catch(e){}

  function carril(distancia){
    const alto=document.getElementById('zonaBuques').clientHeight;
    const buquesTop=[...document.querySelectorAll('.buque')].reduce((t,b)=>Math.min(t,b.offsetTop),alto);
    const cerca=Math.max(70,buquesTop-55), lejos=60;
    return distancia==='lejos'?lejos:distancia==='cerca'?cerca:(lejos+cerca)/2;
  }

  // ¿Llegarían a pisarse en algún momento si "n" sale por la altura y?
  function chocan(n,y){
    return barcos.some(b=>{
      if(Math.abs(b.y0-y)>=(b.manga+n.manga)/2+24) return false;
      const minimo=(b.largo+n.largo)/2+60, fin=zona.clientWidth+b.largo*4;
      for(let t=0;t<40;t+=.1){
        const bx=b.x+b.dir*b.v*t;
        if(b.dir>0?bx>fin:bx<-b.largo*4) return false;
        if(Math.abs(bx-(n.x+n.dir*n.v*t))<minimo) return true;
      }
      return false;
    });
  }

  // Lo lanza por el carril pedido o, si está ocupado, por otro libre
  function lanzar(n){
    if(barcos.length>=3) return false; // el agua dibuja hasta 3 estelas
    const orden=[n.distancia,...['lejos','medio','cerca'].filter(d=>d!==n.distancia)];
    const y=orden.map(carril).find(y=>!chocan(n,y));
    if(y===undefined) return false;
    n.y=n.y0=y; barcos.push(n); return true;
  }

  function pasar({tipo,sentido,velocidad,distancia}){
    const azar=a=>a[Math.floor(Math.random()*a.length)];
    if(tipo==='azar') tipo=azar(['amarillo','naranja','rojo','remolcador']);
    if(sentido==='azar') sentido=azar(['der','izq']);
    const t=TIPOS[tipo], escala=document.getElementById('zonaBuques').clientWidth/616.07;
    const largo=Math.max(tipo==='remolcador'?110:66,t.metros*escala*2.6);
    const dir=sentido==='izq'?-1:1;
    const n={t,tipo,dir,largo,distancia,manga:largo*(tipo==='remolcador'?.36:.29),
      x:dir>0?-largo:zona.clientWidth+largo,
      v:VELOCIDAD[velocidad]*(tipo==='remolcador'?.6:1), fase:Math.random()*7};
    if(lanzar(n)) return true;
    if(espera.length<3) espera.push(n); // sale cuando haya lugar
    return false;
  }

  function forma(l,m,k){
    ctx.beginPath();
    ctx.moveTo(-l/2+k,-m/2+k);
    ctx.lineTo(l*.12,-m/2+k);
    ctx.quadraticCurveTo(l*.4,-m*.42+k,l/2-k,0);
    ctx.quadraticCurveTo(l*.4,m*.42-k,l*.12,m/2-k);
    ctx.lineTo(-l/2+k,m/2-k);
    ctx.quadraticCurveTo(-l/2-m*.08+k,0,-l/2+k,-m/2+k);
    ctx.closePath();
  }
  const caja=(x,y,w,h,r,color)=>{ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill();};
  const punto=(x,y,r,color)=>{ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fill();};

  function dibujar(b,seg){
    const {l,m}={l:b.largo,m:b.manga}, remo=b.tipo==='remolcador';
    ctx.save();
    ctx.translate(b.x,b.y);
    // sombra sobre el agua
    ctx.save();ctx.translate(5,9);ctx.scale(b.dir,1);forma(l,m,0);ctx.fillStyle='rgba(0,0,0,.32)';ctx.fill();ctx.restore();
    ctx.scale(b.dir,1);
    // defensa de goma y casco
    forma(l,m,-2.5);ctx.fillStyle='#14171a';ctx.fill();
    forma(l,m,1);ctx.fillStyle=b.t.casco;ctx.fill();
    forma(l,m,m*.13);const d=ctx.createLinearGradient(0,-m/2,0,m/2);
    d.addColorStop(0,'#9a9e9f');d.addColorStop(1,'#5d6163');ctx.fillStyle=d;ctx.fill();
    if(remo){
      for(let x=-l*.42;x<l*.2;x+=m*.3){punto(x,-m/2,m*.085,'#0c0e10');punto(x,m/2,m*.085,'#0c0e10');}
      caja(-l*.34,-m*.15,l*.11,m*.3,2,'#33383b');                         // guinche
      ctx.strokeStyle='#c9b17a';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-l*.29,0);ctx.lineTo(-l*.49,0);ctx.stroke();
      caja(-l*.12,-m*.3,l*.38,m*.6,4,b.t.super);
      caja(-l*.09,-m*.27,l*.09,m*.17,3,'#1d2226');caja(-l*.09,m*.1,l*.09,m*.17,3,'#1d2226'); // chimeneas
    }else{
      caja(-l*.24,-m*.29,l*.46,m*.58,5,'#e9ebe8');
    }
    // timonera: ventanas y techo
    const tx=remo?l*.03:-l*.13, tw=l*(remo?.2:.29), th=m*(remo?.46:.48);
    caja(tx,-th/2,tw,th,5,'#17384f');
    caja(tx+tw*.04,-th*.38,tw*.76,th*.76,4,remo?'#eef0ec':b.t.super);
    ctx.fillStyle='rgba(255,255,255,.35)';ctx.fillRect(tx+tw*.86,-th*.3,tw*.08,th*.6);
    // baranda, palo y radar giratorio
    ctx.strokeStyle='rgba(255,255,255,.55)';ctx.lineWidth=.8;forma(l,m,m*.2);ctx.stroke();
    ctx.save();ctx.translate(tx+tw*.06,0);ctx.rotate(seg*5);ctx.fillStyle='#f4f4f4';ctx.fillRect(-m*.17,-1.2,m*.34,2.4);ctx.restore();
    punto(tx+tw*.06,0,2,'#333');
    punto(l*.34,0,1.8,'#2b2f31');
    ctx.restore();
    // rótulo sin espejar
    ctx.fillStyle=remo?'#222':'#14171a';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.font=`800 ${Math.max(8,m*.2)}px Inter,sans-serif`;
    ctx.fillText(b.t.rotulo,b.x+b.dir*(tx+tw*.56),b.y+.5);
  }

  function salpicar(b,dt){
    const n=b.v*dt*.55;
    for(let i=0;i<n;i++){
      const lado=Math.random()<.5?-1:1;
      gotas.push({x:b.x+b.dir*b.largo*(.42-Math.random()*.2), y:b.y+lado*b.manga*.38,
        vx:-b.dir*b.v*(.1+Math.random()*.35), vy:lado*(14+Math.random()*34), vida:1, r:.6+Math.random()*1.8});
      if(Math.random()<.7) gotas.push({x:b.x-b.dir*b.largo*.52, y:b.y+(Math.random()-.5)*b.manga*.6,
        vx:-b.dir*b.v*.12, vy:(Math.random()-.5)*14, vida:1.3, r:1+Math.random()*2.6});
    }
  }

  function ciclo(ms){
    requestAnimationFrame(ciclo);
    const seg=ms/1000, dt=Math.min(.05,seg-antes||0); antes=seg;
    const w=zona.clientWidth,h=zona.clientHeight,dpr=Math.min(2,devicePixelRatio||1);
    if(lienzo.width!==Math.round(w*dpr)||lienzo.height!==Math.round(h*dpr)){lienzo.width=w*dpr;lienzo.height=h*dpr;}
    ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);

    if(espera.length&&lanzar(espera[0])) espera.shift();
    if(auto&&!quieto.matches&&!espera.length){
      proximo-=dt;
      if(proximo<=0){
        // el remolcador aparece cada tanto
        const tipo=Math.random()<.2?'remolcador':['amarillo','naranja','rojo'][Math.floor(Math.random()*3)];
        pasar({tipo,sentido:'azar',velocidad:'normal',distancia:['lejos','medio','cerca'][Math.floor(Math.random()*3)]});
        proximo=25+Math.random()*30;
      }
    }
    for(let i=barcos.length-1;i>=0;i--){
      const b=barcos[i];
      b.x+=b.dir*b.v*dt; b.y=b.y0+Math.sin(seg*1.7+b.fase)*1.6;
      if(b.dir>0?b.x>w+b.largo*4:b.x<-b.largo*4){barcos.splice(i,1);continue;}
      salpicar(b,dt);
    }
    for(let i=gotas.length-1;i>=0;i--){
      const g=gotas[i]; g.vida-=dt*1.4;
      if(g.vida<=0){gotas.splice(i,1);continue;}
      g.x+=g.vx*dt; g.y+=g.vy*dt; g.vy*=.97;
      punto(g.x,g.y,g.r*(1.6-Math.min(1,g.vida)*.6),`rgba(236,248,255,${Math.min(.75,g.vida*.7)})`);
    }
    barcos.forEach(b=>dibujar(b,seg));
  }
  requestAnimationFrame(ciclo);

  /* ── Panel ── */
  const panel=document.getElementById('panelTrafico'), boton=document.getElementById('btnTrafico');
  const valor=id=>document.getElementById(id).value;
  boton.addEventListener('click',()=>{panel.hidden=!panel.hidden;});
  document.addEventListener('keydown',e=>{if(e.key==='Escape')panel.hidden=true;});
  document.getElementById('trfPasar').addEventListener('click',()=>{
    const salio=pasar({tipo:valor('trfTipo'),sentido:valor('trfSentido'),velocidad:valor('trfVelocidad'),distancia:valor('trfDistancia')});
    if(!salio) mostrarToast('Paso ocupado: sale en cuanto se libere');
  });
  const check=document.getElementById('trfAuto');
  check.checked=auto;
  check.addEventListener('change',()=>{auto=check.checked;try{localStorage.setItem('docksim_trafico_auto',auto?'si':'no');}catch(e){}});
})();
