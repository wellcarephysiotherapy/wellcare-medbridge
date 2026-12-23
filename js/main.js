/**
 * Wellcare MedBridge — Main Interactive Behaviour
 * Vanilla JS with graceful progressive enhancement.
 */

(function () {
  "use strict";

  const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

  function trapFocus(container, event) {
    if (event.key !== "Tab") return;
    const focusable = Array.from(
      container.querySelectorAll(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )
    ).filter((el) => !el.hasAttribute("hidden") && el.offsetParent !== null);

    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  /* ------------------------------------------------------------------------
     1. Sticky Refractive Header Scroll State
     ------------------------------------------------------------------------ */
  function initStickyHeader() {
    const header = document.getElementById("site-header");
    if (!header) return;

    function updateHeader() {
      header.classList.toggle("is-scrolled", window.scrollY > 24);
    }

    updateHeader();
    window.addEventListener("scroll", updateHeader, { passive: true });
  }

  /* ------------------------------------------------------------------------
     2. Hero Ambient Video (Poster-first, Data-Saver & Reduced-Motion Aware)
     ------------------------------------------------------------------------ */
  function initHeroMedia() {
    const video = document.getElementById("hero-video");
    const toggleBtn = document.getElementById("hero-motion-toggle");
    if (!video || !toggleBtn) return;

    const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    const saveData = Boolean(connection && connection.saveData);
    if (reducedMotionQuery.matches || saveData) {
      return;
    }

    function syncButton() {
      const isPlaying = !video.paused;
      const label = isPlaying ? "Pause background motion" : "Play background motion";
      toggleBtn.classList.toggle("is-playing", isPlaying);
      toggleBtn.setAttribute("aria-label", label);
      toggleBtn.title = label;
    }

    function loadAndPlay() {
      const src = video.getAttribute("data-src");
      if (!src) return;

      video.addEventListener(
        "error",
        function () {
          toggleBtn.hidden = true;
          video.classList.remove("is-ready");
        },
        { once: true }
      );

      video.muted = true;
      video.src = src;
      toggleBtn.hidden = false;
      video.play().catch(syncButton);
    }

    video.addEventListener("play", syncButton);
    video.addEventListener("pause", syncButton);
    video.addEventListener("playing", () => video.classList.add("is-ready"), { once: true });

    toggleBtn.addEventListener("click", function () {
      if (video.paused) {
        video.play().catch(syncButton);
      } else {
        video.pause();
      }
    });

    function scheduleHeroVideo() {
      if ("requestIdleCallback" in window) {
        window.requestIdleCallback(loadAndPlay, { timeout: 2500 });
      } else {
        window.setTimeout(loadAndPlay, 300);
      }
    }

    if (document.readyState === "complete") {
      scheduleHeroVideo();
    } else {
      window.addEventListener("load", scheduleHeroVideo, { once: true });
    }
  }

  /* ------------------------------------------------------------------------
     3. Accessible Mobile Navigation Drawer
     ------------------------------------------------------------------------ */
  function initMobileDrawer() {
    const toggleBtn = document.getElementById("menu-toggle");
    const closeBtn = document.getElementById("drawer-close");
    const drawer = document.getElementById("mobile-drawer");
    const backdrop = document.getElementById("drawer-backdrop");
    if (!toggleBtn || !closeBtn || !drawer || !backdrop) return;

    const drawerLinks = drawer.querySelectorAll(".drawer-link");

    function openDrawer() {
      drawer.hidden = false;
      backdrop.hidden = false;
      toggleBtn.setAttribute("aria-expanded", "true");
      document.body.style.overflow = "hidden";
      closeBtn.focus();
    }

    function closeDrawer(restoreFocus) {
      drawer.hidden = true;
      backdrop.hidden = true;
      toggleBtn.setAttribute("aria-expanded", "false");
      document.body.style.overflow = "";
      if (restoreFocus) {
        toggleBtn.focus();
      }
    }

    toggleBtn.addEventListener("click", function () {
      const expanded = toggleBtn.getAttribute("aria-expanded") === "true";
      if (expanded) {
        closeDrawer(true);
      } else {
        openDrawer();
      }
    });

    closeBtn.addEventListener("click", () => closeDrawer(true));
    backdrop.addEventListener("click", () => closeDrawer(true));

    drawerLinks.forEach((link) => {
      link.addEventListener("click", () => closeDrawer(false));
    });

    document.addEventListener("keydown", function (event) {
      if (drawer.hidden) return;
      if (event.key === "Escape") {
        event.preventDefault();
        closeDrawer(true);
      } else {
        trapFocus(drawer, event);
      }
    });
  }

  /* ------------------------------------------------------------------------
     4. Specialty Directory Discipline Filter
     ------------------------------------------------------------------------ */
  function initSpecialtyFilters() {
    const filterButtons = document.querySelectorAll(".discipline-filters .filter-tab");
    const rows = document.querySelectorAll("#specialties-directory .specialty-row");
    if (!filterButtons.length || !rows.length) return;

    filterButtons.forEach((btn) => {
      btn.addEventListener("click", function () {
        const selected = btn.getAttribute("data-filter") || "all";

        filterButtons.forEach((tab) => {
          const active = tab === btn;
          tab.classList.toggle("is-active", active);
          tab.setAttribute("aria-pressed", String(active));
        });

        rows.forEach((row) => {
          const cat = row.getAttribute("data-category");
          row.hidden = selected !== "all" && cat !== selected;
        });
      });
    });
  }

  /* Kerala destination gallery: filter and navigate the visible photographs. */
  function initRecoveryGallery() {
    const gallery = document.querySelector('.region-gallery');
    const modal = document.getElementById('gallery-lightbox');
    if (!gallery || !modal) return;

    const cards = [...gallery.querySelectorAll('[data-gallery-index]')];
    const filters = [...document.querySelectorAll('[data-region-filter]')];
    const status = document.getElementById('gallery-filter-status');
    const image = document.getElementById('lightbox-img');
    const counter = document.getElementById('lightbox-counter');
    const close = document.getElementById('lightbox-close');
    const previous = document.getElementById('lightbox-prev');
    const next = document.getElementById('lightbox-next');
    let visibleCards = cards;
    let activeIndex = 0;
    let opener;

    filters.forEach(button => {
      button.addEventListener('click', () => {
        const region = button.dataset.regionFilter;
        filters.forEach(filter => filter.setAttribute('aria-pressed', String(filter === button)));
        cards.forEach(card => { card.hidden = region !== 'all' && card.dataset.region !== region; });
        visibleCards = cards.filter(card => !card.hidden);
        gallery.classList.toggle('is-filtered', region !== 'all');
        status.textContent = `${visibleCards.length} locations shown.`;
      });
    });

    function render(index) {
      activeIndex = (index + visibleCards.length) % visibleCards.length;
      const card = visibleCards[activeIndex];
      const photo = card.querySelector('img');
      image.src = photo.getAttribute('src');
      image.alt = photo.alt;
      modal.setAttribute('aria-label', card.dataset.galleryTitle || 'Kerala destination photograph');
      counter.textContent = `${activeIndex + 1} / ${visibleCards.length}`;
      previous.disabled = next.disabled = visibleCards.length < 2;
    }

    function closeLightbox() {
      modal.hidden = true;
      document.body.style.overflow = '';
      opener?.focus({ preventScroll: true });
    }

    cards.forEach(card => {
      card.addEventListener('click', () => {
        opener = card;
        render(visibleCards.indexOf(card));
        modal.hidden = false;
        document.body.style.overflow = 'hidden';
        close.focus();
      });
    });

    close.addEventListener('click', closeLightbox);
    previous.addEventListener('click', () => render(activeIndex - 1));
    next.addEventListener('click', () => render(activeIndex + 1));
    modal.addEventListener('click', event => {
      if (event.target === modal) closeLightbox();
    });
    document.addEventListener('keydown', event => {
      if (modal.hidden) return;
      if (event.key === 'Escape') closeLightbox();
      else if (event.key === 'ArrowLeft') render(activeIndex - 1);
      else if (event.key === 'ArrowRight') render(activeIndex + 1);
      else return trapFocus(modal, event);
      event.preventDefault();
    });
  }

  /* A slow, seamless partner strip with a static reduced-motion alternative. */
  function initPartners() {
    const windowEl = document.querySelector('.partner-window');
    const toggle = document.querySelector('[data-partner-pause]');
    if (!windowEl || !toggle) return;
    const track = windowEl.querySelector('.partner-track');
    const original = track.querySelector('.partner-list');
    const duplicate = original.cloneNode(true);
    duplicate.setAttribute('aria-hidden', 'true');
    duplicate.querySelectorAll('img').forEach(img => { img.alt = ''; });
    track.append(duplicate);

    function updateMotionPreference() {
      windowEl.classList.toggle('is-animated', !reducedMotionQuery.matches);
      duplicate.hidden = reducedMotionQuery.matches;
      toggle.hidden = reducedMotionQuery.matches;
    }

    toggle.addEventListener('click', () => {
      const paused = windowEl.classList.toggle('is-paused');
      toggle.setAttribute('aria-pressed', String(paused));
      toggle.innerHTML = paused ? 'Play motion <span aria-hidden="true">▷</span>' : 'Pause motion <span aria-hidden="true">Ⅱ</span>';
    });
    reducedMotionQuery.addEventListener('change', updateMotionPreference);
    updateMotionPreference();
  }

  /* Shared contact and consultation request form. All details remain in the page. */
  function initIntake() {
    const form = document.getElementById('enquiry-form');
    if (!form) return;

    const modes = [...document.querySelectorAll('[data-form-mode]')];
    const contactFields = document.getElementById('contact-fields');
    const bookingFields = document.getElementById('booking-fields');
    const status = document.getElementById('form-status');
    const submit = document.getElementById('intake-submit');
    const title = document.getElementById('intake-title');
    const description = document.getElementById('intake-description');
    const phone = document.getElementById('field-phone');
    const method = document.getElementById('field-contact-method');
    const date = document.getElementById('field-date');
    const travel = document.getElementById('field-travel-month');
    const params = new URLSearchParams(window.location.search);
    let mode = form.dataset.defaultMode;

    function clearStatus() {
      status.hidden = true;
      status.textContent = '';
      status.classList.remove('is-error');
    }

    function setMode(nextMode) {
      mode = nextMode === 'booking' ? 'booking' : 'contact';
      const booking = mode === 'booking';
      modes.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.formMode === mode)));
      contactFields.hidden = contactFields.disabled = booking;
      bookingFields.hidden = bookingFields.disabled = !booking;
      title.innerHTML = booking ? 'Request a <em>consultation.</em>' : 'Let’s start <em>with a conversation.</em>';
      description.textContent = booking
        ? 'Choose the care you are exploring and a preferred consultation date.'
        : 'Ask a general question, explore travel options or switch to a consultation request.';
      submit.textContent = booking ? 'Preview booking request' : 'Preview enquiry';
      form.querySelectorAll('[aria-invalid]').forEach(field => field.removeAttribute('aria-invalid'));
      clearStatus();
    }

    function syncContactMethod() {
      phone.required = method.value !== 'Email';
      document.getElementById('phone-required').textContent = phone.required ? '*' : '(optional)';
    }

    function syncDateMin() {
      const tokens = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit'
      }).formatToParts(new Date());
      const part = type => tokens.find(item => item.type === type).value;
      const today = `${part('year')}-${part('month')}-${part('day')}`;
      date.min = today;
      travel.min = today.slice(0, 7);
    }

    function prefill(id, value) {
      const select = document.getElementById(id);
      if (value && [...select.options].some(option => option.value === value)) {
        select.value = value;
        return true;
      }
      return false;
    }

    if (prefill('field-topic', params.get('topic'))) mode = 'contact';
    if (prefill('field-specialty', params.get('specialty'))) mode = 'booking';
    if (prefill('field-destination', params.get('destination'))) mode = 'booking';

    modes.forEach(button => button.addEventListener('click', () => setMode(button.dataset.formMode)));
    method.addEventListener('change', syncContactMethod);
    form.addEventListener('input', event => {
      event.target.removeAttribute('aria-invalid');
      if (event.target === phone) phone.setCustomValidity('');
      clearStatus();
    });
    form.addEventListener('reset', () => {
      phone.setCustomValidity('');
      form.querySelectorAll('[aria-invalid]').forEach(field => field.removeAttribute('aria-invalid'));
      queueMicrotask(syncContactMethod);
    });
    document.getElementById('form-reset-btn').addEventListener('click', clearStatus);

    form.addEventListener('submit', event => {
      event.preventDefault();
      syncDateMin();
      syncContactMethod();
      const phoneValue = phone.value.trim();
      const digits = phoneValue.replace(/\D/g, '');
      const invalidPhone = phoneValue && (!/^\+[\d\s().-]+$/.test(phoneValue) || digits.length < 7 || digits.length > 15);
      phone.setCustomValidity(invalidPhone ? 'Use an international phone number with a country dialling code.' : '');

      if (!form.checkValidity()) {
        form.querySelectorAll('input, select, textarea').forEach(field => {
          if (field.willValidate && !field.validity.valid) field.setAttribute('aria-invalid', 'true');
        });
        status.classList.add('is-error');
        status.textContent = 'Please review the highlighted fields.';
        status.hidden = false;
        form.reportValidity();
        return;
      }

      form.reset();
      status.classList.remove('is-error');
      status.textContent = mode === 'booking'
        ? 'Booking preview complete. No appointment was confirmed and your information was not sent or stored.'
        : 'Enquiry preview complete. Your information was not sent or stored.';
      status.hidden = false;
    });

    setMode(mode);
    syncDateMin();
    document.getElementById('intake-fields').disabled = false;
    syncContactMethod();
    window.addEventListener('pageshow', event => {
      if (event.persisted) {
        form.reset();
        clearStatus();
      }
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    const year = document.getElementById('current-year');
    if (year) year.textContent = new Date().getFullYear();
    initStickyHeader();
    initHeroMedia();
    initMobileDrawer();
    initSpecialtyFilters();
    initRecoveryGallery();
    initPartners();
    initIntake();
  });
})();
