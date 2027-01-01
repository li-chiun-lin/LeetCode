import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "982. Triples with Bitwise AND Equal To Zero";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false, pairs = 0, checks = 0;
    return function show(phase, note, build, result) {
        const done = result !== undefined;
        // Reserve half the playback for each pass.
        if (!done && (phase === "PAIR" ? ++pairs : ++checks) > 50) {
            truncated = true;
            return false;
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
        return done ? steps : true;
    };
}

function trace({ nums }) {
    if (!nums.every(v => Number.isInteger(v) && v >= 0 && v < 65536))
        throw Error("Use unsigned 16-bit integers.");
    const show = playback(), ij = new Int32Array(1 << 16);
    let count = 0, distinct = 0, recording = true;
    const bits = n => n.toString(2).padStart(16, "0").match(/.{4}/g);
    for (const i of nums) {
        for (const j of nums) {
            const mask = i & j;
            if (++ij[mask] === 1) distinct++;
            if (recording) recording = show("PAIR", "Increment the bucket for i & j.", () => [
                ["i = " + i, bits(i)], ["j = " + j, bits(j)],
                ["AND", bits(mask), Array(4).fill("brass")],
                ["Bucket", ["ij[" + mask + "] = " + ij[mask]], ["teal"]]
            ]);
        }
    }
    recording = true;
    for (const k of nums) {
        for (let p = 0; p < ij.length; p++) {
            const hit = (k & p) === 0;
            if (hit) count += ij[p];
            if (recording && ij[p]) recording = show(hit ? "ADD" : "SKIP", hit ? "No common bits. Add every pair in this bucket."
                : "A shared bit rules out the whole bucket.", () => [
                ["k = " + k, bits(k)], ["p = " + p, bits(p)],
                ["k & p", bits(k & p), Array(4).fill(hit ? "teal" : "crimson")],
                ["Triples", ["+" + (hit ? ij[p] : 0), count], ["brass", "teal"]]
            ]);
        }
    }
    return show("COMPLETE", "Count all ordered triples with zero AND.", () => [
        ["Pairs", [nums.length ** 2]], ["Masks", [distinct]], ["Triples", [count], ["emerald"]]
    ], count);
}

export default {
    id: 982, title, stageOnly: true,
    subtitle: "Count ordered pair masks, then test each mask against every third value.",
    fields: [
        {"key":"nums","type":"array","label":"Numbers from 0 to 65535","placeholder":"2,1,3"}
    ],
    presets: [
        {"name":"Three masks","input":{"nums":[2,1,3]}},
        {"name":"All zero","input":{"nums":[0,0,0]}},
        {"name":"Shared bit","input":{"nums":[5,7,1]}}
    ],
    randomInput() {
        return { nums: Array.from({ length: 5 }, () => roll(16)) };
    },
    code: `class Solution {
public:
    int countTriplets(vector<int>& nums) {
        vector<int> ij(1 << 16);

        for (auto i : nums)
            for (auto j : nums)
                ++ ij[i & j];

        int cnt = 0;

        for (auto k : nums)
            for (int p = 0; p < size(ij); ++p)
                if ((k & p) == 0)
                    cnt += ij[p];

        return cnt;
    }
};`.split("\n"),
    trace
};
