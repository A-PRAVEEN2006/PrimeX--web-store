import { initParticles } from './particles.js';
import {
    initIntroCinematic,
    setIntroTension,
    triggerCinematicUnlock,
    stopIntroCinematic,
} from './intro-cinematic.js';
import { initMobileNav } from './mobile-nav.js';

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// --- State Management ---
const state = {
    isDomainActive: false,
    pullThreshold: 140,
    currentPull: 0,
    startY: 0,
    isDragging: false,
};

const body = document.body;
const pullRope = document.getElementById('pull-rope');
const introPrompt = document.getElementById('intro-seal-prompt');

// --- WebAudio Controller ---
const audioController = {
    ctx: null,
    heartbeatInterval: null,
    tensionOsc: null,
    tensionFilter: null,
    tensionGainNode: null,
    isMuted: sessionStorage.getItem('primex_muted') === 'true',

    init() {
        if (this.ctx) return;
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (!AudioContextClass) return;
        this.ctx = new AudioContextClass();
        if (this.isMuted && this.ctx.state === 'running') {
            this.ctx.suspend();
        }
    },

    setMuted(muted) {
        this.isMuted = muted;
        sessionStorage.setItem('primex_muted', String(muted));
        if (this.ctx) {
            if (muted && this.ctx.state === 'running') {
                this.ctx.suspend();
            } else if (!muted && this.ctx.state === 'suspended') {
                this.ctx.resume();
            }
        }
    },

    playIdleBgm() {
        if (this.isMuted) return;
        this.init();
        if (this.ctx && this.ctx.state === 'suspended') {
            this.ctx.resume();
        }
    },

    fadeIdleToTension(pullRatio) {
        if (pullRatio > 0.05) {
            this.startHeartbeat(pullRatio);
            this.startTensionHum(pullRatio);
        } else {
            this.stopHeartbeat();
            this.stopTensionHum();
        }
    },

    startHeartbeat(pullRatio) {
        if (this.heartbeatInterval) clearInterval(this.heartbeatInterval);

        const bpm = 60 + pullRatio * 120;
        const intervalMs = (60 / bpm) * 1000;

        const playBeat = () => {
            if (!this.ctx || this.isMuted) return;
            this.playThump(55, 0.08, 0.28 * pullRatio);
            setTimeout(() => {
                if (state.isDragging && !this.isMuted) {
                    this.playThump(50, 0.1, 0.32 * pullRatio);
                }
            }, 130 + (1 - pullRatio) * 50);
        };

        playBeat();
        this.heartbeatInterval = setInterval(playBeat, intervalMs);
    },

    stopHeartbeat() {
        if (this.heartbeatInterval) {
            clearInterval(this.heartbeatInterval);
            this.heartbeatInterval = null;
        }
    },

    playThump(freq, duration, volume) {
        if (!this.ctx) return;
        try {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.connect(gain);
            gain.connect(this.ctx.destination);

            osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
            osc.frequency.exponentialRampToValueAtTime(10, this.ctx.currentTime + duration);

            gain.gain.setValueAtTime(volume, this.ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);

            osc.start();
            osc.stop(this.ctx.currentTime + duration);
        } catch (e) {
            console.error(e);
        }
    },

    startTensionHum(pullRatio) {
        if (!this.ctx || this.isMuted) return;
        if (!this.tensionOsc) {
            try {
                const t = this.ctx.currentTime;
                this.tensionOsc = this.ctx.createOscillator();
                this.tensionOsc.type = 'sawtooth';

                this.tensionFilter = this.ctx.createBiquadFilter();
                this.tensionFilter.type = 'lowpass';

                this.tensionGainNode = this.ctx.createGain();
                this.tensionOsc.connect(this.tensionFilter);
                this.tensionFilter.connect(this.tensionGainNode);
                this.tensionGainNode.connect(this.ctx.destination);

                this.tensionGainNode.gain.setValueAtTime(0, t);
                this.tensionGainNode.gain.linearRampToValueAtTime(0.1, t + 0.1);
                this.tensionOsc.start();
            } catch (e) {
                console.error(e);
            }
        }

        if (this.tensionOsc && this.tensionFilter && this.tensionGainNode) {
            const freq = 65 + pullRatio * 200;
            const cutoff = 100 + pullRatio * 1000;
            const t = this.ctx.currentTime;
            this.tensionOsc.frequency.setTargetAtTime(freq, t, 0.05);
            this.tensionFilter.frequency.setTargetAtTime(cutoff, t, 0.05);
            this.tensionGainNode.gain.setTargetAtTime(0.1 * pullRatio, t, 0.05);
        }
    },

    stopTensionHum() {
        if (this.tensionOsc && this.tensionGainNode) {
            try {
                const t = this.ctx.currentTime;
                const osc = this.tensionOsc;
                const gain = this.tensionGainNode;

                gain.gain.cancelScheduledValues(t);
                gain.gain.linearRampToValueAtTime(0, t + 0.2);
                setTimeout(() => {
                    try {
                        osc.stop();
                    } catch (e) {}
                }, 250);
            } catch (e) {
                console.error(e);
            }
            this.tensionOsc = null;
            this.tensionFilter = null;
            this.tensionGainNode = null;
        }
    },

    playUnlockPulse() {
        this.init();
        this.stopHeartbeat();
        this.stopTensionHum();
        if (!this.ctx || this.isMuted) return;

        try {
            const t = this.ctx.currentTime;
            const boomOsc = this.ctx.createOscillator();
            const boomGain = this.ctx.createGain();
            boomOsc.type = 'sine';
            boomOsc.frequency.setValueAtTime(110, t);
            boomOsc.frequency.exponentialRampToValueAtTime(24, t + 0.9);

            boomGain.gain.setValueAtTime(0.55, t);
            boomGain.gain.exponentialRampToValueAtTime(0.001, t + 0.9);

            boomOsc.connect(boomGain);
            boomGain.connect(this.ctx.destination);

            boomOsc.start(t);
            boomOsc.stop(t + 0.95);
        } catch (e) {
            console.error(e);
        }
    },
};

// --- Transition Completion ---
const completeDomainTransition = () => {
    state.isDomainActive = true;
    body.classList.remove('shrine-dimmed');
    body.classList.add('domain-active');
    sessionStorage.setItem('primex_intro_seen', 'true');
    if (introPrompt) introPrompt.style.display = 'none';
    if (pullRope) pullRope.style.display = 'none';
};

const skipIntroSequence = () => {
    state.isDomainActive = true;
    setIntroTension(0);
    stopIntroCinematic();
    audioController.stopHeartbeat();
    audioController.stopTensionHum();
    completeDomainTransition();
};

const triggerRevealSequence = () => {
    if (state.isDomainActive) return;
    state.isDomainActive = true;

    audioController.playUnlockPulse();
    if (introPrompt) {
        introPrompt.style.opacity = '0';
    }
    if (pullRope) {
        pullRope.style.transition = 'transform 0.45s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.4s ease';
        pullRope.style.transform = 'translateY(-140px) scale(0.9)';
        pullRope.style.opacity = '0';
        pullRope.style.pointerEvents = 'none';
    }

    triggerCinematicUnlock(() => {
        completeDomainTransition();
    });
};

// --- Pull Seal Logic ---
const initPullRope = () => {
    if (!pullRope) return;

    const sclera = document.querySelector('.eye-sclera');
    const iris = document.querySelector('.eye-iris');

    if (sclera && iris) {
        const updateEyePosition = (clientX, clientY) => {
            if (state.isDomainActive || state.isDragging) return;
            const rect = sclera.getBoundingClientRect();
            const eyeX = rect.left + rect.width / 2;
            const eyeY = rect.top + rect.height / 2;
            const dx = clientX - eyeX;
            const dy = clientY - eyeY;
            const dist = Math.hypot(dx, dy);

            const maxOffset = 6;
            const moveDist = Math.min(maxOffset, dist / 35);
            const angle = Math.atan2(dy, dx);

            iris.style.transform = `translate(${Math.cos(angle) * moveDist}px, ${Math.sin(angle) * moveDist}px)`;
        };

        window.addEventListener('mousemove', (e) => updateEyePosition(e.clientX, e.clientY), { passive: true });
        window.addEventListener(
            'touchmove',
            (e) => {
                if (e.touches && e.touches[0]) {
                    updateEyePosition(e.touches[0].clientX, e.touches[0].clientY);
                }
            },
            { passive: true }
        );
    }

    // Subtle Eye Blinking
    const eye = document.querySelector('.cursed-eye');
    if (eye) {
        const blink = () => {
            if (state.isDomainActive) return;
            eye.classList.add('blink');
            setTimeout(() => eye.classList.remove('blink'), 180);
            setTimeout(blink, 2800 + Math.random() * 4500);
        };
        setTimeout(blink, 2500);
    }

    // Dynamic SVG Rope Swaying
    let swayAngle = 0;
    const ropePath = document.querySelector('.rope-path');
    const ropeBraid = document.querySelector('.rope-braid');
    const ropeShadow = document.querySelector('.rope-path-shadow');

    const updateRopeSway = () => {
        if (state.isDomainActive) return;

        if (ropePath && ropeBraid && ropeShadow) {
            if (state.isDragging) {
                const pathData = `M20 0 Q20 ${200 + state.currentPull / 2} 20 ${400 + state.currentPull}`;
                ropePath.setAttribute('d', pathData);
                ropeBraid.setAttribute('d', pathData);
                ropeShadow.setAttribute('d', pathData);
            } else {
                swayAngle += 0.035;
                const midX = 20 + Math.sin(swayAngle) * 10;
                const pathData = `M20 0 Q${midX} 200 20 400`;
                ropePath.setAttribute('d', pathData);
                ropeBraid.setAttribute('d', pathData);
                ropeShadow.setAttribute('d', pathData);
            }
        }
        requestAnimationFrame(updateRopeSway);
    };
    updateRopeSway();

    const startDrag = (e) => {
        if (state.isDomainActive) return;
        if (e.cancelable) e.preventDefault();
        state.isDragging = true;
        state.startY = e.clientY || (e.touches ? e.touches[0].clientY : 0);

        pullRope.style.animation = 'none';
        pullRope.style.transition = 'none';
        body.classList.add('grabbing');

        audioController.playIdleBgm();
        if (iris) iris.style.transform = 'translate(0, 0) scale(1.12)';
    };

    const onDrag = (e) => {
        if (!state.isDragging || state.isDomainActive) return;
        if (e.cancelable) e.preventDefault();
        const currentY = e.clientY || (e.touches ? e.touches[0].clientY : 0);
        const diff = currentY - state.startY;

        if (diff > 0 && diff <= state.pullThreshold + 50) {
            state.currentPull = diff;
            pullRope.style.transform = `translateY(${diff}px)`;

            const ratio = Math.min(1.0, diff / state.pullThreshold);
            setIntroTension(ratio);
            audioController.fadeIdleToTension(ratio);

            const glow = document.querySelector('.eye-glow');
            if (glow) {
                glow.style.opacity = diff >= state.pullThreshold ? '1' : `${ratio * 0.55}`;
                glow.style.background =
                    diff >= state.pullThreshold
                        ? 'radial-gradient(circle, rgba(255,30,30,0.85) 0%, transparent 70%)'
                        : 'radial-gradient(circle, rgba(255,30,30,0.5) 0%, transparent 70%)';
            }
        }
    };

    const endDrag = () => {
        if (!state.isDragging) return;
        state.isDragging = false;

        audioController.fadeIdleToTension(0);

        if (state.currentPull >= state.pullThreshold && !state.isDomainActive) {
            triggerRevealSequence();
        } else {
            setIntroTension(0);
            const glow = document.querySelector('.eye-glow');
            if (glow) glow.style.opacity = '0';

            pullRope.style.transition = 'none';
            pullRope.style.setProperty('--pull-dist', `${state.currentPull}px`);
            pullRope.style.animation = 'ropeSnap 0.7s cubic-bezier(0.25, 0.46, 0.45, 0.94) forwards';

            setTimeout(() => {
                pullRope.style.animation = 'none';
            }, 700);
        }

        state.currentPull = 0;
        body.classList.remove('grabbing');
        if (iris) iris.style.transform = 'translate(0, 0)';
    };

    pullRope.addEventListener('mousedown', startDrag);
    window.addEventListener('mousemove', onDrag);
    window.addEventListener('mouseup', endDrag);

    pullRope.addEventListener('touchstart', startDrag, { passive: false });
    window.addEventListener('touchmove', onDrag, { passive: false });
    window.addEventListener('touchend', endDrag);

    // Keyboard accessibility for Pull Seal
    pullRope.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            triggerRevealSequence();
        }
    });
};

// --- Unlock Audio On First Interaction ---
const unlockAudio = () => {
    audioController.playIdleBgm();
    document.removeEventListener('mousedown', unlockAudio);
    document.removeEventListener('touchstart', unlockAudio);
};
document.addEventListener('mousedown', unlockAudio);
document.addEventListener('touchstart', unlockAudio);

// --- Startup ---
document.addEventListener('DOMContentLoaded', () => {
    initMobileNav();
    initPullRope();

    if (!prefersReducedMotion) {
        initParticles();
    }

    const urlParams = new URLSearchParams(window.location.search);
    const isReturning =
        urlParams.get('expanded') === 'true' ||
        sessionStorage.getItem('primex_intro_seen') === 'true' ||
        prefersReducedMotion;

    // Wire Skip Intro & HUD Controls
    const skipBtn = document.getElementById('skip-intro-btn');
    if (skipBtn) {
        skipBtn.addEventListener('click', skipIntroSequence);
    }

    const audioToggleBtn = document.getElementById('audio-toggle-btn');
    if (audioToggleBtn) {
        const updateAudioBtnUI = () => {
            const label = audioToggleBtn.querySelector('span');
            audioToggleBtn.classList.toggle('muted', audioController.isMuted);
            audioToggleBtn.setAttribute('aria-pressed', String(audioController.isMuted));
            if (label) label.textContent = audioController.isMuted ? 'Audio Off' : 'Audio On';
        };
        updateAudioBtnUI();
        audioToggleBtn.addEventListener('click', () => {
            audioController.setMuted(!audioController.isMuted);
            updateAudioBtnUI();
        });
    }

    const replayBtn = document.getElementById('replay-intro-btn');
    if (replayBtn) {
        replayBtn.addEventListener('click', () => {
            sessionStorage.removeItem('primex_intro_seen');
            window.location.href = '/index.html';
        });
    }

    if (isReturning) {
        completeDomainTransition();
        stopIntroCinematic();
    } else {
        initIntroCinematic();
        // Smooth 0.6s seal descent
        setTimeout(() => {
            if (state.isDomainActive) return;
            if (pullRope) pullRope.classList.remove('hidden-pull');
            if (introPrompt) introPrompt.classList.add('visible');
        }, 600);
    }

    // Subtle 3D Backdrop Parallax (rAF-throttled)
    const domainWrapper = document.getElementById('domain-wrapper');
    let pointerX = 0;
    let pointerY = 0;
    let pointerRaf = null;

    const applyPointerEffects = () => {
        pointerRaf = null;
        if (domainWrapper && state.isDomainActive && !prefersReducedMotion) {
            const x = (pointerX / window.innerWidth - 0.5) * 2;
            const y = (pointerY / window.innerHeight - 0.5) * 2;
            domainWrapper.style.transform = `translate3d(${x * -12}px, ${y * -12}px, -80px) scale(1.06)`;
        }
    };

    window.addEventListener(
        'mousemove',
        (e) => {
            pointerX = e.clientX;
            pointerY = e.clientY;
            if (!pointerRaf) {
                pointerRaf = requestAnimationFrame(applyPointerEffects);
            }
        },
        { passive: true }
    );

    // View Transitions (Page Slicing) handling
    document.querySelectorAll('.premium-app-link').forEach((link) => {
        link.addEventListener('click', function (e) {
            e.preventDefault();
            const targetUrl = this.getAttribute('href');
            document.body.classList.add('is-transitioning');
            setTimeout(() => {
                window.location.href = targetUrl;
            }, 450);
        });
    });

    // Ripple effect initialization
    document.querySelectorAll('.ripple').forEach((button) => {
        button.addEventListener('click', function (e) {
            const rect = e.currentTarget.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            const ripples = document.createElement('span');
            ripples.style.left = `${x}px`;
            ripples.style.top = `${y}px`;
            this.appendChild(ripples);
            setTimeout(() => ripples.remove(), 800);
        });
    });

    // Smooth scroll for nav links
    document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
        anchor.addEventListener('click', function (e) {
            const id = this.getAttribute('href');
            if (id === '#') return;
            e.preventDefault();
            const target = document.querySelector(id);
            if (target) {
                target.scrollIntoView({ behavior: 'smooth' });
            }
        });
    });
});
