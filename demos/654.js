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

function plot({root,nums,l,r,m},ui) {
    const start=Math.max(0,(m??0)-6);
    ui.row("Active range",nums.slice(start,start+12),i=>start+i===m?"brass":start+i>=l&&start+i<=r?"teal":"neutral");
    tree(root,m,[],ui);
}

const solve = ({nums},{show,finish})=>{
    const holder={};
    const state=(l,r,m)=>()=>({root:holder.root,nums,l,r,m});
    function dfs(l,r,parent,side) {
        if (l>r) {
            parent[side]=null;
            return;
        }
        let m=l;
        for (let i=l+1;i<=r;++i) if (nums[i]>nums[m]) m=i;
        const node={id:m,v:nums[m],left:null,right:null};
        parent[side]=node;
        show("SPLIT","Maximum "+nums[m]+" in ["+l+", "+r+"] becomes the root here.",state(l,r,m));
        dfs(l,m-1,node,"left");
        dfs(m+1,r,node,"right");
    }
    dfs(0,nums.length-1,holder,"root");
    const result=bfs(holder.root);
    return finish(result,"Constructed "+nums.length+" nodes.",state());
};

export default {
    id: 654,
    title: "654. Maximum Binary Tree",
    subtitle: "Choose the maximum in each inclusive range. Recurse on the values to either side.",
    stageOnly: true,
    fields: [
        {"key":"nums","label":"Distinct integers","type":"array","placeholder":"3,2,1,6,0,5"}
    ],
    presets: [
        {"name":"Mixed","input":{"nums":[3,2,1,6,0,5]}},
        {"name":"Ascending","input":{"nums":[1,2,3,4]}},
        {"name":"Descending","input":{"nums":[8,7,4,2]}},
        {"name":"Single","input":{"nums":[0]}}
    ],
    randomInput: ()=>{
        const pool=Array.from({length:20},(_,i)=>i);
        return {nums:Array.from({length:4+roll(5)},()=>pool.splice(roll(pool.length),1)[0])};
    },
    code: `class Solution {
    TreeNode* dfs(vector<int>& nums, int l, int r)
    {
        if (l > r)
            return NULL;
\x20\x20\x20\x20\x20\x20\x20\x20
        int m = max_element(begin(nums) + l, begin(nums) + r + 1) - begin(nums);
\x20\x20\x20\x20\x20\x20\x20\x20
        return new TreeNode(nums[m]
                , dfs(nums, l, m - 1)
                , dfs(nums, m + 1, r));
    }
\x20\x20\x20\x20
public:
    TreeNode* constructMaximumBinaryTree(vector<int>& nums) {
        return dfs(nums, 0, nums.size() - 1);
    }
};`.split("\n"),
    trace(input) {
        return solve(input, playback("654. Maximum Binary Tree"));
    }
};
