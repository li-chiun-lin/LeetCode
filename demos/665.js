import { createAtelierCanvas, drawAtelierHeader, drawPill, TONES, FONT_MONO } from "../site/atelier_svg.js";

const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    function show(phase, note, stats, paint) {
        if (steps.length >= 100 && phase !== "COMPLETE") {
            truncated = true;
            return;
        }
        steps.push({ title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const mobile = globalThis.matchMedia?.("(max-width: 640px)").matches;
                const width = mobile ? 420 : 920;
                const svg = createAtelierCanvas(width, 470, note);
                const tone = phase === "COMPLETE" ? "emerald" : "brass";
                drawAtelierHeader(svg, { width, title: "665. Non-decreasing Array", badgeText: phase, badgeTone: tone });
                function pill(x, y, w, value, color = "neutral", h = 34) {
                    drawPill(svg, x, y, w, h, value, { ...TONES[color], fontFamily: FONT_MONO, fontSize: 16 });
                }
                pill(mobile ? 126 : 218, 33, mobile ? 214 : 390, "One edit", "indigo", 28);
                pill(width / 2, 85, width - 44, stats, "teal", 40);
                paint((y, label, values, color, focus = 0) => {
                    const start = Math.max(0, Math.min(focus - 4, values.length - 9));
                    const cells = values.slice(start, start + 9);
                    const pitch = Math.min(100, (width - 34) / Math.max(1, cells.length));
                    const range = values.length > 9 ? "  [" + start + "…" + (start + 8) + "]" : "";
                    pill(width / 2, y - 36, 240, label + range, "indigo", 26);
                    cells.forEach((v, i) => pill(width / 2 + (i - (cells.length - 1) / 2) * pitch,
                        y, pitch - 4, v, color(start + i)));
                });
                pill(width / 2, 429, width - 36, note, tone, 46);
                host.appendChild(svg);
                if (mobile) queueMicrotask(() => {
                    if (host.parentElement) host.parentElement.style.minWidth = "0";
                });
            }
        }] });
    }
    function finish(result) {
        Object.assign(steps.at(-1), { result, computationComplete: true });
        if (truncated) steps.at(-1).playbackTruncated = true;
        return steps;
    }
    return { show, finish, get capped() { return truncated; } };
}

export default {
    id: 665,
    title: "665. Non-decreasing Array",
    subtitle: "Inspect each descent and use the preceding value to decide which endpoint to change.",
    stageOnly: true,
    fields: [
        {"key":"nums","type":"array","label":"Values","placeholder":"4,2,3"}
    ],
    presets: [
        {"name":"Lower left","input":{"nums":[4,2,3]}},
        {"name":"Raise right","input":{"nums":[2,5,1,6]}},
        {"name":"Second descent","input":{"nums":[3,4,2,3]}},
        {"name":"Already sorted","input":{"nums":[1,1,2,4]}}
    ],
    randomInput() {
        return { nums: Array.from({ length: 7 }, () => roll(10)) };
    },
    code: `class Solution {
public:
    bool checkPossibility(vector<int>& nums) {
        int cnt = 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 1; i < nums.size(); ++i)
        {
            if (nums[i - 1] > nums[i])
            {
                if (cnt ++)
                    return false;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
                if (i < 2 || nums[i - 2] <= nums[i])
                    nums[i - 1] = nums[i];
                else
                    nums[i] = nums[i - 1];
            }
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return true;
    }
};`.split("\n"),
    trace({ nums }) {
        const player = playback();
        const { show, finish } = player;
        const a = nums.slice();
        let cnt = 0;
        function frame(phase, note, i, edited) {
            if (player.capped && phase !== "COMPLETE") return;
            const copy = a.slice();
            show(phase, note, "Descents found = " + cnt, row => {
                row(180, "Original", nums, j => j === i || j === i - 1 ? "indigo" : "neutral", i);
                row(270, "Working array", copy, j => j === edited ? "brass" : j === i || j === i - 1 ? "teal" : "neutral", i);
                row(360, "Adjacent order", copy.map((v,j) => !j ? "·" : copy[j-1] > v ? ">" : "≤"),
                    j => j && copy[j-1] > copy[j] ? "crimson" : "neutral", i);
            });
        }
        frame("START", "Allow one change.");
        for (let i = 1; i < a.length; ++i) {
            if (a[i-1] > a[i]) {
                if (cnt++) {
                    frame("COMPLETE", "A second descent remains. Return false.", i);
                    return finish(false);
                }
                if (i < 2 || a[i-2] <= a[i]) {
                    a[i-1] = a[i];
                    frame("LOWER", "Lower the left value to " + a[i] + ".", i, i-1);
                } else {
                    a[i] = a[i-1];
                    frame("RAISE", "Raise the right value to preserve order.", i, i);
                }
            } else frame("SCAN", a[i-1] + " ≤ " + a[i] + ". Continue.", i);
        }
        frame("COMPLETE", "The array is non-decreasing. Return true.");
        return finish(true);
    }
};
