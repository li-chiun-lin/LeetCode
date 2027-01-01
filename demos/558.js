import { TONES, createAtelierCanvas, drawAtelierHeader, drawPill, drawArrowSegment, drawCard, svgEl } from "../site/atelier_svg.js";

function check(valid, message) {
    if (!valid) throw Error(message);
}
function grid(s, pattern = /^[01]+$/) {
    check(typeof s === "string" && s.length <= 29, "Use up to five rows separated by /.");
    const rows = s.split("/");
    check(rows.length <= 5 && rows.every(r => r.length === rows[0].length && r.length <= 5 && pattern.test(r)), "Use equal rows of 1–5 cells matching "+pattern+".");
    return rows.map(r => [...r]);
}
const roll = n => Math.floor(Math.random()*n);

function renderSvg({phase, note, rows, detail}) {
    const compact = globalThis.matchMedia?.("(max-width: 640px)").matches;
    const lines = note.match(/.{1,39}(?:\s|$)|\S+/g) ?? [note];
    const top = 290;
    const layout = rows.map(([,data]) => {
        const longest = Math.max(1, ...[...data].map(v => String(v).length));
        const columns = Math.max(1, Math.floor(396 / Math.max(33, 22 + 11*longest)));
        return {columns, height: 40 + 43*Math.max(1, Math.ceil(data.length/columns))};
    });
    const footer = top + layout.reduce((sum, r) => sum+r.height, 0);
    const svg = createAtelierCanvas(compact?420:920, compact?footer+lines.length*23+30:462, note);
    if (compact) drawAtelierHeader(svg, {width:420, title:"558 · Recursive OR", badgeText:phase, badgeTone:phase==="COMPLETE"?"emerald":"brass"});
    else drawAtelierHeader(svg, {title: "558. Logical OR of Two Quad-Trees", badgeText: phase, badgeTone: phase === "COMPLETE" ? "emerald" : "brass"});

    const {a,b,out,x,y,n}=detail;
    [a,b,out].forEach((g,k)=>{
        const s=(compact?124:160)/g.length,left=compact?9+139*k:100+280*k;
        drawPill(svg,left+(compact?62:80),92,compact?124:150,30,["First","Second","OR"][k],{...TONES.indigo,fontSize:15});
        g.forEach((r,i)=>r.forEach((v,j)=>{
            const t=v==="1"?TONES.teal:TONES.neutral;
            drawCard(svg,left+j*s+2,119+i*s,s-4,s-4,t.border,1,t.fill,5);
            svg.appendChild(svgEl("text",{x:left+(j+0.5)*s,y:123+(i+0.5)*s,fill:t.fg,"text-anchor":"middle","font-size":17},v));
        }));
        drawCard(svg,left+y*s,117+x*s,n*s,n*s,TONES.brass.border,3,"none",5);
    });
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
    const space = (462 - top - 78) / rows.length;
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
    drawPill(svg, 460, 422, 866, 48, note, {...(phase === "COMPLETE" ? TONES.emerald : TONES.teal), fontSize:17});
    return svg;
}

export default {
    id: 558,
    title: "558. Logical OR of Two Binary Grids Represented as Quad-Trees — Recursive OR",
    subtitle: "Short-circuit leaf nodes and compress uniform children. Worst case $O(n^2)$ on an n by n grid.",
    stageOnly: true,
    fields: [
        {"key":"first","label":"First binary square, / between rows","type":"text","placeholder":"10/01"},
        {"key":"second","label":"Second binary square","type":"text","placeholder":"01/10"}
    ],
    presets: [
        {"name":"Merge","input":{"first":"10/01","second":"01/10"}},
        {"name":"Leaf shortcut","input":{"first":"11/11","second":"00/10"}},
        {"name":"Mixed","input":{"first":"1000/0100/0000/0000","second":"0100/1000/0011/0011"}}
    ],
    randomInput() {
        return {first:'10/0'+roll(2),second:'0'+roll(2)+'/10'};
    },
    code: `class Solution {
public:
    Node* intersect(Node* q1, Node* q2) {
        if (q1->isLeaf)
            return q1->val ? q1 : q2;
\x20\x20\x20\x20\x20\x20\x20\x20
        if (q2->isLeaf)
            return q2->val ? q2 : q1;
\x20\x20\x20\x20\x20\x20\x20\x20
        auto tl = intersect(q1->topLeft, q2->topLeft);
        auto tr = intersect(q1->topRight, q2->topRight);
        auto bl = intersect(q1->bottomLeft, q2->bottomLeft);
        auto br = intersect(q1->bottomRight, q2->bottomRight);
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
        if (tl->isLeaf &&
            tr->isLeaf &&
            bl->isLeaf &&
            br->isLeaf &&
            tl->val == tr->val &&\x20
            tl->val == bl->val &&\x20
            tl->val == br->val)
            return new Node(tl->val, true);
        else
            return new Node(false, false, tl, tr, bl, br);
    }
};`.split("\n"),
    trace(input) {
        check(input && typeof input === "object", "Supply the requested inputs.");
        const {first,second} = input, steps = [];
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
        function finish(tree) {
            const queue = [tree], result = [];
            for (let i = 0; i < queue.length; i++) {
                const node = queue[i];
                result.push(node ? [Number(node.isLeaf), Number(node.val)] : null);
                if (node) queue.push(node.topLeft, node.topRight, node.bottomLeft, node.bottomRight);
            }
            while (result.at(-1) === null) result.pop();
            Object.assign(steps.at(-1), {result, computationComplete: true});
            return steps;
        }
        const a=grid(first),b=grid(second),size=a.length;
        check([1,2,4].includes(size)&&a[0].length===size&&b.length===size&&b[0].length===size,"Use two equal squares of size 1, 2 or 4.");
        const out=a.map(r=>r.map(()=>"?"));
        const keys=["topLeft","topRight","bottomLeft","bottomRight"];
        const leaf=val=>({isLeaf:true,val,topLeft:null,topRight:null,bottomLeft:null,bottomRight:null});
        const branch=c=>({isLeaf:false,val:false,...Object.fromEntries(keys.map((k,i)=>[k,c[i]]))});
        function parts(x,y,n){
            const h=n/2;
            return [[x,y,h],[x,y+h,h],[x+h,y,h],[x+h,y+h,h]];
        }
        function build(g,x,y,n){
            const v=g[x][y];
            if(g.slice(x,x+n).every(r=>r.slice(y,y+n).every(c=>c===v)))return leaf(v==="1");
            return branch(parts(x,y,n).map(p=>build(g,...p)));
        }
        function paint(node,x,y,n){
            if(node.isLeaf)for(let i=x;i<x+n;i++)out[i].fill(node.val?"1":"0",y,y+n);
            else parts(x,y,n).forEach((p,i)=>paint(node[keys[i]],...p));
        }
        function intersect(u,v,x,y,n){
            function frame(phase,note){
                show(phase,note,[["Row · col · size",[x,y,n]]],{a,b,out,x,y,n});
            }
            let r;
            if(u.isLeaf || v.isLeaf){
                r=u.isLeaf?(u.val?u:v):(v.val?v:u);
                paint(r,x,y,n);
                frame("LEAF",(u.isLeaf?"First":"Second")+" is a leaf. A one wins and a zero passes the other tree through.");
            }else{
                frame("SPLIT","Recurse top left, top right, bottom left, bottom right.");
                const c=parts(x,y,n).map((p,i)=>intersect(u[keys[i]],v[keys[i]],...p));
                r=c.every(t=>t.isLeaf && t.val===c[0].val)?leaf(c[0].val):branch(c);
                frame(r.isLeaf?"COMPRESS":"BRANCH",r.isLeaf?"Collapse four identical leaves.":"Retain all four quadrants.");
            }
            return r;
        }
        const result=intersect(build(a,0,0,size),build(b,0,0,size),0,0,size);
        show("COMPLETE","Return the OR tree represented by the right grid.",[["Root",[result.isLeaf?"Leaf":"Branch"]]],{a,b,out,x:0,y:0,n:size});
        return finish(result);
    }
};
