import { TONES, createAtelierCanvas, drawAtelierHeader, drawPill, drawArrowSegment, svgEl } from "../site/atelier_svg.js";

function check(valid, message) {
    if (!valid) throw Error(message);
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
    if (compact) drawAtelierHeader(svg, {width:420, title:"543 · Postorder", badgeText:phase, badgeTone:phase==="COMPLETE"?"emerald":"brass"});
    else drawAtelierHeader(svg, {title: "543. Diameter of Binary Tree", badgeText: phase, badgeTone: phase === "COMPLETE" ? "emerald" : "brass"});

    const {focus,done}=detail;
    const nodes=compact ? detail.nodes.map(t=>({...t,x:210+(t.x-460)*0.46})) : detail.nodes;
    for(const {x,y,parent} of nodes)if(parent!==null){
        const a=nodes[parent];
        svg.appendChild(svgEl("line",{x1:a.x,y1:a.y,x2:x,y2:y,stroke:TONES.neutral.border,"stroke-width":2}));
    }
    nodes.forEach(({x,y,v},i)=>drawPill(svg,x,y,compact?39:76,38,v,{...(i===focus?TONES.brass:done.includes(i)?TONES.teal:TONES.neutral),fontSize:compact?15:18}));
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
    id: 543,
    title: "543. Diameter of Binary Tree — Postorder",
    subtitle: "Combine child heights to count edges through each node. $O(n)$ time.",
    stageOnly: true,
    fields: [
        {"key":"root","label":"Level order, null for gaps (−99 to 99)","type":"text","placeholder":"1,2,3,4,5"}
    ],
    presets: [
        {"name":"Fork","input":{"root":"1,2,3,4,5"}},
        {"name":"Leaf","input":{"root":"1"}},
        {"name":"Chain","input":{"root":"1,null,2,null,3"}}
    ],
    randomInput() {
        const v=roll(8); return {root:[v+5,v+2,v+8,'null',v+3,v+6].join(',')};
    },
    code: `class Solution {
public:
    int dfs(TreeNode *root, int &d)
    {
        if (! root)
            return 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        int l = dfs(root->left, d);
        int r = dfs(root->right, d);

        d = max(d, l + r);
\x20\x20\x20\x20\x20\x20\x20\x20
        return max(l, r) + 1;
    }
\x20\x20\x20\x20
    int diameterOfBinaryTree(TreeNode* root) {
        int d = 0;
        dfs(root, d);
\x20\x20\x20\x20\x20\x20\x20\x20
        return d;
    }
};`.split("\n"),
    trace(input) {
        check(input && typeof input === "object", "Supply the requested inputs.");
        const {root} = input, steps = [];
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
        check(typeof root==="string" && /^(-?\d{1,2}|null)(,(-?\d{1,2}|null)){0,14}$/.test(root),"Use up to 15 comma-separated integers or null.");
        const parts=root.split(","),nodes=[],done=[];
        let cursor=0;
        function read(parent,depth,slot){
            const token=parts[cursor++];
            if(!token || token==="null")return null;
            check(depth<4,"Use at most four levels.");
            const id=nodes.length;
            nodes.push({v:Number(token),parent,depth,slot,x:40+840*(slot+0.5)/2**depth,y:94+55*depth});
            return id;
        }
        const start=read(null,0,0);
        for(let i=0;i<nodes.length && cursor<parts.length;i++){
            const node=nodes[i];
            node.left=read(i,node.depth+1,node.slot*2);
            node.right=read(i,node.depth+1,node.slot*2+1);
        }
        check(cursor>=parts.length,"Remove unreachable nodes.");

        function frame(phase,note,focus,values){
            show(phase,note,[["Postorder",values]],{nodes,focus,done});
            if(focus!=null)done.push(focus);
        }
        frame("START","Combine child heights to count edges through each node.",null,[]);

        check(start!==null,"Use a nonempty tree.");
        let d=0;
        function dfs(i){
            if(i==null)return 0;
            const {left,right}=nodes[i],l=dfs(left),r=dfs(right);
            d=Math.max(d,l+r);
            frame("HEIGHT","Path through this node = "+(l+r)+" edges. Return height "+(1+Math.max(l,r))+".",i,["left "+l,"right "+r,"best "+d]);
            return Math.max(l,r)+1;
        }
        dfs(start);
        frame("COMPLETE","Return the maximum path length in edges.",null,[d]);
        return finish(d);
    }
};
