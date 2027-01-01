import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, TONES, FONT_MONO, drawArrowSegment } from "../site/atelier_svg.js";

const title = "710. Random Pick with Blacklist";
const roll = n => Math.floor(Math.random() * n);

function numbers(value) {
    if (Array.isArray(value)) return value;
    const raw = value.trim();
    return JSON.parse(raw.startsWith("[") ? raw : "[" + raw + "]");
}

function playback(snapshot) {
    const steps = [];
    let truncated = false;
    return function show(phase, note, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 100) {
            truncated = true;
            return;
        }
        const state = snapshot();
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const mid = width / 2;
                const svg = createAtelierCanvas(width, 440, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 66, width - 32, 294);
                const pill = (x, y, w, value, tone = "neutral", h = 34) =>
                    drawPill(svg, x, y, w, h, String(value), {
                        ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 15 : 17
                    });
                draw({ svg, width, mid, pill }, state);
                pill(mid, 400, width - 32, note, done ? "emerald" : "teal", 44);
                host.appendChild(svg);
                if (width === 420) queueMicrotask(() => {
                    if (host.parentElement) host.parentElement.style.minWidth = "0";
                });
            }
        }] };
        if (done) {
            Object.assign(step, { result, computationComplete: true });
            if (truncated) step.playbackTruncated = true;
        }
        steps.push(step);
        return steps;
    };
}

function draw({ svg, width, mid, pill }, { m, n, cells, r, recent }) {
    pill(mid, 101, 350, "Draw 0 … " + (m - 1) + "   ·   m = " + m, "indigo");
    const pitch = Math.min(124, (width - 54) / cells.length);
    cells.forEach(([key, value], i) => {
        const x = mid + (i - (cells.length - 1) / 2) * pitch;
        const active = r === key;
        const tone = active ? "brass" : value === -1 ? "crimson" : value !== key ? "teal" : "neutral";
        pill(x, 160, pitch - 5, key, tone, 40);
        drawArrowSegment(svg, [x, 187], [x, 225], TONES[tone].border);
        pill(x, 252, pitch - 5, value === -1 ? "×" : value, tone, 40);
    });
    pill(mid, 319, 350, recent.length ? "Picks  " + recent.join(" · ") : "High cursor  n = " + n, "teal");
}

function trace({ n, blacklist, ops }) {
    blacklist = numbers(blacklist);
    const mp = new Map(), result = [];
    for (const b of blacklist) mp.set(b, -1);
    const m = n - mp.size;
    if (!Number.isInteger(n) || m <= 0 || mp.size !== blacklist.length ||
        blacklist.some(b => !Number.isInteger(b) || b < 0 || b >= n))
        throw Error("Use distinct blocked values and leave at least one choice.");
    const lookup = key => mp.has(key) ? mp.get(key) : key;
    let r = -1;
    const show = playback(() => {
        const count = Math.min(m, 5);
        const start = Math.max(0, Math.min(m - count, r - 2));
        const cells = Array.from({ length: count }, (_, i) => [start + i, lookup(start + i)]);
        return { m, n, cells, r, recent: result.slice(-3) };
    });
    show("MARK", "Mark blocked values with −1. Draw from m slots.");
    for (const b of blacklist) {
        if (b >= m) continue;
        r = b;
        while (mp.has(n - 1)) {
            show("SKIP", "Skip blocked high value " + (n - 1));
            --n;
        }
        mp.set(b, --n);
        show("REMAP", "mp[" + b + "] = " + n);
    }
    for (const op of ops.split(";").map(s => s.trim()).filter(Boolean)) {
        if (!/^pick\(\s*\)$/.test(op)) throw Error("Use pick().");
        r = roll(m);
        result.push(lookup(r));
        show("PICK", "Draw " + r + " → return " + result.at(-1));
    }
    return show("COMPLETE", result.length + " picks from " + m + " allowed values.", result);
}

export default {
    id: 710, title, stageOnly: true,
    subtitle: "Remap blocked draws to unused high values. Each pick uses one random draw.",
    fields: [
        {"key":"n","type":"number","label":"Range size n","placeholder":"7"},
        {"key":"blacklist","type":"array","label":"Blocked integers","placeholder":"2,3,5"},
        {"key":"ops","type":"text","label":"Operations separated by semicolons","placeholder":"pick(); pick(); pick(); pick()"}
    ],
    presets: [
        {"name":"Skip high blocks","input":{"n":7,"blacklist":[2,3,5],"ops":"pick(); pick(); pick(); pick()"}},
        {"name":"Only one choice","input":{"n":4,"blacklist":[0,1,3],"ops":"pick(); pick()"}},
        {"name":"No blocks","input":{"n":5,"blacklist":[],"ops":"pick(); pick(); pick()"}}
    ],
    randomInput() {
        const n = 6 + roll(8);
        return { n, blacklist: [roll(3), 3, n - 1], ops: "pick(); pick(); pick(); pick()" };
    },
    code: `class Solution {
    map<int, int> mp;
    int m;
public:
    Solution(int n, vector<int>& blacklist) {
        for (int b : blacklist)
            mp[b] = -1;

        m = n - mp.size();
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int b : blacklist)
        {
            if (b < m)
            {
                while (mp.count(n - 1))
                    -- n;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
                mp[b] = -- n;
            }
        }
    }
\x20\x20\x20\x20
    int pick() {
        int r = rand() % m;
        return mp.count(r) ? mp[r] : r;
    }
};`.split("\n"),
    trace
};
