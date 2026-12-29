import {
    PALETTE as P, TONES, FONT_MONO, svgEl, fitFontSize, drawPill, drawCard,
    drawArrowhead, createAtelierCanvas, drawAtelierHeader,
} from "../site/atelier_svg.js";

const W = 920;

function frame(activeLine, title, note, vars, state, badgeText, badgeTone = "brass") {
    return {
        activeLine, title, note, vars,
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

function paint({ a, b, m, n, write, source, done }, { svg, label, tile, pill, arc, metrics }) {
    const dx = Math.min(94, 716 / Math.max(1, a.length));
    const x = i => 510 + (i - (a.length - 1) / 2) * dx;
    drawCard(svg, 32, 58, 856, 270);
    function row(nums, y, p, name, first) {
        label(94, y, name, 92, P.text, 16);
        if (!nums.length) label(510, y, "∅", 60, P.textMuted, 22);
        nums.forEach((v, j) => {
            const fixed = first && j > write;
            const tone = fixed ? "emerald" : j === p ? "teal" : first && j === write ? "brass" : "neutral";
            tile(x(j), y, dx - 6, 44, !fixed && j > p ? "·" : v, tone);
            const cy = y + (first ? -43 : 43);
            if (j === p) pill(x(j), cy, dx - 3, first ? "p1" : "p2", "teal");
            else label(x(j), cy, j, dx, P.textMuted, 12);
        });
    }
    row(a, 138, m, "nums1", true);
    row(b, 248, n, "nums2", false);
    if (!done) {
        pill(x(write), 72, Math.max(48, dx - 4), "write");
        if (source === 1) {
            if (m === write) arc(x(m) - 13, 162, x(m) + 13, 162, 60);
            else arc(x(m), 162, x(write), 162, 64);
        }
        if (source === 2) arc(x(n), 224, x(write), 162, 14);
    }
    metrics(370, [["p1 / m", m], ["p2 / n", n], ["writeIdx", write, "brass"], ["fixed suffix", a.length - write - 1, "emerald"]]);
}

export default {
    stageOnly: true,
    id: 88,
    title: "88. Merge Sorted Array",
    subtitle:
        "Merges `nums1` and `nums2` from back to front using `writeIdx`, placing the larger tail element without overwriting unread values.",
    presets: [
        { name: "Example 1", input: { nums1: [1, 2, 3, 0, 0, 0], m: 3, nums2: [2, 5, 6], n: 3 } },
        { name: "Example 2 (Empty nums2)", input: { nums1: [1], m: 1, nums2: [], n: 0 } },
        { name: "Example 3 (m = 0)", input: { nums1: [0], m: 0, nums2: [1], n: 1 } },
        { name: "Interleaved", input: { nums1: [4, 5, 6, 0, 0, 0], m: 3, nums2: [1, 2, 3], n: 3 } },
    ],
    fields: [
        { key: "nums1", label: "nums1 (length m + n)", type: "array", placeholder: "1, 2, 3, 0, 0, 0" },
        { key: "m", label: "m (valid elements in nums1)", type: "number", placeholder: "3" },
        { key: "nums2", label: "nums2 (length n)", type: "array", placeholder: "2, 5, 6" },
        { key: "n", label: "n (elements in nums2)", type: "number", placeholder: "3" },
    ],
    code: [
        "void merge(vector<int>& nums1, int m, vector<int>& nums2, int n) {",
        "    int writeIdx = m + n - 1;",
        "    --m;",
        "    --n;",
        "    while (m >= 0 && n >= 0)",
        "        nums1[writeIdx--] = nums1[m] > nums2[n]",
        "            ? nums1[m--]",
        "            : nums2[n--];",
        "    while (m >= 0)",
        "        nums1[writeIdx--] = nums1[m--];",
        "    while (n >= 0)",
        "        nums1[writeIdx--] = nums2[n--];",
        "}",
    ],
    trace(input) {
        const raw1 = input?.nums1;
        const raw2 = input?.nums2;
        const mInit = input?.m;
        const nInit = input?.n;
        if (!Number.isInteger(mInit) || mInit < 0 || !Number.isInteger(nInit) || nInit < 0) {
            throw new Error("m and n must be non-negative integers.");
        }
        if (mInit + nInit > 16) {
            throw new Error("m + n must be at most 16.");
        }
        if (!Array.isArray(raw1) || raw1.length !== mInit + nInit || !raw1.every((v) => Number.isInteger(v))) {
            throw new Error("nums1 must contain exactly m + n integers.");
        }
        if (!Array.isArray(raw2) || raw2.length !== nInit || !raw2.every((v) => Number.isInteger(v))) {
            throw new Error("nums2 must contain exactly n integers.");
        }

        const nums1 = [...raw1];
        const nums2 = [...raw2];
        let m = mInit;
        let n = nInit;
        let writeIdx = m + n - 1;
        m -= 1;
        n -= 1;
        const steps = [];

        function emit(line, title, note, source = 0, done = false) {
            steps.push(frame(line, title, note, { m, n, writeIdx, source },
                { a: [...nums1], b: nums2, m, n, write: writeIdx, source, done, height: 504 },
                done ? "MERGED" : source ? "TRANSFER" : "TAILS", done ? "emerald" : "brass"));
        }
        if (writeIdx >= 0) emit(3, "Start at the last writable slot", "Dots mark spare or consumed slots. Green values are already in their final positions.");
        function move(first, line, reason) {
            const value = first ? nums1[m] : nums2[n];
            emit(line, "Write " + value + " from nums" + (first ? 1 : 2) + " to nums1[" + writeIdx + "]",
                reason + " Move the source and write pointers left.", first ? 1 : 2);
            nums1[writeIdx--] = first ? nums1[m--] : nums2[n--];
        }
        while (m >= 0 && n >= 0) {
            const first = nums1[m] > nums2[n];
            move(first, first ? 6 : 7, nums1[m] === nums2[n] ? "Take nums2 on ties." : "Take the larger tail.");
        }
        while (m >= 0) move(true, 9, "Keep the remaining nums1 value in place.");
        while (n >= 0) move(false, 11, "Copy the remaining nums2 tail.");
        emit(12, "All " + nums1.length + " positions are filled", "Read the merged values from left to right in nums1.", 0, true);
        Object.assign(steps.at(-1), { result: nums1, computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
