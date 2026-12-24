/* ============================================================
   DOCKSIM — trafico.js
   Lanchas de práctico y remolcador que cruzan frente al muelle
============================================================ */
(function(){
  const TIPOS={
    amarillo:  {nombre:'Práctico amarillo', metros:18, casco:'#f2b807', super:'#f7d34a', rotulo:'PILOT'},
    naranja:   {nombre:'Práctico naranja',  metros:19, casco:'#e4561b', super:'#f07a35', rotulo:'PILOT'},
    rojo:      {nombre:'Práctico rojo',     metros:17, casco:'#c52a24', super:'#f1f2ee', rotulo:'PILOT'},
    remolcador:{nombre:'Remolcador',        metros:30, casco:'#1d2a36', super:'#d8482f', rotulo:'TUG'},
    francisco: {nombre:'Ferry Francisco',   metros:99},
    convoy:    {nombre:'Portacontenedores con 2 remolcadores'}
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

  // Un solo barco por carril hasta que sale de pantalla: así nunca se cruzan
  const ocupado=(n,y)=>barcos.some(b=>Math.abs(b.y0-y)<(b.manga+n.manga)/2+24);

  // Lo lanza por el carril pedido o, si está ocupado, por otro libre
  function lanzar(n){
    if(salida||barcos.some(b=>b.obj)||barcos.length>=3) return false; // el agua dibuja hasta 3 estelas
    const orden=[n.distancia,...['lejos','medio','cerca'].filter(d=>d!==n.distancia)];
    const y=orden.map(carril).find(y=>!ocupado(n,y));
    if(y===undefined) return false;
    n.y=n.y0=y; if(n.tipo==='convoy') acomodar(n,y);
    barcos.push(n); return true;
  }

  function pasar({tipo,sentido,velocidad,distancia}){
    const azar=a=>a[Math.floor(Math.random()*a.length)];
    if(tipo==='azar') tipo=azar(Object.keys(TIPOS));
    if(sentido==='azar') sentido=azar(['der','izq']);
    const t=TIPOS[tipo], escala=document.getElementById('zonaBuques').clientWidth/616.07;
    const dir=sentido==='izq'?-1:1;
    let n;
    if(tipo==='convoy'){
      const metros=azar([120,150,180]);
      n=convoy({largo:metros*escala,alto:altoBuque(metros/7),color:azar(PALETTE),semilla:'convoy'+Math.random(),
        dir,v:VELOCIDAD[velocidad]*.45});
    }else{
      const ferry=tipo==='francisco';
      const largo=ferry?Math.max(250,t.metros*escala*1.75):Math.max(tipo==='remolcador'?110:66,t.metros*escala*2.6);
      n={t,tipo,dir,largo,manga:largo*(ferry?.4:tipo==='remolcador'?.36:.29),
        v:VELOCIDAD[velocidad]*(ferry?1.5:tipo==='remolcador'?.6:1), fase:Math.random()*7};
    }
    n.distancia=distancia; n.x=dir>0?-n.largo:zona.clientWidth+n.largo;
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

  // Catamarán Francisco en vista tres cuartos: cubierta y la banda que se ve (proa a la derecha)
  function dibujarFerry(b){
    const l=b.largo, m=l*.24, h=l*.12;   // manga de cubierta y alto de la banda
    const X=v=>v*l, Y=v=>v*m;
    const forma=(puntos,relleno)=>{ // [x,y] recta · [cx,cy,x,y] curva
      ctx.beginPath();ctx.moveTo(...puntos[0]);
      puntos.slice(1).forEach(p=>p.length===2?ctx.lineTo(...p):ctx.quadraticCurveTo(...p));
      ctx.closePath();ctx.fillStyle=relleno;ctx.fill();
    };
    const degrade=(y0,y1,c0,c1)=>{const g=ctx.createLinearGradient(0,y0,0,y1);g.addColorStop(0,c0);g.addColorStop(1,c1);return g;};
    ctx.save();ctx.translate(b.x,b.y-h/2);ctx.scale(b.dir,1);

    // sombra
    ctx.save();ctx.translate(7,h+7);
    forma([[X(-.5),Y(-.4)],[X(.3),Y(-.5)],[X(.5),Y(-.3)],[X(.5),Y(.3)],[X(.3),Y(.5)],[X(-.5),Y(.5)]],'rgba(0,0,0,.3)');ctx.restore();
    // túnel entre las dos proas y patín de babor
    forma([[X(.3),Y(-.3)],[X(.48),Y(-.36)],[X(.45),Y(.5)+h*.7],[X(.3),Y(.4)+h]],'#2a2420');
    forma([[X(.42),Y(-.36)],[X(.5),Y(-.36)],[X(.46),Y(-.36)+h*.9],[X(.38),Y(-.2)+h*.9]],'#c9ced0');

    // banda visible
    const banda=[[X(-.5),Y(.5)],[X(.24),Y(.5)],[X(.4),Y(.5),X(.5),Y(.34)],[X(.455),Y(.36)+h],[X(.33),Y(.5)+h,X(.22),Y(.5)+h],[X(-.49),Y(.5)+h]];
    forma(banda,degrade(Y(.4),Y(.5)+h,'#ffffff','#cfd5d8'));
    ctx.save();ctx.clip();
    // olas azul y amarilla
    const base=Y(.5)+h;
    const ola=(x,color)=>{
      forma([[X(x),base],[X(x+.015),base-h*.85,X(x+.08),base-h*.8],[X(x+.125),base-h*.72,X(x+.2),base],[X(x+.12),base],[X(x+.09),base-h*.42,X(x+.055),base]],color);
      ctx.strokeStyle='rgba(255,255,255,.9)';ctx.lineWidth=Math.max(1,h*.05);
      ctx.beginPath();ctx.moveTo(X(x+.05),base-h*.1);ctx.quadraticCurveTo(X(x+.085),base-h*.48,X(x+.15),base-h*.2);ctx.stroke();
    };
    ola(-.13,'#1479c4');ola(-.01,'#e0a417');
    ctx.fillStyle='#173f86';ctx.fillRect(X(-.5),base-h*.13,l,h*.2);        // línea de flotación
    ctx.fillStyle='#46525c';
    for(let x=-.45;x<.2;x+=.022) ctx.fillRect(X(x),Y(.5)+h*.16,l*.009,h*.09); // ojos de buey
    ctx.restore();

    // cubierta principal
    forma([[X(-.5),Y(-.5)],[X(.24),Y(-.5)],[X(.4),Y(-.5),X(.5),Y(-.34)],[X(.42),Y(-.24)],[X(.485),0,X(.42),Y(.24)],
      [X(.5),Y(.34)],[X(.4),Y(.5),X(.24),Y(.5)],[X(-.5),Y(.5)]],degrade(Y(-.5),Y(.5),'#f6f8f7','#dfe3e3'));
    ctx.strokeStyle='#9aa4a8';ctx.lineWidth=.8;ctx.stroke();
    [-1,1].forEach(k=>{ctx.fillStyle='#4a555c';ctx.beginPath();ctx.ellipse(X(.36),Y(k*.3),l*.028,m*.07,k*.5,0,7);ctx.fill();});

    // cabina de pasajeros: pared con ventanal curvo y techo
    const cabina=(dy,color)=>forma([[X(-.36),Y(-.39)+dy],[X(.17),Y(-.39)+dy],[X(.34),Y(-.39)+dy,X(.34),dy],[X(.34),Y(.39)+dy,X(.17),Y(.39)+dy],[X(-.36),Y(.39)+dy]],color);
    cabina(0,'#c3cacd');
    ctx.save();ctx.translate(0,-h*.08);cabina(0,'#14202b');ctx.restore();
    ctx.save();ctx.translate(0,-h*.24);cabina(0,degrade(Y(-.39),Y(.39),'#ffffff','#d5dadb'));ctx.restore();
    ctx.translate(0,-h*.24);
    // techo: equipos, claraboyas y puente de mando
    forma([[X(-.3),Y(-.22)],[X(-.02),Y(-.22)],[X(-.02),Y(.22)],[X(-.3),Y(.22)]],'#c5cbcc');
    for(let x=-.28;x<-.06;x+=.045){ctx.fillStyle='#8d979c';ctx.fillRect(X(x),Y(-.14),l*.026,m*.28);ctx.fillStyle='#e8ebea';ctx.fillRect(X(x),Y(-.14),l*.026,m*.07);}
    const puente=(a,z,semi,color)=>forma([[X(a),Y(-semi)],[X(z-.04),Y(-semi)],[X(z),Y(-semi),X(z),0],[X(z),Y(semi),X(z-.04),Y(semi)],[X(a),Y(semi)]],color);
    puente(.04,.21,.22,'#b9c0c3');
    ctx.translate(0,-h*.12);puente(.04,.21,.22,'#14202b');
    ctx.translate(0,-h*.13);puente(.04,.2,.21,'#fbfcfb');
    // mástil y radar
    ctx.strokeStyle='#59636a';ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(X(.08),0);ctx.lineTo(X(.07),-h*.75);ctx.stroke();
    ctx.fillStyle='#e9ecec';ctx.fillRect(X(.045),-h*.62,l*.05,2.5);
    // chimeneas a popa
    [-1,1].forEach(k=>{
      forma([[X(-.45),Y(k*.3)+h*.3],[X(-.385),Y(k*.3)+h*.3],[X(-.41),Y(k*.3)-h*.5],[X(-.445),Y(k*.3)-h*.5]],'#eef0ee');
      ctx.fillStyle='#2b3035';ctx.beginPath();ctx.ellipse(X(-.428),Y(k*.3)-h*.5,l*.019,m*.05,0,0,7);ctx.fill();
    });
    ctx.restore();
    // rótulos sobre la banda, sin espejar
    ctx.textAlign='center';ctx.textBaseline='middle';
    const yb=b.y-h/2+Y(.5)+h*.56;
    ctx.fillStyle='#173f86';ctx.font=`800 ${Math.max(7,h*.3)}px Inter,sans-serif`;ctx.fillText('BUQUEBUS',b.x-b.dir*l*.31,yb);
    ctx.fillStyle='#1c1c1c';ctx.font=`italic 700 ${Math.max(7,h*.3)}px Fraunces,serif`;ctx.fillText('Francisco',b.x+b.dir*l*.28,yb-h*.08);
  }

  function cabo(x1,y1,x2,y2){
    ctx.strokeStyle='#e8d29a';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x1,y1);
    ctx.quadraticCurveTo((x1+x2)/2,(y1+y2)/2+5,x2,y2);ctx.stroke();
  }

  // Portacontenedores tirado desde proa y sujetado desde popa
  function convoy({largo,alto,color,semilla,dir,v}){
    const escala=document.getElementById('zonaBuques').clientWidth/616.07;
    const tl=Math.max(100,30*escala*2.2), separacion=Math.max(45,tl*.45);
    const dibujo=document.createElement('canvas'), dpr=Math.min(2,devicePixelRatio||1);
    dibujo.width=largo*dpr;dibujo.height=alto*dpr;
    const c=dibujo.getContext('2d');c.scale(dpr,dpr);
    Cascos.dibujar(c,largo,alto,{color,banda:dir>0?'estribor':'babor',semilla});
    const remo=()=>({t:TIPOS.remolcador,tipo:'remolcador',dir,largo:tl,manga:tl*.36,v,x:0,y:0});
    return {tipo:'convoy',dir,v,dibujo,buqueLargo:largo,alto,separacion,
      largo:largo+2*(tl+separacion), manga:Math.max(alto,tl*.36),
      proa:remo(), popa:remo(), fase:Math.random()*7,
      get estelas(){return [this.proa,{x:this.x,y:this.y,dir,manga:alto*.8},this.popa];}};
  }
  // Ubica los dos remolcadores respecto del buque
  function acomodar(b,yRemolques){
    const d=b.buqueLargo/2+b.separacion+b.proa.largo/2;
    b.proa.x=b.x+b.dir*d; b.popa.x=b.x-b.dir*d;
    b.proa.y=b.popa.y=yRemolques;
  }
  function dibujarConvoy(b,seg){
    const {proa,popa,dir}=b, medio=b.buqueLargo/2;
    cabo(b.x+dir*(medio-4),b.y,proa.x-dir*proa.largo*.45,proa.y);
    cabo(b.x-dir*(medio-4),b.y,popa.x+dir*popa.largo*.45,popa.y);
    ctx.save();ctx.shadowColor='rgba(0,0,0,.4)';ctx.shadowBlur=8;ctx.shadowOffsetY=6;
    ctx.drawImage(b.dibujo,b.x-medio,b.y-b.alto/2,b.buqueLargo,b.alto);ctx.restore();
    dibujar(proa,seg);dibujar(popa,seg);
  }

  /* ── Sacar del muelle un buque propio ── */
  let salida=null;
  function zarpar(obj){
    const z=zona.getBoundingClientRect(), e=obj.el.getBoundingClientRect();
    const b=convoy({largo:e.width,alto:e.height,color:obj.color,semilla:obj.nombre+obj.metros,
      dir:obj.orientacion==='babor'?-1:1,v:55});
    b.x=e.left-z.left+e.width/2; b.y=b.y0=e.top-z.top+e.height/2;
    b.destino=Math.max(b.alto/2+40,b.y-Math.max(130,b.alto*1.8));
    b.obj=obj; b.t=0; obj.zarpando=true;
    obj.el.style.visibility='hidden';
    cabos.filter(c=>c.buqueId===obj.id).forEach(c=>{c.lineaEl.style.display='none';});
    acomodar(b,b.destino);
    barcos.push(b);
  }
  function moverSalida(b,dt){
    b.t+=dt;
    const k=Math.min(1,b.t/7), suave=k*k*(3-2*k);   // 7 s separándose del muelle
    b.y=b.y0+(b.destino-b.y0)*suave;
    if(k===1) b.x+=b.dir*Math.min(b.v,(b.t-7)*14)*dt;
    acomodar(b,b.destino);
    if(k===1){salpicar(b.proa,dt);salpicar(b.popa,dt);}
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

    // la salida espera a que el agua quede libre
    if(salida&&!barcos.length){ if(buques.includes(salida)) zarpar(salida); salida=null; }
    if(espera.length&&lanzar(espera[0])) espera.shift();
    if(auto&&!quieto.matches&&!espera.length&&!salida&&!barcos.some(b=>b.obj)){
      proximo-=dt;
      if(proximo<=0){
        // el remolcador aparece cada tanto
        const suerte=Math.random();
        const tipo=suerte<.12?'francisco':suerte<.22?'convoy':suerte<.38?'remolcador':['amarillo','naranja','rojo'][Math.floor(Math.random()*3)];
        pasar({tipo,sentido:'azar',velocidad:'normal',distancia:['lejos','medio','cerca'][Math.floor(Math.random()*3)]});
        proximo=25+Math.random()*30;
      }
    }
    for(let i=barcos.length-1;i>=0;i--){
      const b=barcos[i];
      if(b.obj){ moverSalida(b,dt); }
      else{
        b.x+=b.dir*b.v*dt; b.y=b.y0+Math.sin(seg*1.7+b.fase)*1.6;
        if(b.tipo==='convoy'){ acomodar(b,b.y); salpicar(b.proa,dt); salpicar(b.popa,dt); }
        else salpicar(b,dt);
      }
      if(b.dir>0?b.x-b.largo/2>w+60:b.x+b.largo/2<-60){
        barcos.splice(i,1);
        if(b.obj&&buques.includes(b.obj)) retirarBuque(b.obj);
      }
    }
    for(let i=gotas.length-1;i>=0;i--){
      const g=gotas[i]; g.vida-=dt*1.4;
      if(g.vida<=0){gotas.splice(i,1);continue;}
      g.x+=g.vx*dt; g.y+=g.vy*dt; g.vy*=.97;
      punto(g.x,g.y,g.r*(1.6-Math.min(1,g.vida)*.6),`rgba(236,248,255,${Math.min(.75,g.vida*.7)})`);
    }
    barcos.forEach(b=>b.tipo==='convoy'?dibujarConvoy(b,seg):b.tipo==='francisco'?dibujarFerry(b):dibujar(b,seg));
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
  const lista=document.getElementById('trfBuque');
  boton.addEventListener('click',()=>{
    lista.replaceChildren(...buques.map(b=>new Option(b.nombre,b.id)));
    document.getElementById('trfSacar').disabled=!buques.length;
  });
  document.getElementById('trfSacar').addEventListener('click',()=>{
    const obj=buques.find(b=>b.id===Number(lista.value));
    if(!obj||salida||barcos.some(b=>b.obj)) return mostrarToast('Ya hay una maniobra en curso o no hay buque');
    if(obj.locked) return mostrarToast(`${obj.nombre} está bloqueado`);
    if(!confirm(`¿Sacar ${obj.nombre} del muelle? Se quitará de la lista junto con sus cabos.`)) return;
    salida=obj; panel.hidden=true;
    mostrarToast(`Remolcadores en camino para ${obj.nombre}`);
  });

  const check=document.getElementById('trfAuto');
  check.checked=auto;
  check.addEventListener('change',()=>{auto=check.checked;try{localStorage.setItem('docksim_trafico_auto',auto?'si':'no');}catch(e){}});
})();
