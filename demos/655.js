import { TONES, FONT_MONO, createAtelierCanvas, drawAtelierHeader, drawPill, svgEl } from "../site/atelier_svg.js";

const roll = n => Math.floor(Math.random()*n);

function playback(title) {
    const steps = [];
    let truncated = false;

    function show(phase, note, state) {
        if (steps.length >= 100 && phase !== "COMPLETE") {
            truncated = true;
            return;
        }
        // Only snapshot levels visible in the tree panel.
        const frame = state();
        function visible(node, depth) {
            if (!node || depth === 7) return null;
            return {id:node.id, v:node.v, left:visible(node.left,depth+1), right:visible(node.right,depth+1)};
        }
        frame.root = visible(frame.root,0);
        const snapshot = structuredClone(frame);
        steps.push({title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const mobile = globalThis.matchMedia?.("(max-width: 640px)").matches;
                const width = mobile ? 420 : 920;
                const body = svgEl("g");
                let y = 70;
                function pill(x, cy, w, value, tone = "neutral", h = 34) {
                    const limit = Math.max(2, Math.floor((w - 14) / 5.2));
                    const s = String(value);
                    const label = s.length > limit ? s.slice(0, limit - 1) + "…" : s;
                    drawPill(body, x, cy, w, h, label, {...TONES[tone], fontSize: 16, fontFamily: FONT_MONO});
                }
                function line(x1, y1, x2, y2, tone = "neutral") {
                    body.appendChild(svgEl("line", {x1,y1,x2,y2,stroke:TONES[tone].border,"stroke-width":2}));
                }
                function row(label, values, color = () => "neutral") {
                    pill(width/2, y+14, Math.min(width-40, 290), label, "indigo", 28);
                    y += 38;
                    const cells = values.length ? values : ["∅"];
                    const cols = Math.max(1, Math.floor((width-32) / Math.min(180, Math.max(42, ...cells.map(v => 22 + String(v).length*10)))));
                    cells.forEach((v,i) => {
                        const count = Math.min(cols, cells.length - i + i%cols);
                        const pitch = Math.min(300, (width-32)/count);
                        pill(width/2 + (i%cols - (count-1)/2)*pitch, y+18+42*Math.floor(i/cols), pitch-5, v, color(i));
                    });
                    y += 42*Math.ceil(cells.length/cols)+10;
                }
                plot(snapshot, {width, mobile, row, pill, line, advance(d) { y += d; }, get top() { return y; }});
                const done = phase === "COMPLETE";
                const svg = createAtelierCanvas(width, y+70, note);
                drawAtelierHeader(svg, {title, width, badgeText:phase, badgeTone:done?"emerald":"brass"});
                svg.appendChild(body);
                drawPill(svg, width/2, y+26, width-32, 44, note, {...(done?TONES.emerald:TONES.teal),fontSize:16});
                host.appendChild(svg);
                if (mobile) queueMicrotask(() => {
                    if (host.parentElement) host.parentElement.style.minWidth = "0";
                });
            }
        }]});
    }

    function finish(result, note, state) {
        show("COMPLETE", note, state);
        Object.assign(steps.at(-1), {result, computationComplete:true});
        if (truncated) steps.at(-1).playbackTruncated = true;
        return steps;
    }
    return {show, finish};
}

function parseTree(text) {
    const raw = text.trim().replace(/^\[|\]$/g, "");
    const values = raw ? raw.split(",").map(s => s.trim() === "null" ? null : Number(s)) : [];
    const nodes = [];
    function take(v) {
        if (v == null) return null;
        if (!Number.isInteger(v)) throw Error("Use integers or null.");
        const node = {v, id:nodes.length, left:null, right:null};
        nodes.push(node);
        return node;
    }
    const root = take(values[0]);
    let i = 1;
    for (const node of nodes) {
        node.left = take(values[i++]);
        node.right = take(values[i++]);
    }
    return root;
}

function tree(root, focus, marked, ui) {
    const {width,top,pill,line,advance,row} = ui;
    if (!root) return row("Tree", []);
    const points = [];
    let depth = 0;
    function visit(node, level, parent) {
        if (!node || level >= 7 || points.length >= 24) return;
        const p = {node, parent, y:top+20+level*52};
        depth = Math.max(depth,level);
        visit(node.left, level+1, p);
        p.index = points.length;
        points.push(p);
        visit(node.right, level+1, p);
    }
    visit(root,0,null);
    const pitch = (width-40)/points.length;
    for (const p of points) p.x = 20+(p.index+0.5)*pitch;
    for (const p of points) if (p.parent) line(p.parent.x,p.parent.y,p.x,p.y);
    for (const {node,x,y} of points)
        pill(x,y,Math.min(80,1.85*pitch,width/points.length),node.v,node.id===focus?"brass":marked.includes(node.id)?"teal":"neutral");
    advance(60+52*depth);
}

function plot({root,focus,d,m,start,w,cells},ui) {
    tree(root,focus,[],ui);
    const {width,pill,advance,top}=ui;
    const count=Math.min(w,15), pitch=Math.min(68,(width-28)/count);
    pill(width/2,top+14,236,"Columns "+start+" – "+(start+count-1),"indigo",28);
    cells.forEach((r,i)=>r.forEach((v,j)=>{
        const tone=i===d&&j+start===m?"brass":v?"teal":"neutral";
        pill(width/2+(j-(count-1)/2)*pitch,top+57+i*39,pitch-2,v,tone,32);
    }));
    advance(48+39*cells.length);
}

const solve = ({root:text},{show,finish})=>{
    const root=parseTree(text);
    function height(node) {
        return node?1+Math.max(height(node.left),height(node.right)):0;
    }
    const h=height(root), w=2**h-1;
    if (h>18) throw Error("The output matrix is too large to display.");
    const ret=Array.from({length:h},()=>Array(w).fill(""));
    const state=(node,d,m)=>()=>{
        const start=Math.max(0,Math.min(w-15,(m??Math.floor(w/2))-7));
        return {root,focus:node?.id,d,m,start,w,cells:ret.map(r=>r.slice(start,start+15))};
    };
    show("SIZE",h+" rows × "+w+" columns",state());
    function dfs(node,d,l,r) {
        if (!node) return;
        const m=l+Math.floor((r-l)/2);
        ret[d][m]=String(node.v);
        show("PLACE","["+l+", "+r+") → row "+d+", column "+m,state(node,d,m));
        dfs(node.left,d+1,l,m);
        dfs(node.right,d+1,m+1,r);
    }
    dfs(root,0,0,w);
    return finish(ret,"Filled "+h+" levels. Blank cells stay empty.",state());
};

export default {
    id: 655,
    title: "655. Print Binary Tree",
    subtitle: "Measure height, then place each node at the midpoint of its half-open column range.",
    stageOnly: true,
    fields: [
        {"key":"root","label":"Level order with null gaps","type":"text","placeholder":"1,2,3,null,4"}
    ],
    presets: [
        {"name":"Sparse","input":{"root":"1,2,3,null,4"}},
        {"name":"Full","input":{"root":"8,4,12,2,6,10,14"}},
        {"name":"Right","input":{"root":"-1,null,2,null,3"}},
        {"name":"Leaf","input":{"root":"7"}}
    ],
    randomInput: ()=>({root:[roll(10),roll(10),roll(10),"null",roll(10),roll(10)].join(",")}),
    code: `class Solution {
    int height(TreeNode* root)
    {
        if (! root)
            return 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        return max(height(root->left), height(root->right)) + 1;
    }
\x20\x20\x20\x20
    void dfs(TreeNode* root, vector<vector<string>>& ret, int h, int l, int r)
    {
        if (! root)
            return ;
\x20\x20\x20\x20\x20\x20\x20\x20
        int m = l + (r - l) / 2;
\x20\x20\x20\x20\x20\x20\x20\x20
        ret[h][m] = to_string(root->val);
\x20\x20\x20\x20\x20\x20\x20\x20
        dfs(root->left, ret, h + 1, l, m);
        dfs(root->right, ret, h + 1, m + 1, r);
    }
\x20\x20\x20\x20
public:
    vector<vector<string>> printTree(TreeNode* root) {
        int h = height(root);
        int w = (1 << h) - 1;
\x20\x20\x20\x20\x20\x20\x20\x20
        vector<vector<string>> ret(h, vector<string>(w));
\x20\x20\x20\x20\x20\x20\x20\x20
        dfs(root, ret, 0, 0, w);
\x20\x20\x20\x20\x20\x20\x20\x20
        return ret;
    }
};`.split("\n"),
    trace(input) {
        return solve(input, playback("655. Print Binary Tree"));
    }
};
