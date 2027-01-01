import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, TONES, FONT_MONO, svgEl } from "../site/atelier_svg.js";

const title = "715. Range Module";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    return function show(phase, note, snapshot, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 100) {
            truncated = true;
            return;
        }
        const state = snapshot();
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const svg = createAtelierCanvas(width, 420, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 62, width - 32, 280);
                function pill(x, y, w, value, tone = "neutral", h = 34) {
                    drawPill(svg, x, y, w, h, String(value), {
                        ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 15 : 17
                    });
                }
                draw({ svg, width, mid: width / 2, pill }, state);
                pill(width / 2, 380, width - 32, note, done ? "emerald" : "teal", 44);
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

function draw({ svg, mid, width, pill }, { ranges, count, focus, answers }) {
    const ends = [...ranges.flat(), ...focus];
    const lo = Math.min(...ends), hi = Math.max(...ends);
    pill(mid, 96, 232, count + " tracked ranges", "indigo");
    const x = v => 48 + (width - 96) * (v - lo) / (hi - lo);
    function bar([a, b], y, tone) {
        const stroke = TONES[tone].border;
        svg.appendChild(svgEl("line", { x1: x(a), x2: x(b), y1: y, y2: y, stroke, "stroke-width": 5 }));
        for (const v of [a, b]) svg.appendChild(svgEl("circle", {
            cx: x(v), cy: y, r: 5, stroke, fill: v === a ? stroke : TONES.neutral.fill
        }));
    }
    if (ends.length) {
        ranges.forEach(pair => bar(pair, 146, "teal"));
        if (focus.length) bar(focus, 190, "brass");
        pill(92, 228, 136, lo);
        pill(width - 92, 228, 136, hi);
    } else pill(mid, 172, 190, "Empty set");
    pill(mid, 264, width - 68, count > ranges.length ? "First 8 ranges · gold marks request" : "Tracked in teal · request in gold", "indigo", 28);
    pill(mid, 308, width - 68, "Recent queries  " + (answers.join("  ") || "—"), "teal");
}

function trace({ ops }) {
    const show = playback(), result = [], queries = [];
    let ranges = [], focus = [];
    const snapshot = () => ({ ranges: ranges.slice(0, 8), count: ranges.length, focus, answers: queries.slice(-4) });
    show("CREATE", "Start without any tracked intervals.", snapshot);
    for (const op of ops.split(";").map(s => s.trim()).filter(Boolean)) {
        const match = /^(addRange|removeRange|queryRange)\(\s*(\d+)\s*,\s*(\d+)\s*\)$/.exec(op);
        if (!match || +match[2] >= +match[3]) throw Error("Use range operations with left < right.");
        const name = match[1];
        let left = +match[2], right = +match[3], answer = null;
        focus = [left, right];
        const next = [];
        if (name === "addRange") {
            let i = 0;
            for (; i < ranges.length; ++i) {
                const [a, b] = ranges[i];
                if (right < a) break;
                if (b < left) next.push(ranges[i]);
                else {
                    left = Math.min(left, a);
                    right = Math.max(right, b);
                }
            }
            next.push([left, right]);
            while (i < ranges.length) next.push(ranges[i++]);
            ranges = next;
        } else if (name === "removeRange") {
            for (const [a, b] of ranges) {
                if (b <= left || right <= a) next.push([a, b]);
                else {
                    if (a < left) next.push([a, left]);
                    if (right < b) next.push([right, b]);
                }
            }
            ranges = next;
        } else {
            answer = false;
            let l = 0, r = ranges.length - 1;
            while (l <= r) {
                const m = l + Math.floor((r - l) / 2);
                const [a, b] = ranges[m];
                show("PROBE", "Compare with range " + m + "  [" + a + ", " + b + ")", snapshot);
                if (right <= a) r = m - 1;
                else if (b <= left) l = m + 1;
                else {
                    answer = a <= left && right <= b;
                    break;
                }
            }
            queries.push(answer);
        }
        result.push(answer);
        show(name, "[" + focus.join(", ") + ")" + (answer === null ? "" : " → " + answer), snapshot);
    }
    return show("COMPLETE", result.length + " operations processed.", snapshot, result);
}

export default {
    id: 715, title, stageOnly: true,
    subtitle: "Merge touching ranges, split removals and search for full coverage.",
    fields: [
        {"key":"ops","label":"Operations separated by semicolons","type":"text","placeholder":"addRange(10,20); removeRange(14,16); queryRange(10,14); queryRange(13,15); queryRange(16,17)"}
    ],
    presets: [
        {"name":"Cut a gap","input":{"ops":"addRange(10,20); removeRange(14,16); queryRange(10,14); queryRange(13,15); queryRange(16,17)"}},
        {"name":"Touching","input":{"ops":"addRange(2,4); addRange(4,7); queryRange(2,7)"}},
        {"name":"Erase","input":{"ops":"queryRange(1,2); addRange(2,6); removeRange(1,9); queryRange(3,5)"}}
    ],
    randomInput() {
        const x = 2 + roll(9);
        return { ops: "addRange(1,12); removeRange(" + x + "," + (x + 1) + "); queryRange(1,6); queryRange(6,12)" };
    },
    code: `class RangeModule {
    vector<pair<int, int>> interval;

public:
    RangeModule() {

    }

    void addRange(int left, int right) {
        int n = interval.size();
        vector<pair<int, int>> tmp;

        for (int i = 0; i <= n; ++i)
        {
            if (i == n)
            {
                tmp.push_back({left, right});
            }
            else if (right < interval[i].first)
            {
                tmp.push_back({left, right});

                while (i < n)
                    tmp.push_back(interval[i ++]);
            }
            else if (interval[i].second < left)
            {
                tmp.push_back(interval[i]);
            }
            else
            {
                left = min(left, interval[i].first);
                right = max(right, interval[i].second);
            }
        }

        interval = tmp;
    }

    bool queryRange(int left, int right) {
        int n = interval.size();
        int l = 0;
        int r = n - 1;
        int m = 0;

        while ( l <= r)
        {
            m = l + (r - l) / 2;

            if (right <= interval[m].first)
                r = m - 1;
            else if (interval[m].second <= left)
                l = m + 1;
            else
                return interval[m].first <= left && right <= interval[m].second;
        }

        return false;
    }

    void removeRange(int left, int right) {
        int n = interval.size();
        vector<pair<int, int>> tmp;

        for (int i = 0; i < n; ++i)
        {
            auto [l, r] = interval[i];

            if (r <= left || right <= l)
                tmp.push_back(interval[i]);
            else
            {
                if (l < left)
                    tmp.push_back({l, left});

                if (right < r)
                    tmp.push_back({right, r});
            }
        }

        interval = tmp;
    }
};`.split("\n"),
    trace
};
