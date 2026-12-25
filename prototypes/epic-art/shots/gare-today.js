const E = await import('/prototypes/epic-art/epic.js'); const G = window.minuit; const W=1920,H=1080; const L=G.level; E.pose(G,'statue',.6,0,7.3,205);
const c=E.camera([1.0,.16,8.75],[-.35,2.35,-10],56,W,H); for(let i=0;i<40;i++)G.look.frame(L,G.player,c); return E.shoot(G,null,c,W,H,'g0-full.jpg');
