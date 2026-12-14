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
});
