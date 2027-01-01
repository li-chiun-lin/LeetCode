import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, TONES, FONT_MONO, svgEl } from "../site/atelier_svg.js";

const title = "605. Can Place Flowers";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    function show(phase, note, snapshot) {
        if (steps.length >= 100 && phase !== "COMPLETE") {
            truncated = true;
            return;
        }
        const state = snapshot();
        steps.push({ title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const mobile = globalThis.matchMedia?.("(max-width: 640px)").matches;
                const w = mobile ? 420 : 920;
                const svg = createAtelierCanvas(w, 420, note);
                drawAtelierHeader(svg, { title, width: w, badgeText: phase,
                    badgeTone: phase === "COMPLETE" ? "emerald" : "brass" });
                function pill(x, y, width, value, tone = "neutral", h = 34) {
                    drawPill(svg, x, y, width, h, String(value), {
                        ...TONES[tone], fontSize: mobile ? 15 : 17, fontFamily: FONT_MONO
                    });
                }
                drawCard(svg, 16, 65, w - 32, 420 - 143);
                draw({ svg, w, pill }, state);
                pill(w / 2, 420 - 41, w - 32, note, "teal", 44);
                host.appendChild(svg);
                if (mobile) queueMicrotask(() => {
                    if (host.parentElement) host.parentElement.style.minWidth = "0";
                });
            }
        }] });
    }
    function finish(result, note, snapshot) {
        show("COMPLETE", note, snapshot);
        Object.assign(steps.at(-1), { result, computationComplete: true });
        if (truncated) steps.at(-1).playbackTruncated = true;
        return steps;
    }
    return { show, finish };
}

function draw({ svg, w, pill }, { plots, n }) {
    pill(w / 2, 106, 262, "Still needed  " + n, "indigo");
    const pitch = Math.min(95, (w - 48) / plots.length);
    plots.forEach(({ i, occupied, fresh, active }, j) => {
        const x = w / 2 + (j - (plots.length - 1) / 2) * pitch;
        const tone = fresh ? "emerald" : occupied ? "brass" : "neutral";
        if (occupied) {
            svg.appendChild(svgEl("path", { d: "M" + x + " 225 v-48 m0 36 l-12 -9 m12 2 l12 -10",
                stroke: TONES.teal.fg, "stroke-width": 3 }));
            for (let p = 0; p < 6; p++) {
                const a = p * Math.PI / 3;
                svg.appendChild(svgEl("circle", { cx: x + 10*Math.cos(a), cy: 170 + 10*Math.sin(a),
                    r: 6, fill: TONES[tone].fg }));
            }
        }
        pill(x, 242, pitch - 3, occupied, tone);
        pill(x, 293, pitch - 3, i, active ? "brass" : "neutral");
    });
}

function trace({ flowerbed, n }) {
    const bed = [...flowerbed];
    const { show, finish } = playback();
    let i = 0;
    function snapshot() {
        const start = Math.max(0, Math.min(i - 4, bed.length - 9));
        return { n, plots: bed.slice(start, start + 9).map((occupied, j) => ({
            i: start + j, occupied, active: start + j === i, fresh: occupied && !flowerbed[start + j]
        })) };
    }
    show("SCAN", "Gold flowers are already planted.", snapshot);
    for (; i < bed.length && n; i++) {
        if (bed[i]) show("SKIP", "Plot " + i + " is occupied.", snapshot);
        else if (bed[i - 1] || bed[i + 1]) show("SKIP", "A neighbor blocks plot " + i + ".", snapshot);
        else {
            bed[i] = 1;
            n--;
            show("PLANT", "Plant at " + i + " and reduce the target.", snapshot);
        }
    }
    i = bed.length;
    return finish(n === 0, n ? "False · missing " + n : "True · target reached", snapshot);
}

export default {
    id: 605, title, stageOnly: true,
    subtitle: "Plant from left to right whenever both neighbors are clear.",
    fields: [
        {"key":"flowerbed","type":"array","label":"Plots","placeholder":"1,0,0,0,1"},
        {"key":"n","type":"number","label":"Flowers","placeholder":"1"}
    ],
    presets: [
        {"name":"One opening","input":{"flowerbed":[1,0,0,0,1],"n":1}},
        {"name":"Short by one","input":{"flowerbed":[1,0,0,0,1],"n":2}},
        {"name":"Both ends","input":{"flowerbed":[0,0,0],"n":2}},
        {"name":"Already done","input":{"flowerbed":[1],"n":0}}
    ],
    randomInput() {
        const flowerbed = [];
        for (let i = 0; i < 9; i++) flowerbed.push(flowerbed.at(-1) ? 0 : roll(2));
        return { flowerbed, n: roll(5) };
    },
    code: `class Solution {
public:
    bool canPlaceFlowers(vector<int>& flowerbed, int n) {
        int s = flowerbed.size();
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 0; i < s && n; ++i)
        {
            if (flowerbed[i])
                continue;
            else
            {
                if (i > 0 && flowerbed[i - 1])
                    continue;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
                if (i < s - 1 && flowerbed[i + 1])
                    continue;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
                flowerbed[i] = 1;
                -- n;
            }
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return n == 0;
    }
};`.split("\n"),
    trace
};
