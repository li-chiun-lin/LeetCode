import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1439. Find the Kth Smallest Sum of a Matrix With Sorted Rows";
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

function trace({ mat, k }) {
    if (typeof mat === "string") mat = JSON.parse(mat);
    if (!Array.isArray(mat) || !mat.length || !mat[0]?.length || mat.some(row =>
        !Array.isArray(row) || row.length !== mat[0].length ||
        row.some((x, i) => !Number.isInteger(x) || x < row[i - 1])) ||
        !Number.isInteger(k) || k < 1) throw Error("Use sorted rows of equal width and a positive rank.");
    const show = playback(), idx = mat.map(() => 0), sums = [];
    const queue = [[mat.reduce((s, row) => s + row[0], 0), idx]];
    const visited = new Set([idx.join(",")]);
    let current = idx;
    function compare([s, a], [t, b]) {
        if (s !== t) return s - t;
        for (let i = 0; i < a.length; ++i) if (a[i] !== b[i]) return a[i] - b[i];
        return 0;
    }
    function build() {
        return [
            ...mat.map((row, i) => ["Row " + i, row, row.map((_, j) => j === current[i] ? "brass" : "neutral")]),
            ["Indices", current, current.map(() => "brass")],
            ["Next 4", queue.slice(0, 4).map(([s, id]) => s + " [" + id + "]"), ["teal"]],
            ["Popped", sums.slice(-10), sums.slice(-10).map((_, i, a) => i === a.length - 1 ? "emerald" : "neutral")]
        ];
    }
    show("SEED", "Start with column zero in every row.", build);
    while (sums.length < k) {
        if (!queue.length) return show("EMPTY", "No more combinations.", build, -1);
        const [s, id] = queue.shift();
        current = id;
        sums.push(s);
        show("POP", "Rank " + sums.length + " of " + k + " has sum " + s + ".", build);
        for (let i = 0; i < mat.length; ++i) {
            if (id[i] + 1 >= mat[0].length) continue;
            const next = [...id];
            ++next[i];
            const key = next.join(",");
            if (visited.has(key)) continue;
            queue.push([s - mat[i][id[i]] + mat[i][next[i]], next]);
            visited.add(key);
        }
        queue.sort(compare);
        show("EXPAND", queue.length + " choices queued after deduplication.", build);
    }
    return show("COMPLETE", "Sum at rank " + k + " = " + sums.at(-1), build, sums.at(-1));
}

export default {
    id: 1439, title, stageOnly: true,
    subtitle: "Pop the least sum, then advance one row index at a time. Distinct index vectors may tie.",
    fields: [
        {"key":"mat","type":"text","label":"Sorted rows (JSON)","placeholder":"[[1,3,11],[2,4,6]]"},
        {"key":"k","type":"number","label":"Rank (1-based)","placeholder":"5"}
    ],
    presets: [
        {"name":"Fifth choice","input":{"mat":"[[1,3,11],[2,4,6]]","k":5}},
        {"name":"Tied sums","input":{"mat":"[[1,1],[2,2]]","k":4}},
        {"name":"First choice","input":{"mat":"[[2,5],[4,8],[1,3]]","k":1}}
    ],
    randomInput() {
        const mat = Array.from({ length: 3 }, () =>
            Array.from({ length: 3 }, () => 1 + roll(9)).sort((a, b) => a - b));
        return { mat: JSON.stringify(mat), k: 1 + roll(9) };
    },
    code: `class Solution {
public:
    int kthSmallest(vector<vector<int>>& mat, int k) {
        int m = size(mat);
        int n = size(mat[0]);
        vector<int> idx(m);
        int sum = 0;

        for (int i = 0; i < m; ++i)
            sum += mat[i][0];

        set<vector<int>> visited;
        vector<int> ans;

        priority_queue<
            pair<int, vector<int>>,
            vector<pair<int, vector<int>>>,
            greater<>
        > pq;

        pq.push({sum, idx});
        visited.insert(idx);

        while (ans.size() < k)
        {
            if (pq.empty())
                return -1;

            auto [s, id] = pq.top();
            pq.pop();
            ans.push_back(s);

            for (int i = 0; i < m; ++i)
                if (id[i] + 1 < n)
                {
                    ++ id[i];
                    if (visited.count(id) == 0)
                    {
                        pq.push({s - mat[i][id[i] - 1] + mat[i][id[i]], id});
                        visited.insert(id);
                    }
                    -- id[i];
                }
        }

        return ans.back();
    }
};`.split("\n"),
    trace
};
