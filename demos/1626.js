import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1626. Best Team With No Conflicts";
const roll = n => Math.floor(Math.random() * n);

function playback(caption) {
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
                const left = width === 420 ? 110 : 154;
                const space = width - left - 24;
                let top = 74;
                const bands = rows.map(([label, values, colors = []]) => {
                    const cells = values.length ? values : ["∅"];
                    const size = Math.max(35, ...cells.map(v => 16 + String(v).length * 9));
                    const cols = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 20;
                    top += 40 * Math.ceil(cells.length / cols) + 6;
                    return { label, cells, colors, cols, y };
                });
                const svg = createAtelierCanvas(width, top + 76, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawPill(svg, 118, 33, 198, 28, caption, { ...TONES.indigo, fontSize: 14 });
                drawCard(svg, 14, 66, width - 28, top - 60);
                for (const { label, cells, colors, cols, y } of bands) {
                    drawPill(svg, (left + 18) / 2, y, left - 26, 28, label, { ...TONES.indigo, fontSize: 13 });
                    const pitch = space / cols;
                    cells.forEach((v, i) => {
                        const tone = typeof colors === "string" ? colors : colors[i];
                        drawPill(svg, left + (i % cols + 0.5) * pitch, y + 40 * Math.floor(i / cols),
                            pitch - 4, 32, String(v), { ...(TONES[tone] ?? TONES.neutral), fontFamily: FONT_MONO,
                                fontSize: Math.min(15, (pitch - 12) / (0.62 * String(v).length || 1)) });
                    });
                }
                drawPill(svg, width / 2, top + 40, width - 28, 40, note, {
                    ...(done ? TONES.emerald : TONES.teal), fontSize: Math.min(width === 420 ? 14 : 17, (width - 56) / (note.length * 0.62))
                });
                host.appendChild(svg);
                if (width === 420 && host.parentElement?.style) host.parentElement.style.minWidth = "0";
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

function trace({ scores, ages }) {
    if (scores.length !== ages.length) throw Error("Pair every score with an age.");
    const show = playback("Team score DP");
    const players = ages.map((age, i) => [age, scores[i]]).sort(([a, x], [b, y]) => a - b || x - y);
    const dp = players.map(() => "·");
    let best = 0, i, j;
    function build() {
        const colors = players.map((_, k) => k === i ? "brass" : k === j ? "teal" : "neutral");
        return [["Age", players.map(p => p[0]), colors], ["Score", players.map(p => p[1]), colors],
            ["End here", dp, colors], ["Best", [best], "emerald"]];
    }
    show("SORT", "Order by age, then by increasing score.", build);
    for (i = 0; i < players.length; i++) {
        const score = players[i][1];
        dp[i] = score;
        j = -1;
        show("START", "Player " + i + " alone scores " + score + ".", build);
        for (j = 0; j < i; j++) {
            if (score < players[j][1]) show("CONFLICT", "A younger player scores more.", build);
            else {
                dp[i] = Math.max(dp[i], dp[j] + score);
                show("EXTEND", "Candidate = " + dp[j] + " + " + score + " = " + (dp[j] + score), build);
            }
        }
        best = Math.max(best, dp[i]);
        show("RECORD", "Best team ending here scores " + dp[i] + ".", build);
    }
    j = -1;
    return show("COMPLETE", "Highest team score = " + best, build, best);
}

export default {
    id: 1626, title, stageOnly: true,
    subtitle: "Sort by age and score. Extend each compatible team with the current player.",
    fields: [
        {"key":"scores","type":"array","label":"Scores","placeholder":"4,5,6,5"},
        {"key":"ages","type":"array","label":"Ages","placeholder":"2,1,2,1"}
    ],
    presets: [
        {"name":"Conflicts","input":{"scores":[4,5,6,5],"ages":[2,1,2,1]}},
        {"name":"Same age","input":{"scores":[8,3,5],"ages":[2,2,2]}},
        {"name":"One star","input":{"scores":[10,2,3],"ages":[1,2,3]}}
    ],
    randomInput() {
        return { scores: Array.from({ length: 5 }, () => 1 + roll(9)), ages: Array.from({ length: 5 }, () => 1 + roll(4)) };
    },
    code: `class Solution {
public:
    int bestTeamScore(vector<int>& scores, vector<int>& ages) {
        int n = scores.size();
        vector<pair<int, int>> p(n);
        vector<int> dp(n);
        int ret = 0;

        for (int i = 0; i < n; ++i)
            p[i] = {ages[i], scores[i]};

        // sorted by ages ascendingly
        sort(begin(p), end(p));

        // for each player i after sorting,
        for (int i = 0; i < n; ++i)
        {
            dp[i] = p[i].second;

            // for each player j that are younger or at the same age as player i,
            for (int j = 0; j < i; ++j)
                // if the score of player j is samller or equal to that of player i,
                // there won't be any conflict, hence we can safely include player j inside the team with player i.
                // then we find the maximum possible score of the team which player i belongs to.
                if (p[i].second >= p[j].second)
                    dp[i] = max(dp[i], dp[j] + p[i].second);

            ret = max(ret, dp[i]);
        }

        return ret;
    }
};`.split("\n"),
    trace
};
