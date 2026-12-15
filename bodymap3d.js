// CareBridge – 3D body map (WebGL via Three.js)
(function () {
  var canvas = document.getElementById('cb-body3d');
  if (!canvas || !window.THREE) return;
  var W = 300, H = 360;
  var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(W, H, false);

  var scene = new THREE.Scene();
  var camera = new THREE.PerspectiveCamera(32, W / H, 0.1, 50);
  camera.position.set(0, 0.75, 6.2);
  camera.lookAt(0, 0.6, 0);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8ea6d8, 0.9));
  var light = new THREE.DirectionalLight(0xffffff, 0.7);
  light.position.set(2, 3, 4);
  scene.add(light);

  var body = new THREE.Group();
  scene.add(body);
  var skin = new THREE.MeshStandardMaterial({ color: 0xc9d8f5, roughness: 0.55, metalness: 0.05 });

  function part(geo, x, y, z, sx, sy, sz, rz) {
    var m = new THREE.Mesh(geo, skin);
    m.position.set(x, y, z);
    m.scale.set(sx || 1, sy || 1, sz || 1);
    if (rz) m.rotation.z = rz;
    body.add(m);
  }

  // head, neck, chest, shoulders, hips
  part(new THREE.SphereGeometry(0.26, 32, 24), 0, 2.05, 0, 0.9, 1.05, 0.95);
  part(new THREE.CylinderGeometry(0.1, 0.12, 0.2, 20), 0, 1.75, 0);
  part(new THREE.CylinderGeometry(0.44, 0.34, 1.05, 32), 0, 1.15, 0, 1, 1, 0.55);
  part(new THREE.SphereGeometry(0.44, 32, 16), 0, 1.62, 0, 1, 0.32, 0.55);
  part(new THREE.SphereGeometry(0.36, 32, 16), 0, 0.6, 0, 1, 0.55, 0.62);
  // arms and hands
  var arm = new THREE.CylinderGeometry(0.09, 0.075, 1.25, 20);
  part(arm, -0.56, 1.08, 0, 1, 1, 1, -0.12);
  part(arm, 0.56, 1.08, 0, 1, 1, 1, 0.12);
  var hand = new THREE.SphereGeometry(0.09, 16, 12);
  part(hand, -0.64, 0.42, 0, 1, 1.3, 0.8);
  part(hand, 0.64, 0.42, 0, 1, 1.3, 0.8);
  // legs and feet
  var leg = new THREE.CylinderGeometry(0.15, 0.1, 1.7, 24);
  part(leg, -0.18, -0.25, 0);
  part(leg, 0.18, -0.25, 0);
  var foot = new THREE.SphereGeometry(0.1, 16, 12);
  part(foot, -0.18, -1.12, 0.06, 1, 0.6, 1.6);
  part(foot, 0.18, -1.12, 0.06, 1, 0.6, 1.6);

  // patient conditions shown as markers
  var spots = [
    { name: 'Heart', info: 'Atrial fibrillation · on warfarin', color: 0xb3261e, css: '#B3261E', p: [0.1, 1.3, 0.25] },
    { name: 'Pancreas', info: 'Type 2 diabetes', color: 0xc77700, css: '#C77700', p: [-0.02, 0.95, 0.23] },
    { name: 'Left knee', info: 'Replacement, 2023', color: 0x1d5bd8, css: '#1D5BD8', p: [0.18, -0.2, 0.13] },
    { name: 'Left knee', info: 'Surgery scar (back)', color: 0x1d5bd8, css: '#1D5BD8', p: [0.18, -0.2, -0.13] }
  ];
  var rings = [];
  spots.forEach(function (s) {
    var dot = new THREE.Mesh(new THREE.SphereGeometry(0.075, 20, 16),
      new THREE.MeshStandardMaterial({ color: s.color, emissive: s.color, emissiveIntensity: 0.35 }));
    dot.position.set(s.p[0], s.p[1], s.p[2]);
    dot.userData = s;
    body.add(dot);
    var ring = new THREE.Mesh(new THREE.SphereGeometry(0.12, 20, 16),
      new THREE.MeshBasicMaterial({ color: s.color, transparent: true, opacity: 0.22 }));
    ring.position.copy(dot.position);
    ring.userData = s;
    body.add(ring);
    rings.push(ring);
  });

  var ground = new THREE.Mesh(new THREE.CircleGeometry(0.75, 40),
    new THREE.MeshBasicMaterial({ color: 0x8ea6d8, transparent: true, opacity: 0.18 }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -1.19;
  scene.add(ground);

  // drag to rotate, tap to select
  var targetY = 0, rotY = 0, dragging = false, lastX = 0, moved = 0;
  var ray = new THREE.Raycaster();
  var tip = document.getElementById('cb-pick');

  function pick(ev) {
    var r = canvas.getBoundingClientRect();
    var v = new THREE.Vector2(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(v, camera);
    var hit = ray.intersectObjects(body.children, false)[0];
    if (hit && hit.object.userData && hit.object.userData.name) {
      var s = hit.object.userData;
      tip.querySelector('.d').style.background = s.css;
      tip.querySelector('b').textContent = s.name;
      tip.querySelector('.t').textContent = s.info;
      tip.style.display = 'flex';
    } else {
      tip.style.display = 'none';
    }
  }

  canvas.addEventListener('pointerdown', function (ev) {
    dragging = true; lastX = ev.clientX; moved = 0;
    canvas.style.cursor = 'grabbing';
    canvas.setPointerCapture(ev.pointerId);
  });
  canvas.addEventListener('pointermove', function (ev) {
    if (!dragging) return;
    var dx = ev.clientX - lastX;
    lastX = ev.clientX;
    moved += Math.abs(dx);
    targetY += dx * 0.012;
  });
  canvas.addEventListener('pointerup', function (ev) {
    dragging = false;
    canvas.style.cursor = 'grab';
    if (moved < 5) pick(ev);
  });

  var bFront = document.getElementById('cb-front'), bBack = document.getElementById('cb-back');
  function face(back) {
    var full = Math.PI * 2;
    targetY = Math.round(targetY / full) * full + (back ? Math.PI : 0);
    bFront.style.background = back ? '#FFFFFF' : '#1D5BD8';
    bFront.style.color = back ? '#1D5BD8' : '#FFFFFF';
    bBack.style.background = back ? '#1D5BD8' : '#FFFFFF';
    bBack.style.color = back ? '#FFFFFF' : '#1D5BD8';
  }
  bFront.addEventListener('click', function () { face(false); });
  bBack.addEventListener('click', function () { face(true); });

  function tick() {
    rotY += (targetY - rotY) * 0.12;
    body.rotation.y = rotY;
    var t = performance.now() / 1000;
    rings.forEach(function (r) { r.scale.setScalar(1 + 0.25 * Math.sin(t * 3)); });
    renderer.render(scene, camera);
    requestAnimationFrame(tick);
  }
  tick();
})();
