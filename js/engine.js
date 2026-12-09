/**
 * IT Asset & License Hub - Slide Engine
 * 3D GSAP Transitions, Keyboard/Swipe/Button navigation,
 * Progress bar, dot indicators, hash routing, reduced-motion toggle,
 * and 3D card tilt/glare interactions.
 */

(function () {
  'use strict';

  var SlideEngine = {
    currentSlideIndex: 1,
    totalSlides: 14,
    slides: [],
    isTransitioning: false,
    reducedMotion: false,
    touchStartX: 0,
    touchStartY: 0,
    currentTourIndex: 0,
    tourAutoPlayTimer: null,
    tourAutoPlayActive: false,
    videoEl: null,
    videoFallbackTimer: null,
    notesVisible: false,
    overviewVisible: false,
    shortcutsVisible: false,
    timerSeconds: 0,
    timerInterval: null,
    timerRunning: true,
    closingCanvasAnim: null,

    init: function () {
      // Check for ?print mode in URL
      if (window.location.search && window.location.search.indexOf('print') !== -1) {
        document.body.classList.add('print-mode');
      }

      this.checkReducedMotionPreference();
      this.slides = Array.from(document.querySelectorAll('.slide'));
      this.totalSlides = this.slides.length || (window.CONTENT && window.CONTENT.slides ? window.CONTENT.slides.length : 14);

      this.populateDynamicContent();
      this.renderControls();
      this.bindEvents();
      this.initCards3DTilt();

      // Read initial hash or default to 1
      var initialSlide = 1;
      if (window.location.hash) {
        var hashVal = parseInt(window.location.hash.replace('#', ''), 10);
        if (!isNaN(hashVal) && hashVal >= 1 && hashVal <= this.totalSlides) {
          initialSlide = hashVal;
        }
      }

      this.goToSlide(initialSlide, 0, true);

      // Initialize 3D Hero canvas if available
      if (window.Hero3D) {
        window.Hero3D.init();
      }
    },

    checkReducedMotionPreference: function () {
      var mediaQuery = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
      this.reducedMotion = !!(mediaQuery && mediaQuery.matches);
    },

    populateDynamicContent: function () {
      var content = window.CONTENT;
      if (!content) return;

      // Project & Meta bindings
      var textBindings = {
        '#hero-welcome-label': content.project.welcomeLabel,
        '#hero-title': content.project.title,
        '#hero-subtitle': content.project.subtitle,
        '#hero-tagline': content.project.tagline,
        '#hero-college': content.meta.college,
        '#hero-course': content.meta.course,
        '#hero-lead': content.meta.lead,
        '#hero-start-hint-text': content.project.startHint
      };

      for (var selector in textBindings) {
        var el = document.querySelector(selector);
        if (el && textBindings[selector]) {
          el.textContent = textBindings[selector];
        }
      }

      // Populate Team Cards dynamically on Slide 2
      this.renderTeamCards();

      // Populate Slides 3, 4, and 5
      this.renderSlide3ProblemCards();
      this.renderSlide4Comparison();
      this.renderSlide5Orbit();

      // Populate Slides 6, 7, 8, and 9
      this.renderSlide6Features();
      this.renderSlide7HowItWorks();
      this.renderSlide8Architecture();
      this.renderSlide9Database();

      // Populate Slides 10 and 11
      this.renderSlide10Tour();
      this.renderSlide11Video();

      // Populate Slides 12, 13, and 14
      this.renderSlide12Security();
      this.renderSlide13Evaluation();
      this.renderSlide14Closing();

      // Presenter tools setup
      this.initPresenterTools();
    },

    renderSlide6Features: function () {
      var grid = document.getElementById('features-flip-grid');
      var content = window.CONTENT && window.CONTENT.slide6;
      if (!grid || !content || !content.cards) return;

      grid.innerHTML = '';

      var icons = [
        '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>',
        '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4"/></svg>',
        '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>',
        '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="17" y1="8" x2="23" y2="14"/><line x1="23" y1="8" x2="17" y2="14"/></svg>',
        '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>',
        '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>',
        '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>',
        '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
        '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="2" width="16" height="20" rx="2" ry="2"/><line x1="9" y1="22" x2="9" y2="2"/><line x1="15" y1="22" x2="15" y2="2"/><line x1="4" y1="12" x2="20" y2="12"/></svg>',
        '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>'
      ];

      content.cards.forEach(function (card, index) {
        var el = document.createElement('div');
        el.className = 'flip-card';
        el.dataset.cardIndex = index;

        var pointsHtml = card.details.map(function (pt) {
          return '<li class="flip-point"><span class="point-dot"></span><span>' + pt + '</span></li>';
        }).join('');

        el.innerHTML = [
          '<div class="flip-card-inner">',
          '  <!-- Front -->',
          '  <div class="flip-card-front">',
          '    <div class="flip-card-top">',
          '      <div class="flip-card-icon">' + (icons[index] || icons[0]) + '</div>',
          '      <span class="flip-card-num">' + card.num + '</span>',
          '    </div>',
          '    <div>',
          '      <h3 class="flip-card-title">' + card.title + '</h3>',
          '      <p class="flip-card-line">' + card.frontLine + '</p>',
          '    </div>',
          '    <div class="flip-card-footer">',
          '      <span class="flip-indicator">Flip &olarr;</span>',
          '    </div>',
          '  </div>',
          '  <!-- Back -->',
          '  <div class="flip-card-back">',
          '    <div class="flip-back-header">',
          '      <h4 class="flip-back-title">' + card.title + '</h4>',
          '    </div>',
          '    <ul class="flip-card-points">',
          pointsHtml,
          '    </ul>',
          '  </div>',
          '</div>'
        ].join('\n');

        // Toggle flipped on click
        el.addEventListener('click', function () {
          el.classList.toggle('flipped');
        });

        grid.appendChild(el);
      });
    },

    renderSlide7HowItWorks: function () {
      var content = window.CONTENT && window.CONTENT.slide7;
      if (!content) return;

      var hwContainer = document.getElementById('flow-hardware-nodes');
      var licContainer = document.getElementById('flow-license-nodes');

      if (hwContainer && content.assetFlow && content.assetFlow.nodes) {
        hwContainer.innerHTML = '';
        content.assetFlow.nodes.forEach(function (n, i) {
          var item = document.createElement('div');
          item.className = 'flow-node-item active';
          item.innerHTML = [
            '<div class="flow-node-circle">' + (i + 1) + '</div>',
            '<span class="flow-node-label">' + n.label + '</span>',
            '<span class="flow-node-sub">' + n.desc + '</span>'
          ].join('');
          hwContainer.appendChild(item);
        });
      }

      if (licContainer && content.licenseFlow && content.licenseFlow.nodes) {
        licContainer.innerHTML = '';
        content.licenseFlow.nodes.forEach(function (n, i) {
          var item = document.createElement('div');
          item.className = 'flow-node-item active';
          item.innerHTML = [
            '<div class="flow-node-circle">' + (i + 1) + '</div>',
            '<span class="flow-node-label">' + n.label + '</span>',
            '<span class="flow-node-sub">' + n.desc + '</span>'
          ].join('');
          licContainer.appendChild(item);
        });
      }

      // Replay button listener
      var replayBtn = document.getElementById('btn-replay-offboard');
      var self = this;
      if (replayBtn) {
        replayBtn.addEventListener('click', function () {
          self.playOffboardingAnimation();
        });
      }
    },

    playOffboardingAnimation: function () {
      if (!window.gsap) return;

      var empBadge = document.getElementById('emp-status-badge');
      var depotCounter = document.getElementById('depot-counter');
      var depotBox = document.getElementById('returned-depot-box');
      var assets = document.querySelectorAll('.flying-asset');

      // Reset
      gsap.killTweensOf(assets);
      gsap.set(assets, { x: 0, y: 0, opacity: 1, scale: 1 });
      if (empBadge) {
        empBadge.textContent = 'Active Employee';
        empBadge.classList.remove('deactivated');
      }
      if (depotCounter) {
        depotCounter.textContent = '0 / 4 Reclaimed';
        depotCounter.style.background = '';
      }
      if (depotBox) {
        depotBox.style.boxShadow = '';
        depotBox.style.borderColor = '';
      }

      var tl = gsap.timeline();

      // Split and fly across corridor into depot box
      tl.to(assets, {
        duration: 0.85,
        x: function (index) {
          return 340 + (index * 20);
        },
        y: function (index) {
          return (index % 2 === 0 ? -12 : 12);
        },
        scale: 0.8,
        opacity: 0.9,
        stagger: 0.1,
        ease: 'power2.inOut'
      }, 0.2);

      // Settle inside depot box and vanish into inventory
      tl.to(assets, {
        duration: 0.35,
        scale: 0.2,
        opacity: 0,
        stagger: 0.06,
        ease: 'power2.in'
      }, 1.05);

      // Deactivate employee and glow depot box
      tl.add(function () {
        if (empBadge) {
          empBadge.textContent = 'Offboarded & Deactivated';
          empBadge.classList.add('deactivated');
        }
        if (depotCounter) {
          depotCounter.textContent = '4 / 4 Reclaimed ✓';
          depotCounter.style.background = 'rgba(16, 185, 129, 0.35)';
        }
        if (depotBox) {
          depotBox.style.borderColor = '#10b981';
          depotBox.style.boxShadow = '0 0 25px rgba(16, 185, 129, 0.45)';
        }
      }, 1.35);
    },

    renderSlide8Architecture: function () {
      var container = document.getElementById('tech-chips-row');
      var content = window.CONTENT && window.CONTENT.slide8;
      if (!container || !content || !content.techChips) return;

      container.innerHTML = '';
      content.techChips.forEach(function (chip) {
        var el = document.createElement('div');
        el.className = 'tech-chip';
        el.innerHTML = '<span class="tech-chip-dot"></span><span>' + chip + '</span>';
        container.appendChild(el);
      });
    },

    renderSlide9Database: function () {
      var content = window.CONTENT && window.CONTENT.slide9;
      if (!content || !content.tables || !content.relations) return;

      var grid = document.getElementById('erd-tables-grid');
      var svgCanvas = document.getElementById('erd-svg-canvas');
      if (!grid || !svgCanvas) return;

      grid.innerHTML = '';
      svgCanvas.innerHTML = '';

      // Define 8 table positions in balanced 4x2 grid (1000x480 coordinate space)
      var tableCoords = {
        Department:     { x: 135, y: 110, pctX: 13.5, pctY: 23 },
        HardwareAsset:  { x: 380, y: 110, pctX: 38.0, pctY: 23 },
        SaaSLicense:    { x: 620, y: 110, pctX: 62.0, pctY: 23 },
        Vendor:         { x: 865, y: 110, pctX: 86.5, pctY: 23 },
        User:           { x: 135, y: 365, pctX: 13.5, pctY: 76 },
        MaintenanceLog: { x: 380, y: 365, pctX: 38.0, pctY: 76 },
        LicenseSeat:    { x: 620, y: 365, pctX: 62.0, pctY: 76 },
        AuditLog:       { x: 865, y: 365, pctX: 86.5, pctY: 76 }
      };

      // Draw SVG relationship lines
      content.relations.forEach(function (rel, index) {
        var fromCoord = tableCoords[rel.from];
        var toCoord = tableCoords[rel.to];
        if (!fromCoord || !toCoord) return;

        var line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        line.setAttribute('x1', String(fromCoord.x));
        line.setAttribute('y1', String(fromCoord.y));
        line.setAttribute('x2', String(toCoord.x));
        line.setAttribute('y2', String(toCoord.y));
        line.setAttribute('class', 'erd-rel-line ' + (rel.type === 'M:N' ? 'rel-manytomany' : 'rel-1tomany'));
        line.setAttribute('id', 'rel-line-' + index);
        line.dataset.from = rel.from;
        line.dataset.to = rel.to;
        svgCanvas.appendChild(line);
      });

      // Render 8 3D table tiles
      content.tables.forEach(function (tbl) {
        var coord = tableCoords[tbl.id] || { pctX: 50, pctY: 50 };
        var tile = document.createElement('div');
        tile.className = 'erd-table-tile';
        tile.id = 'erd-table-' + tbl.id;
        tile.dataset.tableId = tbl.id;
        tile.style.left = coord.pctX + '%';
        tile.style.top = coord.pctY + '%';

        var fieldsHtml = tbl.fields.map(function (f) {
          var cls = '';
          if (f.indexOf('(PK)') !== -1) cls = 'erd-field-pk';
          else if (f.indexOf('(FK)') !== -1) cls = 'erd-field-fk';
          return '<li class="erd-field-item ' + cls + '">' + f + '</li>';
        }).join('');

        tile.innerHTML = [
          '<div class="erd-table-header">',
          '  <h4 class="erd-table-name">' + tbl.name + '</h4>',
          '  <span class="erd-table-tag">' + tbl.tag + '</span>',
          '</div>',
          '<ul class="erd-table-fields">',
          fieldsHtml,
          '</ul>'
        ].join('\n');

        // Hover effect: highlight connected lines & dim others
        tile.addEventListener('mouseenter', function () {
          var lines = document.querySelectorAll('.erd-rel-line');
          lines.forEach(function (l) {
            if (l.dataset.from === tbl.id || l.dataset.to === tbl.id) {
              l.classList.add('highlight');
              l.classList.remove('dimmed');
            } else {
              l.classList.add('dimmed');
              l.classList.remove('highlight');
            }
          });
        });

        tile.addEventListener('mouseleave', function () {
          var lines = document.querySelectorAll('.erd-rel-line');
          lines.forEach(function (l) {
            l.classList.remove('highlight');
            l.classList.remove('dimmed');
          });
        });

        grid.appendChild(tile);
      });
    },

    renderSlide10Tour: function () {
      var content = window.CONTENT && window.CONTENT.slide10;
      if (!content || !content.screens || content.screens.length === 0) return;

      var thumbsStrip = document.getElementById('tour-thumbs-strip');
      var prevBtn = document.getElementById('tour-prev-btn');
      var nextBtn = document.getElementById('tour-next-btn');
      var reloadBtn = document.getElementById('tour-reload-btn');
      var autoPlayBtn = document.getElementById('btn-tour-autoplay');
      var thumbsCount = document.getElementById('thumbs-count');
      var self = this;

      if (thumbsCount) {
        thumbsCount.textContent = content.screens.length + ' Screens';
      }

      // Populate thumbs
      if (thumbsStrip) {
        thumbsStrip.innerHTML = '';
        content.screens.forEach(function (screen, idx) {
          var item = document.createElement('div');
          item.className = 'tour-thumb-item' + (idx === 0 ? ' active' : '');
          item.dataset.index = idx;
          item.innerHTML = [
            '<div class="thumb-preview-wrap">',
            '  <img class="thumb-preview-img" src="assets/screens/' + screen.file + '" alt="' + screen.title + '" loading="lazy" />',
            '</div>',
            '<div class="thumb-info">',
            '  <span class="thumb-step-num">STEP ' + (idx + 1) + '</span>',
            '  <span class="thumb-step-title">' + screen.title + '</span>',
            '</div>'
          ].join('\n');

          item.addEventListener('click', function () {
            self.showTourScreen(idx, true);
          });

          thumbsStrip.appendChild(item);
        });
      }

      if (prevBtn) {
        prevBtn.addEventListener('click', function () {
          self.prevTourScreen();
        });
      }

      if (nextBtn) {
        nextBtn.addEventListener('click', function () {
          self.nextTourScreen();
        });
      }

      if (reloadBtn) {
        reloadBtn.addEventListener('click', function () {
          self.showTourScreen(self.currentTourIndex, true);
        });
      }

      if (autoPlayBtn) {
        autoPlayBtn.addEventListener('click', function () {
          self.toggleTourAutoPlay();
        });
      }

      this.initTourTilt();
      this.showTourScreen(0, false);
    },

    showTourScreen: function (index, withFlip) {
      var content = window.CONTENT && window.CONTENT.slide10;
      if (!content || !content.screens || content.screens.length === 0) return;

      if (index < 0) index = content.screens.length - 1;
      if (index >= content.screens.length) index = 0;

      this.currentTourIndex = index;
      var screen = content.screens[index];
      var total = content.screens.length;

      var stepBadge = document.getElementById('tour-step-badge');
      var stepTitle = document.getElementById('tour-step-title');
      var stepDesc = document.getElementById('tour-step-desc');
      var urlText = document.getElementById('tour-url-text');
      var mainImg = document.getElementById('tour-screen-img');
      var fallback = document.getElementById('tour-img-fallback');
      var fallbackFilename = document.getElementById('fallback-filename');
      var viewportInner = document.getElementById('tour-viewport-inner');

      if (stepBadge) stepBadge.textContent = 'Step ' + (index + 1) + ' of ' + total;
      if (stepTitle) stepTitle.textContent = screen.title;
      if (stepDesc) stepDesc.textContent = screen.caption;
      if (urlText) urlText.textContent = screen.url || ('http://localhost:3000/' + screen.file.replace('.png', ''));

      var liveAppBtn = document.getElementById('btn-open-live-app');
      if (liveAppBtn) {
        liveAppBtn.href = screen.url || 'http://localhost:3000/login';
      }

      // Update active thumbnail
      var thumbs = document.querySelectorAll('.tour-thumb-item');
      thumbs.forEach(function (th, i) {
        if (i === index) {
          th.classList.add('active');
          th.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        } else {
          th.classList.remove('active');
        }
      });

      var targetSrc = 'assets/screens/' + screen.file;

      var updateImgSrc = function () {
        if (!mainImg) return;
        mainImg.style.display = 'block';
        if (fallback) fallback.style.display = 'none';

        mainImg.onerror = function () {
          mainImg.style.display = 'none';
          if (fallback) {
            fallback.style.display = 'flex';
            if (fallbackFilename) fallbackFilename.textContent = screen.file;
          }
        };

        mainImg.onload = function () {
          mainImg.style.display = 'block';
          if (fallback) fallback.style.display = 'none';
        };

        mainImg.src = targetSrc;

        // Reset and trigger Ken Burns zoom animation
        mainImg.classList.remove('ken-burns');
        void mainImg.offsetWidth; // trigger reflow
        mainImg.classList.add('ken-burns');
      };

      if (withFlip && !this.reducedMotion && window.gsap && viewportInner) {
        gsap.timeline()
          .to(viewportInner, {
            duration: 0.2,
            rotateY: 90,
            z: -120,
            opacity: 0.25,
            ease: 'power2.in',
            onComplete: updateImgSrc
          })
          .to(viewportInner, {
            duration: 0.26,
            rotateY: 0,
            z: 0,
            opacity: 1,
            ease: 'power2.out'
          });
      } else {
        updateImgSrc();
      }
    },

    nextTourScreen: function () {
      var content = window.CONTENT && window.CONTENT.slide10;
      if (!content || !content.screens) return;
      this.showTourScreen(this.currentTourIndex + 1, true);
    },

    prevTourScreen: function () {
      var content = window.CONTENT && window.CONTENT.slide10;
      if (!content || !content.screens) return;
      this.showTourScreen(this.currentTourIndex - 1, true);
    },

    toggleTourAutoPlay: function () {
      if (this.tourAutoPlayActive) {
        this.stopTourAutoPlay();
      } else {
        this.startTourAutoPlay();
      }
    },

    startTourAutoPlay: function () {
      var self = this;
      this.stopTourAutoPlay();
      this.tourAutoPlayActive = true;

      var btn = document.getElementById('btn-tour-autoplay');
      var icon = document.getElementById('autoplay-icon');
      var label = document.getElementById('autoplay-label');

      if (btn) btn.classList.add('active');
      if (icon) icon.innerHTML = '&#10074;&#10074;';
      if (label) label.textContent = 'Pause';

      this.tourAutoPlayTimer = setInterval(function () {
        self.nextTourScreen();
      }, 5000);
    },

    stopTourAutoPlay: function () {
      this.tourAutoPlayActive = false;
      if (this.tourAutoPlayTimer) {
        clearInterval(this.tourAutoPlayTimer);
        this.tourAutoPlayTimer = null;
      }

      var btn = document.getElementById('btn-tour-autoplay');
      var icon = document.getElementById('autoplay-icon');
      var label = document.getElementById('autoplay-label');

      if (btn) btn.classList.remove('active');
      if (icon) icon.innerHTML = '&#9658;';
      if (label) label.textContent = 'Auto-Play';
    },

    initTourTilt: function () {
      var frame = document.getElementById('tour-browser-frame');
      var self = this;
      if (!frame) return;

      frame.addEventListener('mousemove', function (e) {
        if (self.reducedMotion) return;
        var rect = frame.getBoundingClientRect();
        var pctX = (e.clientX - rect.left) / rect.width;
        var pctY = (e.clientY - rect.top) / rect.height;

        // Subtle tilt: +/- 4 degrees
        var tiltY = (pctX - 0.5) * 8;
        var tiltX = (0.5 - pctY) * 8;

        frame.style.transform = 'perspective(1200px) rotateX(' + tiltX.toFixed(2) + 'deg) rotateY(' + tiltY.toFixed(2) + 'deg)';
      });

      frame.addEventListener('mouseleave', function () {
        frame.style.transform = 'perspective(1200px) rotateX(0deg) rotateY(0deg)';
      });
    },

    renderSlide11Video: function () {
      var content = window.CONTENT && window.CONTENT.slide11;
      if (!content) return;

      var video = document.getElementById('custom-video-el');
      var playOverlay = document.getElementById('video-play-overlay');
      var btnLargePlay = document.getElementById('btn-large-play');
      var btnPlay = document.getElementById('btn-vid-play');
      var btnMute = document.getElementById('btn-vid-mute');
      var timeDisplay = document.getElementById('vid-time-display');
      var seekTrack = document.getElementById('vid-seek-track');
      var seekFill = document.getElementById('vid-seek-fill');
      var seekHandle = document.getElementById('vid-seek-handle');
      var chaptersList = document.getElementById('chapters-list');
      var missingFallback = document.getElementById('video-missing-fallback');
      var btnFallbackTour = document.getElementById('btn-fallback-tour');
      var speedButtons = document.querySelectorAll('.vid-speed-group .btn-speed');
      var btnFullscreen = document.getElementById('btn-vid-fullscreen');
      var playerContainer = document.getElementById('video-player-container');
      var self = this;

      this.videoEl = video;

      // Render chapters
      if (chaptersList && content.chapters) {
        chaptersList.innerHTML = '';
        content.chapters.forEach(function (ch, idx) {
          var item = document.createElement('div');
          item.className = 'chapter-item' + (idx === 0 ? ' active' : '');
          item.dataset.seconds = ch.seconds;
          item.dataset.index = idx;
          item.innerHTML = [
            '<span class="chapter-play-icon">',
            '  <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"></polygon></svg>',
            '</span>',
            '<span class="chapter-title">' + ch.title + '</span>',
            '<span class="chapter-time">' + ch.time + '</span>'
          ].join('\n');

          item.addEventListener('click', function () {
            if (!video) return;
            video.currentTime = ch.seconds;
            self.updateActiveChapter(ch.seconds);
            if (video.paused) {
              self.toggleVideoPlay();
            }
          });

          chaptersList.appendChild(item);
        });
      }

      // Fallback button wireup
      if (btnFallbackTour) {
        btnFallbackTour.addEventListener('click', function (e) {
          e.preventDefault();
          if (self.videoFallbackTimer) clearTimeout(self.videoFallbackTimer);
          self.goToSlide(10);
        });
      }

      if (!video) return;

      var handleVideoMissing = function () {
        if (missingFallback) {
          missingFallback.style.display = 'flex';
        }
        if (playOverlay) {
          playOverlay.style.display = 'none';
        }
        if (self.currentSlideIndex === 11) {
          self.triggerVideoFallbackCountdown();
        }
      };

      // Detect missing video error
      video.addEventListener('error', function () {
        handleVideoMissing();
      }, true);

      var sourceEl = video.querySelector('source');
      if (sourceEl) {
        sourceEl.addEventListener('error', function () {
          handleVideoMissing();
        });
      }

      // Play / Pause event handling
      var onPlayStateChange = function () {
        var isPlaying = !video.paused && !video.ended;
        var iconPlay = btnPlay ? btnPlay.querySelector('.icon-play') : null;
        var iconPause = btnPlay ? btnPlay.querySelector('.icon-pause') : null;

        if (isPlaying) {
          if (playOverlay) playOverlay.style.display = 'none';
          if (iconPlay) iconPlay.style.display = 'none';
          if (iconPause) iconPause.style.display = 'block';
        } else {
          if (playOverlay && (!missingFallback || missingFallback.style.display === 'none')) {
            playOverlay.style.display = 'flex';
          }
          if (iconPlay) iconPlay.style.display = 'block';
          if (iconPause) iconPause.style.display = 'none';
        }
      };

      video.addEventListener('play', onPlayStateChange);
      video.addEventListener('pause', onPlayStateChange);
      video.addEventListener('ended', onPlayStateChange);

      // Time & progress update
      video.addEventListener('timeupdate', function () {
        var cur = video.currentTime || 0;
        var dur = video.duration || 0;

        if (timeDisplay) {
          timeDisplay.textContent = self.formatTime(cur) + ' / ' + self.formatTime(dur);
        }

        if (seekFill && dur > 0) {
          var pct = (cur / dur) * 100;
          seekFill.style.width = pct + '%';
          if (seekHandle) seekHandle.style.left = pct + '%';
        }

        self.updateActiveChapter(cur);
      });

      video.addEventListener('loadedmetadata', function () {
        if (timeDisplay) {
          timeDisplay.textContent = self.formatTime(video.currentTime || 0) + ' / ' + self.formatTime(video.duration || 0);
        }
      });

      // Play button clicks
      if (btnLargePlay) {
        btnLargePlay.addEventListener('click', function () {
          self.toggleVideoPlay();
        });
      }

      if (playOverlay) {
        playOverlay.addEventListener('click', function (e) {
          if (e.target === playOverlay || e.target.closest('#btn-large-play')) {
            self.toggleVideoPlay();
          }
        });
      }

      if (btnPlay) {
        btnPlay.addEventListener('click', function () {
          self.toggleVideoPlay();
        });
      }

      // Seek bar interaction
      if (seekTrack) {
        var seek = function (e) {
          var rect = seekTrack.getBoundingClientRect();
          var pos = (e.clientX - rect.left) / rect.width;
          pos = Math.max(0, Math.min(1, pos));
          if (video.duration) {
            video.currentTime = pos * video.duration;
          }
        };

        seekTrack.addEventListener('click', seek);
      }

      // Mute button
      if (btnMute) {
        btnMute.addEventListener('click', function () {
          video.muted = !video.muted;
          var iconVol = btnMute.querySelector('.icon-vol');
          var iconMuted = btnMute.querySelector('.icon-muted');
          if (video.muted) {
            if (iconVol) iconVol.style.display = 'none';
            if (iconMuted) iconMuted.style.display = 'block';
          } else {
            if (iconVol) iconVol.style.display = 'block';
            if (iconMuted) iconMuted.style.display = 'none';
          }
        });
      }

      // Speed buttons
      speedButtons.forEach(function (btn) {
        btn.addEventListener('click', function () {
          var speed = parseFloat(btn.dataset.speed || '1');
          video.playbackRate = speed;
          speedButtons.forEach(function (b) { b.classList.remove('active'); });
          btn.classList.add('active');
        });
      });

      // Fullscreen button
      if (btnFullscreen) {
        btnFullscreen.addEventListener('click', function () {
          var target = playerContainer || video;
          if (!document.fullscreenElement) {
            if (target.requestFullscreen) target.requestFullscreen();
            else if (target.webkitRequestFullscreen) target.webkitRequestFullscreen();
          } else {
            if (document.exitFullscreen) document.exitFullscreen();
          }
        });
      }
    },

    triggerVideoFallbackCountdown: function () {
      var self = this;
      if (this.videoFallbackTimer) clearTimeout(this.videoFallbackTimer);
      var fallbackTitle = document.getElementById('fallback-missing-title');
      var fallbackText = document.querySelector('.fallback-missing-text');

      if (fallbackTitle) fallbackTitle.textContent = 'Add assets/demo.mp4';
      if (fallbackText) {
        fallbackText.innerHTML = 'Place <code>demo.mp4</code> in the <code>/assets</code> folder for direct playback.<br><span style="color:#06b6d4;font-size:0.9em;">Falling back to Screenshot Tour in 3s...</span>';
      }

      this.videoFallbackTimer = setTimeout(function () {
        if (self.currentSlideIndex === 11) {
          self.goToSlide(10);
        }
      }, 3500);
    },

    updateActiveChapter: function (currentTime) {
      var content = window.CONTENT && window.CONTENT.slide11;
      if (!content || !content.chapters) return;

      var activeIndex = 0;
      for (var i = 0; i < content.chapters.length; i++) {
        if (currentTime >= content.chapters[i].seconds) {
          activeIndex = i;
        }
      }

      var items = document.querySelectorAll('.chapter-item');
      items.forEach(function (item, idx) {
        item.classList.toggle('active', idx === activeIndex);
      });
    },

    toggleVideoPlay: function () {
      if (!this.videoEl) return;
      var self = this;
      if (this.videoEl.paused) {
        var promise = this.videoEl.play();
        if (promise && promise.catch) {
          promise.catch(function (err) {
            console.warn('Video play prevented or source missing:', err);
            var missingFallback = document.getElementById('video-missing-fallback');
            if (missingFallback) missingFallback.style.display = 'flex';
            self.triggerVideoFallbackCountdown();
          });
        }
      } else {
        this.videoEl.pause();
      }
    },

    pauseVideo: function () {
      if (this.videoEl && !this.videoEl.paused) {
        this.videoEl.pause();
      }
      if (this.videoFallbackTimer) {
        clearTimeout(this.videoFallbackTimer);
        this.videoFallbackTimer = null;
      }
    },

    formatTime: function (sec) {
      sec = Math.floor(sec || 0);
      var m = Math.floor(sec / 60);
      var s = sec % 60;
      return m + ':' + (s < 10 ? '0' : '') + s;
    },

    renderSlide12Security: function () {
      var content = window.CONTENT && window.CONTENT.slide12;
      if (!content) return;

      // 6 Lock cards
      var grid = document.getElementById('security-cards-grid');
      if (grid && content.securityPoints) {
        grid.innerHTML = '';
        var lockIcon = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>';

        content.securityPoints.forEach(function (pt, idx) {
          var card = document.createElement('div');
          card.className = 'security-lock-card';
          card.dataset.index = idx;
          card.innerHTML = [
            '<div class="lock-card-header">',
            '  <div class="lock-icon-wrap">' + lockIcon + '</div>',
            '  <span class="lock-card-num">' + pt.num + '</span>',
            '</div>',
            '<h4 class="lock-card-title">' + pt.title + '</h4>',
            '<p class="lock-card-desc">' + pt.desc + '</p>'
          ].join('\n');
          grid.appendChild(card);
        });
      }

      // Role matrix rows
      var tbody = document.getElementById('role-matrix-tbody');
      if (tbody && content.roleMatrix && content.roleMatrix.rows) {
        tbody.innerHTML = '';
        content.roleMatrix.rows.forEach(function (r) {
          var tr = document.createElement('tr');
          tr.innerHTML = [
            '<td><strong>' + r.area + '</strong></td>',
            '<td><span class="cell-badge cell-' + r.adminStatus + '">' + r.admin + '</span></td>',
            '<td><span class="cell-badge cell-' + r.managerStatus + '">' + r.manager + '</span></td>',
            '<td><span class="cell-badge cell-' + r.employeeStatus + '">' + r.employee + '</span></td>'
          ].join('\n');
          tbody.appendChild(tr);
        });
      }
    },

    renderSlide13Evaluation: function () {
      var content = window.CONTENT && window.CONTENT.slide13;
      if (!content) return;

      var grid = document.getElementById('evaluation-columns-grid');
      var seedText = document.getElementById('seed-data-text');

      if (seedText && content.seedDataNote) {
        seedText.textContent = content.seedDataNote;
      }

      if (grid && content.columns) {
        grid.innerHTML = '';
        var icons = {
          check: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"></polyline></svg>',
          warn: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>',
          rocket: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"></path><path d="M12 15l-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"></path><path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0"></path><path d="M12 9V4s3.03.55 4 2c1.08 1.62 0 5 0 5"></path></svg>'
        };

        content.columns.forEach(function (col) {
          var colEl = document.createElement('div');
          colEl.className = 'eval-column-card eval-col-' + col.id;

          var listHtml = col.items.map(function (item) {
            return '<li class="eval-col-item"><span class="eval-bullet">▸</span><span>' + item + '</span></li>';
          }).join('\n');

          colEl.innerHTML = [
            '<div class="eval-col-header">',
            '  <div class="eval-col-title-wrap">',
            '    <div class="eval-col-icon">' + (icons[col.icon] || icons.check) + '</div>',
            '    <h3 class="eval-col-title">' + col.title + '</h3>',
            '  </div>',
            '  <span class="eval-col-badge badge-' + col.id + '">' + col.badge + '</span>',
            '</div>',
            '<ul class="eval-col-list">',
            listHtml,
            '</ul>'
          ].join('\n');

          grid.appendChild(colEl);
        });
      }
    },

    renderSlide14Closing: function () {
      var content = window.CONTENT && window.CONTENT.slide14;
      var team = window.CONTENT && window.CONTENT.team;
      if (!content) return;

      var teamRow = document.getElementById('closing-team-row');
      if (teamRow && team) {
        teamRow.innerHTML = '';
        team.forEach(function (m) {
          var isLead = m.isLead;
          var chip = document.createElement('div');
          chip.className = 'closing-member-chip' + (isLead ? ' lead-chip' : '');
          chip.innerHTML = [
            '<div class="chip-avatar">' + (m.initials || m.name.substring(0, 2).toUpperCase()) + '</div>',
            '<div class="chip-info">',
            '  <span class="chip-name">' + m.name + '</span>',
            '  <span class="chip-role">' + m.role + '</span>',
            '</div>'
          ].join('\n');
          teamRow.appendChild(chip);
        });
      }

      this.initClosingCanvas();
    },

    initClosingCanvas: function () {
      var canvas = document.getElementById('closing-particle-canvas');
      if (!canvas) return;
      var ctx = canvas.getContext('2d');
      if (!ctx) return;

      if (this.closingCanvasAnim) {
        cancelAnimationFrame(this.closingCanvasAnim);
        this.closingCanvasAnim = null;
      }

      var deck = document.getElementById('presentation-deck');
      var width = (canvas.width = (canvas.offsetWidth > 100 ? canvas.offsetWidth : (deck && deck.offsetWidth > 100 ? deck.offsetWidth : window.innerWidth)));
      var height = (canvas.height = (canvas.offsetHeight > 100 ? canvas.offsetHeight : (deck && deck.offsetHeight > 100 ? deck.offsetHeight : window.innerHeight)));

      var particles = [];
      var numParticles = 40;

      for (var i = 0; i < numParticles; i++) {
        particles.push({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * 0.45,
          vy: (Math.random() - 0.5) * 0.45,
          radius: Math.random() * 2 + 1,
          alpha: Math.random() * 0.5 + 0.3
        });
      }

      var self = this;
      var render = function () {
        if (self.reducedMotion) return;
        ctx.clearRect(0, 0, width, height);

        for (var i = 0; i < particles.length; i++) {
          var p = particles[i];
          p.x += p.vx;
          p.y += p.vy;

          if (p.x < 0) p.x = width;
          if (p.x > width) p.x = 0;
          if (p.y < 0) p.y = height;
          if (p.y > height) p.y = 0;

          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(99, 102, 241, ' + p.alpha + ')';
          ctx.fill();

          for (var j = i + 1; j < particles.length; j++) {
            var p2 = particles[j];
            var dx = p.x - p2.x;
            var dy = p.y - p2.y;
            var dist = Math.sqrt(dx * dx + dy * dy);

            if (dist < 110) {
              ctx.beginPath();
              ctx.moveTo(p.x, p.y);
              ctx.lineTo(p2.x, p2.y);
              ctx.strokeStyle = 'rgba(6, 182, 212, ' + ((1 - dist / 110) * 0.22) + ')';
              ctx.lineWidth = 0.8;
              ctx.stroke();
            }
          }
        }

        self.closingCanvasAnim = requestAnimationFrame(render);
      };

      render();

      window.addEventListener('resize', function () {
        if (!canvas) return;
        width = canvas.width = canvas.offsetWidth || window.innerWidth;
        height = canvas.height = canvas.offsetHeight || window.innerHeight;
      });
    },

    initPresenterTools: function () {
      var self = this;

      // Initialize Timer
      this.initTimer();

      // Speaker notes close button
      var btnCloseNotes = document.getElementById('btn-close-notes');
      if (btnCloseNotes) {
        btnCloseNotes.addEventListener('click', function () {
          self.toggleSpeakerNotes(false);
        });
      }

      // Overview modal buttons & backdrop
      var btnCloseOverview = document.getElementById('btn-close-overview');
      var overviewBackdrop = document.getElementById('overview-backdrop');
      if (btnCloseOverview) {
        btnCloseOverview.addEventListener('click', function () {
          self.toggleOverview(false);
        });
      }
      if (overviewBackdrop) {
        overviewBackdrop.addEventListener('click', function () {
          self.toggleOverview(false);
        });
      }

      // Shortcuts modal buttons & backdrop
      var btnCloseShortcuts = document.getElementById('btn-close-shortcuts');
      var shortcutsBackdrop = document.getElementById('shortcuts-backdrop');
      var btnShortcutsHint = document.getElementById('btn-shortcuts-hint');
      if (btnCloseShortcuts) {
        btnCloseShortcuts.addEventListener('click', function () {
          self.toggleShortcuts(false);
        });
      }
      if (shortcutsBackdrop) {
        shortcutsBackdrop.addEventListener('click', function () {
          self.toggleShortcuts(false);
        });
      }
      if (btnShortcutsHint) {
        btnShortcutsHint.addEventListener('click', function () {
          self.toggleShortcuts();
        });
      }

      // Timer widget click: pause/resume, double click: reset
      var timerWidget = document.getElementById('presenter-timer-widget');
      if (timerWidget) {
        timerWidget.addEventListener('click', function () {
          self.toggleTimer();
        });
        timerWidget.addEventListener('dblclick', function () {
          self.resetTimer();
        });
      }

      // Initial update for slide 1 notes
      this.updateSpeakerNotes(1);
    },

    toggleSpeakerNotes: function (forcedState) {
      this.notesVisible = typeof forcedState === 'boolean' ? forcedState : !this.notesVisible;
      var drawer = document.getElementById('speaker-notes-drawer');
      if (drawer) {
        drawer.style.display = this.notesVisible ? 'flex' : 'none';
        drawer.setAttribute('aria-hidden', String(!this.notesVisible));
      }
    },

    updateSpeakerNotes: function (slideIndex) {
      var indicator = document.getElementById('notes-slide-indicator');
      var bodyText = document.getElementById('notes-body-text');
      var notes = window.CONTENT && window.CONTENT.speakerNotes;

      if (indicator) {
        indicator.textContent = 'Slide ' + slideIndex + ' of ' + this.totalSlides;
      }

      if (bodyText && notes) {
        var note = notes[slideIndex - 1] || 'No speaker notes for this slide.';
        bodyText.textContent = note;
      }

      // Also update active slide in overview grid if open
      var cards = document.querySelectorAll('.overview-slide-card');
      cards.forEach(function (c) {
        var target = parseInt(c.dataset.slideIndex, 10);
        c.classList.toggle('active-slide', target === slideIndex);
      });
    },

    toggleOverview: function (forcedState) {
      this.overviewVisible = typeof forcedState === 'boolean' ? forcedState : !this.overviewVisible;
      var modal = document.getElementById('overview-modal');
      if (modal) {
        modal.style.display = this.overviewVisible ? 'flex' : 'none';
        if (this.overviewVisible) {
          this.renderOverviewGrid();
        }
      }
    },

    renderOverviewGrid: function () {
      var grid = document.getElementById('overview-grid');
      var slides = window.CONTENT && window.CONTENT.slides;
      if (!grid || !slides) return;

      grid.innerHTML = '';
      var self = this;

      slides.forEach(function (s) {
        var card = document.createElement('div');
        card.className = 'overview-slide-card' + (s.id === self.currentSlideIndex ? ' active-slide' : '');
        card.dataset.slideIndex = s.id;
        card.innerHTML = [
          '<div class="overview-card-header">',
          '  <span class="overview-num">SLIDE ' + s.id + '</span>',
          '</div>',
          '<div class="overview-title">' + s.title + '</div>'
        ].join('\n');

        card.addEventListener('click', function () {
          self.toggleOverview(false);
          self.goToSlide(s.id);
        });

        grid.appendChild(card);
      });
    },

    toggleShortcuts: function (forcedState) {
      this.shortcutsVisible = typeof forcedState === 'boolean' ? forcedState : !this.shortcutsVisible;
      var modal = document.getElementById('shortcuts-modal');
      if (modal) {
        modal.style.display = this.shortcutsVisible ? 'flex' : 'none';
      }
    },

    initTimer: function () {
      var self = this;
      this.timerSeconds = 0;
      this.timerRunning = true;

      if (this.timerInterval) clearInterval(this.timerInterval);
      this.timerInterval = setInterval(function () {
        if (!self.timerRunning) return;
        self.timerSeconds++;
        self.renderTimer();
      }, 1000);
      this.renderTimer();
    },

    renderTimer: function () {
      var digits = document.getElementById('timer-digits');
      if (!digits) return;
      var m = Math.floor(this.timerSeconds / 60);
      var s = this.timerSeconds % 60;
      digits.textContent = (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
    },

    toggleTimer: function () {
      this.timerRunning = !this.timerRunning;
      var digits = document.getElementById('timer-digits');
      if (digits) {
        digits.style.opacity = this.timerRunning ? '1' : '0.5';
      }
    },

    resetTimer: function () {
      this.timerSeconds = 0;
      this.renderTimer();
    },

    renderSlide3ProblemCards: function () {
      var grid = document.getElementById('problem-cards-grid');
      var content = window.CONTENT && window.CONTENT.slide3;
      if (!grid || !content || !content.problems) return;

      grid.innerHTML = '';

      var icons = [
        '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18M15 3v18"/></svg>',
        '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg>',
        '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h7"/><path d="M16 2v4M8 2v4M3 10h18M19 16v6M19 22l3-3M19 22l-3-3"/></svg>',
        '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>',
        '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="17" y1="8" x2="23" y2="14"/><line x1="23" y1="8" x2="17" y2="14"/></svg>',
        '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>'
      ];

      content.problems.forEach(function (prob, index) {
        var card = document.createElement('div');
        card.className = 'problem-card';
        card.dataset.index = index;

        card.innerHTML = [
          '<div class="problem-card-glow"></div>',
          '<div class="problem-card-inner">',
          '  <div class="problem-card-header">',
          '    <div class="problem-icon-wrap">' + (icons[index] || icons[0]) + '</div>',
          '    <span class="problem-num">' + prob.num + '</span>',
          '  </div>',
          '  <h3 class="problem-title">' + prob.title + '</h3>',
          '  <p class="problem-desc">' + prob.desc + '</p>',
          '</div>'
        ].join('\n');

        grid.appendChild(card);
      });
    },

    renderSlide4Comparison: function () {
      var content = window.CONTENT && window.CONTENT.slide4;
      if (!content) return;

      var listBefore = document.getElementById('list-before');
      var listAfter = document.getElementById('list-after');

      if (listBefore && content.before && content.before.items) {
        listBefore.innerHTML = '';
        content.before.items.forEach(function (item) {
          var li = document.createElement('li');
          li.className = 'comparison-item item-before';
          li.innerHTML = [
            '<span class="item-icon icon-cross">',
            '  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
            '</span>',
            '<span class="item-text">' + item + '</span>'
          ].join('');
          listBefore.appendChild(li);
        });
      }

      if (listAfter && content.after && content.after.items) {
        listAfter.innerHTML = '';
        content.after.items.forEach(function (item) {
          var li = document.createElement('li');
          li.className = 'comparison-item item-after';
          li.innerHTML = [
            '<span class="item-icon icon-check">',
            '  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>',
            '</span>',
            '<span class="item-text">' + item + '</span>'
          ].join('');
          listAfter.appendChild(li);
        });
      }
    },

    renderSlide5Orbit: function () {
      var content = window.CONTENT && window.CONTENT.slide5;
      if (!content || !content.modules) return;

      var container = document.getElementById('orbit-nodes-container');
      var svgCanvas = document.getElementById('orbit-lines-svg');
      var summaryText = document.getElementById('solution-summary-text');

      if (summaryText && content.summary) {
        summaryText.textContent = content.summary;
      }

      if (!container || !svgCanvas) return;

      container.innerHTML = '';
      svgCanvas.innerHTML = '';

      // Node coordinate positions around center hub (500, 250) in viewBox 0 0 1000 500
      var coords = [
        { x: 500, y: 60, pctX: 50, pctY: 12, posClass: 'pos-top' },
        { x: 830, y: 150, pctX: 83, pctY: 30, posClass: 'pos-top-right' },
        { x: 830, y: 350, pctX: 83, pctY: 70, posClass: 'pos-bottom-right' },
        { x: 500, y: 440, pctX: 50, pctY: 88, posClass: 'pos-bottom' },
        { x: 170, y: 350, pctX: 17, pctY: 70, posClass: 'pos-bottom-left' },
        { x: 170, y: 150, pctX: 17, pctY: 30, posClass: 'pos-top-left' }
      ];

      var nodeIcons = [
        '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>',
        '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4"/></svg>',
        '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>',
        '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
        '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>',
        '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><polyline points="9 11 12 14 22 4"/></svg>'
      ];

      content.modules.forEach(function (mod, i) {
        var c = coords[i] || coords[0];

        // Draw animated connecting line from center (500, 250) to node
        var line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        line.setAttribute('x1', '500');
        line.setAttribute('y1', '250');
        line.setAttribute('x2', String(c.x));
        line.setAttribute('y2', String(c.y));
        line.setAttribute('class', 'orbit-svg-line');
        line.setAttribute('id', 'orbit-line-' + i);
        svgCanvas.appendChild(line);

        // Create module node element
        var node = document.createElement('div');
        node.className = 'orbit-node ' + c.posClass;
        node.dataset.nodeIndex = i;
        node.style.left = c.pctX + '%';
        node.style.top = c.pctY + '%';

        node.innerHTML = [
          '<div class="orbit-node-glow"></div>',
          '<div class="orbit-node-card">',
          '  <div class="node-icon-wrap">' + (nodeIcons[i] || nodeIcons[0]) + '</div>',
          '  <div class="node-text-wrap">',
          '    <h4 class="node-name">' + mod.name + '</h4>',
          '    <p class="node-desc">' + mod.shortDesc + '</p>',
          '  </div>',
          '</div>'
        ].join('\n');

        // Hover effect: highlight corresponding SVG line
        node.addEventListener('mouseenter', function () {
          var l = document.getElementById('orbit-line-' + i);
          if (l) l.classList.add('highlight');
        });

        node.addEventListener('mouseleave', function () {
          var l = document.getElementById('orbit-line-' + i);
          if (l) l.classList.remove('highlight');
        });

        container.appendChild(node);
      });
    },

    renderTeamCards: function () {
      var container = document.getElementById('team-arc-container');
      if (!container || !window.CONTENT || !window.CONTENT.team) return;

      var team = window.CONTENT.team;
      // Ordered layout: Ashutosh Singh in the centre, others spread left and right
      // Team order given:
      // 0: Ashutosh Singh (Lead)
      // 1: Subh Yadav
      // 2: Gauri Yadav
      // 3: Vinay Singh
      // 4: Nakul Chaudhary
      //
      // Curved 3D Arc visual positions (-2, -1, 0, +1, +2):
      // -2: Subh Yadav (Head Coordinator)
      // -1: Gauri Yadav (Group Tracker)
      //  0: Ashutosh Singh (Team Head - Centre, slightly larger)
      // +1: Vinay Singh (Data Collector)
      // +2: Nakul Chaudhary (Coordinator)

      var arcPositions = [
        { member: team[1], pos: -2, delay: 0 },
        { member: team[2], pos: -1, delay: 1 },
        { member: team[0], pos: 0, delay: 2 }, // Ashutosh in center
        { member: team[3], pos: 1, delay: 3 },
        { member: team[4], pos: 2, delay: 4 }
      ];

      container.innerHTML = '';

      arcPositions.forEach(function (item) {
        var m = item.member;
        if (!m) return;

        var isLead = m.isLead || item.pos === 0;
        var card = document.createElement('div');
        card.className = 'team-card' + (isLead ? ' lead-card' : '');
        card.dataset.arcPos = item.pos;
        card.dataset.isLead = isLead ? 'true' : 'false';

        card.innerHTML = [
          '<div class="team-card-glare"></div>',
          '<div class="team-card-inner">',
          '  <div class="avatar-wrapper">',
          '    <div class="avatar-ring' + (isLead ? ' lead-ring' : '') + '"></div>',
          '    <div class="avatar-initials">' + (m.initials || m.name.substring(0, 2).toUpperCase()) + '</div>',
          '  </div>',
          '  <h3 class="team-name">' + m.name + '</h3>',
          '  <div class="team-role-chip' + (isLead ? ' lead-chip' : '') + '">' + m.role + '</div>',
          '  <div class="team-roll-wrapper">',
          '    <span class="roll-label">ROLL NO</span>',
          '    <code class="team-roll">' + m.roll + '</code>',
          '  </div>',
          '</div>'
        ].join('\n');

        container.appendChild(card);
      });
    },

    renderPlaceholderSlides: function () {
      var content = window.CONTENT;
      if (!content || !content.slides) return;

      var placeholders = document.querySelectorAll('.slide[data-slide-type="placeholder"]');
      placeholders.forEach(function (slideEl) {
        var slideId = parseInt(slideEl.dataset.slide, 10);
        var slideData = content.slides.find(function (s) { return s.id === slideId; });
        if (slideData) {
          var titleEl = slideEl.querySelector('.placeholder-title');
          var subtitleEl = slideEl.querySelector('.placeholder-subtitle');
          var numberEl = slideEl.querySelector('.placeholder-number');
          if (titleEl) titleEl.textContent = slideData.title;
          if (subtitleEl && slideData.subtitle) subtitleEl.textContent = slideData.subtitle;
          if (numberEl) numberEl.textContent = String(slideId).padStart(2, '0');
        }
      });
    },

    renderControls: function () {
      // Dots navigation
      var dotsTrack = document.getElementById('dots-track');
      if (dotsTrack) {
        dotsTrack.innerHTML = '';
        var self = this;
        for (var i = 1; i <= this.totalSlides; i++) {
          var dot = document.createElement('button');
          dot.className = 'nav-dot' + (i === 1 ? ' active' : '');
          dot.dataset.targetSlide = i;
          dot.setAttribute('aria-label', 'Go to slide ' + i);

          var title = (window.CONTENT && window.CONTENT.slides && window.CONTENT.slides[i - 1])
            ? window.CONTENT.slides[i - 1].title
            : 'Slide ' + i;
          dot.title = i + '. ' + title;

          (function (index) {
            dot.addEventListener('click', function (e) {
              e.preventDefault();
              self.goToSlide(index);
            });
          })(i);

          dotsTrack.appendChild(dot);
        }
      }

      this.updateCounter(1);
      this.updateProgressBar(1);
    },

    bindEvents: function () {
      var self = this;

      // Keyboard navigation
      window.addEventListener('keydown', function (e) {
        // Avoid handling if user is typing in an input
        if (['INPUT', 'TEXTAREA', 'SELECT'].indexOf(e.target.tagName) !== -1) return;

        // Escape closes any open modal or speaker notes
        if (e.key === 'Escape') {
          if (self.overviewVisible) { self.toggleOverview(false); return; }
          if (self.shortcutsVisible) { self.toggleShortcuts(false); return; }
          if (self.notesVisible) { self.toggleSpeakerNotes(false); return; }
        }

        // Presenter shortcuts: N (notes), O (overview), T (timer), ? (help)
        if (e.key === 'n' || e.key === 'N') {
          e.preventDefault();
          self.toggleSpeakerNotes();
          return;
        }

        if (e.key === 'o' || e.key === 'O') {
          e.preventDefault();
          self.toggleOverview();
          return;
        }

        if (e.key === 't' || e.key === 'T') {
          e.preventDefault();
          var widget = document.getElementById('presenter-timer-widget');
          if (widget) {
            widget.style.display = widget.style.display === 'none' ? 'inline-flex' : 'none';
          }
          return;
        }

        if (e.key === '?' || (e.key === '/' && e.shiftKey)) {
          e.preventDefault();
          self.toggleShortcuts();
          return;
        }

        // If on Slide 11 (Demo Video), K or Space toggles video playback instead of changing slides
        if (self.currentSlideIndex === 11) {
          if (e.key === ' ' || e.key === 'k' || e.key === 'K') {
            e.preventDefault();
            e.stopPropagation();
            self.toggleVideoPlay();
            return;
          }
        }

        // If on Slide 10 (Product Tour), Up/Down arrows change screenshot
        if (self.currentSlideIndex === 10) {
          if (e.key === 'ArrowUp') {
            e.preventDefault();
            self.prevTourScreen();
            return;
          }
          if (e.key === 'ArrowDown') {
            e.preventDefault();
            self.nextTourScreen();
            return;
          }
        }

        switch (e.key) {
          case 'ArrowRight':
          case 'ArrowDown':
          case 'PageDown':
          case ' ': // Space
            e.preventDefault();
            self.nextSlide();
            break;

          case 'ArrowLeft':
          case 'ArrowUp':
          case 'PageUp':
            e.preventDefault();
            self.prevSlide();
            break;

          case 'Home':
            e.preventDefault();
            self.goToSlide(1);
            break;

          case 'End':
            e.preventDefault();
            self.goToSlide(self.totalSlides);
            break;

          case 'f':
          case 'F':
            e.preventDefault();
            self.toggleFullscreen();
            break;

          default:
            // Number keys 1-9
            if (e.key >= '1' && e.key <= '9') {
              var target = parseInt(e.key, 10);
              if (target <= self.totalSlides) {
                e.preventDefault();
                self.goToSlide(target);
              }
            }
            break;
        }
      });

      // On-screen prev/next buttons
      var prevBtn = document.getElementById('btn-prev');
      var nextBtn = document.getElementById('btn-next');
      if (prevBtn) {
        prevBtn.addEventListener('click', function () { self.prevSlide(); });
      }
      if (nextBtn) {
        nextBtn.addEventListener('click', function () { self.nextSlide(); });
      }

      // Fullscreen button
      var fsBtn = document.getElementById('btn-fullscreen');
      if (fsBtn) {
        fsBtn.addEventListener('click', function () { self.toggleFullscreen(); });
      }

      // Reduced motion toggle button
      var motionBtn = document.getElementById('btn-motion-toggle');
      if (motionBtn) {
        motionBtn.addEventListener('click', function () { self.toggleReducedMotion(); });
      }

      // Touch swipe gestures
      var deck = document.getElementById('presentation-deck');
      if (deck) {
        deck.addEventListener('touchstart', function (e) {
          if (e.touches.length === 1) {
            self.touchStartX = e.touches[0].clientX;
            self.touchStartY = e.touches[0].clientY;
          }
        }, { passive: true });

        deck.addEventListener('touchend', function (e) {
          if (e.changedTouches.length === 1) {
            var diffX = e.changedTouches[0].clientX - self.touchStartX;
            var diffY = e.changedTouches[0].clientY - self.touchStartY;

            // Horizontal swipe with minimum 45px distance and greater than vertical
            if (Math.abs(diffX) > 45 && Math.abs(diffX) > Math.abs(diffY)) {
              if (diffX < 0) {
                self.nextSlide();
              } else {
                self.prevSlide();
              }
            }
          }
        }, { passive: true });
      }

      // URL Hash change event
      window.addEventListener('hashchange', function () {
        var hashVal = parseInt(window.location.hash.replace('#', ''), 10);
        if (!isNaN(hashVal) && hashVal >= 1 && hashVal <= self.totalSlides) {
          if (hashVal !== self.currentSlideIndex) {
            self.goToSlide(hashVal);
          }
        }
      });

      // System prefers-reduced-motion change
      if (window.matchMedia) {
        var motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
        if (motionQuery.addEventListener) {
          motionQuery.addEventListener('change', function (e) {
            self.reducedMotion = e.matches;
            self.updateMotionButtonState();
          });
        }
      }
    },

    toggleFullscreen: function () {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen().catch(function (err) {
          console.warn('Fullscreen request failed:', err);
        });
      } else {
        if (document.exitFullscreen) {
          document.exitFullscreen();
        }
      }
    },

    toggleReducedMotion: function () {
      this.reducedMotion = !this.reducedMotion;
      this.updateMotionButtonState();
    },

    updateMotionButtonState: function () {
      var btn = document.getElementById('btn-motion-toggle');
      if (btn) {
        btn.classList.toggle('active', this.reducedMotion);
        btn.setAttribute('aria-pressed', this.reducedMotion ? 'true' : 'false');
        btn.title = this.reducedMotion ? 'Animations Disabled (Click to enable)' : 'Animations Enabled (Click to reduce)';
      }
    },

    nextSlide: function () {
      if (this.currentSlideIndex < this.totalSlides) {
        this.goToSlide(this.currentSlideIndex + 1, 1);
      }
    },

    prevSlide: function () {
      if (this.currentSlideIndex > 1) {
        this.goToSlide(this.currentSlideIndex - 1, -1);
      }
    },

    goToSlide: function (targetIndex, direction, immediate) {
      if (targetIndex < 1 || targetIndex > this.totalSlides) return;
      if (targetIndex === this.currentSlideIndex && !immediate) return;

      // If already transitioning, kill active tweens and reset so user clicks are never locked out
      if (this.isTransitioning && !immediate) {
        if (window.gsap) {
          gsap.killTweensOf('.slide');
        }
        document.querySelectorAll('.slide').forEach(function (s) {
          if (parseInt(s.dataset.slide, 10) !== targetIndex) {
            s.classList.remove('active');
            if (window.gsap) gsap.set(s, { clearProps: 'transform,opacity,visibility' });
          }
        });
        this.isTransitioning = false;
      }

      var self = this;
      var fromIndex = this.currentSlideIndex;
      var toIndex = targetIndex;
      var dir = (typeof direction === 'number' && direction !== 0)
        ? direction
        : (toIndex > fromIndex ? 1 : -1);

      var fromSlide = document.querySelector('.slide[data-slide="' + fromIndex + '"]');
      var toSlide = document.querySelector('.slide[data-slide="' + toIndex + '"]');

      if (!toSlide) return;

      this.currentSlideIndex = toIndex;
      window.location.hash = String(toIndex);

      this.updateCounter(toIndex);
      this.updateProgressBar(toIndex);
      this.updateDots(toIndex);
      this.updateSpeakerNotes(toIndex);

      // Handle Hero 3D pausing / resuming
      if (toIndex === 1) {
        if (window.Hero3D) window.Hero3D.resume();
      } else {
        if (window.Hero3D) window.Hero3D.pause();
      }

      // Cleanup when leaving slide 10, 11, or 14
      if (fromIndex === 11) {
        this.pauseVideo();
      }
      if (fromIndex === 10) {
        this.stopTourAutoPlay();
      }
      if (fromIndex === 14 && this.closingCanvasAnim) {
        cancelAnimationFrame(this.closingCanvasAnim);
      }
      if (toIndex === 14) {
        this.initClosingCanvas();
      }

      // Immediate jump (initial boot or hash jump)
      if (immediate || !window.gsap) {
        if (fromSlide && fromSlide !== toSlide) {
          fromSlide.classList.remove('active');
        }
        toSlide.classList.add('active');
        self.playSlideEntrance(toIndex);
        return;
      }

      // Reduced motion transition
      if (this.reducedMotion) {
        this.isTransitioning = true;
        if (fromSlide) {
          gsap.to(fromSlide, {
            duration: 0.2,
            opacity: 0,
            onComplete: function () {
              fromSlide.classList.remove('active');
              gsap.set(fromSlide, { clearProps: 'all' });
            }
          });
        }
        toSlide.classList.add('active');
        gsap.fromTo(toSlide,
          { opacity: 0 },
          {
            duration: 0.25,
            opacity: 1,
            delay: 0.05,
            onComplete: function () {
              self.isTransitioning = false;
              self.playSlideEntrance(toIndex);
            }
          }
        );
        return;
      }

      // Full 3D GSAP Slide Transition
      // Outgoing rotates on Y, moves back in Z and fades
      // Incoming rotates on Y from opposite angle, comes forward to Z=0
      this.isTransitioning = true;

      var outRotateY = dir > 0 ? -28 : 28;
      var inRotateY = dir > 0 ? 28 : -28;
      var outX = dir > 0 ? -120 : 120;
      var inX = dir > 0 ? 120 : -120;

      if (fromSlide) fromSlide.style.zIndex = '1';
      toSlide.style.zIndex = '5';

      var tl = gsap.timeline({
        onComplete: function () {
          document.querySelectorAll('.slide').forEach(function (s) {
            if (s !== toSlide) {
              s.classList.remove('active');
              s.style.zIndex = '';
              gsap.set(s, { clearProps: 'transform,opacity,visibility' });
            }
          });
          toSlide.style.zIndex = '';
          self.isTransitioning = false;
          self.playSlideEntrance(toIndex);
        }
      });

      // Outgoing slide animation
      if (fromSlide) {
        tl.to(fromSlide, {
          duration: 0.5,
          rotateY: outRotateY,
          z: -420,
          x: outX,
          opacity: 0,
          ease: 'power2.inOut'
        }, 0);
      }

      // Incoming slide setup and animation
      toSlide.classList.add('active');
      gsap.set(toSlide, {
        rotateY: inRotateY,
        z: -420,
        x: inX,
        opacity: 0,
        transformOrigin: '50% 50%'
      });

      tl.to(toSlide, {
        duration: 0.52,
        rotateY: 0,
        z: 0,
        x: 0,
        opacity: 1,
        ease: 'power2.out'
      }, 0.08);
    },

    playSlideEntrance: function (slideIndex) {
      if (!window.gsap) return;

      var slideEl = document.querySelector('.slide[data-slide="' + slideIndex + '"]');
      if (!slideEl) return;

      if (this.reducedMotion) {
        // Skip entrance transforms, ensure visible
        gsap.set(slideEl.querySelectorAll('.anim-stagger, .team-card, .problem-card, .comparison-panel, .comparison-item, .orbit-node, .solution-center-hub, .summary-pill, .door-leaf, .door-center-badge, .flip-card, .flow-node-item, .arch-layer, .tech-chip, .erd-table-tile, .erd-rel-line, .flying-asset, .browser-window-frame, .tour-caption-bar, .tour-thumbnail-column, .video-player-container, .video-chapters-column, .security-lock-card, .role-matrix-frame, .eval-column-card, .seed-data-banner, .closing-thank-you, .closing-member-chip, .closing-qa-wrap'), {
          opacity: 1, y: 0, x: 0, z: 0, scale: 1
        });
        var dLeft = document.getElementById('door-left');
        var dRight = document.getElementById('door-right');
        if (dLeft) gsap.set(dLeft, { rotateY: -115 });
        if (dRight) gsap.set(dRight, { rotateY: 115 });
        return;
      }

      if (slideIndex === 1) {
        // Slide 1 Welcome Staggered entrance
        var elements = slideEl.querySelectorAll('.hero-stagger');
        if (elements.length > 0) {
          gsap.fromTo(elements,
            { opacity: 0, y: 25 },
            {
              opacity: 1,
              y: 0,
              duration: 0.7,
              stagger: 0.12,
              ease: 'power2.out'
            }
          );
        }
      } else if (slideIndex === 2) {
        // Slide 2 Team Cards flying in from depth
        var cards = slideEl.querySelectorAll('.team-card');
        var heading2 = slideEl.querySelector('.section-header');

        if (heading2) {
          gsap.fromTo(heading2, { opacity: 0, y: -20 }, { opacity: 1, y: 0, duration: 0.5, ease: 'power2.out' });
        }

        if (cards.length > 0) {
          gsap.fromTo(cards,
            {
              opacity: 0,
              y: 60,
              scale: 0.75
            },
            {
              opacity: 1,
              y: 0,
              scale: function (index, target) {
                return target.dataset.isLead === 'true' ? 1.08 : 1.0;
              },
              duration: 0.75,
              stagger: 0.08,
              ease: 'back.out(1.15)'
            }
          );
        }
      } else if (slideIndex === 3) {
        // Slide 3 The Problem Cards entrance
        var heading3 = slideEl.querySelector('.section-header');
        var cards3 = slideEl.querySelectorAll('.problem-card');
        var driftIcons = slideEl.querySelectorAll('.drift-icon');

        if (heading3) {
          gsap.fromTo(heading3, { opacity: 0, y: -20 }, { opacity: 1, y: 0, duration: 0.5, ease: 'power2.out' });
        }

        if (driftIcons.length > 0) {
          gsap.fromTo(driftIcons,
            { opacity: 0, scale: 0.75 },
            {
              opacity: function (i, el) {
                return (el.classList.contains('icon-warn-1') || el.classList.contains('icon-warn-2')) ? 0.09 : 0.12;
              },
              scale: 1,
              duration: 1.0,
              stagger: 0.08,
              ease: 'power2.out'
            }
          );
        }

        if (cards3.length > 0) {
          gsap.fromTo(cards3,
            { opacity: 0, y: 45, z: -160, scale: 0.88 },
            {
              opacity: 1,
              y: 0,
              z: 0,
              scale: 1,
              duration: 0.65,
              stagger: 0.07,
              ease: 'back.out(1.15)',
              delay: 0.1
            }
          );
        }
      } else if (slideIndex === 4) {
        // Slide 4 Before vs After: Central Door Opens & Panels Tilt
        var heading4 = slideEl.querySelector('.section-header');
        var panelBefore = document.getElementById('panel-before');
        var panelAfter = document.getElementById('panel-after');
        var doorLeft = document.getElementById('door-left');
        var doorRight = document.getElementById('door-right');
        var doorBadge = slideEl.querySelector('.door-center-badge');
        var itemsBefore = slideEl.querySelectorAll('#list-before .comparison-item');
        var itemsAfter = slideEl.querySelectorAll('#list-after .comparison-item');

        if (heading4) {
          gsap.fromTo(heading4, { opacity: 0, y: -20 }, { opacity: 1, y: 0, duration: 0.5, ease: 'power2.out' });
        }

        // Doors animate open like double doors
        if (doorLeft && doorRight) {
          gsap.fromTo(doorLeft,
            { rotateY: 0 },
            { rotateY: -115, duration: 0.8, ease: 'power2.inOut', delay: 0.1 }
          );
          gsap.fromTo(doorRight,
            { rotateY: 0 },
            { rotateY: 115, duration: 0.8, ease: 'power2.inOut', delay: 0.1 }
          );
        }

        if (doorBadge) {
          gsap.fromTo(doorBadge,
            { scale: 0.4, opacity: 0 },
            { scale: 1, opacity: 1, duration: 0.5, ease: 'back.out(1.5)', delay: 0.15 }
          );
        }

        // Left and right panels tilt toward each other in 3D
        if (panelBefore) {
          gsap.fromTo(panelBefore,
            { opacity: 0, x: -50, rotateY: 28 },
            { opacity: 1, x: 0, rotateY: 9, duration: 0.7, ease: 'power2.out', delay: 0.15 }
          );
        }

        if (panelAfter) {
          gsap.fromTo(panelAfter,
            { opacity: 0, x: 50, rotateY: -28 },
            { opacity: 1, x: 0, rotateY: -9, duration: 0.7, ease: 'power2.out', delay: 0.15 }
          );
        }

        // List items stagger in
        if (itemsBefore.length > 0) {
          gsap.fromTo(itemsBefore,
            { opacity: 0, x: -16 },
            { opacity: 1, x: 0, duration: 0.45, stagger: 0.05, ease: 'power2.out', delay: 0.35 }
          );
        }

        if (itemsAfter.length > 0) {
          gsap.fromTo(itemsAfter,
            { opacity: 0, x: 16 },
            { opacity: 1, x: 0, duration: 0.45, stagger: 0.05, ease: 'power2.out', delay: 0.35 }
          );
        }
      } else if (slideIndex === 5) {
        // Slide 5 Our Solution: Central Hub & Orbiting Module Nodes
        var heading5 = slideEl.querySelector('.section-header');
        var hub = document.getElementById('solution-center-hub');
        var lines = slideEl.querySelectorAll('.orbit-svg-line');
        var nodes = slideEl.querySelectorAll('.orbit-node');
        var summaryBanner = document.getElementById('solution-summary-banner');

        if (heading5) {
          gsap.fromTo(heading5, { opacity: 0, y: -20 }, { opacity: 1, y: 0, duration: 0.5, ease: 'power2.out' });
        }

        // Hub blooms from center
        if (hub) {
          gsap.fromTo(hub,
            { scale: 0.5, opacity: 0 },
            { scale: 1, opacity: 1, duration: 0.7, ease: 'back.out(1.4)', delay: 0.1 }
          );
        }

        // 6 Orbit Nodes bloom outward from depth
        if (nodes.length > 0) {
          gsap.fromTo(nodes,
            { opacity: 0, scale: 0.5, z: -120 },
            { opacity: 1, scale: 1, z: 0, duration: 0.65, stagger: 0.07, ease: 'back.out(1.2)', delay: 0.25 }
          );
        }

        // Connecting lines fade & draw in
        if (lines.length > 0) {
          gsap.fromTo(lines,
            { opacity: 0 },
            { opacity: 1, duration: 0.6, stagger: 0.06, ease: 'power2.out', delay: 0.35 }
          );
        }

        // Summary pill at bottom
        if (summaryBanner) {
          gsap.fromTo(summaryBanner,
            { opacity: 0, y: 20 },
            { opacity: 1, y: 0, duration: 0.55, ease: 'power2.out', delay: 0.5 }
          );
        }
      } else if (slideIndex === 6) {
        // Slide 6 Features: 3D Flip-Cards Stagger from Depth
        var heading6 = slideEl.querySelector('.section-header');
        var flipCards = slideEl.querySelectorAll('.flip-card');
        var hint6 = slideEl.querySelector('.features-footer-hint');

        if (heading6) {
          gsap.fromTo(heading6, { opacity: 0, y: -20 }, { opacity: 1, y: 0, duration: 0.5, ease: 'power2.out' });
        }

        if (flipCards.length > 0) {
          gsap.fromTo(flipCards,
            { opacity: 0, y: 35, z: -160, scale: 0.88 },
            {
              opacity: 1,
              y: 0,
              z: 0,
              scale: 1,
              duration: 0.65,
              stagger: 0.05,
              ease: 'back.out(1.15)',
              delay: 0.1
            }
          );
        }

        if (hint6) {
          gsap.fromTo(hint6, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.5, ease: 'power2.out', delay: 0.55 });
        }
      } else if (slideIndex === 7) {
        // Slide 7 How It Works: Flows light up & Offboarding triggers
        var heading7 = slideEl.querySelector('.section-header');
        var hwNodes = slideEl.querySelectorAll('#flow-hardware .flow-node-item');
        var licNodes = slideEl.querySelectorAll('#flow-license .flow-node-item');
        var self = this;

        if (heading7) {
          gsap.fromTo(heading7, { opacity: 0, y: -20 }, { opacity: 1, y: 0, duration: 0.5, ease: 'power2.out' });
        }

        // Sequential light up of Flow 1
        if (hwNodes.length > 0) {
          gsap.fromTo(hwNodes,
            { opacity: 0.3, scale: 0.9 },
            { opacity: 1, scale: 1, duration: 0.45, stagger: 0.08, ease: 'back.out(1.2)', delay: 0.1 }
          );
        }

        // Sequential light up of Flow 2
        if (licNodes.length > 0) {
          gsap.fromTo(licNodes,
            { opacity: 0.3, scale: 0.9 },
            { opacity: 1, scale: 1, duration: 0.45, stagger: 0.08, ease: 'back.out(1.2)', delay: 0.3 }
          );
        }

        // Trigger offboarding mini-animation
        setTimeout(function () {
          self.playOffboardingAnimation();
        }, 550);
      } else if (slideIndex === 8) {
        // Slide 8 Architecture: 3D Exploded 4-Layer Stack Separates
        var heading8 = slideEl.querySelector('.section-header');
        var layers = slideEl.querySelectorAll('.arch-layer');
        var techChips = slideEl.querySelectorAll('.tech-chip');

        if (heading8) {
          gsap.fromTo(heading8, { opacity: 0, y: -20 }, { opacity: 1, y: 0, duration: 0.5, ease: 'power2.out' });
        }

        if (layers.length > 0) {
          gsap.fromTo(layers,
            { opacity: 0, y: 35, z: -140, scale: 0.92 },
            {
              opacity: 1,
              y: 0,
              z: 0,
              scale: 1,
              duration: 0.65,
              stagger: 0.09,
              ease: 'power2.out',
              delay: 0.15
            }
          );
        }

        if (techChips.length > 0) {
          gsap.fromTo(techChips,
            { opacity: 0, y: 15, scale: 0.88 },
            {
              opacity: 1,
              y: 0,
              scale: 1,
              duration: 0.45,
              stagger: 0.03,
              ease: 'power2.out',
              delay: 0.45
            }
          );
        }
      } else if (slideIndex === 9) {
        // Slide 9 Database Design: 8 Tables & Relationship Lines Draw In
        var heading9 = slideEl.querySelector('.section-header');
        var legend9 = document.getElementById('erd-legend');
        var tables = slideEl.querySelectorAll('.erd-table-tile');
        var relLines = slideEl.querySelectorAll('.erd-rel-line');

        if (heading9) {
          gsap.fromTo(heading9, { opacity: 0, y: -20 }, { opacity: 1, y: 0, duration: 0.5, ease: 'power2.out' });
        }

        if (legend9) {
          gsap.fromTo(legend9, { opacity: 0, y: -10 }, { opacity: 1, y: 0, duration: 0.45, ease: 'power2.out', delay: 0.1 });
        }

        if (tables.length > 0) {
          gsap.fromTo(tables,
            { opacity: 0, scale: 0.75, z: -120 },
            {
              opacity: 1,
              scale: 1,
              z: 0,
              duration: 0.6,
              stagger: 0.06,
              ease: 'back.out(1.2)',
              delay: 0.15
            }
          );
        }

        if (relLines.length > 0) {
          gsap.fromTo(relLines,
            { opacity: 0 },
            {
              opacity: 1,
              duration: 0.65,
              stagger: 0.04,
              ease: 'power2.out',
              delay: 0.35
            }
          );
        }
      } else if (slideIndex === 10) {
        // Slide 10 Product Tour Entrance
        var heading10 = slideEl.querySelector('.section-header');
        var browserFrame = document.getElementById('tour-browser-frame');
        var captionBar = slideEl.querySelector('.tour-caption-bar');
        var thumbsCol = slideEl.querySelector('.tour-thumbnail-column');

        if (heading10) {
          gsap.fromTo(heading10, { opacity: 0, y: -20 }, { opacity: 1, y: 0, duration: 0.5, ease: 'power2.out' });
        }

        if (browserFrame) {
          gsap.fromTo(browserFrame,
            { opacity: 0, y: 35, z: -140, scale: 0.94 },
            { opacity: 1, y: 0, z: 0, scale: 1, duration: 0.7, ease: 'power2.out', delay: 0.15 }
          );
        }

        if (captionBar) {
          gsap.fromTo(captionBar,
            { opacity: 0, y: 15 },
            { opacity: 1, y: 0, duration: 0.5, ease: 'power2.out', delay: 0.3 }
          );
        }

        if (thumbsCol) {
          gsap.fromTo(thumbsCol,
            { opacity: 0, x: 30 },
            { opacity: 1, x: 0, duration: 0.6, ease: 'power2.out', delay: 0.25 }
          );
        }
      } else if (slideIndex === 11) {
        // Slide 11 Demo Video Entrance
        var heading11 = slideEl.querySelector('.section-header');
        var videoContainer = document.getElementById('video-player-container');
        var chaptersCol = slideEl.querySelector('.video-chapters-column');

        if (heading11) {
          gsap.fromTo(heading11, { opacity: 0, y: -20 }, { opacity: 1, y: 0, duration: 0.5, ease: 'power2.out' });
        }

        if (videoContainer) {
          gsap.fromTo(videoContainer,
            { opacity: 0, scale: 0.9, z: -140 },
            { opacity: 1, scale: 1, z: 0, duration: 0.7, ease: 'back.out(1.15)', delay: 0.15 }
          );
        }

        if (chaptersCol) {
          gsap.fromTo(chaptersCol,
            { opacity: 0, x: 30 },
            { opacity: 1, x: 0, duration: 0.6, ease: 'power2.out', delay: 0.25 }
          );
        }

        // Check if video source fails or is missing when entering slide 11
        if (this.videoEl) {
          if (this.videoEl.error || !this.videoEl.currentSrc) {
            var missingFallback = document.getElementById('video-missing-fallback');
            if (missingFallback && missingFallback.style.display !== 'none') {
              this.triggerVideoFallbackCountdown();
            }
          }
        }
      } else if (slideIndex === 12) {
        // Slide 12 Security & Roles Entrance
        var heading12 = slideEl.querySelector('.section-header');
        var lockCards = slideEl.querySelectorAll('.security-lock-card');
        var roleMatrix = document.getElementById('role-matrix-frame');

        if (heading12) {
          gsap.fromTo(heading12, { opacity: 0, y: -20 }, { opacity: 1, y: 0, duration: 0.5, ease: 'power2.out' });
        }

        if (lockCards.length > 0) {
          gsap.fromTo(lockCards,
            { opacity: 0, y: 30, z: -120, scale: 0.9 },
            { opacity: 1, y: 0, z: 0, scale: 1, duration: 0.6, stagger: 0.06, ease: 'back.out(1.15)', delay: 0.1 }
          );
        }

        if (roleMatrix) {
          gsap.fromTo(roleMatrix,
            { opacity: 0, x: 40, rotateY: -14 },
            { opacity: 1, x: 0, rotateY: -3, duration: 0.7, ease: 'power2.out', delay: 0.25 }
          );
        }
      } else if (slideIndex === 13) {
        // Slide 13 Evaluation: 3 Columns Rising in 3D
        var heading13 = slideEl.querySelector('.section-header');
        var evalCards = slideEl.querySelectorAll('.eval-column-card');
        var seedBanner = document.getElementById('seed-data-banner');

        if (heading13) {
          gsap.fromTo(heading13, { opacity: 0, y: -20 }, { opacity: 1, y: 0, duration: 0.5, ease: 'power2.out' });
        }

        if (evalCards.length > 0) {
          gsap.fromTo(evalCards,
            { opacity: 0, y: 45, z: -140, scale: 0.92 },
            { opacity: 1, y: 0, z: 0, scale: 1, duration: 0.65, stagger: 0.1, ease: 'power2.out', delay: 0.15 }
          );
        }

        if (seedBanner) {
          gsap.fromTo(seedBanner,
            { opacity: 0, y: 15 },
            { opacity: 1, y: 0, duration: 0.5, ease: 'power2.out', delay: 0.45 }
          );
        }
      } else if (slideIndex === 14) {
        // Slide 14 Thank You & Closing
        var thankYou = document.getElementById('closing-thank-you');
        var qaWrap = slideEl.querySelector('.closing-qa-wrap');
        var teamChips = slideEl.querySelectorAll('.closing-member-chip');
        var tagline = document.getElementById('closing-tagline-pill');

        if (thankYou) {
          gsap.fromTo(thankYou,
            { opacity: 0, scale: 0.8, y: 20 },
            { opacity: 1, scale: 1, y: 0, duration: 0.8, ease: 'back.out(1.2)', delay: 0.1 }
          );
        }

        if (qaWrap) {
          gsap.fromTo(qaWrap,
            { opacity: 0, y: 15 },
            { opacity: 1, y: 0, duration: 0.55, ease: 'power2.out', delay: 0.25 }
          );
        }

        if (teamChips.length > 0) {
          gsap.fromTo(teamChips,
            { opacity: 0, y: 20, scale: 0.9 },
            { opacity: 1, y: 0, scale: 1, duration: 0.5, stagger: 0.07, ease: 'back.out(1.15)', delay: 0.35 }
          );
        }

        if (tagline) {
          gsap.fromTo(tagline,
            { opacity: 0, y: 10 },
            { opacity: 1, y: 0, duration: 0.5, ease: 'power2.out', delay: 0.55 }
          );
        }
      }
    },

    updateCounter: function (index) {
      var counterEl = document.getElementById('slide-counter');
      if (counterEl) {
        counterEl.innerHTML = '<span class="current">' + index + '</span><span class="sep">/</span><span class="total">' + this.totalSlides + '</span>';
      }
    },

    updateProgressBar: function (index) {
      var bar = document.getElementById('progress-bar-fill');
      if (bar) {
        var pct = this.totalSlides > 1 ? ((index - 1) / (this.totalSlides - 1)) * 100 : 100;
        bar.style.width = pct + '%';
      }
    },

    updateDots: function (index) {
      var dots = document.querySelectorAll('.nav-dot');
      dots.forEach(function (d) {
        var target = parseInt(d.dataset.targetSlide, 10);
        d.classList.toggle('active', target === index);
      });
    },

    initCards3DTilt: function () {
      var self = this;
      var cards = document.querySelectorAll('.team-card');

      cards.forEach(function (card) {
        var glare = card.querySelector('.team-card-glare');

        card.addEventListener('mousemove', function (e) {
          if (self.reducedMotion || window.innerWidth < 900) return;

          var rect = card.getBoundingClientRect();
          var x = e.clientX - rect.left;
          var y = e.clientY - rect.top;

          var pctX = x / rect.width;
          var pctY = y / rect.height;

          // Subtle tilt: +/- 12 degrees
          var tiltY = (pctX - 0.5) * 16;
          var tiltX = (0.5 - pctY) * 16;

          card.style.setProperty('--card-tilt-x', tiltX.toFixed(2) + 'deg');
          card.style.setProperty('--card-tilt-y', tiltY.toFixed(2) + 'deg');

          // Position glare
          if (glare) {
            glare.style.opacity = '1';
            glare.style.background = 'radial-gradient(circle at ' +
              (pctX * 100).toFixed(1) + '% ' +
              (pctY * 100).toFixed(1) + '%, rgba(255, 255, 255, 0.22), transparent 60%)';
          }
        });

        card.addEventListener('mouseleave', function () {
          card.style.setProperty('--card-tilt-x', '0deg');
          card.style.setProperty('--card-tilt-y', '0deg');
          if (glare) {
            glare.style.opacity = '0';
          }
        });
      });

      // Problem cards interactive glow positioning
      var problemCards = document.querySelectorAll('.problem-card');
      problemCards.forEach(function (pCard) {
        var glow = pCard.querySelector('.problem-card-glow');
        pCard.addEventListener('mousemove', function (e) {
          if (self.reducedMotion) return;
          var rect = pCard.getBoundingClientRect();
          var pctX = (e.clientX - rect.left) / rect.width;
          var pctY = (e.clientY - rect.top) / rect.height;
          if (glow) {
            glow.style.background = 'radial-gradient(circle at ' +
              (pctX * 100).toFixed(1) + '% ' +
              (pctY * 100).toFixed(1) + '%, rgba(99, 102, 241, 0.32), transparent 70%)';
          }
        });
      });
    }
  };

  window.SlideEngine = SlideEngine;

  // Auto-init on DOMContentLoaded
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      SlideEngine.init();
    });
  } else {
    SlideEngine.init();
  }
})();
