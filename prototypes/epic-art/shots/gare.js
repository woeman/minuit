const v=Date.now(), E = await import('/prototypes/epic-art/epic.js'), K = await import('/prototypes/epic-art/looks.js?'+v); const G = window.minuit; const W=1920,H=1080; const L=G.level;
E.pose(G,'statue',.6,0,7.3,205);
const P = window.P || (window.P = new E.Epic(G.renderer));
K.lowSun(G,P,{at:[0,0,-8],dir:[-.30,.36,-1],far:75,deep:60,span:24,map:4096,sunI:38,beam:2.0,gi:.16,env:.3,color:'#ffb066',glow:1,rim:[3,1.6,1.4],
 sky:{moon:[-.30,.36,-1],size:.025,mk:70,top:'#4d78b4',low:'#e8a27c',glow:'#ff9a4e',gk:1.0,k:1.3,cloud:.6,stars:0,moonC:'#ffd9a0'},
 post:{dens:.022,amb:E.lin('#7d86b0',.13),ambUp:E.lin('#7a90c8',.16),exposure:.95,wet:.7,pool:.36,wetK:1.0,roadY:0,focus:1.6,blur:.001,maxB:.004,bloom:.09,start:1.5,shadows:new (E.lin('#fff').constructor)(.82,.95,1.2)}});
const c=E.camera([1.0,.16,8.75],[-.35,2.35,-10],56,W,H); G.look.frame(L,G.player,c);
return E.shoot(G,P,c,W,H,'g1-full.jpg');
