import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, TONES, FONT_MONO } from "../site/atelier_svg.js";

const title = "628. Maximum Product of Three Numbers";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    function show(phase, note, snapshot) {
        if (steps.length >= 100 && phase !== "COMPLETE") {
            truncated = true;
            return;
        }
        const state = snapshot();
        steps.push({ title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const mobile = globalThis.matchMedia?.("(max-width: 640px)").matches;
                const w = mobile ? 420 : 920;
                const svg = createAtelierCanvas(w, 420, note);
                drawAtelierHeader(svg, { title, width: w, badgeText: phase,
                    badgeTone: phase === "COMPLETE" ? "emerald" : "brass" });
                function pill(x, y, width, value, tone = "neutral", h = 34) {
                    drawPill(svg, x, y, width, h, String(value), {
                        ...TONES[tone], fontSize: mobile ? 15 : 17, fontFamily: FONT_MONO
                    });
                }
                drawCard(svg, 16, 65, w - 32, 420 - 143);
                draw({ svg, w, pill }, state);
                pill(w / 2, 420 - 41, w - 32, note, "teal", 44);
                host.appendChild(svg);
                if (mobile) queueMicrotask(() => {
                    if (host.parentElement) host.parentElement.style.minWidth = "0";
                });
            }
        }] });
    }
    function finish(result, note, snapshot) {
        show("COMPLETE", note, snapshot);
        Object.assign(steps.at(-1), { result, computationComplete: true });
        if (truncated) steps.at(-1).playbackTruncated = true;
        return steps;
    }
    return { show, finish };
}

function draw({ pill, w }, { cells, caption, total }) {
    pill(w / 2, 105, w - 64, caption, "indigo");
    const pitch = Math.min(96, (w - 50) / cells.length);
    cells.forEach(({ index, value, tag, tone }, i) => {
        const x = w / 2 + (i - (cells.length - 1) / 2) * pitch;
        pill(x, 157, pitch - 4, index);
        pill(x, 203, pitch - 4, value, tone, 48);
        if (tag) pill(x, 253, pitch - 4, tag, tone);
    });
    pill(w / 2, 303, w - 76, total, "teal");
}

function trace({ nums }) {
    if (nums.length < 3) throw Error("Enter at least three numbers.");
    const a = [...nums].sort((x, y) => x - y);
    const s = a.length;
    const high = [s - 1, s - 2, s - 3], mixed = [s - 1, 0, 1];
    const indices = s <= 8 ? [...a.keys()] : [0, 1, ...high.slice().reverse()];
    const { show, finish } = playback();
    function frame(selected, total) {
        return () => ({
            caption: selected.length ? selected.map(i => a[i]).join(" × ") : "Sorted values",
            total,
            cells: indices.map(index => ({ index, value: a[index],
                tag: selected.includes(index) ? "×" : "", tone: selected.includes(index) ? "brass" : "neutral" }))
        });
    }
    show("SORT", "Inspect both ends.", frame([], "Compare two triples"));
    const m = a[s - 1] * a[s - 2] * a[s - 3];
    show("HIGH", "Take the three largest.", frame(high, "m = " + m));
    const m2 = a[s - 1] * a[0] * a[1];
    show("MIXED", "Pair the two smallest.", frame(mixed, "m2 = " + m2));
    const best = Math.max(m, m2) || 0;
    return finish(best, "Return " + best, frame(m >= m2 ? high : mixed, "max(" + m + ", " + m2 + ")"));
}

export default {
    id: 628, title, stageOnly: true,
    subtitle: "Compare the three largest values with the largest times the two smallest.",
    fields: [
        {"key":"nums","type":"array","label":"Numbers","placeholder":"-10,-10,1,3,2"}
    ],
    presets: [
        {"name":"Negative pair","input":{"nums":[-10,-10,1,3,2]}},
        {"name":"All negative","input":{"nums":[-5,-4,-3,-2]}},
        {"name":"Exactly three","input":{"nums":[-1,0,2]}},
        {"name":"Positive triple","input":{"nums":[1,2,3,4]}}
    ],
    randomInput() {
        return { nums: Array.from({ length: 3 + roll(6) }, () => roll(41) - 20) };
    },
    code: `class Solution {
public:
    int maximumProduct(vector<int>& nums) {
        int s = nums.size();
\x20\x20\x20\x20\x20\x20\x20\x20
        sort(nums.begin(), nums.end());
\x20\x20\x20\x20\x20\x20\x20\x20
        int m = nums[s - 1] * nums[s - 2] * nums[s - 3];
        int m2 = nums[s - 1] * nums[0] * nums[1];
\x20\x20\x20\x20\x20\x20\x20\x20
        return max(m, m2);
    }
};`.split("\n"),
    trace
};
