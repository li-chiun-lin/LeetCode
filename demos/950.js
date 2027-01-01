import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "950. Reveal Cards In Increasing Order";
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
                const left = width === 420 ? 110 : 168;
                const height = 154 + rows.length * 56;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, height - 140);
                const pill = (x, y, w, text, tone = "neutral", h = 36) =>
                    drawPill(svg, x, y, w, h, text, { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                rows.forEach(([label, cells, colors = []], r) => {
                    const y = 99 + r * 56;
                    pill((left + 22) / 2, y, left - 30, label, "indigo", 30);
                    const pitch = (width - left - 26) / (cells.length || 1);
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i + 0.5) * pitch, y, pitch - 4, v, colors[i]));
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

function trace({ deck }) {
    if (!deck.length || new Set(deck).size !== deck.length) throw Error("Enter distinct cards.");
    const cards = [...deck].sort((a, b) => b - a), show = playback();
    const queue = [cards[0]], result = [];
    let i = 1;
    const side = cards[0] >= 10000 ? 2 : 3;
    const preview = a => a.length > 2 * side + 1 ? [...a.slice(0, side), "…", ...a.slice(-side)] : a;
    const build = () => [
        ["Waiting", preview(cards.slice(i)), ["indigo"]],
        ["Top →", preview(queue), ["brass"]],
        ["Output", preview(result), preview(result).map(() => "teal")]
    ];
    show("SEED", "Start with the largest card.", build);
    while (i < cards.length) {
        queue.unshift(queue.pop());
        show("ROTATE", "Move " + queue[0] + " from bottom to top.", build);
        queue.unshift(cards[i++]);
        show("PREPEND", "Place " + queue[0] + " on top.", build);
    }
    while (queue.length) {
        result.push(queue.shift());
        show("COPY", "Read " + result.at(-1) + " from the front.", build);
    }
    return show("COMPLETE", "Read the deck from left to right.", build, result);
}

export default {
    id: 950, title, stageOnly: true,
    subtitle: "Undo each reveal by rotating the last card to the front and prepending the next smaller card.",
    fields: [
        {"key":"deck","type":"array","label":"Unique cards","placeholder":"17,13,11,2,3,5,7"}
    ],
    presets: [
        {"name":"Mixed","input":{"deck":[17,13,11,2,3,5,7]}},
        {"name":"Pair","input":{"deck":[1,1000]}},
        {"name":"Ordered","input":{"deck":[1,2,3,4,5]}}
    ],
    randomInput() {
        const pool = Array.from({ length: 30 }, (_, i) => i + 1);
        return { deck: Array.from({ length: 6 }, () => pool.splice(roll(pool.length), 1)[0]) };
    },
    code: `class Solution {
public:
    vector<int> deckRevealedIncreasing(vector<int>& deck) {
        int n = deck.size();
        deque<int> que;
        sort(begin(deck), end(deck), greater<int>());
\x20\x20\x20\x20\x20\x20\x20\x20
        que.push_back(deck[0]);
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 1; i < n; ++i)
        {
            que.push_front(que.back());
            que.pop_back();
            que.push_front(deck[i]);
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 0; i < n; ++i)
        {
            deck[i] = que.front();
            que.pop_front();
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return deck;
    }
};`.split("\n"),
    trace
};
