const v=Date.now(), E = await import('/prototypes/epic-art/epic.js'), K = await import('/prototypes/epic-art/rooftops.js?'+v); const G = window.minuit; const W=1920,H=1080;
const P = window.P || (window.P = new E.Epic(G.renderer)); if(!window.left){G.level.life?.leave(); window.left=1;}
const top=23.05, X=.62;
const cam=[-.72,23.24,1.95], cat=[X,top+.25,0], d=[cat[0]-cam[0]-.02,cat[1]-cam[1]+.09,cat[2]-cam[2]];
const L=K.rooftops(G,P,{perch:[X,0,top],moon:d,moonSize:.13,hemi:1.6,stacks:[[5.2,21.7,-1.6,5,1.5],[-5.5,21.7,.3,4,1.5]],aerials:[[-3.3,-.6]],tower:[-262,-760],beams:[[[700,150,300],1],[[-600,110,-200],.8]],beamK:.35,dots:2.2,gold:.9,
 post:{amb:E.lin('#7a5560',.26),dens:.010,fall:9,base:.00035,exposure:1.35,blur:.0012,maxB:.003,focus:2.1}}); G.level=L; L.scene.add(G.cat.root); (await import('/js/look.js')).giU.giOcc.value.forEach(v=>v.w=0);
E.pose(G,'statue',X,top,0,168);
const c=E.camera(cam,[-.2,23.2,-6],50,W,H); c.far=2500; c.near=.08; c.updateProjectionMatrix();
return E.shoot(G,P,c,W,H,'r1-full.jpg');
