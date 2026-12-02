// A rotating 3D starfield behind the header, centered on the title: the
// demoscene classic in the manner of Phenomena's Enigma. Stars fill a cube that
// wraps around as it drifts, the cube turns on all three axes, and it is seen in
// perspective. A looping script of moves sets the drift and the spin, each move
// easing into the next.
//
// Unlike the Amiga original, everything here is floating point and timed by the
// clock rather than by frames, and stars are drawn at subpixel positions, so
// they glide instead of stepping from pixel to pixel. Stars further back are
// fainter and smaller, and stars fade out near the cube's faces, so one that
// wraps to the far side vanishes and reappears rather than popping.
//
// Sixteen of the stars are the page's balloon sprite, white like the rest of
// the field, drawn by the same rules as the stars: small and faint at the back,
// larger as they come forward, and now and then sailing past the camera.
(() => {
    const header = document.querySelector('header');
    const title = header?.querySelector('h1');
    if (!header || !title) return;

    const STARS = 360;
    const HALF = 128; // the cube runs from -HALF to HALF on each axis
    const DISTANCE = 200; // from the eye to the cube's center
    const NEAR = 24; // stars closer to the eye than this are not drawn
    const EDGE = 28; // stars fade out within this distance of a face
    const EASE = 1.5; // seconds a move takes to blend into the next
    const FRAME_WIDTH = 352; // the field is framed for this width, then scaled

    // The moves, looped: how long each lasts in seconds, the drift in cube units
    // a second, and the spin in degrees a second about x, y and z.
    const MOVES = [
        { seconds: 8, drift: [60, 0, 0], spin: [0, 0, 0] },
        { seconds: 10, drift: [0, 0, -150], spin: [0, 0, 0] },
        { seconds: 10, drift: [0, 0, -150], spin: [0, 0, 30] },
        { seconds: 10, drift: [0, 0, -60], spin: [25, 40, 0] },
        { seconds: 10, drift: [40, 0, -40], spin: [0, 55, 15] },
        { seconds: 8, drift: [0, -70, -40], spin: [20, 0, 0] }
    ];
    const LOOP = MOVES.reduce((total, move) => total + move.seconds, 0);

    const stars = new Float32Array(STARS * 3);
    for (let i = 0; i < stars.length; i++) stars[i] = (Math.random() * 2 - 1) * HALF;

    // The first sixteen stars are balloons, in the stars' white.
    const BALLOONS = 16;
    const BALLOON_COLOR = '#fff';
    const BALLOON_HEIGHT = 6; // in field units at the cube's center depth
    const BALLOON_LARGEST = 2; // times the sprite's own size, however close one comes
    const BALLOON_DETAIL = 4; // the painted copy is kept at this many times the sprite

    // The sprite's shape filled with the balloons' color. The copy is enlarged
    // without smoothing, keeping the sprite's square pixels, so drawing it only
    // ever shrinks it.
    let balloon = null;
    const sprite = new Image();
    sprite.addEventListener('load', () => {
        const copy = document.createElement('canvas');
        copy.width = sprite.naturalWidth * BALLOON_DETAIL;
        copy.height = sprite.naturalHeight * BALLOON_DETAIL;
        const paint = copy.getContext('2d');
        paint.imageSmoothingEnabled = false;
        paint.drawImage(sprite, 0, 0, copy.width, copy.height);
        paint.globalCompositeOperation = 'source-in';
        paint.fillStyle = BALLOON_COLOR;
        paint.fillRect(0, 0, copy.width, copy.height);
        balloon = copy;
        if (!running) draw();
    });
    sprite.src = 'balloon.png';

    const canvas = document.createElement('canvas');
    canvas.className = 'starfield';
    canvas.setAttribute('aria-hidden', 'true');
    header.classList.add('starfield-host');
    header.prepend(canvas);
    const context = canvas.getContext('2d');

    let width = 0;
    let height = 0;
    let centerX = 0;
    let centerY = 0;
    let unit = 1;

    function measure() {
        const ratio = window.devicePixelRatio || 1;
        width = header.clientWidth;
        height = header.clientHeight;
        canvas.width = Math.round(width * ratio);
        canvas.height = Math.round(height * ratio);
        context.setTransform(ratio, 0, 0, ratio, 0, 0);

        const box = header.getBoundingClientRect();
        const logo = title.getBoundingClientRect();
        centerX = logo.left + logo.width / 2 - box.left;
        centerY = logo.top + logo.height / 2 - box.top;
        unit = Math.max(width, 640) / FRAME_WIDTH;
    }

    const smoothstep = (value) => {
        const t = Math.min(Math.max(value, 0), 1);
        return t * t * (3 - 2 * t);
    };

    // The drift and spin at a point in the loop: the current move, eased in
    // from the one before it, which for the first move is the last.
    const drift = [0, 0, 0];
    const spin = [0, 0, 0];
    function motionAt(time) {
        let local = time % LOOP;
        let index = 0;
        while (local >= MOVES[index].seconds) {
            local -= MOVES[index].seconds;
            index++;
        }
        const move = MOVES[index];
        const previous = MOVES[(index + MOVES.length - 1) % MOVES.length];
        const blend = smoothstep(local / EASE);
        for (let axis = 0; axis < 3; axis++) {
            drift[axis] = previous.drift[axis] + (move.drift[axis] - previous.drift[axis]) * blend;
            spin[axis] = previous.spin[axis] + (move.spin[axis] - previous.spin[axis]) * blend;
        }
    }

    // Where the loop is, how far the cube has drifted, and how far it has
    // turned. Drift is kept within one cube, since positions wrap anyway.
    let elapsed = 0;
    const offset = [0, 0, 0];
    const angle = [0, 0, 0];

    function advance(seconds) {
        motionAt(elapsed);
        elapsed = (elapsed + seconds) % LOOP;
        for (let axis = 0; axis < 3; axis++) {
            offset[axis] = (offset[axis] + drift[axis] * seconds) % (HALF * 2);
            angle[axis] = (angle[axis] + (spin[axis] * Math.PI / 180) * seconds) % (Math.PI * 2);
        }
    }

    const wrap = (value) => ((((value + HALF) % (HALF * 2)) + HALF * 2) % (HALF * 2)) - HALF;

    function draw() {
        // The turn as one matrix: about x, then y, then z.
        const [ax, ay, az] = angle;
        const cx = Math.cos(ax), sx = Math.sin(ax);
        const cy = Math.cos(ay), sy = Math.sin(ay);
        const cz = Math.cos(az), sz = Math.sin(az);
        const m0 = cz * cy, m1 = cz * sy * sx - sz * cx, m2 = cz * sy * cx + sz * sx;
        const m3 = sz * cy, m4 = sz * sy * sx + cz * cx, m5 = sz * sy * cx - cz * sx;
        const m6 = -sy, m7 = cy * sx, m8 = cy * cx;

        context.clearRect(0, 0, width, height);
        context.fillStyle = '#fff';
        const balloonsAt = [];
        for (let i = 0; i < stars.length; i += 3) {
            const x = wrap(stars[i] + offset[0]);
            const y = wrap(stars[i + 1] + offset[1]);
            const z = wrap(stars[i + 2] + offset[2]);
            const edge = smoothstep((HALF - Math.max(Math.abs(x), Math.abs(y), Math.abs(z))) / EDGE);
            if (edge <= 0) continue;

            const depth = m6 * x + m7 * y + m8 * z + DISTANCE;
            if (depth < NEAR) continue;
            const scale = (DISTANCE / depth) * unit;
            const screenX = centerX + (m0 * x + m1 * y + m2 * z) * scale;
            const screenY = centerY + (m3 * x + m4 * y + m5 * z) * scale;
            if (screenX < -4 || screenY < -4 || screenX > width + 4 || screenY > height + 4) continue;

            // 1 at the depth of the cube's front face and nearer, 0 at its back
            // face and further: the stars further back fade toward nothing.
            const nearness = Math.min(Math.max((DISTANCE + HALF - depth) / (HALF * 2), 0), 1);
            const alpha = edge * nearness ** 1.4;
            if (i < BALLOONS * 3) {
                balloonsAt.push({ x: screenX, y: screenY, scale, alpha });
                continue;
            }
            const size = 1 + nearness * 2.25;
            context.globalAlpha = alpha;
            context.fillRect(screenX - size / 2, screenY - size / 2, size, size);
        }

        // Balloons go last, over the stars, the furthest first so nearer ones
        // pass in front. They are smoothed, so they glide and shrink without
        // shimmering.
        if (balloon) {
            balloonsAt.sort((a, b) => a.scale - b.scale);
            context.imageSmoothingQuality = 'high';
            for (const at of balloonsAt) {
                const drawnHeight = Math.min(BALLOON_HEIGHT * at.scale, sprite.naturalHeight * BALLOON_LARGEST);
                const drawnWidth = drawnHeight * (sprite.naturalWidth / sprite.naturalHeight);
                context.globalAlpha = at.alpha;
                context.drawImage(balloon, at.x - drawnWidth / 2, at.y - drawnHeight / 2, drawnWidth, drawnHeight);
            }
        }
        context.globalAlpha = 1;
    }

    // Runs only while the header is on screen and motion is welcome; readers
    // who ask for less motion get the field standing still.
    const stillness = window.matchMedia('(prefers-reduced-motion: reduce)');
    let visible = true;
    let running = false;
    let last = 0;

    function frame(now) {
        if (!visible || stillness.matches) {
            running = false;
            return;
        }
        // A long gap, such as a tab in the background, resumes rather than jumps.
        advance(Math.min((now - last) / 1000, 0.1));
        last = now;
        draw();
        requestAnimationFrame(frame);
    }

    function start() {
        if (running || !visible || stillness.matches) return;
        running = true;
        last = performance.now();
        requestAnimationFrame(frame);
    }

    new ResizeObserver(() => {
        measure();
        draw();
    }).observe(header);
    new IntersectionObserver((entries) => {
        visible = entries[0].isIntersecting;
        start();
    }).observe(header);
    stillness.addEventListener('change', start);

    measure();
    draw();
    start();
})();
