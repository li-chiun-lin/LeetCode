import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1125. Smallest Sufficient Team";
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
                const left = width === 420 ? 112 : 168;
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
                    const limit = Math.floor((w - 16) / 6);
                    drawPill(svg, x, y, w, h, text.length > limit ? text.slice(0, limit - 1) + "…" : text,
                        { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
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

export function trace({ req_skills, people }) {
    const skills = JSON.parse(req_skills), groups = JSON.parse(people);
    if (!Array.isArray(skills) || skills.length > 16 || !Array.isArray(groups))
        throw Error("Enter up to 16 skills and a list of people.");
    const show = playback(), id = new Map(skills.map((s, i) => [s, i]));
    const dp = Array(1 << skills.length);
    dp[0] = [];
    const bits = mask => mask.toString(2).padStart(skills.length, "0");
    const coverage = mask => skills.map((_, i) => mask & (1 << i) ? "emerald" : "neutral");
    groups.forEach((group, i) => {
        let cur = 0;
        for (const s of group) {
            if (!id.has(s)) throw Error("Use only required skills.");
            cur |= 1 << id.get(s);
        }
        for (let j = 0; j < dp.length; j++) {
            if (!dp[j]) continue;
            const cmb = cur | j;
            if (dp[cmb] && dp[cmb].length <= dp[j].length + 1) continue;
            const replace = !!dp[cmb];
            dp[cmb] = [...dp[j], i];
            show(replace ? "SHORTEN" : "COVER", "Add person " + i + " to team [" + dp[j] + "].", () => [
                ["Skills", skills, coverage(cmb)],
                ["Person " + i, group, group.map(() => "brass")],
                ["Bit OR", [bits(j), bits(cur), bits(cmb)], ["indigo", "brass", "emerald"]],
                ["Team", dp[cmb], dp[cmb].map(p => p === i ? "brass" : "teal")]
            ]);
        }
    });
    const result = dp.at(-1) ?? [];
    return show("COMPLETE", "Smallest team · " + result.length + " people", () => [
        ["Skills", skills, coverage(dp.length - 1)],
        ["Team", result, result.map(() => "emerald")]
    ], result);
}

export default {
    id: 1125, title, stageOnly: true,
    subtitle: "Each bit represents a skill. Replace a team only when the new team is smaller.",
    fields: [
        { key: "req_skills", type: "text", label: "Required skills (JSON)", placeholder: "[\"java\",\"nodejs\",\"reactjs\"]" },
        { key: "people", type: "text", label: "Skills by person (JSON)", placeholder: "[[\"java\"],[\"nodejs\"],[\"nodejs\",\"reactjs\"]]" }
    ],
    presets: [
        { name: "Overlapping skills", input: { req_skills: "[\"java\",\"nodejs\",\"reactjs\"]", people: "[[\"java\"],[\"nodejs\"],[\"nodejs\",\"reactjs\"]]" } },
        { name: "One expert", input: { req_skills: "[\"go\",\"sql\"]", people: "[[\"go\"],[\"sql\"],[\"go\",\"sql\"]]" } },
        { name: "Equal teams", input: { req_skills: "[\"a\",\"b\",\"c\"]", people: "[[\"a\",\"b\"],[\"b\",\"c\"],[\"a\",\"c\"]]" } }
    ],
    randomInput() {
        const skills = ["go","sql","css","java","php","rust"].slice(0, 2 + roll(5));
        const people = Array.from({ length: 5 }, () => skills.filter(() => roll(3) === 0));
        for (const s of skills) if (!people.some(p => p.includes(s))) people[roll(5)].push(s);
        return { req_skills: JSON.stringify(skills), people: JSON.stringify(people) };
    },
    code: `class Solution {
public:
    vector<int> smallestSufficientTeam(vector<string>& req_skills, vector<vector<string>>& people) {
        map<string, int> id;
        int n = req_skills.size();

        vector<vector<int>> dp(1 << n);
        vector<bool> visited(1 << n);
        visited[0] = true;

        for (int i = 0; i < n; ++i)
            id[req_skills[i]] = i;

        for (int i = 0; i < people.size(); ++i)
        {
            int cur = 0;

            for (auto& s : people[i])
                cur |= 1 << id[s];

            for (int j = 0; j < dp.size(); ++j)
            {
                if (! visited[j])
                    continue;

                int cmb = cur | j;

                if (! visited[cmb] || dp[cmb].size() > 1 + dp[j].size())
                {
                    dp[cmb] = dp[j];
                    dp[cmb].push_back(i);
                    visited[cmb] = true;
                }
            }
        }

        return dp.back();
    }
};`.split("\n"),
    trace
};
