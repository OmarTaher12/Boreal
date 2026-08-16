(function(){
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ============================================================
     LOADER
     ============================================================ */
  window.addEventListener("load", function(){
    var loader = document.getElementById("loader");
    var bar = loader ? loader.querySelector(".loader-bar span") : null;
    if(bar) bar.style.transition = "width 1.1s cubic-bezier(.4,0,.2,1)";
    requestAnimationFrame(function(){
      if(bar) bar.style.width = "100%";
    });
    setTimeout(function(){
      if(loader){
        loader.style.transition = "opacity .6s ease, visibility .6s ease";
        loader.style.opacity = "0";
        setTimeout(function(){ loader.style.display = "none"; }, 650);
      }
      document.body.classList.add("is-ready");
      playHeroIntro();
    }, 900);
  });

  /* ============================================================
     LENIS SMOOTH SCROLL
     ============================================================ */
  var lenis = null;
  if(!reduceMotion && window.Lenis){
    lenis = new window.Lenis({
      duration: 1.1,
      easing: function(t){ return Math.min(1, 1.001 - Math.pow(2, -10 * t)); },
      smoothWheel: true,
    });
    function raf(time){
      lenis.raf(time);
      requestAnimationFrame(raf);
    }
    requestAnimationFrame(raf);

    if(window.gsap && window.ScrollTrigger){
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add(function(time){ lenis.raf(time * 1000); });
      gsap.ticker.lagSmoothing(0);
    }
  }

  /* ============================================================
     NAV — scroll state + smooth anchor nav + dark/light contrast
     ============================================================ */
  var nav = document.getElementById("nav");
  var navToggle = document.getElementById("navToggle");
  var mobileMenu = document.getElementById("mobileMenu");

  function updateNavScrollState(){
    if(window.scrollY > 40){ nav.classList.add("is-scrolled"); }
    else{ nav.classList.remove("is-scrolled"); }
  }
  window.addEventListener("scroll", updateNavScrollState, { passive:true });
  updateNavScrollState();

  // sections that need a dark nav (light background) when nav overlaps them
  var lightSections = document.querySelectorAll(".intro, .camps, .stages, .how");
  function updateNavContrast(){
    var navRect = nav.getBoundingClientRect();
    var probeY = navRect.bottom - 4;
    var isDark = false;
    lightSections.forEach(function(sec){
      var r = sec.getBoundingClientRect();
      if(probeY >= r.top && probeY <= r.bottom) isDark = true;
    });
    nav.classList.toggle("is-dark", isDark);
  }
  window.addEventListener("scroll", updateNavContrast, { passive:true });
  window.addEventListener("resize", updateNavContrast);
  window.addEventListener("load", updateNavContrast);
  updateNavContrast();
  // belt-and-braces: keep it in sync every frame too, in case smooth-scroll
  // (Lenis) or anchor jumps don't reliably fire native scroll events
  (function navContrastLoop(){
    updateNavContrast();
    requestAnimationFrame(navContrastLoop);
  })();

  function closeMenu(){
    mobileMenu.classList.remove("is-open");
    navToggle.classList.remove("is-open");
    navToggle.setAttribute("aria-expanded","false");
  }

  navToggle.addEventListener("click", function(){
    var open = mobileMenu.classList.toggle("is-open");
    navToggle.classList.toggle("is-open", open);
    navToggle.setAttribute("aria-expanded", open ? "true" : "false");
  });

  document.querySelectorAll("[data-nav]").forEach(function(link){
    link.addEventListener("click", function(e){
      var href = link.getAttribute("href");
      if(!href || href.charAt(0) !== "#") return;
      var target = document.querySelector(href);
      if(!target) return;
      e.preventDefault();
      closeMenu();
      if(lenis){ lenis.scrollTo(target, { offset: -10, duration: 1.3 }); }
      else { target.scrollIntoView({ behavior:"smooth" }); }
    });
  });

  document.querySelectorAll("[data-nolink]").forEach(function(a){
    a.addEventListener("click", function(e){ e.preventDefault(); });
  });

  /* ============================================================
     HERO INTRO ANIMATION
     ============================================================ */
  function playHeroIntro(){
    var lines = document.querySelectorAll(".hero .reveal-line");
    if(reduceMotion || !window.gsap){
      lines.forEach(function(l){ l.style.opacity = 1; l.style.transform = "none"; });
      return;
    }
    gsap.to(lines, {
      y: 0, opacity: 1, duration: 1.1, ease: "power3.out",
      stagger: 0.09, delay: 0.15
    });
  }

  /* ============================================================
     SCROLL REVEALS (IntersectionObserver — lightweight, no GSAP dependency)
     ============================================================ */
  var revealTargets = document.querySelectorAll(".reveal-up, .reveal-word");
  if("IntersectionObserver" in window && !reduceMotion){
    var io = new IntersectionObserver(function(entries){
      entries.forEach(function(entry){
        if(entry.isIntersecting){
          var el = entry.target;
          if(el.classList.contains("reveal-word")){
            var idx = Array.prototype.indexOf.call(el.parentElement.children, el);
            setTimeout(function(){ el.classList.add("is-inview"); }, idx * 28);
          } else {
            el.classList.add("is-inview");
          }
          io.unobserve(el);
        }
      });
    }, { threshold: 0.15, rootMargin: "0px 0px -8% 0px" });
    revealTargets.forEach(function(el){ io.observe(el); });
  } else {
    revealTargets.forEach(function(el){ el.classList.add("is-inview"); });
  }

  /* ============================================================
     EXPERIENCE ROWS — subtle parallax image on scroll (GSAP)
     ============================================================ */
  if(window.gsap && window.ScrollTrigger && !reduceMotion){
    gsap.registerPlugin(ScrollTrigger);
    document.querySelectorAll(".exp-media img").forEach(function(img){
      gsap.fromTo(img, { yPercent: -6 }, {
        yPercent: 6, ease:"none",
        scrollTrigger: { trigger: img, start:"top bottom", end:"bottom top", scrub: true }
      });
    });
    gsap.fromTo(".hero-bg img", { yPercent: 0 }, {
      yPercent: 14, ease:"none",
      scrollTrigger: { trigger: ".hero", start:"top top", end:"bottom top", scrub: true }
    });

    // subtle horizontal drift on large section titles — typography movement
    document.querySelectorAll(".section-title").forEach(function(title){
      gsap.fromTo(title, { xPercent: -2.5 }, {
        xPercent: 2.5, ease:"none",
        scrollTrigger: { trigger: title, start:"top bottom", end:"bottom top", scrub: 1.2 }
      });
    });

    // quote block — gentle scale-in as it enters
    var quoteText = document.querySelector(".quote-text");
    if(quoteText){
      gsap.fromTo(quoteText, { scale:.94 }, {
        scale:1, ease:"none",
        scrollTrigger: { trigger:".quote-section", start:"top bottom", end:"center center", scrub: true }
      });
    }
  }

  /* ============================================================
     CAMP CARDS — expand/collapse
     ============================================================ */
  document.querySelectorAll("[data-toggle]").forEach(function(btn){
    btn.setAttribute("aria-expanded", "false");
    btn.addEventListener("click", function(){
      var card = btn.closest("[data-camp]");
      var open = card.classList.toggle("is-open");
      btn.setAttribute("aria-expanded", open ? "true" : "false");
    });
  });

  /* ============================================================
     JOURNEY MAP — waypoint data + interaction
     ============================================================ */
  var mapStops = [
    {
      name: "Vancouver", num: "START — 00",
      desc: "The journey begins on the Pacific coast — temperate rainforest meets the sea before the route turns inland toward the mountains.",
      stats: [["49.28°N","LATITUDE"], ["0 KM","DISTANCE"], ["SEA LVL","ELEVATION"], ["9°C","AVG TEMP"]]
    },
    {
      name: "British Columbia", num: "STOP — 01",
      desc: "Coast Mountains rise sharply from fjord-cut shoreline. Three days spent tracking glacial rivers inland.",
      stats: [["50.1°N","LATITUDE"], ["720 KM","DISTANCE"], ["2,200 M","ELEVATION"], ["4°C","AVG TEMP"]]
    },
    {
      name: "Rocky Mountains", num: "STOP — 02",
      desc: "Limestone peaks and glacial lakes. The route climbs above the treeline before dropping into Banff and Jasper.",
      stats: [["51.4°N","LATITUDE"], ["1,340 KM","DISTANCE"], ["1,880 M","ELEVATION"], ["1°C","AVG TEMP"]]
    },
    {
      name: "Yukon", num: "STOP — 03",
      desc: "Canada's tallest peak and largest icefield outside the poles. Days here are shaped entirely by weather.",
      stats: [["60.7°N","LATITUDE"], ["2,610 KM","DISTANCE"], ["900 M","ELEVATION"], ["−4°C","AVG TEMP"]]
    },
    {
      name: "Arctic Canada", num: "FINAL — 04",
      desc: "The journey ends where the map runs out of names — sea ice, fjords, and silence above the Arctic Circle.",
      stats: [["72.7°N","LATITUDE"], ["3,980 KM","DISTANCE"], ["400 M","ELEVATION"], ["−18°C","AVG TEMP"]]
    }
  ];

  var mapPanel = document.getElementById("mapPanel");
  var mapDots = document.getElementById("mapDots");
  var waypoints = document.querySelectorAll(".waypoint");

  function renderMapStop(i){
    var s = mapStops[i];
    mapPanel.innerHTML =
      '<span class="map-loc-num">' + s.num + '</span>' +
      '<h3 class="map-loc-name">' + s.name + '</h3>' +
      '<p class="map-loc-desc">' + s.desc + '</p>' +
      '<div class="map-stats">' +
        s.stats.map(function(st){
          return '<div class="map-stat"><b>' + st[0] + '</b><span>' + st[1] + '</span></div>';
        }).join("") +
      '</div>';

    waypoints.forEach(function(w){ w.classList.toggle("is-active", Number(w.dataset.stop) === i); });
    if(mapDots){
      mapDots.querySelectorAll("button").forEach(function(d,idx){ d.classList.toggle("is-active", idx === i); });
    }
  }

  if(mapDots){
    mapStops.forEach(function(_, i){
      var b = document.createElement("button");
      b.type = "button";
      b.setAttribute("aria-label", "Show " + mapStops[i].name + " on the route");
      b.addEventListener("click", function(){ renderMapStop(i); });
      mapDots.appendChild(b);
    });
  }
  waypoints.forEach(function(w){
    w.addEventListener("click", function(){ renderMapStop(Number(w.dataset.stop)); });
    w.addEventListener("mouseenter", function(){ w.classList.add("is-active"); });
    w.addEventListener("keydown", function(e){
      if(e.key === "Enter" || e.key === " "){
        e.preventDefault();
        renderMapStop(Number(w.dataset.stop));
      }
    });
  });
  if(mapPanel) renderMapStop(0);

  /* ============================================================
     FILM SECTION — plays the inline video, or falls back to a
     lightbox if only a still image is present. Wrapped so a
     missing element here can never break the rest of the script.
     ============================================================ */
  try{
    var watchBtn = document.getElementById("watchFilmBtn");
    var watchFilmText = document.getElementById("watchFilmText");
    var filmVideo = document.getElementById("filmVideo");
    var filmImg = document.getElementById("filmImg");

    if(watchBtn && filmVideo){
      // Inline video: button toggles play/pause on the video itself.
      filmVideo.setAttribute("playsinline", "");
      var setLabel = function(playing){
        if(watchFilmText) watchFilmText.textContent = playing ? "Pause Film" : "Watch Film";
        watchBtn.setAttribute("aria-pressed", playing ? "true" : "false");
        document.querySelector(".film").classList.toggle("is-playing", playing);
      };
      watchBtn.addEventListener("click", function(){
        if(filmVideo.paused){
          filmVideo.muted = false;
          var playPromise = filmVideo.play();
          if(playPromise && playPromise.catch){
            playPromise.catch(function(){
              // autoplay-with-sound blocked — retry muted so playback still starts
              filmVideo.muted = true;
              filmVideo.play();
            });
          }
        } else {
          filmVideo.pause();
        }
      });
      filmVideo.addEventListener("play", function(){ setLabel(true); });
      filmVideo.addEventListener("pause", function(){ setLabel(false); });
      filmVideo.addEventListener("ended", function(){ setLabel(false); });
    } else if(watchBtn && filmImg){
      // Fallback: still-image lightbox (legacy markup without a video)
      var lightbox = document.createElement("div");
      lightbox.className = "film-lightbox";
      lightbox.innerHTML =
        '<button class="film-lightbox-close" type="button">Close <span>&times;</span></button>' +
        '<img src="' + filmImg.src + '" alt="Field footage still — aurora over the wild north">' +
        '<div class="film-lightbox-caption">FIELD FOOTAGE — NO. 004 — AURORA SEQUENCE</div>';
      document.body.appendChild(lightbox);

      var openLightbox = function(){ lightbox.classList.add("is-open"); document.body.style.overflow = "hidden"; };
      var closeLightbox = function(){ lightbox.classList.remove("is-open"); document.body.style.overflow = ""; };

      watchBtn.addEventListener("click", openLightbox);
      lightbox.querySelector(".film-lightbox-close").addEventListener("click", closeLightbox);
      lightbox.addEventListener("click", function(e){ if(e.target === lightbox) closeLightbox(); });
      document.addEventListener("keydown", function(e){ if(e.key === "Escape") closeLightbox(); });
    }
  } catch(err){ console.error("Film section init failed:", err); }

  /* ============================================================
     IMAGE REVEALS — clip/scale uncover on scroll into view
     ============================================================ */
  try{
    var revealImgs = document.querySelectorAll(".img-reveal");
    if("IntersectionObserver" in window){
      var imgIO = new IntersectionObserver(function(entries){
        entries.forEach(function(entry){
          if(entry.isIntersecting){
            entry.target.classList.add("is-inview");
            imgIO.unobserve(entry.target);
          }
        });
      }, { threshold: 0.2, rootMargin: "0px 0px -6% 0px" });
      revealImgs.forEach(function(el){ imgIO.observe(el); });
    } else {
      revealImgs.forEach(function(el){ el.classList.add("is-inview"); });
    }
  } catch(err){ console.error("Image reveal init failed:", err); }

  /* ============================================================
     CUSTOM CURSOR — small red dot, desktop only
     ============================================================ */
  var isTouch = window.matchMedia("(hover:none), (pointer:coarse)").matches;
  try{
    var cursor = document.getElementById("cursor");
    if(cursor && !isTouch && !reduceMotion){
      document.documentElement.classList.add("has-custom-cursor");

      document.addEventListener("mousemove", function(e){
        cursor.style.setProperty("--cx", e.clientX + "px");
        cursor.style.setProperty("--cy", e.clientY + "px");
        cursor.classList.add("is-visible");
      });
      document.addEventListener("mouseleave", function(){ cursor.classList.remove("is-visible"); });
      document.addEventListener("mousedown", function(){ cursor.classList.add("is-pressed"); });
      document.addEventListener("mouseup", function(){ cursor.classList.remove("is-pressed"); });

      document.querySelectorAll("[data-cursor]").forEach(function(el){
        el.addEventListener("mouseenter", function(){ cursor.classList.add("is-active"); });
        el.addEventListener("mouseleave", function(){ cursor.classList.remove("is-active"); });
      });
    } else if(cursor){
      cursor.style.display = "none";
    }
  } catch(err){ console.error("Custom cursor init failed:", err); }

  /* ============================================================
     MAGNETIC BUTTONS — subtle pointer-follow on CTAs
     ============================================================ */
  try{
    if(!isTouch && !reduceMotion){
      document.querySelectorAll(".btn, .exp-cta").forEach(function(el){
        el.addEventListener("mousemove", function(e){
          var r = el.getBoundingClientRect();
          var mx = (e.clientX - r.left - r.width/2) * 0.22;
          var my = (e.clientY - r.top - r.height/2) * 0.28;
          el.style.setProperty("--mx", mx + "px");
          el.style.setProperty("--my", my + "px");
        });
        el.addEventListener("mouseleave", function(){
          el.style.setProperty("--mx", "0px");
          el.style.setProperty("--my", "0px");
        });
      });
    }
  } catch(err){ console.error("Magnetic buttons init failed:", err); }

  /* ============================================================
     STAGES — scroll progress rail fill
     ============================================================ */
  try{
    var stagesList = document.getElementById("stagesList");
    var stagesRailFill = document.getElementById("stagesRailFill");
    var updateStagesRail = function(){
      if(!stagesList || !stagesRailFill) return;
      var r = stagesList.getBoundingClientRect();
      var vh = window.innerHeight;
      var total = r.height + vh * 0.5;
      var passed = vh * 0.75 - r.top;
      var pct = Math.max(0, Math.min(1, passed / total));
      stagesRailFill.style.height = (pct * 100) + "%";
    };
    window.addEventListener("scroll", updateStagesRail, { passive:true });
    window.addEventListener("resize", updateStagesRail);
    updateStagesRail();
  } catch(err){ console.error("Stages rail init failed:", err); }

  /* ============================================================
     JOURNEY MAP — scroll-linked route drawing + waypoint reveal
     ============================================================ */
  try{
    var routePath = document.getElementById("routePath");
    var journeyMapSection = document.querySelector(".journey-map");
    if(routePath && journeyMapSection){
      var pathLen = routePath.getTotalLength();
      routePath.style.strokeDasharray = pathLen;
      routePath.style.strokeDashoffset = pathLen;

      var lastStop = -1;
      var applyMapProgress = function(progress){
        progress = Math.max(0, Math.min(1, progress));
        // draw the line from its start (stop 0) toward its end (final stop)
        routePath.style.strokeDashoffset = pathLen * (1 - progress);

        waypoints.forEach(function(w){
          var stop = Number(w.dataset.stop);
          var threshold = stop / (mapStops.length - 1);
          w.classList.toggle("is-visible", progress >= threshold - 0.03);
        });

        var idx = Math.round(progress * (mapStops.length - 1));
        idx = Math.max(0, Math.min(mapStops.length - 1, idx));
        if(idx !== lastStop){
          lastStop = idx;
          renderMapStop(idx);
        }
      };

      if(window.gsap && window.ScrollTrigger && !reduceMotion){
        ScrollTrigger.create({
          trigger: journeyMapSection,
          start: "top 75%",
          end: "bottom 55%",
          scrub: 0.4,
          onUpdate: function(self){ applyMapProgress(self.progress); }
        });
      } else {
        var updateMapProgress = function(){
          var r = journeyMapSection.getBoundingClientRect();
          var vh = window.innerHeight;
          var total = (r.height - vh * 0.2) || 1;
          var passed = (vh * 0.75) - r.top;
          applyMapProgress(passed / total);
        };
        window.addEventListener("scroll", updateMapProgress, { passive:true });
        window.addEventListener("resize", updateMapProgress);
        updateMapProgress();
      }
    }
  } catch(err){ console.error("Journey map scroll init failed:", err); }

  /* ============================================================
     ENQUIRE FORM — frontend-only simulated submit
     ============================================================ */
  try{
    var form = document.getElementById("enquireForm");
    if(form){
    form.addEventListener("submit", function(e){
      e.preventDefault();
      var wrap = document.querySelector(".final-cta-content");
      wrap.classList.add("is-sent");
      if(lenis){ /* keep position */ }
    });
  }
  } catch(err){ console.error("Enquire form init failed:", err); }

})();