import { PALETTE as P, TONES, createAtelierCanvas, drawAtelierHeader,
    drawCard, drawPill, drawArrowSegment, svgEl } from "../site/atelier_svg.js";

function renderSvg({tree,key,path,phase,note}) {
    const positions=[],links=[];
    function layout(node,depth,parent) {
        if(!node)return;
        const pos={value:node.value,y:118+depth*75};
        layout(node.left,depth+1,pos);
        positions.push(pos);
        if(parent)links.push([parent,pos]);
        layout(node.right,depth+1,pos);
    }
    layout(tree,0);
    const h=Math.max(430,278+30*path.length,Math.max(0,...positions.map(p=>p.y))+198);
    const svg=createAtelierCanvas(920,h,note);
    drawAtelierHeader(svg,{title:"450. Delete Node in a BST",subtitle:"key = "+key,badgeText:phase,
        badgeTone:phase==="COMPLETE"?"emerald":"brass"});
    drawCard(svg,23,71,605,h-210);
    drawCard(svg,645,71,251,h-210);
    drawPill(svg,770,102,193,28,"Search and splice",TONES.indigo);
    path.forEach((v,i)=>drawPill(svg,770,147+30*i,165,24,v,v===key?TONES.crimson:TONES.brass));
    positions.forEach((p,i)=>{
        p.x=42+565*(i+.5)/positions.length;
        const color=p.value===key?P.crimsonBright:path.includes(p.value)?P.brass:P.teal;
        svg.appendChild(svgEl("circle",{cx:p.x,cy:p.y,r:21,fill:P.cardInner,stroke:color,"stroke-width":2}));
        svg.appendChild(svgEl("text",{x:p.x,y:p.y+4,"text-anchor":"middle",fill:color,"font-size":11},p.value));
    });
    if(!tree)drawPill(svg,325,165,200,34,"Empty tree",TONES.neutral);
    links.forEach(([a,b])=>{
        const f=22/Math.hypot(b.x-a.x,b.y-a.y);
        drawArrowSegment(svg,[a.x+(b.x-a.x)*f,a.y+75*f],[b.x-(b.x-a.x)*f,b.y-75*f],
            path.includes(b.value)?P.brass:P.teal);
    });
    drawPill(svg,460,h-98,836,31,"Inorder   [ "+positions.map(p=>p.value).join(", ")+" ]",TONES.indigo);
    drawPill(svg,460,h-43,850,40,note,{...TONES[phase==="COMPLETE"?"emerald":"neutral"],fontSize:14});
    return svg;
}

export default {
    id: 450,
    title: "450. Delete Node in a BST \u2014 BST subtree promotion",
    subtitle: "Promote the left subtree and reattach the right subtree in $O(h)$ time and $O(h)$ stack space.",
    stageOnly: true,
    fields: [{ "key": "root", "label": "root", "type": "text", "placeholder": "[5,3,6,2,4,null,7]" },
        { "key": "key", "label": "key", "type": "number", "placeholder": "3" }],
    presets: [{ "name": "Example 1", "input": { "root": "5,3,6,2,4,null,7", "key": 3 } },
        { "name": "Example 2", "input": { "root": "2,1,3", "key": 2 } },
        { "name": "Example 3", "input": { "root": "1", "key": 9 } }],
    randomInput() {
        const r = limit => Math.floor(Math.random() * limit);
        return { root: JSON.stringify([10,4,14+r(5),1+r(3),6+r(4),12,20]), key: 10 };
    },
    code: [
        "class Solution {",
        "public:",
        "    TreeNode* deleteNode(TreeNode* root, int key) {",
        "        // Reaching an empty child leaves the original search path unchanged.",
        "        if (! root)",
        "            return root;",
        "",
        "        if (key < root->val)",
        "            root->left = deleteNode(root->left, key);",
        "        else if (root->val < key)",
        "            root->right = deleteNode(root->right, key);",
        "        else",
        "        {",
        "            if (! root->left)",
        "                return root->right;",
        "",
        "            if (! root->right)",
        "                return root->left;",
        "",
        "            TreeNode *ptr = root->left;",
        "            while (ptr->right)",
        "                ptr = ptr->right;",
        "",
        "            ptr->right = root->right;",
        "",
        "            return root->left;",
        "        }",
        "",
        "        return root;",
        "    }",
        "};"
    ],
    trace({root,key}) {
        if(!Number.isInteger(key)||Math.abs(key)>100000)throw Error("key must be an integer from -100000 to 100000.");
        let data;
        try {data=JSON.parse(root.trim().startsWith("[")?root:"["+root+"]");}
        catch {throw Error("Enter root in level order, e.g. [5,3,6,null,4].");}
        if(!Array.isArray(data)||data.some(v=>v!==null&&(!Number.isInteger(v)||Math.abs(v)>100000)))
            throw Error("root accepts null slots and integers from -100000 to 100000.");
        const holder={tree:data[0]==null?null:{value:data[0]}};
        const nodes=holder.tree?[[holder.tree,-Infinity,Infinity]]:[];
        let index=1;
        for(const [node,lo,hi] of nodes) {
            if(nodes.length>10||node.value<=lo||node.value>=hi)throw Error("Use a valid BST with up to 10 distinct nodes.");
            for(const side of ["left","right"]) {
                const value=data[index++];
                if(value==null)continue;
                node[side]={value};
                nodes.push([node[side],side==="left"?lo:node.value,side==="left"?node.value:hi]);
            }
        }
        if(index<data.length)throw Error("Remove nodes without a parent.");
        const path=[],steps=[];
        function frame(phase,note) {
            const snap={phase,note,key,path:path.slice(),tree:structuredClone(holder.tree)};
            steps.push({title:phase,note,views:[{type:"custom",frameless:true,
                render(host){host.appendChild(renderSvg(snap));}}]});
        }
        function remove(node) {
            if(!node)return null;
            path.push(node.value);
            frame("SEARCH","Compare "+key+" with "+node.value+".");
            if(key<node.value)node.left=remove(node.left);
            else if(key>node.value)node.right=remove(node.right);
            else {
                if(!node.left||!node.right) {
                    frame("BYPASS","Replace the matching node with its surviving child or null.");
                    return node.left||node.right||null;
                }
                let ptr=node.left;
                while(ptr) {
                    path.push(ptr.value);
                    frame("PREDECESSOR","Locate the rightmost node in the left subtree: "+ptr.value+".");
                    if(!ptr.right)break;
                    ptr=ptr.right;
                }
                ptr.right=node.right;
                return node.left;
            }
            return node;
        }
        holder.tree=remove(holder.tree);
        frame("COMPLETE",path.includes(key)?"Removed "+key+". The inorder traversal remains sorted.":"Key absent. Return the original tree.");
        const result=[], pending=[holder.tree];
        for(const node of pending) {
            result.push(node?.value ?? null);
            if(node) pending.push(node.left,node.right);
        }
        while(result.at(-1)===null) result.pop();
        steps.at(-1).result=result;
        steps.at(-1).computationComplete=true;
        return steps;
    }
};
