/* ============================================================
   DOCKSIM — cascos.js
   Portacontenedores visto desde arriba, dibujado en canvas
============================================================ */
(function(){
  const CAJAS=['#a63d2f','#1f4e79','#2e6b4f','#c9772b','#8a8f94','#d9d6cf','#6b2f3a','#2b7f8c','#b9952f'];

  // Generador determinista: cada buque conserva siempre su misma carga
  function azar(semilla){
    let a=2166136261;
    for(const c of semilla){a^=c.charCodeAt(0);a=Math.imul(a,16777619);}
    return ()=>{a=Math.imul(a^(a>>>15),2246822507);a^=a>>>13;return (a>>>0)/4294967296;};
  }
  function tono(hex,k){
    const c=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
    return `rgb(${c.map(v=>Math.round(k<0?v*(1+k):v+(255-v)*k)).join(',')})`;
  }
  function rect(ctx,x,y,w,h,color){ctx.fillStyle=color;ctx.fillRect(x,y,w,h);}

  // Dibuja con la proa hacia la derecha; para babor se espeja
  function dibujar(ctx,w,h,{color,banda,semilla}){
    const rnd=azar(semilla);
    ctx.save();
    if(banda==='babor'){ctx.translate(w,0);ctx.scale(-1,1);}
    const proa=Math.min(w*.2,h*1.5), r=Math.min(h*.3,w*.06);
    const casco=(m)=>{
      ctx.beginPath();
      ctx.moveTo(m+r,m);
      ctx.lineTo(w-proa,m);
      ctx.bezierCurveTo(w-proa*.45,m, w-m-proa*.08,h*.3, w-m,h/2);
      ctx.bezierCurveTo(w-m-proa*.08,h*.7, w-proa*.45,h-m, w-proa,h-m);
      ctx.lineTo(m+r,h-m);
      ctx.quadraticCurveTo(m,h-m,m,h-m-r);
      ctx.lineTo(m,m+r);
      ctx.quadraticCurveTo(m,m,m+r,m);
      ctx.closePath();
    };
    // Casco y regala
    const g=ctx.createLinearGradient(0,0,0,h);
    g.addColorStop(0,tono(color,.18));g.addColorStop(.5,color);g.addColorStop(1,tono(color,-.45));
    casco(.5);ctx.fillStyle=g;ctx.fill();
    ctx.strokeStyle=tono(color,-.6);ctx.lineWidth=1;ctx.stroke();
    // Cubierta
    const borde=Math.max(2,h*.08);
    casco(borde);
    const d=ctx.createLinearGradient(0,0,0,h);
    d.addColorStop(0,'#7b7f80');d.addColorStop(.5,'#8d9090');d.addColorStop(1,'#666a6c');
    ctx.fillStyle=d;ctx.fill();
    ctx.save();casco(borde);ctx.clip();

    // Superestructura (puente) cerca de popa
    const puenteX=w*.14, puenteW=Math.max(8,w*.065);
    // Contenedores: bahías a proa y a popa del puente
    const alto=h-borde*2-2;
    const filas=Math.max(2,Math.min(9,Math.round(alto/7)));
    const fh=alto/filas;
    const largo=Math.max(9,Math.min(22,w*.045));
    const bahias=(desde,hasta)=>{
      const n=Math.floor((hasta-desde)/(largo+2));
      for(let i=0;i<n;i++){
        const x=desde+i*(largo+2);
        // hacia la proa la cubierta se angosta
        const recorte=x+largo>w-proa*1.05?Math.ceil(filas*.2):0;
        rect(ctx,x+1.5,borde+2.5+recorte*fh,largo,(filas-recorte*2)*fh,'rgba(0,0,0,.35)');
        for(let f=recorte;f<filas-recorte;f++){
          const y=borde+1+f*fh;
          if(rnd()<.08){ // hueco: se ve la tapa de bodega
            rect(ctx,x,y,largo,fh-.6,'#55595b');continue;
          }
          const c=CAJAS[Math.floor(rnd()*CAJAS.length)];
          const luz=(rnd()-.5)*.25;
          rect(ctx,x,y,largo,fh-.6,tono(c,luz));
          rect(ctx,x,y,largo,Math.max(.6,fh*.18),'rgba(255,255,255,.28)');
          rect(ctx,x,y+fh-1.4,largo,.8,'rgba(0,0,0,.35)');
          for(let k=x+3;k<x+largo-1;k+=3) rect(ctx,k,y+1,.6,fh-2.4,'rgba(0,0,0,.16)');
        }
      }
    };
    bahias(Math.max(4,w*.025),puenteX-3);
    bahias(puenteX+puenteW+4,w-proa*.62);

    // Puente
    rect(ctx,puenteX+3,borde+4,puenteW,alto-4,'rgba(0,0,0,.35)');
    rect(ctx,puenteX,borde+2,puenteW,alto-2,'#e9ecea');
    rect(ctx,puenteX+puenteW*.62,1,puenteW*.3,h-2,'#f6f7f5');              // alerones
    rect(ctx,puenteX+puenteW*.84,borde+4,Math.max(1.5,puenteW*.09),alto-6,'#1c3a4f'); // ventanas
    rect(ctx,puenteX+puenteW*.12,h*.36,puenteW*.34,h*.28,tono(color,-.2));  // chimenea
    ctx.fillStyle='#222';ctx.beginPath();ctx.arc(puenteX+puenteW*.29,h/2,Math.max(1.5,h*.06),0,7);ctx.fill();

    // Castillo de proa: cabrestantes, cadenas y palo
    const px=w-proa*.42;
    ctx.fillStyle='#3d4245';
    [-1,1].forEach(s=>{
      ctx.beginPath();ctx.arc(px,h/2+s*h*.16,Math.max(1.5,h*.055),0,7);ctx.fill();
      ctx.strokeStyle='#3d4245';ctx.beginPath();ctx.moveTo(px,h/2+s*h*.16);ctx.lineTo(w-proa*.14,h/2+s*h*.07);ctx.stroke();
    });
    ctx.fillStyle='#eee';ctx.beginPath();ctx.arc(w-proa*.62,h/2,Math.max(1.2,h*.035),0,7);ctx.fill();
    ctx.restore();
    ctx.restore();
  }

  window.Cascos={dibujar};

  // Pinta cada casco cuando aparece o cambia de tamaño
  const pintar=c=>{
    const w=c.clientWidth,h=c.clientHeight;if(!w||!h)return;
    const dpr=Math.min(2,window.devicePixelRatio||1);
    c.width=w*dpr;c.height=h*dpr;
    const ctx=c.getContext('2d');ctx.scale(dpr,dpr);
    dibujar(ctx,w,h,c.dataset);
  };
  const medidas=new ResizeObserver(es=>es.forEach(e=>pintar(e.target)));
  const zona=document.getElementById('zonaBuques');
  const revisar=()=>zona.querySelectorAll('canvas.casco-top:not([data-listo])').forEach(c=>{c.dataset.listo='1';medidas.observe(c);});
  new MutationObserver(revisar).observe(zona,{childList:true,subtree:true});
  revisar();
})();
