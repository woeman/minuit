const E = await import('/prototypes/epic-art/epic.js'), K = await import('/prototypes/epic-art/looks.js'); const G = window.minuit; const W=1920,H=1080; const L=G.level, S=await import('/js/levels/street-ends.js');
K.fixBus(G,L.people.find(h=>h.id==='driver').root.parent,-15.5,S); for (const h of L.people) if (h.id!=='driver') h.root.visible=false; E.pose(G,'stand',1.3,-.12,-6.85,98);
const c=E.camera([2.72,.0,-7.2],[-4,1.45,-6.2],46,W,H); for(let i=0;i<40;i++)G.look.frame(L,G.player,c); return E.shoot(G,null,c,W,H,'s0-full.jpg');
