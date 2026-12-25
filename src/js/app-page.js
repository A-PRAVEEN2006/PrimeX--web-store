import { initMobileNav } from './mobile-nav.js';

window.addEventListener('DOMContentLoaded', () => {
  initMobileNav();

  // Intro slice reveal
  setTimeout(() => {
    document.querySelectorAll('.page-slice').forEach((el) => {
      el.style.transform = '';
    });
  }, 50);

  // Guidance tabs switching
  const tabBtns = document.querySelectorAll('.tab-btn');
  const tabContents = document.querySelectorAll('.tab-content');

  tabBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.tab;
      tabBtns.forEach((b) => b.classList.remove('active'));
      tabContents.forEach((c) => c.classList.remove('active'));

      btn.classList.add('active');
      const targetContent = document.querySelector(`.tab-content.${target}`);
      if (targetContent) targetContent.classList.add('active');
    });
  });

  // Ripple effect on action buttons
  document.querySelectorAll('.ripple').forEach((button) => {
    button.addEventListener('click', function (e) {
      const rect = this.getBoundingClientRect();
      const ripple = document.createElement('span');
      ripple.style.left = `${e.clientX - rect.left}px`;
      ripple.style.top = `${e.clientY - rect.top}px`;
      this.appendChild(ripple);
      setTimeout(() => ripple.remove(), 800);
    });
  });

  // App screenshots lightbox
  const screenshotCards = Array.from(document.querySelectorAll('.screenshot-card'));
  if (screenshotCards.length > 0) {
    const lightbox = document.createElement('div');
    lightbox.className = 'screenshot-lightbox';
    lightbox.setAttribute('aria-hidden', 'true');
    lightbox.innerHTML = `
      <button type="button" class="screenshot-lightbox-close" aria-label="Close">&times;</button>
      <button type="button" class="screenshot-lightbox-nav screenshot-lightbox-prev" aria-label="Previous">&#8249;</button>
      <div class="screenshot-lightbox-inner">
        <img src="" alt="" />
        <span class="screenshot-lightbox-caption"></span>
      </div>
      <button type="button" class="screenshot-lightbox-nav screenshot-lightbox-next" aria-label="Next">&#8250;</button>
    `;
    document.body.appendChild(lightbox);

    const lbImg = lightbox.querySelector('img');
    const lbCaption = lightbox.querySelector('.screenshot-lightbox-caption');
    let currentIndex = 0;

    const showIndex = (index) => {
      currentIndex = (index + screenshotCards.length) % screenshotCards.length;
      const card = screenshotCards[currentIndex];
      const img = card.querySelector('img');
      lbImg.src = img.src;
      lbImg.alt = img.alt;
      lbCaption.textContent = card.dataset.caption || img.alt;
    };

    const closeLightbox = () => {
      lightbox.classList.remove('open');
      lightbox.setAttribute('aria-hidden', 'true');
    };

    screenshotCards.forEach((card, idx) => {
      card.addEventListener('click', () => {
        showIndex(idx);
        lightbox.classList.add('open');
        lightbox.setAttribute('aria-hidden', 'false');
      });
    });

    lightbox.querySelector('.screenshot-lightbox-close').addEventListener('click', closeLightbox);
    lightbox.querySelector('.screenshot-lightbox-prev').addEventListener('click', () => showIndex(currentIndex - 1));
    lightbox.querySelector('.screenshot-lightbox-next').addEventListener('click', () => showIndex(currentIndex + 1));
    lightbox.addEventListener('click', (e) => {
      if (e.target === lightbox) closeLightbox();
    });

    document.addEventListener('keydown', (e) => {
      if (!lightbox.classList.contains('open')) return;
      if (e.key === 'Escape') closeLightbox();
      else if (e.key === 'ArrowLeft') showIndex(currentIndex - 1);
      else if (e.key === 'ArrowRight') showIndex(currentIndex + 1);
    });
  }
});
