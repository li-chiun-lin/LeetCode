import {
    PALETTE as P, TONES, FONT_MONO, svgEl, fitFontSize, drawPill, drawCard,
    createAtelierCanvas, drawAtelierHeader,
} from "../site/atelier_svg.js";

const W = 920;

function frame(title, note, vars, state, badgeText, badgeTone = "brass") {
    return {
        title, note, vars,
        views: [{
            type: "custom", frameless: true,
            render(host) {
                const H = state.height;
                const ariaLabel = [title, note, ...Object.entries(vars).map(([k, v]) => `${k} = ${v}`)].join(". ");
                const svg = createAtelierCanvas(W, H, ariaLabel);
                const badgeIcon = badgeTone === "emerald" ? "check" : badgeTone === "crimson" ? "cross" : "right";
                drawAtelierHeader(svg, { title: "", subtitle: "", badgeText, badgeTone, badgeIcon, width: W });

                function label(x, y, value, width, color = P.text, size = 16) {
                    const str = String(value);
                    const font = fitFontSize(str, width, size, 10);
                    svg.appendChild(svgEl("text", {
                        x, y, fill: color, "font-size": font, "font-family": FONT_MONO,
                        "font-weight": 600, "text-anchor": "middle", "dominant-baseline": "central",
                        ...(str.length * font * 0.64 > width ? { textLength: width, lengthAdjust: "spacingAndGlyphs" } : {}),
                    }, str));
                }

                function tile(x, y, w, h, value, tone = "neutral", size = 19) {
                    const ink = TONES[tone];
                    drawCard(svg, x - w / 2, y - h / 2, w, h, ink.border, 1.3, ink.fill, 6);
                    label(x, y, value, w - 6, ink.fg, size);
                }

                function pill(x, y, w, value, tone = "brass") {
                    drawPill(svg, x, y, w, 23, value, { ...TONES[tone], fontFamily: FONT_MONO, fontSize: 12 });
                }

                function metrics(y, entries) {
                    const stride = 864 / entries.length;
                    entries.forEach(([name, value, tone = "teal"], i) => {
                        const x = 28 + (i + 0.5) * stride;
                        drawCard(svg, x - stride / 2 + 4, y - 31, stride - 8, 62);
                        label(x, y - 13, name, stride - 24, P.textMuted, 12);
                        label(x, y + 11, value, stride - 24, TONES[tone].fg, 19);
                    });
                }

                paint(state, { svg, label, tile, pill, metrics });
                drawCard(svg, 32, H - 91, 856, 73, TONES[badgeTone].border, 1.2);
                label(460, H - 68, title, 818, TONES[badgeTone].fg, 18);
                label(460, H - 41, note, 818, P.text, 15);
                host.appendChild(svg);
            },
        }],
    };
}

function paint({ nums, i, start, lo, hi, currentMax, globalMax, done }, { svg, label, tile, pill, metrics }) {
    const dx = Math.min(88, 806 / nums.length);
    const x = j => 460 + (j - (nums.length - 1) / 2) * dx;
    const scale = Math.max(1, ...nums.map(Math.abs));
    drawCard(svg, 32, 58, 856, 313);
    drawCard(svg, 54, 181, 812, 1, P.borderStrong, 0, P.borderStrong);
    nums.forEach((v, j) => {
        const h = Math.abs(v / scale) * 68;
        const color = v < 0 ? P.crimsonBright : P.tealBright;
        drawCard(svg, x(j) - dx * 0.32, v < 0 ? 182 : 181 - h, dx * 0.64, Math.max(h, 1), color, 0, color, 3);
        const tone = j === i && !done ? "brass" : j >= lo && j <= hi ? "emerald" :
            j >= start && j <= i && !done ? "indigo" : "neutral";
        tile(x(j), 281, dx - 3, 36, v, tone, 16);
        label(x(j), 316, j, dx, P.textMuted, 12);
        if (j === i && !done) pill(x(j), 83, 44, "i");
    });
    if (!done) drawCard(svg, x(start) - dx / 2, 333, dx * (i - start + 1), 5, P.indigo, 0, P.indigo, 2);
    drawCard(svg, x(lo) - dx / 2, 348, dx * (hi - lo + 1), 5, P.emerald, 0, P.emerald, 2);
    metrics(414, [[`ending at ${i}  [${start}, ${i}]`, currentMax, "indigo"], [`best  [${lo}, ${hi}]`, globalMax, "emerald"]]);
}

export default {
    stageOnly: true,
    id: 53,
    title: "53. Maximum Subarray — Kadane's Algorithm",
    subtitle:
        "Updates `currentMax = max(nums[i], currentMax + nums[i])` and `globalMax = max(currentMax, globalMax)` in a single $O(n)$ scan.",
    presets: [
        { name: "Example 1", input: { nums: [-2, 1, -3, 4, -1, 2, 1, -5, 4] } },
        { name: "All Negative", input: { nums: [-5, -2, -8, -1] } },
        { name: "All Positive", input: { nums: [3, 2, 5, 1] } },
        { name: "Single Element", input: { nums: [7] } },
    ],
    fields: [
        {
            key: "nums",
            label: "nums (comma-separated integers)",
            type: "array",
            placeholder: "-2, 1, -3, 4, -1, 2, 1, -5, 4",
        },
    ],
    code: [
        "int maxSubArray(int* nums, int numsSize) {",
        "    int globalMax = nums[0];",
        "    int currentMax = nums[0];",
        "    for (int i = 1; i < numsSize; ++i) {",
        "        currentMax = max(nums[i], currentMax + nums[i]);",
        "        globalMax = max(currentMax, globalMax);",
        "    }",
        "    return globalMax;",
        "}",
    ],
    trace(input) {
        const nums = input?.nums;
        if (!Array.isArray(nums) || nums.length === 0) {
            throw new Error("nums must contain at least 1 integer.");
        }
        if (nums.length > 30) {
            throw new Error("Please enter at most 30 elements in nums.");
        }
        if (!nums.every((x) => Number.isInteger(x))) {
            throw new Error("All elements in nums must be integers.");
        }
        const steps = [];
        let currentMax = nums[0], globalMax = nums[0];
        let start = 0, lo = 0, hi = 0;
        function emit(i, title, note, badge) {
            const done = badge === "RETURN";
            const vars = { i, currentMax, globalMax, start, lo, hi };
            steps.push(frame(title, note, vars, { ...vars, height: 550, nums, done }, badge, done || badge === "NEW BEST" ? "emerald" : "brass"));
        }
        emit(0, "Seed both sums with the first value", "Blue tracks the best suffix ending here. Green tracks the best interval overall.", "START");
        for (let i = 1; i < nums.length; ++i) {
            const extended = currentMax + nums[i];
            const restart = nums[i] > extended;
            if (restart) start = i;
            currentMax = Math.max(nums[i], extended);
            const improved = currentMax > globalMax;
            if (improved) {
                lo = start;
                hi = i;
            }
            globalMax = Math.max(currentMax, globalMax);
            emit(i, restart ? `Restart at ${i}` : `Extend through ${i}`,
                `max(${nums[i]}, ${extended}) = ${currentMax}. ${improved ? "Save this interval as the new best." : "Keep the previous best interval."}`,
                improved ? "NEW BEST" : "SCAN");
        }
        emit(nums.length - 1, `Return ${globalMax}`, `The green interval from ${lo} through ${hi} has the largest sum.`, "RETURN");
        Object.assign(steps.at(-1), { result: globalMax, computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
