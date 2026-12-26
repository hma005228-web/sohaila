/* Scene 1: the tree is built piece by piece in 3D (SVG fallback without WebGL). */
const Tree = (() => {
  const section = $('#tree'), stage = $('#treeStage'), bar = $('#treeBar'), status = $('#treeStatus'), greet = $('#treeGreeting');
  const DURATION = 12.5;
  const STEPS = [[0, 'Something is growing…'], [1.6, 'Branch by branch…'], [5.4, 'Adding the decorations…'], [8, 'Wrapping the lights…'], [10.6, 'Almost there…']];
  const clamp = v => Math.max(0, Math.min(1, v));
  const back = t => t <= 0 ? 0 : t >= 1 ? 1 : 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2;
  let raf, start, built, view, finished = false, onDone, exitTimer;

  function ui(t) {
    bar.style.transform = `scaleX(${clamp(t / DURATION)})`;
    const step = STEPS.filter(s => t >= s[0]).pop()[1];
    if (status.textContent !== step) status.textContent = step;
    if (t > 9.6) section.classList.add('lit');
  }

  function finish() {
    if (finished) return; finished = true;
    greet.textContent = CONTENT.treeGreeting;
    section.classList.add('done', 'lit');
    $('#skipTree').hidden = true;
    exitTimer = setTimeout(() => onDone(), 3800);
  }

  /* ---------- 3D ---------- */
  function canvasTex(size, draw) {
    const c = document.createElement('canvas'); c.width = c.height = size; draw(c.getContext('2d'), size);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }

  function build() {
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
    stage.replaceChildren(renderer.domElement);
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(32, 1, .1, 100), root = new THREE.Group();
    scene.add(root, new THREE.HemisphereLight(0x9fb0ff, 0x2a1430, 1.5));
    const sun = new THREE.DirectionalLight(0xffe3c0, 1.8); sun.position.set(3, 6, 6); scene.add(sun);
    const warm = new THREE.PointLight(0xffb257, 0, 12, 1.4); warm.position.set(0, 2.6, 2.4); scene.add(warm);
    const r = rng(9);

    const glowTex = canvasTex(64, (g, s) => {
      const q = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
      q.addColorStop(0, '#fff'); q.addColorStop(.25, 'rgba(255,225,160,.9)'); q.addColorStop(1, 'rgba(255,160,60,0)');
      g.fillStyle = q; g.fillRect(0, 0, s, s);
    });
    const glow = (color, scale) => {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
      s.scale.setScalar(scale); return s;
    };
    const mat = (color, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: .6 }, o));

    /* snowy ground and trunk (the base) */
    const base = new THREE.Group(); root.add(base);
    const ground = new THREE.Mesh(new THREE.CircleGeometry(2.6, 48), new THREE.MeshBasicMaterial({
      map: canvasTex(256, (g, s) => {
        const q = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
        q.addColorStop(0, '#d9d0f5'); q.addColorStop(.55, 'rgba(150,130,200,.75)'); q.addColorStop(1, 'rgba(90,70,150,0)');
        g.fillStyle = q; g.fillRect(0, 0, s, s);
      }), transparent: true, depthWrite: false }));
    ground.rotation.x = -Math.PI / 2; base.add(ground);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.09, .22, 3.7, 10), mat(0x4a2a1c, { roughness: 1 }));
    trunk.position.y = 1.85; base.add(trunk);

    /* needle sprigs arranged along branches */
    const needle = canvasTex(256, (g, s) => {
      g.lineCap = 'round';
      for (let i = 0; i < 230; i++) {
        const u = r(), x = 10 + u * 226, side = r() < .5 ? -1 : 1, len = (1 - u * .6) * (35 + r() * 55);
        g.strokeStyle = `hsl(${135 + r() * 30},${40 + r() * 25}%,${17 + r() * 24}%)`; g.lineWidth = 3 + r() * 3;
        g.beginPath(); g.moveTo(x, s / 2); g.lineTo(x + len * .55, s / 2 + side * len * .8); g.stroke();
      }
      g.strokeStyle = '#4b3424'; g.lineWidth = 6; g.beginPath(); g.moveTo(0, s / 2); g.lineTo(230, s / 2); g.stroke();
    });
    const geo = new THREE.PlaneGeometry(1, .62); geo.translate(.5, 0, 0); geo.rotateX(-Math.PI / 2);
    const sprigs = [], tiers = 17, H = 3.55, Y0 = .45;
    const radiusAt = y => 1.55 * (1 - clamp((y - Y0) / (H + .15))) + .08;
    for (let t = 0; t < tiers; t++) {
      const k = t / (tiers - 1), y = Y0 + k * H * .97, R = radiusAt(y), count = Math.round(17 - k * 9);
      for (let i = 0; i < count; i++) {
        const a = i / count * 6.283 + t * 1.7 + r() * .3;
        for (let layer = 0; layer < 3; layer++) {
          const len = R * (1 - layer * .27) * (.82 + r() * .3) + .1;
          sprigs.push({ a: a + layer * .21, y: y + layer * .09 + r() * .06, len, droop: -.32 + layer * .24 + r() * .12, roll: (r() - .5) * 1.5, born: 1.6 + k * 3.4 + r() * .35 + layer * .08 });
        }
      }
    }
    const needles = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ map: needle, alphaTest: .45, side: THREE.DoubleSide, emissive: 0x0b2a1a }), sprigs.length);
    needles.frustumCulled = false; root.add(needles);
    const o = new THREE.Object3D(), tint = new THREE.Color();
    o.rotation.order = 'YZX';
    sprigs.forEach((_, i) => needles.setColorAt(i, tint.setHSL(.38 + r() * .06, .25, .75 + r() * .25)));
    const place = (t) => {
      sprigs.forEach((s, i) => {
        const p = back(clamp((t - s.born) / .8));
        o.position.set(0, s.y, 0); o.rotation.set(s.roll, s.a, s.droop + (1 - p) * 1.2);
        o.scale.set(Math.max(.0001, s.len * p), 1, Math.max(.0001, (.45 + s.len * .5) * p));
        o.updateMatrix(); needles.setMatrixAt(i, o.matrix);
      });
      needles.instanceMatrix.needsUpdate = true;
    };

    /* baubles, golden angle so they spread over the whole tree */
    const balls = [], colors = [0xd32446, 0xf2b84b, 0x7b4bd6, 0xff6c9d, 0x3f7fe0, 0xe8e4f4];
    const ballGeo = new THREE.SphereGeometry(.095, 16, 12), capGeo = new THREE.CylinderGeometry(.03, .03, .045, 8);
    for (let i = 0; i < 52; i++) {
      const k = (i + .5) / 52, y = Y0 + .05 + k * (H - .55), a = i * 2.39996, R = radiusAt(y) * .98 + .06;
      const c = colors[i % colors.length], b = new THREE.Group();
      b.add(new THREE.Mesh(ballGeo, mat(c, { metalness: .45, roughness: .22, emissive: c, emissiveIntensity: .22 })));
      const cap = new THREE.Mesh(capGeo, mat(0xd9b45a, { metalness: .6, roughness: .3 })); cap.position.y = .11; b.add(cap);
      const shine = glow(0xffffff, .07); shine.position.set(.03, .04, .095); b.add(shine);
      b.position.set(Math.sin(a) * R, y, Math.cos(a) * R); b.scale.setScalar(0); root.add(b);
      balls.push({ o: b, born: 5.3 + r() * 2.3 });
    }

    /* little presents under the tree */
    const presents = [[-1.05, .7, .42, 0xb5213f, 0xffce73], [1.0, .85, .34, 0x6a3bb5, 0xff9fc0], [.55, 1.35, .26, 0x1f5e46, 0xffce73]].map(([x, z, s, c, ribbon], i) => {
      const g = new THREE.Group(), box = new THREE.BoxGeometry(1, 1, 1);
      const a = new THREE.Mesh(box, mat(c)), v = new THREE.Mesh(box, mat(ribbon)), h = new THREE.Mesh(box, mat(ribbon));
      v.scale.set(.18, 1.03, 1.03); h.scale.set(1.03, 1.03, .18); g.add(a, v, h);
      g.position.set(x, s / 2, z); g.rotation.y = r(); g.scale.setScalar(0); root.add(g);
      return { o: g, s, born: 7.2 + i * .25 };
    });

    /* golden garland that draws itself, then bulbs switch on */
    const pts = [];
    for (let i = 0; i <= 240; i++) {
      const k = i / 240, y = .55 + k * (H - .45), R = radiusAt(y) + .17 - k * .06, a = k * 6.283 * 4.6;
      pts.push(new THREE.Vector3(Math.sin(a) * R, y + Math.sin(k * 90) * .025, Math.cos(a) * R));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 420, .014, 5), new THREE.MeshBasicMaterial({ color: 0xffd98a }));
    root.add(tube);
    const total = tube.geometry.index.count;
    const bulbs = Array.from({ length: 90 }, (_, i) => {
      const s = glow([0xffd27a, 0xffd27a, 0xff86b0, 0xffd27a, 0x9fd0ff][i % 5], .2);
      s.position.copy(curve.getPointAt((i + .5) / 90)); root.add(s);
      return { o: s, born: 9.4 + i / 90 * 1.3, p: r() * 7 };
    });

    /* star */
    const shape = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const a = i / 10 * 6.283, R = i % 2 ? .13 : .31;
      shape[i ? 'lineTo' : 'moveTo'](Math.sin(a) * R, Math.cos(a) * R);
    }
    const star = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: .07, bevelThickness: .03, bevelSize: .025 }), mat(0xffd77a, { emissive: 0xffb52e, emissiveIntensity: .9 }));
    star.position.set(0, H + .55, -.03);
    const halo = glow(0xffd27a, 2); halo.position.set(0, H + .55, .05); root.add(star, halo);

    function resize() {
      const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return;
      renderer.setSize(w, h, false); camera.aspect = w / h;
      const half = Math.tan(camera.fov * Math.PI / 360);
      const dist = Math.max(5.1 / 2 / half, 3.7 / 2 / (half * camera.aspect));
      camera.position.set(0, 2.55, dist + .8); camera.lookAt(0, 2.17, 0); camera.updateProjectionMatrix();
    }

    let placedAll = false;
    function frame(t, clock) {
      const b = clamp(t / 1.6);
      base.scale.set(back(b) || .001, b || .001, back(b) || .001);
      if (t < 6.8) { place(t); placedAll = false; } else if (!placedAll) { place(99); placedAll = true; }
      balls.forEach(x => x.o.scale.setScalar(back(clamp((t - x.born) / .55))));
      presents.forEach(x => x.o.scale.setScalar(x.s * back(clamp((t - x.born) / .6))));
      tube.geometry.setDrawRange(0, Math.floor(total * clamp((t - 7.8) / 1.8) / 3) * 3);
      bulbs.forEach(x => { x.o.material.opacity = clamp((t - x.born) / .25) * (.75 + .25 * Math.sin(clock * 3 + x.p)); });
      const s = back(clamp((t - 10.7) / .9));
      star.scale.setScalar(s); halo.material.opacity = clamp((t - 10.9) / .8) * (.8 + .2 * Math.sin(clock * 2));
      warm.intensity = 14 * clamp((t - 9.6) / 2);
      root.rotation.y = reduceMotion ? 0 : Math.sin(clock * .25) * .35;
      renderer.render(scene, camera);
    }
    addEventListener('resize', resize); resize();
    renderer.domElement.addEventListener('webglcontextlost', e => { e.preventDefault(); fallback(); finish(); });
    return { frame, resize, dispose: () => removeEventListener('resize', resize) };
  }

  function fallback() {
    cancelAnimationFrame(raf); view = null;
    let tiers = '', dots = '';
    for (let i = 0; i < 5; i++) tiers = `<path class="pop" style="animation-delay:${1 + i * .7}s" d="M150 ${250 - i * 45}l${-110 + i * 17} 70q${110 - i * 17} 22 ${220 - i * 34} 0z" fill="#1f5e46"/>` + tiers;
    const r = rng(5);
    for (let i = 0; i < 28; i++) { const y = 110 + r() * 205, w = (y - 70) * .38; dots += `<circle class="pop twinkle" style="animation-delay:${5 + i * .15}s" cx="${150 + (r() - .5) * 2 * w}" cy="${y}" r="5" fill="${['#ffce73', '#ff6c9d', '#e2435c', '#b48cff'][i % 4]}"/>`; }
    stage.innerHTML = `<svg viewBox="0 0 300 370" preserveAspectRatio="xMidYMid meet"><rect x="138" y="310" width="24" height="36" fill="#4a2a1c"/>${tiers}${dots}<path class="pop" style="animation-delay:9s" d="M150 40l7 19h20l-16 13 6 20-17-12-17 12 6-20-16-13h20z" fill="#ffd77a"/></svg>`;
    stage.querySelectorAll('.pop').forEach(n => { n.style.opacity = 0; n.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 600, delay: reduceMotion ? 0 : parseFloat(n.style.animationDelay) * 1000, fill: 'forwards' }); });
  }

  function loop(now) {
    start ??= now;
    let t = (now - start) / 1000;
    if (reduceMotion) t += DURATION;
    if (finished) t = Math.max(t, DURATION);
    ui(t);
    view?.frame(t, now / 1000);
    if (t >= DURATION) finish();
    raf = requestAnimationFrame(loop);
  }

  return {
    play(done) {
      onDone = done; finished = false; start = undefined;
      section.classList.remove('done', 'lit'); greet.textContent = ''; $('#skipTree').hidden = false;
      try { if (!built) built = build(); view = built; view.resize(); }
      catch (e) { built = null; fallback(); }
      raf = requestAnimationFrame(loop);
    },
    skip() { start = -1e9; finish(); },
    stop() { cancelAnimationFrame(raf); clearTimeout(exitTimer); }
  };
})();
$('#skipTree').addEventListener('click', () => Tree.skip());
