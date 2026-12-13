// Home hero: the photo stays black and white. Only the brightest light (the low sun) picks up
// a soft burnt-orange glow, with light film grain and a very slow zoom. If WebGL is missing,
// the plain <img> stays. On wide screens the crop keeps the upper third (heads and sunrise). Reduced motion: no zoom, no grain flicker.
(function () {
  var hero = document.querySelector('.hero'); if (!hero) return;
  var img = hero.querySelector('.hero-img'), c = hero.querySelector('.hero-fx');
  var gl = c.getContext('webgl'); if (!gl) return;
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var t0 = performance.now(), f = 0, on = true, prog, uT, uD, uS;
  function sh(type, src) { var o = gl.createShader(type); gl.shaderSource(o, src); gl.compileShader(o); return o; }
  function size() {
    var dpr = Math.min(devicePixelRatio || 1, 2);
    c.width = c.clientWidth * dpr; c.height = c.clientHeight * dpr;
    gl.viewport(0, 0, c.width, c.height); gl.uniform2f(uS, c.width, c.height);
  }
  function start() {
    var vs = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0,1);}';
    var fs = 'precision mediump float;varying vec2 v;uniform sampler2D t;uniform float tm,dr;uniform vec2 s;' +
      'float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}' +
      'void main(){float a=s.x/s.y,ia=' + (img.naturalWidth / img.naturalHeight).toFixed(4) + ';vec2 q=v;' +
      'if(a>ia){float k=ia/a;q.y=clamp(.67,k*.5,1.-k*.5)+(v.y-.5)*k;}else{q.x=(v.x-.5)*a/ia+.5;}' +
      'q=(q-.5)/(1.+.04*dr)+.5;q.y=1.-q.y;float L=texture2D(t,q).r;vec3 g=vec3(L);' +
      'vec3 org=vec3(.663,.353,.082);float hot=smoothstep(.8,1.,L)*.6;vec3 d=mix(g,mix(g,org*1.5,.55),hot);' +
      'd+=(h(gl_FragCoord.xy+tm)-.5)*.06;gl_FragColor=vec4(d,1);}';
    prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(prog); if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);
    var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    var l = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
    var tx = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tx);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
    [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach(function (k) { gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR); });
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    uT = gl.getUniformLocation(prog, 'tm'); uD = gl.getUniformLocation(prog, 'dr'); uS = gl.getUniformLocation(prog, 's');
    size(); addEventListener('resize', size);
    // Pause when the hero is off screen.
    new IntersectionObserver(function (e) { on = e[0].isIntersecting; if (on && !still) requestAnimationFrame(draw); }).observe(hero);
    draw(); hero.classList.add('fx-on');
  }
  function draw() {
    var t = (performance.now() - t0) / 1000;
    gl.uniform1f(uT, still ? 0 : (f++ % 6) * 13.1);
    gl.uniform1f(uD, still ? 0 : (1 - Math.cos(t / 20 * Math.PI)) / 2);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    if (on && !still) requestAnimationFrame(draw);
  }
  if (img.complete && img.naturalWidth) start(); else img.addEventListener('load', start);
})();
