import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1541. Minimum Insertions to Balance a Parentheses String";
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

function trace({ s }) {
    const show = playback();
    if (/[^()]/.test(s)) throw Error("Use only parentheses.");
    let open = 0, cnt = 0, i = 0;
    const repaired = [], colors = [];
    const build = () => [
        ["Input", [...s], [...s].map((_, p) => p < i ? "teal" : p === i ? "brass" : "neutral")],
        ["Repaired", repaired, colors],
        ["Open", [open]], ["Inserted", [cnt], ["emerald"]]
    ];
    function insert(ch) {
        repaired.push(ch);
        colors.push("emerald");
        cnt++;
    }
    show("SCAN", "Green marks inserted parentheses.", build);
    while (i < s.length) {
        const ch = s[i++];
        if (ch === "(") {
            open++;
            repaired.push(ch);
            colors.push("teal");
            show("OPEN", "One more opening needs a closing pair.", build);
            continue;
        }
        const pair = i < s.length && s[i] === ")";
        const missingOpen = open === 0;
        if (open) open--;
        else insert("(");
        repaired.push(ch);
        colors.push("teal");
        if (pair) {
            i++;
            repaired.push(")");
            colors.push("teal");
        } else insert(")");
        show(pair ? "PAIR" : "SINGLE", missingOpen ?
            (pair ? "Insert an opening before the pair." : "Insert an opening and a second closer.") :
            (pair ? "Match both closers to one opening." : "Supply the missing second closer."), build);
    }
    const result = cnt + open * 2;
    const note = cnt + " + 2 × " + open + " = " + result + " insertions.";
    while (open > 0) {
        insert(")");
        insert(")");
        open--;
    }
    return show("BALANCED", note, build, result);
}

export default {
    id: 1541, title, stageOnly: true,
    subtitle: "Read consecutive closing pairs together. Repair single closers and finish any unmatched openings.",
    fields: [
        {"key":"s","type":"text","label":"Parentheses","placeholder":"(()))"}
    ],
    presets: [
        {"name":"Single closer","input":{"s":"(()))"}},
        {"name":"Missing opens","input":{"s":")))())"}},
        {"name":"Balanced","input":{"s":"())"}},
        {"name":"Unfinished","input":{"s":"((("}},
        {"name":"Last closer","input":{"s":")"}}
    ],
    randomInput() {
        return { s: Array.from({ length: 10 }, () => "()"[roll(2)]).join("") };
    },
    code: `class Solution {
public:
    int minInsertions(string s) {
        int open = 0;
        int cnt = 0;
        int i = 0;

        while (i < s.size() - 1)
        {
            // if it is a 'open', good.
            if (s[i] == '(')
                ++ open;
            // if it is a 'close',
            else
            {
                // and if the next char is also a 'close',
                if (s[i + 1] == ')')
                {
                    // if we have some 'open' in the stack, good, we have a valid pattern.
                    if (open)
                        -- open;
                    // if there is no 'open' left, bad, we have to insert a 'open'.
                    else
                        ++ cnt;

                    // since we have already taken care the [i + 1], we move one step forward.
                    ++ i;
                }
                // if the next char is instead a 'open', bad, we have only a single 'close'.
                else
                {
                    // if we have some 'open' in the stack, so we only have to insert a 'close'.
                    if (open)
                    {
                        -- open;
                        ++ cnt;
                    }
                    // if we have no 'open' in the stack, bad, we have to insert a 'open' and a 'close'.
                    else
                        cnt += 2;
                }
            }

            ++ i;
        }

        // if the last char hasn't been considered,
        if (i < s.size())
        {
            if (s.back() == '(')
                ++ open;
            // if it is a 'close', it must be a single 'close',
            // because the char right before it must be a 'open', or otherwise this char should has already been considered.
            else
            {
                if (open)
                {
                    -- open;
                    ++ cnt;
                }
                else
                    cnt += 2;
            }
        }

        // we must insert 2 'close's for each 'open' left in the stack.
        return cnt + open * 2;
    }
};`.split("\n"),
    trace
};
