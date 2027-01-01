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
    if (compact) drawAtelierHeader(svg, {width:420, title:"537 · Complex product", badgeText:phase, badgeTone:phase==="COMPLETE"?"emerald":"brass"});
    else drawAtelierHeader(svg, {title: "537. Complex Number Multiplication", badgeText: phase, badgeTone: phase === "COMPLETE" ? "emerald" : "brass"});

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
    id: 537,
    title: "537. Complex Number Multiplication — Real and imaginary parts",
    subtitle: "Combine four products using $i^2=-1$ in constant arithmetic time.",
    stageOnly: true,
    fields: [
        {"key":"num1","label":"First a+bi","type":"text","placeholder":"1+1i"},
        {"key":"num2","label":"Second a+bi","type":"text","placeholder":"1+1i"}
    ],
    presets: [
        {"name":"Cancellation","input":{"num1":"1+1i","num2":"1+1i"}},
        {"name":"Negative parts","input":{"num1":"1+-1i","num2":"1+-1i"}},
        {"name":"Zero","input":{"num1":"0+0i","num2":"4+5i"}}
    ],
    randomInput() {
        return {num1:roll(8)+'+'+(roll(9)-4)+'i',num2:(roll(9)-4)+'+'+roll(7)+'i'};
    },
    code: `class Solution {
public:
    string complexNumberMultiply(string num1, string num2) {
        stringstream ss1(num1);
        stringstream ss2(num2);
        stringstream ss3;
\x20\x20\x20\x20\x20\x20\x20\x20
        char op;
        int r1, i1;
        int r2, i2;
\x20\x20\x20\x20\x20\x20\x20\x20
        ss1 >> r1 >> op >> i1;
        ss2 >> r2 >> op >> i2;
\x20\x20\x20\x20\x20\x20\x20\x20
        return to_string(r1 * r2 - (i1 * i2)) + "+" + to_string((r1 * i2) + (r2 * i1)) + "i";
    }
};`.split("\n"),
    trace(input) {
        check(input && typeof input === "object", "Supply the requested inputs.");
        const {num1,num2} = input, steps = [];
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
        function parse(s){
            check(typeof s==="string" && /^-?(?:100|[1-9]?\d)\+-?(?:100|[1-9]?\d)i$/.test(s),"Use a+bi with integers from −100 to 100, e.g. 3+-2i.");
            return s.slice(0,-1).split("+").map(Number);
        }
        const [a,b]=parse(num1),[c,d]=parse(num2);
        const rows=[["Real · imag",[a,b]],["Real · imag",[c,d]]];
        show("PARSE","Read the two signed components on either side of +.",rows);
        const real=a*c-b*d,imag=a*d+c*b;
        show("REAL","Subtract the imaginary product because i² = −1.",[...rows,["Real",[a*c,"−",b*d,"=",real],4]]);
        show("CROSS","Add both cross products.",[...rows,["Imaginary",[a*d,"+",c*b,"=",imag],4]]);
        const result=real+"+"+imag+"i";
        show("COMPLETE","Return "+result+". Keep the literal plus sign.",[["Real",[real]],["Imaginary",[imag]],["Product",[result],0]]);
        return finish(result);
    }
};
