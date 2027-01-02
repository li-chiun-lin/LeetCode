import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1494. Parallel Courses II";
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
        if (done) rows.push(["Return", [result], ["emerald"]]);
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 112 : 158;
                const space = width - left - 26;
                let top = 78;
                const bands = rows.map(([label, cells, tones = []]) => {
                    const size = Math.max(34, ...cells.map(v => String(v).length * 9 + 18));
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 22;
                    top += 44 * Math.max(1, Math.ceil(cells.length / columns)) + 4;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 84, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 56);
                function pill(x, y, w, value, tone = "neutral", h = 34) {
                    drawPill(svg, x, y, w, h, String(value), {
                        ...TONES[tone], fontFamily: FONT_MONO,
                        fontSize: Math.min(width === 420 ? 13 : 16, (w - 10) / (0.63 * String(value).length))
                    });
                }
                for (const { label, cells, tones, columns, y } of bands) {
                    pill((left + 22) / 2, y, left - 30, label, "indigo", 30);
                    const pitch = space / columns;
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i % columns + 0.5) * pitch,
                        y + 44 * Math.floor(i / columns), pitch - 5, v, tones[i]));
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

function trace({ n, relations, k }) {
    const edges = typeof relations === "string" ? JSON.parse(relations) : relations;
    if (!Number.isInteger(n) || n < 1 || n > 6 || !Number.isInteger(k) || k < 1 || k > n ||
        !Array.isArray(edges) || !edges.every(e => Array.isArray(e) && e.length === 2 &&
            e.every(x => Number.isInteger(x) && x >= 1 && x <= n)))
        throw Error("Use 1–6 courses, valid course pairs and a limit from 1 to n.");
    const show = playback(), size = 1 << n, full = size - 1;
    const pre = Array(n).fill(0), need = Array(size).fill(0), dp = Array(size).fill(n + 1);
    const courses = Array.from({ length: n }, (_, i) => i + 1);
    const members = mask => courses.filter(c => mask & (1 << (c - 1)));
    for (const [a, b] of edges) pre[b - 1] |= 1 << (a - 1);
    for (let mask = 0; mask < size; mask++)
        for (const c of members(mask)) need[mask] |= pre[c - 1];
    dp[0] = 0;
    const choice = Array(size).fill(0);
    const build = mask => {
        const take = choice[mask], rest = mask ^ take;
        return [
            ["Edges", edges.map(e => e.join("→"))],
            ["Courses", courses, courses.map(c => (1 << (c - 1)) & take ? "brass" :
                (1 << (c - 1)) & rest ? "neutral" : "teal")],
            ["Done", members(full ^ mask)],
            ["Take ≤ " + k, members(take), members(take).map(() => "brass")],
            ["Required", members(need[take])],
            ["DP", ["dp[" + mask + "]", take ? "1 + dp[" + rest + "]" : "base", dp[mask]], ["indigo", "neutral", "emerald"]]
        ];
    };
    show("BASE", "No courses left takes zero semesters.", () => build(0));
    for (let i = 1; i < size; i++) {
        for (let j = i; j; j = (j - 1) & i) {
            if (members(j).length <= k && ((i ^ full) & need[j]) === need[j] && dp[i ^ j] + 1 < dp[i]) {
                dp[i] = dp[i ^ j] + 1;
                choice[i] = j;
            }
        }
        if (choice[i]) show("SUBSETS", "Best first term for mask " + i.toString(2).padStart(n, "0"), () => build(i));
    }
    if (!choice[full]) throw Error("Prerequisites must be acyclic.");
    const plan = [];
    for (let i = full; i; i ^= choice[i]) plan.push(members(choice[i]).join("+"));
    return show("COMPLETE", "Minimum semesters = " + dp[full],
        () => [...build(full), ["Terms", plan]], dp[full]);
}

export default {
    id: 1494, title, stageOnly: true,
    subtitle: "For each remaining set, try a semester whose prerequisites are already complete.",
    fields: [
        {"key":"n","type":"number","label":"Courses (1–6)","placeholder":"4"},
        {"key":"relations","type":"text","label":"Prerequisites (JSON)","placeholder":"[[2,1],[3,1],[1,4]]"},
        {"key":"k","type":"number","label":"Semester limit","placeholder":"2"}
    ],
    presets: [
        {"name":"Converging paths","input":{"n":4,"relations":"[[2,1],[3,1],[1,4]]","k":2}},
        {"name":"Independent","input":{"n":5,"relations":"[]","k":2}},
        {"name":"Chain","input":{"n":3,"relations":"[[1,2],[2,3]]","k":3}}
    ],
    randomInput() {
        const n = 3 + roll(4), edges = [];
        for (let i = 1; i <= n; i++)
            for (let j = i + 1; j <= n; j++)
                if (!roll(3)) edges.push([i, j]);
        return { n, relations: JSON.stringify(edges), k: 1 + roll(n) };
    },
    code: `class Solution {
public:
    int minNumberOfSemesters(int n, vector<vector<int>>& relations, int k) {
        vector<int> prerequisite(n);

        for (auto& r : relations)
            prerequisite[r[1] - 1] |= 1 << (r[0] - 1);

        int ub = 1 << n;
        vector<int> set_of_prerequisite(ub);

        for (int course_of_a_semester = 0; course_of_a_semester < ub; ++course_of_a_semester)
            for (int course = 0; course < n; ++course)
                if (course_of_a_semester & (1 << course))
                    set_of_prerequisite[course_of_a_semester] |= prerequisite[course];

        vector<int> dp(ub, n + 1);
        dp[0] = 0;

        for (int i = 1; i < ub; ++i)
            for (int j = i; j; j = (j - 1) & i)
                if (__builtin_popcount(j) <= k &&
                    ((i ^ (ub - 1)) & set_of_prerequisite[j]) == set_of_prerequisite[j])
                    dp[i] = min(dp[i], dp[i ^ j] + 1);

        return dp.back();
    }
};`.split("\n"),
    trace
};
