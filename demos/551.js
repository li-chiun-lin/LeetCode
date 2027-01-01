import { TONES, createAtelierCanvas, drawAtelierHeader, drawPill, drawArrowSegment, svgEl } from "../site/atelier_svg.js";

function check(valid, message) {
    if (!valid) throw Error(message);
}
const roll = n => Math.floor(Math.random()*n);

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
    if (compact) drawAtelierHeader(svg, {width:420, title:"551 · Attendance", badgeText:phase, badgeTone:phase==="COMPLETE"?"emerald":"brass"});
    else drawAtelierHeader(svg, {title: "551. Student Attendance Record I", badgeText: phase, badgeTone: phase === "COMPLETE" ? "emerald" : "brass"});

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
    id: 551,
    title: "551. Student Attendance Record I — Absences and late runs",
    subtitle: "Track two counters in $O(n)$ time and constant space.",
    stageOnly: true,
    fields: [
        {"key":"s","label":"Record (A, P, L)","type":"text","placeholder":"PPALLP"}
    ],
    presets: [
        {"name":"Reset","input":{"s":"PPALLP"}},
        {"name":"Late streak","input":{"s":"PPALLL"}},
        {"name":"Second absence","input":{"s":"ALA"}}
    ],
    randomInput() {
        return {s:Array.from({length:9},()=>'PPLA'[roll(4)]).join('')};
    },
    code: `class Solution {
public:
    bool checkRecord(string s) {
        int A = 0;
        int L = 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 0; i < s.size(); ++i)
        {
            if (s[i] == 'A')
            {
                if (A ++)
                    return false;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
                L = 0;
            }
            else if (s[i] == 'L')
            {
                if (L ++ == 2)
                    return false;
            }
            else
            {
                L = 0;
            }
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return true;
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
        check(typeof s==="string" && /^[APL]{1,14}$/.test(s),"Use 1–14 attendance letters A, P or L.");
        let A=0,L=0;
        for(const [i,c] of [...s].entries()){
            let failed=false;
            if(c==="A"){
                if(A++)failed=true;
                else L=0;
            }else if(c==="L"){
                if(L++===2)failed=true;
            }else L=0;
            show(failed?"COMPLETE":"READ",failed?(c==="A"?"Second absence.":"Third consecutive late day.")+" Return false.":c==="L"?"Extend the current late run.":"Reset the late run.",
                [["Record",s,i],["Absences",[A],c==="A"?0:-1],["Late run",[L],0]]);
            if(failed)return finish(false);
        }
        show("COMPLETE","Both limits hold. Return true.",[["Record",s],["A · L",[A,L]]]);
        return finish(true);
    }
};
