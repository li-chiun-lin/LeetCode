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

function bfs(root) {
    const queue = [root], out = [];
    for (const node of queue) {
        out.push(node?.v ?? null);
        if (node) queue.push(node.left, node.right);
    }
    while (out.at(-1) === null) out.pop();
    return out;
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

function plot({root,focus,marked,key,count,result},ui) {
    tree(root,focus,marked,ui);
    if (key) ui.row("Signature × "+count,[key],()=>"brass");
    ui.row("Repeated subtrees",result.slice(0,8).map(a=>JSON.stringify(a)),()=>"teal");
}

const solve = ({root:text},{show,finish})=>{
    const root=parseTree(text), groups=new Map(), marked=[], result=[];
    const state=(node,key="")=>()=>({root,focus:node?.id,marked,key,count:groups.get(key)?.length??0,result});
    show("START","An empty child contributes an empty string.",state());
    function dfs(node) {
        if (!node) return "";
        const key=node.v+"("+dfs(node.left)+","+dfs(node.right)+")";
        if (!groups.has(key)) groups.set(key,[]);
        groups.get(key).push(node);
        show("REGISTER","Store this root under its subtree signature.",state(node,key));
        return key;
    }
    dfs(root);
    for (const key of [...groups.keys()].sort()) {
        const nodes=groups.get(key);
        if (nodes.length>1) {
            marked.push(nodes[0].id);
            result.push(bfs(nodes[0]));
            show("SELECT","Keep one root for "+nodes.length+" identical subtrees.",state(nodes[0],key));
        }
    }
    return finish(result,"Distinct repeated subtrees · "+result.length,state());
};

export default {
    id: 652,
    title: "652. Find Duplicate Subtrees",
    subtitle: "Serialize both children before grouping equal subtree signatures in key order.",
    stageOnly: true,
    fields: [
        {"key":"root","label":"Level order with null gaps","type":"text","placeholder":"1,2,3,4,null,2,4,null,null,4"}
    ],
    presets: [
        {"name":"Repeats","input":{"root":"1,2,3,4,null,2,4,null,null,4"}},
        {"name":"Twins","input":{"root":"2,1,1"}},
        {"name":"Unique","input":{"root":"1,2,3"}},
        {"name":"Leaf","input":{"root":"0"}}
    ],
    randomInput: ()=>{
        const a=roll(8),b=roll(8);
        return {root:[roll(10),a,a,b,"null",b].join(",")};
    },
    code: `class Solution {
    string dfs(TreeNode *root, map<string, vector<TreeNode*> > &m)
    {
        if (! root)
            return "";
\x20\x20\x20\x20\x20\x20\x20\x20
        string s = to_string(root->val) + "("
                 + dfs(root->left, m) + ","
                 + dfs(root->right, m) + ")";
\x20\x20\x20\x20\x20\x20\x20\x20
        m[s].push_back(root);
\x20\x20\x20\x20\x20\x20\x20\x20
        return s;
    }
public:
    vector<TreeNode*> findDuplicateSubtrees(TreeNode* root) {
        vector<TreeNode*> ret;
        map<string, vector<TreeNode*> > m;
\x20\x20\x20\x20\x20\x20\x20\x20
        dfs(root, m);
\x20\x20\x20\x20\x20\x20\x20\x20
        for (auto i : m)
            if (i.second.size() > 1)
                ret.push_back(i.second[0]);
\x20\x20\x20\x20\x20\x20\x20\x20
        return ret;
    }
};`.split("\n"),
    trace(input) {
        return solve(input, playback("652. Find Duplicate Subtrees"));
    }
};
