import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1387. Sort Integers by The Power Value";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    return function show(phase, note, rows, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 100) {
            truncated = true;
            return;
        }
        const snapshot = structuredClone(rows);
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 108 : 158;
                const space = width - left - 26;
                let top = 78;
                const bands = snapshot.map(([label, cells, tones = []]) => {
                    const size = Math.max(35, ...cells.map(v => String(v).length * 9 + 18));
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 22;
                    top += 46 * Math.max(1, Math.ceil(cells.length / columns)) + 6;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 84, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 56);
                function pill(x, y, w, value, tone = "neutral", h = 36) {
                    const text = String(value);
                    const fontSize = Math.min(width === 420 ? 14 : 17, (w - 12) / (0.64 * text.length));
                    drawPill(svg, x, y, w, h, text, { ...TONES[tone], fontFamily: FONT_MONO, fontSize });
                }
                for (const { label, cells, tones, columns, y } of bands) {
                    pill((left + 22) / 2, y, left - 30, label, "indigo", 30);
                    const pitch = space / columns;
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i % columns + 0.5) * pitch,
                        y + 46 * Math.floor(i / columns), pitch - 5, v, tones[i]));
                }
                pill(width / 2, top + 45, width - 32, note, done ? "emerald" : "teal", 44);
                host.appendChild(svg);
                if (width === 420 && host.parentElement) host.parentElement.style.minWidth = "0";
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

function trace({ lo, hi, k }) {
    if (lo < 1 || hi > 1000 || k < 1 || k > hi - lo + 1 || ![lo, hi, k].every(Number.isInteger))
        throw Error("Choose a valid rank in an interval within 1 to 1000.");
    const show = playback(), dp = new Map(), pairs = [];
    function power(x, path) {
        path.push(x);
        if (x <= 1) return 0;
        if (dp.has(x)) return dp.get(x);
        const steps = 1 + power(x & 1 ? 3 * x + 1 : x / 2, path);
        dp.set(x, steps);
        return steps;
    }
    function rows(active) {
        const colors = pairs.map((_, i) => i === active ? "brass" : "neutral");
        return [["Value", pairs.map(p => p[1]), colors], ["Power", pairs.map(p => p[0]), colors], ["Rank", [k]]];
    }
    for (let x = lo; x <= hi; x++) {
        const path = [], p = power(x, path);
        pairs.push([p, x]);
        const tail = path.at(-1);
        show("MEMOIZE", (path.length - 1) + " jumps + " + (dp.get(tail) ?? 0) + " from " + tail + " = " + p,
            [...rows(pairs.length - 1), ["Path", path.length > 9 ? [...path.slice(0, 7), "…", tail] : path]]);
    }
    // Select the nth pair without sorting either side of it.
    const rank = k - 1;
    let left = 0, right = pairs.length - 1;
    while (left < right) {
        const pivot = pairs[right];
        let pos = left;
        for (let i = left; i < right; i++) {
            const [p, x] = pairs[i];
            if (p < pivot[0] || (p === pivot[0] && x < pivot[1])) {
                [pairs[pos], pairs[i]] = [pairs[i], pairs[pos]];
                pos++;
            }
        }
        [pairs[pos], pairs[right]] = [pivot, pairs[pos]];
        show("PARTITION", pivot[1] + " has rank " + (pos + 1) + ".", rows(pos));
        if (pos === rank) break;
        if (pos < rank) left = pos + 1;
        else right = pos - 1;
    }
    const result = pairs[rank][1];
    return show("COMPLETE", "Rank " + k + " selects " + result + ".", rows(rank), result);
}

export default {
    id: 1387, title, stageOnly: true,
    subtitle: "Memoize steps to one, then partition by power with the smaller integer winning ties.",
    fields: [
        {"key":"lo","type":"number","label":"Lower bound","placeholder":"12"},
        {"key":"hi","type":"number","label":"Upper bound","placeholder":"15"},
        {"key":"k","type":"number","label":"Rank (1-based)","placeholder":"2"}
    ],
    presets: [
        {"name":"Tie break","input":{"lo":12,"hi":15,"k":2}},
        {"name":"Base case","input":{"lo":1,"hi":1,"k":1}},
        {"name":"Shared tails","input":{"lo":7,"hi":13,"k":4}}
    ],
    randomInput() {
        const lo = 1 + roll(24);
        return { lo, hi: lo + 6, k: 1 + roll(7) };
    },
    code: `class Solution {
    int step(int x, map<int, int> &dp)
    {
        if (x <= 1)
            return 0;

        if (dp[x])
            return dp[x];

        return dp[x] = 1 + (
            (x & 1)
            ? step(x * 3 + 1, dp)
            : step(x / 2, dp));
    }
public:
    int getKth(int lo, int hi, int k) {

        vector<pair<int, int>> vec(hi + 1);
        map<int, int> dp;

        for (int i = lo; i <= hi; ++i)
            vec[i] = {step(i, dp), i};

        -- k;
        nth_element(begin(vec) + lo, begin(vec) + lo + k, begin(vec) + hi + 1);

        return vec[lo + k].second;
    }
};`.split("\n"),
    trace
};
