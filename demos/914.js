import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "914. X of a Kind in a Deck of Cards";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    return function show(phase, note, build, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 100) {
            truncated = true;
            return;
        }
        const { rows } = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const mobile = width === 420;
                const left = mobile ? 112 : 172;
                let y = 82;
                const bands = rows.map(([label, values, colors = [], size = 36]) => {
                    const cells = values.length ? values : ["∅"];
                    const cols = Math.max(1, Math.floor((width - left - 26) / size));
                    const pitch = (width - left - 26) / Math.min(cols, cells.length);
                    const top = y;
                    y += Math.ceil(cells.length / cols) * 44 + 10;
                    return { label, cells, colors, cols, pitch, top };
                });
                const svg = createAtelierCanvas(width, y + 78, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, y - 58);
                for (const { label, cells, colors, cols, pitch, top } of bands) {
                    drawPill(svg, (left + 20) / 2, top + 18, left - 30, 30, label, { ...TONES.indigo, fontSize: mobile ? 13 : 16 });
                    cells.forEach((value, i) => {
                        const x = left + (i % cols + 0.5) * pitch;
                        drawPill(svg, x, top + 18 + 44 * Math.floor(i / cols), pitch - 5, 36, value, {
                            ...(TONES[colors[i]] ?? TONES.neutral), fontFamily: FONT_MONO, fontSize: mobile ? 15 : 18
                        });
                    });
                }
                drawPill(svg, width / 2, y + 42, width - 32, 42, note, {
                    ...(done ? TONES.emerald : TONES.teal), fontSize: mobile ? 14 : 17
                });
                host.appendChild(svg);
                if (mobile) queueMicrotask(() => {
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

function trace({ deck }) {
    const show = playback(), hist = new Map();
    let gcd = 0, focus;
    function build() {
        const keys = [...hist.keys()].sort((a, b) => a - b);
        const start = Math.max(0, keys.indexOf(focus) - 5);
        const cards = keys.slice(start, start + 10);
        const colors = cards.map(v => v === focus ? "brass" : "neutral");
        return { rows: [
            ["Card", cards, colors, 48],
            ["Count", cards.map(v => hist.get(v)), colors, 48],
            ["GCD", [gcd], ["teal"]]
        ] };
    }
    for (const d of deck) {
        focus = d;
        hist.set(d, (hist.get(d) ?? 0) + 1);
        show("COUNT", "Add one occurrence of " + d + ".", build);
    }
    for (const d of [...hist.keys()].sort((a, b) => a - b)) {
        focus = d;
        const before = gcd, count = hist.get(d);
        let b = count;
        while (b) [gcd, b] = [b, gcd % b];
        show("REDUCE", "gcd(" + before + ", " + count + ") = " + gcd, build);
    }
    return show("COMPLETE", gcd > 1 ? "Groups of " + gcd + " work for every card." : "No common group size above one.", build, gcd > 1);
}

export default {
    id: 914, title, stageOnly: true,
    subtitle: "Count each card value and fold the frequencies into a greatest common divisor.",
    fields: [
        {"key":"deck","type":"array","label":"Deck","placeholder":"1,2,3,4,4,3,2,1"}
    ],
    presets: [
        {"name":"Pairs","input":{"deck":[1,2,3,4,4,3,2,1]}},
        {"name":"Coprime","input":{"deck":[1,1,1,2,2]}},
        {"name":"Triples","input":{"deck":[0,0,0,3,3,3,3,3,3]}}
    ],
    randomInput() {
        return { deck: Array.from({ length: 4 }, () => Array(1 + roll(3)).fill(roll(4))).flat() };
    },
    code: `class Solution {
public:
    bool hasGroupsSizeX(vector<int>& deck) {
        map<int, int> hist;
        int ret = 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int d : deck)
            ++ hist[d];

        for (auto h : hist)
            ret = gcd(ret, h.second);
\x20\x20\x20\x20\x20\x20\x20\x20
        return ret > 1;
    }
};`.split("\n"),
    trace
};
