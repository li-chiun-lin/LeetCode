import { TONES, createAtelierCanvas, drawAtelierHeader, drawPill, drawArrowSegment, svgEl } from "../site/atelier_svg.js";

function check(valid, message) {
    if (!valid) throw Error(message);
}
function ints(a, lo, hi, max = 10) {
    check(Array.isArray(a) && a.length && a.length <= max && [...a].every(x => Number.isInteger(x) && x >= lo && x <= hi), "Use 1 to "+max+" integers from "+lo+" to "+hi+".");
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
    if (compact) drawAtelierHeader(svg, {width:420, title:"552 · Ending states", badgeText:phase, badgeTone:phase==="COMPLETE"?"emerald":"brass"});
    else drawAtelierHeader(svg, {title: "552. Student Attendance Record II", badgeText: phase, badgeTone: phase === "COMPLETE" ? "emerald" : "brass"});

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
    id: 552,
    title: "552. Student Attendance Record II — Ending states",
    subtitle: "Extend records ending in A, P and L modulo $10^9+7$ in $O(n)$ time.",
    stageOnly: true,
    fields: [
        {"key":"n","label":"Days (1–50)","type":"number","placeholder":"6"}
    ],
    presets: [
        {"name":"Recurrences","input":{"n":6}},
        {"name":"First day","input":{"n":1}},
        {"name":"Two days","input":{"n":2}},
        {"name":"Modulo","input":{"n":35}}
    ],
    randomInput() {
        return {n:3+roll(14)};
    },
    code: `class Solution {
public:
    int checkRecord(int n) {
        int m = 1e9 + 7;
        vector<long long> A(n), P(n), L(n);

        if (n == 1)
            return 3;

        if (n == 2)
            return 8;

        P[0] = 1;
        L[0] = 1;
        L[1] = 3;
        A[0] = 1;
        A[1] = 2;
        A[2] = 4;

        for (int i = 1; i < n; ++i)
        {
            P[i] = (A[i - 1] + P[i - 1] + L[i - 1]) % m;

            if (i > 1)
                L[i] = (A[i - 1] + P[i - 1] + A[i - 2] + P[i - 2]) % m;

            if (i > 2)
                A[i] = (A[i - 1] + A[i - 2] + A[i - 3]) % m;
        }

        return (A[n - 1] + P[n - 1] + L[n - 1]) % m;
\x20\x20\x20\x20\x20\x20\x20\x20
    }
};`.split("\n"),
    trace(input) {
        check(input && typeof input === "object", "Supply the requested inputs.");
        const {n} = input, steps = [];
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
        ints([n],1,50);
        if(n<=2){
            const result=n===1?3:8;
            show("COMPLETE","Use the direct base case for "+n+" day(s).",[["Days",[n]],["Return",[result],0]]);
            return finish(result);
        }
        const m=1000000007,A=Array(n).fill(0),P=[...A],L=[...A];
        P[0]=L[0]=A[0]=1;L[1]=3;A[1]=2;A[2]=4;
        function frame(phase,note,i){
            const start=Math.max(i-4,0),end=Math.min(start+5,n);
            const rows=[A,P,L].map((a,k)=>["APL"[k]+" · days "+(start+1)+"–"+end,a.slice(start,end),i-start]);
            show(phase,note,rows);
        }
        frame("SEED","Seed the first three absence counts and the short present and late cases.",0);
        for(let i=1;i<n;i++){
            P[i]=(A[i-1]+P[i-1]+L[i-1])%m;
            frame("PRESENT","Day "+(i+1)+" · append P to any valid previous record.",i);
            if(i>1){
                L[i]=(A[i-1]+P[i-1]+A[i-2]+P[i-2])%m;
                frame("LATE","Append L or LL to a record ending in A or P.",i);
            }
            if(i>2){
                A[i]=(A[i-1]+A[i-2]+A[i-3])%m;
                frame("ABSENT","Sum the last three A counts to place the sole absence today.",i);
            }
        }
        const result=(A[n-1]+P[n-1]+L[n-1])%m;
        frame("COMPLETE","Add the three final counts modulo 1,000,000,007. Return "+result+".",n-1);
        return finish(result);
    }
};
