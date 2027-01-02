import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, svgEl, fitFontSize, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1423. Maximum Points You Can Obtain from Cards";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    return function show(phase, note, build, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 90) {
            truncated = true;
            return;
        }
        const snapshot = build();
        const rows = structuredClone(snapshot.slice(0, 24).map(([label, cells, tones = [], count]) =>
            cells.length <= 36 ? [label, cells, tones, count] :
                [label, [...cells.slice(0, 17), "…", ...cells.slice(-17)],
                    [...tones.slice(0, 17), "neutral", ...tones.slice(-17)]]));
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const mobile = width === 420;
                const left = mobile ? 106 : 154;
                const space = width - left - 26;
                let top = 76;
                const bands = rows.map(([label, cells, tones = [], count = cells.length]) => {
                    const size = Math.max(32, ...cells.map(v => String(v).length * 9 + 16));
                    const columns = Math.max(1, Math.min(count, Math.floor(space / size)));
                    const y = top + 22;
                    top += 44 * Math.max(1, Math.ceil(cells.length / columns)) + 6;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 80, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                svg.appendChild(svgEl("text", {
                    x: 24, y: 39, fill: TONES.brass.fg, "font-family": FONT_MONO,
                    "font-size": mobile ? 14 : 19, "font-weight": 700
                }, "1423 · Card points"));
                drawCard(svg, 16, 64, width - 32, top - 56);
                function pill(x, y, w, value, tone = "neutral", h = 34) {
                    const text = String(value);
                    const limit = Math.max(2, Math.floor((w - 12) / 5.6));
                    drawPill(svg, x, y, w, h, text.length > limit ? text.slice(0, limit - 1) + "…" : text,
                        { ...TONES[tone], fontFamily: FONT_MONO, fontSize: fitFontSize(text, w - 12, mobile ? 14 : 17) });
                }
                for (const { label, cells, tones, columns, y } of bands) {
                    pill((left + 22) / 2, y, left - 32, label, "indigo", 30);
                    const pitch = space / columns;
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i % columns + 0.5) * pitch,
                        y + 44 * Math.floor(i / columns), pitch - 5, v, tones[i]));
                }
                pill(width / 2, top + 42, width - 32, note, done ? "emerald" : "teal", 42);
                host.appendChild(svg);
                if (mobile && host.parentElement) host.parentElement.style.minWidth = "0";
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

function trace({ cardPoints, k }) {
    const show = playback();
    const n = cardPoints.length;
    if (!Number.isInteger(k) || k < 0 || k > n) throw Error("Choose k between zero and the card count.");
    let sum = cardPoints.slice(0, k).reduce((a, b) => a + b, 0);
    let best = sum, right = 0, winner = 0;
    const build = () => [
        ["Cards", cardPoints, cardPoints.map((_, i) => i < k - right ? "brass" : i >= n - right ? "teal" : "neutral")],
        ["Picks", ["left " + (k - right), "right " + right], ["brass", "teal"]],
        ["Score", [sum]], ["Best", [best], ["emerald"]]
    ];
    show("PREFIX", "Take the first " + k + " cards.", build);
    for (let i = 0; i < k; ++i) {
        const add = cardPoints[n - 1 - i], drop = cardPoints[k - 1 - i];
        const before = sum;
        sum += add - drop;
        right++;
        if (sum > best) winner = right;
        best = Math.max(best, sum);
        show("SWAP", before + " + " + add + " − " + drop + " = " + sum, build);
    }
    right = winner;
    sum = best;
    return show("COMPLETE", "Best score = " + best, build, best);
}

export default {
    id: 1423, title, stageOnly: true,
    subtitle: "Start with k cards from the left. Swap one left pick for one right pick at each step.",
    fields: [
        {"key":"cardPoints","type":"array","label":"Card points","placeholder":"1,2,3,4,5,6,1"},
        {"key":"k","type":"number","label":"Cards to take","placeholder":"3"}
    ],
    presets: [
        {"name":"Right edge","input":{"cardPoints":[1,2,3,4,5,6,1],"k":3}},
        {"name":"Both ends","input":{"cardPoints":[9,1,2,8],"k":2}},
        {"name":"All cards","input":{"cardPoints":[2,5,3],"k":3}}
    ],
    randomInput() {
        return { cardPoints: Array.from({ length: 7 }, () => 1 + roll(9)), k: 1 + roll(6) };
    },
    code: `class Solution {
public:
    int maxScore(vector<int>& cardPoints, int k) {
        int sum = accumulate(begin(cardPoints), begin(cardPoints) + k, 0);
        int n = cardPoints.size();
        int ret = sum;

        for (int i = 0; i < k; ++i)
        {
            sum += cardPoints[n - 1 - i] - cardPoints[k - 1 - i];
            ret = max(ret, sum);
        }

        return ret;
    }
};`.split("\n"),
    trace
};
