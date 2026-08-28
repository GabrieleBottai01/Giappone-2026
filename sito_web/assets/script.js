// Scroll progress bar — throttled with requestAnimationFrame
const progress = document.getElementById('scroll-progress');
if (progress) {
  let ticking = false;
  window.addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const h = document.documentElement;
      const total = h.scrollHeight - h.clientHeight;
      progress.style.width = (h.scrollTop / total * 100) + '%';
      ticking = false;
    });
  }, { passive: true });
}

// Theme toggle (persisted)
const root = document.documentElement;
const saved = localStorage.getItem('theme') || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
if (saved === 'dark') root.classList.add('dark');
const tBtn = document.getElementById('theme-toggle');
if (tBtn) tBtn.addEventListener('click', () => {
  root.classList.toggle('dark');
  localStorage.setItem('theme', root.classList.contains('dark') ? 'dark' : 'light');
});

// Mobile menu
const ham = document.getElementById('hamburger');
const menu = document.getElementById('mobile-menu');
if (ham && menu) {
  ham.addEventListener('click', () => menu.classList.toggle('open'));
  menu.querySelectorAll('a').forEach(a => a.addEventListener('click', () => menu.classList.remove('open')));
}

// Reveal-on-scroll (IntersectionObserver)
if ('IntersectionObserver' in window) {
  const revealObs = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('visible'); revealObs.unobserve(e.target); }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
  // Exposed globally: content injected after load (forum posts) must be registered
  // too, otherwise it stays stuck at the pre-reveal state (opacity 0).
  window.observeReveals = (root = document) => {
    root.querySelectorAll('.reveal, .reveal-scale').forEach(el => revealObs.observe(el));
  };
  window.observeReveals();
} else {
  // No IntersectionObserver: show everything rather than leaving it invisible.
  window.observeReveals = (root = document) => {
    root.querySelectorAll('.reveal, .reveal-scale').forEach(el => el.classList.add('visible'));
  };
  window.observeReveals();
}

// Animated counters (hero)
function animateCounter(el) {
  const target = parseInt(el.dataset.target, 10);
  let current = 0;
  const step = Math.max(1, target / 40);
  const timer = setInterval(() => {
    current = Math.min(current + step, target);
    el.textContent = Math.round(current);
    if (current >= target) clearInterval(timer);
  }, 30);
}
const firstCounter = document.querySelector('.counter[data-target]');
if (firstCounter && 'IntersectionObserver' in window) {
  const obs = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        document.querySelectorAll('.counter[data-target]').forEach(animateCounter);
        obs.disconnect();
      }
    });
  }, { threshold: 0.3 });
  obs.observe(firstCounter);
}

// TTS — Japanese pronunciation via Web Speech API
if ('speechSynthesis' in window) {
  let jaVoice = null;
  const pickVoice = () => {
    const voices = speechSynthesis.getVoices();
    jaVoice = voices.find(v => v.lang === 'ja-JP') || voices.find(v => v.lang.startsWith('ja')) || null;
  };
  pickVoice();
  speechSynthesis.addEventListener('voiceschanged', pickVoice);

  document.querySelectorAll('.speak-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const text = btn.dataset.ja;
      if (!text) return;
      // Cancel anything in progress so tapping many buttons doesn't queue
      speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'ja-JP';
      utter.rate = 0.85;
      utter.pitch = 1;
      if (jaVoice) utter.voice = jaVoice;
      btn.classList.add('speaking');
      utter.onend = () => btn.classList.remove('speaking');
      utter.onerror = () => btn.classList.remove('speaking');
      speechSynthesis.speak(utter);
    });
  });
} else {
  // Hide TTS buttons if Web Speech API not supported
  document.querySelectorAll('.speak-btn').forEach(btn => btn.style.display = 'none');
}

// Budget bars (animate fill when scrolled into view)
const firstBar = document.querySelector('.budget-fill');
if (firstBar && 'IntersectionObserver' in window) {
  const obs = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        document.querySelectorAll('.budget-fill').forEach(bar => {
          bar.style.width = bar.dataset.fill + '%';
        });
        obs.disconnect();
      }
    });
  }, { threshold: 0.2 });
  obs.observe(firstBar);
}
