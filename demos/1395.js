import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1395. Count Number of Teams";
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

function trace({ rating }) {
    const show = playback();
    let total = 0, mid, leftLess, leftGreater, rightLess, rightGreater;
    function build(j) {
        const rows = [["Rating", rating, rating.map((v, i) => i === mid ? "brass"
            : i === j ? "indigo" : v > rating[mid] ? "teal" : "neutral")]];
        if (mid !== undefined) rows.push(
            ["Side", ["Left", "Right"]],
            ["Higher", [leftLess, rightLess], ["teal", "teal"]],
            ["Lower", [leftGreater, rightGreater]],
            ["Falling", [leftLess + " × " + rightGreater]],
            ["Rising", [rightLess + " × " + leftGreater]]
        );
        return [...rows, ["Teams", [total], ["emerald"]]];
    }
    for (let i = 1; i < rating.length - 1; i++) {
        mid = i;
        leftLess = leftGreater = rightLess = rightGreater = 0;
        // The C++ names describe the middle rating relative to its neighbor.
        for (let j = 0; j < i; j++) {
            if (rating[i] < rating[j]) leftLess++;
            else leftGreater++;
            show("LEFT", "Compare " + rating[j] + " with middle " + rating[i] + ".", () => build(j));
        }
        for (let j = i + 1; j < rating.length; j++) {
            if (rating[i] < rating[j]) rightLess++;
            else rightGreater++;
            show("RIGHT", "Compare " + rating[j] + " with middle " + rating[i] + ".", () => build(j));
        }
        const add = leftLess * rightGreater + rightLess * leftGreater;
        total += add;
        show("COMBINE", "Middle " + rating[i] + " contributes " + add + " teams.", build);
    }
    mid = undefined;
    return show("COMPLETE", "Total teams = " + total, build, total);
}

export default {
    id: 1395, title, stageOnly: true,
    subtitle: "Fix the middle soldier and multiply compatible choices on the left and right.",
    fields: [
        {"key":"rating","type":"array","label":"Ratings","placeholder":"2,5,3,4,1"}
    ],
    presets: [
        {"name":"Mixed","input":{"rating":[2,5,3,4,1]}},
        {"name":"Descending","input":{"rating":[5,4,3,2,1]}},
        {"name":"Peak","input":{"rating":[1,3,2]}}
    ],
    randomInput() {
        const pool = Array.from({ length: 12 }, (_, i) => i + 1);
        return { rating: Array.from({ length: 6 }, () => pool.splice(roll(pool.length), 1)[0]) };
    },
    code: `class Solution {
public:
    int numTeams(vector<int>& rating) {
        int n = rating.size();
        int ans = 0;

        for (int i = 1; i < n - 1; ++i)
        {
            int left_less = 0, right_less = 0;
            int left_greater = 0, right_greater = 0;

            for (int j = 0; j < i; ++j)
            {
                if (rating[i] < rating[j])
                    ++ left_less;
                else
                    ++ left_greater;
            }

            for (int j = i + 1; j < n; ++j)
            {
                if (rating[i] < rating[j])
                    ++ right_less;
                else
                    ++ right_greater;
            }

            ans += left_less * right_greater + right_less * left_greater;
        }


        return ans;
    }
};`.split("\n"),
    trace
};
