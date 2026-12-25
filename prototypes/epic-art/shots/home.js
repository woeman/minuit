const v=Date.now(), E = await import('/prototypes/epic-art/epic.js'), K = await import('/prototypes/epic-art/looks.js?'+v); const G = window.minuit; const W=1920,H=1080; const L=G.level;
L.owner.root.visible=false; E.pose(G,'statue',4.25,0,.95,165);
const P = window.P || (window.P = new E.Epic(G.renderer));
K.lowSun(G,P,{at:[4,0,2.5],dir:[-.16,.66,-1],far:30,deep:20,span:7,map:4096,sunI:75,beam:1.3,gi:.95,env:.5,color:'#ffab5c',rim:[1.5,1.2,1.2],
 sky:{moon:[-.12,.75,-1],size:.03,mk:60,top:'#6f93c4',low:'#ffb98a',glow:'#ff9a4e',gk:.6,k:1.1,cloud:.55,stars:0,moonC:'#ffd9a0'},
 post:{dens:.035,amb:E.lin('#a08a88',.06),ambUp:E.lin('#a08a88',.06),exposure:1.6,focus:1.2,blur:.002,maxB:.006,bloom:.12}});
const c=E.camera([4.32,.17,2.12],[4.3,.72,0],62,W,H); G.look.frame(L,G.player,c);
return E.shoot(G,P,c,W,H,'h1-full.jpg');
