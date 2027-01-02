import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1535. Find the Winner of an Array Game";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    return function show(phase, note, build, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 100) return;
        const rows = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const mobile = globalThis.matchMedia?.("(max-width: 640px)").matches;
                const width = mobile ? 420 : 920;
                const left = mobile ? 114 : 164;
                const space = width - left - 26;
                let top = 76;
                const bands = rows.map(([label, cells, tones = []]) => {
                    if (!cells.length) cells = ["–"];
                    const size = Math.max(40, ...cells.map(v => String(v).length * 10 + 22));
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 23;
                    top += 46 * Math.ceil(cells.length / columns) + 6;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 84, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 56);
                function pill(x, y, w, value, tone = "neutral", h = 36) {
                    const fontSize = Math.min(mobile ? 14 : 17, (w - 14) / (0.63 * String(value).length));
                    drawPill(svg, x, y, w, h, String(value), { ...TONES[tone], fontFamily: FONT_MONO, fontSize });
                }
                for (const { label, cells, tones, columns, y } of bands) {
                    pill((left + 22) / 2, y, left - 32, label, "indigo", 30);
                    const pitch = space / columns;
                    cells.forEach((v, i) => pill(left + (i % columns + 0.5) * pitch,
                        y + 46 * Math.floor(i / columns), pitch - 5, v, tones[i]));
                }
                pill(width / 2, top + 45, width - 32, note, done ? "emerald" : "teal", 44);
                host.appendChild(svg);
                if (mobile && host.parentElement) host.parentElement.style.minWidth = "0";
            }
        }] };
        if (done) Object.assign(step, { result, computationComplete: true });
        steps.push(step);
        return steps;
    };
}

function trace({ arr, k }) {
    const show = playback();
    if (!arr.length || new Set(arr).size !== arr.length || k < 1) throw Error("Use distinct values and a positive target.");
    if (k >= arr.length) {
        const max = Math.max(...arr);
        return show("MAXIMUM", "k ≥ n. The maximum wins every later round.", () => [
            ["Array", arr, arr.map(x => x === max ? "emerald" : "neutral")], ["Target", [k]], ["Winner", [max]]
        ], max);
    }
    const queue = arr.slice(1);
    let winner = arr[0], wins = 0;
    const build = () => [
        ["Leader", [winner], ["emerald"]],
        ["Queue", queue, queue.map((_, i) => i === 0 ? "brass" : i === queue.length - 1 ? "teal" : "neutral")],
        ["Streak", [wins + " / " + k], ["indigo"]]
    ];
    show("START", "Gold marks the next challenger.", build);
    while (wins < k) {
        const a = queue.shift(), previous = winner;
        if (a > winner) {
            queue.push(winner);
            winner = a;
            wins = 1;
        } else {
            queue.push(a);
            wins++;
        }
        show(a > previous ? "NEW LEADER" : "DEFEND", winner + " beats " + queue.at(-1) + ". Loser moves to the back.", build);
    }
    return show("WINNER", winner + " reached " + k + " consecutive wins.", build, winner);
}

export default {
    id: 1535, title, stageOnly: true,
    subtitle: "Keep the winner in front and send each losing value to the back of the queue.",
    fields: [
        {"key":"arr","type":"array","label":"Distinct values","placeholder":"2,1,3,5,4,6,7"},
        {"key":"k","type":"number","label":"Consecutive wins","placeholder":"2"}
    ],
    presets: [
        {"name":"Changing lead","input":{"arr":[2,1,3,5,4,6,7],"k":2}},
        {"name":"Queue wraps","input":{"arr":[1,2,3,4],"k":3}},
        {"name":"Large target","input":{"arr":[3,2,1],"k":100}}
    ],
    randomInput() {
        const arr = Array.from(new Set(Array.from({ length: 10 }, () => 1 + roll(30)))).slice(0, 6);
        if (arr.length < 2) arr.push(31);
        return { arr, k: 1 + roll(arr.length) };
    },
    code: `class Solution {
public:
    int getWinner(vector<int>& arr, int k) {

        if (k >= arr.size())
            return *max_element(begin(arr), end(arr));

        queue<int> que;

        for (int x : arr)
            que.push(x);

        int cnt = 0;
        int winner = que.front();
        que.pop();

        while (cnt < k)
        {
            int a = que.front();
            que.pop();

            if (a > winner)
            {
                que.push(winner);
                winner = a;
                cnt = 1;
            }
            else
            {
                que.push(a);
                ++ cnt;
            }
        }

        return winner;
    }
};`.split("\n"),
    trace
};
