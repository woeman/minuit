// Shadows of things that never move are drawn once and kept. Each frame starts from that kept picture and adds
// only what does move: Pépin, the people, the doors. The result is the same and costs a tenth as much.
import * as THREE from 'three';

export function keepStillShadows(renderer) {
  const S = renderer.shadowMap, draw = S.render, gl = renderer.getContext(), fb = t => renderer.properties.get(t).__webglFramebuffer;
  let kept = null, key = '';
  renderer.domElement.addEventListener('webglcontextrestored', () => { kept = null; key = ''; });
  const copy = (from, to) => {
    const n = from.width, was = renderer.getRenderTarget(), at = was ? fb(was) : null;
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, fb(from)); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, fb(to));
    gl.blitFramebuffer(0, 0, n, n, 0, 0, n, n, gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT, gl.NEAREST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, at);                                    // as three.js believes it to be
  };
  S.render = function (lights, scene, camera) {
    const still = scene.userData.still, light = lights[0];                    // still: the joined shapes from look.js
    if (!S.enabled || !S.autoUpdate && !S.needsUpdate || lights.length !== 1 || !still || !light.isDirectionalLight) return draw.call(S, lights, scene, camera);
    const sh = light.shadow, k = [scene.id, still.children.length, sh.mapSize.x, ...light.matrixWorld.elements.slice(12, 15), ...light.target.matrixWorld.elements.slice(12, 15)].join();
    const clear = renderer.clear, auto = S.autoUpdate, seen = still.visible;
    try {
      if (k !== key || !kept || !sh.map) {
        S.needsUpdate = true; draw.call(S, lights, still, camera);
        if (kept?.width !== sh.map.width) { kept?.dispose(); kept = sh.map.clone(); renderer.initRenderTarget(kept); }
        const was = renderer.getRenderTarget(); renderer.setRenderTarget(sh.map); copy(sh.map, kept); renderer.setRenderTarget(was);
        key = k; renderer.clear = () => { };                                   // they are already there
      } else renderer.clear = () => copy(kept, sh.map);
      still.visible = false; S.needsUpdate = true; draw.call(S, lights, scene, camera);
    } finally { still.visible = seen; renderer.clear = clear; S.autoUpdate = auto; }
  };
}

// Phones look the shadow up nine times for each point instead of sixteen. Call before the first shader is built.
export function lightShadowLookups() {
  const C = THREE.ShaderChunk, a = C.shadowmap_pars_fragment.indexOf('#elif defined( SHADOWMAP_TYPE_PCF_SOFT )'), b = C.shadowmap_pars_fragment.indexOf('#elif defined( SHADOWMAP_TYPE_VSM )', a);
  if (a < 0 || b < 0) return;
  C.shadowmap_pars_fragment = C.shadowmap_pars_fragment.slice(0, a) + /* glsl */`#elif defined( SHADOWMAP_TYPE_PCF_SOFT )
			vec2 px = vec2( 1. ) / shadowMapSize, f = fract( shadowCoord.xy * shadowMapSize ), at = shadowCoord.xy - ( f - .5 ) * px;
			#define MSH( x, y ) texture2DCompare( shadowMap, at + vec2( x, y ) * px, shadowCoord.z )
			vec3 wx = vec3( 1. - f.x, 1., f.x ), wy = vec3( 1. - f.y, 1., f.y );
			shadow = ( wy.x * dot( wx, vec3( MSH( -1., -1. ), MSH( 0., -1. ), MSH( 1., -1. ) ) ) + wy.y * dot( wx, vec3( MSH( -1., 0. ), MSH( 0., 0. ), MSH( 1., 0. ) ) )
				+ wy.z * dot( wx, vec3( MSH( -1., 1. ), MSH( 0., 1. ), MSH( 1., 1. ) ) ) ) * .25;
		` + C.shadowmap_pars_fragment.slice(b);
}
