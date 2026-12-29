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
                const H = 435;
                const ariaLabel = [title, note, ...Object.entries(vars).map(([k, v]) => k + ": " + v)].join(". ");
                const svg = createAtelierCanvas(W, H, ariaLabel);
                const badgeIcon = badgeTone === "emerald" ? "check" : badgeTone === "crimson" ? "cross" : "right";
                drawAtelierHeader(svg, { title: "", subtitle: "", badgeText, badgeTone, badgeIcon, width: W });

                function label(x, y, value, width, color = P.text, size = 16) {
                    const str = String(value);
                    const shown = str.length > 99 ? str.slice(0, 96) + "…" : str;
                    const font = fitFontSize(shown, width, size, 9);
                    svg.appendChild(svgEl("text", {
                        x, y, fill: color, "font-size": font, "font-family": FONT_MONO,
                        "font-weight": 600, "text-anchor": "middle", "dominant-baseline": "central",
                        ...(shown.length * font * 0.63 > width ? { textLength: width, lengthAdjust: "spacingAndGlyphs" } : {}),
                    }, shown));
                }

                function tile(x, y, w, h, value, tone = "neutral", size = 18) {
                    const ink = TONES[tone];
                    drawCard(svg, x - w / 2, y - h / 2, w, h, ink.border, 1.4, ink.fill, 7);
                    label(x, y, value, w - 8, ink.fg, size);
                }

                function pill(x, y, w, value, tone = "brass") {
                    drawPill(svg, x, y, w, 23, value, { ...TONES[tone], fontFamily: FONT_MONO, fontSize: 12 });
                }

                function arc(x, y, end, bottom, bend, color = P.brassBright) {
                    const mid = [(x + end) / 2, (y + bottom) / 2 + bend];
                    const dest = [end, bottom];
                    svg.appendChild(svgEl("path", {
                        d: "M " + x + " " + y + " Q " + mid.join(" ") + " " + dest.join(" "),
                        stroke: color, "stroke-width": 2, fill: "none",
                    }));
                    drawArrowhead(svg, mid, dest, color, 7, 4);
                }

                function metrics(y, entries) {
                    const stride = 864 / entries.length;
                    entries.forEach(([name, value, tone = "teal"], i) => {
                        const x = 28 + (i + 0.5) * stride;
                        drawCard(svg, x - stride / 2 + 4, y - 33, stride - 8, 66);
                        label(x, y - 14, name, stride - 24, P.textMuted, 12);
                        label(x, y + 11, value, stride - 28, TONES[tone].fg, 20);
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

function paint({ nums, writeIdx, readIdx, k, moved }, { svg, label, tile, pill, arc, metrics }) {
    const marks = { [writeIdx]: ["W", "teal"], [readIdx]: [readIdx === writeIdx ? "R/W" : "R", "brass"] };
    const settled = nums.map((_, i) => i).slice(0, k);
    const dx = Math.min(85, 828 / Math.max(nums.length, 1));
    const x = j => 460 + (j + 0.5 - nums.length / 2) * dx;
    drawCard(svg, 32, 55, 856, 165);
    if (!nums.length) label(460, 133, "∅", 100);
    nums.forEach((v, j) => {
        const mark = marks[j];
        const tone = mark ? mark[1] : settled.includes(j) ? "emerald" : "neutral";
        tile(x(j), 133, dx - 7, 43, v, tone);
        label(x(j), 171, j, dx - 6, P.textMuted, 12);
        if (mark) pill(x(j), 88, dx - 4, mark[0], tone);
    });
    if (readIdx != null && readIdx !== writeIdx) arc(x(readIdx), 182, x(writeIdx), 182, 56, moved ? P.tealBright : P.brassBright);
    if (k) {
        const start = x(0) - dx / 2, end = x(k - 1) + dx / 2;
        svg.appendChild(svgEl("path", { d: "M " + start + " 226 v 8 H " + end + " v -8", fill: "none", stroke: P.tealBright, "stroke-width": 2 }));
    }
    metrics(290, [["unique prefix", k], ["readIdx", readIdx ?? "–", "brass"], ["writeIdx", writeIdx ?? "–"], ["unused slots", nums.length - k, "indigo"]]);
}

export default {
    stageOnly: true,
    id: 26,
    title: "26. Remove Duplicates from Sorted Array",
    subtitle:
        "Starts `readIdx` at `1` to compare against `nums[writeIdx]` (`writeIdx = 0`), copying each new unique value forward in-place.",
    presets: [
        { name: "Example 1", input: { nums: [1, 1, 2] } },
        { name: "Example 2", input: { nums: [0, 0, 1, 1, 1, 2, 2, 3, 3, 4] } },
        { name: "All Unique", input: { nums: [1, 2, 3, 4] } },
        { name: "All Same", input: { nums: [5, 5, 5, 5] } },
    ],
    fields: [
        { key: "nums", label: "nums (sorted integers)", type: "array", placeholder: "0, 0, 1, 1, 1, 2, 2, 3, 3, 4" },
    ],
    code: [
        "int removeDuplicates(int* nums, int numsSize) {",
        "    if (numsSize <= 1) return numsSize;",
        "    int writeIdx = 0;",
        "    for (int readIdx = 1; readIdx < numsSize; ++readIdx) {",
        "        if (nums[writeIdx] != nums[readIdx]) {",
        "            ++writeIdx;",
        "            nums[writeIdx] = nums[readIdx];",
        "        }",
        "    }",
        "    return writeIdx + 1;",
        "}",
    ],
    trace(input) {
        const raw = input?.nums;
        if (!Array.isArray(raw) || raw.length > 16 || !raw.every((x) => Number.isInteger(x))) {
            throw new Error("nums must contain 0 to 16 integers.");
        }
        for (let i = 1; i < raw.length; i += 1) {
            if (raw[i] < raw[i - 1]) {
                throw new Error("nums must be sorted in non-decreasing order.");
            }
        }

        const nums = [...raw];
        const steps = [];
        let writeIdx = 0;
        function emit(title, note, readIdx, moved, done = false) {
            const k = nums.length ? writeIdx + 1 : 0;
            const vars = { k, prefix: "[" + nums.slice(0, k).join(", ") + "]", ...(k ? { writeIdx } : {}), ...(readIdx == null ? {} : { readIdx }) };
            steps.push(frame(title, note, vars, { ...vars, nums: nums.slice(), moved }, done ? "RETURN" : moved ? "WRITE" : "SCAN", done ? "emerald" : "brass"));
        }
        if (nums.length > 1) {
            emit("Keep the first value", "The bracket marks the unique prefix. W points at its last element.");
            for (let readIdx = 1; readIdx < nums.length; ++readIdx) {
                const old = nums[writeIdx];
                if (old !== nums[readIdx]) {
                    ++writeIdx;
                    nums[writeIdx] = nums[readIdx];
                    emit("Write " + nums[readIdx] + " at index " + writeIdx, "The value differs from " + old + ". Advance W before copying R.", readIdx, true);
                } else emit("Skip " + old, "R equals the last unique value. Leave W in place.", readIdx, false);
            }
        }
        emit("Return " + (nums.length ? writeIdx + 1 : 0), nums.length <= 1 ? "At most one value. Return the input size." : "Only the first W + 1 slots belong to the result.", null, false, true);
        const k = nums.length ? writeIdx + 1 : 0;
        Object.assign(steps.at(-1), { result: { k, nums: nums.slice(0, k) }, computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
