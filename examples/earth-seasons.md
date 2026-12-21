---
template: sheet
theme: auto
lang: zh-Hant
title: 地球的四季是怎麼來的
subtitle: 地軸傾斜 23.4°，讓南北半球輪流曬到比較直射的陽光
file: earth-seasons
cols: 2
---
四季不是地球離太陽時遠時近。真正的原因是地軸傾斜 23.4°：地球繞太陽時，南北半球輪流傾向太陽。

## A 3D 看一看：傾斜的地軸繞著太陽轉 {span=2}
```html
<div class="vibe-3d" id="scene-earth" style="aspect-ratio: 16 / 10; min-height: 320px"></div>
<p style="margin: 10px 0 0; font-size: 13px; line-height: 1.55; color: var(--ink-2)">黃色是太陽，藍色是地球。細線是公轉軌道；穿過地球的直線是地軸，它始終傾斜 23.4°，不會跟著公轉改變方向。拖曳畫面可以從別的角度看。</p>
<script>
Vibe3D.mount('#scene-earth', ({ THREE, scene, camera, onFrame, color }) => {
  camera.position.set(0, 4.4, 7.0);

  // 太陽
  const sun = new THREE.Mesh(
    new THREE.SphereGeometry(0.9, 32, 24),
    new THREE.MeshBasicMaterial({ color: color('--warn') })
  );
  scene.add(sun);
  const sunlight = new THREE.PointLight(0xfff2d8, 1.2, 0, 0);
  scene.add(sunlight);

  // 公轉軌道
  const R = 3.4;
  const pts = [];
  for (let i = 0; i <= 96; i++) {
    const a = i / 96 * Math.PI * 2;
    pts.push(new THREE.Vector3(Math.cos(a) * R, 0, Math.sin(a) * R));
  }
  scene.add(new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(pts),
    new THREE.LineBasicMaterial({ color: color('--ink-3'), transparent: true, opacity: 0.7 })
  ));

  // 地球：holder 沿軌道移動；tilt 讓地軸傾斜 23.4°
  const holder = new THREE.Group();
  scene.add(holder);
  const tilt = new THREE.Group();
  tilt.rotation.z = THREE.MathUtils.degToRad(23.4);
  holder.add(tilt);

  const earth = new THREE.Mesh(
    new THREE.SphereGeometry(0.55, 32, 24),
    new THREE.MeshStandardMaterial({ color: color('--accent'), roughness: 0.55, metalness: 0.05 })
  );
  tilt.add(earth);

  const equator = new THREE.Mesh(
    new THREE.TorusGeometry(0.55, 0.015, 8, 64),
    new THREE.MeshBasicMaterial({ color: color('--paper') })
  );
  equator.rotation.x = Math.PI / 2;
  tilt.add(equator);

  const axis = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, -1.05, 0), new THREE.Vector3(0, 1.05, 0)]),
    new THREE.LineBasicMaterial({ color: color('--ink') })
  );
  tilt.add(axis);

  onFrame((t, dt) => {
    const a = t * 0.25;
    holder.position.set(Math.cos(a) * R, 0, Math.sin(a) * R);
    earth.rotation.y += dt * 1.1;
  });
});
</script>
```

## B 北半球的夏天和冬天
| 項目 | 夏天（約 6 月） | 冬天（約 12 月） |
|---|---|---|
| 地軸傾向 | 北半球傾向太陽 | 北半球背向太陽 |
| 陽光入射 | 比較直射，能量集中 | 比較斜射，能量分散 |
| 白天長度 | 白天比夜晚長 | 白天比夜晚短 |

## C 最常見的誤解
```callout warn 離太陽近，所以熱？
不是。地球軌道接近圓形，而且北半球夏天時，地球其實離太陽比較遠。決定冷熱的是陽光照射的角度。
```
