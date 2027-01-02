import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, fitFontSize, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1482. Minimum Number of Days to Make m Bouquets";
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
                const left = width === 420 ? 112 : 168;
                const space = width - left - 26;
                let top = 78;
                const bands = snapshot.map(([label, cells, tones = []]) => {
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
                    const limit = Math.floor((w - 14) / 6);
                    drawPill(svg, x, y, w, h, text.length > limit ? text.slice(0, limit - 1) + "…" : text,
                        { ...TONES[tone], fontFamily: FONT_MONO, fontSize: fitFontSize(text, w - 14, width === 420 ? 14 : 17) });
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

function trace({ bloomDay, m, k }) {
    if (m < 1 || k < 1) throw Error("Use positive bouquet and flower counts.");
    const show = playback();
    const target = ["Target", [m + " × " + k + " flowers"]];
    if (bloomDay.length < m * k)
        return show("IMPOSSIBLE", "Too few flowers. Return −1.", [target, ["Days", bloomDay]], -1);
    function check(day) {
        let f = 0, b = 0;
        const colors = bloomDay.map(() => "brass");
        const groups = bloomDay.map((x, i) => {
            if (day < x) {
                f = 0;
                colors[i] = "crimson";
                return "×";
            }
            if (++f >= k) {
                b++;
                colors.fill("teal", i + 1 - k, i + 1);
                f = 0;
                return "#" + b;
            }
            return "·";
        });
        return { b, rows: [target, ["Days", bloomDay, colors], ["Ends", groups, colors],
            ["Made", [b], [b >= m ? "emerald" : "brass"]]] };
    }
    let left = 1, right = 1e9;
    while (left < right) {
        const mid = left + Math.floor((right - left) / 2);
        const { b, rows } = check(mid);
        if (b < m) left = mid + 1;
        else right = mid;
        show(b < m ? "TOO EARLY" : "ENOUGH", "Day " + mid + " makes " + b + " of " + m + " bouquets.",
            [...rows, ["Next", [left + " … " + right]]]);
    }
    return show("COMPLETE", "First feasible day = " + left, check(left).rows, left);
}

export default {
    id: 1482, title, stageOnly: true,
    subtitle: "Binary search the first day with enough disjoint runs of adjacent blooms.",
    fields: [
        {"key":"bloomDay","type":"array","label":"Bloom days","placeholder":"1,10,3,10,2"},
        {"key":"m","type":"number","label":"Bouquets","placeholder":"3"},
        {"key":"k","type":"number","label":"Flowers per bouquet","placeholder":"1"}
    ],
    presets: [
        {"name":"Separated blooms","input":{"bloomDay":[1,10,3,10,2],"m":3,"k":1}},
        {"name":"Broken run","input":{"bloomDay":[7,7,7,7,12,7,7],"m":2,"k":3}},
        {"name":"Too few flowers","input":{"bloomDay":[1,3,2],"m":2,"k":2}}
    ],
    randomInput() {
        return { bloomDay: Array.from({ length: 7 }, () => 1 + roll(15)), m: 2, k: 1 + roll(3) };
    },
    code: `class Solution {
public:
    int minDays(vector<int>& bloomDay, int m, int k) {
        long long n = bloomDay.size();
        int left = 1, right = 1e9;

        if (n < (long long)m * k)
            return -1;

        function<int(int)> check = [&](int mid) -> int
        {
            int f = 0, b = 0;

            for (auto x : bloomDay)
            {
                if (mid < x)
                    f = 0;
                else if (++ f >= k)
                {
                    ++ b;
                    f = 0;
                }
            }

            return b;
        };

        while (left < right)
        {
            int mid = left + (right - left) / 2;
            auto b = check(mid);

            if (b < m)
                left = mid + 1;
            else
                right = mid;
        }

        return left;
    }
};`.split("\n"),
    trace
};
