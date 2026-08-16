function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

$(document).ready(function () {
    let nightActive = false;
    let isRealTimePaused = false; // true means manual control/paused real-time, false means real-time active

    const sky = $('.hero');
    const nav = $('nav');
    const navLinks = $('.nav-links');
    const timeSlider = $('#time-slider');
    const timeDisplay = $('#time-display');
    const resetTimeBtn = $('#reset-time-btn');

    // --- Mobile Navigation ---
    // Create and append hamburger menu icon
    const hamburger = $('<div class="hamburger-menu"><div class="line1"></div><div class="line2"></div><div class="line3"></div></div>');
    nav.append(hamburger);

    // Add click listener for hamburger to toggle the menu
    hamburger.on('click', () => {
        navLinks.toggleClass('nav-active');
        hamburger.toggleClass('toggle');
    });

    // Close menu when a navigation link is clicked for better UX
    navLinks.find('a').on('click', () => {
        if (navLinks.hasClass('nav-active')) {
            navLinks.removeClass('nav-active');
            hamburger.removeClass('toggle');
        }
    });

    // 1. Milky Way Star Generation
    function initMilkyWay() {
        // Reduce star count on mobile for performance
        const isMobile = $(window).width() < 768;
        const bgStarCount = isMobile ? 30 : 60;
        const mwStarCount = isMobile ? 80 : 200;

        for (let i = 0; i < bgStarCount; i++) {
            let size = Math.random() * 3;
            let star = $('<div class="star"></div>').css({
                top: Math.random() * 100 + '%',
                left: Math.random() * 100 + '%',
                width: size + 'px',
                height: size + 'px',
                animation: `twinkle ${2 + Math.random() * 3}s infinite ease-in-out`
            });
            sky.append(star);
        }

        for (let i = 0; i < mwStarCount; i++) {
            // Use Math.pow to bias stars toward the top (y=0)
            let top = Math.pow(Math.random(), 2) * 100;

            // Cluster stars along a diagonal band (y = x) for Milky Way look
            let randomSpread = (Math.random() - 0.5) * 30;
            let left = (top + 10 + randomSpread) % 100;

            let size = Math.random() * 2.5;
            let star = $('<div class="star"></div>').css({
                top: top + '%',
                left: left + '%',
                width: size + 'px',
                height: size + 'px',
                animation: `twinkle ${3 + Math.random() * 4}s infinite ease-in-out`
            });
            sky.append(star);
        }
    }

    function triggerShootingStar() {
        if (!nightActive) return;

        const star = $('<div class="shooting-star"></div>');

        const startX = Math.random() * 100;
        const startY = Math.random() * 100;

        star.css({ left: startX + '%', top: startY + '%', transform: 'rotate(-35deg)' });
        sky.append(star);

        star.animate({
            left: (startX - 20) + '%',
            top: (startY + 20) + '%',
            opacity: 1
        }, 800, 'linear', function () {
            $(this).fadeOut(400, function () { $(this).remove(); });
        });
    }

    function getMoonPhase(customPhase) {
        if (customPhase !== undefined) {
            return customPhase;
        }
        const LUNAR_CYCLE = 29.530588853;
        // A known new moon (e.g., Jan 21, 2023, 20:53 UTC)
        const KNOWN_NEW_MOON = new Date('2023-01-21T20:53:00Z');
        const now = new Date();

        const daysSinceNewMoon = (now.getTime() - KNOWN_NEW_MOON.getTime()) / (1000 * 60 * 60 * 24);
        const lunarDay = daysSinceNewMoon % LUNAR_CYCLE;

        // phase is a value from 0 to 1 (0=New, 0.5=Full, 1=New)
        return lunarDay / LUNAR_CYCLE;
    }

    function buildTreePath(xPos, yPos, treeWidth, treeHeight, svgNS) {
        const midX = xPos + treeWidth / 2;
        const topY = yPos - treeHeight;
        const numTiers = 4;
        const tierHeight = treeHeight / numTiers;

        let pathData = `M ${midX} ${topY}`;

        // Left Side (Down)
        for (let t = 1; t <= numTiers; t++) {
            const currentY = topY + t * tierHeight;
            const currentW = (t / numTiers) * (treeWidth / 2);
            pathData += ` L ${midX - currentW} ${currentY}`;
            if (t < numTiers) pathData += ` L ${midX - currentW * 0.6} ${currentY - tierHeight * 0.3}`;
        }

        // Add Trunk and Base
        const trunkWidth = treeWidth / 5;
        const trunkHeight = 30;
        pathData += ` L ${midX - trunkWidth / 2} ${yPos}`;
        pathData += ` v ${trunkHeight}`;
        pathData += ` h ${trunkWidth}`;
        pathData += ` v ${-trunkHeight}`;
        pathData += ` L ${xPos + treeWidth} ${yPos}`;

        // Right Side (Up from base)
        for (let t = numTiers - 1; t >= 1; t--) {
            const currentY = topY + t * tierHeight;
            const currentW = (t / numTiers) * (treeWidth / 2);
            pathData += ` L ${midX + currentW * 0.6} ${currentY - tierHeight * 0.3}`;
            pathData += ` L ${midX + currentW} ${currentY}`;
        }
        pathData += ` Z`;

        const path = document.createElementNS(svgNS, 'path');
        path.setAttribute('d', pathData);
        return path;
    }

    function placeTrees(group, svgNS, zones, numTrees, groundLevel) {
        const placedTrees = [];
        const minGap = 5;

        for (let i = 0; i < numTrees; i++) {
            const treeWidth = 30 + Math.random() * 20;
            const treeHeight = 50 + Math.random() * 80;
            const yPos = groundLevel + Math.random() * 20;

            // Pick a random zone and a random x within that zone
            const zone = zones[Math.floor(Math.random() * zones.length)];
            let xPos;
            let overlaps;
            let attempts = 0;

            do {
                xPos = zone.min + Math.random() * Math.max(0, zone.max - zone.min - treeWidth);
                overlaps = false;
                for (const placed of placedTrees) {
                    if (xPos < placed.x + placed.width + minGap && xPos + treeWidth + minGap > placed.x) {
                        overlaps = true;
                        break;
                    }
                }
                attempts++;
            } while (overlaps && attempts < 100);

            if (!overlaps) {
                placedTrees.push({ x: xPos, width: treeWidth });
                group.append(buildTreePath(xPos, yPos, treeWidth, treeHeight, svgNS));
            }
        }
    }

    function generateForest() {
        const treeGroup = $('#back-trees');
        if (!treeGroup.length) return;

        const svgNS = "http://www.w3.org/2000/svg";
        const viewBoxWidth = 800;
        const isMobile = $(window).width() < 768;

        // Back trees — spread across full width
        const numBackTrees = isMobile ? 5 : 10;
        placeTrees(treeGroup, svgNS,
            [{ min: 0, max: viewBoxWidth }],
            numBackTrees, 280);

        // Middle trees — left side and right side only
        const middleGroup = $('#middle-trees');
        if (middleGroup.length) {
            const numMiddleTrees = isMobile ? 4 : 8;
            placeTrees(middleGroup, svgNS,
                [{ min: -10, max: 160 }, { min: 640, max: 810 }],
                numMiddleTrees, 270);
        }
    }

    function updateScene(options = {}) {
        const celestial = $('#celestial');
        if (!celestial.length) return;

        const now = new Date();
        const { customHour, customPhase } = options;
        // Use customHour if provided (for animation), otherwise use real time
        const hour = (customHour !== undefined) ? customHour : now.getHours();
        const min = (customHour !== undefined) ? 0 : now.getMinutes();
        const time = hour + min / 60;

        let sky, body, shadowOp, textColor;

        // jQuery Style State Management
        if (time >= 18 && time < 19) { // Sunset
            sky = 'var(--sunset-sky)';
            body = 'var(--sunset-sun)';
            shadowOp = 0.5;
            textColor = 'var(--ink-dark)';
            nightActive = false;
            celestial.css('clip-path', 'none');
        } else if (time >= 7 && time < 19) { // Day
            sky = 'var(--morning-sky)';
            body = 'var(--sun)';
            shadowOp = 0.2;
            textColor = 'var(--ink-dark)';
            nightActive = false;
            celestial.css('clip-path', 'none');
        } else { // Night
            sky = 'var(--night-sky)';
            body = 'var(--moon)';
            shadowOp = 0.7;
            textColor = 'var(--paper-light)';
            nightActive = true;

            const phase = getMoonPhase(customPhase);

            // Calculate SVG Path for the Moon Phase (Transparency)
            const size = celestial.width();
            const r = size / 2;
            const cx = r;

            const isWaxing = phase <= 0.5;
            // Calculate the semi-minor axis for the terminator ellipse
            const rx = r * Math.abs(Math.cos(phase * 2 * Math.PI));

            let d = '';
            if (isWaxing) {
                // Waxing: light on the right. Terminator moves from R to L.
                const sweep = (phase > 0.25) ? 1 : 0;
                // Start at top, draw right semi-circle down.
                d = `M ${cx} 0 A ${r} ${r} 0 0 1 ${cx} ${size}`;
                // Draw terminator ellipse from bottom back to top.
                d += ` A ${rx} ${r} 0 0 ${sweep} ${cx} 0`;
            } else {
                // Waning: light on the left. Terminator moves from L to R.
                const sweep = (phase > 0.75) ? 1 : 0; // Crescent bulges left (ccw), gibbous bulges right (cw)
                // Start at top, draw left semi-circle down.
                d = `M ${cx} 0 A ${r} ${r} 0 0 0 ${cx} ${size}`;
                // Draw terminator ellipse from bottom back to top.
                d += ` A ${rx} ${r} 0 0 ${sweep} ${cx} 0`;
            }

            celestial.css('clip-path', `path('${d}Z')`);
        }

        const suffix = nightActive ? 'night' : 'day';

        // Apply
        $(':root').css({
            '--current-sky': sky,
            '--burner-glow': nightActive ? 1 : 0,
            '--logo-glow': nightActive ? '0 0 5px rgba(255, 255, 255, 0.6)' : '0 0 0 transparent',
            '--hamburger-glow': nightActive ? '0 0 10px rgba(255, 255, 255, 0.8)' : '0 0 0 transparent',
            '--primary-text': textColor,
            '--mountain-1': `var(--mountain-1-${suffix})`,
            '--mountain-2': `var(--mountain-2-${suffix})`,
            '--forest-1': `var(--forest-1-${suffix})`,
            '--forest-2': `var(--forest-2-${suffix})`,
            '--forest-3': `var(--forest-3-${suffix})`,
            '--windmill-color': nightActive ? 'var(--forest-1-night)' : '#999999',
            '--cabin-color': '#624e32ff',
            '--cabin-door-color': '#2c2017ff'
        });

        $('.star').css('display', nightActive ? 'block' : 'none');
        if (nightActive) {
            celestial.css('background', `
                radial-gradient(circle at 20% 25%, var(--moon-spot) 8%, transparent 8.5%),
                radial-gradient(circle at 60% 20%, var(--moon-spot) 12%, transparent 12.5%),
                radial-gradient(circle at 45% 60%, var(--moon-spot) 10%, transparent 10.5%),
                radial-gradient(circle at 80% 70%, var(--moon-spot) 6%, transparent 6.5%),
                var(--moon)
            `);
        } else {
            // For sun, just set the background color and clear any gradients
            celestial.css('background', body);
        }

        // Arc Movement
        const progress = time / 24;
        let xPos = 5 + (progress * 90);
        const yPos = 15 - (Math.sin(progress * Math.PI) * 15);
        celestial.css({ left: xPos + '%', top: yPos + '%' });

        // Shadow Tracking
        const shadowX = (50 - xPos) / 2; // Simple relative offset
        $(':root').css('--shadow-x', shadowX + 'px');
    }

    function updateTimeDisplay(hour) {
        const h = Math.floor(hour);
        const m = Math.round((hour - h) * 60);
        const formattedH = String(h).padStart(2, '0');
        const formattedM = String(m).padStart(2, '0');
        timeDisplay.text(`${formattedH}:${formattedM}`);
    }

    function syncToRealTime() {
        isRealTimePaused = false; // Real-time is active
        updateScene(); // Snap back to real time
        // Also update the slider and display to match
        const now = new Date();
        const currentTime = now.getHours() + now.getMinutes() / 60;
        timeSlider.val(currentTime);
        updateTimeDisplay(currentTime);
        resetTimeBtn.text('⏸').attr('title', 'Pause real-time updates'); // Set icon and tooltip
    }

    function toggleRealTime() {
        if (isRealTimePaused) { // If currently paused/manual, switch to real-time
            syncToRealTime();
        } else { // If currently real-time, switch to paused/manual
            isRealTimePaused = true;
            resetTimeBtn.text('▶').attr('title', 'Resume real-time updates'); // Set icon and tooltip
        }
    }

    timeSlider.on('input change touchstart touchmove', function () {
        isRealTimePaused = true; // Manual control, so pause real-time updates
        resetTimeBtn.text('▶').attr('title', 'Resume real-time updates'); // Set icon and tooltip
        const hour = parseFloat($(this).val());
        updateScene({ customHour: hour });
        updateTimeDisplay(hour);
    });

    resetTimeBtn.on('click', function () {
        toggleRealTime();
    });

    function reinitializeScene() {
        // Clear out old, dynamically generated elements that depend on screen size
        $('.star, .shooting-star').remove();
        $('#back-trees').empty();
        $('#middle-trees').empty();

        // Re-run the generation functions; they will re-evaluate the window width
        initMilkyWay();
        generateForest();

        // Re-apply the current time styling to the newly generated scene
        if (isRealTimePaused) {
            const hour = parseFloat(timeSlider.val());
            updateScene({ customHour: hour });
        } else {
            updateScene(); // Use current real time
        }
    }

    function driftBalloon() {
        const isMobile = $(window).width() < 768;

        // Define the "Safe Zone" so it doesn't fly off-screen
        const minTop = 10;
        const maxTop = 25;
        const minLeft = isMobile ? 60 : 80; // Bring closer to center on mobile
        const maxLeft = 95;

        // Generate random physics
        const moveY = Math.random() * (maxTop - minTop) + minTop;
        const moveX = Math.random() * (maxLeft - minLeft) + minLeft;
        const rotate = Math.random() * 10 - 5; // Tilt between -5 and 5 degrees

        // Apply to the balloon
        $('.balloon-hero').css({
            'top': moveY + '%',
            'left': moveX + '%',
            'transform': `translate(-50%, 0) rotate(${rotate}deg)`
        });

        // Loop the function at a random interval (3-5 seconds)
        const nextTick = 3000 + (Math.random() * 2000);
        setTimeout(driftBalloon, nextTick);
    }

    initMilkyWay();
    generateForest();
    driftBalloon();
    syncToRealTime(); // Set initial state to real time and button to 'Pause'

    // Smoothly remove loader once scene is ready
    $('#loader').delay(500).fadeOut('slow');

    // Run interval
    setInterval(() => {
        if (!isRealTimePaused) { // Only update if real-time is active
            syncToRealTime();
        }
    }, 60000);
    // Check for shooting stars occasionally if it's naturally night
    setInterval(() => {
        if (!isRealTimePaused && Math.random() > 0.7) triggerShootingStar();
    }, 5000);

    // Add debounced resize listener to regenerate scene for responsiveness
    $(window).on('resize', debounce(reinitializeScene, 250));

    // --- 4th of July Fireworks (June 27 – July 4 each year, night only) ---
    (function () {
        function isFireworksSeason() {
            const now = new Date();
            const y = now.getFullYear();
            const start = new Date(y, 5, 27);        // June 27
            const end = new Date(y, 6, 4, 23, 59, 59); // July 4 end of day
            return now >= start && now <= end;
        }

        if (!isFireworksSeason()) return; // not the season — bail immediately

        // Create canvas overlay on the hero
        const hero = document.querySelector('.hero');
        const canvas = document.createElement('canvas');
        canvas.id = 'fireworks-canvas';
        canvas.style.cssText = 'position:absolute;top:0;left:0;width:100%;height:100%;pointer-events:none;z-index:10;';
        hero.appendChild(canvas);
        const ctx = canvas.getContext('2d');

        function resize() {
            canvas.width = hero.offsetWidth;
            canvas.height = hero.offsetHeight;
        }
        resize();
        window.addEventListener('resize', resize);

        // Patriotic palettes: red, white, blue, or all three
        const PALETTES = [
            ['#E8002D', '#FF4D6A', '#FF8899'],   // Red
            ['#FFFFFF', '#E8EEFF', '#AACCFF'],   // White / Silver
            ['#003087', '#0055CC', '#66AAFF'],   // Blue
            ['#E8002D', '#FFFFFF', '#003087'],   // Full patriotic
        ];

        const particles = [];

        function spawnFirework() {
            if (!nightActive) return;

            const x = hero.offsetWidth * (0.08 + Math.random() * 0.84);
            const y = hero.offsetHeight * (0.06 + Math.random() * 0.42);
            const palette = PALETTES[Math.floor(Math.random() * PALETTES.length)];
            const count = 50 + Math.floor(Math.random() * 40);

            for (let i = 0; i < count; i++) {
                const angle = Math.random() * Math.PI * 2;
                const speed = 2.0 + Math.random() * 3.5;
                particles.push({
                    x, y,
                    vx: Math.cos(angle) * speed,
                    vy: Math.sin(angle) * speed - 0.9, // upward bias so particles arc above burst point
                    color: palette[Math.floor(Math.random() * palette.length)],
                    size: 1.5 + Math.random() * 3.0,
                    alpha: 1,
                    decay: 0.006 + Math.random() * 0.007, // slower fade → longer life
                    trail: []
                });
            }
        }

        function animate() {
            ctx.clearRect(0, 0, canvas.width, canvas.height);

            for (let i = particles.length - 1; i >= 0; i--) {
                const p = particles[i];

                // Sparkle trail
                p.trail.push({ x: p.x, y: p.y, a: p.alpha });
                if (p.trail.length > 9) p.trail.shift();
                for (let t = 0; t < p.trail.length; t++) {
                    const tp = p.trail[t];
                    ctx.save();
                    ctx.globalAlpha = Math.max(0, (t / p.trail.length) * p.alpha * 0.35);
                    ctx.fillStyle = p.color;
                    ctx.beginPath();
                    ctx.arc(tp.x, tp.y, p.size * 0.45, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.restore();
                }

                // Main particle with glow
                ctx.save();
                ctx.globalAlpha = Math.max(0, p.alpha);
                ctx.shadowBlur = 10;
                ctx.shadowColor = p.color;
                ctx.fillStyle = p.color;
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();

                // Physics
                p.vy += 0.022;    // gravity (reduced — lets upward particles arc high)
                p.vx *= 0.992;    // gentle air resistance
                p.vy *= 0.992;
                p.x += p.vx;
                p.y += p.vy;
                p.alpha -= p.decay;
                p.size *= 0.997;

                if (p.alpha <= 0) particles.splice(i, 1);
            }

            requestAnimationFrame(animate);
        }

        animate();

        // Fire first burst after a short delay, then keep scheduling
        function scheduleNext() {
            const delay = 1800 + Math.random() * 3800; // 1.8 – 5.6 s
            setTimeout(() => { spawnFirework(); scheduleNext(); }, delay);
        }
        setTimeout(spawnFirework, 600);
        scheduleNext();
    })();

    // Scroll Indicator Click Action
    $('#scroll-indicator').on('click', function () {
        const text = $(this).find('.indicator-text').text().trim();
        let target = '';
        if (text.includes('Blogs')) target = '#blogs';
        else if (text.includes('Portfolio')) target = '#portfolio';
        else if (text.includes('Home')) target = '#home';
        else if (text.includes('Featured')) target = '#featured';

        if (target) {
            document.querySelector(target).scrollIntoView({ behavior: 'smooth' });
        }
    });

    // Parallax Scrolling Effect
    $(window).on('scroll', function () {
        const scrolled = $(window).scrollTop();
        const winHeight = $(window).height();

        // Hero Section Parallax: Only animate while the hero is relatively near the viewport
        if (scrolled <= winHeight * 1.5) {
            // Celestial body (Sun/Moon) moves slowly (0.5x speed)
            $('#celestial').css('transform', `translateY(${scrolled * 0.5}px)`);

            // Logo moves slightly slower than scroll and fades out
            $('#logo-sign').css({
                'transform': `translate(-50%, ${scrolled * 0.3}px)`,
                'opacity': Math.max(0, 1 - (scrolled / 400))
            });

            // Mountains (Background) move slower to create depth
            $('.mountain').each(function (index) {
                const speed = 0.5 - (index * 0.15);
                $(this).css('transform', `translateY(${scrolled * speed}px)`);
            });

            // Waterfall moves with mountains
            $('.waterfall').each(function (index) {
                const speed = 0.5 - (index * 0.15);
                $(this).css('transform', `translateY(${scrolled * speed}px)`);
            });

            // Forest (Foreground) moves faster
            $('.forest:not(.forest-front)').each(function (index) {
                const speed = 0.2 - (index * 0.1);
                $(this).css('transform', `translateY(${scrolled * speed}px)`);
            });
        }

        // Global Section Parallax (Dividers and Scraps)
        $('.section-divider').each(function () {
            const parentTop = $(this).parent().offset().top;
            const relativeScroll = scrolled - (parentTop - winHeight);

            if (relativeScroll > 0) {
                // Move dividers slightly slower than the scroll to create overlap depth
                $(this).css('transform', `translateY(${relativeScroll * 0.05}px)`);
            }
        });

        // Update Scroll Indicator
        const $indicator = $('#scroll-indicator');
        const $homeSection = $('section#home'); // Always present
        const $featuredSection = $('section#featured'); // Present on index.html
        const $blogsSection = $('section#blogs'); // Present on blogs.html
        const $portfolioSection = $('section#portfolio'); // Present on portfolio.html

        let firstContentSection = null;

        // Determine the *first* scrollable section after hero on the current page
        if ($featuredSection.length) { // This is for index.html
            firstContentSection = $featuredSection;
        } else if ($blogsSection.length) { // This is for blogs.html
            firstContentSection = $blogsSection;
        } else if ($portfolioSection.length) { // This is for portfolio.html
            firstContentSection = $portfolioSection;
        }

        if (firstContentSection && scrolled < firstContentSection.offset().top - 100) {
            // We are above the first content section, so show indicator to scroll down to it
            $indicator.find('.indicator-text').text(firstContentSection.attr('id').charAt(0).toUpperCase() + firstContentSection.attr('id').slice(1));
            $indicator.find('.indicator-icon').text('↓');
        } else {
            // We are at or past the first content section, so show indicator to scroll up to Home
            $indicator.find('.indicator-text').text('Home');
            $indicator.find('.indicator-icon').text('↑');
        }
    });

    // Reveal Animations on Scroll
    const observerOptions = {
        threshold: 0 // Trigger as soon as any part of the section is visible
    };

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                $(entry.target).find('.section-title').addClass('reveal');
                $(entry.target).find('.blog-card').addClass('reveal');
                $(entry.target).find('.timeline-card').addClass('reveal');
            }
        });
    }, observerOptions);

    // Drawer Interaction Logic
    const drawer = $('#drawer');
    const overlay = $('#drawer-overlay');

    $(document).on('click', '.timeline-card', function () {
        const card = $(this);
        if (!drawer.length) return;

        const title = card.find('h3').text();
        const subInfo = card.find('.blog-date, .timeline-date').text() + ' | ' + (card.find('.role').text() || 'Blog Post');
        const content = card.find('.item-detail-content').html();

        let imageUrl = card.attr('data-image');

        // Fallback images specifically for "Portfolio" timeline items if data-image is missing
        if (!imageUrl && card.hasClass('timeline-card')) {
            const aboutFallbacks = [
                'images/fallback-edu.jpg',
                'images/fallback-office.jpg',
                'images/fallback-tech.jpg',
                'images/fallback-design.jpg'
            ];
            imageUrl = aboutFallbacks[card.index() % aboutFallbacks.length];
        }

        $('#drawer-title').text(title);
        $('#drawer-subtitle').text(subInfo);
        $('#drawer-body').html(content);
        $('#drawer-image').css('background-image', `url(${imageUrl})`);

        // Show and animate
        drawer.css('display', 'block');
        overlay.css('display', 'block');

        // Force reflow for transition
        drawer[0].offsetHeight;

        drawer.addClass('active');
        overlay.addClass('active');
        $('body').addClass('no-scroll');
    });

    function closeDrawer() {
        if (!drawer.length) return;
        drawer.removeClass('active');
        overlay.removeClass('active');
        $('body').removeClass('no-scroll');

        // Hide after transition
        setTimeout(() => {
            if (!drawer.hasClass('active')) {
                drawer.css('display', 'none');
                overlay.css('display', 'none');
            }
        }, 500);
    }

    $('#close-drawer, #drawer-overlay').on('click', closeDrawer);
    $(document).on('keydown', (e) => { if (e.key === 'Escape') closeDrawer(); });

    // --- Lightbox Logic ---
    $(document).on('click', '.blog-post-content img, .polaroid img, .souvenir-thumb', function () {
        const src = $(this).attr('src');
        let $overlay = $('#lightbox-overlay');

        if (!$overlay.length) {
            $overlay = $('<div id="lightbox-overlay" class="lightbox-overlay"><button class="lightbox-close">✕</button><img class="lightbox-image" src="" alt="Enlarged view"></div>');
            $('body').append($overlay);
        }

        $overlay.find('.lightbox-image').attr('src', src);
        $overlay.addClass('active');
        $('body').addClass('no-scroll');
    });

    $(document).on('click', '#lightbox-overlay', function () {
        $(this).removeClass('active');
        $('body').removeClass('no-scroll');
    });

    // --- Dynamic Reading Time Calculation ---
    function calculateReadingTime() {
        const blogContent = $('.blog-post-content');
        const readingTimeDisplay = $('.reading-time');
        if (blogContent.length && readingTimeDisplay.length) {
            const words = blogContent.text().trim().split(/\s+/).length;
            const visuals = blogContent.find('img, iframe').length;
            // Standard: 200 words per minute + 10 seconds per image/map
            const minutes = Math.ceil((words / 200) + (visuals * 10 / 60));
            const target = readingTimeDisplay.find('.time-text').length ? readingTimeDisplay.find('.time-text') : readingTimeDisplay;
            target.text(`${minutes} min read`);
        }
    }
    calculateReadingTime();

    // --- Passport Stamp Generation ---
    function generateCurvedStamps() {
        $('.stamp-wrapper').each(function () {
            const $w = $(this);
            const topText = $w.data('top');
            const bottomText = $w.data('bottom');
            const centerText = $w.data('center') || "VISITED";
            const dateText = $w.data('date');

            const container = $w.find('.curved-text');
            const combinedText = `${topText} ★ ${bottomText} ★`.toUpperCase();
            const chars = combinedText.split('');
            const degreeStep = 360 / chars.length;

            chars.forEach((char, i) => {
                const span = $('<span>').text(char);
                const angle = i * degreeStep;
                span.css('transform', `translate(-50%, -50%) rotate(${angle}deg) translateY(-47px)`);
                container.append(span);
            });

            $w.find('.center-text').text(centerText);
            $w.find('.date-box').text(dateText);
        });
    }
    generateCurvedStamps();

    // --- Dynamic Content Loading (About Me) ---
    function renderBlogs(data, selector) {
        const container = $(selector);
        container.empty();

        data.forEach(item => {
            const card = $(`
                <a href="${item.link}" class="blog-card">
                    <div class="card-image" style="background-image: url('${item.image}')"></div>
                    <h3>${item.title}</h3>
                    <p>${item.summary}</p>
                    <span class="item-link">Read More →</span>
                </a>
            `);
            container.append(card);
        });
    }

    function renderSouvenirs(data, selector) {
        const container = $(selector);
        if (!container.length) return;
        container.empty();

        Object.keys(data).forEach(categoryKey => {
            const categoryTitle = categoryKey.replace(/_/g, ' ').toUpperCase();
            const catCollected = data[categoryKey].reduce((sum, pg) => sum + pg.items.filter(i => i.collected).length, 0);
            const catMissing   = data[categoryKey].reduce((sum, pg) => sum + pg.items.filter(i => !i.collected).length, 0);
            const categorySection = $(`
                <div class="souvenir-category">
                    <h2>${categoryTitle} <span class="count-pill pill-collected">${catCollected}</span>${catMissing > 0 ? `<span class="count-pill pill-missing">${catMissing}</span>` : ''}</h2>
                    <ul class="park-list"></ul>
                </div>
            `);
            const parkList = categorySection.find('.park-list');

            data[categoryKey].forEach(parkGroup => {
                const pgCollected = parkGroup.items.filter(i => i.collected).length;
                const pgMissing   = parkGroup.items.filter(i => !i.collected).length;
                const parkItem = $(`
                    <li class="park-item">
                        <h3>${parkGroup.name} <span class="count-pill pill-collected">${pgCollected}</span>${pgMissing > 0 ? `<span class="count-pill pill-missing">${pgMissing}</span>` : ''}</h3>
                        <ul class="token-list"></ul>
                    </li>
                `);
                const tokenList = parkItem.find('.token-list');

                parkGroup.items.forEach(item => {
                    const isCollected = item.collected === true;
                    const statusClass = isCollected ? 'collected' : 'missing';
                    const checkMark = isCollected ? '●' : '○';
                    const dateText = isCollected ? (item.date || 'Date Unknown') : 'Needed';

                    const imageList = Array.isArray(item.images) ? item.images : (item.image ? [item.image] : []);
                    let imgThumbnails = '';
                    imageList.forEach(img => {
                        imgThumbnails += `<img src="${img}" class="souvenir-thumb" alt="${item.name}">`;
                    });

                    const tokenItem = $(`
                        <li class="token-item ${statusClass}">
                            <div class="token-row">
                                <div>
                                    <span class="status-badge">${checkMark}</span>
                                    <span>${item.name}</span>
                                </div>
                                <span class="token-date">${dateText}</span>
                            </div>
                            ${imgThumbnails ? `<div class="token-images">${imgThumbnails}</div>` : ''}
                        </li>
                    `);
                    tokenList.append(tokenItem);
                });
                parkList.append(parkItem);
            });

            // Add Accordion Click Handler
            categorySection.on('click', '.park-item h3', function () {
                const $parent = $(this).closest('.park-item');
                $parent.toggleClass('active');
                $parent.find('.token-list').slideToggle(300);
            });

            container.append(categorySection);
        });
    }

    function parseDate(dateStr) {
        if (!dateStr || dateStr === 'Present') return new Date();
        const parts = dateStr.split('-');
        return new Date(parts[2], parts[1] - 1, parts[0]);
    }

    function renderUnifiedTimeline(workData, eduData, selector) {
        const container = $(selector);
        container.empty();

        const combined = [
            ...workData.map(item => ({ ...item, type: 'work' })),
            ...eduData.map(item => ({ ...item, type: 'education' }))
        ];

        combined.sort((a, b) => {
            return parseDate(b.start_date) - parseDate(a.start_date);
        });

        const startYear = 2007;
        const currentYear = new Date().getFullYear();
        const startDate = new Date(startYear, 0, 1).getTime();
        const endDate = new Date(currentYear, 11, 31).getTime();

        // 1. Boundary Top
        container.append(`<div class="boundary-year top">${currentYear}</div>`);

        // 2. Year Dots (Ticks along the line)
        const dotsContainer = $('<div class="timeline-dots-container"></div>');
        for (let y = currentYear; y >= startYear; y--) {
            dotsContainer.append(`
                <div class="year-dot">
                    <span class="year-tooltip">${y}</span>
                </div>
            `);
        }
        container.append(dotsContainer);

        // 3. Timeline Items
        combined.forEach(item => {
            const sideClass = item.type === 'education' ? 'left-side' : 'right-side';
            const startYearOnly = item.start_date.split('-')[2];
            const endDisplay = item.end_date === 'Present' ? 'Present' : item.end_date.split('-')[2];
            const dateDisplay = `${startYearOnly} - ${endDisplay}`;

            // Calculate vertical position based on start_date
            const itemTime = parseDate(item.start_date).getTime();
            const topPercentage = ((endDate - itemTime) / (endDate - startDate)) * 100;

            const card = $(`
                <div class="timeline-item ${sideClass}" style="top: ${topPercentage}%">
                    <div class="timeline-marker"></div>
                    <div class="timeline-card" data-image="${item.image}">
                        <span class="timeline-date">${dateDisplay}</span>
                        <h3>${item.title}</h3>
                        <div class="timeline-card-hover-content">
                            <div class="card-image" style="background-image: url('${item.image}')"></div>
                            <div class="timeline-info">
                                <p class="role">${item.role}</p>
                                <span class="click-hint">Click for details →</span>
                            </div>
                        </div>
                        <div class="item-detail-content">${item.detail}</div>
                    </div>
                </div>
            `);
            container.append(card);
        });

        // 4. Boundary Bottom
        container.append(`<div class="boundary-year bottom">${startYear}</div>`);
    }

    // Load data from data.js
    if (typeof portfolioData !== 'undefined') {
        if (portfolioData.blogs) {
            if ($('#featured-grid').length) renderBlogs(portfolioData.blogs.slice(-4), '#featured-grid');
            if ($('#blog-grid').length) renderBlogs(portfolioData.blogs, '#blog-grid');
        }

        if ($('#unified-timeline').length && portfolioData.work_experience && portfolioData.education) {
            renderUnifiedTimeline(portfolioData.work_experience, portfolioData.education, '#unified-timeline');
        }

        if ($('#souvenir-container').length && portfolioData.souvenirs) {
            renderSouvenirs(portfolioData.souvenirs, '#souvenir-container');
        }
    }

    // Observe sections
    document.querySelectorAll('section').forEach(section => {
        observer.observe(section);
    });

    // Force immediate reveal for sub-page titles to ensure they load on mobile
    if ($('body').hasClass('sub-page')) {
        $('.blog-post-container .section-title').addClass('reveal');
    }

    // Set current year in footer
    $('#current-year').text(new Date().getFullYear());

    // --- Camper Van: Follow Terrain Field Lines ---
    (function initCamperAnimation() {
        const terrainPath = document.getElementById('terrain-path');
        const camperGroup = document.getElementById('camper-group');
        if (!terrainPath || !camperGroup) return;

        // The camper's local wheel-axle center in SVG coordinates
        // Midpoint between front wheel (cx=542) and rear wheel (cx=518), at ground level (cy=390)
        const WHEEL_X = 530;
        const WHEEL_Y = 390;

        const totalLength = terrainPath.getTotalLength();

        // Start near the right of the path, moving left
        let currentLength = totalLength * 0.8;
        const SPEED = 0.1; // SVG units per frame
        let direction = -1; // -1 = leftward, +1 = rightward
        const BUFFER = 15;

        function getSlopeAngle(length) {
            const DELTA = 3;
            const l1 = Math.max(0, length - DELTA);
            const l2 = Math.min(totalLength, length + DELTA);
            const p1 = terrainPath.getPointAtLength(l1);
            const p2 = terrainPath.getPointAtLength(l2);
            return Math.atan2(p2.y - p1.y, p2.x - p1.x) * (180 / Math.PI);
        }

        function animateCamper() {
            currentLength += direction * SPEED;

            // Bounce at ends
            if (currentLength <= BUFFER) {
                currentLength = BUFFER;
                direction = 1;
            } else if (currentLength >= totalLength - BUFFER) {
                currentLength = totalLength - BUFFER;
                direction = -1;
            }

            const pt = terrainPath.getPointAtLength(currentLength);
            const angle = getSlopeAngle(currentLength);

            // When driving rightward (direction=1), flip horizontally around the wheel center
            const flip = direction === -1 ? `scale(-1,1) translate(${-2 * WHEEL_X},0)` : '';

            // Compose transform:
            // 1. Move wheel-center to terrain point and rotate to match slope
            // 2. Apply optional horizontal flip for direction
            camperGroup.setAttribute(
                'transform',
                `translate(${pt.x},${pt.y}) rotate(${angle}) translate(${-WHEEL_X},${-WHEEL_Y}) ${flip}`
            );

            requestAnimationFrame(animateCamper);
        }

        animateCamper();
    })();
});