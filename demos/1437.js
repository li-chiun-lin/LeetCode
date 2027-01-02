import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1437. Check If All 1's Are at Least Length K Places Away";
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

function trace({ nums, k }) {
    if (nums.some(x => x !== 0 && x !== 1) || !Number.isInteger(k) || k < 0) throw Error("Use binary values and a nonnegative gap.");
    const show = playback();
    let i = 0, anchor = -1;
    function build() {
        const tones = nums.map((_, j) => j === i ? "brass" : j === anchor ? "indigo" :
            anchor >= 0 && j > anchor && j <= anchor + k ? "teal" : "neutral");
        return [
            ["Index", nums.map((_, j) => j), tones], ["Bits", nums, tones],
            ["Gap", ["k = " + k, "Last 1 @ " + (anchor < 0 ? "—" : anchor)]]
        ];
    }
    for (; i < nums.length; ++i) {
        if (!nums[i]) {
            show("SCAN", "Zero at index " + i + ". Keep scanning.", build);
            continue;
        }
        anchor = i;
        show("FOUND 1", "Check the next " + k + " positions.", build);
        for (let j = 0; j < k; ++j) {
            ++i;
            if (i >= nums.length) break;
            if (nums[i]) return show("TOO CLOSE", "Only " + j + " zeros between these ones.", build, false);
            show("CHECK", "Clear positions = " + (j + 1) + " of " + k, build);
        }
    }
    return show("COMPLETE", "All gaps pass.", build, true);
}

export default {
    id: 1437, title, stageOnly: true,
    subtitle: "After each 1, advance the same cursor through the next k positions. Stop on a second 1.",
    fields: [
        {"key":"nums","type":"array","label":"Binary values","placeholder":"1,0,0,1,0,0,1"},
        {"key":"k","type":"number","label":"Required zeros","placeholder":"2"}
    ],
    presets: [
        {"name":"Exact spacing","input":{"nums":[1,0,0,1,0,0,1],"k":2}},
        {"name":"Too close","input":{"nums":[1,0,1,0],"k":2}},
        {"name":"No restriction","input":{"nums":[1,1,0,1],"k":0}}
    ],
    randomInput() {
        return { nums: Array.from({ length: 9 }, () => roll(2)), k: roll(5) };
    },
    code: `class Solution {
public:
    bool kLengthApart(vector<int>& nums, int k) {
        for (int i = 0; i < nums.size(); ++i)
        {
            if (nums[i])
            {
                for (int j = 0; j < k; ++j)
                {
                    ++ i;
                    if (i < nums.size() && nums[i])
                        return false;
                }
            }
        }

        return true;
    }
};`.split("\n"),
    trace
};
