import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1169. Invalid Transactions";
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
                const left = width === 420 ? 112 : 168;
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
                    const limit = Math.floor((w - 16) / 6);
                    drawPill(svg, x, y, w, h, text.length > limit ? text.slice(0, limit - 1) + "…" : text,
                        { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                }
                for (const { label, cells, tones, columns, y } of bands) {
                    pill((left + 22) / 2, y, left - 32, label, "indigo", 30);
                    const pitch = Math.min(180, space / columns);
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

export function trace({ transactions }) {
    const raw = JSON.parse(transactions);
    const records = raw.map(line => {
        const [name, time, amount, city] = line.split(",");
        if (!city || !name || !Number.isInteger(+time) || !Number.isInteger(+amount))
            throw Error("Use name,time,amount,city.");
        return { name, time: +time, amount: +amount, city };
    });
    const show = playback(), invalid = new Set();
    const flags = () => [invalid.size > 8 ? "First 8" : "Flagged",
        [...invalid].sort((a, b) => a - b).slice(0, 8).map(i => "#" + i)];
    function row(i) {
        const { name, time, amount, city } = records[i];
        return ["#" + i, [name, time + " min", "$" + amount, city],
            ["indigo", "brass", amount > 1000 ? "crimson" : "neutral", "teal"]];
    }
    for (let i = 0; i < records.length; i++) {
        const a = records[i];
        if (a.amount > 1000) invalid.add(i);
        show("AMOUNT", a.amount > 1000 ? "Over $1000. Flag #" + i + "." : "Amount within limit.",
            () => [row(i), flags()]);
        for (let j = i + 1; j < records.length; j++) {
            const b = records[j], gap = Math.abs(a.time - b.time);
            const conflict = a.name === b.name && gap <= 60 && a.city !== b.city;
            if (conflict) invalid.add(i).add(j);
            show("COMPARE", conflict ? "Different cities " + gap + " min apart. Flag both."
                : a.name !== b.name ? "Different names." : gap > 60 ? gap + " minutes apart." : "Same city.",
                () => [row(i), row(j), flags()]);
        }
    }
    const result = raw.filter((_, i) => invalid.has(i));
    return show("COMPLETE", result.length + " flagged in input order.", () => [
        flags(), [result.length > 5 ? "First 5" : "Records", result.slice(0, 5)]
    ], result);
}

export default {
    id: 1169, title, stageOnly: true,
    subtitle: "Flag large amounts and compare each pair for travel within 60 minutes.",
    fields: [
        {"key":"transactions","type":"text","label":"Transactions (JSON)","placeholder":"[\"alice,20,800,mtv\",\"alice,50,100,beijing\"]"}
    ],
    presets: [
        {"name":"City change","input":{"transactions":"[\"alice,20,800,mtv\",\"alice,50,100,beijing\"]"}},
        {"name":"Amount","input":{"transactions":"[\"bob,10,1000,rome\",\"bob,15,1200,rome\"]"}},
        {"name":"Exactly one hour","input":{"transactions":"[\"ana,0,10,ny\",\"lee,20,20,sf\",\"ana,60,20,sf\"]"}}
    ],
    randomInput() {
        return { transactions: JSON.stringify(Array.from({ length: 5 }, () =>
            [roll(2) ? "amy" : "bob", roll(150), roll(1400), roll(2) ? "ny" : "la"].join(","))) };
    },
    code: `class Solution {
public:
    vector<string> invalidTransactions(vector<string>& transactions) {
        int n = transactions.size();

        vector<string> ret;
        vector<string> name(n);
        vector<int> time(n);
        vector<int> amount(n);
        vector<string> city(n);

        for (int i = 0; i < n; ++i)
        {
            stringstream ss(transactions[i]);
            string t = "";
            string a = "";

            getline(ss, name[i], ',');
            getline(ss, t, ',');
            getline(ss, a, ',');
            getline(ss, city[i], ',');

            time[i] = stoi(t);
            amount[i] = stoi(a);
        }

        set<int> ss;

        for (int i = 0; i < n; ++i)
        {
            if (amount[i] > 1000)
                ss.insert(i);

            for (int j = i + 1; j < n; ++j)
            {
                if (name[i] == name[j] && abs(time[i] - time[j]) <= 60 && city[i] != city[j])
                {
                    ss.insert(i);
                    ss.insert(j);
                }
            }
        }

        for (int x : ss)
            ret.push_back(transactions[x]);

        return ret;
    }
};`.split("\n"),
    trace
};
