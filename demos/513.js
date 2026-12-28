import {TONES, PALETTE as P, drawAtelierHeader, createAtelierCanvas, drawPill, drawArrowSegment, svgEl} from "../site/atelier_svg.js";

function renderSvg({levels,queue,remaining,first,current,phase,note}) {
    const svg=createAtelierCanvas(920,524,note);
    drawAtelierHeader(svg,{title:"513. Find Bottom Left Tree Value",badgeText:phase,badgeTone:phase==="COMPLETE"?"emerald":"brass"});
    const active=first.depth;
    svg.appendChild(svgEl("rect",{x:20,y:first.y-29,width:555,height:58,rx:16,fill:P.tealBg}));
    const path=new Set();
    for(let p=first;p;p=p.parent)path.add(p);
    for(const level of levels)for(const u of level) {
        const tone=u===first?TONES.emerald:u===current?TONES.brass:queue.includes(u)?TONES.teal:TONES.neutral;
        svg.appendChild(svgEl("circle",{cx:u.x,cy:u.y,r:24,fill:tone.fill,stroke:tone.border,"stroke-width":2}));
        svg.appendChild(svgEl("text",{x:u.x,y:u.y+4,"font-size":Math.min(14,68/String(u.v).length),fill:tone.fg,"text-anchor":"middle"},u.v));
    }
    drawPill(svg,742,102,292,33,"Level "+active+"    leftmost = "+first.v,TONES.emerald);
    drawPill(svg,742,154,284,28,"Queue    front at upper left",TONES.indigo);
    queue.forEach((u,i)=>drawPill(svg,668+(i%2)*147,197+36*Math.floor(i/2),137,31,u.v,i<remaining?TONES.teal:TONES.indigo));
    drawPill(svg,742,404,292,32,"Current row left = "+remaining,TONES.teal);
    drawPill(svg,460,476,858,40,note,phase==="COMPLETE"?TONES.emerald:TONES.indigo);
    for(const level of levels.slice(1))for(const u of level) {
        const a=u.parent,dx=u.x-a.x,dy=u.y-a.y,t=25/Math.hypot(dx,dy);
        drawArrowSegment(svg,[a.x+t*dx,a.y+t*dy],[u.x-t*dx,u.y-t*dy],path.has(u)?P.emerald:P.indigo);
    }
    return svg;
}

export default {
    id: 513, title: "513. Find Bottom Left Tree Value — Level fronts",
    subtitle: "Save each level's first node in $O(n)$ time with $O(w)$ queue space.",
    stageOnly: true,
    fields: [{key:"root",label:"Tree in level order",type:"text",placeholder:"[1,2,3,4,null,5,6,null,null,7]"}],
    presets: [{name:"Deep right subtree",input:{root:"[1,2,3,4,null,5,6,null,null,7]"}},
        {name:"Two siblings",input:{root:"[2,1,3]"}},{name:"Only right children",input:{root:"[5,null,4,null,3]"}}],
    randomInput() {
        const r=()=>Math.floor(Math.random()*31)-15;
        return {root:JSON.stringify([r(),r(),r(),r(),null,r(),r(),Math.random()<.5?null:r(),null,r()])};
    },
    code: `class Solution {
public:
    int findBottomLeftValue(TreeNode* root) {
        int leftmost = 0;
        int remaining = 0;
        queue<TreeNode*> nodes;
        nodes.push(root);

        while ((remaining = nodes.size()))
        {
            // The front is still the first node of this level.
            leftmost = nodes.front()->val;

            while (remaining--)
            {
                auto node = nodes.front();
                nodes.pop();
                if (node->left)
                    nodes.push(node->left);
                if (node->right)
                    nodes.push(node->right);
            }
        }

        return leftmost;
    }
};`.split("\n"),
    trace({root}) {
        let a;
        try {a=JSON.parse(root);}catch{throw Error("Enter root in JSON level order such as [2,1,3].");}
        if(!Array.isArray(a)||a[0]==null||a.some(v=>v!==null&&(!Number.isInteger(v)||v< -2147483648||v>2147483647)))
            throw Error("Use a nonempty tree with signed 32-bit integers and null for missing children.");
        const nodes=[{v:a[0],depth:0}],levels=[[nodes[0]]];
        let pos=1;
        for(const parent of nodes)for(const side of ["left","right"]) {
            const v=a[pos++];
            if(v==null)continue;
            const depth=parent.depth+1,u={v,parent,depth};
            if(depth>=6||nodes.length>=12)throw Error("Use at most 12 nodes in 6 levels.");
            (levels[depth]??=[]).push(u);
            parent[side]=u;nodes.push(u);
        }
        if(a.slice(pos).some(v=>v!==null))throw Error("Remove child entries that have no parent.");
        // Inorder ranks preserve left and right even across sparse levels.
        let rank=0;
        function layout(u) {
            if(!u)return;
            layout(u.left);
            u.x=297+(rank++-(nodes.length-1)/2)*Math.min(102,537/nodes.length);
            u.y=110+u.depth*Math.min(98,300/Math.max(1,levels.length-1));
            layout(u.right);
        }
        layout(nodes[0]);
        const steps=[],queue=[nodes[0]];
        let first,remaining;
        function show(phase,current,note) {
            const snap={levels,first,current,remaining,queue:queue.slice(),phase,note};
            steps.push({title:phase+" at level "+first.depth,note,views:[{type:"custom",frameless:true,render(host){host.appendChild(renderSvg(snap));}}]});
        }
        while((remaining=queue.length)) {
            first=queue[0];
            show("FRONT",first,"Save "+first.v+" before removing any of the "+remaining+" nodes in this level.");
            while(remaining--) {
                const node=queue.shift();
                if(node.left)queue.push(node.left);
                if(node.right)queue.push(node.right);
                show("EXPAND",node,"Pop "+node.v+". Enqueue existing children from left to right.");
            }
        }
        show("COMPLETE",first,"The queue is empty. Return the deepest level's first value, "+first.v+".");
        steps.at(-1).result=first.v;
        return steps;
    }
};
