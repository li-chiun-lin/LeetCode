import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "997. Find the Town Judge";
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
        const state = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 108 : 168;
                let y = 84;
                const bands = state.rows.map(([label, cells, colors = []]) => {
                    const size = Math.max(36, ...cells.map(v => String(v).length * 9 + 20));
                    const cols = Math.max(1, Math.floor((width - left - 26) / size));
                    const top = y;
                    y += 48 * Math.ceil(cells.length / cols);
                    return { label, cells, colors, top, cols };
                });
                const svg = createAtelierCanvas(width, y + 86, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawPill(svg, 120, 33, 204, 30, state.caption, { ...TONES.indigo, fontSize: 14 });
                drawCard(svg, 16, 62, width - 32, y - 52);

                for (const { label, cells, colors, top, cols } of bands) {
                    drawPill(svg, left / 2 + 8, top + 18, left - 32, 30, label, { ...TONES.indigo, fontSize: 14 });
                    const pitch = (width - left - 26) / Math.min(cols, cells.length);
                    cells.forEach((v, i) => drawPill(svg, left + (i % cols + 0.5) * pitch,
                        top + 18 + Math.floor(i / cols) * 48, pitch - 5, 36, v,
                        { ...(TONES[colors[i]] ?? TONES.neutral), fontFamily: FONT_MONO, fontSize: 16 }));
                }
                drawPill(svg, width / 2, y + 48, width - 32, 42, note,
                    { ...(done ? TONES.emerald : TONES.teal), fontSize: width === 420 ? 14 : 17 });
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

function trace({ n, trust }) {
    const pairs = JSON.parse(trust);
    if (!Number.isInteger(n) || n < 1 || n > 1000 || !Array.isArray(pairs) ||
        !pairs.every(p => Array.isArray(p) && p.length === 2 && p[0] !== p[1] &&
            p.every(v => Number.isInteger(v) && v >= 1 && v <= n)))
        throw Error("Use distinct resident labels from 1 to n in each pair.");
    const cnt = Array(n + 1).fill(0), outgoing = Array(n + 1).fill(false);
    const show = playback();
    function build(i, from) {
        const start = Math.max(1, Math.min(i - 2, n - 5));
        const ids = Array.from({ length: Math.min(6, n) }, (_, j) => start + j);
        return { caption: "Required votes · " + (n - 1), rows: [
            ["Person", ids, ids.map(v => v === i ? "brass" : v === from ? "indigo" : "neutral")],
            ["Votes", ids.map(v => cnt[v]), ids.map(v => cnt[v] === n - 1 ? "teal" : "neutral")],
            ["Gives", ids.map(v => outgoing[v] ? "Yes" : "No"), ids.map(v => outgoing[v] ? "crimson" : "teal")]
        ] };
    }
    for (const [a, b] of pairs) {
        cnt[b]++;
        outgoing[a] = true;
        show("TRUST", a + " trusts " + b + " · add one vote for " + b, () => build(b, a));
    }
    for (let i = 1; i <= n; i++) {
        if (cnt[i] === n - 1 && !outgoing[i])
            return show("COMPLETE", "Everyone else trusts " + i + ", who trusts nobody.", () => build(i), i);
        show("REJECT", i + (outgoing[i] ? " trusts another resident." : " lacks unanimous trust."), () => build(i));
    }
    return show("COMPLETE", "No resident meets both conditions → −1", () => build(n), -1);
}

export default {
    id: 997, title, stageOnly: true,
    subtitle: "Count incoming trust and mark everyone who trusts another person.",
    fields: [
        { key: "n", type: "number", label: "Population", placeholder: "3" },
        { key: "trust", type: "text", label: "Trust pairs (JSON)", placeholder: "[[1,3],[2,3]]" }
    ],
    presets: [
        { name: "Unanimous", input: { n: 3, trust: "[[1,3],[2,3]]" } },
        { name: "Outgoing trust", input: { n: 3, trust: "[[1,3],[2,3],[3,1]]" } },
        { name: "One resident", input: { n: 1, trust: "[]" } }
    ],
    randomInput() {
        const n = 3 + roll(4), trust = [];
        for (let i = 1; i <= n; i++)
            for (let j = 1; j <= n; j++)
                if (i !== j && (j === n || roll(5) === 0)) trust.push([i, j]);
        return { n, trust: JSON.stringify(trust) };
    },
    code: `class Solution {
public:
    int findJudge(int n, vector<vector<int>>& trust) {
        vector<int> cnt(n + 1);
        vector<bool> tt(n + 1);

        for (auto &v : trust)
        {
            ++ cnt[v[1]];
            tt[v[0]] = true;
        }

        for (int i = 1; i <= n; ++i)
            if (cnt[i] == n - 1 && ! tt[i])
                return i;

        return -1;
    }
};`.split("\n"),
    trace
};
