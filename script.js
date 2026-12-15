/**
 * Oxford Adventure Tourism - Pro-Level Luxury Travel Engine
 * Features:
 * 1. Fullscreen Cinematic Opening Video Animation (with skip, mute, progress, and replay)
 * 2. Sticky Glassmorphism Header with Scroll States
 * 3. IntersectionObserver Scroll-to-Reveal Engine
 * 4. Interactive Altitude Selector for Skydiving
 * 5. Category Filtering for Curated Adventure Catalog
 * 6. Mobile Navigation Drawer
 * 7. Quick Concierge Booking WhatsApp Dispatcher
 */

document.addEventListener('DOMContentLoaded', () => {

  // =========================================================================
  // 1. HERO VIDEO PROGRESSIVE STREAMING & ON-DEMAND INTRO ANIMATION
  // =========================================================================
  const introOverlay = document.getElementById('openingVideoIntro');
  const introVideo = document.getElementById('introVideoElement');
  const replayBtn = document.getElementById('replayIntroBtn');
  const heroOceanVideo = document.getElementById('heroOceanVideo');

  let introAudioActive = false;
  let introDismissed = false;
  let introTimeoutId = null;
  let introWatchdogId = null;
  let heroVideoLoaded = false;

  function ensureHeroVideoStreaming() {
    if (!heroOceanVideo) return;
    if (!heroVideoLoaded) {
      const sourceEl = heroOceanVideo.querySelector('source[data-src]');
      if (sourceEl) {
        sourceEl.setAttribute('src', sourceEl.getAttribute('data-src'));
        sourceEl.removeAttribute('data-src');
        heroOceanVideo.load();
      }
      heroVideoLoaded = true;
    }
    heroOceanVideo.loop = true;
    heroOceanVideo.muted = true;
    heroOceanVideo.play().catch(() => {});
  }

  if (heroOceanVideo) {
    heroOceanVideo.loop = true;
    heroOceanVideo.muted = true;
    heroOceanVideo.addEventListener('ended', () => {
      heroOceanVideo.currentTime = 0;
      heroOceanVideo.play().catch(() => {});
    });

    // Defer hero video download until after load so intro video gets priority bandwidth
    if (document.readyState === 'complete') {
      ensureHeroVideoStreaming();
    } else {
      window.addEventListener('load', ensureHeroVideoStreaming, { once: true });
    }
  }

  function playHeroVideoFromStart() {
    if (!heroOceanVideo) return;
    try {
      ensureHeroVideoStreaming();
      heroOceanVideo.currentTime = 0;
      heroOceanVideo.play().catch(() => {});
    } catch (e) {}
  }

  function closeIntro() {
    if (!introOverlay || introDismissed) return;
    introDismissed = true;
    clearTimeout(introTimeoutId);
    clearTimeout(introWatchdogId);
    introOverlay.classList.add('fade-out');
    document.body.classList.remove('intro-active');
    playHeroVideoFromStart();
    if (introVideo) {
      setTimeout(() => {
        try {
          introVideo.pause();
          introVideo.currentTime = 0;
        } catch (e) {}
      }, 750);
    }
  }

  function activateSoundAndPlay() {
    if (!introVideo || introDismissed) return;
    try {
      introVideo.muted = false;
      introVideo.volume = 1.0;
      if (introVideo.currentTime > 0.8 && introVideo.currentTime < 2.5) {
        introVideo.currentTime = 0;
      }
      const p = introVideo.play();
      if (p !== undefined) {
        p.then(() => {
          introAudioActive = true;
        }).catch(() => {});
      }
    } catch (e) {}
  }

  function startIntro(isReplay = false) {
    if (!introOverlay || !introVideo) return;
    introDismissed = false;
    introAudioActive = false;
    clearTimeout(introTimeoutId);
    clearTimeout(introWatchdogId);
    introOverlay.style.display = '';
    introOverlay.classList.remove('fade-out');
    document.body.classList.add('intro-active');

    if (heroOceanVideo) {
      try {
        heroOceanVideo.pause();
      } catch (e) {}
    }

    if (isReplay) {
      introVideo.currentTime = 0;
      introVideo.muted = false;
      introVideo.volume = 1.0;
      const replayPromise = introVideo.play();
      if (replayPromise !== undefined) {
        replayPromise.then(() => {
          introAudioActive = true;
        }).catch(() => {
          introVideo.muted = true;
          introVideo.play().catch(() => closeIntro());
        });
      }
    } else {
      // Initial load: start/continue muted autoplay immediately without jarring restarts
      introVideo.muted = true;
      if (introVideo.paused) {
        introVideo.play().catch(() => closeIntro());
      }
    }

    // Watchdog: if video fails to start progressing within 3s, don't trap user on white screen
    introWatchdogId = setTimeout(() => {
      if (!introDismissed && introVideo.currentTime < 0.05 && introVideo.paused) {
        closeIntro();
      }
    }, 3000);

    // Safety fallback if video finishes or stalls
    introTimeoutId = setTimeout(() => {
      if (introOverlay && !introOverlay.classList.contains('fade-out')) {
        closeIntro();
      }
    }, 8500);
  }

  if (introOverlay && introVideo) {
    const navEntries = (window.performance && performance.getEntriesByType) ? performance.getEntriesByType('navigation') : [];
    const isReload = navEntries.length > 0 && navEntries[0].type === 'reload';
    const isFirstOpen = !sessionStorage.getItem('oxford_intro_shown');

    if (isReload || isFirstOpen) {
      sessionStorage.setItem('oxford_intro_shown', 'true');
      startIntro(false);
    } else {
      introOverlay.classList.add('fade-out');
      introOverlay.style.display = 'none';
      document.body.classList.remove('intro-active');
      introDismissed = true;
      playHeroVideoFromStart();
    }

    introVideo.addEventListener('ended', closeIntro);
    introVideo.addEventListener('error', closeIntro);

    introOverlay.addEventListener('click', () => {
      if (!introAudioActive) {
        activateSoundAndPlay();
      } else {
        closeIntro();
      }
    });

    const globalUnmuteGesture = () => {
      if (introOverlay && !introOverlay.classList.contains('fade-out') && !introAudioActive) {
        activateSoundAndPlay();
      }
    };
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeIntro();
      } else {
        globalUnmuteGesture();
      }
    });
    window.addEventListener('touchstart', globalUnmuteGesture, { passive: true });
  }

  // Replay intro trigger in footer
  if (replayBtn) {
    replayBtn.addEventListener('click', (e) => {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      startIntro(true);
    });
  }

  // =========================================================================
  // 2. STICKY GLASS NAVBAR & SCROLL PROGRESS
  // =========================================================================
  const header = document.querySelector('.main-glass-header');
  const scrollProgress = document.getElementById('scrollProgressLine');
  const scrollTopBtn = document.getElementById('scrollTopBtn');

  window.addEventListener('scroll', () => {
    const scrollY = window.pageYOffset || document.documentElement.scrollTop;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;

    if (header) {
      if (scrollY > 30) {
        header.classList.add('scrolled');
      } else {
        header.classList.remove('scrolled');
      }
    }

    if (scrollProgress && docHeight > 0) {
      const progress = (scrollY / docHeight) * 100;
      scrollProgress.style.width = `${progress}%`;
    }

    if (scrollTopBtn) {
      if (scrollY > 400) {
        scrollTopBtn.classList.add('visible');
      } else {
        scrollTopBtn.classList.remove('visible');
      }
    }
  });

  if (scrollTopBtn) {
    scrollTopBtn.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  // =========================================================================
  // 3. MOBILE NAVIGATION DRAWER
  // =========================================================================
  const mobileToggle = document.getElementById('mobileMenuToggle');
  const navLinks = document.getElementById('headerNavLinks');

  if (mobileToggle && navLinks) {
    mobileToggle.addEventListener('click', (e) => {
      e.stopPropagation();
      navLinks.classList.toggle('mobile-open');
    });

    document.addEventListener('click', (e) => {
      if (!navLinks.contains(e.target) && !mobileToggle.contains(e.target)) {
        navLinks.classList.remove('mobile-open');
      }
    });

    navLinks.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', () => {
        navLinks.classList.remove('mobile-open');
      });
    });
  }

  // =========================================================================
  // 4. SCROLL REVEAL OBSERVER
  // =========================================================================
  const revealElements = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('active');
          observer.unobserve(entry.target);
        }
      });
    }, {
      threshold: 0.08,
      rootMargin: '0px 0px -40px 0px'
    });

    revealElements.forEach(el => revealObserver.observe(el));
  } else {
    revealElements.forEach(el => el.classList.add('active'));
  }

  // Services Page Bidirectional Scroll Animation (slide in from side & fade out when leaving)
  const servicePanels = document.querySelectorAll('.service-scroll-panel');
  if (servicePanels.length > 0) {
    if ('IntersectionObserver' in window) {
      const serviceObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('in-view');
          } else {
            entry.target.classList.remove('in-view');
          }
        });
      }, {
        threshold: 0.14,
        rootMargin: '-25px 0px -25px 0px'
      });

      servicePanels.forEach(panel => serviceObserver.observe(panel));
    } else {
      servicePanels.forEach(panel => panel.classList.add('in-view'));
    }
  }

  // Services Page Hero Slideshow (cycle all 7 service photos every 2 seconds)
  const servicesHeroSlides = document.querySelectorAll('#servicesHeroSlideshow .hero-slide-img');
  if (servicesHeroSlides.length > 1) {
    let activeSlideIdx = 0;
    setInterval(() => {
      servicesHeroSlides[activeSlideIdx].classList.remove('active');
      activeSlideIdx = (activeSlideIdx + 1) % servicesHeroSlides.length;
      servicesHeroSlides[activeSlideIdx].classList.add('active');
    }, 2000);
  }

  // =========================================================================
  // 5. INTERACTIVE ALTITUDE SELECTOR (Skydiving Showcase)
  // =========================================================================
  const altitudeBtns = document.querySelectorAll('.altitude-pill-btn');
  const statAltitude = document.getElementById('skydiveStatAltitude');
  const statFreefall = document.getElementById('skydiveStatFreefall');
  const statSpeed = document.getElementById('skydiveStatSpeed');
  const statDropzone = document.getElementById('skydiveStatDropzone');

  if (altitudeBtns.length > 0) {
    altitudeBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        altitudeBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');

        const height = btn.getAttribute('data-height') || '15,000 Ft';
        const freefall = btn.getAttribute('data-freefall') || '60+ Sec';
        const speed = btn.getAttribute('data-speed') || '220 km/h';
        const dropzone = btn.getAttribute('data-dropzone') || 'Khor Al Adaid';

        if (statAltitude) statAltitude.textContent = height;
        if (statFreefall) statFreefall.textContent = freefall;
        if (statSpeed) statSpeed.textContent = speed;
        if (statDropzone) statDropzone.textContent = dropzone;
      });
    });
  }

  // =========================================================================
  // 6. CATEGORY FILTER TABS & REALM SECTIONS (Adventures & Offerings)
  // =========================================================================
  const filterTabs = document.querySelectorAll('.filter-tab-pill');
  const adventureCards = document.querySelectorAll('.luxury-card');
  const realmSections = document.querySelectorAll('.realm-section');

  if (filterTabs.length > 0) {
    filterTabs.forEach(tab => {
      tab.addEventListener('click', () => {
        filterTabs.forEach(t => t.classList.remove('active'));
        tab.classList.add('active');

        const filter = tab.getAttribute('data-filter') || 'all';

        // Filter realm sections if present
        if (realmSections.length > 0) {
          realmSections.forEach(section => {
            const realm = section.getAttribute('data-realm');
            if (filter === 'all' || realm === filter) {
              section.style.display = '';
              setTimeout(() => {
                section.querySelectorAll('.reveal').forEach(el => el.classList.add('active'));
              }, 50);
            } else {
              section.style.display = 'none';
            }
          });
        }

        // Filter cards in flat grids if no realm sections exist
        if (realmSections.length === 0 && adventureCards.length > 0) {
          adventureCards.forEach(card => {
            const cat = card.getAttribute('data-category');
            if (filter === 'all' || cat === filter) {
              card.style.display = '';
              setTimeout(() => card.classList.add('active'), 50);
            } else {
              card.style.display = 'none';
            }
          });
        }
      });
    });
  }

  // Hero Realm Nav Smooth Scrolling & Unhiding
  const realmNavPills = document.querySelectorAll('.hero-realm-nav .realm-nav-pill');
  if (realmNavPills.length > 0) {
    realmNavPills.forEach(pill => {
      pill.addEventListener('click', (e) => {
        const targetId = pill.getAttribute('href');
        if (targetId && targetId.startsWith('#')) {
          const targetSection = document.querySelector(targetId);
          if (targetSection) {
            e.preventDefault();
            // Ensure target section is visible by activating 'all' or that realm
            const realm = targetSection.getAttribute('data-realm');
            const matchingTab = document.querySelector(`.filter-tab-pill[data-filter="${realm}"]`) || document.querySelector('.filter-tab-pill[data-filter="all"]');
            if (matchingTab) {
              matchingTab.click();
            }
            targetSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        }
      });
    });
  }

  // =========================================================================
  // 7. CONCIERGE BOOKING QUICK FORM
  // =========================================================================
  const bookingForm = document.getElementById('conciergeBookingForm');
  if (bookingForm) {
    bookingForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('bookingName')?.value || 'Guest';
      const adventure = document.getElementById('bookingAdventure')?.value || 'Inland Sea Safari';
      const guests = document.getElementById('bookingGuests')?.value || '2';
      const date = document.getElementById('bookingDate')?.value || 'Soon';

      const message = `Hello Oxford Adventure Tourism! I would like to reserve a bespoke expedition.%0A%0A*Name:* ${encodeURIComponent(name)}%0A*Experience:* ${encodeURIComponent(adventure)}%0A*Party Size:* ${encodeURIComponent(guests)} Guests%0A*Preferred Date:* ${encodeURIComponent(date)}%0A%0APlease share availability and private VIP rates.`;

      window.open(`https://wa.me/97472001133?text=${message}`, '_blank');
    });
  }

  // =========================================================================
  // 8. 3D COVERFLOW VISUAL DIARY ENGINE (Reference Image 1)
  // =========================================================================
  const coverflowWrapper = document.querySelector('.coverflow-carousel-wrapper');
  const coverflowTrack = document.getElementById('coverflowTrack');
  const coverflowPrevBtn = document.getElementById('coverflowPrevBtn');
  const coverflowNextBtn = document.getElementById('coverflowNextBtn');
  const coverflowDots = document.querySelectorAll('.coverflow-dot');
  const coverflowFilters = document.querySelectorAll('[data-coverflow-filter]');

  if (coverflowTrack && coverflowWrapper) {
    const originalCards = Array.from(coverflowTrack.querySelectorAll('.coverflow-card'));
    const N = originalCards.length;

    if (N > 0) {
      // Create seamless infinite clones before and after
      originalCards.forEach(card => {
        const cloneBefore = card.cloneNode(true);
        cloneBefore.classList.remove('active');
        cloneBefore.setAttribute('data-clone', 'true');
        coverflowTrack.insertBefore(cloneBefore, originalCards[0]);
      });

      originalCards.forEach(card => {
        const cloneAfter = card.cloneNode(true);
        cloneAfter.classList.remove('active');
        cloneAfter.setAttribute('data-clone', 'true');
        coverflowTrack.appendChild(cloneAfter);
      });

      // Complete array of cards: Set 0 (0..N-1), Set 1 (N..2N-1), Set 2 (2N..3N-1)
      const allCards = Array.from(coverflowTrack.querySelectorAll('.coverflow-card'));
      let currentCoverflowIndex = N + 2; // Start on middle card (Card 2) in Set 1
      let autoScrollTimer = null;
      let isAnimating = false;
      let safetyUnlockTimer = null;
      const AUTO_SCROLL_DELAY = 3000; // 3 seconds auto-scroll

      function updateCoverflow(animate = true) {
        const activeCard = allCards[currentCoverflowIndex];
        if (!activeCard) return;

        allCards.forEach((card, idx) => {
          card.classList.remove('active', 'flank-prev', 'flank-next', 'flank-outer', 'flank-outer-next');
          const diff = idx - currentCoverflowIndex;
          if (diff === 0) {
            card.classList.add('active');
          } else if (diff === -1) {
            card.classList.add('flank-prev');
          } else if (diff === 1) {
            card.classList.add('flank-next');
          } else if (diff < -1) {
            card.classList.add('flank-outer');
          } else {
            card.classList.add('flank-outer-next');
          }
        });

        // Sync pagination dots
        if (coverflowDots.length > 0) {
          const realIndex = ((currentCoverflowIndex % N) + N) % N;
          coverflowDots.forEach((dot, dotIdx) => {
            dot.classList.toggle('active', dotIdx === realIndex);
          });
        }

        // Set transition speed or jump immediately
        if (!animate) {
          coverflowTrack.style.transition = 'none';
        } else {
          coverflowTrack.style.transition = 'transform 0.65s cubic-bezier(0.25, 1, 0.5, 1)';
        }

        // Center activeCard in coverflowWrapper
        const cardCenter = activeCard.offsetLeft + (activeCard.offsetWidth / 2);
        const wrapperCenter = coverflowWrapper.offsetWidth / 2;
        const shiftX = wrapperCenter - cardCenter;

        coverflowTrack.style.transform = `translateX(${shiftX}px)`;
      }

      function nextSlide() {
        if (isAnimating) return;
        isAnimating = true;
        currentCoverflowIndex++;
        updateCoverflow(true);

        clearTimeout(safetyUnlockTimer);
        safetyUnlockTimer = setTimeout(() => { isAnimating = false; }, 700);
      }

      function prevSlide() {
        if (isAnimating) return;
        isAnimating = true;
        currentCoverflowIndex--;
        updateCoverflow(true);

        clearTimeout(safetyUnlockTimer);
        safetyUnlockTimer = setTimeout(() => { isAnimating = false; }, 700);
      }

      // Seamless wrap-around after transition completes
      coverflowTrack.addEventListener('transitionend', (e) => {
        if (e.target !== coverflowTrack || e.propertyName !== 'transform') return;

        // If we crossed into Set 2 (third set), jump back silently into Set 1 (middle set)
        if (currentCoverflowIndex >= 2 * N) {
          currentCoverflowIndex = currentCoverflowIndex - N;
          updateCoverflow(false);
          void coverflowTrack.offsetHeight; // force reflow
        } 
        // If we crossed into Set 0 (first set), jump forward silently into Set 1 (middle set)
        else if (currentCoverflowIndex < N) {
          currentCoverflowIndex = currentCoverflowIndex + N;
          updateCoverflow(false);
          void coverflowTrack.offsetHeight; // force reflow
        }
        isAnimating = false;
      });

      function startAutoScroll() {
        stopAutoScroll();
        autoScrollTimer = setInterval(nextSlide, AUTO_SCROLL_DELAY);
      }

      function stopAutoScroll() {
        if (autoScrollTimer) {
          clearInterval(autoScrollTimer);
          autoScrollTimer = null;
        }
      }

      // Direct card click interaction on all slides
      allCards.forEach((card, idx) => {
        card.addEventListener('click', () => {
          if (isAnimating) return;
          if (idx === currentCoverflowIndex) return;
          isAnimating = true;
          currentCoverflowIndex = idx;
          updateCoverflow(true);
          startAutoScroll();

          clearTimeout(safetyUnlockTimer);
          safetyUnlockTimer = setTimeout(() => { isAnimating = false; }, 700);
        });
      });

      // Controls
      if (coverflowPrevBtn) {
        coverflowPrevBtn.addEventListener('click', () => {
          prevSlide();
          startAutoScroll();
        });
      }

      if (coverflowNextBtn) {
        coverflowNextBtn.addEventListener('click', () => {
          nextSlide();
          startAutoScroll();
        });
      }

      // Pagination dots click handler
      if (coverflowDots.length > 0) {
        coverflowDots.forEach(dot => {
          dot.addEventListener('click', () => {
            if (isAnimating) return;
            const dotIdx = parseInt(dot.getAttribute('data-dot-index'), 10);
            if (isNaN(dotIdx)) return;
            const targetIndex = N + dotIdx;
            if (targetIndex === currentCoverflowIndex) return;

            isAnimating = true;
            currentCoverflowIndex = targetIndex;
            updateCoverflow(true);
            startAutoScroll();

            clearTimeout(safetyUnlockTimer);
            safetyUnlockTimer = setTimeout(() => { isAnimating = false; }, 700);
          });
        });
      }

      // Pause on hover & touch
      coverflowWrapper.addEventListener('mouseenter', stopAutoScroll);
      coverflowWrapper.addEventListener('mouseleave', startAutoScroll);
      coverflowWrapper.addEventListener('touchstart', stopAutoScroll, { passive: true });
      coverflowWrapper.addEventListener('touchend', startAutoScroll, { passive: true });

      // Category filters
      if (coverflowFilters.length > 0) {
        coverflowFilters.forEach(pill => {
          pill.addEventListener('click', () => {
            coverflowFilters.forEach(p => p.classList.remove('active'));
            pill.classList.add('active');
            const target = pill.getAttribute('data-coverflow-filter');
            if (target === 'all') {
              currentCoverflowIndex = N + 2;
            } else {
              for (let i = N; i < 2 * N; i++) {
                if (allCards[i].getAttribute('data-category') === target) {
                  currentCoverflowIndex = i;
                  break;
                }
              }
            }
            isAnimating = true;
            updateCoverflow(true);
            startAutoScroll();

            clearTimeout(safetyUnlockTimer);
            safetyUnlockTimer = setTimeout(() => { isAnimating = false; }, 700);
          });
        });
      }

      // Responsive window resize recalculation
      window.addEventListener('resize', () => {
        updateCoverflow(false);
      });

      // Initialize 3D positions and kick off 3-second auto-scroll
      setTimeout(() => {
        updateCoverflow(false);
        startAutoScroll();
      }, 100);
    }
  }

  // =========================================================================
  // 12. BACKGROUND AEROPLANE FOLLOWING MOUSE POINTER
  // =========================================================================
  const bgPlane = document.getElementById('bgMouseAeroplane');
  if (bgPlane) {
    let mouseX = window.innerWidth * 0.75;
    let mouseY = window.innerHeight * 0.35;
    let planeX = mouseX;
    let planeY = mouseY;
    let currentAngle = 45;
    let targetAngle = 45;
    let hasMoved = false;

    window.addEventListener('mousemove', (e) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      hasMoved = true;
    }, { passive: true });

    window.addEventListener('touchmove', (e) => {
      if (e.touches.length > 0) {
        mouseX = e.touches[0].clientX;
        mouseY = e.touches[0].clientY;
        hasMoved = true;
      }
    }, { passive: true });

    let idleTime = 0;

    function animatePlane() {
      idleTime += 0.03;

      if (hasMoved) {
        const dx = mouseX - planeX;
        const dy = mouseY - planeY;
        const dist = Math.hypot(dx, dy);

        // Smooth physics: plane glides smoothly toward the cursor
        planeX += dx * 0.055;
        planeY += dy * 0.055;

        // Smooth banking rotation toward cursor direction
        if (dist > 4) {
          targetAngle = Math.atan2(dy, dx) * 180 / Math.PI + 90;
          let diff = targetAngle - currentAngle;
          while (diff < -180) diff += 360;
          while (diff > 180) diff -= 360;
          currentAngle += diff * 0.1;
        }
      }

      // Gentle floating hover motion when resting
      const hoverY = Math.sin(idleTime) * 3;
      bgPlane.style.transform = `translate3d(${planeX}px, ${planeY + hoverY}px, 0) rotate(${currentAngle}deg)`;

      requestAnimationFrame(animatePlane);
    }

    requestAnimationFrame(animatePlane);
  }

  // =========================================================================
  // 13. GENERAL FAQS ACCORDION
  // =========================================================================
  const faqButtons = document.querySelectorAll('.faq-question-btn');
  if (faqButtons.length > 0) {
    faqButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        const item = btn.closest('.faq-item');
        const list = btn.closest('.faq-accordion-list');
        if (!item) return;

        const isOpen = item.classList.contains('open');

        if (list) {
          list.querySelectorAll('.faq-item.open').forEach(openItem => {
            openItem.classList.remove('open');
            const openBtn = openItem.querySelector('.faq-question-btn');
            if (openBtn) openBtn.setAttribute('aria-expanded', 'false');
          });
        }

        if (!isOpen) {
          item.classList.add('open');
          btn.setAttribute('aria-expanded', 'true');
        }
      });
    });
  }

});
