import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1288. Remove Covered Intervals";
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
                const left = width === 420 ? 112 : 168;
                const space = width - left - 26;
                let top = 78;
                const bands = rows.map(([label, cells, tones = []]) => {
                    const size = Math.max(44, ...cells.map(v => String(v).length * 10 + 22));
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
                    const limit = Math.floor((w - 16) / 6);
                    drawPill(svg, x, y, w, h, text.length > limit ? text.slice(0, limit - 1) + "…" : text,
                        { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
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

export function trace({ intervals }) {
    const a = JSON.parse(intervals);
    if (!Array.isArray(a) || !a.length || !a.every(p => Array.isArray(p) && p.length === 2 &&
        p.every(Number.isInteger) && p[0] < p[1])) throw Error("Enter pairs with start < end.");
    a.sort(([x, y], [u, v]) => x - u || y - v);
    const show = playback(), removed = new Set();
    let r = a.length, [s, e] = a[0], active = 0;
    const label = ([x, y]) => "[" + x + ", " + y + ")";
    function rows(i) {
        const start = Math.max(0, i - 4), window = a.slice(start, start + 6);
        return [
            ["Sorted", window.map(label), window.map((_, j) => removed.has(start + j) ? "crimson" :
                start + j === active ? "teal" : "neutral")],
            ["Current", [label(a[i])], [removed.has(i) ? "crimson" : "brass"]],
            ["Active", [label([s, e])], ["teal"]],
            ["Remaining", [r], ["emerald"]]
        ];
    }
    show("SORT", "Sort by start, then by end.", () => rows(0));
    for (let i = 1; i < a.length; i++) {
        const [x, y] = a[i];
        if (x === s) {
            if (y >= e) {
                removed.add(active);
                active = i;
                e = y;
                r--;
            }
            show("REPLACE", "Same start. Drop the shorter interval.", () => rows(i));
        } else if (y <= e) {
            removed.add(i);
            r--;
            show("COVERED", "The active interval contains this one.", () => rows(i));
        } else {
            s = x;
            e = y;
            active = i;
            show("ADVANCE", "The end extends beyond the active interval.", () => rows(i));
        }
    }
    return show("COMPLETE", "Uncovered intervals · " + r, () => rows(a.length - 1), r);
}

export default {
    id: 1288, title, stageOnly: true,
    subtitle: "Sort both endpoints ascending. Replace a shorter interval when starts tie.",
    fields: [
        {"key":"intervals","type":"text","label":"Half-open intervals (JSON)","placeholder":"[[1,4],[3,6],[2,8]]"}
    ],
    presets: [
        {"name":"Nested","input":{"intervals":"[[1,4],[3,6],[2,8]]"}},
        {"name":"Equal starts","input":{"intervals":"[[1,7],[1,3],[3,5],[7,9]]"}},
        {"name":"Disjoint","input":{"intervals":"[[4,6],[0,2]]"}}
    ],
    randomInput() {
        const intervals = Array.from({ length: 6 }, (_, i) => [i, i + 1 + roll(8)]);
        return { intervals: JSON.stringify(intervals.reverse()) };
    },
    code: `class Solution {
public:
    int removeCoveredIntervals(vector<vector<int>>& intervals) {
        int n = intervals.size();
        int r = n;

        sort(intervals.begin(), intervals.end());

        int s = intervals[0][0];
        int e = intervals[0][1];

        for (int i = 1; i < n; ++i)
        {
            // current interval covers previous interval
            if (intervals[i][0] == s)
            {
                if (intervals[i][1] >= e)
                {
                    e = intervals[i][1];
                    -- r;
                }
            }
            // previous interval covers current interval
            else if (intervals[i][1] <= e)
            {
                -- r;
            }
            // not covered
            else
            {
                s = intervals[i][0];
                e = intervals[i][1];
            }
        }

        return r;
    }
};`.split("\n"),
    trace
};
