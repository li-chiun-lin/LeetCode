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

function plot({root,focus,ord,ids,left,right,k},ui) {
    const active=left<right;
    tree(root,focus,active?[ids[left],ids[right]]:[],ui);
    ui.row("Inorder · target "+k,ord.slice(0,12),i=>ids[i]===focus?"brass":active&&(i===left||i===right)?"teal":"neutral");
    if (active) ui.row("Current values",["L → "+ord[left],"R → "+ord[right]],()=>"teal");
}

const solve = ({root:text,k},{show,finish})=>{
    const root=parseTree(text), ord=[], ids=[];
    let left=0,right=-1;
    const state=focus=>()=>({root,focus,ord,ids,left,right,k});
    function inorder(node) {
        if (!node) return;
        inorder(node.left);
        ord.push(node.v);
        ids.push(node.id);
        show("INORDER","Append "+node.v+" after the left subtree.",state(node.id));
        inorder(node.right);
    }
    inorder(root);
    right=ord.length-1;
    while (left<right) {
        const sum=ord[left]+ord[right];
        const note=ord[left]+" + "+ord[right]+" = "+sum;
        if (sum===k) return finish(true,note+" · Pair found",state());
        show(sum<k?"LEFT + 1":"RIGHT − 1",note+(sum<k?" < ":" > ")+k,state());
        if (sum<k) ++left;
        else --right;
    }
    return finish(false,"No distinct pair sums to "+k+".",state());
};

export default {
    id: 653,
    title: "653. Two Sum IV - Input is a BST",
    subtitle: "Collect sorted values in order. Move the lower or upper pointer according to the sum.",
    stageOnly: true,
    fields: [
        {"key":"root","label":"Level order with null gaps","type":"text","placeholder":"5,3,6,2,4,null,7"},
        {"key":"k","label":"Target sum","type":"number","placeholder":"9"}
    ],
    presets: [
        {"name":"Found","input":{"root":"5,3,6,2,4,null,7","k":9}},
        {"name":"Absent","input":{"root":"5,3,6,2,4,null,7","k":28}},
        {"name":"Signed","input":{"root":"0,-4,6,null,-1,3","k":-1}},
        {"name":"Single","input":{"root":"4","k":8}}
    ],
    randomInput: ()=>{
        const v=roll(15)-7;
        return {root:[v,v-4,v+5,v-6,v-2,v+1,v+8].join(","),k:2*v+roll(18)-9};
    },
    code: `class Solution {
public:
    void inorder(TreeNode *root, vector<int> &ord)
    {
        if (root == NULL)
            return;
\x20\x20\x20\x20\x20\x20\x20\x20
        inorder(root->left, ord);
        ord.push_back(root->val);
        inorder(root->right, ord);
    }

    bool findTarget(TreeNode* root, int k) {
        vector<int> ord;
\x20\x20\x20\x20\x20\x20\x20\x20
        inorder(root, ord);
\x20\x20\x20\x20\x20\x20\x20\x20
        int left = 0;
        int right = ord.size() - 1;
        int sum = 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        while (left < right)
        {
            sum = ord[left] + ord[right];
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            if (sum < k)
                ++ left;
            else if (sum > k)
                -- right;
            else
                return true;
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return false;
    }
};`.split("\n"),
    trace(input) {
        return solve(input, playback("653. Two Sum IV - Input is a BST"));
    }
};
