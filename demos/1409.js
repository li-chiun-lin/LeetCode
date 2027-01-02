import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1409. Queries on a Permutation With Key";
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
                const left = width === 420 ? 120 : 168;
                const space = width - left - 26;
                let top = 78;
                const bands = rows.map(([label, cells, tones = []]) => {
                    const size = Math.max(44, ...cells.map(v => String(v).length * 10 + 26));
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 24;
                    top += 48 * Math.max(1, Math.ceil(cells.length / columns)) + 6;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 84, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 56);
                function pill(x, y, w, value, tone = "neutral", h = 36) {
                    const text = String(value);
                    const limit = Math.floor((w - 16) / (width === 420 ? 8.5 : 10.5));
                    drawPill(svg, x, y, w, h, text.length > limit ? text.slice(0, limit - 1) + "…" : text,
                        { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 13 : 16 });
                }
                for (const { label, cells, tones, columns, y } of bands) {
                    pill((left + 22) / 2, y, left - 32, label, "indigo", 30);
                    const pitch = space / columns;
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i % columns + 0.5) * pitch,
                        y + 48 * Math.floor(i / columns), pitch - 5, v, tones[i]));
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

function trace({ queries, m }) {
    if (!Number.isInteger(m) || m < 1 || m > 1000 || queries.some(q => !Number.isInteger(q) || q < 1 || q > m))
        throw Error("Use a size from 1 to 1000 and keys from 1 to m.");
    const show = playback(), perm = Array.from({ length: m }, (_, k) => k + 1), ret = [];
    let i = -1, j = -1;
    const build = () => [
        ["Queries", queries, queries.map((_, k) => k === i ? "brass" : "neutral")],
        ["Index", perm.map((_, k) => k), perm.map((_, k) => k === j ? "teal" : "neutral")],
        ["Order", perm, perm.map((_, k) => k === j ? "brass" : "neutral")],
        ["Answers", ret, ret.map(() => "emerald")]
    ];
    show("START", "Begin with the numbers 1 through " + m + ".", build);
    for (i = 0; i < queries.length; i++) {
        j = 0;
        while (perm[j] !== queries[i]) {
            show("SEARCH", perm[j] + " ≠ " + queries[i] + ". Move right.", build);
            j++;
        }
        ret.push(j);
        show("FOUND", "Record position " + j + " for " + queries[i] + ".", build);
        while (j > 0) {
            perm[j] = perm[j - 1];
            j--;
            show("SHIFT", "Copy index " + j + " to " + (j + 1) + ".", build);
        }
        perm[0] = queries[i];
        show("FRONT", "Place " + queries[i] + " at index zero.", build);
    }
    j = -1;
    return show("COMPLETE", "Return the recorded positions.", build, ret);
}

export default {
    id: 1409, title, stageOnly: true,
    subtitle: "Record the zero-based position before shifting the prefix to the right.",
    fields: [
        {"key":"queries","type":"array","label":"Queries","placeholder":"3,1,2,1"},
        {"key":"m","type":"number","label":"Permutation size","placeholder":"5"}
    ],
    presets: [
        {"name":"Move to front","input":{"queries":[3,1,2,1],"m":5}},
        {"name":"Repeated key","input":{"queries":[4,4,1],"m":4}},
        {"name":"Already first","input":{"queries":[1],"m":1}}
    ],
    randomInput() {
        const m = 4 + roll(4);
        return { queries: Array.from({ length: 4 }, () => 1 + roll(m)), m };
    },
    code: `class Solution {
public:
    vector<int> processQueries(vector<int>& queries, int m) {
        vector<int> perm(m);

        for (int i = 0; i < m; ++i)
            perm[i] = i + 1;

        int n = queries.size();
        vector<int> ret(n);

        for (int i = 0; i < n; ++i)
        {
            int j = 0;

            while (perm[j] != queries[i])
                ++ j;

            ret[i] = j;

            while (j > 0)
            {
                perm[j] = perm[j - 1];
                -- j;
            }

            perm[0] = queries[i];
        }

        return ret;

    }
};`.split("\n"),
    trace
};
