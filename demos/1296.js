import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1296. Divide Array in Sets of K Consecutive Numbers";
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
                    const pitch = Math.min(230, space / columns);
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i % columns + 0.5) * pitch,
                        y + 48 * Math.floor(i / columns), pitch - 5, v, tones[i]));
                }
                pill(width / 2, top + 45, width - 32, note, done ? "emerald" : "teal", 44);
                host.appendChild(svg);
                if (width === 420 && host.parentElement?.style) host.parentElement.style.minWidth = "0";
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

function trace({ nums, k }) {
    if (!Number.isInteger(k) || k < 1) throw Error("Choose a positive group size.");
    const show = playback(), hit = new Map();
    for (const x of nums) hit.set(x, (hit.get(x) ?? 0) + 1);
    const keys = [...hit.keys()].sort((a, b) => a - b);
    let pos = 0, idx, count = 0, start, cursor = 0;
    function build() {
        const visible = keys.slice(Math.max(0, cursor - 2), cursor + 8);
        const colors = visible.map(x => x === idx ? hit.get(x) < 0 ? "crimson" : "brass"
            : hit.get(x) === 0 ? "teal" : "neutral");
        return [
            ["Key", visible, colors],
            ["Left", visible.map(x => hit.get(x)), colors],
            ["Group", count ? [start + " … " + (start + k - 1), "× " + count] : ["k = " + k], ["indigo", "teal"]]
        ];
    }
    show("COUNT", "Sort distinct keys and count their copies.", build);
    for (; pos < keys.length; pos++) {
        start = keys[pos];
        count = hit.get(start);
        if (!count) continue;
        for (let i = 0; i < k; i++) {
            idx = start + i;
            cursor = pos + i;
            if (!hit.has(idx)) keys.splice(cursor, 0, idx);
            const left = (hit.get(idx) ?? 0) - count;
            hit.set(idx, left);
            if (left < 0) {
                return show("SHORTAGE", "Missing " + (-left) + " copies of " + idx + ". Return false.", build, false);
            }
            show("SUBTRACT", "Take " + count + " copies of " + idx + " for this run.", build);
        }
    }
    idx = undefined;
    return show("COMPLETE", "Every copy belongs to a group. Return true.", build, true);
}

export default {
    id: 1296, title, stageOnly: true,
    subtitle: "Start every remaining copy of the smallest key in a consecutive group.",
    fields: [
        {key: "nums",type: "array",label: "Numbers",placeholder: "1,2,3,3,4,4,5,6"},
        {key: "k",type: "number",label: "Group size",placeholder: "4"}
    ],
    presets: [
        {name: "Overlapping runs",input: {nums: [1,2,3,3,4,4,5,6],k: 4}},
        {name: "Missing key",input: {nums: [1,2,4],k: 3}},
        {name: "Twin runs",input: {nums: [3,2,1,1,2,3],k: 3}}
    ],
    randomInput() {
        const k = 2 + roll(3), start = 1 + roll(8);
        return { nums: Array.from({length: 2*k}, (_, i) => start + i % k + (i >= k ? 1 : 0) + (i === 0 ? roll(2) : 0)), k };
    },
    trace,
    code: `class Solution {
public:
    bool isPossibleDivide(vector<int>& nums, int k) {
        map<int, int> hit;

        for (int x : nums)
            ++ hit[x];

        for (auto& p : hit)
        {
            if (p.second == 0)
                continue;

            int idx = p.first;
            int cnt = p.second;

            for (int i = 0; i < k; ++i, ++idx)
                if ((hit[idx] -= cnt) < 0)
                    return false;
        }

        return true;
    }
};`.split("\n")
};
