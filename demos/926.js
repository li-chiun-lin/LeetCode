import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "926. Flip String to Monotone Increasing";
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
        const rows = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const top = 64;
                const height = top + rows.length * 60 + 92;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, top, width - 32, rows.length * 60 + 16);
                const left = width === 420 ? 110 : 166;
                rows.forEach(([label, values, colors = []], r) => {
                    const y = top + 38 + r * 60;
                    drawPill(svg, (left + 20) / 2, y, left - 30, 30, label, { ...TONES.indigo, fontSize: 14 });
                    const pitch = (width - left - 24) / values.length;
                    values.forEach((v, i) => {
                        const x = left + (i + 0.5) * pitch;
                        drawPill(svg, x, y, pitch - 4, 38, String(v), {
                            ...(TONES[colors[i]] ?? TONES.neutral), fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17
                        });
                    });
                });
                drawPill(svg, width / 2, height - 38, width - 32, 44, note, {
                    ...(done ? TONES.emerald : TONES.teal), fontSize: width === 420 ? 14 : 17
                });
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

function strip(label, data, focus, color, value = k => data[k], limit = 10) {
    const start = Math.max(0, Math.min(focus - Math.floor(limit / 2), data.length - limit));
    const cells = Array.from(data.slice(start, start + limit), (_, j) => value(start + j));
    return [data.length > limit ? label + " @" + start : label, cells, cells.map((_, k) => color(start + k))];
}

function trace({ s }) {
    if (!/^[01]+$/.test(s)) throw Error("Enter a binary string.");
    const show = playback(), n = s.length, prefix = [0];
    let best = Infinity, split = 0;
    for (let i = 0; i < n; i++) {
        prefix.push(prefix[i] + Number(s[i]));
        show("PREFIX", "Count ones in the first " + (i + 1) + " bits.", () => [
            strip("Bits", s, i, k => k === i ? "brass" : k < i ? "teal" : "neutral"),
            strip("Ones", prefix, i + 1, k => k === i + 1 ? "brass" : "neutral", undefined, 7)
        ]);
    }
    function build(i) {
        const left = prefix[i], right = n - i - (prefix[n] - left);
        return [
            strip("Bits", s, i, k => Number(s[k]) !== Number(k >= i) ? "crimson" : "emerald"),
            strip("Desired", s, i, k => k < i ? "indigo" : "teal", k => Number(k >= i)),
            ["Flip", ["left 1s × " + left, "right 0s × " + right], ["indigo", "teal"]],
            ["Cost", [left + right, "best " + best], ["brass", "emerald"]]
        ];
    }
    for (let i = 0; i <= n; i++) {
        const cost = prefix[i] + n - i - (prefix[n] - prefix[i]);
        if (cost < best) {
            best = cost;
            split = i;
        }
        show("SPLIT", "Set the first " + i + " bits to zero and the rest to one.", () => build(i));
    }
    return show("COMPLETE", "Split at " + split + " for " + best + " flips.", () => build(split), best);
}

export default {
    id: 926, title, stageOnly: true,
    subtitle: "Test every split into a zero prefix and a one suffix using prefix counts.",
    fields: [
        {"key":"s","type":"text","label":"Binary string","placeholder":"00110"}
    ],
    presets: [
        {"name":"One flip","input":{"s":"00110"}},
        {"name":"Mixed","input":{"s":"010110"}},
        {"name":"All ones","input":{"s":"1111"}},
        {"name":"Monotone","input":{"s":"000111"}}
    ],
    randomInput() {
        return { s: Array.from({ length: 9 }, () => roll(2)).join("") };
    },
    code: `class Solution {
public:
    int minFlipsMonoIncr(string s) {
        int n = s.size();
        vector<int> prefix(n + 1);
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 0; i < n; ++i)
            prefix[i + 1] = prefix[i] + (s[i] == '1' ? 1 : 0);
\x20\x20\x20\x20\x20\x20\x20\x20
        int ans = INT_MAX;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 0; i <= n; ++i)
            ans = min(ans, prefix[i] + n - i - (prefix[n] - prefix[i]));
\x20\x20\x20\x20\x20\x20\x20\x20
        return ans;
    }
};`.split("\n"),
    trace
};
