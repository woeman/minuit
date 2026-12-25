// What rain does to a surface: it darkens and shines, water stands in the low places, and drops ring in it.
// These pieces go inside the ordinary materials (see look.js), only in levels with weather.
export const WET_PARS = /* glsl */`
#if defined( MINUIT ) && defined( MINUIT_WET )
  uniform float wWet, wRain, wTime;
  #ifndef MINUIT_MOVER
  uniform sampler2D wTop; uniform vec4 wArea; uniform vec2 wSpan;
  float wHash( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * .1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
  float wNoise( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3. - 2. * f ); return mix( mix( wHash( i ), wHash( i + vec2( 1, 0 ) ), f.x ), mix( wHash( i + vec2( 0, 1 ) ), wHash( i + vec2( 1, 1 ) ), f.x ), f.y ); }
  // 1 under the open sky, 0 under a roof
  float wOpen( vec3 p ) {
    vec2 u = vec2( ( p.x - wArea.x ) / wArea.z, 1. - ( p.z - wArea.y ) / wArea.w );
    if ( u.x < 0. || u.x > 1. || u.y < 0. || u.y > 1. ) return 1.;
    float s = 0.; vec2 j = ( vec2( wNoise( p.xz * 9. ), wNoise( p.zx * 9. + 7. ) ) - .5 ) * .22 / wArea.zw, o = vec2( .07 ) / wArea.zw;
    for ( int i = 0; i < 4; i ++ ) { vec2 q = u + j + o * vec2( i < 2 ? -1. : 1., i == 0 || i == 2 ? -1. : 1. ); s += step( wSpan.x - texture2D( wTop, q ).x * wSpan.y, p.y + .14 ); }
    return s * .25;
  }
  // rings spreading where drops land: the slope of the water
  vec2 wRings( vec2 p ) {
    vec2 g = vec2( 0. );
    for ( int i = 0; i < 2; i ++ ) {
      p = p * 1.31 + 11.7; vec2 c = floor( p ), f = fract( p ); float s = wTime * 1.25 + wHash( c ) * 17., n = floor( s ), k = s - n;
      if ( wHash( c + n * .37 ) > wRain ) continue;
      vec2 d = f - .5 - ( vec2( wHash( c + n ), wHash( c - n ) ) - .5 ) * .4; float r = length( d ), w = ( r - k * .42 ) * 34.;
      g += d / max( r, .001 ) * sin( w ) * exp( -w * w * .12 ) * ( 1. - k ) * smoothstep( .5, .35, r );
    }
    return g;
  }
  #endif
#endif
`;
export const WET = /* glsl */`
#if defined( MINUIT ) && defined( MINUIT_WET ) && ! defined( MINUIT_MOVER )
  if ( wWet > .003 ) {
    vec3 wP = mWorldPos(), wUp = normalize( ( viewMatrix * vec4( 0., 1., 0., 0. ) ).xyz );
    float up = dot( nonPerturbedNormal, wUp ), far = length( vViewPosition );
    if ( up > -.3 && far < 45. ) {
      float level_ = smoothstep( .9, .99, up ), open = wOpen( wP + vec3( 0., .02, 0. ) );
      // walls catch it only near the ground, where it splashes up
      float soak = open * mix( .25 + .75 * exp( -max( 0., wP.y ) * 5. ), 1., smoothstep( .2, .8, up ) );
      // it does not wet everything at once
      float patchy = wNoise( wP.xz * 2.3 ) * .6 + wNoise( wP.xz * 9. ) * .4, w = soak * smoothstep( patchy * .75, patchy * .75 + .3, wWet * 1.1 );
      diffuseColor.rgb *= mix( 1., .56, w * ( 1. - metalnessFactor ) ); roughnessFactor = mix( roughnessFactor, min( roughnessFactor, mix( .42, .22, level_ ) ), w );
      // the low places: broad dips in the paving, and along the kerb
      float dip = wNoise( wP.xz * .62 + 3.7 ) * .62 + wNoise( wP.xz * 1.9 ) * .28 + wNoise( wP.xz * 6. ) * .10;
      dip += .22 * smoothstep( -.10, -.115, wP.y ) * smoothstep( .75, .0, abs( abs( wP.z + 8.6 ) - 4.1 ) );
      float pool = level_ * open * step( wP.y, .05 ) * smoothstep( .0, .07, dip - mix( .86, .535, wWet ) );
      if ( pool > 0. ) {
        vec2 r = far < 14. ? wRings( wP.xz * 4.5 ) * min( 1., wRain * 3. ) : vec2( 0. );
        r += ( vec2( wNoise( wP.xz * 14. + wTime * .8 ), wNoise( wP.zx * 14. - wTime * .7 ) ) - .5 ) * .035;
        vec3 water = normalize( ( viewMatrix * vec4( r.x * .16, 1., r.y * .16, 0. ) ).xyz );
        normal = normalize( mix( normal, water, pool ) ); diffuseColor.rgb *= mix( 1., .62, pool ); roughnessFactor = mix( roughnessFactor, .035, pool );
      } else normal = normalize( mix( normal, nonPerturbedNormal, w * .35 ) );
    }
  }
#endif
`;
