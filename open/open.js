// Links into the app from places that only accept https links. Substack, for
// one, turns c64ge://open?id=1 into http://c64ge://open?id=1, so posts link
// here instead and this page hands over the c64ge:// link:
//
//   /open/?c64gfx=<number>    a C64GFX artwork, rendered here with <crt-monitor>
//   /open/?csdb=<number>      a CSDb release, previewed through C64GFX
//   /open/?layered=<folder>   a layered image; the nine the homepage features
//                             are drawn from C64GFX, the app opens any of them
//
// All are checked the way the app checks them, so the page only ever builds a
// c64ge:// link the app would accept, and never one carrying an address.
// Opening the app is always the reader's click: Safari answers a c64ge:// link
// with an error alert when the app is not installed, which is most readers.
//
// The page shows the artwork with rendering controls and a link into the app.

// The <crt-monitor> element. deploy.sh builds it from the crt-monitor checkout and
// replaces "local" with the deployed copy's version and commit.
const COMPONENT_URL = new URL("../crt-monitor.js?v=1.0.0-102d2cc", import.meta.url);

// C64GFX's image server answers other sites (Access-Control-Allow-Origin: *),
// and names a laced pair's phases <id>-lace1.png and <id>-lace2.png beside
// <id>.png.
const C64GFX_IMAGES = "https://d2certfx9n6wgt.cloudfront.net/artwork/";
const C64GFX_PAGES = "https://c64gfx.com/image/";
const c64GFXPage = id => `${C64GFX_PAGES}${id}.html`;

// C64GFX's catalogue as static JSON, open to other sites, its metadata CC0:
// https://c64gfx.com/api.html. Releases are sharded by id. The index names the
// shards and each one's id range, and is the stable entry point; the shard
// filenames are not.
const C64GFX_API = "https://c64gfx.com/api/";

// The fallback lookup maps CSDb release ids to C64GFX artwork ids, which can
// differ. Built from the public API on every deploy, grouped by release / 1000.
const CSDB_LOOKUP = new URL("../csdb/", import.meta.url);
const csdbPage = id => `https://csdb.dk/release/?id=${id}`;

// The image server's CDN caches each file without regard to the requesting
// origin. c64gfx.com shows artwork with plain <img> tags, the storage behind
// the CDN leaves CORS headers out of those answers, and the CDN then serves
// that header-less copy to every later request, so a browser refuses to hand
// this page the pixels of any artwork recently viewed there. Spelling the dot
// as %2E reaches the same file under a cache entry of its own, which only this
// page's CORS requests ever fill, so it always carries the header. The plain
// name stays as a second attempt in case the CDN ever stops decoding it.
function c64GFXImageURLs(name) {
    return [`${C64GFX_IMAGES}${name}%2Epng`, `${C64GFX_IMAGES}${name}.png`];
}

// The layered images the homepage features, newest first, kept by hand to
// match its cards. Each is drawn from its C64GFX artwork, `c64gfx`, the same
// picture flattened, while the Explore button opens the layered folder itself.
// The pairing lives here rather than in the link, so a link can't show one
// picture and open another. Previews are committed as artwork/<id>-preview.jpg,
// copied from the collection, 1x and aspect corrected, and stand in when
// C64GFX can't be drawn. An image C64GFX hasn't cataloged yet, or has only in
// part, has no `c64gfx` and is drawn from artwork/<id>.png instead, the layers
// flattened at 1x by tools/flatten-layered-image.py, until an id is added.
// `csdb` is the release the manifest names, which the caption's title links
// to. A folder not listed here still gets the app link.
const ARTWORK_URL = new URL("../artwork/", import.meta.url);
const LAYERED_IMAGES = [
    // The demo pans down this picture, and C64GFX has only its top screen, as
    // 9979958, without the sleigh or the village.
    {id: "commodore-christmas-demo-2026-village", csdb: 266788,
        name: "Commodore Christmas Demo 2026 (moonlit village)", author: "Talent", released: 2026,
        preview: {width: 300, height: 408}},
    // Not on C64GFX yet: CSDb release 266353 has no artwork there.
    {id: "tiger", csdb: 266353, name: "MUCSU-FLI-SUPER Tiger", author: "Algorithm", released: 2026,
        preview: {width: 263, height: 184}},
    {id: "fantasy", csdb: 266353, name: "MUCSU-FLI-SUPER Fantasy", author: "Algorithm", released: 2026,
        preview: {width: 263, height: 184}},
    {id: "electrified", c64gfx: 266297, csdb: 266297, name: "Electrified", author: "The Sarge", released: 2026,
        preview: {width: 360, height: 272}},
    {id: "harbinger", c64gfx: 266302, csdb: 266302, name: "Harbinger", author: "Sulevi", released: 2026,
        preview: {width: 360, height: 272}},
    {id: "tee-sixty-fore", c64gfx: 266281, csdb: 266281, name: "Tee Sixty Fore!", author: "Mikael", released: 2026,
        preview: {width: 360, height: 272}},
    // C64GFX names the Viva Las Vegas scenes Magic Hands, Casino Crew and Magician.
    {id: "viva-las-vegas-crystal-ball", c64gfx: 9981442, csdb: 264488, name: "Viva Las Vegas (crystal ball)",
        author: "Talent", released: 2026, preview: {width: 383, height: 293}},
    {id: "viva-las-vegas-title", c64gfx: 9981447, csdb: 264488, name: "Viva Las Vegas (title)",
        author: "Talent", released: 2026, preview: {width: 383, height: 293}},
    {id: "viva-las-vegas-zoltar", c64gfx: 9981443, csdb: 264488, name: "Viva Las Vegas (Zoltar)",
        author: "Talent", released: 2026, preview: {width: 383, height: 293}}
];

function layeredImage(id) {
    return LAYERED_IMAGES.find(image => image.id === id) ?? null;
}

function layeredPreview(id) {
    return new URL(`${id}-preview.jpg`, ARTWORK_URL);
}

function layeredArtwork(id) {
    return new URL(`${id}.png`, ARTWORK_URL);
}

const element = id => document.getElementById(id);

// The artwork is shown at exactly 2x when it fits the window, and never
// larger. When 2x is too big, the 2x picture is scaled down to fit the
// window's width and height. Only the artwork has to fit: the caption and
// buttons may sit below the fold.
const SCALE = 2;
const BOTTOM_GAP = 24;
const SMALLEST_HEIGHT = 200;

// Most C64GFX artwork is 384x272, the size assumed until the first frame
// shows the real one, so the first render is usually at the right scale.
const LIKELY_SIZE = {width: 384, height: 272};

// VICE's size at a scale, with the component's default aspect correction.
function displaySize(source, scale) {
    return {width: Math.round(source.width * scale * 15 / 16), height: source.height * scale};
}

function room() {
    const screen = element("open-screen");
    const top = screen.getBoundingClientRect().top + scrollY;
    return {width: screen.clientWidth, height: Math.max(innerHeight - top - BOTTOM_GAP, SMALLEST_HEIGHT)};
}

// The scale to draw at, and the width to show the result at.
function fit(sizeAt) {
    const space = room();
    const size = sizeAt(SCALE);
    const shrink = Math.min(1, space.width / size.width, space.height / size.height);
    return {scale: SCALE, width: Math.floor(size.width * shrink)};
}

// Sizes whatever artwork is on screen; replaced when the artwork changes, and
// run again whenever the window changes.
let refit = () => {};
addEventListener("resize", () => requestAnimationFrame(() => refit()));

// A black screen at the size the artwork will most likely take, shown from
// the start until the artwork's first frame, with the caption's space kept
// too, so nothing on the page moves as things arrive.
let placeholder = null;

function sizePlaceholder() {
    if (!placeholder) return;
    const {scale, width} = fit(scale => displaySize(LIKELY_SIZE, scale));
    const size = displaySize(LIKELY_SIZE, scale);
    placeholder.style.width = `${width}px`;
    placeholder.style.aspectRatio = `${size.width} / ${size.height}`;
}

// The page arrives with the placeholder in place; this sizes it.
function reserveSpace(originalLabel = "Original") {
    element("open-original-label").textContent = originalLabel;
    element("open-views").hidden = false;
    const screen = element("open-screen");
    screen.hidden = false;
    placeholder = screen.querySelector(".open-placeholder");
    sizePlaceholder();
    refit = sizePlaceholder;
    element("open-caption").hidden = false;
}

function removePlaceholder() {
    placeholder?.remove();
    placeholder = null;
}

// Gives back the space kept for a caption that never came.
function releaseCaption() {
    if (!element("open-caption-title").textContent) element("open-caption").hidden = true;
}

function readLink(search) {
    const params = new URLSearchParams(search);
    const sources = ["layered", "c64gfx", "csdb"].filter(key => params.has(key));
    if (sources.length !== 1 || params.getAll(sources[0]).length !== 1) return {kind: "invalid"};
    const folder = params.get("layered");
    if (folder !== null) {
        // The collection's folder rule, as the app enforces it.
        const valid = folder.length <= 100 && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(folder);
        return valid ? {kind: "layered", id: folder} : {kind: "invalid"};
    }
    const kind = sources[0];
    const id = params.get(kind);
    // A positive whole number, as the app requires.
    return /^[1-9][0-9]{0,17}$/.test(id) ? {kind, id} : {kind: "invalid"};
}

function isMac() {
    const platform = navigator.userAgentData?.platform ?? navigator.platform ?? "";
    // iPadOS Safari presents itself as a Mac; touch support tells them apart.
    return /mac/i.test(platform) && navigator.maxTouchPoints < 2;
}

function timeout(milliseconds) {
    return typeof AbortSignal.timeout === "function" ? AbortSignal.timeout(milliseconds) : undefined;
}

function link(label, href) {
    const anchor = document.createElement("a");
    anchor.href = href;
    anchor.textContent = label;
    if (new URL(href, location.href).origin !== location.origin) {
        anchor.target = "_blank";
        anchor.rel = "noopener noreferrer";
    }
    return anchor;
}

// The app is Mac-only, so anywhere else its link would do nothing and the
// homepage link is all the page offers.
function offerApp(appURL) {
    if (!isMac()) return;
    const button = element("open-app");
    button.href = appURL;
    button.hidden = false;
}

// A layered image's folder in the collection, where its layers and manifest
// can be read on any platform.
function layeredFolderURL(id) {
    return `https://github.com/angelday/c64-layered-images/tree/main/images/${id}`;
}

function offerGitHub(url) {
    const button = element("open-github");
    button.href = url;
    button.hidden = false;
}

function showMessage(...content) {
    removePlaceholder();
    element("open-views").hidden = true;
    element("open-screen").hidden = true;
    releaseCaption();
    const message = element("open-message");
    message.replaceChildren(...content);
    message.hidden = false;
}

function showInvalidLink() {
    showMessage("This link doesn’t name an artwork.");
}

// The ways to load an artwork, in order: each is one URL, or two for a laced
// pair. Both phases exist only for a laced pair. A missing phase answers 403,
// which the browser console logs as a failed request; that is the expected
// answer for every artwork that is not laced.
//
// The probe is a GET, not a HEAD: the storage's CORS rule allows GET only, so
// HEAD answers can lack the CORS header and the browser then refuses them,
// which made every laced pair look single. The phases are a few kilobytes,
// and the browser's cache hands them to <crt-monitor> without a second
// download.
async function c64GFXSources(id) {
    const single = c64GFXImageURLs(id).map(url => [url]);
    const [first, second] = [1, 2].map(phase => c64GFXImageURLs(`${id}-lace${phase}`));
    try {
        const probes = [first[0], second[0]].map(url => fetch(url, {signal: timeout(8000)}));
        const responses = await Promise.all(probes);
        if (responses.every(response => response.ok)) {
            return {laced: true, attempts: [[first[0], second[0]], [first[1], second[1]]]};
        }
    } catch {
        // Treated as not laced; the single image still gets its attempts.
    }
    return {laced: false, attempts: single};
}

function applySource(picture, urls) {
    if (urls.length === 2) {
        picture.setAttribute("src-a", urls[0]);
        picture.setAttribute("src-b", urls[1]);
    } else {
        picture.setAttribute("src", urls[0]);
    }
}

function c64GFXFailure(id, error) {
    const code = error?.domain === "component" ? error.code : null;
    if (code === "httpError") {
        showMessage("C64GFX has no image under this number.");
        return;
    }
    const reason = code === "sourceLoadFailed"
        ? "C64GFX’s image server didn’t let this page load the artwork. "
        : "The artwork couldn’t be shown in this browser. ";
    showMessage(reason, link("See it on C64GFX", c64GFXPage(id)), ".");
}

async function loadComponent() {
    try {
        await import(COMPONENT_URL.href);
        return true;
    } catch {
        return false;
    }
}

// The drawn frame's size in CSS pixels, which is what the page sizes. On a
// high-density display VICE draws its canvas in device pixels, twice the size
// on a Retina display, so the canvas can't be used; frameSize reports the frame
// at one pixel per CSS pixel, whatever scale the component chose to draw at.
// It is read after every slider step, so it must not be readback(), which
// copies the frame's pixels and, for VICE on a Retina display, renders them
// again at one pixel per CSS pixel.
function frameSize(picture, canvas) {
    const size = picture.frameSize;
    return size ? {width: size.width, height: size.height} : {width: canvas.width, height: canvas.height};
}

// Draws artwork with <crt-monitor> in its CRT display mode at 2x, the largest
// this page shows it. Each of
// `attempts` is one URL, or two for a laced pair; when one fails to load, the
// next is tried. Resolves to {shown: true} once the artwork is on screen, or
// {shown: false, error} when no attempt worked.
//
// Everything here is C64 art, so the component is told so rather than left to
// recognize it by its colors: it would draw a picture it doesn't recognize
// with CRT-Geom Deluxe at square pixels. A few C64GFX pictures have more than
// sixteen colors and can't be mapped to the C64's. Those are drawn in their
// own colors, still by VICE and at the C64's pixel aspect.
function showPicture({attempts, originalURLs, laced, alt}) {
    return new Promise(resolve => {
        const picture = document.createElement("crt-monitor");
        picture.setAttribute("alt", alt);
        picture.setAttribute("inspector", "");
        picture.setAttribute("renderer", "vice");
        picture.setAttribute("input", "c64");
        picture.setAttribute("pixel-aspect", "c64");
        picture.hidden = true;
        // Laced playback alternates two frames 25 times a second. Readers who
        // ask for less motion get the still picture the pair combines into.
        const reducedMotion = laced && matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (reducedMotion) {
            picture.setAttribute("mode", "pixels");
        }
        let attempt = 0;
        applySource(picture, attempts[attempt]);

        const original = document.createElement("img");
        original.slot = "original";
        original.alt = alt;
        // Keep the encoded image URL's CDN cache populated by CORS requests.
        original.crossOrigin = "anonymous";
        const views = element("open-views");
        const originalOption = views.querySelector('input[value="original"]');
        originalOption.title = "Loading original image…";
        let originalAttempt = 0;
        original.addEventListener("load", () => {
            originalOption.disabled = false;
            originalOption.title = "";
            refit();
        });
        original.addEventListener("error", () => {
            if (++originalAttempt < originalURLs.length) original.src = originalURLs[originalAttempt];
            else originalOption.title = "Original image unavailable";
        });
        original.src = originalURLs[originalAttempt];

        // Fit the component's rendered frame. Original keeps the source's square pixels.
        let renderedSize = null;
        let showsOriginal = false;
        const viewSize = scale => showsOriginal
            ? {width: original.naturalWidth * scale, height: original.naturalHeight * scale}
            : renderedSize ?? displaySize(LIKELY_SIZE, scale);
        const size = () => fit(viewSize);
        refit = () => {
            if (!renderedSize) {
                sizePlaceholder();
                return;
            }
            const {scale, width} = size();
            if (picture.getAttribute("output") !== `${scale}x`) picture.setAttribute("output", `${scale}x`);
            picture.style.width = `${width}px`;
        };
        views.addEventListener("change", event => {
            const view = event.target.value;
            if (!["original", "vice"].includes(view)) return;
            showsOriginal = view === "original";
            picture.toggleAttribute("original-view", showsOriginal);
            if (showsOriginal) picture.pause();
            else picture.play();
            refit();
        });
        picture.addEventListener("render", event => {
            const {canvas, reason} = event.detail;
            if (reason === "phase") return;
            renderedSize = frameSize(picture, canvas);
            removePlaceholder();
            picture.hidden = false;
            refit();
        });

        let settled = false;
        const settle = result => {
            if (settled) return;
            settled = true;
            resolve(result);
        };
        picture.addEventListener("ready", () => {
            views.disabled = false;
            creditVICE();
            settle({shown: true});
        });
        picture.addEventListener("error", event => {
            const error = event.detail.error;
            // Some pairs don't reveal which phase holds the even columns; the
            // app then asks the reader, and phase A is its first answer.
            if (error?.domain === "component" && error.code === "inconclusivePhaseAlignment"
                && picture.evenColumnPhase === "auto") {
                picture.evenColumnPhase = "phaseA";
                return;
            }
            if (settled || picture.state.status !== "error") return;
            // A laced pair is always C64 art, so only a single picture can
            // keep its own colors.
            if (error?.domain === "preparation" && !laced && picture.getAttribute("input") === "c64"
                && ["tooManyColors", "partiallyTransparentPixel"].includes(error.code)) {
                picture.setAttribute("input", "rgb");
                return;
            }
            const loadFailed = error?.domain === "component"
                && (error.code === "sourceLoadFailed" || error.code === "httpError");
            if (loadFailed && attempt + 1 < attempts.length) {
                attempt += 1;
                applySource(picture, attempts[attempt]);
                return;
            }
            console.warn("The artwork could not be displayed.", error);
            settle({shown: false, error});
        });
        // Keep the placeholder visible until the component draws its first frame.
        const screen = element("open-screen");
        screen.hidden = false;
        picture.setAttribute("output", `${size().scale}x`);
        picture.append(original);
        screen.append(picture);
    });
}

async function fetchJSON(url) {
    try {
        const response = await fetch(url, {signal: timeout(8000)});
        return response.ok ? await response.json() : null;
    } catch {
        return null;
    }
}

// One record costs the index and the shard holding it, a few dozen kilobytes
// compressed. Resolves to null when the catalogue has no such id.
async function c64GFXRecord(id) {
    const number = Number(id);
    const index = await fetchJSON(new URL("index.json", C64GFX_API));
    const ranges = Array.isArray(index?.shardIds) ? index.shardIds : [];
    const position = ranges.findIndex(range => number >= range?.first && number <= range?.last);
    const shard = Array.isArray(index?.shards) ? index.shards[position] : undefined;
    // A plain filename only, so the index can't send the page anywhere else.
    if (typeof shard !== "string" || !/^[\w.-]+\.json$/.test(shard)) return null;
    const releases = await fetchJSON(new URL(shard, C64GFX_API));
    return Array.isArray(releases) ? releases.find(release => release?.id === number) ?? null : null;
}

function names(list) {
    return list.length > 1 ? `${list.slice(0, -1).join(", ")} and ${list.at(-1)}` : list[0] ?? "";
}

// The title, then who made it and when, under the artwork. The title links to
// the artwork's release on CSDb when the page knows it.
function showCaption(title, artists, year, csdbId = null) {
    const titleElement = element("open-caption-title");
    if (csdbId) titleElement.replaceChildren(link(title, csdbPage(csdbId)));
    else titleElement.textContent = title;
    const byline = [names(artists), year].filter(Boolean).join(", ");
    const bylineElement = element("open-caption-byline");
    bylineElement.textContent = byline;
    bylineElement.hidden = !byline;
    element("open-caption").hidden = false;
}

function text(value) {
    return typeof value === "string" && value.trim() ? value.trim() : null;
}

// The artwork's label for screen readers, once the catalogue names it. The
// record can arrive before or after the picture exists, so both look here.
let c64GFXCredit = null;

async function showC64GFXCaption(id, suppliedRecord = null, csdbId = null) {
    const record = suppliedRecord ?? await c64GFXRecord(id);
    const title = text(record?.displayTitle) ?? text(record?.title);
    if (!title) return;
    const artists = Array.isArray(record.artists) ? record.artists.map(text).filter(Boolean) : [];
    const year = Number.isInteger(record.year) ? record.year : null;
    // A CSDb link names its release; otherwise C64GFX's record may.
    const release = csdbId ?? (Number.isSafeInteger(record.csdbId) && record.csdbId > 0 ? record.csdbId : null);
    const credit = artists.length ? `${title} by ${names(artists)}` : title;
    c64GFXCredit = credit;
    document.title = `${credit} — C64 Graphics Explorer`;
    const screen = element("open-screen");
    const picture = screen.querySelector("crt-monitor");
    picture?.querySelector('img[slot="original"]')?.setAttribute("alt", credit);
    picture?.setAttribute("alt", credit);
    showCaption(title, artists, year, release);
    creditC64GFX(id);
}

// The rights notice goes on to credit C64GFX for the artwork's details and
// VICE for the CRT emulation, each only where it applies. C64GFX's links back
// to the artwork's own page, added once the artwork or its record has arrived,
// so a number C64GFX doesn't have never links to a page that isn't there.
function creditC64GFX(id) {
    const credit = element("open-credit");
    credit.replaceChildren("Details courtesy of ", link("C64GFX", c64GFXPage(id)), ".");
    credit.hidden = false;
}

// Whenever the component has drawn the artwork, whatever its source.
function creditVICE() {
    element("open-vice-credit").hidden = false;
}

// `layered` is a featured layered image this artwork shows: the button then
// opens its folder, and the caption is the collection's.
async function showC64GFX(id, {record = null, csdbId = null, layered = null} = {}) {
    document.title = `C64GFX No. ${id} — C64 Graphics Explorer`;
    offerApp(layered ? `c64ge://layered?id=${layered.id}`
        : csdbId ? `c64ge://csdb?id=${csdbId}` : `c64ge://open?id=${id}`);
    reserveSpace(csdbId ? "Original CSDb" : "Original C64GFX");
    // The caption arrives on its own time and never holds up the artwork.
    showC64GFXCaption(id, layered ? layeredRecord(layered) : record, csdbId);
    // A layered image still has its own preview, which needs neither.
    const failed = error => layered ? showLayeredPreview(layered) : c64GFXFailure(id, error);
    if (!(await loadComponent())) {
        failed(null);
        return;
    }
    const {laced, attempts} = await c64GFXSources(id);
    const result = await showPicture({attempts, originalURLs: c64GFXImageURLs(id), laced,
        alt: c64GFXCredit ?? `C64GFX artwork No. ${id}`});
    if (result.shown) creditC64GFX(id);
    else failed(result.error);
}

async function showCSDB(id) {
    document.title = `CSDb release No. ${id} — C64 Graphics Explorer`;
    offerApp(`c64ge://csdb?id=${id}`);
    reserveSpace("Original CSDb");

    // Most graphics releases have their main picture under the same number.
    // Read the live record first so new releases need no website redeploy.
    // Membership is explicit: equal numbers alone do not establish a match.
    const primary = await c64GFXRecord(id);
    if (primary?.csdbId === Number(id)) {
        await showC64GFX(id, {record: primary, csdbId: id});
        return;
    }

    const bucket = id.length > 3 ? id.slice(0, -3) : "0";
    const lookup = await fetchJSON(new URL(`${bucket}.json`, CSDB_LOOKUP));
    const entries = lookup?.[id];
    const records = Array.isArray(entries) ? entries.filter(record =>
        record?.csdbId === Number(id) && Number.isSafeInteger(record.id) && record.id > 0) : [];
    const record = records.find(record => String(record.id) === id) ?? (records.length === 1 ? records[0] : null);
    if (record) {
        await showC64GFX(String(record.id), {record, csdbId: id});
    } else if (records.length > 1) {
        const choices = records.flatMap((record, index) => [
            index ? " · " : "",
            link(text(record.title) ?? `Picture ${index + 1}`, `?c64gfx=${record.id}`)
        ]);
        showMessage("Choose a picture from this release: ", ...choices, ". ", link("View on CSDb", csdbPage(id)), ".");
    } else {
        showMessage("A preview isn't available for this release. ", link("View on CSDb", csdbPage(id)), ".");
    }
}

// A layered image's caption, in the shape of a C64GFX record.
function layeredRecord(image) {
    return {title: image.name, artists: [image.author], year: image.released, csdbId: image.csdb};
}

// The committed preview, for a layered image C64GFX can't draw here.
function showLayeredPreview(image) {
    element("open-views").hidden = true;
    // Previews are 1x and aspect corrected, so a scale multiplies them
    // straight to the size <crt-monitor> would draw the artwork at.
    const img = document.createElement("img");
    img.src = layeredPreview(image.id).href;
    img.width = image.preview.width;
    img.height = image.preview.height;
    img.alt = `${image.name} by ${image.author}`;
    placeholder = null;
    const screen = element("open-screen");
    screen.replaceChildren(img);
    screen.hidden = false;
    refit = () => {
        const {width} = fit(scale => ({width: image.preview.width * scale, height: image.preview.height * scale}));
        img.style.width = `${width}px`;
    };

    document.title = `${image.name} — C64 Graphics Explorer`;
    showCaption(image.name, [image.author], image.released, image.csdb);
    // This picture didn't come from C64GFX, and the component didn't draw it.
    element("open-credit").hidden = true;
    element("open-vice-credit").hidden = true;
    refit();
}

// A featured layered image C64GFX hasn't cataloged, drawn from its flattened
// PNG exactly as a C64GFX artwork is, with the same views. The committed
// preview stands in if it can't be.
async function showLayeredArtwork(image) {
    const credit = `${image.name} by ${image.author}`;
    document.title = `${credit} — C64 Graphics Explorer`;
    offerApp(`c64ge://layered?id=${image.id}`);
    reserveSpace();
    showCaption(image.name, [image.author], image.released, image.csdb);
    if (!(await loadComponent())) {
        showLayeredPreview(image);
        return;
    }
    const url = layeredArtwork(image.id).href;
    const result = await showPicture({attempts: [[url]], originalURLs: [url], laced: false, alt: credit});
    if (!result.shown) showLayeredPreview(image);
}

function showLayered(id) {
    offerGitHub(layeredFolderURL(id));
    const image = layeredImage(id);
    if (image?.c64gfx) {
        showC64GFX(String(image.c64gfx), {layered: image});
        return;
    }
    if (image) {
        showLayeredArtwork(image);
        return;
    }

    // Only the featured images are shown here, but the app opens any folder
    // in the collection.
    offerApp(`c64ge://layered?id=${id}`);
    reserveSpace();
    removePlaceholder();
    for (const name of ["open-views", "open-screen", "open-caption"]) element(name).hidden = true;
}

const request = readLink(location.search);
if (request.kind === "c64gfx") {
    showC64GFX(request.id);
} else if (request.kind === "csdb") {
    showCSDB(request.id);
} else if (request.kind === "layered") {
    showLayered(request.id);
} else {
    showInvalidLink();
}
