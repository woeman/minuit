const E = await import('/prototypes/epic-art/epic.js'); const G = window.minuit; const W=1920,H=1080; const L=G.level; L.owner.root.visible=false; E.pose(G,'statue',4.25,0,.95,165);
const c=E.camera([4.32,.17,2.12],[4.3,.72,0],62,W,H); for(let i=0;i<40;i++)G.look.frame(L,G.player,c); return E.shoot(G,null,c,W,H,'h0-full.jpg');
