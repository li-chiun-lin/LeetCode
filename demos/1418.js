import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, svgEl, fitFontSize, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1418. Display Table of Food Orders in a Restaurant";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    return function show(phase, note, build, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 90) {
            truncated = true;
            return;
        }
        const snapshot = build();
        const rows = structuredClone(snapshot.slice(0, 24).map(([label, cells, tones = [], count]) =>
            cells.length <= 36 ? [label, cells, tones, count] :
                [label, [...cells.slice(0, 17), "…", ...cells.slice(-17)],
                    [...tones.slice(0, 17), "neutral", ...tones.slice(-17)]]));
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const mobile = width === 420;
                const left = mobile ? 106 : 154;
                const space = width - left - 26;
                let top = 76;
                const bands = rows.map(([label, cells, tones = [], count = cells.length]) => {
                    const size = Math.max(32, ...cells.map(v => String(v).length * 9 + 16));
                    const columns = Math.max(1, Math.min(count, Math.floor(space / size)));
                    const y = top + 22;
                    top += 44 * Math.max(1, Math.ceil(cells.length / columns)) + 6;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 80, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                svg.appendChild(svgEl("text", {
                    x: 24, y: 39, fill: TONES.brass.fg, "font-family": FONT_MONO,
                    "font-size": mobile ? 14 : 19, "font-weight": 700
                }, "1418 · Food orders"));
                drawCard(svg, 16, 64, width - 32, top - 56);
                function pill(x, y, w, value, tone = "neutral", h = 34) {
                    const text = String(value);
                    const limit = Math.max(2, Math.floor((w - 12) / 5.6));
                    drawPill(svg, x, y, w, h, text.length > limit ? text.slice(0, limit - 1) + "…" : text,
                        { ...TONES[tone], fontFamily: FONT_MONO, fontSize: fitFontSize(text, w - 12, mobile ? 14 : 17) });
                }
                for (const { label, cells, tones, columns, y } of bands) {
                    pill((left + 22) / 2, y, left - 32, label, "indigo", 30);
                    const pitch = space / columns;
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i % columns + 0.5) * pitch,
                        y + 44 * Math.floor(i / columns), pitch - 5, v, tones[i]));
                }
                pill(width / 2, top + 42, width - 32, note, done ? "emerald" : "teal", 42);
                host.appendChild(svg);
                if (mobile && host.parentElement) host.parentElement.style.minWidth = "0";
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

function trace({ orders }) {
    const show = playback();
    if (typeof orders === "string") orders = JSON.parse(orders);
    const numbers = new Set(), foods = new Set(), table = new Map();
    let order, result = [];
    function build() {
        const rows = order ? [["Order", order, ["neutral", "brass", "teal"]]] : [];
        if (!result.length) {
            rows.push(["Tables", [...numbers].sort((a, b) => a - b)], ["Dishes", [...foods].sort()]);
            if (order) rows.push(["Count", [table.get(order[1]).get(order[2])], ["emerald"]]);
        }
        return rows.concat(result.map(([label, ...values], i) =>
            [label, values, values.map(() => !i ? "brass" : i === result.length - 1 ? "emerald" : "teal")]));
    }
    for (const row of orders) {
        if (!Array.isArray(row) || row.length !== 3 || !row.every(v => typeof v === "string") || !/^\d+$/.test(row[1]))
            throw Error("Use [customer, table number, food] strings.");
        order = row;
        const [, id, dish] = row;
        numbers.add(Number(id));
        foods.add(dish);
        if (!table.has(id)) table.set(id, new Map());
        const counts = table.get(id);
        counts.set(dish, (counts.get(dish) ?? 0) + 1);
        show("COUNT", "Table " + id + " now has " + counts.get(dish) + " × " + dish, build);
    }
    order = null;
    const columns = [...foods].sort();
    result.push(["Table", ...columns]);
    show("HEADER", "List dishes in alphabetical order.", build);
    for (const number of [...numbers].sort((a, b) => a - b)) {
        const id = String(number);
        result.push([id, ...columns.map(food => String(table.get(id)?.get(food) ?? 0))]);
        show("ROW", "Fill missing orders at table " + id + " with zero.", build);
    }
    return show("COMPLETE", numbers.size + " tables and " + columns.length + " dishes.", build, result);
}

export default {
    id: 1418, title, stageOnly: true,
    subtitle: "Count dishes by table. Sort table numbers numerically and food names alphabetically.",
    fields: [
        {"key":"orders","type":"text","label":"Orders (JSON triples)","placeholder":"[[\"Ana\",\"10\",\"Tea\"],[\"Ben\",\"2\",\"Rice\"],[\"Bo\",\"2\",\"Rice\"],[\"Ana\",\"10\",\"Soup\"]]"}
    ],
    presets: [
        {"name":"Numeric order","input":{"orders":"[[\"Ana\",\"10\",\"Tea\"],[\"Ben\",\"2\",\"Rice\"],[\"Bo\",\"2\",\"Rice\"],[\"Ana\",\"10\",\"Soup\"]]"}},
        {"name":"Shared table","input":{"orders":"[[\"A\",\"3\",\"Pie\"],[\"B\",\"3\",\"Tea\"]]"}},
        {"name":"One dish","input":{"orders":"[[\"Jo\",\"5\",\"Soup\"]]"}}
    ],
    randomInput() {
        const rows = Array.from({ length: 6 }, (_, i) =>
            ["Guest" + i, ["2", "5", "10"][roll(3)], ["Tea", "Pie", "Rice"][roll(3)]]);
        return { orders: JSON.stringify(rows) };
    },
    code: `class Solution {
public:
    vector<vector<string>> displayTable(vector<vector<string>>& orders) {
        set<int> number;
        set<string> food;
        map<string, map<string, int>> table;

        for (auto &o : orders)
        {
            number.insert(stoi(o[1]));
            food.insert(o[2]);

            ++ table[o[1]][o[2]];
        }

        vector<vector<string>> ret(number.size() + 1, vector<string>(food.size() + 1));
        vector<int> nn(begin(number), end(number));
        vector<string> ff(begin(food), end(food));

        ret[0][0] = "Table";
        for (int j = 0; j < ff.size(); ++j)
            ret[0][j + 1] = ff[j];

        for (int i = 0; i < nn.size(); ++i)
        {
            ret[i + 1][0] = to_string(nn[i]);
            for (int j = 0; j < ff.size(); ++j)
                ret[i + 1][j + 1] = to_string(table[to_string(nn[i])][ff[j]]);
        }

        return ret;
    }
};`.split("\n"),
    trace
};
