import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "881. Boats to Save People";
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
                const height = 158 + rows.length * 60;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, height - 140);
                const pill = (x, y, w, text, tone = "neutral", h = 36) =>
                    drawPill(svg, x, y, w, h, text, { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                const left = width === 420 ? 122 : 186;
                rows.forEach(([label, cells, tones = []], r) => {
                    const y = 103 + 60 * r;
                    pill((left + 22) / 2, y, left - 34, label, "indigo", 30);
                    const pitch = (width - left - 26) / (cells.length || 1);
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i + 0.5) * pitch, y,
                        pitch - 4, String(v), tones[i], 40));
                });
                pill(width / 2, height - 38, width - 32, note, done ? "emerald" : "teal", 44);
                host.appendChild(svg);
                if (width === 420) queueMicrotask(() => {
                    if (host.parentElement?.style) host.parentElement.style.minWidth = "0";
                });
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

function trace({ people, limit }) {
    if (!Number.isInteger(limit) || limit < 1 || limit > 30000 || !people.every(w => Number.isInteger(w) && w > 0 && w <= limit))
        throw Error("Use positive weights within the boat limit (1–30000).");
    const show = playback(), hit = new Map();
    const count = w => hit.get(w) ?? 0;
    let l = 1, r = 0, boats = 0;
    for (const w of people) {
        hit.set(w, count(w) + 1);
        r = Math.max(r, w);
    }
    const build = () => [
        ["Limit", [limit]], ["Weights", [l, r], ["indigo", "brass"]],
        ["Remain", [count(l), count(r)], ["indigo", "brass"]], ["Boats", [boats], ["teal"]]
    ];
    show("COUNT", "Start at weight 1 and the heaviest weight.", build);
    while (l < r) {
        if (!count(l)) l++;
        else if (!count(r)) r--;
        else if (l + r > limit) {
            const m = count(r);
            boats += m;
            hit.set(r, 0);
            show("SOLO", "Send " + m + " alone at weight " + r + ".", build);
            r--;
        } else {
            const m = Math.min(count(l), count(r));
            hit.set(l, count(l) - m);
            hit.set(r, count(r) - m);
            boats += m;
            show("PAIR", "Send " + m + " pairs weighing " + (l + r) + " each.", build);
        }
    }
    const extra = l + l > limit ? count(l) : Math.floor((count(l) + 1) / 2);
    boats += extra;
    return show("COMPLETE", "Minimum boats · " + boats, () => [
        ["Weight", [l]], ["Final load", [count(l) + " people", extra + " boats"]], ["Total", [boats], ["emerald"]]
    ], boats);
}

export default {
    id: 881, title, stageOnly: true,
    subtitle: "Track counts at the lightest and heaviest weights and dispatch boats in batches.",
    fields: [
        {key: "people", type: "array", label: "Weights", placeholder: "3, 2, 2, 1"},
        {key: "limit", type: "number", label: "Boat capacity", placeholder: "3"}
    ],
    presets: [
        {name: "Mixed loads", input: {people: [3, 2, 2, 1], limit: 3}},
        {name: "Batch pairs", input: {people: [1, 1, 4, 4], limit: 5}},
        {name: "Same weight", input: {people: [2, 2, 2], limit: 4}}
    ],
    randomInput() {
        const limit = 3 + roll(7);
        return { people: Array.from({ length: 8 }, () => 1 + roll(limit)), limit };
    },
    code: `class Solution {
public:
    int numRescueBoats(vector<int>& people, int limit) {
        map<int, int> hit;
        int cnt = 0;
        int heaviest = 0;

        for (int w : people)
        {
            ++ hit[w];
            heaviest = max(heaviest, w);
        }

        int l = 1;
        int r = heaviest;

        while (l < r)
        {
            if (hit[l] == 0)
                ++ l;
            else if (hit[r] == 0)
                -- r;
            else
            {
                if (l + r > limit)
                {
                    cnt += hit[r];
                    hit[r] = 0;
                    -- r;
                }
                else
                {
                    int m = min(hit[l], hit[r]);
                    hit[l] -= m;
                    hit[r] -= m;
                    cnt += m;
                }
            }
        }

        if (l + l > limit)
            cnt += hit[l];
        else
            cnt += (hit[l] + 1) / 2;

        return cnt;
    }
};`.split("\n"),
    trace
};
