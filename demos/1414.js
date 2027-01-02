import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, svgEl, fitFontSize, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1414. Find the Minimum Number of Fibonacci Numbers Whose Sum Is K";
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
                }, "1414 · Fibonacci sum"));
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

function trace({ k }) {
    const show = playback();
    if (!Number.isInteger(k) || k < 0 || k > 1e9) throw Error("Choose an integer from 0 to 10⁹.");
    const fib = [1, 1], path = [];
    let active = -1, remaining = k, count = 0;
    const build = () => [
        ["Target", [k]],
        ["Fib", fib, fib.map((_, i) => i === active ? "brass" : path.includes(i) ? "teal" : "neutral")],
        ["Chosen", path.map(i => fib[i])],
        ["Left", [remaining], [remaining < 0 ? "crimson" : "brass"]],
        ["Count", [count], ["emerald"]]
    ];
    show("SEED", "Start with two ones.", build);
    while (fib.at(-1) < k) {
        fib.push(fib.at(-1) + fib.at(-2));
        active = fib.length - 1;
        show("GROW", "Add the last two terms to get " + fib[active] + ".", build);
    }
    function dfs(i, left) {
        if (left === 0) return 0;
        if (left < 0 || i < 0) return -1;
        while (i > 0) {
            active = i;
            remaining = left - fib[i];
            path.push(i);
            show("TRY", left + " − " + fib[i] + " = " + remaining, build);
            const r = dfs(i - 1, remaining);
            if (r !== -1) {
                count = r + 1;
                active = i;
                show("RETURN", "Count " + fib[i] + " plus " + r + " smaller terms.", build);
                return count;
            }
            path.pop();
            remaining = left;
            show("UNDO", "Discard " + fib[i] + " and try a smaller term.", build);
            --i;
        }
        return -1;
    }
    const result = dfs(fib.length - 1, k);
    active = -1;
    return show("COMPLETE", "Minimum terms = " + result, build, result);
}

export default {
    id: 1414, title, stageOnly: true,
    subtitle: "Grow the list to k. Search from the largest term down and count the first successful path.",
    fields: [
        {"key":"k","type":"number","label":"Target","placeholder":"19"}
    ],
    presets: [
        {"name":"Three terms","input":{"k":19}},
        {"name":"Exact match","input":{"k":13}},
        {"name":"One","input":{"k":1}}
    ],
    randomInput() {
        return { k: 1 + roll(90) };
    },
    code: `class Solution {
    int dfs(vector<int> &fib, int i, int k)
    {
        if (k == 0)
            return 0;

        if (k < 0 || i < 0)
            return -1;

        while (i)
        {
            int r = dfs(fib, i - 1, k - fib[i]);
            -- i;

            if (r != -1)
                return r + 1;
        }

        return -1;
    }
public:
    int findMinFibonacciNumbers(int k) {
        vector<int> fib(2, 1);

        while (fib.back() < k)
            fib.push_back(*fib.rbegin() + *(fib.rbegin() + 1));

        return dfs(fib, fib.size() - 1, k);
    }
};`.split("\n"),
    trace
};
