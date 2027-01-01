import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "948. Bag of Tokens";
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
                const left = width === 420 ? 110 : 168;
                const height = 154 + rows.length * 56;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, height - 140);
                const pill = (x, y, w, text, tone = "neutral", h = 36) =>
                    drawPill(svg, x, y, w, h, text, { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                rows.forEach(([label, cells, colors = []], r) => {
                    const y = 99 + r * 56;
                    pill((left + 22) / 2, y, left - 30, label, "indigo", 30);
                    const pitch = (width - left - 26) / (cells.length || 1);
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i + 0.5) * pitch, y, pitch - 4, v, colors[i]));
                });
                pill(width / 2, height - 38, width - 32, note, done ? "emerald" : "teal", 44);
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

function trace({ tokens, power }) {
    const a = [...tokens].sort((a, b) => a - b), show = playback();
    let l = 0, r = a.length - 1, score = 0, best = 0;
    function build() {
        const left = r - l + 1;
        const values = left > 6 ? [...a.slice(l, l + 2), "…", ...a.slice(r - 1, r + 1)] : a.slice(l, r + 1);
        return [
            ["Tokens", values, values.map((_, i) => !i ? "teal" : i === values.length - 1 ? "brass" : "neutral")],
            ["Power", [power], ["brass"]],
            ["Score", [score, "Peak " + best], ["teal", "emerald"]]
        ];
    }
    show("SORT", "Cheapest on the left · largest on the right.", build);
    while (l <= r && (power >= a[l] || score > 0)) {
        while (l <= r && power >= a[l]) {
            power -= a[l++];
            score++;
            show("FACE UP", "Spend " + a[l - 1] + " power for one point.", build);
        }
        best = Math.max(best, score);
        show("RECORD", "Save the peak before trading.", build);
        if (l <= r && score > 0) {
            power += a[r--];
            score--;
            show("FACE DOWN", "Trade one point for " + a[r + 1] + " power.", build);
        }
    }
    return show("COMPLETE", "Maximum score · " + best, build, best);
}

export default {
    id: 948, title, stageOnly: true,
    subtitle: "Buy the cheapest tokens, record the peak score, then sell the largest remaining token.",
    fields: [
        {"key":"tokens","type":"array","label":"Token values","placeholder":"100,200,300,400"},
        {"key":"power","type":"number","label":"Starting power","placeholder":"200"}
    ],
    presets: [
        {"name":"Trade","input":{"tokens":[100,200,300,400],"power":200}},
        {"name":"Blocked","input":{"tokens":[100],"power":50}},
        {"name":"Last sale","input":{"tokens":[100,200],"power":150}}
    ],
    randomInput() {
        return { tokens: Array.from({ length: 6 }, () => 10 * roll(15)), power: 10 * roll(25) };
    },
    code: `class Solution {
public:
    int bagOfTokensScore(vector<int>& tokens, int power) {
        sort(begin(tokens), end(tokens));
        int n = tokens.size();
        int l = 0;
        int r = n - 1;
        int s = 0;
        int ret = 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        while (l <= r && (power >= tokens[l] || s > 0))
        {
            while (l <= r && power >= tokens[l])
            {
                power -= tokens[l ++];
                ++ s;
            }
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            ret = max(ret, s);
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            if (l <= r && s > 0)
            {
                power += tokens[r --];
                -- s;
            }
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return ret;
    }
};`.split("\n"),
    trace
};
