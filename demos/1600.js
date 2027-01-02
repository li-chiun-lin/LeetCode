import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1600. Throne Inheritance";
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
                const left = width === 420 ? 126 : 168;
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
                    const limit = Math.floor((w - 16) / (width === 420 ? 8 : 10));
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

function trace({ kingName, ops }) {
    const show = playback();
    const children = new Map([[kingName, []]]), alive = new Set([kingName]);
    const result = [];
    let order = [], current = kingName;
    const build = () => [
        ...Array.from(children, ([parent, list]) => [
            parent, list, list.map(x => !alive.has(x) ? "crimson" : x === current ? "brass" : "neutral")
        ]),
        ["Deceased", [...children.keys()].filter(x => !alive.has(x))],
        ["Order", order, order.map(() => "emerald")]
    ];
    function dfs(name) {
        current = name;
        if (alive.has(name)) order.push(name);
        show(alive.has(name) ? "VISIT" : "SKIP", name + (alive.has(name) ? " joins the order." : " is deceased."), build);
        for (const child of children.get(name)) dfs(child);
    }
    for (const call of ops.split(";").map(s => s.trim()).filter(Boolean)) {
        const birth = /^birth\(\s*(\w+)\s*,\s*(\w+)\s*\)$/.exec(call);
        const death = /^death\(\s*(\w+)\s*\)$/.exec(call);
        order = [];
        if (birth && children.has(birth[1]) && !children.has(birth[2])) {
            current = birth[2];
            children.get(birth[1]).push(current);
            children.set(current, []);
            alive.add(current);
            result.push(null);
            show("BIRTH", current + " is a child of " + birth[1] + ".", build);
        } else if (death && children.has(death[1])) {
            current = death[1];
            alive.delete(current);
            result.push(null);
            show("DEATH", "Keep the branch of " + current + ".", build);
        } else if (/^getInheritanceOrder\(\s*\)$/.test(call)) {
            dfs(kingName);
            result.push(order);
        } else throw Error("Invalid family operation: " + call);
    }
    return show("COMPLETE", result.length + " calls processed.", build, result);
}

export default {
    id: 1600, title, stageOnly: true,
    subtitle: "Visit each branch in birth order. Skip deceased relatives while still visiting their children.",
    fields: [
        {"key":"kingName","type":"text","label":"Monarch","placeholder":"king"},
        {"key":"ops","type":"text","label":"Calls separated by semicolons","placeholder":"birth(king,amy); birth(king,ben); birth(amy,jo); getInheritanceOrder(); death(amy); getInheritanceOrder()"}
    ],
    presets: [
        {"name":"Two generations","input":{"kingName":"king","ops":"birth(king,amy); birth(king,ben); birth(amy,jo); getInheritanceOrder(); death(amy); getInheritanceOrder()"}},
        {"name":"Succession","input":{"kingName":"ada","ops":"birth(ada,lee); death(ada); getInheritanceOrder()"}},
        {"name":"Empty order","input":{"kingName":"rex","ops":"death(rex); getInheritanceOrder()"}}
    ],
    randomInput() {
        const names = ["ada", "ben", "cam", "dot", "eve"];
        const calls = names.slice(1).map((child, i) => "birth(" + names[roll(i + 1)] + "," + child + ")");
        calls.push("getInheritanceOrder()", "death(" + names[roll(5)] + ")", "getInheritanceOrder()");
        return { kingName: names[0], ops: calls.join("; ") };
    },
    code: `class ThroneInheritance {
    map<string, bool> isAlive;
    map<string, vector<string>> descendant;
    string king;

public:
    ThroneInheritance(string kingName) {
        king = kingName;
        isAlive[king] = true;
    }

    void birth(string parentName, string childName) {
        descendant[parentName].push_back(childName);
        isAlive[childName] = true;
    }

    void death(string name) {
        isAlive[name] = false;
    }

    void dfs(string &x, vector<string> &ret)
    {
        if (isAlive[x])
            ret.push_back(x);

        for (string &c : descendant[x])
            dfs(c, ret);
    }

    vector<string> getInheritanceOrder() {
        vector<string> ord;

        dfs(king, ord);

        return ord;
    }
};`.split("\n"),
    trace
};
