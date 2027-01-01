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
    if (compact) drawAtelierHeader(svg, {width:420, title:"530 · Inorder gaps", badgeText:phase, badgeTone:phase==="COMPLETE"?"emerald":"brass"});
    else drawAtelierHeader(svg, {title: "530. Minimum Absolute Difference in BST", badgeText: phase, badgeTone: phase === "COMPLETE" ? "emerald" : "brass"});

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
    id: 530,
    title: "530. Minimum Absolute Difference in BST — Inorder gaps",
    subtitle: "Compare consecutive BST values in ascending order. $O(n)$ time.",
    stageOnly: true,
    fields: [
        {"key":"root","label":"Level order, null for gaps (0–99)","type":"text","placeholder":"4,2,6,1,3"}
    ],
    presets: [
        {"name":"Interior gap","input":{"root":"4,2,6,1,3"}},
        {"name":"Two nodes","input":{"root":"1,null,9"}},
        {"name":"Late minimum","input":{"root":"9,1,10"}}
    ],
    randomInput() {
        const v=roll(8); return {root:[v+5,v+2,v+8,'null',v+3,v+6].join(',')};
    },
    code: `class Solution {
public:
    void dfs(TreeNode *root, int &pre, int &ret)
    {
        if (! root)
            return ;
\x20\x20\x20\x20\x20\x20\x20\x20
        dfs(root->left, pre, ret);
\x20\x20\x20\x20\x20\x20\x20\x20
        ret = min(ret, abs(pre - root->val));
        pre = root->val;
\x20\x20\x20\x20\x20\x20\x20\x20
        dfs(root->right, pre, ret);
    }
\x20\x20\x20\x20
    int getMinimumDifference(TreeNode* root) {
        int ret = INT_MAX;
        int pre = INT_MAX;
\x20\x20\x20\x20\x20\x20\x20\x20
        dfs(root, pre, ret);
\x20\x20\x20\x20\x20\x20\x20\x20
        return ret;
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

        function validate(i,lo,hi){
            if(i==null)return;
            const {v,left,right}=nodes[i];
            check(lo<v && v<hi,"Enter a strict binary search tree within the stated bounds.");
            validate(left,lo,v); validate(right,v,hi);
        }
        validate(start,-1,100);
        check(nodes.length>=2,"Use at least two nonnegative nodes.");
        function frame(phase,note,focus,values){
            show(phase,note,[["Inorder gaps",values]],{nodes,focus,done});
            if(focus!=null)done.push(focus);
        }
        frame("START","Compare consecutive BST values in ascending order.",null,[]);

        let pre=2147483647,best=2147483647;
        function visit(i){
            if(i==null)return;
            const {v,left,right}=nodes[i];
            visit(left);
            const gap=Math.abs(pre-v);
            best=Math.min(best,gap);
            frame("VISIT","Compare "+pre+" with "+v+", then advance the predecessor.",i,["gap "+gap,"min "+best]);
            pre=v;
            visit(right);
        }
        visit(start);
        frame("COMPLETE","Return the smallest gap.",null,[best]);
        return finish(best);
    }
};
