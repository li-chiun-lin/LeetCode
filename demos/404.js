import { PALETTE as P, TONES, FONT_MONO, createAtelierCanvas, drawAtelierHeader,
    drawCard, drawPill, drawArrowSegment, svgEl } from "../site/atelier_svg.js";

function renderSvg({ root, path, leaves, phase, note, depth }) {
    const height = Math.max(410, 218 + depth*80);
    const svg=createAtelierCanvas(920,height,note);
    drawAtelierHeader(svg,{title:"404. Sum of Left Leaves", badgeText:phase,
        badgeTone:phase==="COMPLETE"?"emerald":phase==="COUNT"?"teal":"brass"});
    drawCard(svg,24,72,576,height-173);
    drawCard(svg,618,72,278,height-173);
    drawPill(svg,757,103,188,26,"RECURSION STACK",TONES.indigo);
    path.forEach((node,j)=>drawPill(svg,757,143+j*34,202,27,
        node.side+"   "+node.value,j===path.length-1?TONES.brass:TONES.neutral));
    const edges=[];
    function visit(node,left,right,y) {
        if (!node) return;
        const x=(left+right)/2;
        const color=leaves.includes(node)?P.emerald:path.includes(node)?P.brass:P.textMuted;
        svg.appendChild(svgEl("circle",{cx:x,cy:y,r:23,fill:P.cardInner,stroke:color,"stroke-width":2}));
        svg.appendChild(svgEl("text",{x,y:y+5,fill:color,"text-anchor":"middle",
            "font-family":FONT_MONO,"font-size":13},node.value));
        for (const [child,a,b] of [[node.left,left,x],[node.right,x,right]]) {
            if (!child) continue;
            const dx=(a+b)/2-x, dist=Math.hypot(dx,80);
            edges.push([[x+24*dx/dist,y+24*80/dist],[x+dx-24*dx/dist,y+80-24*80/dist],
                path.includes(child)?P.brass:leaves.includes(child)?P.emerald:P.borderStrong]);
            visit(child,a,b,y+80);
        }
    }
    visit(root,38,586,116);
    for (const [a,b,color] of edges) drawArrowSegment(svg,a,b,color);
    drawPill(svg,757,height-134,234,34,"Left leaves   "+leaves.reduce((s,n)=>s+n.value,0),TONES.emerald);
    drawPill(svg,460,height-50,860,42,note,{...TONES[phase==="COMPLETE"?"emerald":"neutral"],fontSize:15});
    return svg;
}

export default {
    id: 404,
    title: "404. Sum of Left Leaves \u2014 Left leaf recursion",
    subtitle: "Visit each node once and count only leaves entered from the left in $O(n)$ time and $O(h)$ stack space.",
    stageOnly: true,
    fields: [{ "key": "root", "label": "root", "type": "text", "placeholder": "3,9,20,null,null,15,7" }],
    presets: [{ "name": "Example 1", "input": { "root": "3,9,20,null,null,15,7" } },
        { "name": "Example 2", "input": { "root": "1" } },
        { "name": "Example 3", "input": { "root": "1,2,3" } }],
    randomInput() {
        const r = limit => Math.floor(Math.random() * limit);
        const root = [r(20), 1 + r(19), r(20)];
        if (r(2)) root.push(1 + r(19), r(20), 1 + r(19), r(20));
        else root.push(null, null, 1 + r(19), r(20));
        return { root: JSON.stringify(root).slice(1, -1) };
    },
    code: [
        "class Solution {",
        "public:",
        "    int rec(TreeNode *root, bool isLeft)",
        "    {",
        "        if (! root)",
        "            return 0;",
        "",
        "        if (! root->left && ! root->right)",
        "            // The flag describes the edge into this leaf, not its value.",
        "            return isLeft ? root->val : 0;",
        "",
        "        return rec(root->left, true) + rec(root->right, false);",
        "    }",
        "",
        "    int sumOfLeftLeaves(TreeNode* root) {",
        "        return rec(root, false);",
        "    }",
        "};"
    ],
    trace({ root }) {
        let values;
        try { values=JSON.parse("["+root+"]"); }
        catch { throw Error("root expects level order, for example 3,9,20,null,null,15,7."); }
        if (!values.length || values[0]===null || values.some(v=>v!==null && (!Number.isInteger(v)||Math.abs(v)>1000)))
            throw Error("Use a nonempty root with integer values from -1000 to 1000 and null for missing children.");
        const tree={value:values[0],side:"root",level:0}, queue=[tree];
        let cursor=1,depth=0;
        for (const parent of queue) for (const side of ["left","right"]) {
            const value=values[cursor++];
            if (value==null) continue;
            depth=parent.level+1;
            if (depth>3) throw Error("Use at most four levels for the tree diagram.");
            parent[side]={value,level:depth,side};
            queue.push(parent[side]);
        }
        if (cursor<values.length) throw Error("Remove entries after the last available child slot.");
        const steps=[],path=[],leaves=[];
        function frame(phase,note) {
            const snap={root:tree,path:[...path],leaves:[...leaves],depth,phase,note};
            steps.push({title:phase,note,views:[{type:"custom",frameless:true,
                render(host){host.appendChild(renderSvg(snap));}}]});
        }
        function rec(node,isLeft) {
            if (!node) return 0;
            path.push(node);
            let sum=0;
            if (!node.left && !node.right) {
                if (isLeft) { leaves.push(node); sum=node.value; }
                frame(isLeft?"COUNT":"SKIP",node.value+(isLeft?" is a left leaf.":" has no incoming left edge."));
            } else {
                frame("DESCEND","Visit the children of "+node.value+" from left to right.");
                const left=rec(node.left,true),right=rec(node.right,false);
                sum=left+right;
                frame("COMBINE","At "+node.value+" add "+left+" + "+right+" = "+sum+".");
            }
            path.pop();
            return sum;
        }
        const answer=rec(tree,false);
        frame("COMPLETE","Sum of the highlighted left leaves = "+answer);
        steps.at(-1).result=answer;
        steps.at(-1).computationComplete=true;
        return steps;
    }
};
