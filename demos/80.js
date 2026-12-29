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

function paint({ nums, write, read, dest, done }, { svg, label, tile, pill, arc, metrics }) {
    const dx = Math.min(85, 802 / Math.max(1, nums.length));
    const x = j => 460 + (j - (nums.length - 1) / 2) * dx;
    drawCard(svg, 32, 58, 856, 228);
    if (!nums.length) label(460, 165, "∅   Empty input", 260);
    nums.forEach((v, j) => {
        const tone = !done && j === read ? "brass" : !done && j === dest - 2 ? "indigo" : j < write ? "emerald" : "neutral";
        tile(x(j), 144, dx - 4, 43, v, tone);
        label(x(j), 185, j, dx, P.textMuted, 12);
        if (!done && j === read) pill(x(j), 221, 56, "read");
        if (!done && j === dest) pill(x(j), 258, 57, "write", "teal");
    });
    if (!done) arc(x(read), 119, x(dest - 2), 119, -85, P.indigo);
    metrics(329, [["read", done ? "–" : read, "brass"], ["compare slot", done ? "–" : dest - 2, "indigo"], ["kept count", write, "emerald"]]);
}

export default {
    stageOnly: true,
    id: 80,
    title: "80. Remove Duplicates from Sorted Array II — Fast/Slow Pointers",
    subtitle:
        "Keeps at most two copies per value by comparing `nums[read]` against `nums[write - 2]` in one $O(n)$ in-place pass.",
    presets: [
        { name: "Example 1", input: { nums: [1, 1, 1, 2, 2, 3] } },
        { name: "Example 2", input: { nums: [0, 0, 1, 1, 1, 1, 2, 3, 3] } },
        { name: "Short Array", input: { nums: [1, 1] } },
        { name: "All Identical", input: { nums: [5, 5, 5, 5, 5] } },
    ],
    fields: [
        {
            key: "nums",
            label: "nums (non-decreasing integers)",
            type: "array",
            placeholder: "1, 1, 1, 2, 2, 3",
        },
    ],
    code: [
        "int write = 2;",
        "if (nums.size() <= 2)",
        "    return nums.size();",
        "for (int read = 2; read < nums.size(); ++read) {",
        "    if (nums[read] != nums[write - 2])",
        "        nums[write++] = nums[read];",
        "}",
        "return write;",
    ],
    trace(input) {
        const raw = input?.nums;
        if (!Array.isArray(raw)) {
            throw new Error("nums must be an array of integers.");
        }
        if (raw.length > 24) {
            throw new Error("Please enter at most 24 elements in nums for clear visualization.");
        }
        if (!raw.every((x) => Number.isInteger(x))) {
            throw new Error("All elements in nums must be integers.");
        }
        for (let i = 1; i < raw.length; i += 1) {
            if (raw[i] < raw[i - 1]) {
                throw new Error("nums must be sorted in non-decreasing order.");
            }
        }

        const nums = [...raw];
        const steps = [];
        let write = 2;
        function emit(read, dest, title, note, done = false) {
            const vars = { write, read, kept: nums.slice(0, write).join(", ") };
            steps.push(frame(title, note, vars, { height: 465, nums: [...nums], write, read, dest, done },
                done ? "RETURN" : "COMPARE", done ? "emerald" : "brass"));
        }
        if (nums.length <= 2) {
            write = nums.length;
            emit(-1, -1, `Return ${write}`, "At most two values are present. Keep the entire input.", true);
            Object.assign(steps.at(-1), { result: { k: write, nums: nums.slice(0, write) }, computationComplete: true, playbackTruncated: false });
            return steps;
        }
        for (let read = 2; read < nums.length; ++read) {
            const dest = write;
            if (nums[read] !== nums[write - 2]) {
                nums[write++] = nums[read];
                emit(read, dest, `Copy slot ${read} to ${dest}`, "The value differs from the one two places behind the write position. Extend the prefix.");
            } else {
                emit(read, dest, `Skip slot ${read}`, "The prefix already ends in two copies. Leave the write pointer in place.");
            }
        }
        emit(-1, -1, `Return ${write}`, "The green prefix contains at most two copies of every value.", true);
        Object.assign(steps.at(-1), { result: { k: write, nums: nums.slice(0, write) }, computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
