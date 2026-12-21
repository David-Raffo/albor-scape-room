import { abrir } from './navegador.mjs';
const M=!!process.env.MOVIL,W=M?844:960,H=M?390:540;
const {b,p,errs}=await abrir({ancho:W,alto:H,movil:M});
const cdp=M?await p.context().newCDPSession(p):null,dedo=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y,id:1}]});
const pulsar=(x,y)=>M?p.touchscreen.tap(x,y):p.mouse.click(x,y),boton=q=>M?p.tap(q):p.click(q); const ev=(f,a)=>p.evaluate(f,a), sl=ms=>ev(ms=>new Promise(r=>setTimeout(r,ms)),ms);
const S=()=>ev(()=>JSON.parse(JSON.stringify(G.S))), ok=(c,m)=>{if(!c)throw Error('FALLO '+m);console.log('ok',m)};
const run=async(n=10)=>ev(async n=>{for(let k=0;k<n;k++){G.tick(.04);if(k%4==3)await new Promise(r=>setTimeout(r,2))}},n);
const settle=async()=>{for(let i=0,t=Date.now();Date.now()-t<20000;i++){await run(6);if(!await ev(()=>G.busy)&&i>1)return;await sl(5)}throw Error('ocupado')};
const snap=async n=>{if(!process.env.CAPTURAS)return;await ev(()=>{G.tick(.001);G.render()});await p.screenshot({path:`${process.env.CAPTURAS}/${n}.png`})};
const walk=async(...pts)=>{for(const [x,z] of pts){await ev(()=>{const c=document.querySelector('#cta');c.hidden=true});if(M){await dedo('touchStart',150,280);await dedo('touchMove',150,200);}else await p.keyboard.down('KeyW');let done=false;for(let i=0;i<60&&!done;i++)done=await ev(([x,z])=>{for(let k=0;k<6;k++){const dx=x-G.P.x,dz=z-G.P.z;if(Math.hypot(dx,dz)<.16)return true;G.P.yaw=Math.atan2(-dx,-dz);G.tick(.03)}return false},[x,z]);if(M)await dedo('touchEnd');else await p.keyboard.up('KeyW');await run(6);if(!done)throw Error('no llega a '+x+','+z+' está en '+JSON.stringify(await ev(()=>[G.P.x,G.P.z])))}};
const use=async(expr,lbl,o=[0,0,0])=>{const n=await ev(([e,o])=>{const R=G.R,x=eval(e);G.scene.updateMatrixWorld(true);const t=x.localToWorld(G.V(...o)),c=G.cam.position,d=t.sub(c);G.P.yaw=Math.atan2(-d.x,-d.z);G.P.pitch=Math.atan2(d.y,Math.hypot(d.x,d.z));G.tick(.001);G.tick(.001);const h=G.cast(0,0);return h?(typeof h.h.name==='function'?h.h.name():h.h.name):null},[expr,o]);if(!n||!n.includes(lbl))throw Error(`apunto a ${expr}: esperaba ${lbl}, hay ${n}`);await pulsar(W/2,H/2);await sl(20)};
const clk=async(expr,lbl,o=[0,0,0])=>{const[x,y]=await ev(([e,o])=>{const R=G.R,x=eval(e);G.scene.updateMatrixWorld(true);G.tick(.0001);const v=x.localToWorld(G.V(...o)).project(G.cam);return[(v.x+1)/2*innerWidth,(1-v.y)/2*innerHeight]},[expr,o]);if(x<0||x>W||y<0||y>H)throw Error('fuera '+expr+x+' '+y);if(!M)await p.mouse.move(x,y);const t=M?await ev(([x,y])=>{const c=G.cast(x/innerWidth*2-1,1-y/innerHeight*2);return c?(typeof c.h.name==='function'?c.h.name():c.h.name):''},[x,y]):await p.textContent('#tip');if(!t.includes(lbl))throw Error(`tip ${expr}: esperaba ${lbl}, hay ${t}`);await pulsar(x,y);await sl(10)};
const exit=async()=>{await boton('#back');await settle()};
const paper=async()=>{await boton('#note [data-close]:visible');await run(6)};
const wheels=async(arr,key,vals,n)=>{for(let i=0;i<vals.length;i++)for(let g=0;g<14;g++){const c=(await S())[key][i];if(c===vals[i])break;const N=n[i],up=((vals[i]-c+N)%N)<=N/2;await clk(`${arr}[${i}].userData.hit`,'Rueda',[0,up?.045:-.045,.04]);await settle();}};
try{
 await boton('#start');await sl(300);await boton('#go');await run(10);await snap('p1');
 await walk([1.1,11.4],[1.1,10.1],[1.7,10.0]);await use('R.notes.carta.h','Carta');ok((await S()).lantern,'farol y carta');await snap('carta');await paper();
 await walk([0.5,12.3]);await use('R.winHit','Ventana');await settle();await snap('win');await exit();
 await walk([1.2,9.6]);await use('R.panHit','Placa del');await settle();await clk('R.levBtn','Saludar');await sl(1800);await settle();ok(!(await S()).doorA,'saludo malo rechazado');
 for(const i of [1,4]){await clk(`R.lev[${i}].h`,'Palanca');await settle();}await snap('sig');await clk('R.levBtn','Saludar');await sl(3200);await settle();ok((await S()).doorA,'puerta de la escalera');await run(50);
 await walk([0,9.2],[0,8.0],[0,5.2],[0,1.5]);ok(await ev(()=>G.P.y<.05),'baja la escalera');await use('R.plaqB','Placa');await paper();
 await walk([-1.6,1.8],[-3.4,0],[-7.4,0]);await snap('cis');await walk([-7.8,3.2],[-8.9,3.5]);await use('R.notes.cisterna.h','Nota');await paper();
 await walk([-13.1,3.75]);await use('R.conHit','Válv');await settle();const V={6:0,'-3':1,'-8':2};await clk('R.valv[0].h','Sube');await settle();ok((await S()).lvl===8,'válvula no desborda');
 for(const v of [-8,6,-3,6,-8,6,-3]){await clk(`R.valv[${V[v]}].h`,v>0?'Sube':'Baja');await settle();}ok((await S()).lvl===4,'nivel 4');await snap('niv');await exit();
 await walk([-11.5,3.5],[-11.5,0.95]);await use('R.floatHit','Bola');ok((await S()).gG,'cristal verde');await run(20);await snap('verde');
 await walk([-11.5,3.5],[-7.8,3.3],[-7.4,0],[-3.4,0],[-1.6,-1.5],[0,-1.6]);await run(20);await snap('hubv');
 await walk([1.6,-1.6],[2.6,0]);await use('R.lockEHit','Cerradura');await settle();await wheels('R.glyW','glyph',[1,3,0],[6,6,6]);await sl(700);await settle();ok((await S()).doorE,'puerta azul');await run(50);
 await walk([3.2,0],[7.6,0],[9.0,0]);await walk([9.0,-0.75],[13.45,-0.75],[13.45,-2.3]);await use('R.srcHit','Lente');ok((await S()).beam,'haz');
 for(const i of [0,1,2,4,5,6,3]){if(!(((await S()).mir^67)>>i&1))continue;const m=await ev(i=>{const g=G.R.mir[i].h.localToWorld(G.V(0,0,0));return[g.x,g.z]},i);const cx=m[0]>13?13.45:m[0]>11.5?11.95:m[0]>10?10.45:8.95,cz=m[1]<-1?-2.2:m[1]<0?-.75:.75;const h=await ev(()=>[G.P.x,G.P.z]);await walk([h[0],-0.75],[cx,-0.75],[cx,cz]);await use(`R.mir[${i}].h`,'Espejo');await settle();await walk([cx,-0.75]);}
 await settle();ok((await S()).dome,'dos dianas');await snap('esp');await walk([13.45,-0.75],[14.95,-0.75],[14.95,0.75],[14.95,2.6]);await run(20);await use('R.cryBHit','azul');ok((await S()).gB,'cristal azul');
 await walk([13.45,2.3],[12.2,2.75]);await use('R.notes.optica.h','Apuntes');await paper();await walk([11.95,2.3],[11.95,-0.75],[9,-0.75],[8.9,0],[3.4,0],[1.6,1.6],[-1.6,1.6],[-3.4,0],[-7.5,0],[-7.8,-3.4],[-11.5,-3.6]);
 await use('R.hidHit','Muro',[0,0.3,0]);await run(30);await snap('muro');await run(60);ok((await S()).hid,'muro disuelto');
 await walk([-11.5,-6.8],[-10.2,-8.0],[-9.7,-7.95]);await use('R.notes.cera.h','Carta que');await snap('cera');await paper();
 await walk([-10.4,-8.2],[-11.5,-7.9]);await use('R.stHit','Teatro',[0,-.3,1.2]);await settle();for(const [i,n] of (await S()).turn.map((v,i)=>[i,(12-v)%12]))for(let k=0;k<n;k++){await clk(`R.turn[${i}].h`,'Plato',[.12,.05,0]);await settle();}
 await run(10);await sl(1700);await settle();ok((await S()).stage,'sombra de barco');await snap('barco');await clk('R.wickHit','Mecha');ok((await S()).wick,'mecha');await exit();
 await walk([-11.5,-5.4],[-11.5,-3.5],[-7.8,-3.4],[-7.4,0],[-3.4,0],[-1.2,-1.6],[0,-2.0]);
 for(const [i,f] of [[0,3],[1,2],[2,1],[3,3],[4,2]]){if(M)await p.tap(`#fl button:nth-child(${f})`);else await p.keyboard.press('Digit'+f);await run(4);await use(`R.far[${i}].ht`,'Farol');await run(6);}
 await sl(900);ok((await S()).doorN,'cinco faroles');await run(90);await snap('grande');await walk([0,-5.7],[0,-9.6]);await use('R.plaqF','Placa');await paper();await use('R.dateHit','Mandos');await settle();
 await wheels('R.dateW','date',[2,7,5,6,4,6],[10,10,12,10,10,10]);await snap('fecha');await clk('R.dateBtnHit','Abrir');await sl(700);await settle();ok((await S()).open,'fecha');await run(90);
 await use('R.dawnHit','Amanecer');await run(90);await settle();ok((await S()).dawn,'amanecer');await run(30);await snap('alba');await walk([0,-7.6],[0,-3.2],[1.4,-1.2],[1.4,1.4],[0,3.0]);await ev(()=>{G.P.yaw=3.14;G.P.pitch=.2;G.tick(.1)});await snap('vuelta');
 await walk([0,5],[0,9.3],[-1.6,9.7]);await use('R.ladHit','Subir');for(let i=0;i<60;i++){await run(2);await sl(20)}await sl(1900);for(let i=0;i<200;i++){await run(2);await sl(25)}await snap('fin1');await sl(5000);for(let i=0;i<180;i++){await run(3);await sl(60)}await snap('fin2');ok((await S()).end,'FINAL');
}catch(e){console.error(String(e.stack).slice(0,700));process.exitCode=1}
if(errs.length){console.error(errs.join('\n'));process.exitCode=1}
await b.close();
