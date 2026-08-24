/**
 * Cabinet Dentaire AURORA — Script Principal
 * Gestion Bilingue FR/AR (RTL/LTR), Modale, FAQ, Horaires, Carte Tunis, Before/After
 * Conçu pour fonctionner aussi bien en http:// qu'en file:/// (protection localStorage & Leaflet)
 */

(function () {
  'use strict';

  // Wrapper sécurisé de stockage local (évite les erreurs SecurityError sur file:///)
  const safeStorage = {
    get: function (key, fallback) {
      try {
        if (typeof window !== 'undefined' && window.localStorage) {
          return window.localStorage.getItem(key) || fallback;
        }
      } catch (e) {
        console.warn('Storage read restricted, using fallback:', e);
      }
      return fallback;
    },
    set: function (key, val) {
      try {
        if (typeof window !== 'undefined' && window.localStorage) {
          window.localStorage.setItem(key, val);
        }
      } catch (e) {
        console.warn('Storage write restricted:', e);
      }
    }
  };

  let currentLang = safeStorage.get('aurora_lang', 'fr');

  function initAuroraApp() {
    // Activer la classe JS sur le document pour les transitions douces
    document.documentElement.classList.add('js-ready');

    /* ========================================================================
       1. Gestionnaire Internationalisation (i18n) Bilingue FR / AR
       ======================================================================== */
    function applyTranslations(lang) {
      try {
        const dictSource = (typeof window !== 'undefined' && window.translations) ? window.translations : (typeof translations !== 'undefined' ? translations : null);
        if (!dictSource || !dictSource[lang]) return;
        const dict = dictSource[lang];

        // Mise à jour des attributs globaux
        document.documentElement.lang = lang;
        document.documentElement.dir = (lang === 'ar') ? 'rtl' : 'ltr';

        // Mise à jour du titre du document
        if (dict['site.title']) {
          document.title = dict['site.title'];
        }

        // Remplacement de tous les éléments data-i18n
        document.querySelectorAll('[data-i18n]').forEach(el => {
          const key = el.getAttribute('data-i18n');
          if (dict[key]) {
            el.innerHTML = dict[key];
          }
        });

        // Remplacement des placeholders
        document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
          const key = el.getAttribute('data-i18n-placeholder');
          if (dict[key]) {
            el.setAttribute('placeholder', dict[key]);
          }
        });

        // Remplacement des attributs alt
        document.querySelectorAll('[data-i18n-alt]').forEach(el => {
          const key = el.getAttribute('data-i18n-alt');
          if (dict[key]) {
            el.setAttribute('alt', dict[key]);
          }
        });

        // Mise à jour du bouton sélecteur de langue
        const langBtnText = document.getElementById('lang-switch-text');
        if (langBtnText) {
          langBtnText.textContent = (lang === 'fr') ? 'عربي' : 'FR';
        }

        // Mise à jour du statut des horaires
        updateClinicStatus();

        // Mise à jour de la popup de carte
        updateMapPopup();

        // Sauvegarde de la préférence
        safeStorage.set('aurora_lang', lang);
      } catch (err) {
        console.error('Error applying translations:', err);
      }
    }

    // Bouton de bascule de langue
    const langToggleBtn = document.getElementById('lang-toggle-btn');
    if (langToggleBtn) {
      langToggleBtn.addEventListener('click', (e) => {
        e.preventDefault();
        currentLang = (currentLang === 'fr') ? 'ar' : 'fr';
        applyTranslations(currentLang);
      });
    }

    /* ========================================================================
       2. Statut dynamique des horaires (Tunis Time UTC+1)
       ======================================================================== */
    function updateClinicStatus() {
      try {
        const now = new Date();
        const tunisTime = new Date(now.toLocaleString("en-US", { timeZone: "Africa/Tunis" }));
        const day = tunisTime.getDay();
        const hour = tunisTime.getHours();
        const minute = tunisTime.getMinutes();
        const timeDecimal = hour + minute / 60;

        let isOpen = false;
        if ((day === 1 || day === 2 || day === 4) && timeDecimal >= 9 && timeDecimal < 18) {
          isOpen = true;
        } else if (day === 3 && timeDecimal >= 9 && timeDecimal < 13) {
          isOpen = true;
        } else if (day === 5 && timeDecimal >= 9 && timeDecimal < 17) {
          isOpen = true;
        }

        const statusEl = document.getElementById('clinic-live-status');
        const statusTextEl = document.getElementById('clinic-status-text');

        if (statusEl && statusTextEl) {
          statusEl.className = 'status-indicator ' + (isOpen ? 'open' : 'closed');
          const dictSource = (typeof window !== 'undefined' && window.translations) ? window.translations : (typeof translations !== 'undefined' ? translations : null);
          if (dictSource && dictSource[currentLang]) {
            statusTextEl.textContent = isOpen ? dictSource[currentLang]['hours.status.open'] : dictSource[currentLang]['hours.status.closed'];
          }
        }

        // Surligner le jour actuel
        document.querySelectorAll('.hours-table tr[data-day]').forEach(row => {
          const rowDay = parseInt(row.getAttribute('data-day'), 10);
          if (rowDay === day) {
            row.classList.add('current-day');
          } else {
            row.classList.remove('current-day');
          }
        });
      } catch (err) {
        console.warn('Status update fallback:', err);
      }
    }

    /* ========================================================================
       3. Header & Navigation Mobile
       ======================================================================== */
    const header = document.querySelector('.site-header');
    const mobileToggle = document.getElementById('mobile-menu-toggle');
    const mainNav = document.getElementById('main-nav');
    const navLinks = document.querySelectorAll('.nav-link');

    window.addEventListener('scroll', () => {
      if (window.scrollY > 40) {
        if (header) header.classList.add('scrolled');
      } else {
        if (header) header.classList.remove('scrolled');
      }
    }, { passive: true });

    if (mobileToggle && mainNav) {
      mobileToggle.addEventListener('click', () => {
        mobileToggle.classList.toggle('active');
        mainNav.classList.toggle('active');
      });

      const navItems = mainNav.querySelectorAll('a, button');
      navItems.forEach(item => {
        item.addEventListener('click', () => {
          mobileToggle.classList.remove('active');
          mainNav.classList.remove('active');
        });
      });
    }

    /* ========================================================================
       4. FAQ Accordéon Accessible
       ======================================================================== */
    const faqItems = document.querySelectorAll('.faq-item');
    faqItems.forEach(item => {
      const trigger = item.querySelector('.faq-trigger');
      if (trigger) {
        trigger.addEventListener('click', () => {
          const isActive = item.classList.contains('active');
          
          faqItems.forEach(otherItem => {
            if (otherItem !== item) {
              otherItem.classList.remove('active');
              const otherTrigger = otherItem.querySelector('.faq-trigger');
              if (otherTrigger) otherTrigger.setAttribute('aria-expanded', 'false');
            }
          });

          if (isActive) {
            item.classList.remove('active');
            trigger.setAttribute('aria-expanded', 'false');
          } else {
            item.classList.add('active');
            trigger.setAttribute('aria-expanded', 'true');
          }
        });
      }
    });

    /* ========================================================================
       5. Modale de Rendez-vous
       ======================================================================== */
    const modalOverlay = document.getElementById('appointment-modal');
    const openModalBtns = document.querySelectorAll('[data-open-modal="appointment"]');
    const closeModalBtns = document.querySelectorAll('.modal-close-trigger');
    const bookingForm = document.getElementById('booking-form');
    const modalSuccessState = document.getElementById('modal-success-state');

    function openModal() {
      if (!modalOverlay) return;
      modalOverlay.classList.add('active');
      document.body.style.overflow = 'hidden';
      if (modalSuccessState) modalSuccessState.style.display = 'none';
      if (bookingForm) {
        bookingForm.style.display = 'flex';
        bookingForm.reset();
      }
    }

    function closeModal() {
      if (!modalOverlay) return;
      modalOverlay.classList.remove('active');
      document.body.style.overflow = '';
    }

    openModalBtns.forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        openModal();
      });
    });

    closeModalBtns.forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        closeModal();
      });
    });

    if (modalOverlay) {
      modalOverlay.addEventListener('click', (e) => {
        if (e.target === modalOverlay) {
          closeModal();
        }
      });

      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && modalOverlay.classList.contains('active')) {
          closeModal();
        }
      });
    }

    if (bookingForm) {
      bookingForm.addEventListener('submit', (e) => {
        e.preventDefault();
        bookingForm.style.display = 'none';
        if (modalSuccessState) {
          modalSuccessState.style.display = 'block';
        }
      });
    }

    /* ========================================================================
       6. Cas Avant / Après (Sélecteur de Vues)
       ======================================================================== */
    const viewBtns = document.querySelectorAll('.view-btn');
    const beforeAfterImg = document.getElementById('before-after-img');

    viewBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        viewBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const viewMode = btn.getAttribute('data-view');
        
        if (beforeAfterImg) {
          if (viewMode === 'before') {
            beforeAfterImg.style.objectPosition = 'top center';
            beforeAfterImg.style.height = '340px';
          } else if (viewMode === 'after') {
            beforeAfterImg.style.objectPosition = 'center 62%';
            beforeAfterImg.style.height = '340px';
          } else {
            beforeAfterImg.style.objectPosition = 'center center';
            beforeAfterImg.style.height = 'auto';
          }
        }
      });
    });

    /* ========================================================================
       7. Carte Interactive Leaflet (Tunis, Tunisie) avec Fallback Élégant
       ======================================================================== */
    let mapInstance = null;
    let clinicMarker = null;

    function initMap() {
      const mapContainer = document.getElementById('map-view');
      if (!mapContainer) return;

      // Si Leaflet n'est pas chargé (ex. hors-ligne), afficher un visuel de carte élégant
      if (typeof L === 'undefined') {
        mapContainer.innerHTML = `
          <div style="width: 100%; height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; background: linear-gradient(135deg, #E2E8F0 0%, #CBD5E1 100%); color: #0F2338; text-align: center; padding: 2rem;">
            <div style="width: 50px; height: 50px; background: #0B2545; color: #FFFFFF; display: flex; align-items: center; justify-content: center; margin-bottom: 1rem; border: 2px solid #0081A7;">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg>
            </div>
            <strong style="font-size: 1.1rem; margin-bottom: 0.25rem;">Cabinet Dentaire AURORA</strong>
            <p style="font-size: 0.9rem; color: #475B6E; margin: 0;">Tunis, Tunisie • Coordonnées : 36.8065° N, 10.1815° E</p>
          </div>
        `;
        return;
      }

      try {
        const tunisCoords = [36.8065, 10.1815];

        mapInstance = L.map('map-view', {
          center: tunisCoords,
          zoom: 14,
          scrollWheelZoom: false
        });

        L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/">CARTO</a>',
          subdomains: 'abcd',
          maxZoom: 19
        }).addTo(mapInstance);

        const customIcon = L.divIcon({
          className: 'clinic-map-pin',
          html: `
            <div style="
              background: #0B2545;
              color: #FFFFFF;
              width: 38px;
              height: 38px;
              display: flex;
              align-items: center;
              justify-content: center;
              border: 2px solid #0081A7;
              box-shadow: 0 4px 12px rgba(11,37,69,0.3);
            ">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>
              </svg>
            </div>
          `,
          iconSize: [38, 38],
          iconAnchor: [19, 19]
        });

        clinicMarker = L.marker(tunisCoords, { icon: customIcon }).addTo(mapInstance);
        updateMapPopup();
      } catch (err) {
        console.warn('Leaflet initialization fallback:', err);
      }
    }

    function updateMapPopup() {
      try {
        if (!clinicMarker) return;
        const dictSource = (typeof window !== 'undefined' && window.translations) ? window.translations : (typeof translations !== 'undefined' ? translations : null);
        if (!dictSource || !dictSource[currentLang]) return;
        const dict = dictSource[currentLang];
        clinicMarker.bindPopup(`
          <div style="font-family: inherit; padding: 4px; text-align: ${currentLang === 'ar' ? 'right' : 'left'};">
            <strong style="color: #0B2545; font-size: 14px;">Cabinet Dentaire AURORA</strong><br>
            <span style="font-size: 12px; color: #475B6E;">${dict['location.city'] || 'Tunis, Tunisie'}</span><br>
            <small style="font-size: 11px; color: #7E92A2;">${dict['location.text'] || ''}</small>
          </div>
        `);
      } catch (e) {
        console.warn('Map popup update failed:', e);
      }
    }

    // Appliquer la langue initiale
    applyTranslations(currentLang);

    // Initialiser la carte
    setTimeout(initMap, 250);

    /* ========================================================================
       8. Animation d'apparition progressive au scroll
       ======================================================================== */
    const revealElements = document.querySelectorAll('.reveal-on-scroll');
    if ('IntersectionObserver' in window) {
      const revealObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      }, {
        threshold: 0.1,
        rootMargin: '0px 0px -30px 0px'
      });

      revealElements.forEach(el => revealObserver.observe(el));
    } else {
      revealElements.forEach(el => el.classList.add('is-visible'));
    }
  }

  // Lancer au chargement du DOM ou immédiatement si déjà chargé
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAuroraApp);
  } else {
    initAuroraApp();
  }
})();
