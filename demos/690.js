import {
    createAtelierCanvas, drawAtelierHeader, drawPill,
    TONES, FONT_MONO, svgEl
} from "../site/atelier_svg.js";

const roll = n => Math.floor(Math.random() * n);

function check(ok, message) {
    if (!ok) throw new Error(message);
}

function playback() {
    const steps = [];
    let truncated = false;
    function show(title, note, state, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 180) {
            truncated = true;
            return;
        }
        const snapshot = structuredClone(state);
        const step = {title, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const mobile = globalThis.matchMedia?.("(max-width: 640px)").matches;
                const width = mobile ? 420 : 920;
                const svg = createAtelierCanvas(width, 440, note);
                drawAtelierHeader(svg, {width, title: "690. Employee Importance", badgeText: title,
                    badgeTone: done ? "emerald" : "brass"});
                const pill = (x, y, w, value, tone = "neutral", h = 34, size = 16) =>
                    drawPill(svg, x, y, w, h, String(value), {...TONES[tone], fontFamily: FONT_MONO, fontSize: size});
                const bottom = paint(snapshot, width, pill, svg);
                const lines = note.match(mobile ? /.{1,36}(?:\s|$)|\S+/g : /.{1,84}(?:\s|$)|\S+/g) || [];
                lines.forEach((line, i) => pill(width/2, bottom + 24 + i*36, width-36,
                    line.trim(), done ? "emerald" : "teal", 32, 15));
                svg.setAttribute("viewBox", "0 0 " + width + " " + (bottom + 26 + lines.length*36));
                host.appendChild(svg);
                if (mobile) queueMicrotask(() => {
                    if (host.parentElement) host.parentElement.style.minWidth = "0";
                });
            }
        }]};
        if (done) {
            Object.assign(step, {result, computationComplete: true});
            if (truncated) step.playbackTruncated = true;
        }
        steps.push(step);
        return steps;
    }
    return show;
}

function paint({nodes,focus,totals}, w, pill, svg) {
    const levels = [];
    const start = nodes.length > 24 ? Math.max(0,focus-10) : 0;
    nodes.slice(start,start+24).forEach((node,j) => {
        (levels[node.depth] ??= []).push(start+j);
    });
    const pos = new Map();
    let y = 96;
    for (const level of levels.filter(Boolean)) {
        level.forEach((i,j) => pos.set(i,[(j+0.5)*w/level.length,y,Math.min(96,w/level.length-4)]));
        y += 82;
    }
    for (const [i,[x,y]] of pos) {
        const parent = nodes[i].parent;
        if (!pos.has(parent)) continue;
        const [x1,y1] = pos.get(parent);
        const active = totals[i] !== undefined;
        svg.appendChild(svgEl("line",{x1,y1,x2:x,y2:y,stroke:active ? TONES.teal.border : TONES.neutral.border,
            "stroke-width":active ? 5 : 2}));
    }
    for (const [i,[x,y,width]] of pos) {
        const node = nodes[i];
        pill(x,y,width,"#" + node.id,i === focus ? "brass" :
            totals[i] !== undefined ? "teal" : "neutral",36,18);
        pill(x,y+29,width,totals[i] === undefined ? node.value : "Σ " + totals[i],"indigo",22,13);
    }
    pill(w/2,y, w-54, "ID · own score or Σ subtree","indigo");
    return y+36;
}

export default {
    id: 690,
    title: "690. Employee Importance",
    subtitle: "Locate each employee by ID and add subordinate totals in DFS order.",
    stageOnly: true,
    fields: [
        {"key":"employees","label":"employees","type":"text","placeholder":"[[1,5,[2,3]],[2,3,[4]],[3,4,[]],[4,2,[]]]"},
        {"key":"id","label":"id","type":"number","placeholder":"1"}
    ],
    presets: [
        {"name":"Nested reports","input":{"employees":"[[1,5,[2,3]],[2,3,[4]],[3,4,[]],[4,2,[]]]","id":1}},
        {"name":"Subtree","input":{"employees":"[[7,8,[4,9]],[9,3,[]],[4,-2,[5]],[5,7,[]]]","id":4}},
        {"name":"Solo","input":{"employees":"[[42,-6,[]]]","id":42}}
    ],
    randomInput() {
        const employees = Array.from({length:4+roll(6)}, (_,i) => [i+1,roll(21)-5,[]]);
        for (let i = 1; i < employees.length; i++) employees[roll(i)][2].push(i+1);
        return {employees:JSON.stringify(employees), id:1+roll(employees.length)};
    },
    code: `class Solution {
public:
    int getImportance(vector<Employee*> employees, int id) {
        int sum = 0;
        int idx = 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        while (employees[idx]->id != id)
            ++ idx;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int x : employees[idx]->subordinates)
            sum += getImportance(employees, x);
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
\x20\x20\x20\x20\x20\x20\x20\x20
        return employees[idx]->importance + sum;
    }
};`.split("\n"),
    trace({employees,id}) {
        const data = JSON.parse(employees), show = playback();
        const nodes = [], totals = [];
        const frame = (phase,note,focus,result) => show(phase,note,{nodes,totals,focus},result);
        if (!data.length) return frame("COMPLETE","No employees.",0,0);
        const stack = [], visited = new Set();
        function enter(key,parent) {
            let idx = 0;
            while (idx < data.length && data[idx][0] !== key) idx++;
            check(idx < data.length && !visited.has(key), "Check employee IDs and reporting relationships.");
            visited.add(key);
            const [,value,children] = data[idx];
            const i = nodes.length;
            nodes.push({id:key,value,parent,depth:parent < 0 ? 0 : nodes[parent].depth+1});
            stack.push({i,children,next:0,sum:0});
            frame("LOOKUP","Found #" + key + " at index " + idx + ".",i);
        }
        enter(id,-1);
        while (stack.length) {
            const call = stack.at(-1), {i,children,sum} = call;
            if (call.next < children.length) {
                enter(children[call.next++],i);
                continue;
            }
            totals[i] = nodes[i].value + sum;
            stack.pop();
            const note = nodes[i].value + " own + " + sum + " reports = " + totals[i];
            if (!stack.length) return frame("COMPLETE",note,i,totals[i]);
            frame("RETURN",note,i);
            stack.at(-1).sum += totals[i];
        }
    }
};
