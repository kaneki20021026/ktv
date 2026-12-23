
            // V7 shares one canvas between effects. Firebase still owns event delivery.
            function createKtvVisuals(layer, owner, onOwnershipLost) {
                // All artwork uses a local origin. Rasterize reusable parts once at high resolution.
                let c;
                const ink='#261933', white='#fffdf5', gold='#ffcb36', rose='#ff3967';
                const {sin,cos,PI,abs}=Math, tau=PI*2;

                function at(x,y,s,angle,draw,sy=s){
                  c.save();
                  c.translate(x,y);
                  c.rotate(angle);
                  c.scale(s,sy);
                  draw();
                  c.restore();
                }

                function opacity(a,draw){
                  c.save();
                  c.globalAlpha*=Math.max(0,Math.min(1,a));
                  draw();
                  c.restore();
                }

                function gradient(x,y,x2,y2,...colors){
                  const g=c.createLinearGradient(x,y,x2,y2);
                  colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
                  return g;
                }

                function glow(x,y,r,color){
                  const g=c.createRadialGradient(x,y,0,x,y,r);
                  g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
                  ellipse(x,y,r,r,g);
                }

                function paint(shape,fill,line,width){
                  if(fill){c.fillStyle=fill;c.fill(shape)}
                  if(line){c.strokeStyle=line;c.lineWidth=width;c.stroke(shape)}
                }

                function path(d,fill,line,width=4){paint(new Path2D(d),fill,line,width)}

                function pen(d,line=ink,width=4){path(d,null,line,width)}

                function ellipse(x,y,a,b,fill,line,width=4,angle=0){
                  const p=new Path2D();
                  p.ellipse(x,y,a,b,angle,0,tau);
                  paint(p,fill,line,width);
                }

                function box(x,y,w,h,r,fill,line,width=4){
                  const p=new Path2D();
                  if (p.roundRect) p.roundRect(x,y,w,h,r);
                  else p.rect(x,y,w,h);
                  paint(p,fill,line,width);
                }

                function both(draw){for(const side of [-1,1])at(0,0,side,0,draw,1)}

                function shiny(x,y,r,color=white){
                  at(x,y,r/10,0,()=>path('M0 -14 Q1 -2 10 0 Q1 2 0 14 Q-1 2 -10 0 Q-1 -2 0 -14',color));
                }

                function label(text,size,x,y,fill,outline=ink,weight=950,face='Arial Black, PingFang TC, sans-serif'){
                  c.font=weight+' '+size+'px '+face;
                  c.textAlign='center';c.textBaseline='middle';
                  if(outline){c.strokeStyle=outline;c.lineWidth=size*.15;c.strokeText(text,x,y+size*.045);c.strokeText(text,x,y)}
                  c.fillStyle=fill;c.fillText(text,x,y);
                }
                const art={};

                function sprite(name,w,h,draw,density=2){
                  const canvas=document.createElement('canvas');
                  canvas.width=w*density;canvas.height=h*density;
                  const previous=c;
                  c=canvas.getContext('2d');
                  c.scale(density,density);
                  c.translate(w/2,h/2);
                  c.lineJoin=c.lineCap='round';
                  draw();
                  art[name]={canvas,w,h};
                  c=previous;
                }

                function stamp(name,x=0,y=0,scale=1,rotation=0,sy=scale){
                  const {canvas,w,h}=art[name];
                  at(x,y,scale,rotation,()=>c.drawImage(canvas,-w/2,-h/2,w,h),sy);
                }
                const heartShape='M0 83 C-12 77 -94 24 -94 -29 C-94 -82 -32 -101 0 -56 C32 -101 94 -82 94 -29 C94 24 12 77 0 83Z';
                for(const [name,top,mid,shadow] of [['heart','#ffacc7','#ff275a','#a80042'],['peach','#fff5bb','#ffad49','#f34527'],['lilac','#fff1ff','#ec8dff','#872ee1']]){
                  sprite(name,212,194,()=>{
                    path(heartShape,gradient(0,-82,0,78,top,mid,shadow),'#fff2ed',4);
                    path('M-88 -24 C-80 24 -26 57 0 65 Q73 21 89 -20 Q78 27 0 78 Q-77 27 -88 -24',shadow);
                    path('M-79 -23 C-91 -68 -31 -93 -9 -50 Q-52 -66 -79 -23',white);
                    ellipse(51,-53,22,9,'#ffffffbb',null,0,.48);
                    ellipse(-72,-9,5,8,'#fff9fb');
                    pen('M18 47 Q54 21 67 -1',top,5);
                    shiny(56,13,10);
                  });
                }
                sprite('wing',158,138,()=>{
                  path('M-63 45 Q-59 -5 -10 -13 Q36 -21 69 -59 Q80 -19 37 5 Q52 6 61 -1 Q59 27 24 31 L39 34 Q19 63 -26 53Z',gradient(0,-30,20,60,white,'#ffe8f5','#f7a6cf'),'#ad275b',5);
                  pen('M-32 28 Q-20 9 5 10 M-14 36 Q-1 24 17 24','#fcafc8',4);
                });
                sprite('lips',242,150,()=>{
                  const d='M-112 -18 C-63 -17 -46 -84 0 -45 C46 -84 63 -17 112 -18 C76 -1 64 60 0 60 C-64 60 -76 -1 -112 -18Z';
                  path(d,gradient(0,-60,0,65,'#ff9caa','#ff2455','#cd003d','#ff4c71','#a90036'),'#880035',5);
                  path('M-105 -16 C-58 -2 -30 -25 0 -14 C30 -25 58 -2 105 -16 Q27 17 0 15 Q-27 17 -105 -16','#780028');
                  path('M-49 -10 Q0 -4 49 -10 Q0 15 -49 -10','#fff6ee');
                  pen('M-58 -34 Q-36 -54 -18 -42 M-32 28 Q-15 38 12 34','#ffb2c5',7);
                  ellipse(26,31,6,3,white);shiny(62,-30,9);
                });
                sprite('egg',164,192,()=>{
                  path('M0 -88 C-43 -88 -74 -12 -68 26 C-58 112 58 112 68 26 C74 -12 43 -88 0 -88Z',gradient(-58,-40,61,49,'#fff8dd','#fffdf8','#ffddab','#d88c61'),'#793e35',5);
                  ellipse(-29,-35,11,24,white,null,0,.51);
                  for(let i=0;i<14;i++)ellipse(44*cos(4*i),55*sin(6*i),1+i%3,2,'#c9723b49');
                });
                sprite('yolk',154,140,()=>{
                  ellipse(0,4,69,60,'#cc5107ad');
                  ellipse(0,-1,66,59,gradient(-25,-50,21,58,'#fff481','#ffcb00','#ff7600','#df4200'),'#f68108',4);
                  pen('M-46 -13 Q-38 -39 -9 -40','#fffece',12);
                  ellipse(8,-41,6,4,white);
                  pen('M17 45 Q41 39 50 16','#ffb711',6);
                });
                sprite('fried',228,206,()=>{
                  path('M-104 -22 C-100 -63 -65 -47 -44 -79 C-17 -112 18 -65 42 -66 C91 -69 66 -33 91 -10 C128 37 72 49 49 70 Q23 105 -20 79 C-58 55 -101 72 -91 24Z','#fffbdd','#c48140',6);
                  stamp('yolk',-4,-2,.85);
                });
                const fur='#ffac42', cream='#fff4d8', brown='#653428';
                sprite('cat',296,260,()=>{
                  const head='M-121 -23 Q-143 -126 -111 -117 Q-72 -107 -43 -78 Q0 -88 43 -78 Q72 -107 111 -117 Q143 -126 121 -23 C175 76 95 115 0 115 C-95 115 -175 76 -121 -23Z';
                  path(head,gradient(0,-90,0,116,'#ffc865',fur,'#f58536'),brown,6);
                  both(()=>{
                    path('M69 -68 Q108 -108 112 -90 L106 -44Z','#ff8684');
                    pen('M120 -9 l-25 11 M126 14 L100 20','#d56a23',10);
                  });
                  for(let x=-1;x<=1;x++)ellipse(x*24,-62,7,x?14:22,'#e0782a',null,0,-x*.22);
                  path('M-123 53 C-107 14 -44 43 -23 8 Q0 -17 23 8 C44 43 107 14 123 53 C106 131 -106 131 -123 53',cream);
                  both(()=>{
                    ellipse(84,43,22,11,'#ff9290');
                    pen('M101 46 L139 40 M100 58 L139 66',brown,4);
                  });
                });
                sprite('paw',116,160,()=>{
                  box(-40,-56,80,80,32,fur);
                  path('M-43 -8 Q-60 -50 -33 -58 Q-19 -80 0 -68 Q20 -79 33 -58 Q60 -49 43 -8 Q30 28 0 23 Q-30 28 -43 -8Z',cream,brown,5);
                  for(let i=-1;i<=1;i++)ellipse(i*25,-40+abs(i)*8,9,12,'#ff9493');
                  path('M-23 -7 Q0 -45 23 -7 Q31 11 0 6 Q-31 11 -23 -7','#ff8889');
                });

                function catFace(blink=0,wink=0,sing=0){
                  stamp('cat');
                  for(let side of [-1,1]){
                    const x=side*57;
                    if(blink||side===1&&wink)pen('M'+(x-21)+' 14 q21 -28 42 0',brown,8);
                    else{
                      ellipse(x,6,20,26,ink);
                      ellipse(x-6,-4,7,9,white);ellipse(x+8,13,4,4,white);
                      ellipse(x,24,9,3,'#aa7159');
                    }
                  }
                  if(sing){
                    ellipse(0,55,22,24,ink);
                    ellipse(0,67,15,9,'#ff7985');
                  }
                  pen('M-23 35 Q-15 52 0 33 Q15 52 23 35',brown,5);
                  path('M-11 22 Q0 16 11 22 Q0 42 -11 22',brown);
                }
                sprite('crow',280,190,()=>{
                  path('M-68 -3 L-132 -38 L-122 -8 L-102 2 L-128 4 L-108 23 L-77 29 Q-39 87 47 47 Q119 20 90 -45 Q64 -98 9 -52 Q-22 -42 -68 -3Z',gradient(0,-58,20,69,'#525277','#22213c','#111125'),'#100e23',6);
                  path('M1 33 Q40 30 72 2 Q58 45 9 49','#4b4567');
                  pen('M37 -58 Q19 -84 4 -73 M42 -57 Q37 -84 23 -86','#17152c',6);
                  ellipse(55,-30,25,24,white,ink,4);
                  ellipse(65,-24,5,7,ink);
                  path('M27 -42 Q46 -70 79 -42 L80 -31 L28 -34Z','#39364f',ink);
                  pen('M25 -34 L82 -30',ink,5);
                  path('M85 -29 Q120 -31 136 -2 L86 -8Z',gold,ink,5);
                  pen('M-21 56 l-17 16 -17 -2 M-37 72 l-13 8 M6 54 l-9 19 -14 5 M-3 73 l-5 10','#ed9735',5);
                });
                sprite('birdWing',169,165,()=>{
                  path('M72 62 Q35 77 -26 40 Q-79 10 -76 -64 Q-63 -43 -48 -39 L-53 -73 Q-20 -36 -10 -41 L-11 -64 Q39 -42 69 24Z',gradient(-45,-50,35,60,'#202038','#454566','#716993'),'#141327',6);
                  pen('M-48 -39 Q-37 0 -10 7 M-10 -41 Q-7 -21 14 -10','#24223c',5);
                });
                sprite('duck',200,192,()=>{
                  ellipse(0,9,89,78,gradient(0,-37,0,77,'#ffec67','#ffc900','#ff9f00'),ink,6);
                  path('M-80 -36 L-94 -64 Q-16 -115 84 -66 L77 -34Z','#454279',ink,6);
                  path('M-79 -38 Q-3 -61 80 -41 L78 -26 Q-4 -40 -79 -25Z','#161630',ink);
                  path('M-21 -75 L0 -81 L21 -75 Q23 -51 0 -45 Q-23 -51 -21 -75',gold,ink);
                  shiny(0,-64,9);
                  both(()=>{
                    path('M4 -9 L78 -14 Q80 35 48 36 Q12 41 4 -9Z','#181428',ink,6);
                    pen('M45 -6 l-17 23 M59 -5 l-14 19','#6b7199',6);
                  });
                  pen('M-15 -4 L16 -4',ink,8);
                  path('M-43 46 Q-31 31 0 32 Q31 31 43 46 Q58 62 0 65 Q-58 62 -43 46Z','#ff8035','#883120',4);
                  pen('M-25 49 Q0 54 25 49','#97341c',4);
                });

                function icon(i){
                  switch(i){
                    case 0:festivalIcon();break;
                    case 1:stamp('heart',-7,4,.91,-.21);shiny(77,-60,17,gold);shiny(-87,39,10);break;
                    case 2:stamp('lips',0,9,.86,-.24);stamp('heart',51,-59,.25,.25);break;
                    case 3:stamp('fried',0,3,.89,-.4);break;
                    case 4:at(0,2,.68,-.08,()=>catFace(false,true));break;
                    case 5:micIcon();break;
                    case 6:stamp('crow',0,21,.74);stamp('birdWing',-43,-10,.52,.12);break;
                    case 7:stamp('duck',0,1,.97,-.1);break;
                  }
                }

                const unit=x=>Math.max(0,Math.min(1,x));
                const range=(t,a,b)=>unit((t-a)/(b-a));
                const ease=u=>1-(1-unit(u))**3;

                function smooth(u){u=unit(u);return u*u*(3-2*u)}

                function pop(u){u=unit(u)-1;return 1+3.5*u**3+2.5*u*u}

                function noise(i){const n=sin(i*427.451+56.47)*17584;return n-Math.floor(n)}
                const heartColors=['heart','peach','heart','lilac'];

                function rays(x,y,t,count,dist,color){
                  if(t<0||t>1)return;
                  opacity(1-t,()=>{
                    for(let i=0;i<count;i++){
                      const a=tau*i/count,r=dist*(.46+noise(i)*.54);
                      at(x,y,1,a,()=>path('M'+(r*ease(t))+' 0 l'+(30*(1-t))+' -5 L'+(r*ease(t)+r*.32)+' 0 l-20 4Z',color));
                    }
                  });
                }

                function glitter(x,y,r,t,n=18){
                  for(let j=0;j<n;j++){
                    const a=tau*j/n+t*.17, rr=r*(.53+.61*noise(j));
                    const size=12*Math.max(0,sin(j*27+t*8))**2;
                    if(size>.5)shiny(x+rr*cos(a),y+rr*.76*sin(a),size,j%3?white:gold);
                  }
                }

                function hearts(t){
                  const burst=range(t,2.18,3);
                  const pulse=1+.115*Math.max(0,sin((t-.62)*11))**4;
                  const size=pop(range(t,.47,1))*pulse*(1-smooth(burst*3));
                  glow(480,244,320,'#ff2f7388');
                  for(let i=0;i<34;i++){
                    const u=range(t,i%17*.033,.7+i%17*.033);
                    const a=tau*i/34,side=i<17?1:-1;
                    const x=16*sin(a)**3,y=-(13*cos(a)-5*cos(2*a)-2*cos(3*a)-cos(4*a));
                    const k=12*pulse*pop(u)+12*ease(burst)*noise(i+1);
                    const px=480+x*k+side*(1-u)*430,py=214+y*k+350*(1-u)**2-120*sin(u*PI)+230*burst**2;
                    stamp(heartColors[i%4],px,py,(.13+.095*noise(i))*ease(u)*(1-burst),sin(a+t*3)*.4+burst*i);
                  }
                  if(size>0){
                    stamp('heart',480,238,size*1.26,sin(t*4)*.09);
                    glitter(480,239,220,t,27);
                  }
                  rays(480,236,(t-2.18)/.6,28,350,'#ffecae');
                  if(burst>0)for(let i=0;i<25;i++){
                    const a=i*2.4,r=ease(burst)*(90+noise(i)*320);
                    stamp(heartColors[i%4],480+cos(a)*r,236+sin(a)*r+170*burst**2,.28*(1-burst),a*burst);
                  }
                }

                function kiss(t){
                  const approach=range(t,0,1.22),hit=range(t,1.22,1.48),exit=range(t,2.35,3);
                  const x=480-610*(1-ease(approach))+640*exit**2;
                  const y=245+sin(approach*tau)*103-220*exit**2+10*sin(10*t);
                  for(let j=0;j<16;j++){
                    const u=(t-.057*j)/1.22;
                    if(u<0||u>1)continue;
                    stamp(heartColors[j%4],480-610*(1-ease(u)),245+sin(u*tau)*103+sin(j*13)*36,.13*(1-u),j*.5);
                  }
                  const scale=.53+.41*approach+.46*pop(hit)-.6*exit;
                  at(x,y,scale,.29*cos(t*4)-.12,()=>{
                    both(()=>stamp('wing',137,-26,1.03,sin(t*18)*.38-.12));
                    stamp('lips',0,0,1-.4*sin(PI*hit),0,1+.25*sin(PI*hit));
                  });
                  if(t>1.23){
                    const u=range(t,1.23,2.95);
                    rays(480,236,u*2.8,26,350,'#ffb2db');
                    opacity(1-exit,()=>{
                      for(let j=0;j<8;j++){
                        const a=j*tau/8-.35;
                        stamp('heart',480+cos(a)*(200+160*ease(u)),240+sin(a)*(130+88*ease(u)),(.19+.1*sin(j+1))*pop(hit),a*.4);
                      }
                      at(488,102-42*exit,pop(hit),-.13,()=>{
                        c.transform(1,0,-.21,1,0,0);
                        label('Mwah!',79,0,0,'#ff517b',white,950,'Georgia,serif');
                      });
                      glitter(x,y,292,t);
                    });
                  }
                }
                // One continuous contour keeps the translucent white and the flowing drips joined.

                function eggWhite(age,seed){
                  const liquid=new Path2D();
                  liquid.moveTo(-144,51);
                  liquid.bezierCurveTo(-160,51,-190,40,-186,10);
                  liquid.bezierCurveTo(-183,-18,-153,-18,-144,-41);
                  liquid.bezierCurveTo(-134,-68,-156,-93,-117,-109);
                  liquid.bezierCurveTo(-84,-122,-77,-96,-42,-103);
                  liquid.bezierCurveTo(-17,-108,-17,-135,18,-133);
                  liquid.bezierCurveTo(57,-131,46,-92,89,-87);
                  liquid.bezierCurveTo(126,-83,136,-101,156,-81);
                  liquid.bezierCurveTo(178,-59,154,-41,176,-22);
                  liquid.bezierCurveTo(206,5,189,50,144,51);
                  const highlights=[];
                  let start=51;
                  const edges=[144,96,25,-21,-90,-144];
                  for(let j=0;j<edges.length-1;j++){
                    const x=(edges[j]+edges[j+1])/2+7*(noise(seed+j)-.5);
                    const end=51+56*sin((j+1)*PI/5);
                    const flow=smooth(range(age,.07+.32*noise(j+seed),1.91+.41*noise(j+seed+3)));
                    const length=(j%2?98+48*noise(j+seed):12+57*noise(j*7+seed))*flow;
                    const width=9+6*noise(j*11+seed);
                    const y=Math.max(start,end)+11+length;
                    const neck=width*(1-.55*flow);
                    const stem=y-width;
                    liquid.bezierCurveTo(x+neck,start,x+neck,stem-length*.34,x+width,stem);
                    liquid.bezierCurveTo(x+width,stem+width*1.34,x-width,stem+width*1.34,x-width,stem);
                    liquid.bezierCurveTo(x-neck,stem-length*.34,x-neck,end,edges[j+1],end);
                    if(length>16)highlights.push([x-3,stem+2,unit((length-16)/16)]);
                    start=end;
                  }
                  liquid.closePath();
                  paint(liquid,gradient(0,-123,0,241,'#fffdf1f2','#fff6dce8','#fff5d5d8'),'#ffc677b8',3);
                  pen('M-126 -68 C-127 -89 -115 -102 -91 -97 M-19 -107 Q9 -136 30 -109 M130 -73 Q144 -79 150 -66',white,7);
                  for(const [x,y,a] of highlights)opacity(a,()=>ellipse(x,y,2.8,5,white));
                }

                function eggThrow(t,seed=0){
                  const side=seed%2<1?1:-1;
                  if(t<.61){
                    const u=t/.61;
                    for(let j=5;j>=0;j--){
                      const f=Math.max(0,u-j*.037);
                      opacity((j===0?1:(6-j)*.038)*smooth(f*4),()=>{
                        stamp('egg',480-side*280*(1-f),610-720*f+322*f*f,.25+1.1*f**3,side*f*7.4);
                      });
                    }
                    return;
                  }
                  const age=t-.61;
                  const settle=pop(age/.26);
                  const slide=range(t,2.28,3)**2;
                  opacity(1-slide,()=>{
                    at(480,214+slide*420,.48+.52*settle,.18*(noise(seed)-.5),()=>{
                      eggWhite(age,seed);
                      const h=age*age*9;
                      stamp('yolk',4,h,1+.18*sin(age*21)*Math.exp(-age*4),0,1+h/180);
                    },.65+.35*settle);
                  });
                  for(let i=0;i<32;i++){
                    const a=i*2.4+seed,u=ease(age*2.4),r=u*(158+185*noise(i+seed));
                    const x=480+cos(a)*r*1.16,y=220+sin(a)*r*.75+age**2*110*noise(i+2);
                    if(y<560)ellipse(x,y,4+noise(i)*5,6+noise(i)*10,i%5?'#fff9e6ee':'#ffbc07',null,0,a-PI/2+age*1.2);
                  }
                  if(age<1.2)for(let i=0;i<8;i++){
                    const direction=i%2?1:-1;
                    at(480+direction*age*(190+noise(i+seed)*520),215-age*(130+noise(i+1)*500)+850*age*age,.6+noise(i),i+age*9,()=>{
                      path('M-19 -11 Q-18 -15 -13 -11 Q-6 -5 1 -11 Q5 -14 10 -8 Q12 -5 17 -7 Q23 -9 20 -3 Q4 25 -19 -7 Q-21 -9 -19 -11Z','#ffe7c4','#ba754b',2);
                    });
                  }
                }

                function cat(t){
                  const peek=ease(t/.47),jump=pop(range(t,.61,1.03)),exit=range(t,2.42,3)**2;
                  const y=676-159*peek-211*jump+370*exit;
                  const x=480+21*sin(4*t),tilt=.14*sin(5*t);
                  const wink=t>1.3&&t<1.97;
                  at(x,y,1.16,tilt,()=>{
                    path('M-94 78 Q-130 172 -102 271 H105 Q130 172 94 78Z',fur,brown,6);
                    ellipse(0,205,85,101,cream);
                    box(-88,100,176,27,12,rose,brown);
                    ellipse(0,135,23,22,gold,brown,4);
                    pen('M-16 136 h32 M0 136 v17',brown,4);
                    catFace(abs(t-.49)<.055||abs(t-2.22)<.06,wink,t>1&&sin(t*12)>.2);
                  });
                  for(let side of [-1,1]){
                    const wave=sin(t*17+side);
                    const raise=smooth(range(t,.82,1.13))*(1-exit);
                    const px=x+side*(115+raise*55),py=600-76*peek-raise*(185+32*wave)+exit*160;
                    const angle=side*(.12+raise*(.27+wave*.3));
                    const arm=new Path2D();
                    arm.moveTo(x+side*82,y+186);
                    arm.quadraticCurveTo(px-37*sin(angle),py+120,px-16*sin(angle),py+16*cos(angle));
                    paint(arm,null,brown,91);
                    paint(arm,null,fur,80);
                    stamp('paw',px,py,1.05,angle);
                  }
                  if(wink)shiny(x+76,y+8,34*sin((t-1.3)/.67*PI),gold);
                  for(let i=0;i<8;i++){
                    const u=range(t,.78+i*.17,1.85+i*.17);
                    if(u<=0||u>=1)continue;
                    const side=i%2?1:-1;
                    at(480+side*(210+130*u+sin(u*7)*26),377-u*355,sin(PI*u),.25*side,()=>{
                      if(i%3===0)stamp('heart',0,0,.38);
                      else label(i%2?'♪':'♫',72,0,0,i%3===1?'#60ecff':gold);
                    });
                  }
                  if(t>.8)glitter(x,y,250,t);
                }
                // Pivot at the grille so the handle can recoil independently of the first contact.
                // The palm, four curling fingertips and thumb surround the barrel in separate layers.
                const fingerEdge='#e99159',handOutline='#5a3540';

                function lerp(a,b,t){return a+(b-a)*t}
                const digits=[
                  {knuckle:[76,211],pad:[87,239],tip:[61,164],radius:7.6},
                  {knuckle:[90,199],pad:[102,232],tip:[80,140],radius:8.5},
                  {knuckle:[108,193],pad:[120,227],tip:[106,131],radius:8.7},
                  {knuckle:[126,190],pad:[137,219],tip:[133,144],radius:8.4}
                ];

                function fingerPose(finger,i,unfold){
                  const u=range(unfold,.04*(3-i),.86+.046*(3-i));
                  const lift=smooth(range(u,.31,.94));
                  const roll=smooth(range(u,0,.43));
                  const [kx,ky]=finger.knuckle;
                  return {x:kx,y:ky,tx:lerp(kx,finger.tip[0],lift),ty:lerp(ky,finger.tip[1],lift),
                    px:lerp(finger.pad[0],kx,roll),py:lerp(finger.pad[1],ky,roll),
                    fold:1-roll,r:lerp(finger.radius,7.4,roll)};
                }

                function openPalm(unfold,thumb){
                  const u=smooth(unfold);
                  const shape=new Path2D();
                  shape.moveTo(69,213);
                  shape.bezierCurveTo(79,187,113,178,130,183);
                  const tx=141+34*thumb,ty=204-2*thumb;
                  shape.bezierCurveTo(136,186,135,197,139,201);
                  shape.bezierCurveTo(140,203+4*thumb,140+23*thumb,204,tx,ty);
                  shape.bezierCurveTo(tx+12,ty-2,tx+14,ty+18,tx+1,ty+20);
                  shape.bezierCurveTo(142+14*thumb,229-3*thumb,139,243-12*u,125,251-12*u);
                  shape.bezierCurveTo(100,263-12*u,82,253-9*u,69,213);
                  const fingers=digits.map((finger,i)=>fingerPose(finger,i,unfold));
                  const axes=fingers.map(f=>{
                    const axis=new Path2D();
                    axis.moveTo(f.x+4,f.y+9);
                    axis.lineTo(f.x,f.y);
                    axis.lineTo(f.tx,f.ty);
                    return axis;
                  });
                  const skin=gradient(100,170,108,254,'#ffdaa5','#ffd398',lerpColor(u));
                  // Draw all outer strokes before the fill to keep the webbing continuous.
                  paint(shape,skin,handOutline,2.5);
                  axes.forEach((axis,i)=>paint(axis,null,handOutline,fingers[i].r*2+2.5));
                  axes.forEach((axis,i)=>paint(axis,null,skin,fingers[i].r*2));
                  paint(shape,skin);
                  if(thumb<1)opacity(1-thumb,()=>{
                    const base=233-12*u;
                    at(133+8*u+13*thumb,base,1,-.56,()=>{
                      box(-18,-8,37,15,7,'#ffda9f',fingerEdge,1.3);
                    });
                  });
                  if(thumb>0)opacity(thumb,()=>pen('M'+(tx-3)+' '+(ty+4)+' q6 -1 8 1','#ffedc5',2));
                  if(u>.62)opacity(range(u,.62,1),()=>{
                    for(const f of fingers)pen('M'+(f.tx-3)+' '+f.ty+' q0 -3 3 -3','#ffedc6',1.7);
                  });
                  return fingers;
                }

                function lerpColor(u){
                  return 'rgb(255,'+Math.round(168+38*u)+','+Math.round(110+32*u)+')';
                }

                function grasp(fingers){
                  for(const f of fingers){
                    if(f.fold<=0)continue;
                    const pad=new Path2D();
                    pad.moveTo(f.x,f.y);
                    pad.quadraticCurveTo((f.x+f.px)/2+1,(f.y+f.py)/2-1,f.px,f.py);
                    const width=2*f.r;
                    opacity(unit(f.fold*5),()=>{
                      paint(pad,null,fingerEdge,width+2.2);
                      paint(pad,null,gradient(f.x-7,f.y+4,f.x+11,f.y-3,'#ffbf83','#ffdaa5','#ffd199'),width);
                      pen('M'+(f.x-3)+' '+f.y+' q0 -3 3 -3','#ffebc4',1.6);
                    });
                  }
                }
                // Draw the mic from its grille centre. A positive angle lowers the right end.
                sprite('stageMic',176,64,()=>{
                  c.translate(52,0);
                  box(-137,-10,12,20,2,'#30303b','#222130',1.8);
                  path('M-131 -12 Q-134 -12 -134 -9 V9 Q-134 12 -131 12 L-18 16 V-16Z',
                    gradient(0,-16,0,15,'#62616a','#46454d','#373640'),'#242331',1.7);
                  pen('M-128 -8 L-36 -11','#777580',1.3);
                  ellipse(0,0,26,26,gradient(-10,-23,10,26,'#d5d4d6','#b0afb4','#898893'),'#333342',1.9);
                  c.save();
                  c.beginPath();c.arc(0,0,25,0,tau);c.clip();
                  for(let n=-50;n<51;n+=4){
                    pen('M'+n+' -27 l44 54 M'+n+' -27 l-44 54','#3c39441e',.85);
                  }
                  c.restore();
                  box(-29,-18,9,36,2,'#cbcacf','#595964',1.2);
                  box(-5,-27,9,54,2.4,gradient(0,-27,0,27,'#f2f2f5','#d5d4d7','#c5c3cc'),'#878693',1);
                  pen('M-1 -23 v33','#ffffffa8',1.2);
                },3);

                function micIcon(){
                  at(-6,2,1.16,-.47,()=>stamp('stageMic',0,0));
                  shiny(-34,-56,15,gold);
                }

                function releaseLines(t){
                  const u=range(t,1.64,1.87);
                  if(!u||u===1)return;
                  opacity(sin(u*PI),()=>{
                    for(let i=-1;i<=1;i++){
                      const y=249+5*u+abs(i)*3;
                      const stroke='M'+(456+21*i)+' '+y+' v'+((25-abs(i)*9)*ease(u*1.9));
                      pen(stroke,'#30273e77',9);
                      pen(stroke,'#fffbeb',5.6);
                    }
                  });
                }

                function micDrop(t){
                  const intro=pop(range(t,0,.39));
                  const open=range(t,.57,.99);
                  const thumb=smooth(range(t,.99,1.29));
                  const age=t-1.84;
                  const descent=range(t,1.18,1.84);
                  const float=8*sin(t*5)*(1-smooth(open));
                  const zoom=1.88;
                  const cx=454;
                  const cy=174+44*(1-smooth(open))+float;
                  const withdraw=smooth(range(t,1.74,1.91));
                  const bottom=440;
                  const restingY=bottom-26*zoom;
                  const fall=descent**1.4;
                  const bounce=age>0?abs(sin(age*11.5))*Math.exp(-age*5.7):0;
                  const roll=age>0?ease(age/.83):0;
                  const exit=range(t,2.63,3)**2;
                  const tilt=age<=0?lerp(-.36,.26,smooth(fall)):Math.max(-.087-.21*bounce,-.087+.347*cos(11*age)*Math.exp(-4.4*age));
                  const headX=cx+zoom*(68+5*fall)+37*roll+76*exit;
                  const headY=lerp(cy-9*zoom,restingY,fall)-89*bounce+250*exit;
                  opacity(smooth(t/.41)*(1-exit),()=>ellipse(489,bottom,159,10,'#160c2157'));
                  if(age>=0)impact(age);
                  // Scale the hand and microphone together while they are in contact.
                  at(cx,cy+130*(1-intro),intro,0,()=>{
                    let fingers;
                    function hand(draw){
                      at(0,-330*withdraw-14*thumb,zoom,0,()=>{
                        c.translate(-110,-200);
                        draw();
                      });
                    }
                    if(withdraw<1)hand(()=>{fingers=openPalm(open,thumb)});
                    stamp('stageMic',headX-cx-52*zoom*cos(tilt),headY-cy-52*zoom*sin(tilt),zoom,tilt);
                    if(open<1)hand(()=>grasp(fingers));
                  });
                  releaseLines(t);
                }

                function wordmark(text,x,y,size,fill){
                  c.font='900 '+size+'px "Arial Black", Arial, sans-serif';
                  c.textAlign='center';c.textBaseline='middle';
                  const w=c.measureText(text).width;
                  c.save();
                  c.translate(x,y);
                  c.scale((text==='MIC'?197:349)/Math.max(1,w),1);
                  for(const [col,stroke,offset] of [[white,24,6],[ink,17,6],[ink,15,0]]){
                    c.strokeStyle=col;c.lineWidth=stroke;
                    c.strokeText(text,0,offset);
                  }
                  c.fillStyle=fill;c.fillText(text,0,0);
                  c.restore();
                }
                sprite('dropType',548,304,()=>{
                  c.transform(1,0,-.16,1,0,0);
                  path('M-202 -46 l64 17 -30 -54 86 58 -30 20 -69 -13 27 -6Z',gold,ink,5);
                  path('M91 -18 l103 -96 -14 53 51 -14 -94 71 13 -29Z',gold,ink,5);
                  wordmark('MIC',-25,-61,107,white);
                  wordmark('DROP',0,46,126,gradient(0,0,0,94,'#fffca5','#ffda34','#ff9f19'));
                });

                function impact(age){
                  const u=range(age,0,.56);
                  if(u<1){
                    opacity(1-u,()=>{
                      for(let j=0;j<2;j++){
                        const ring=ease(range(age,.06*j,.46+.1*j));
                        ellipse(553,437,(j?306:234)*ring,(j?35:24)*ring,null,j?gold:white,9*(1-u));
                      }
                      for(let i=0;i<14;i++){
                        const angle=-.1-2.9*i/13;
                        const distance=(130+noise(i)*167)*ease(u);
                        at(594+cos(angle)*distance,424+sin(angle)*distance*.64+u*u*54,1,angle,()=>{
                          path('M-46 0 L19 -6 L43 0 L19 6Z',i%2?white:gold,ink,2);
                        });
                      }
                    });
                  }
                  const scale=pop(range(age,.05,.37))*(1-smooth(range(age,1,1.37)));
                  if(scale>0){
                    at(455+8*sin(age*47)*Math.exp(-4*age),186-20*age,scale,-.13,()=>{
                      stamp('dropType');
                      glitter(0,0,244,age,15);
                    });
                  }
                }
                // Three aerial bursts. Pre-render the foil fronts and backs so flips catch the light.
                const foil=[
                  ['#fff7ad','#ffca28','#ed7821'],
                  ['#fff3f7','#ff588c','#cf2359'],
                  ['#eaffff','#4ee4fa','#2d8ce8'],
                  ['#fff2ff','#d59aff','#9153fb'],
                  ['#f2fff6','#65f5b9','#16b785'],
                  ['#ffffff','#fff9ec','#ffcfac']
                ];
                sprite('glint',96,96,()=>{
                  glow(0,0,47,'#ffbc40a0');
                  shiny(0,0,25,'#fff5c6');
                  shiny(0,0,16,white);
                });
                sprite('star',72,72,()=>{
                  const star=new Path2D();
                  for(let i=0;i<10;i++){
                    const a=i*PI/5-PI/2,r=i%2?16:32;
                    star.lineTo(cos(a)*r,sin(a)*r);
                  }
                  star.closePath();
                  paint(star,gradient(-9,-27,12,26,'#fffedb','#ffe95d','#ffab00','#ff794b'),'#fff4bc',3);
                  path('M0 -30 L0 0 L-15 -5 L-9 -12 M0 0 L28 -9 L13 6 M0 0 L0 16 L-18 25','#fff8ae');
                  path('M0 0 L18 24 L13 5 M-16 -5 L-29 -9 L-13 7','#ed8516');
                });
                foil.forEach(([shine,base,shade],idx)=>{
                  sprite('foil'+idx,20,32,()=>{
                    path('M-8 -15 Q-6 1 -9 14 L6 15 Q10 0 7 -14Z',gradient(0,-15,0,15,shade,base,shine,base,base));
                  },1.5);
                });

                function festivalIcon(){
                  pen('M-80 83 Q-52 39 -59 -31 M-63 87 Q-27 17 75 -2','#ff599c',10);
                  pen('M-73 86 Q-7 58 70 57 M-74 63 Q-12 21 -6 -54','#52efdb',8);
                  stamp('star',8,-18,1.52,.24);
                  stamp('star',72,44,.59,-.22);
                  stamp('glint',73,-62,.64);
                  stamp('foil3',-79,-42,1.1,.56);
                  stamp('foil1',-42,-80,.87,-.42);
                  stamp('foil2',43,-85,.77,.37);
                  stamp('foil0',-90,11,.92,-.6);
                  stamp('foil3',-2,81,.82,.6);
                }

                function buildFestival(seed){
                  const launches=[
                    {from:36,x:228,y:181,start:0,time:.39,colors:[0,1,3,5]},
                    {from:924,x:731,y:157,start:.09,time:.54,colors:[0,2,4,5]},
                    {from:466,x:480,y:117,start:.31,time:.87,colors:[0,1,2,3,4,5]}
                  ];
                  let n=seed;
                  const random=()=>noise(++n);
                  launches.forEach((shell,i)=>{
                    const center=i===2;
                    const count=center?112:70;
                    shell.x+=42*(random()-.5);
                    shell.y+=36*(random()-.5);
                    shell.pieces=[];
                    for(let j=0;j<count;j++){
                      const a=tau*(j+random())/count;
                      const speed=(center?1.16:1)*(158+random()*567);
                      const star=j%12===0;
                      shell.pieces.push({
                        vx:cos(a)*speed,vy:sin(a)*speed*.87-103,
                        phase:random()*tau,spin:(random()-.5)*15,roll:5+random()*10,
                        sprite:star?'star':'foil'+shell.colors[j%shell.colors.length],
                        scale:(star ? .255 : .49)*(.68+random()*1.01),star,
                        drift:15+random()*41,fall:143+random()*155
                      });
                    }
                    shell.ribbons=Array.from({length:center?8:5},(_,j)=>{
                      const a=tau*(j+.2+random()*.34)/(center?8:5);
                      return {vx:cos(a)*(center?800:650),vy:sin(a)*445-122,
                        phase:random()*tau,colors:foil[shell.colors[j%shell.colors.length]]};
                    });
                  });
                  return launches;
                }

                function comet(shell,t){
                  const u=range(t,shell.start,shell.time);
                  if(u===0||t>shell.time+.24)return;
                  const position=v=>[shell.from+(shell.x-shell.from)*v+27*sin(v*tau),560+(shell.y-560)*(1-(1-v)**1.55)];
                  const fade=1-range(t,shell.time,shell.time+.24);
                  for(let j=0;j<26;j++){
                    const f=u-.018*j;
                    if(f<0)break;
                    const [x,y]=position(f);
                    const r=(1-j/26)*fade;
                    const spread=j*.89;
                    stamp('glint',x,y,.32*r);
                    stamp('foil'+shell.colors[j%shell.colors.length],x+spread*sin(24*j),y+spread*cos(8*j),r*.36,j+t*7);
                  }
                  const [x,y]=position(u);
                  glow(x,y,58*fade,'#ffc543c9');
                  stamp('star',x,y,.62*fade,u*4);
                }

                function streamer(ribbon,age){
                  const {vx,vy,phase,colors}=ribbon;
                  const fade=1-range(age,.83,1.64);
                  if(fade<=0)return;
                  const travel=(1-Math.exp(-2.25*age))/2.25;
                  const length=unit(age*5);
                  const start=travel*(1-.54*length);
                  const curl=phase+age*6;
                  const slope=Math.atan2(vy,vx);
                  const dx=cos(slope),dy=sin(slope);
                  const turns=16+4*cos(phase);
                  const ribbonFront=new Path2D(),ribbonBack=new Path2D(),sheen=new Path2D();
                  let prevX,prevY,prevW;
                  for(let j=0;j<=42;j++){
                    const u=j/42,v=start+(travel-start)*u;
                    const angle=curl+u*turns;
                    const radius=(7+7*u)*length;
                    const coil=radius*sin(angle);
                    const depth=radius*cos(angle)*.32;
                    const x=v*vx+dx*depth-dy*coil+age*17*sin(phase+age*3);
                    const y=v*vy+dy*depth+dx*coil+age*age*(185+u*38)+27*sin(u*PI)*length;
                    const w=fade*(1.1+4.1*abs(cos(angle+.68)));
                    if(j){
                      const p=cos(angle+.68)>0?ribbonFront:ribbonBack;
                      p.moveTo(prevX-dy*prevW,prevY+dx*prevW);
                      p.lineTo(x-dy*w,y+dx*w);
                      p.lineTo(x+dy*w,y-dx*w);
                      p.lineTo(prevX+dy*prevW,prevY-dx*prevW);
                      p.closePath();
                      if(cos(angle+.68)>.69){
                        sheen.moveTo(prevX+dy*prevW*.65,prevY-dx*prevW*.65);
                        sheen.lineTo(x+dy*w*.65,y-dx*w*.65);
                      }
                    }
                    prevX=x;prevY=y;prevW=w;
                  }
                  paint(ribbonBack,colors[2],colors[2],.75*fade);
                  paint(ribbonFront,colors[1],colors[1],.75*fade);
                  paint(sheen,null,colors[0],2*fade);
                }

                function confetti(t,launches,size=1){
                  for(const shell of launches){
                    comet(shell,t);
                    const age=t-shell.time;
                    if(age<0)continue;
                    c.save();
                    c.translate(shell.x,shell.y);
                    c.scale(size,size);
                    if(age<.39){
                      const f=age/.39;
                      opacity(1-f,()=>{
                        glow(0,0,137,'#ffca51e0');
                        stamp('glint',0,0,2.9*(1-f));
                        ellipse(0,0,124*ease(f),124*ease(f),null,'#fff4ce',4*(1-f));
                        rays(0,0,f,18,130,'#fff0c2');
                      });
                    }
                    if(age<1.64)for(const ribbon of shell.ribbons)streamer(ribbon,age);
                    // Exponential drag slows the outward spray. Each piece then settles at its own terminal velocity.
                    const travel=(1-Math.exp(-2.04*age))/2.04;
                    const drop=age-(1-Math.exp(-1.9*age))/1.9;
                    const flutter=unit(age*1.7);
                    for(const p of shell.pieces){
                      const wave=p.phase+age*4.6;
                      const x=p.vx*travel+p.drift*flutter*sin(wave)+age*12;
                      const y=p.vy*travel+p.fall*drop+13*flutter*cos(wave);
                      if(x*size+shell.x<-24||x*size+shell.x>984||y*size+shell.y<-25||y*size+shell.y>566)continue;
                      const scale=p.scale*(1+.2*sin(wave));
                      const turn=.12+.88*abs(cos(p.phase+age*p.roll));
                      c.save();
                      c.translate(x,y);
                      c.rotate(p.phase+p.spin*travel+.91*sin(wave));
                      c.scale(scale*turn,scale);
                      const tile=art[p.sprite];
                      c.drawImage(tile.canvas,-tile.w/2,-tile.h/2,tile.w,tile.h);
                      c.restore();
                      if(p.star&&turn>.74)stamp('glint',x+5,y-5,(turn-.74)*1.48);
                    }
                    c.restore();
                  }
                }

                function crow(t,scale=1,left=0){
                  const travel=-180+1320*t/3+75*sin(t*tau/3);
                  const extra=travel<480?Math.min(0,-left/scale):Math.max(0,(960-left)/scale-960);
                  const x=travel+extra*((travel-480)/660)**2,y=212+20*sin(11*t)+23*sin(3*t);
                  const flap=sin(t*11+.9);
                  opacity(.25*sin(t/3*PI)*Math.max(0,scale*4-3),()=>box(-3000,-3000,6000,6000,0,'#193568'));
                  for(let i=0;i<3;i++){
                    const u=range(t,.83+.38*i,1.14+.38*i);
                    const end=smooth(range(t,2.48+.09*i,2.82+.08*i));
                    at(278+111*i,184+10*sin(i+t*4)+100*end,pop(u)*(1-end),0,()=>{
                      ellipse(0,0,15,15,white,ink,5);
                    });
                  }
                  for(let i=0;i<6;i++){
                    const u=t-.55-.29*i;
                    if(u<0||u>1.63)continue;
                    opacity(unit((1.63-u)*3),()=>{
                      at(86+132*i+45*sin(6*u+i),270+134*u**1.6,.63+.28*noise(i),sin(u*6)*.8+i,()=>{
                        path('M-34 -12 Q-21 -38 26 -5 L20 0 L33 0 L41 11 Q-2 22 -34 -12','#393951','#19162f',4);
                        pen('M-47 -20 Q-22 -7 24 6','#9890ac',3);
                      });
                    });
                  }
                  glow(x,y,158,'#d5dbff7a');
                  at(x,y,1.04,.05*sin(t*10),()=>{
                    stamp('birdWing',-4,-31-40*flap,.76,.46*flap+.25,.72*flap);
                    stamp('crow');
                    stamp('birdWing',-49,-17-48*flap,1,.26*flap-.13,flap);
                    const gape=Math.max(0,sin(t*12))**4;
                    at(86,-7,1,gape*.4,()=>path('M0 0 L47 4 Q15 24 0 9Z','#fa9639',ink,4));
                    if(gape>.12)opacity(gape,()=>label('嘎',40,155,-44,white));
                    path('M-7 -48 Q-34 -20 -18 -12 Q-2 -9 -7 -48','#78dbff','#233054',3);
                  });
                }
                sprite('ticket',350,320,()=>{
                  box(-157,-142,314,284,10,'#fff6d5',ink,7);
                  box(-144,-129,288,260,5,null,'#cdac72',3);
                  box(-130,-115,260,57,4,'#363052');
                  label('走 音 罰 單',35,0,-84,white,null);
                  for(let i=0;i<15;i++)box(-128+i*18,-44,11,4,1,'#ae9368');
                  for(let i=0;i<44;i++)box(-110+i*5,85,1+noise(i)*3,25,0,'#423139');
                });
                sprite('car',392,242,()=>{
                  path('M-163 40 L-140 -28 L-20 -39 L40 -90 Q68 -103 77 -83 L95 -30 L150 -22 Q189 -17 181 57 L-156 65Z','#fff9e9',ink,7);
                  path('M37 -36 L58 -81 L78 -37Z','#80dcff',ink);
                  box(-171,0,348,31,5,'#464378',ink,5);
                  box(-188,39,379,28,10,'#9196bf',ink,6);
                  box(141,-8,40,26,11,'#ffdc47',ink);
                  box(-175,-23,34,25,6,rose,ink);
                  path('M-28 -13 L0 -22 L28 -13 Q29 23 0 33 Q-29 23 -28 -13Z',gold,ink,5);
                  shiny(0,4,14);
                });

                function police(t){
                  const drive=ease(t/.86),leave=range(t,2.27,3)**2;
                  const x=-274+583*drive+1060*leave+29*sin(8*t)*Math.exp(-4*abs(t-.66));
                  const y=345+3*sin(t*29);
                  for(let j=0;j<8;j++){
                    const u=range(t,.38+j*.048,1.14+j*.05);
                    opacity(.8*(1-u),()=>ellipse(x-100-182*u,y+51-60*u+26*sin(j*3),48*u,43*u,white));
                  }
                  at(x,y,1,-.08*(1-drive)+.04*sin(t*14)*Math.exp(-3*abs(t-.69))-.21*leave,()=>{
                    stamp('duck',-50,-106+5*sin(t*17),1,-.07+.1*sin(t*8));
                    stamp('car');
                    for(const side of [-1,1]){
                      at(108*side,58,1,x/48,()=>{
                        ellipse(0,0,50,50,'#332e4a',ink,6);
                        ellipse(0,0,32,32,'#b6c1ea',ink,5);
                        ellipse(0,0,12,12,white,ink,4);
                        for(let j=0;j<5;j++)ellipse(22*cos(j*tau/5),22*sin(j*tau/5),4,4,ink);
                      });
                    }
                    box(-101,-210,103,16,6,'#606183',ink);
                    for(let j=0;j<2;j++){
                      const color=j?'#39adff':'#ff344d',light=.5+.5*cos(17*t+j*PI);
                      box(-97+47*j,-236,47,27,7,color,ink,4);
                      glow(-72+47*j,-222,42+36*light,color+'da');
                      ellipse(-72+47*j,-226,5+13*light,5,white);
                    }
                  });
                  if(t<.67)return;
                  const enter=pop(range(t,.67,1.04)),strike=range(t,1.19,1.39);
                  at(662-207*(1-enter)+610*leave,237-201*sin(enter*PI)+270*leave,enter,-.13+(1-enter)*4+leave*2,()=>{
                    stamp('ticket');
                    if(strike>0)opacity(strike,()=>{
                      const size=1+1.5*(1-strike)**3+.08*sin(strike*PI*2);
                      at(0,18,size,-.13,()=>{
                        box(-146,-53,292,106,7,'#fff1da','#ea243d',8);
                        box(-136,-43,272,86,3,null,'#ea243d',3);
                        label('罰唱多首',58,0,3,'#dd1830',null);
                      });
                    });
                  });
                  rays(662,248,(t-1.31)/.53,26,308,gold);
                  if(t>1.39&&t<2.67)glitter(664,240,264,t,15);
                }
                const effects=[confetti,hearts,kiss,eggThrow,cat,micDrop,crow,police];
                // Centres and half extents of the main artwork, before the outer particles.
                const bounds=[
                  null,[480,234,190,183],[480,223,196,174],[480,233,190,162],
                  [480,341,175,174],[480,232,235,211],[480,212,160,125],[477,259,370,189]
                ];
                const active=[];
                let stageCanvas,animationFrame=0;
                // Sample the whole frame and prefer distant positions, including space above and below prior hits.

                function openSpot(used,w,h,baseline=null){
                  let spot,best=-Infinity;
                  for(let i=0;i<128;i++){
                    const x=w+Math.random()*(960-2*w),y=baseline??(h+Math.random()*(540-2*h));
                    let clearance=Infinity,pressure=0;
                    for(const other of used){
                      const distance=Math.hypot((x-other.x)/(w+other.w),(y-other.y)/(h+other.h));
                      clearance=Math.min(clearance,distance);
                      pressure+=1/(.1+distance*distance);
                    }
                    const score=Math.min(1.72,clearance)-pressure*.05+Math.random()*.075;
                    if(score>best){spot={x,y,w,h};best=score}
                  }
                  return spot;
                }

                function spreadFestival(used,repeat){
                  const launches=buildFestival(Math.random()*1000);
                  if(repeat){
                    for(const shell of launches){
                      const target=openSpot(used,102,95);
                      shell.from=40+Math.random()*880;
                      shell.x=target.x;
                      shell.y=target.y;
                      used.push(target);
                    }
                  }
                  return launches;
                }
                // The first trigger in a burst keeps its original transform for its entire lifetime.
                const repeatScale=.9;
                const catIndex=4;

                function placeScene(index,start){
                  const repeat=active.length>0;
                  const scale=repeat?repeatScale:1;
                  const used=[];
                  for(const other of active){
                    if(other.index===0){
                      for(const {x,y} of other.launches)used.push({x,y,w:102,h:95});
                    }else{
                      const [, ,w,h]=bounds[other.index];
                      used.push({x:other.x,y:other.y,w:w*other.scale,h:h*other.scale});
                    }
                  }
                  if(index===0)return {index,start,scale,launches:spreadFestival(used,repeat)};
                  const [cx,cy,w,h]=bounds[index];
                  let x=cx,y=cy;
                  if(repeat){
                    const bottom=index===catIndex;
                    const baseline=bottom?540-(540-cy)*scale:null;
                    const point=openSpot(used,w*scale,h*scale,baseline);
                    x=point.x;
                    y=point.y;
                  }
                  return {index,start,scale,x,y,seed:Math.random()*1000};
                }

                function drawScene(event,t){
                  const {index,scale,x,y}=event;
                  if(index===0){
                    confetti(t,event.launches,scale);
                    return;
                  }
                  const [cx,cy]=bounds[index];
                  const left=x-cx*scale,top=y-cy*scale;
                  at(left,top,scale,0,()=>{
                    if(index===6){
                      crow(t,scale,left);
                      return;
                    }
                    opacity(scale===1?1:smooth(t/.15),()=>effects[index](t,event.seed));
                  });
                }

                function drawFrame(now){
                  animationFrame=0;
                  if(!owner()){onOwnershipLost();return}
                  for(let i=active.length-1;i>=0;i--)if(now-active[i].start>=3000)active.splice(i,1);
                  if(!active.length){stageCanvas?.remove();stageCanvas=null;c=null;return}
                  const r=layer.getBoundingClientRect();
                  const pixels=Math.min(window.devicePixelRatio||1,2,1680/r.width);
                  const width=Math.max(1,Math.round(r.width*pixels)),height=Math.max(1,Math.round(r.height*pixels));
                  if(stageCanvas.width!==width||stageCanvas.height!==height){
                    stageCanvas.width=width;stageCanvas.height=height;
                  }
                  c=stageCanvas.getContext('2d');
                  c.setTransform(width/960,0,0,height/540,0,0);
                  c.lineJoin=c.lineCap='round';c.clearRect(0,0,960,540);
                  for(const event of active){
                    const t=Math.max(0,(now-event.start)/1000);
                    opacity(unit((3-t)/.2),()=>drawScene(event,t));
                  }
                  animationFrame=requestAnimationFrame(drawFrame);
                }

                function play(index){
                  if(!stageCanvas){
                    stageCanvas=document.createElement('canvas');
                    layer.append(stageCanvas);
                  }
                  const start=performance.now();
                  while(active.length&&start-active[0].start>=3000)active.shift();
                  if(active.length>=10)active.splice(1,1);
                  active.push(placeScene(index,start));
                  if(!animationFrame)animationFrame=requestAnimationFrame(drawFrame);
                }

                function buttonIcon(index) {
                    const canvas = document.createElement('canvas');
                    canvas.width = canvas.height = 220;
                    canvas.setAttribute('aria-hidden', 'true');
                    const previous = c;
                    c = canvas.getContext('2d');
                    c.translate(110, 110);
                    c.lineJoin = c.lineCap = 'round';
                    icon(index);
                    c = previous;
                    return canvas;
                }

                function clear() {
                    cancelAnimationFrame(animationFrame);
                    animationFrame = 0;
                    active.length = 0;
                    stageCanvas?.remove();
                    stageCanvas = null;
                    c = null;
                }

                return { play, buttonIcon, clear };
            }
