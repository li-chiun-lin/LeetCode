import {
    PALETTE as P, TONES, FONT_MONO, svgEl, fitFontSize, drawPill, drawCard,
    drawArrowhead, createAtelierCanvas, drawAtelierHeader,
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

                function arc(x, y, end, bottom, bend, color = P.brassBright) {
                    const mid = [(x + end) / 2, (y + bottom) / 2 + bend];
                    svg.appendChild(svgEl("path", {
                        d: `M ${x} ${y} Q ${mid.join(" ")} ${end} ${bottom}`,
                        stroke: color, "stroke-width": 2, fill: "none",
                    }));
                    drawArrowhead(svg, mid, [end, bottom], color, 7, 4);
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

                paint(state, { svg, label, tile, pill, arc, metrics });
                drawCard(svg, 32, H - 91, 856, 73, TONES[badgeTone].border, 1.2);
                label(460, H - 68, title, 818, TONES[badgeTone].fg, 18);
                label(460, H - 41, note, 818, P.text, 15);
                host.appendChild(svg);
            },
        }],
    };
}

function paint({ values, mask, active, details, recent, height }, { svg, label, tile, pill, arc, metrics }) {
    const dx = Math.min(123, 716 / values.length);
    const x = i => 500 + (i - (values.length - 1) / 2) * dx;
    drawCard(svg, 32, 58, 856, 198);
    label(86, 103, "bit", 74, P.textMuted);
    label(86, 206, "value", 74, P.textMuted);
    values.forEach((v, i) => {
        const bit = mask >> i & 1;
        const tone = i === active ? "brass" : bit ? "teal" : "neutral";
        tile(x(i), 103, dx - 14, 38, bit, tone);
        if (bit) arc(x(i), 126, x(i), 181, 0, TONES[tone].fg);
        else if (i === active) pill(x(i), 154, 65, "skip");
        tile(x(i), 206, dx - 14, 42, v, tone);
    });
    metrics(299, details);
    recent.forEach((row, j) => {
        const y = 367 + Math.floor(j / 3) * 39;
        const x = 176 + j % 3 * 284;
        label(x - 115, y, `#${row.number}`, 47, P.textMuted, 14);
        tile(x + 22, y, 220, 33, `[${row.items.join(", ")}]`, "emerald", 15);
    });
}

const MAX_TRACE_STEPS = 130;

export default {
    stageOnly: true,
    id: 78,
    title: "78. Subsets — Bitmask Enumeration",
    subtitle:
        "Loops `i` from `0` to `bound - 1` ($2^n - 1$) and includes `nums[idx]` whenever the lowest bit of `mask` is `1`.",
    presets: [
        { name: "Example 1 ([1,2,3])", input: { nums: [1, 2, 3] } },
        { name: "Single Element", input: { nums: [0] } },
        { name: "Four Elements", input: { nums: [2, 4, 6, 8] } },
        { name: "Two Elements", input: { nums: [10, 20] } },
    ],
    fields: [
        {
            key: "nums",
            label: "nums (1 to 5 unique integers)",
            type: "array",
            placeholder: "1, 2, 3",
        },
    ],
    code: [
        "vector<vector<int>> result;",
        "int n = nums.size();",
        "int bound = 1 << n;",
        "for (int i = 0; i < bound; ++i) {",
        "    vector<int> subset;",
        "    int idx = 0;",
        "    int mask = i;",
        "    while (mask) {",
        "        if (mask & 1)",
        "            subset.push_back(nums[idx]);",
        "        ++idx;",
        "        mask >>= 1;",
        "    }",
        "    result.push_back(subset);",
        "}",
        "return result;",
    ],
    trace(input) {
        const nums = input?.nums;
        if (!Array.isArray(nums) || nums.length === 0) {
            throw new Error("nums must contain at least 1 integer.");
        }
        if (nums.length > 5) {
            throw new Error("Please enter at most 5 elements in nums (up to 32 subsets).");
        }
        if (!nums.every((x) => Number.isInteger(x))) {
            throw new Error("All elements in nums must be integers.");
        }
        if (new Set(nums).size !== nums.length) {
            throw new Error("All elements in nums must be unique.");
        }

        const n = nums.length;
        const bound = 1 << n;
        const result = [];
        const steps = [];
        let playbackTruncated = false;
        function emit(mask, active, subset, title, note, badge) {
            const done = badge === "RETURN";
            if (!done && steps.length >= MAX_TRACE_STEPS) {
                playbackTruncated = true;
                return;
            }
            const recent = (done ? result : result.slice(-3)).map((items, j, rows) => ({ items, number: result.length - rows.length + j + 1 }));
            const details = [["mask", mask, "indigo"], ["current subset", `[${subset.join(", ")}]`, "brass"], ["saved", `${result.length} / ${bound}`, "emerald"]];
            const vars = { mask, active, subset: subset.join(", "), count: result.length };
            if (done) vars.result = JSON.stringify(result);
            steps.push(frame(title, note, vars, { height: 436 + Math.ceil(recent.length / 3) * 39, values: nums, mask, active, details, recent },
                badge, done || badge === "SAVE" ? "emerald" : "brass"));
        }
        for (let i = 0; i < bound; ++i) {
            const subset = [];
            let idx = 0, mask = i;
            while (mask) {
                if (mask & 1) subset.push(nums[idx]);
                if (n <= 4 || !(mask >> 1)) emit(i, idx, subset, `Inspect bit ${idx}`,
                    `Bit zero is on the left. ${mask & 1 ? "Append the corresponding value." : "Leave this value out."} Shift the working mask right.`, "BIT");
                ++idx;
                mask >>= 1;
            }
            result.push(subset);
            emit(i, -1, subset, `Save subset ${i + 1}`, i ? "The scan has consumed all set bits. Advance to the next mask." :
                "Mask zero selects no values. Save the empty subset first.", "SAVE");
        }
        emit(bound - 1, -1, result.at(-1), `Return ${bound} subsets`, "Every mask has been visited once. The table shows all subsets in mask order.", "RETURN");
        Object.assign(steps.at(-1), { result, computationComplete: true, playbackTruncated });
        return steps;
    },
};
