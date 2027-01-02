import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1472. Design Browser History";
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
                    const size = Math.max(40, ...cells.map(v => String(v).length * 10 + 22));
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

function trace({ homepage, ops }) {
    const show = playback();
    const history = [homepage], result = [];
    let idx = 0, call = homepage;
    const build = () => [
        ["Call", [call]], ["Index", [idx], ["brass"]],
        ["History", history, history.map((_, i) => i === idx ? "brass" : i < idx ? "teal" : "neutral")],
        ["Current", [history[idx]], ["emerald"]],
        ["Returns", result.slice(-8).map(v => v ?? "null")]
    ];
    show("HOME", "The cursor starts at index 0.", build);
    for (const raw of ops.split(";")) {
        if (!raw.trim()) continue;
        call = raw.trim();
        const match = /^(visit|back|forward)\s*\((.+)\)$/.exec(call);
        if (!match) throw Error("Use visit(url), back(steps) or forward(steps).");
        const arg = match[2].trim().replace(/^["']|["']$/g, "");
        if (match[1] === "visit") {
            while (history.length > idx + 1) {
                const removed = history.pop();
                show("DISCARD", "Remove " + removed + " from forward history.", build);
            }
            history.push(arg);
            idx = history.length - 1;
            result.push(null);
            show("VISIT", "Append a page and move to the end.", build);
        } else {
            const steps = Number(arg), back = match[1] === "back";
            if (!Number.isInteger(steps) || steps < 0) throw Error("Use nonnegative integer steps.");
            const d = Math.min(steps, back ? idx : history.length - 1 - idx);
            idx += back ? -d : d;
            result.push(history[idx]);
            show(back ? "BACK" : "FORWARD", "Moved " + d + " of " + steps + " requested steps.", build);
        }
    }
    return show("COMPLETE", result.length + " operations processed.", build, result);
}

export default {
    id: 1472, title, stageOnly: true,
    subtitle: "Track the current page and discard forward history when a new page is visited.",
    fields: [
        {"key":"homepage","type":"text","label":"Homepage","placeholder":"home.com"},
        {"key":"ops","type":"text","label":"Operations separated by semicolons","placeholder":"visit(a.com);visit(b.com);back(1);visit(c.com);forward(2);back(5)"}
    ],
    presets: [
        {"name":"New branch","input":{"homepage":"home.com","ops":"visit(a.com);visit(b.com);back(1);visit(c.com);forward(2);back(5)"}},
        {"name":"Round trip","input":{"homepage":"start","ops":"visit(news);visit(sport);back(2);forward(1)"}},
        {"name":"At home","input":{"homepage":"home","ops":"back(3);forward(1)"}}
    ],
    randomInput() {
        return { homepage: "home.com", ops: "visit(a.com);visit(b.com);back(" + (1 + roll(3)) +
            ");visit(page" + roll(9) + ".com);forward(1);back(1)" };
    },
    code: `class BrowserHistory {
    vector<string> history;
    int idx;
public:
    BrowserHistory(string homepage) {
        history = {};
        idx = 0;
        visit(homepage);
    }
    void visit(string url) {
        while (history.size() > idx + 1)
            history.pop_back();
        history.push_back(url);
        idx = history.size() - 1;
    }
    string back(int steps) {
        int d = min(steps, idx);
        idx -= d;
        return history[idx];
    }
    string forward(int steps) {
        int d = min((int)history.size() - 1 - idx, steps);
        idx += d;
        return history[idx];
    }
};`.split("\n"),
    trace
};
