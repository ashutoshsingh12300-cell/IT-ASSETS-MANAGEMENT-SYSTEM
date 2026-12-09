/**
 * IT Asset & License Hub - Hero 3D Canvas
 * Three.js particle network, wireframe icosahedron, fog, and mouse parallax.
 * Auto-throttles particles if FPS drops below 40.
 * Pauses automatically when Slide 1 is not active.
 */

(function () {
  'use strict';

  var Hero3D = {
    canvas: null,
    renderer: null,
    scene: null,
    camera: null,
    animId: null,
    isRunning: false,
    particles: [],
    particleCount: 75,
    maxLineDistance: 11,
    pointsMesh: null,
    linesMesh: null,
    icoGroup: null,
    targetMouseX: 0,
    targetMouseY: 0,
    currentMouseX: 0,
    currentMouseY: 0,
    fpsHistory: [],
    lastFpsCheck: 0,
    frameCount: 0,
    throttled: false,

    init: function (canvasElement) {
      if (!window.THREE) {
        console.warn('Three.js not loaded. Hero 3D disabled.');
        return;
      }

      this.canvas = canvasElement || document.getElementById('hero-3d-canvas');
      if (!this.canvas) return;

      var width = this.canvas.clientWidth || window.innerWidth;
      var height = this.canvas.clientHeight || window.innerHeight;

      // Scene & Fog
      this.scene = new THREE.Scene();
      this.scene.fog = new THREE.FogExp2(0x070b14, 0.018);

      // Camera
      this.camera = new THREE.PerspectiveCamera(55, width / height, 0.1, 1000);
      this.camera.position.z = 45;

      // Renderer
      try {
        this.renderer = new THREE.WebGLRenderer({
          canvas: this.canvas,
          antialias: true,
          alpha: true,
          powerPreference: 'high-performance'
        });
      } catch (e) {
        console.warn('WebGL initialization failed:', e);
        return;
      }

      this.renderer.setSize(width, height, false);
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.setClearColor(0x000000, 0);

      this.buildCenterIcosahedron();
      this.buildParticleNetwork();
      this.bindEvents();

      this.resume();
    },

    buildCenterIcosahedron: function () {
      this.icoGroup = new THREE.Group();

      // Outer wireframe icosahedron (Cyan / Indigo glow)
      var outerGeo = new THREE.IcosahedronGeometry(9, 1);
      var outerMat = new THREE.MeshBasicMaterial({
        color: 0x6366f1, // Indigo
        wireframe: true,
        transparent: true,
        opacity: 0.38
      });
      var outerMesh = new THREE.Mesh(outerGeo, outerMat);
      this.icoGroup.add(outerMesh);

      // Inner glowing octahedron (Cyan accent)
      var innerGeo = new THREE.OctahedronGeometry(5.5, 0);
      var innerMat = new THREE.MeshBasicMaterial({
        color: 0x06b6d4, // Cyan
        wireframe: true,
        transparent: true,
        opacity: 0.55
      });
      var innerMesh = new THREE.Mesh(innerGeo, innerMat);
      this.icoGroup.add(innerMesh);

      // Core point light for subtle ambient highlight
      var coreGeo = new THREE.SphereGeometry(1.2, 16, 16);
      var coreMat = new THREE.MeshBasicMaterial({
        color: 0xa855f7, // Violet
        transparent: true,
        opacity: 0.6
      });
      var coreMesh = new THREE.Mesh(coreGeo, coreMat);
      this.icoGroup.add(coreMesh);

      this.scene.add(this.icoGroup);
    },

    buildParticleNetwork: function () {
      // Remove previous meshes if re-initializing
      if (this.pointsMesh) this.scene.remove(this.pointsMesh);
      if (this.linesMesh) this.scene.remove(this.linesMesh);

      this.particles = [];
      var posArray = new Float32Array(this.particleCount * 3);

      for (var i = 0; i < this.particleCount; i++) {
        var x = (Math.random() - 0.5) * 80;
        var y = (Math.random() - 0.5) * 50;
        var z = (Math.random() - 0.5) * 45;

        posArray[i * 3] = x;
        posArray[i * 3 + 1] = y;
        posArray[i * 3 + 2] = z;

        this.particles.push({
          pos: new THREE.Vector3(x, y, z),
          vel: new THREE.Vector3(
            (Math.random() - 0.5) * 0.05,
            (Math.random() - 0.5) * 0.05,
            (Math.random() - 0.5) * 0.05
          )
        });
      }

      // Point cloud
      var pointsGeo = new THREE.BufferGeometry();
      pointsGeo.setAttribute('position', new THREE.BufferAttribute(posArray, 3));

      var pointsMat = new THREE.PointsMaterial({
        color: 0x38bdf8,
        size: 1.6,
        transparent: true,
        opacity: 0.75,
        blending: THREE.AdditiveBlending
      });
      this.pointsMesh = new THREE.Points(pointsGeo, pointsMat);
      this.scene.add(this.pointsMesh);

      // Dynamic lines buffer: max connections per particle
      var maxLines = Math.floor(this.particleCount * (this.particleCount - 1) / 2);
      // Clamp buffer allocation for performance
      var bufferLineCount = Math.min(maxLines, 600);
      var linePositions = new Float32Array(bufferLineCount * 6);

      var linesGeo = new THREE.BufferGeometry();
      linesGeo.setAttribute('position', new THREE.BufferAttribute(linePositions, 3));
      linesGeo.setDrawRange(0, 0);

      var linesMat = new THREE.LineBasicMaterial({
        color: 0x6366f1,
        transparent: true,
        opacity: 0.22,
        blending: THREE.AdditiveBlending
      });
      this.linesMesh = new THREE.LineSegments(linesGeo, linesMat);
      this.scene.add(this.linesMesh);
    },

    bindEvents: function () {
      var self = this;

      // Mouse Parallax
      window.addEventListener('mousemove', function (e) {
        var nx = (e.clientX / window.innerWidth) - 0.5;
        var ny = (e.clientY / window.innerHeight) - 0.5;
        self.targetMouseX = nx * 8;
        self.targetMouseY = -ny * 5;
      }, { passive: true });

      // Window resize
      window.addEventListener('resize', function () {
        self.handleResize();
      }, { passive: true });

      // Parent container resize observer
      if (window.ResizeObserver && this.canvas) {
        var ro = new ResizeObserver(function () {
          self.handleResize();
        });
        if (this.canvas.parentElement) {
          ro.observe(this.canvas.parentElement);
        }
      }

      // Tab visibility
      document.addEventListener('visibilitychange', function () {
        if (document.hidden) {
          self.pause();
        } else if (window.SlideEngine && window.SlideEngine.currentSlideIndex === 1) {
          self.resume();
        }
      });
    },

    handleResize: function () {
      if (!this.canvas || !this.renderer || !this.camera) return;
      var parent = this.canvas.parentElement;
      var width = (parent && parent.clientWidth) || this.canvas.clientWidth || window.innerWidth;
      var height = (parent && parent.clientHeight) || this.canvas.clientHeight || window.innerHeight;
      this.camera.aspect = width / height;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(width, height, false);
    },

    checkFps: function (now) {
      if (!this.lastFpsCheck) {
        this.lastFpsCheck = now;
        return;
      }
      this.frameCount++;
      var elapsed = now - this.lastFpsCheck;
      if (elapsed >= 1000) {
        var fps = (this.frameCount * 1000) / elapsed;
        this.frameCount = 0;
        this.lastFpsCheck = now;

        // Auto-throttle if frame rate drops below 40 FPS
        if (fps < 40 && !this.throttled && this.particleCount > 40) {
          console.warn('FPS below 40 (' + Math.round(fps) + '). Reducing particles for performance.');
          this.particleCount = 38;
          this.throttled = true;
          this.buildParticleNetwork();
        }
      }
    },

    update: function (now) {
      if (!this.isRunning) return;

      this.checkFps(now);

      var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (window.SlideEngine && window.SlideEngine.reducedMotion) {
        reducedMotion = true;
      }

      // Parallax easing
      if (!reducedMotion) {
        this.currentMouseX += (this.targetMouseX - this.currentMouseX) * 0.05;
        this.currentMouseY += (this.targetMouseY - this.currentMouseY) * 0.05;
        this.camera.position.x = this.currentMouseX;
        this.camera.position.y = this.currentMouseY;
      } else {
        this.camera.position.x = 0;
        this.camera.position.y = 0;
      }
      this.camera.lookAt(0, 0, 0);

      // Rotate center icosahedron
      if (this.icoGroup) {
        var speedMultiplier = reducedMotion ? 0.2 : 1.0;
        this.icoGroup.rotation.x += 0.0025 * speedMultiplier;
        this.icoGroup.rotation.y += 0.004 * speedMultiplier;
        this.icoGroup.rotation.z += 0.0015 * speedMultiplier;
      }

      // Update particles and connection lines
      if (this.pointsMesh && this.linesMesh) {
        var posAttr = this.pointsMesh.geometry.attributes.position;
        var linePosAttr = this.linesMesh.geometry.attributes.position;
        var lineArray = linePosAttr.array;
        var lineVertexIndex = 0;
        var maxLines = lineArray.length / 6;

        var halfW = 42, halfH = 26, halfD = 24;

        for (var i = 0; i < this.particleCount; i++) {
          var p = this.particles[i];

          if (!reducedMotion) {
            p.pos.add(p.vel);

            // Boundary wrapping
            if (p.pos.x > halfW) p.pos.x = -halfW;
            else if (p.pos.x < -halfW) p.pos.x = halfW;

            if (p.pos.y > halfH) p.pos.y = -halfH;
            else if (p.pos.y < -halfH) p.pos.y = halfH;

            if (p.pos.z > halfD) p.pos.z = -halfD;
            else if (p.pos.z < -halfD) p.pos.z = halfD;
          }

          posAttr.setXYZ(i, p.pos.x, p.pos.y, p.pos.z);

          // Find nearby neighbors to draw connecting lines
          for (var j = i + 1; j < this.particleCount; j++) {
            if (lineVertexIndex >= maxLines) break;

            var p2 = this.particles[j];
            var dx = p.pos.x - p2.pos.x;
            var dy = p.pos.y - p2.pos.y;
            var dz = p.pos.z - p2.pos.z;
            var distSq = dx * dx + dy * dy + dz * dz;

            if (distSq < this.maxLineDistance * this.maxLineDistance) {
              var idx = lineVertexIndex * 6;
              lineArray[idx] = p.pos.x;
              lineArray[idx + 1] = p.pos.y;
              lineArray[idx + 2] = p.pos.z;
              lineArray[idx + 3] = p2.pos.x;
              lineArray[idx + 4] = p2.pos.y;
              lineArray[idx + 5] = p2.pos.z;
              lineVertexIndex++;
            }
          }
        }

        posAttr.needsUpdate = true;
        this.linesMesh.geometry.setDrawRange(0, lineVertexIndex * 2);
        linePosAttr.needsUpdate = true;
      }

      this.renderer.render(this.scene, this.camera);
    },

    pause: function () {
      if (!this.isRunning) return;
      this.isRunning = false;
      if (this.animId) {
        cancelAnimationFrame(this.animId);
        this.animId = null;
      }
    },

    resume: function () {
      if (this.isRunning) return;
      this.isRunning = true;
      this.lastFpsCheck = performance.now();
      this.frameCount = 0;
      var self = this;

      function loop(time) {
        if (!self.isRunning) return;
        self.update(time);
        self.animId = requestAnimationFrame(loop);
      }
      this.animId = requestAnimationFrame(loop);
    }
  };

  window.Hero3D = Hero3D;
})();
