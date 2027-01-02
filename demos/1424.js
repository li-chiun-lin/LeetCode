import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, svgEl, fitFontSize, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1424. Diagonal Traverse II";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    return function show(phase, note, build, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 90) {
            truncated = true;
            return;
        }
        const snapshot = build();
        const rows = structuredClone(snapshot.slice(0, 24).map(([label, cells, tones = [], count]) =>
            cells.length <= 36 ? [label, cells, tones, count] :
                [label, [...cells.slice(0, 17), "…", ...cells.slice(-17)],
                    [...tones.slice(0, 17), "neutral", ...tones.slice(-17)]]));
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const mobile = width === 420;
                const left = mobile ? 106 : 154;
                const space = width - left - 26;
                let top = 76;
                const bands = rows.map(([label, cells, tones = [], count = cells.length]) => {
                    const size = Math.max(32, ...cells.map(v => String(v).length * 9 + 16));
                    const columns = Math.max(1, Math.min(count, Math.floor(space / size)));
                    const y = top + 22;
                    top += 44 * Math.max(1, Math.ceil(cells.length / columns)) + 6;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 80, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                svg.appendChild(svgEl("text", {
                    x: 24, y: 39, fill: TONES.brass.fg, "font-family": FONT_MONO,
                    "font-size": mobile ? 14 : 19, "font-weight": 700
                }, "1424 · Diagonal order"));
                drawCard(svg, 16, 64, width - 32, top - 56);
                function pill(x, y, w, value, tone = "neutral", h = 34) {
                    const text = String(value);
                    const limit = Math.max(2, Math.floor((w - 12) / 5.6));
                    drawPill(svg, x, y, w, h, text.length > limit ? text.slice(0, limit - 1) + "…" : text,
                        { ...TONES[tone], fontFamily: FONT_MONO, fontSize: fitFontSize(text, w - 12, mobile ? 14 : 17) });
                }
                for (const { label, cells, tones, columns, y } of bands) {
                    pill((left + 22) / 2, y, left - 32, label, "indigo", 30);
                    const pitch = space / columns;
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i % columns + 0.5) * pitch,
                        y + 44 * Math.floor(i / columns), pitch - 5, v, tones[i]));
                }
                pill(width / 2, top + 42, width - 32, note, done ? "emerald" : "teal", 42);
                host.appendChild(svg);
                if (mobile && host.parentElement) host.parentElement.style.minWidth = "0";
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

function trace({ nums }) {
    const show = playback();
    if (typeof nums === "string") nums = JSON.parse(nums);
    if (!Array.isArray(nums) || !nums.every(row => Array.isArray(row) && row.every(Number.isInteger)))
        throw Error("Enter an array of integer rows.");
    const triples = [], output = [];
    const columns = nums.reduce((size, row) => Math.max(size, row.length), 0);
    let diagonal = -1, column = -1, offset = 0;
    const build = () => [
        ...nums.map((row, i) => ["Row " + i, row,
            row.map((_, j) => i + j !== diagonal ? "neutral" : j === column ? "brass" : "teal"), columns]),
        ["Triples", triples.slice(offset, offset + 4).map(t => t.join(",")),
            triples.slice(offset, offset + 4).map(([d, j]) => d === diagonal && j === column ? "brass" : "neutral")],
        ["Output", output, output.map((_, i) => i === output.length - 1 ? "emerald" : "neutral")]
    ];
    for (let i = 0; i < nums.length; ++i) {
        for (let j = 0; j < nums[i].length; ++j) {
            diagonal = i + j;
            column = j;
            triples.push([diagonal, j, nums[i][j]]);
            offset = Math.max(0, triples.length - 4);
            show("COLLECT", "Diagonal " + i + " + " + j + " = " + diagonal + ", column " + j, build);
        }
    }
    triples.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]);
    diagonal = column = -1;
    offset = 0;
    show("SORT", "Sort by diagonal, then by column.", build);
    for (const [d, j, value] of triples) {
        diagonal = d;
        column = j;
        offset = output.length;
        output.push(value);
        show("READ", "Diagonal " + d + ", column " + j + " gives " + value + ".", build);
    }
    diagonal = column = -1;
    return show("COMPLETE", "Read " + output.length + " values in diagonal order.", build, output);
}

export default {
    id: 1424, title, stageOnly: true,
    subtitle: "Collect (row + column, column, value) triples. Sort them and read the values in order.",
    fields: [
        {"key":"nums","type":"text","label":"Jagged rows (JSON)","placeholder":"[[1,2,3,4],[5],[6,7],[8,9,10]]"}
    ],
    presets: [
        {"name":"Jagged","input":{"nums":"[[1,2,3,4],[5],[6,7],[8,9,10]]"}},
        {"name":"Square","input":{"nums":"[[1,2,3],[4,5,6],[7,8,9]]"}},
        {"name":"Single row","input":{"nums":"[[4,2,8]]"}}
    ],
    randomInput() {
        let value = 0;
        const rows = Array.from({ length: 4 }, () => Array.from({ length: 1 + roll(4) }, () => ++value));
        return { nums: JSON.stringify(rows) };
    },
    code: `class Solution {
public:
    vector<int> findDiagonalOrder(vector<vector<int>>& nums) {
        vector<vector<int>> ss;

        for (int i = 0; i < nums.size(); ++i)
            for (int j = 0; j < nums[i].size(); ++j)
                ss.push_back({i + j, j, nums[i][j]});

        sort(begin(ss), end(ss));

        vector<int> ret(ss.size());

        for (int i = 0; i < ss.size(); ++i)
            ret[i] = ss[i][2];

        return ret;
    }
};`.split("\n"),
    trace
};
