(function (global) {
  let renderer = null;
  let scene = null;
  let camera = null;
  let controls = null;
  let currentMesh = null;
  let animFrameId = null;
  let arStream = null;
  let studioEnvMap = null;

  // Procedural softbox studio environment map for realistic glass/metal reflections
  function getStudioEnvMap(r) {
    if (studioEnvMap) return studioEnvMap;
    const pmrem = new THREE.PMREMGenerator(r);
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0xf7f2ec);

    const softboxGeo = new THREE.PlaneGeometry(10, 6);
    const topLight = new THREE.Mesh(softboxGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide }));
    topLight.position.set(0, 7, 2);
    topLight.rotation.x = Math.PI / 2;
    envScene.add(topLight);

    const sideLight1 = new THREE.Mesh(new THREE.PlaneGeometry(6, 8), new THREE.MeshBasicMaterial({ color: 0xfff3eb, side: THREE.DoubleSide }));
    sideLight1.position.set(7, 2, 3);
    sideLight1.rotation.y = -Math.PI / 2.3;
    envScene.add(sideLight1);

    const sideLight2 = new THREE.Mesh(new THREE.PlaneGeometry(6, 8), new THREE.MeshBasicMaterial({ color: 0xfde2ec, side: THREE.DoubleSide }));
    sideLight2.position.set(-7, 2, -2);
    sideLight2.rotation.y = Math.PI / 2.2;
    envScene.add(sideLight2);

    studioEnvMap = pmrem.fromScene(envScene, 0.04).texture;
    pmrem.dispose();
    return studioEnvMap;
  }

  // Soft radial contact shadow under product
  function createContactShadow(radius) {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    const grad = ctx.createRadialGradient(128, 128, 10, 128, 128, 124);
    grad.addColorStop(0, 'rgba(61, 30, 16, 0.28)');
    grad.addColorStop(0.55, 'rgba(61, 30, 16, 0.10)');
    grad.addColorStop(1, 'rgba(61, 30, 16, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
    const tex = new THREE.CanvasTexture(c);
    const plane = new THREE.Mesh(
      new THREE.PlaneGeometry(radius * 2, radius * 2),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false })
    );
    plane.rotation.x = -Math.PI / 2;
    return plane;
  }

  // Rounded rectangle Shape helper
  function roundedRectShape(w, h, r) {
    const s = new THREE.Shape();
    const x = -w / 2;
    const y = -h / 2;
    s.moveTo(x + r, y);
    s.lineTo(x + w - r, y);
    s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + h - r);
    s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h);
    s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + r);
    s.quadraticCurveTo(x, y, x + r, y);
    return s;
  }

  // Procedural laser-engraved tumbler texture
  function createLaserWrapTexture(bgHex, fgHex) {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 512;
    const ctx = c.getContext('2d');
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, 1024, 512);

    ctx.strokeStyle = fgHex;
    ctx.fillStyle = fgHex;
    ctx.lineWidth = 3;

    // Delicate botanical & geometric laser pattern
    for (let x = 80; x < 1024; x += 170) {
      ctx.beginPath();
      ctx.arc(x, 256, 52, 0, Math.PI * 2);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(x, 170);
      ctx.quadraticCurveTo(x + 28, 220, x, 256);
      ctx.quadraticCurveTo(x - 28, 220, x, 170);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(x, 342);
      ctx.quadraticCurveTo(x + 28, 292, x, 256);
      ctx.quadraticCurveTo(x - 28, 292, x, 342);
      ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding || 3001;
    return tex;
  }

  function loadTex(url) {
    if (!url) return null;
    try {
      const tex = new THREE.TextureLoader().load(url);
      tex.encoding = THREE.sRGBEncoding || 3001;
      return tex;
    } catch (e) {
      return null;
    }
  }

  // Smooth satin bow using TubeGeometry
  function createSatinBow(material, scale) {
    const bow = new THREE.Group();
    const loopPtsL = [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(-0.22, 0.14, 0.06),
      new THREE.Vector3(-0.34, 0.02, 0.02),
      new THREE.Vector3(-0.2, -0.1, 0.04),
      new THREE.Vector3(0, 0, 0)
    ];
    const loopPtsR = loopPtsL.map((p) => new THREE.Vector3(-p.x, p.y, p.z));
    const tailL = [new THREE.Vector3(-0.02, -0.02, 0.03), new THREE.Vector3(-0.14, -0.22, 0.08), new THREE.Vector3(-0.22, -0.4, 0.04)];
    const tailR = [new THREE.Vector3(0.02, -0.02, 0.03), new THREE.Vector3(0.14, -0.22, 0.08), new THREE.Vector3(0.22, -0.4, 0.04)];

    [loopPtsL, loopPtsR].forEach((pts) => {
      const curve = new THREE.CatmullRomCurve3(pts, true);
      const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 28, 0.042, 12, true), material);
      mesh.scale.set(1, 1, 0.55);
      bow.add(mesh);
    });
    [tailL, tailR].forEach((pts) => {
      const curve = new THREE.CatmullRomCurve3(pts);
      const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.032, 10, false), material);
      mesh.scale.set(1, 1, 0.45);
      bow.add(mesh);
    });

    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.065, 16, 16), material);
    knot.scale.set(1, 0.85, 0.85);
    bow.add(knot);
    bow.scale.setScalar(scale || 1);
    return bow;
  }

  function buildProductMesh(product) {
    const id = product.id || '';
    const category = product.category || '';
    const tex = loadTex(product.imageUrl);

    const group = new THREE.Group();
    const matPink = new THREE.MeshStandardMaterial({ color: 0xd92b6b, roughness: 0.32, metalness: 0.05 });
    const matPinkSoft = new THREE.MeshStandardMaterial({ color: 0xf7cadb, roughness: 0.42, metalness: 0.02 });
    const matPurple = new THREE.MeshStandardMaterial({ color: 0x5c2d73, roughness: 0.34, metalness: 0.08 });
    const matWhite = new THREE.MeshStandardMaterial({ color: 0xfdfbfa, roughness: 0.25, metalness: 0.05 });
    const matCream = new THREE.MeshStandardMaterial({ color: 0xfbf5ec, roughness: 0.55 });
    const matGold = new THREE.MeshStandardMaterial({ color: 0xe6b450, roughness: 0.18, metalness: 0.88 });
    const matSilver = new THREE.MeshStandardMaterial({ color: 0xdde2e8, roughness: 0.16, metalness: 0.92 });
    const matDark = new THREE.MeshStandardMaterial({ color: 0x261a16, roughness: 0.42, metalness: 0.1 });
    const matWood = new THREE.MeshStandardMaterial({ color: 0x6b442a, roughness: 0.55, metalness: 0.05 });
    const matGlass = new THREE.MeshPhysicalMaterial
      ? new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.06, metalness: 0.0, transmission: 0.82, thickness: 0.5, transparent: true, opacity: 0.85 })
      : new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.45 });

    // 1. CHAVEIRO COPINHO 3D (Lathe Stanley mini cup + Tube handle + Beveled name tag + metallic keyring)
    if (id === 'prod-chaveiro-copo-3d') {
      const cupGroup = new THREE.Group();
      const profile = [
        new THREE.Vector2(0.0, -0.58),
        new THREE.Vector2(0.24, -0.58),
        new THREE.Vector2(0.27, -0.53),
        new THREE.Vector2(0.29, -0.18),
        new THREE.Vector2(0.35, -0.08),
        new THREE.Vector2(0.38, 0.36),
        new THREE.Vector2(0.34, 0.38),
        new THREE.Vector2(0.0, 0.38)
      ];
      const cup = new THREE.Mesh(new THREE.LatheGeometry(profile, 48), matPurple);
      cup.position.set(0.38, 0.05, 0);
      cupGroup.add(cup);

      const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.39, 0.11, 48), matWhite);
      lid.position.set(0.38, 0.47, 0);
      cupGroup.add(lid);

      const straw = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.42, 20), matWhite);
      straw.position.set(0.38, 0.68, 0);
      cupGroup.add(straw);

      const handleCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.73, 0.28, 0),
        new THREE.Vector3(0.92, 0.24, 0),
        new THREE.Vector3(0.9, -0.06, 0),
        new THREE.Vector3(0.68, -0.1, 0)
      ]);
      const handle = new THREE.Mesh(new THREE.TubeGeometry(handleCurve, 24, 0.045, 12, false), matPurple);
      cupGroup.add(handle);

      const tagGeom = new THREE.ExtrudeGeometry(roundedRectShape(1.15, 0.34, 0.12), {
        depth: 0.09,
        bevelEnabled: true,
        bevelThickness: 0.025,
        bevelSize: 0.025,
        bevelSegments: 4
      });
      tagGeom.center();
      const tag = new THREE.Mesh(tagGeom, matPurple);
      tag.position.set(-0.48, -0.18, 0.06);
      tag.rotation.z = 0.22;
      cupGroup.add(tag);

      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.03, 16, 48), matSilver);
      ring.position.set(-0.98, 0.38, 0);
      cupGroup.add(ring);

      const shadow = createContactShadow(1.3);
      shadow.position.y = -0.85;
      group.add(shadow);
      group.add(cupGroup);
      return group;
    }

    // 2. CHAVEIROS 3D ARTICULÁVEIS / PERSONAGENS (Articulated 3D Dino/Star Charm + Metallic Ring)
    if (id === 'prod-chaveiros-3d-tabela') {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.03, 16, 48), matSilver);
      ring.position.set(0, 0.92, 0);
      group.add(ring);

      const link = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.02, 10, 24), matSilver);
      link.rotation.y = Math.PI / 2;
      link.position.set(0, 0.65, 0);
      group.add(link);

      // Sculpted 5-point star charm with bevel
      const starShape = new THREE.Shape();
      for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? 0.58 : 0.27;
        const a = (i * Math.PI) / 5 - Math.PI / 2;
        if (i === 0) starShape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else starShape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      starShape.closePath();
      const starGeom = new THREE.ExtrudeGeometry(starShape, {
        depth: 0.16,
        bevelEnabled: true,
        bevelThickness: 0.04,
        bevelSize: 0.035,
        bevelSegments: 4
      });
      starGeom.center();
      const star = new THREE.Mesh(starGeom, matPink);
      star.position.y = 0.06;
      group.add(star);

      // Articulated inner medallion
      const inner = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.26, 32), matGold);
      inner.rotation.x = Math.PI / 2;
      inner.position.y = 0.06;
      group.add(inner);

      const shadow = createContactShadow(1.0);
      shadow.position.y = -0.78;
      group.add(shadow);
      return group;
    }

    // 3. BONECO / MINIATURA 3D SOB MEDIDA (Smooth Sculpted Stylized Figure on Walnut Plinth)
    if (id === 'prod-projeto-3d') {
      const plinthProfile = [
        new THREE.Vector2(0.0, -1.05),
        new THREE.Vector2(0.82, -1.05),
        new THREE.Vector2(0.82, -0.92),
        new THREE.Vector2(0.74, -0.86),
        new THREE.Vector2(0.0, -0.86)
      ];
      const plinth = new THREE.Mesh(new THREE.LatheGeometry(plinthProfile, 48), matWood);
      group.add(plinth);

      // Smooth legs & shoes
      [-0.17, 0.17].forEach((x) => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.085, 0.62, 24), matCream);
        leg.position.set(x, -0.54, 0);
        group.add(leg);
        const shoe = new THREE.Mesh(new THREE.SphereGeometry(0.12, 20, 16), matPink);
        shoe.scale.set(0.95, 0.65, 1.35);
        shoe.position.set(x, -0.82, 0.04);
        group.add(shoe);
      });

      // Hoodie torso (Lathe)
      const torsoProfile = [
        new THREE.Vector2(0.0, -0.24),
        new THREE.Vector2(0.26, -0.22),
        new THREE.Vector2(0.3, 0.15),
        new THREE.Vector2(0.22, 0.34),
        new THREE.Vector2(0.0, 0.35)
      ];
      const torso = new THREE.Mesh(new THREE.LatheGeometry(torsoProfile, 36), matPink);
      torso.position.y = 0.02;
      group.add(torso);

      // Head + glossy eyes
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.36, 36, 32), matCream);
      head.position.y = 0.68;
      group.add(head);

      [-0.12, 0.12].forEach((x) => {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 16, 16), matDark);
        eye.position.set(x, 0.7, 0.32);
        group.add(eye);
      });

      const crown = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.22, 20), matGold);
      crown.position.set(0, 1.1, 0);
      group.add(crown);

      const shadow = createContactShadow(1.1);
      shadow.position.y = -1.07;
      group.add(shadow);
      return group;
    }

    // 4. VIDRINHO DE PERFUME / AROMATIZADOR (Lathe Glass Bottle + Gold Atomizer + Satin Bow)
    if (id === 'prod-vidrinho-perfume') {
      const bottleProfile = [
        new THREE.Vector2(0.0, -0.78),
        new THREE.Vector2(0.55, -0.78),
        new THREE.Vector2(0.62, -0.68),
        new THREE.Vector2(0.62, 0.22),
        new THREE.Vector2(0.52, 0.38),
        new THREE.Vector2(0.21, 0.48),
        new THREE.Vector2(0.21, 0.62),
        new THREE.Vector2(0.0, 0.62)
      ];
      const bottle = new THREE.Mesh(new THREE.LatheGeometry(bottleProfile, 48), matGlass);
      group.add(bottle);

      const liquid = new THREE.Mesh(new THREE.CylinderGeometry(0.51, 0.51, 0.76, 36), matPinkSoft);
      liquid.position.y = -0.26;
      group.add(liquid);

      const label = new THREE.Mesh(new THREE.CylinderGeometry(0.628, 0.628, 0.56, 48, 1, true, -0.85, 1.7), matCream);
      label.position.y = -0.22;
      group.add(label);

      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.24, 0.14, 36), matGold);
      collar.position.y = 0.55;
      group.add(collar);

      const capProfile = [
        new THREE.Vector2(0.0, 0.62),
        new THREE.Vector2(0.27, 0.62),
        new THREE.Vector2(0.28, 0.94),
        new THREE.Vector2(0.24, 0.98),
        new THREE.Vector2(0.0, 0.98)
      ];
      const cap = new THREE.Mesh(new THREE.LatheGeometry(capProfile, 36), matGold);
      group.add(cap);

      const bow = createSatinBow(matPink, 0.9);
      bow.position.set(0, 0.48, 0.23);
      group.add(bow);

      const shadow = createContactShadow(1.0);
      shadow.position.y = -0.8;
      group.add(shadow);
      return group;
    }

    // 5. CARD COM MEIA ESFERA ACRÍLICA (Beveled Card + Gold Bombom + Clear Acrylic Dome)
    if (id === 'prod-card-bombom') {
      const cardGeom = new THREE.ExtrudeGeometry(roundedRectShape(1.3, 1.8, 0.08), {
        depth: 0.03,
        bevelEnabled: true,
        bevelThickness: 0.01,
        bevelSize: 0.01,
        bevelSegments: 2
      });
      cardGeom.center();
      const card = new THREE.Mesh(cardGeom, matCream);
      group.add(card);

      const bombom = new THREE.Mesh(new THREE.SphereGeometry(0.32, 32, 32), matGold);
      bombom.position.set(0, 0.12, 0.08);
      group.add(bombom);

      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.38, 36, 24, 0, Math.PI * 2, 0, Math.PI / 2), matGlass);
      dome.rotation.x = Math.PI / 2;
      dome.position.set(0, 0.12, 0.02);
      group.add(dome);

      const shadow = createContactShadow(1.0);
      shadow.position.y = -0.95;
      group.add(shadow);
      return group;
    }

    // 6. COPOS, LONG DRINK, SQUEEZE E LASER (Realistic Lathe Tumblers & Laser Texture)
    if (category === 'copos') {
      const isSqueeze = id.includes('squeeze');
      const isLaser = id.includes('laser');

      const profile = isSqueeze
        ? [
            new THREE.Vector2(0.0, -0.92),
            new THREE.Vector2(0.46, -0.92),
            new THREE.Vector2(0.5, -0.85),
            new THREE.Vector2(0.5, 0.55),
            new THREE.Vector2(0.36, 0.72),
            new THREE.Vector2(0.36, 0.84),
            new THREE.Vector2(0.0, 0.84)
          ]
        : [
            new THREE.Vector2(0.0, -0.92),
            new THREE.Vector2(0.42, -0.92),
            new THREE.Vector2(0.45, -0.86),
            new THREE.Vector2(0.56, 0.25),
            new THREE.Vector2(0.6, 0.82),
            new THREE.Vector2(0.58, 0.86),
            new THREE.Vector2(0.54, 0.86),
            new THREE.Vector2(0.5, 0.35),
            new THREE.Vector2(0.0, 0.35)
          ];

      let cupMat = matWhite;
      if (isLaser) {
        cupMat = new THREE.MeshStandardMaterial({
          map: createLaserWrapTexture('#f4b6c9', '#e8eef2'),
          roughness: 0.35,
          metalness: 0.25
        });
      } else if (tex) {
        cupMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.32 });
      }

      const cup = new THREE.Mesh(new THREE.LatheGeometry(profile, 64), cupMat);
      group.add(cup);

      const rim = new THREE.Mesh(new THREE.TorusGeometry(isSqueeze ? 0.36 : 0.57, 0.024, 16, 64), matSilver);
      rim.rotation.x = Math.PI / 2;
      rim.position.y = isSqueeze ? 0.84 : 0.85;
      group.add(rim);

      if (isSqueeze || isLaser) {
        const lid = new THREE.Mesh(new THREE.CylinderGeometry(isSqueeze ? 0.38 : 0.58, isSqueeze ? 0.38 : 0.57, 0.16, 48), matDark);
        lid.position.y = isSqueeze ? 0.92 : 0.9;
        group.add(lid);
        if (isSqueeze) {
          const loop = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.035, 12, 32), matDark);
          loop.position.y = 1.12;
          group.add(loop);
        }
      }

      const shadow = createContactShadow(0.95);
      shadow.position.y = -0.95;
      group.add(shadow);
      return group;
    }

    // 7. CADERNOS & KIT ESCOLAR (Beveled Hardcover + Recessed Pages + Twin-Loop Gold Wire-o + Pen)
    if (category === 'cadernos' || category === 'escolar') {
      const coverGeom = new THREE.ExtrudeGeometry(roundedRectShape(1.36, 1.84, 0.06), {
        depth: 0.04,
        bevelEnabled: true,
        bevelThickness: 0.015,
        bevelSize: 0.015,
        bevelSegments: 3
      });
      coverGeom.center();

      const frontCover = new THREE.Mesh(coverGeom, matPinkSoft);
      frontCover.position.z = 0.08;
      group.add(frontCover);

      const backCover = new THREE.Mesh(coverGeom, matPinkSoft);
      backCover.position.z = -0.08;
      group.add(backCover);

      if (tex) {
        const art = new THREE.Mesh(new THREE.PlaneGeometry(1.22, 1.7), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.4 }));
        art.position.z = 0.12;
        group.add(art);
      }

      const pages = new THREE.Mesh(new THREE.BoxGeometry(1.26, 1.76, 0.13), matWhite);
      pages.position.x = 0.03;
      group.add(pages);

      // Twin-loop wire-o rings
      for (let i = -6; i <= 6; i++) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.02, 12, 28), matGold);
        ring.position.set(-0.68, i * 0.13, 0);
        ring.rotation.y = Math.PI / 2;
        group.add(ring);
      }

      // Matching gold pen
      const pen = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.038, 1.45, 24), matGold);
      pen.position.set(0.95, -0.05, 0.04);
      group.add(pen);

      const shadow = createContactShadow(1.25);
      shadow.position.y = -1.02;
      group.add(shadow);
      return group;
    }

    // 8. LEMBRANCINHAS / CAIXINHA MILK (Gable-top box + Satin ribbon + Sculpted bow)
    if (category === 'lembrancinhas') {
      const box = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.15, 1.05), matPinkSoft);
      box.position.y = -0.22;
      group.add(box);

      // Gable roof prism
      const roof = new THREE.Mesh(new THREE.ConeGeometry(0.75, 0.55, 4), matPinkSoft);
      roof.rotation.y = Math.PI / 4;
      roof.position.y = 0.62;
      group.add(roof);

      const crimp = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.14, 0.08), matCream);
      crimp.position.y = 0.88;
      group.add(crimp);

      const rib = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.18, 1.08), matPink);
      rib.position.y = 0.28;
      group.add(rib);

      const bow = createSatinBow(matPink, 1.15);
      bow.position.set(0, 0.34, 0.56);
      group.add(bow);

      const shadow = createContactShadow(1.1);
      shadow.position.y = -0.82;
      group.add(shadow);
      return group;
    }

    // 9. PAPELARIA / QUADRO PERSONALIZADO (Beveled Frame + Passe-partout + Art)
    const frameGeom = new THREE.ExtrudeGeometry(roundedRectShape(1.56, 1.9, 0.04), {
      depth: 0.1,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.02,
      bevelSegments: 2
    });
    frameGeom.center();
    const frame = new THREE.Mesh(frameGeom, matDark);
    group.add(frame);

    const matboard = new THREE.Mesh(new THREE.PlaneGeometry(1.38, 1.72), matCream);
    matboard.position.z = 0.072;
    group.add(matboard);

    const artMat = tex
      ? new THREE.MeshStandardMaterial({ map: tex, roughness: 0.35 })
      : matPinkSoft;
    const art = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 1.52), artMat);
    art.position.z = 0.075;
    group.add(art);

    const shadow = createContactShadow(1.15);
    shadow.position.y = -1.04;
    group.add(shadow);
    return group;
  }

  function openProduct3DViewer(product) {
    const modal = document.getElementById('viewer-3d-modal');
    const canvas = document.getElementById('viewer-3d-canvas');
    const titleEl = document.getElementById('viewer-3d-title');
    const statusEl = document.getElementById('viewer-ar-status');
    const videoEl = document.getElementById('viewer-ar-video');
    if (!modal || !canvas || typeof THREE === 'undefined') return;

    titleEl.textContent = product.name;
    modal.classList.remove('hidden');
    if (statusEl) statusEl.classList.add('hidden');
    if (videoEl) videoEl.classList.add('hidden');

    if (!renderer) {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.15;
      renderer.outputEncoding = THREE.sRGBEncoding;

      scene = new THREE.Scene();
      scene.environment = getStudioEnvMap(renderer);

      camera = new THREE.PerspectiveCamera(38, canvas.clientWidth / canvas.clientHeight, 0.1, 50);
      camera.position.set(0.4, 0.65, 3.7);

      const hemi = new THREE.HemisphereLight(0xffffff, 0xf3ede4, 0.65);
      scene.add(hemi);

      const keyLight = new THREE.DirectionalLight(0xffffff, 0.9);
      keyLight.position.set(4, 6, 5);
      scene.add(keyLight);

      const rimLight = new THREE.DirectionalLight(0xffeaf2, 0.45);
      rimLight.position.set(-4, 3, -4);
      scene.add(rimLight);

      if (THREE.OrbitControls) {
        controls = new THREE.OrbitControls(camera, renderer.domElement);
        controls.enableDamping = true;
        controls.dampingFactor = 0.05;
        controls.minDistance = 2.2;
        controls.maxDistance = 6.0;
        controls.autoRotate = true;
        controls.autoRotateSpeed = 1.25;
      }
    }

    const w = canvas.parentElement.clientWidth || 420;
    const h = canvas.parentElement.clientHeight || 340;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);

    if (currentMesh) {
      scene.remove(currentMesh);
    }

    const modelUrl = (product.modelUrl || '').trim();
    if (modelUrl && (modelUrl.endsWith('.glb') || modelUrl.endsWith('.gltf') || modelUrl.endsWith('.stl'))) {
      loadExternalModel(modelUrl, product);
    } else {
      currentMesh = buildProductMesh(product);
      scene.add(currentMesh);
    }

    if (controls) {
      controls.target.set(0, 0, 0);
      controls.update();
    }

    if (animFrameId) cancelAnimationFrame(animFrameId);
    function loop() {
      animFrameId = requestAnimationFrame(loop);
      if (controls) controls.update();
      renderer.render(scene, camera);
    }
    loop();
  }

  function normalizeAndAttachModel(obj) {
    const box = new THREE.Box3().setFromObject(obj);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const maxDim = Math.max(size.x, size.y, size.z) || 1;
    const scale = 1.9 / maxDim;
    obj.scale.multiplyScalar(scale);
    obj.position.sub(center.multiplyScalar(scale));

    const wrap = new THREE.Group();
    wrap.add(obj);
    const shadow = createContactShadow(1.1);
    shadow.position.y = -(size.y * scale) / 2 - 0.04;
    wrap.add(shadow);

    if (currentMesh) scene.remove(currentMesh);
    currentMesh = wrap;
    scene.add(currentMesh);
  }

  function loadExternalModel(url, fallbackProduct) {
    const lower = url.toLowerCase();
    const onError = (err) => {
      console.warn('Falha ao carregar modelo 3D externo, usando prévia local:', err);
      if (currentMesh) scene.remove(currentMesh);
      currentMesh = buildProductMesh(fallbackProduct);
      scene.add(currentMesh);
    };

    if ((lower.endsWith('.glb') || lower.endsWith('.gltf')) && THREE.GLTFLoader) {
      const loader = new THREE.GLTFLoader();
      loader.load(url, (gltf) => normalizeAndAttachModel(gltf.scene), undefined, onError);
      return;
    }

    if (lower.endsWith('.stl') && THREE.STLLoader) {
      const loader = new THREE.STLLoader();
      loader.load(url, (geometry) => {
        geometry.computeVertexNormals();
        const mat = new THREE.MeshStandardMaterial({ color: 0xf7cadb, roughness: 0.35, metalness: 0.05 });
        const mesh = new THREE.Mesh(geometry, mat);
        mesh.rotation.x = -Math.PI / 2;
        normalizeAndAttachModel(mesh);
      }, undefined, onError);
      return;
    }

    onError(new Error('Loader indisponível'));
  }

  async function toggleARCamera(enable) {
    const videoEl = document.getElementById('viewer-ar-video');
    const statusEl = document.getElementById('viewer-ar-status');
    if (!videoEl || !statusEl) return;

    if (!enable) {
      if (arStream) {
        arStream.getTracks().forEach((t) => t.stop());
        arStream = null;
      }
      videoEl.srcObject = null;
      videoEl.classList.add('hidden');
      statusEl.classList.add('hidden');
      return;
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      statusEl.textContent = 'Câmera indisponível neste navegador ou em arquivo local (file://). Publique em HTTPS para ativar a Realidade Aumentada.';
      statusEl.classList.remove('hidden');
      return;
    }

    try {
      arStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false
      });
      videoEl.srcObject = arStream;
      videoEl.classList.remove('hidden');
      statusEl.textContent = 'Modo Câmera RA ativo: aponte para sua mesa e gire o produto 3D com o dedo.';
      statusEl.classList.remove('hidden');
    } catch (err) {
      statusEl.textContent = 'Permissão de câmera negada ou bloqueada em file://. Em um link HTTPS (site publicado), a câmera abre automaticamente.';
      statusEl.classList.remove('hidden');
    }
  }

  function closeProduct3DViewer() {
    const modal = document.getElementById('viewer-3d-modal');
    if (modal) modal.classList.add('hidden');
    if (animFrameId) {
      cancelAnimationFrame(animFrameId);
      animFrameId = null;
    }
    toggleARCamera(false);
  }

  global.MundoMagico3DViewer = {
    open: openProduct3DViewer,
    close: closeProduct3DViewer,
    toggleAR: toggleARCamera
  };
})(window);
