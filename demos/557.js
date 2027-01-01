import { TONES, createAtelierCanvas, drawAtelierHeader, drawPill, drawArrowSegment, svgEl } from "../site/atelier_svg.js";

function check(valid, message) {
    if (!valid) throw Error(message);
}
const letters = n => Array.from({length:n}, () => "abc"[Math.floor(Math.random()*3)]).join("");

function renderSvg({phase, note, rows, detail}) {
    const compact = globalThis.matchMedia?.("(max-width: 640px)").matches;
    const lines = note.match(/.{1,39}(?:\s|$)|\S+/g) ?? [note];
    const top = 76;
    const layout = rows.map(([,data]) => {
        const longest = Math.max(1, ...[...data].map(v => String(v).length));
        const columns = Math.max(1, Math.floor(396 / Math.max(33, 22 + 11*longest)));
        return {columns, height: 40 + 43*Math.max(1, Math.ceil(data.length/columns))};
    });
    const footer = top + layout.reduce((sum, r) => sum+r.height, 0);
    const svg = createAtelierCanvas(compact?420:920, compact?footer+lines.length*23+30:430, note);
    if (compact) drawAtelierHeader(svg, {width:420, title:"557 · Token stream", badgeText:phase, badgeTone:phase==="COMPLETE"?"emerald":"brass"});
    else drawAtelierHeader(svg, {title: "557. Reverse Words in a String III", badgeText: phase, badgeTone: phase === "COMPLETE" ? "emerald" : "brass"});

    if (compact) {
        let y = top;
        rows.forEach(([label, data, focus, marked=[]], r) => {
            const {columns, height} = layout[r];
            drawPill(svg,210,y+15,204,29,label,{...TONES.indigo,fontSize:16});
            [...data].forEach((v,i) => {
                const count = Math.min(columns, data.length - Math.floor(i/columns)*columns);
                const pitch = Math.min(216,396/count);
                const x = 210 + (i%columns - (count-1)/2)*pitch;
                const tone = i===focus ? TONES.brass : marked.includes(i) ? TONES.teal : TONES.neutral;
                drawPill(svg,x,y+55+43*Math.floor(i/columns),pitch-3,34,v,{...tone,fontSize:17});
            });
            y += height;
        });
        lines.forEach((line,i) => svg.appendChild(svgEl("text", {
            x:210, y:footer+22+23*i, "text-anchor":"middle", "font-size":16,
            "font-family":"Segoe UI, sans-serif", fill:TONES.teal.fg
        },line.trim())));
        return svg;
    }
    const space = (430 - top - 78) / rows.length;
    rows.forEach(([label, data, focus, marked = []], r) => {
        const cells = [...data], y = top + (r + 0.5)*space;
        const pitch = Math.min(700 / Math.max(1,cells.length), cells.length===1?265:150);
        drawPill(svg, 105, y, 158, 36, label, {...TONES.indigo, fontSize:16});
        cells.forEach((value, i) => {
            const x = 548 + (i - (cells.length-1)/2)*pitch;
            const tone = i === focus ? TONES.brass : marked.includes(i) ? TONES.teal : TONES.neutral;
            drawPill(svg, x, y, pitch-6, 38, String(value), {...tone, fontSize:19});
            if (i === focus) drawArrowSegment(svg, [x,y-37], [x,y-22], tone.border);
        });
    });
    drawPill(svg, 460, 390, 866, 48, note, {...(phase === "COMPLETE" ? TONES.emerald : TONES.teal), fontSize:17});
    return svg;
}

export default {
    id: 557,
    title: "557. Reverse Words in a String III — Token stream",
    subtitle: "Reverse each extracted token and trim the final space in $O(n)$ time.",
    stageOnly: true,
    fields: [
        {"key":"s","label":"Space-separated words","type":"text","placeholder":"Let's take LeetCode contest"}
    ],
    presets: [
        {"name":"Sentence","input":{"s":"Let's take LeetCode contest"}},
        {"name":"Singleton","input":{"s":"a"}},
        {"name":"Repeated spaces","input":{"s":"ab   cd"}}
    ],
    randomInput() {
        return {s:letters(4)+' '+letters(6)+' '+letters(3)};
    },
    code: `class Solution {
public:
    string reverseWords(string s) {
        stringstream ss(s);
        string tok = "";
        string ret = "";
\x20\x20\x20\x20\x20\x20\x20\x20
        while (ss >> tok)
        {
            reverse(begin(tok), end(tok));
            ret += tok + " ";
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        while (ret.size() && ret.back() == ' ')
            ret.pop_back();
\x20\x20\x20\x20\x20\x20\x20\x20
        return ret;
    }
};`.split("\n"),
    trace(input) {
        check(input && typeof input === "object", "Supply the requested inputs.");
        const {s} = input, steps = [];
        function show(phase, note, rows, detail) {
            const snap = structuredClone({phase, note, rows, detail});
            steps.push({title: phase, note, views: [{
                type: "custom", frameless: true,
                render(host) {
                    host.appendChild(renderSvg(snap));
                    // The player attaches the frameless wrapper after render returns.
                    if (globalThis.matchMedia?.("(max-width: 640px)").matches)
                        queueMicrotask(() => {
                            if (host.parentElement) host.parentElement.style.minWidth = "0";
                        });
                }
            }]});
        }
        function finish(result) {
            steps.at(-1).result = result;
            return steps;
        }
        check(typeof s==="string" && /^[ -\x7e]{1,48}$/.test(s) && s.trim(),"Use 1–48 printable ASCII characters with at least one word.");
        const tokens=s.trim().split(/ +/);
        check(tokens.length<=6 && tokens.every(t=>t.length<=10),"Use up to six words of at most ten letters each.");
        let ret="";
        for(const [i,tok] of tokens.entries()){
            const rev=[...tok].reverse().join("");
            ret+=rev+" ";
            show("APPEND","Reverse "+tok+" and append a space.",[["Tokens",tokens,i],["Reversed",rev],["Output",ret.trim().split(" "),i]]);
        }
        while(ret.endsWith(" "))ret=ret.slice(0,-1);
        show("COMPLETE","Trim the trailing space. Return "+ret,[["Tokens",tokens],["Output",ret.split(" ")]]);
        return finish(ret);
    }
};
