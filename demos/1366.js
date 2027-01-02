import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1366. Rank Teams by Votes";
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
        const rows = build();
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 108 : 160;
                const space = width - left - 24;
                let top = 76;
                const bands = rows.map(([label, cells, colors = []]) => {
                    const size = Math.max(40, ...cells.map(v => String(v).length * 9 + 22));
                    const cols = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 22;
                    top += 44 * Math.max(1, Math.ceil(cells.length / cols)) + 6;
                    return { label, cells, colors, cols, y };
                });
                const svg = createAtelierCanvas(width, top + 80, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 62, width - 32, top - 54);
                for (const { label, cells, colors, cols, y } of bands) {
                    drawPill(svg, (left + 20) / 2, y, left - 30, 30, label, { ...TONES.indigo, fontSize: 14 });
                    const pitch = space / cols;
                    cells.forEach((v, i) => drawPill(svg, left + (i % cols + 0.5) * pitch,
                        y + 44 * Math.floor(i / cols), pitch - 5, 34, v,
                        { ...(TONES[colors[i]] ?? TONES.neutral), fontFamily: FONT_MONO, fontSize: 16 }));
                }
                drawPill(svg, width / 2, top + 43, width - 32, 42, note,
                    { ...(done ? TONES.emerald : TONES.teal), fontSize: width === 420 ? 14 : 17 });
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

function trace({ votes }) {
    const ballots = JSON.parse(votes);
    if (!Array.isArray(ballots) || !ballots.length || !ballots.every(v => typeof v === "string" && /^[A-Z]+$/.test(v)
        && v.length === ballots[0].length && new Set(v).size === v.length && [...v].every(c => ballots[0].includes(c))))
        throw Error("Use permutations of the same uppercase teams.");
    const show = playback(), teams = [...ballots[0]], m = teams.length;
    const rank = Array.from({ length: 26 }, () => Array(m).fill(0));
    const counts = c => rank[c.charCodeAt(0) - 65];
    let label = "", active = "", pos = -1;
    function build() {
        const start = Math.max(0, Math.min(pos - 2, m - 5));
        const columns = teams.slice(start, start + 5).map((_, i) => start + i);
        const phaseIsVote = label === active;
        const visible = [...new Set([...active, ...teams])].slice(0, 7);
        return [
            ["Round", [label], ["brass"]],
            ["Place", columns.map(i => "#" + (i + 1)), columns.map(i => i === pos ? "brass" : "indigo")],
            ...visible.map(c => [c, columns.map(i => counts(c)[i]), columns.map(i =>
                i === pos && active.includes(c) ? "brass" : phaseIsVote && active[i] === c ? "teal" : "neutral")])
        ];
    }
    for (const vote of ballots) {
        for (let i = 0; i < m; i++) counts(vote[i])[i]++;
        active = vote;
        label = vote;
        show("TALLY", "Add one vote at each team’s listed position.", build);
    }
    teams.sort((a, b) => {
        active = a + b;
        label = a + " vs " + b;
        for (pos = 0; pos < m; pos++) {
            const diff = counts(b)[pos] - counts(a)[pos];
            if (diff) {
                show("COMPARE", (diff > 0 ? b : a) + " leads at position " + (pos + 1) + ".", build);
                return diff;
            }
        }
        pos = -1;
        show("TIE", "All positions tie. Use alphabetical order.", build);
        return a.charCodeAt(0) - b.charCodeAt(0);
    });
    active = "";
    pos = -1;
    label = teams.join("");
    return show("COMPLETE", "Final ranking · " + label, build, label);
}

export default {
    id: 1366, title, stageOnly: true,
    subtitle: "Count each team’s votes by position. Compare counts from first to last, then use alphabetical order.",
    fields: [
        {"key":"votes","type":"text","label":"Ballots (JSON)","placeholder":"[\"ABC\",\"ACB\",\"ABC\",\"ACB\",\"ACB\"]"}
    ],
    presets: [
        {"name":"Second place","input":{"votes":"[\"ABC\",\"ACB\",\"ABC\",\"ACB\",\"ACB\"]"}},
        {"name":"Full tie","input":{"votes":"[\"BAC\",\"ACB\",\"CBA\"]"}},
        {"name":"One ballot","input":{"votes":"[\"DCBA\"]"}}
    ],
    randomInput() {
        const teams = "ABCDE".slice(0, 3 + roll(3));
        const votes = Array.from({ length: 4 + roll(5) }, () => {
            const a = [...teams];
            for (let i = a.length - 1; i; i--) {
                const j = roll(i + 1);
                [a[i], a[j]] = [a[j], a[i]];
            }
            return a.join("");
        });
        return { votes: JSON.stringify(votes) };
    },
    code: `class Solution {
public:
    string rankTeams(vector<string>& votes) {
        int m = size(votes[0]);
        vector<vector<int>> rank(26, vector<int>(m));

        for (auto& v : votes)
            for (int r = 0; r < m; ++r)
                ++ rank[v[r] - 'A'][r];

        string ans = votes[0];

        sort(begin(ans), end(ans), [&](char a, char b)
        {
            for (int r = 0; r < m; ++r)
                if (rank[a - 'A'][r] != rank[b - 'A'][r])
                    return rank[a - 'A'][r] > rank[b - 'A'][r];

            return a < b;
        });

        return ans;
    }
};`.split("\n"),
    trace
};
