import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, TONES, FONT_MONO } from "../site/atelier_svg.js";

const title = "752. Open the Lock";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    function show(phase, note, snapshot) {
        if (steps.length >= 100 && phase !== "COMPLETE") {
            truncated = true;
            return;
        }
        const state = snapshot();
        steps.push({ title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const mid = width / 2;
                const svg = createAtelierCanvas(width, 432, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase,
                    badgeTone: phase === "COMPLETE" ? "emerald" : "brass" });
                function pill(x, y, size, value, tone = "neutral", h = 34) {
                    drawPill(svg, x, y, size, h, String(value), {
                        ...TONES[tone], fontSize: width === 420 ? 15 : 17, fontFamily: FONT_MONO
                    });
                }
                drawCard(svg, 16, 65, width - 32, 289);
                function row(y, values, tone, h = 36) {
                    const pitch = Math.min(106, (width - 52) / values.length);
                    values.forEach((v, i) => pill(mid + (i - (values.length - 1) / 2) * pitch,
                        y, pitch - 4, v, tone(i), h));
                }
                draw({ mid, pill, row }, state);
                pill(width / 2, 391, width - 32, note, phase === "COMPLETE" ? "emerald" : "teal", 44);
                host.appendChild(svg);
                if (width === 420) queueMicrotask(() => {
                    if (host.parentElement?.style) host.parentElement.style.minWidth = "0";
                });
            }
        }] });
    }
    function finish(result, note, snapshot) {
        show("COMPLETE", note, snapshot);
        Object.assign(steps.at(-1), { result, computationComplete: true });
        if (truncated) steps.at(-1).playbackTruncated = true;
        return steps;
    }
    return { show, finish };
}

function draw({ mid, pill, row }, { target, code, turns, size, next, blocked }) {
    pill(mid, 102, 280, "Target " + target + "   ·   Turns " + turns, "indigo");
    row(169, [...code], i => blocked ? "crimson" : code[i] === target[i] ? "emerald" : "brass", 64);
    pill(mid, 244, 264, "Queue size " + size, "teal");
    if (next.length) row(302, next, i => i === 0 ? "brass" : "neutral");
    else pill(mid, 302, 190, blocked ? "Blocked" : "Queue empty", blocked ? "crimson" : "neutral");
}

function trace({ deadends, target }) {
    if (typeof deadends === "string") deadends = JSON.parse(deadends);
    if (![...deadends, target].every(s => /^\d{4}$/.test(s))) throw Error("Use four-digit codes.");
    const { show, finish } = playback();
    const visited = new Set(deadends), queue = [];
    let turns = 0, head = 0, code = "0000";
    const snapshot = () => ({ target, code, turns, size: queue.length - head,
        next: queue.slice(head, head + 5), blocked: deadends.includes(code) });
    if (visited.has(code)) return finish(-1, "The start is blocked. Return -1.", snapshot);
    queue.push(code);
    visited.add(code);
    while (head < queue.length) {
        const end = queue.length;
        code = queue[head];
        show("LAYER " + turns, "Explore " + (end - head) + " codes at this distance.", snapshot);
        while (head < end) {
            code = queue[head++];
            if (code === target) return finish(turns, "Unlocked in " + turns + " turns.", snapshot);
            const before = queue.length;
            for (let i = 0; i < 4; ++i) {
                for (const delta of [-1, 1]) {
                    const digit = (Number(code[i]) + delta + 10) % 10;
                    const next = code.slice(0, i) + digit + code.slice(i + 1);
                    if (visited.has(next)) continue;
                    visited.add(next);
                    queue.push(next);
                }
            }
            show("EXPAND", code + " adds " + (queue.length - before) + " unseen neighbors.", snapshot);
        }
        ++turns;
    }
    return finish(-1, "Queue exhausted. Return -1.", snapshot);
}

export default {
    id: 752, title, stageOnly: true,
    subtitle: "Explore lock combinations one turn at a time, marking each code when it enters the queue.",
    fields: [
        {"key":"deadends","type":"text","label":"Dead ends (JSON)","placeholder":"[\"8888\"]"},
        {"key":"target","type":"text","label":"Four-digit target","placeholder":"9000"}
    ],
    presets: [
        {"name":"Wrap a wheel","input":{"deadends":"[\"8888\"]","target":"9000"}},
        {"name":"Detour","input":{"deadends":"[\"0001\"]","target":"0002"}},
        {"name":"Blocked start","input":{"deadends":"[\"0000\"]","target":"0012"}},
        {"name":"Already open","input":{"deadends":"[\"1111\"]","target":"0000"}}
    ],
    randomInput() {
        const digits = [..."0000"];
        digits[roll(4)] = "129"[roll(3)];
        return { deadends: JSON.stringify(["8888", "7777"].slice(0, 1 + roll(2))), target: digits.join("") };
    },
    code: `class Solution {
public:
    int openLock(vector<string>& deadends, string target) {
        map<string, bool> visited;

        for (string &s : deadends)
            visited[s] = true;

        queue<string> que;
        int s = 0;
        int c = 0;

        if (visited["0000"])
            return -1;

        que.push("0000");
        visited["0000"] = true;

        while (s = que.size())
        {
            while (s --)
            {
                string u = que.front();
                que.pop();

                if (u == target)
                    return c;

                for (int i = 0; i < 4; ++i)
                {
                    for (int j = -1; j <= 1; j += 2)
                    {
                        char t = u[i];
                        u[i] = ((u[i] - '0' + j + 10) % 10) + '0';

                        if (! visited[u])
                        {
                            visited[u] = true;
                            que.push(u);
                        }

                        u[i] = t;
                    }
                }
            }

            ++ c;
        }

        return -1;
    }
};`.split("\n"),
    trace
};
