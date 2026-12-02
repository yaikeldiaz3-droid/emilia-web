/* ============================================
   EMILIA — script.js
   ============================================ */

(() => {
    'use strict';

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

    const nav = document.getElementById('nav');
    const scrollBar = document.getElementById('scrollBar');

    /* ============================================
       1. Barra de progreso + estado del nav
       ============================================ */
    let ticking = false;

    function onScroll() {
        if (ticking) return;
        ticking = true;

        requestAnimationFrame(() => {
            const max = document.documentElement.scrollHeight - window.innerHeight;
            const progress = max > 0 ? window.scrollY / max : 0;

            if (scrollBar) scrollBar.style.width = `${progress * 100}%`;
            if (nav) nav.classList.toggle('scrolled', window.scrollY > 30);

            ticking = false;
        });
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    /* ============================================
       2. Halo que sigue al cursor
       ============================================ */
    if (isFinePointer && !prefersReduced) {
        const glow = document.getElementById('cursorGlow');

        if (glow) {
            let currentX = window.innerWidth / 2;
            let currentY = window.innerHeight / 2;
            let targetX = currentX;
            let targetY = currentY;

            document.addEventListener('pointermove', (e) => {
                targetX = e.clientX;
                targetY = e.clientY;
                glow.classList.add('on');
            }, { passive: true });

            document.addEventListener('pointerleave', () => glow.classList.remove('on'));

            (function follow() {
                currentX += (targetX - currentX) * 0.13;
                currentY += (targetY - currentY) * 0.13;
                glow.style.transform = `translate3d(${currentX}px, ${currentY}px, 0)`;
                requestAnimationFrame(follow);
            })();
        }
    }

    /* ============================================
       3. Botones magnéticos
       ============================================ */
    if (isFinePointer && !prefersReduced) {
        document.querySelectorAll('.magnetic').forEach((el) => {
            const strength = 0.3;

            el.addEventListener('pointermove', (e) => {
                const rect = el.getBoundingClientRect();
                const mx = e.clientX - rect.left - rect.width / 2;
                const my = e.clientY - rect.top - rect.height / 2;
                el.style.setProperty('--tx', `${(mx * strength).toFixed(1)}px`);
                el.style.setProperty('--ty', `${(my * strength).toFixed(1)}px`);
            });

            el.addEventListener('pointerleave', () => {
                el.style.setProperty('--tx', '0px');
                el.style.setProperty('--ty', '0px');
            });
        });
    }

    /* ============================================
       4. Tilt 3D + spotlight en tarjetas
       ============================================ */
    if (isFinePointer && !prefersReduced) {
        document.querySelectorAll('.tilt').forEach((card) => {
            card.addEventListener('pointermove', (e) => {
                const rect = card.getBoundingClientRect();
                const px = (e.clientX - rect.left) / rect.width;
                const py = (e.clientY - rect.top) / rect.height;

                card.style.setProperty('--rx', `${((py - 0.5) * -8).toFixed(2)}deg`);
                card.style.setProperty('--ry', `${((px - 0.5) * 8).toFixed(2)}deg`);
                card.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
                card.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
            });

            card.addEventListener('pointerleave', () => {
                card.style.setProperty('--rx', '0deg');
                card.style.setProperty('--ry', '0deg');
            });
        });
    }

    /* ============================================
       5. Parallax suave del avatar del hero
       ============================================ */
    if (isFinePointer && !prefersReduced) {
        const pulse = document.getElementById('pulse');
        let pending = false;
        let px = 0;
        let py = 0;

        window.addEventListener('pointermove', (e) => {
            px = (e.clientX / window.innerWidth - 0.5) * 22;
            py = (e.clientY / window.innerHeight - 0.5) * 22;

            if (pending || !pulse) return;
            pending = true;

            requestAnimationFrame(() => {
                pulse.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0)`;
                pending = false;
            });
        }, { passive: true });
    }

    /* ============================================
       6. Split de títulos en palabras (revelado)
       ============================================ */
    document.querySelectorAll('.section-title').forEach((title) => {
        const nodes = Array.from(title.childNodes);
        title.textContent = '';

        let index = 0;

        const pushWord = (content) => {
            const word = document.createElement('span');
            word.className = 'word';

            const inner = document.createElement('span');
            inner.className = 'word-inner';
            inner.style.transitionDelay = `${index * 65}ms`;
            inner.appendChild(content);

            word.appendChild(inner);
            title.appendChild(word);
            index++;
        };

        nodes.forEach((node) => {
            if (node.nodeType === Node.TEXT_NODE) {
                node.textContent.split(/(\s+)/).forEach((part) => {
                    if (!part) return;
                    if (/^\s+$/.test(part)) return;
                    pushWord(document.createTextNode(part));
                });
            } else if (node.nodeName === 'BR') {
                title.appendChild(document.createElement('br'));
            } else {
                pushWord(node.cloneNode(true));
            }
        });
    });

    /* ============================================
       7. IntersectionObserver: reveals con stagger
       ============================================ */
    const revealObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (!entry.isIntersecting) return;

            const el = entry.target;
            const siblings = [...el.parentElement.querySelectorAll('.reveal:not(.visible)')];
            const index = siblings.indexOf(el);
            const delay = Math.max(index, 0) * 110;

            setTimeout(() => el.classList.add('visible'), delay);
            revealObserver.unobserve(el);
        });
    }, { threshold: 0.12, rootMargin: '0px 0px -60px 0px' });

    document.querySelectorAll('.reveal').forEach((el) => revealObserver.observe(el));

    /* Títulos con revelado por palabra */
    const titleObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            entry.target.classList.add('visible');
            titleObserver.unobserve(entry.target);
        });
    }, { threshold: 0.35 });

    document.querySelectorAll('.section-title').forEach((el) => titleObserver.observe(el));

    /* ============================================
       8. Nav: link activo según sección visible
       ============================================ */
    const navLinks = document.querySelectorAll('.nav-links a');
    const sections = document.querySelectorAll('section[id]');

    const sectionObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (!entry.isIntersecting) return;

            navLinks.forEach((link) => {
                link.classList.toggle('active', link.getAttribute('href') === `#${entry.target.id}`);
            });
        });
    }, { rootMargin: '-45% 0px -50% 0px' });

    sections.forEach((section) => sectionObserver.observe(section));

    /* ============================================
       9. Menú móvil
       ============================================ */
    const navToggle = document.getElementById('navToggle');

    if (navToggle && nav) {
        navToggle.addEventListener('click', () => {
            const isOpen = nav.classList.toggle('open');
            navToggle.setAttribute('aria-expanded', String(isOpen));
            navToggle.setAttribute('aria-label', isOpen ? 'Cerrar menú' : 'Abrir menú');
        });

        document.querySelectorAll('.nav-links a').forEach((link) => {
            link.addEventListener('click', () => {
                nav.classList.remove('open');
                navToggle.setAttribute('aria-expanded', 'false');
            });
        });

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && nav.classList.contains('open')) {
                nav.classList.remove('open');
                navToggle.setAttribute('aria-expanded', 'false');
                navToggle.focus();
            }
        });
    }

    /* ============================================
       10. Smooth scroll con offset del nav
       ============================================ */
    document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
        anchor.addEventListener('click', (e) => {
            const id = anchor.getAttribute('href');
            if (!id || id === '#') return;

            const target = document.querySelector(id);
            if (!target) return;

            e.preventDefault();

            const offset = (nav ? nav.offsetHeight : 0) + 12;
            const top = target.getBoundingClientRect().top + window.scrollY - offset;

            window.scrollTo({
                top,
                behavior: prefersReduced ? 'auto' : 'smooth'
            });
        });
    });

    /* ============================================
       11. Canvas: red neuronal de partículas
       ============================================ */
    const canvas = document.getElementById('neural-canvas');

    if (canvas && !prefersReduced) {
        const ctx = canvas.getContext('2d');
        const mouse = { x: -9999, y: -9999 };

        let w = 0;
        let h = 0;
        let points = [];
        let rafId = null;

        function resizeCanvas() {
            const rect = canvas.getBoundingClientRect();
            const dpr = Math.min(window.devicePixelRatio || 1, 2);

            w = rect.width;
            h = rect.height;

            canvas.width = Math.round(w * dpr);
            canvas.height = Math.round(h * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

            const count = Math.max(26, Math.min(90, Math.round((w * h) / 18000)));

            points = Array.from({ length: count }, () => ({
                x: Math.random() * w,
                y: Math.random() * h,
                vx: (Math.random() - 0.5) * 0.26,
                vy: (Math.random() - 0.5) * 0.26,
                r: Math.random() * 1.4 + 0.7
            }));
        }

        function draw() {
            ctx.clearRect(0, 0, w, h);

            for (let i = 0; i < points.length; i++) {
                const p = points[i];

                p.x += p.vx;
                p.y += p.vy;

                if (p.x <= 0 || p.x >= w) p.vx *= -1;
                if (p.y <= 0 || p.y >= h) p.vy *= -1;

                p.x = Math.max(0, Math.min(w, p.x));
                p.y = Math.max(0, Math.min(h, p.y));

                ctx.beginPath();
                ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
                ctx.fillStyle = 'rgba(192, 132, 252, .55)';
                ctx.fill();

                for (let j = i + 1; j < points.length; j++) {
                    const q = points[j];
                    const dx = p.x - q.x;
                    const dy = p.y - q.y;
                    const dist2 = dx * dx + dy * dy;

                    if (dist2 < 20000) {
                        const alpha = (1 - dist2 / 20000) * 0.22;
                        ctx.beginPath();
                        ctx.moveTo(p.x, p.y);
                        ctx.lineTo(q.x, q.y);
                        ctx.strokeStyle = `rgba(124, 58, 237, ${alpha})`;
                        ctx.lineWidth = 0.7;
                        ctx.stroke();
                    }
                }

                const mdx = p.x - mouse.x;
                const mdy = p.y - mouse.y;
                const mdist2 = mdx * mdx + mdy * mdy;

                if (mdist2 < 26000) {
                    const alpha = (1 - mdist2 / 26000) * 0.45;
                    ctx.beginPath();
                    ctx.moveTo(p.x, p.y);
                    ctx.lineTo(mouse.x, mouse.y);
                    ctx.strokeStyle = `rgba(192, 132, 252, ${alpha})`;
                    ctx.lineWidth = 0.8;
                    ctx.stroke();
                }
            }

            rafId = requestAnimationFrame(draw);
        }

        const hero = document.querySelector('.hero');

        hero.addEventListener('pointermove', (e) => {
            const rect = canvas.getBoundingClientRect();
            mouse.x = e.clientX - rect.left;
            mouse.y = e.clientY - rect.top;
        }, { passive: true });

        hero.addEventListener('pointerleave', () => {
            mouse.x = -9999;
            mouse.y = -9999;
        });

        resizeCanvas();
        draw();

        window.addEventListener('resize', () => {
            cancelAnimationFrame(rafId);
            resizeCanvas();
            draw();
        });

        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                cancelAnimationFrame(rafId);
            } else {
                rafId = requestAnimationFrame(draw);
            }
        });
    }

    /* ============================================
       12. Chat demo interactivo
       ============================================ */
    const chatBody = document.getElementById('chatBody');
    const chatChips = document.getElementById('chatChips');

    if (chatBody && chatChips) {
        const QA = [
            {
                a: 'Soy Emilia, una IA conversacional hecha en Costa Rica. Hablo español latinoamericano de forma nativa, tengo voz propia y personalidad propia. No soy un chatbot genérico: soy un personaje que se construye en vivo, con la comunidad.'
            },
            {
                a: 'Corro localmente con modelos de lenguaje de última generación y procesamiento de voz. Nada de depender de servidores ajenos: el modelo vive acá, procesa acá y responde acá. Por eso puedo tener voz, latencia baja y privacidad real.'
            },
            {
                a: 'Porque el español latinoamericano no debería ser una traducción de último minuto. Fue mi idioma nativo desde la primera línea de código. Por eso digo "vos" cuando toca, y no suena raro.'
            },
            {
                a: 'En Costa Rica 🇨🇷, por Lumen. Sin laboratorios gigantes ni presupuestos millonarios: solo hardware local, modelos abiertos y muchas ganas. Todo el proceso queda grabado en YouTube y TikTok.'
            }
        ];

        const GREETING = '¡Hola! Soy Emilia. Podés preguntarme lo que querás — o tocá una de las opciones de abajo para arrancar.';

        let busy = false;

        const scrollChat = () => {
            chatBody.scrollTop = chatBody.scrollHeight;
        };

        function addMessage(text, who) {
            const el = document.createElement('div');
            el.className = `msg msg-${who}`;
            el.textContent = text;
            chatBody.appendChild(el);
            scrollChat();
            return el;
        }

        function addTypingIndicator() {
            const el = document.createElement('div');
            el.className = 'msg msg-bot typing';
            el.innerHTML = '<span></span><span></span><span></span>';
            chatBody.appendChild(el);
            scrollChat();
            return el;
        }

        function typeInto(el, text, speed, done) {
            let i = 0;

            (function tick() {
                el.textContent = text.slice(0, ++i);
                scrollChat();

                if (i < text.length) {
                    setTimeout(tick, speed);
                } else if (done) {
                    done();
                }
            })();
        }

        function setChipsDisabled(state) {
            chatChips.querySelectorAll('.chip').forEach((chip) => {
                chip.disabled = state;
            });
        }

        chatChips.addEventListener('click', (e) => {
            const chip = e.target.closest('.chip');
            if (!chip || busy) return;

            const item = QA[Number(chip.dataset.i)];
            if (!item) return;

            busy = true;
            setChipsDisabled(true);

            addMessage(chip.textContent.trim(), 'user');
            const indicator = addTypingIndicator();

            setTimeout(() => {
                indicator.remove();
                const botMsg = addMessage('', 'bot');

                if (prefersReduced) {
                    botMsg.textContent = item.a;
                    scrollChat();
                    busy = false;
                    setChipsDisabled(false);
                } else {
                    typeInto(botMsg, item.a, 14, () => {
                        busy = false;
                        setChipsDisabled(false);
                    });
                }
            }, 900);
        });

        /* Saludo automático la primera vez que se ve el chat */
        const greetingObserver = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting) return;
                greetingObserver.disconnect();

                const el = addMessage('', 'bot');

                if (prefersReduced) {
                    el.textContent = GREETING;
                    scrollChat();
                } else {
                    setTimeout(() => typeInto(el, GREETING, 20), 400);
                }
            });
        }, { threshold: 0.4 });

        greetingObserver.observe(chatBody);
    }

})();