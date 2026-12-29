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

function paint({ nums, pivot, a, b, done }, { svg, label, tile, pill, arc, metrics }) {
    const dx = Math.min(95, 806 / nums.length);
    const x = i => 460 + dx * (i - (nums.length - 1) / 2);
    const ranks = [...new Set(nums)].sort((u, v) => u - v);
    drawCard(svg, 32, 58, 856, 233);
    nums.forEach((value, i) => {
        const tone = done ? "emerald" : i === a || i === b ? "brass" : i > pivot ? "teal" : "neutral";
        const h = 12 + 68 * ranks.indexOf(value) / Math.max(1, ranks.length - 1);
        drawCard(svg, x(i) - dx * 0.31, 158 - h, dx * 0.62, h, TONES[tone].border, 1, TONES[tone].glow, 5);
        tile(x(i), 187, dx - 8, 42, value, tone);
        label(x(i), 225, i, dx, P.textMuted, 12);
        if (i === pivot) pill(x(i), 264, 59, "pivot", "indigo");
    });
    if (a >= 0 && b > a) arc(x(a), 76, x(b), 76, -26);
    metrics(334, [["pivot index", pivot < 0 ? "none" : pivot, "indigo"], ["suffix begins", pivot + 1], ["length", nums.length]]);
}

export default {
    stageOnly: true,
    id: 31,
    title: "31. Next Permutation",
    subtitle:
        "Illustrates `std::next_permutation`: locate rightmost ascending pivot, swap with smallest larger suffix element, and reverse the suffix.",
    presets: [
        { name: "Example 1", input: { nums: [1, 2, 3] } },
        { name: "Classic Pivot", input: { nums: [1, 3, 5, 4, 2] } },
        { name: "Wrap Around", input: { nums: [3, 2, 1] } },
        { name: "Duplicates", input: { nums: [1, 1, 5] } },
    ],
    fields: [
        { key: "nums", label: "nums (1 to 12 integers)", type: "array", placeholder: "1, 3, 5, 4, 2" },
    ],
    code: [
        "void nextPermutation(vector<int>& nums) {",
        "    next_permutation(begin(nums), end(nums));",
        "}",
    ],
    trace(input) {
        const raw = input?.nums;
        if (!Array.isArray(raw) || raw.length < 1 || raw.length > 12 || !raw.every((x) => Number.isInteger(x))) {
            throw new Error("nums must contain 1 to 12 integers.");
        }

        const nums = [...raw];
        const n = nums.length;
        const steps = [];
        let pivot = n - 2;
        function emit(title, note, badge, a = -1, b = -1) {
            const done = badge === "RETURN";
            steps.push(frame(title, note, { pivot, a, b, nums: nums.join(", ") },
                { height: 470, nums: [...nums], pivot, a, b, done }, badge, done ? "emerald" : "brass"));
        }
        emit("Inside next_permutation", "Scan from the right. Bar heights show relative order, including ties.", "SCAN");
        while (pivot >= 0 && nums[pivot] >= nums[pivot + 1]) {
            emit("Extend the descending suffix", "This pair cannot increase the permutation. Move left.", "SCAN", pivot, pivot + 1);
            --pivot;
        }
        if (pivot >= 0) {
            let succ = n - 1;
            while (nums[succ] <= nums[pivot]) {
                emit("Seek a larger successor", "Skip suffix values no larger than the pivot.", "SEARCH", pivot, succ);
                --succ;
            }
            [nums[pivot], nums[succ]] = [nums[succ], nums[pivot]];
            emit(`Swap indices ${pivot} and ${succ}`, "The rightmost larger value gives the smallest possible increase.", "SWAP", pivot, succ);
        } else {
            emit("Wrap to the first permutation", "There is no ascending pair. Reverse the entire sequence.", "WRAP");
        }
        for (let lo = pivot + 1, hi = n - 1; lo < hi; ++lo, --hi) {
            [nums[lo], nums[hi]] = [nums[hi], nums[lo]];
            emit(`Reverse slots ${lo} and ${hi}`, "Swap the outer suffix values and move inward.", "REVERSE", lo, hi);
        }
        emit("Return in place", "The suffix is now in its smallest possible order.", "RETURN");
        Object.assign(steps.at(-1), { result: nums, computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
