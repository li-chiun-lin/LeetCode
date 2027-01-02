import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1434. Number of Ways to Wear Different Hats to Each Other";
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

function trace({ hats }) {
    if (typeof hats === "string") hats = JSON.parse(hats);
    if (!Array.isArray(hats) || hats.length > 10 || hats.some(row => !Array.isArray(row) ||
        row.some(h => !Number.isInteger(h) || h < 1 || h > 40))) throw Error("Use up to ten lists with hat IDs 1–40.");
    const show = playback(), people = Array.from({ length: 41 }, () => []);
    const dp = Array(1 << hats.length).fill(0);
    dp[0] = 1;
    hats.forEach((row, p) => row.forEach(h => people[h].push(p)));
    const mask = i => i.toString(2).padStart(hats.length, "0");
    let h = 0;
    const changed = new Set();
    function build() {
        const states = [...changed, ...dp.map((_, i) => i).filter(i => dp[i] && !changed.has(i))];
        const visible = states.slice(0, 12);
        return [
            ["Eligible", (people[h] || []).map(p => "P" + p)],
            ["Mask→Ways", visible.map(i => mask(i) + " → " + dp[i]),
                visible.map(i => changed.has(i) ? "teal" : "neutral")],
            ["All set", [mask(dp.length - 1), dp.at(-1)], ["indigo", "emerald"]]
        ];
    }
    show("EMPTY MASK", "P0 uses the rightmost bit. Start with one way.", build);
    for (h = 1; h <= 40; ++h) {
        if (!people[h].length) continue;
        changed.clear();
        for (let way = dp.length - 1; way >= 0; --way) {
            for (const p of people[h]) {
                const bit = 1 << p;
                if (way & bit) continue;
                const next = way | bit;
                dp[next] = (dp[next] + dp[way]) % 1000000007;
                if (dp[way]) changed.add(next);
            }
        }
        show("HAT " + h, changed.size + " masks gain ways. Showing up to 12.", build);
    }
    return show("COMPLETE", "Full assignments = " + dp.at(-1), build, dp.at(-1));
}

export default {
    id: 1434, title, stageOnly: true,
    subtitle: "Process hats in order. Visit masks from high to low so each hat is assigned at most once.",
    fields: [
        {"key":"hats","type":"text","label":"Hat preferences by person (JSON)","placeholder":"[[3,4],[4,5],[5]]"}
    ],
    presets: [
        {"name":"Shared choice","input":{"hats":"[[3,4],[4,5],[5]]"}},
        {"name":"Interchangeable","input":{"hats":"[[1,2,3],[1,2,3],[1,2,3]]"}},
        {"name":"One hat","input":{"hats":"[[40],[40]]"}}
    ],
    randomInput() {
        const hats = Array.from({ length: 4 }, () => [1,2,3,4,5,6].filter(h => h === 6 || roll(2)));
        return { hats: JSON.stringify(hats) };
    },
    code: `class Solution {
public:
    int numberWays(vector<vector<int>>& hats) {
        vector<vector<int>> can_be_assigned_to(41);
        int n = size(hats);
        int m = 1e9 + 7;
        // the number of ways of assignment
        // when considering only some of the \`n' people.
        vector<int> dp(1 << n);

        // there is only 1 way when considering 0 people.
        dp[0] = 1;

        // hat \`h' can be assigned to people \`p'
        for (int p = 0; p < n; ++p)
            for (auto h : hats[p])
                can_be_assigned_to[h].push_back(p);

        // for each hat \`h',
        for (int h = 1; h <= 40; ++h)
            // for each possible \`way' of assignment,
            for (int way = size(dp) - 1; way >= 0; --way)
                // for each people \`p' that hat 'h' can be assigned to,
                for (auto p : can_be_assigned_to[h])
                    // if the current \`way' hasn't considered this people \`p',
                    if ((way & (1 << p)) == 0)
                        dp[way | (1 << p)] = (dp[way | (1 << p)] + dp[way]) % m;

        return dp.back();
    }
};`.split("\n"),
    trace
};
