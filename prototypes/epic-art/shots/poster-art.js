const v=Date.now(), E = await import('/prototypes/epic-art/epic.js'), K = await import('/prototypes/epic-art/rooftops.js?'+v); const G = window.minuit; const W=1200,H=1800;
const P = window.P || (window.P = new E.Epic(G.renderer));
const top=23.05, X=.62;
const cam=[.47,23.09,1.42], cat=[X,top+.27,0], d=[cat[0]-cam[0]-.03,cat[1]-cam[1]-.03,cat[2]-cam[2]];
const L=K.rooftops(G,P,{perch:[X,0,top,.78,.06,[]],moon:d,moonSize:.17,hemi:1.6,stacks:[],aerials:[],tower:[-188,-760],beams:[[[700,190,300],1],[[-600,150,-200],.8]],beamK:.35,dots:2.2,gold:.9,
 post:{amb:E.lin('#7a5560',.26),dens:.010,fall:9,base:.00035,exposure:1.35,blur:.0008,maxB:.003,focus:2.2}}); G.level=L; L.scene.add(G.cat.root);
E.pose(G,'statue',X,top,0,172);
const c=E.camera(cam,[.47,25.55,-6],62,W,H); c.far=2500; c.near=.08; c.updateProjectionMatrix();
return E.shoot(G,P,c,W,H,'p1.jpg');
