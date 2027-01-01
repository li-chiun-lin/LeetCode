import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "846. Hand of Straights";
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
        const { rows } = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const height = 158 + rows.length * 66;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, height - 140);
                const pill = (x, y, w, text, tone = "neutral", h = 36) =>
                    drawPill(svg, x, y, w, h, text, { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                const left = width === 420 ? 106 : 186;
                rows.forEach(([label, cells, tones = []], r) => {
                    const y = 106 + 66 * r;
                    pill((left + 22) / 2, y, left - 34, label, "indigo", 30);
                    const pitch = (width - left - 26) / (cells.length || 1);
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i + 0.5) * pitch, y,
                        pitch - 4, String(v), tones[i], 40));
                });
                pill(width / 2, height - 38, width - 32, note, done ? "emerald" : "teal", 44);
                host.appendChild(svg);
                if (width === 420) queueMicrotask(() => {
                    if (host.parentElement) host.parentElement.style.minWidth = "0";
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

function trace({ hand, groupSize }) {
    if (!hand.every(Number.isInteger) || !Number.isInteger(groupSize) || groupSize < 1)
        throw Error("Use integer cards and a positive group size.");
    const show = playback(), hit = new Map();
    if (hand.length % groupSize) return show("COMPLETE", "Uneven group sizes · false", () => ({ rows: [
        ["Cards", [hand.length]], ["Size", [groupSize]], ["Left", [hand.length % groupSize], ["crimson"]]
    ] }), false);
    for (const x of hand) hit.set(x, (hit.get(x) ?? 0) + 1);
    const keys = [...hit.keys()].sort((a, b) => a - b);
    let base, target;
    function build() {
        const all = [...hit.keys()].sort((a, b) => a - b);
        const start = Math.max(0, Math.min(all.indexOf(target) - 1, all.length - 4));
        const cards = all.slice(start, start + 4);
        const colors = cards.map(x => hit.get(x) < 0 ? "crimson" : x === target ? "brass" :
            x === base ? "teal" : "neutral");
        return { rows: [
            ["Card", cards, colors], ["Count", cards.map(x => hit.get(x)), colors],
            ["Run", [base ?? "–", "× " + (hit.get(base) ?? 0)], ["teal", "indigo"]],
            ["Size", [groupSize]]
        ] };
    }
    show("COUNT", "Visit distinct card values in ascending order.", build);
    for (const x of keys) {
        const count = hit.get(x);
        if (!count) continue;
        base = target = x;
        show("START", "Start " + count + " groups at " + x + ".", build);
        for (let i = 1; i < groupSize; ++i) {
            target = x + i;
            hit.set(target, (hit.get(target) ?? 0) - count);
            if (hit.get(target) < 0) return show("COMPLETE", "Too few copies of " + target + " · false", build, false);
            show("RESERVE", "Subtract " + count + " from the count of " + target + ".", build);
        }
    }
    return show("COMPLETE", "All groups supplied · true", build, true);
}

export default {
    id: 846, title, stageOnly: true,
    subtitle: "Use the smallest unprocessed count to start that many consecutive groups at once.",
    fields: [
        {"key":"hand","label":"Cards","type":"array","placeholder":"1,2,3,6,2,3,4,7,8"},
        {"key":"groupSize","label":"Group size","type":"number","placeholder":"3"}
    ],
    presets: [
        {"name":"Three runs","input":{"hand":[1,2,3,6,2,3,4,7,8],"groupSize":3}},
        {"name":"Shortage","input":{"hand":[1,1,2,3,3,4],"groupSize":3}},
        {"name":"Remainder","input":{"hand":[1,2,3,4,5],"groupSize":4}}
    ],
    randomInput() {
        const k = 2 + roll(3), a = roll(5), b = roll(5);
        return { hand: Array.from({ length: 2*k }, (_, i) => (i < k ? a : b) + i % k), groupSize: k };
    },
    code: `class Solution {
public:
    bool isNStraightHand(vector<int>& hand, int groupSize) {
        int n = hand.size();

        // check length
        if (n % groupSize)
            return false;

        // count the number of each element
        map<int, int> hit;

        for (int x : hand)
            ++ hit[x];

        // for each different element
        for (auto& h : hit)
        {
            if (h.second == 0)
                continue;

            // check if there are enough consecutive cards
            for (int i = 1; i < groupSize; ++i)
                if ((hit[h.first + i] -= h.second) < 0)
                    return false;

            // we might choose to remove the current card
            // but why bother.
            // h.second = 0;
        }

        return true;
    }
};`.split("\n"),
    trace
};
