import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "985. Sum of Even Numbers After Queries";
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

function trace({ nums, queries }) {
    const values = nums.slice(), show = playback(), result = [];
    let sum = 0;
    for (const x of values) if (x % 2 === 0) sum += x;
    function rows(index = 0) {
        const start = Math.max(0, Math.min(index - 2, values.length - 6));
        const part = values.slice(start, start + 6);
        return [
            ["Index", part.map((_, i) => start + i), part.map((_, i) => start + i === index ? "brass" : "neutral")],
            ["Numbers", part, part.map(v => v % 2 ? "neutral" : "teal")],
            ["Even sum", [sum], ["teal"]],
            [result.length > 6 ? "Last 6" : "Answers", result.slice(-6)]
        ];
    }
    show("INITIAL SUM", "Teal values contribute to the sum.", () => rows(-1));
    for (const [delta, index] of JSON.parse(queries)) {
        const old = values[index];
        if (!Number.isInteger(delta) || !Number.isInteger(index) || old === undefined)
            throw Error("Use integer deltas and valid indices.");
        const b1 = old % 2, b2 = delta % 2;
        let note;
        if (b1) {
            if (b2) sum += old + delta;
            note = b2 ? "Odd becomes even. Add the new value." : "Still odd. Leave the sum unchanged.";
        } else {
            if (b2) sum -= old;
            else sum += delta;
            note = b2 ? "Even becomes odd. Remove the old value." : "Still even. Add just the delta.";
        }
        values[index] += delta;
        result.push(sum);
        show("QUERY " + result.length, note, () => [
            ["Update", [old + " + (" + delta + ") = " + values[index]], ["brass"]], ...rows(index)
        ]);
    }
    return show("COMPLETE", "Recorded one even sum per query.", () => rows(-1), result);
}

export default {
    id: 985, title, stageOnly: true,
    subtitle: "Update the even sum from the parity of the old value and the query delta.",
    fields: [
        {"key":"nums","type":"array","label":"Numbers","placeholder":"1,2,3,4"},
        {"key":"queries","type":"text","label":"Queries [delta, index] (JSON)","placeholder":"[[1,0],[-3,1],[-4,0],[2,3]]"}
    ],
    presets: [
        {"name":"Mixed parity","input":{"nums":[1,2,3,4],"queries":"[[1,0],[-3,1],[-4,0],[2,3]]"}},
        {"name":"Negative values","input":{"nums":[-2,-3],"queries":"[[3,0],[-1,1]]"}},
        {"name":"Same index","input":{"nums":[3],"queries":"[[2,0],[1,0],[4,0]]"}}
    ],
    randomInput() {
        return {
            nums: Array.from({ length: 5 }, () => roll(17) - 8),
            queries: JSON.stringify(Array.from({ length: 5 }, () => [roll(11) - 5, roll(5)]))
        };
    },
    code: `class Solution {
public:
    vector<int> sumEvenAfterQueries(vector<int>& nums, vector<vector<int>>& queries) {
        int sum = 0;

        // the sum of even elements
        for (int x : nums)
            if (x % 2 == 0)
                sum += x;

        vector<int> ret;

        for (auto& q : queries)
        {
            int b1 = nums[q[1]] % 2;
            int b2 = q[0] % 2;

            if (b1)
            {
                if (b2)
                    sum += nums[q[1]] + q[0];
                else
                    ;
            }
            else
            {
                if (b2)
                    sum -= nums[q[1]];
                else
                    sum += q[0];
            }

            nums[q[1]] += q[0];

            ret.push_back(sum);
        }

        return ret;
    }
};`.split("\n"),
    trace
};
