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
    if (compact) drawAtelierHeader(svg, {width:420, title:"559 · Child maxima", badgeText:phase, badgeTone:phase==="COMPLETE"?"emerald":"brass"});
    else drawAtelierHeader(svg, {title: "559. Maximum Depth of N-ary Tree", badgeText: phase, badgeTone: phase === "COMPLETE" ? "emerald" : "brass"});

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
    id: 559,
    title: "559. Maximum Depth of N-ary Tree — Child maxima",
    subtitle: "Return one plus the greatest child depth in $O(n)$ time.",
    stageOnly: true,
    fields: [
        {"key":"parents","label":"Parent IDs for nodes 1 onward, root or null","type":"text","placeholder":"0,0,0,1,1"}
    ],
    presets: [
        {"name":"Wide tree","input":{"parents":"0,0,0,1,1"}},
        {"name":"One node","input":{"parents":"root"}},
        {"name":"Empty","input":{"parents":"null"}},
        {"name":"Chain","input":{"parents":"0,1,2"}}
    ],
    randomInput() {
        return {parents:'0,0,'+roll(3)+','+roll(3)};
    },
    code: `class Solution {
public:
    int maxDepth(Node* root) {
        if (! root)
            return 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        int m = 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (auto c : root->children)
            m = max(m, maxDepth(c));
\x20\x20\x20\x20\x20\x20\x20\x20
        return m + 1;
    }
};`.split("\n"),
    trace(input) {
        check(input && typeof input === "object", "Supply the requested inputs.");
        const {parents} = input, steps = [];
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
        check(typeof parents==="string" && /^(root|null|[0-8](,[0-8]){0,8})$/.test(parents),"Use root, null, or up to nine comma-separated parent IDs.");
        const nodes=[],done=[];
        if(parents!=="null"){
            nodes.push({v:0,parent:null,children:[],depth:0});
            if(parents!=="root")for(const p of parents.split(",").map(Number)){
                check(p<nodes.length && nodes[p].depth<3,"Each parent must already exist. Use at most four levels.");
                nodes[p].children.push(nodes.length);
                nodes.push({v:nodes.length,parent:p,children:[],depth:nodes[p].depth+1});
            }
        }
        let leaves=0;
        function place(i){
            const t=nodes[i];
            t.y=94+t.depth*55;
            t.children.forEach(place);
            t.x=t.children.length?(nodes[t.children[0]].x+nodes[t.children.at(-1)].x)/2:leaves++;
        }
        if(nodes.length)place(0);
        nodes.forEach(t=>t.x=460+(t.x-(leaves-1)/2)*Math.min(120,810/leaves));
        function dfs(i){
            if(i==null)return 0;
            let m=0;
            for(const c of nodes[i].children){
                m=Math.max(m,dfs(c));
                show("CHILD","Compare the depth returned by child "+c+".",[["Maximum",[m]]],{nodes,focus:i,done});
            }
            show("RETURN","Include node "+i+" itself.",[["Depth",[m,"+ 1",m+1],2]],{nodes,focus:i,done});
            done.push(i);
            return m+1;
        }
        const result=dfs(nodes.length?0:null);
        show("COMPLETE","Maximum depth = "+result+".",[["Depth",[result]]],{nodes,done});
        return finish(result);
    }
};
