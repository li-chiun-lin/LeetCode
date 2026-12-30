import { PALETTE as P, TONES, drawAtelierHeader, drawCard, drawPill, drawArrowSegment,
    createAtelierCanvas, svgEl } from "../site/atelier_svg.js";

function renderSvg({source,copy,tokens,index,active,phase,note,masked}) {
    const svg=createAtelierCanvas(920,550,note);
    drawAtelierHeader(svg,{title:"449. Serialize and Deserialize BST",badgeText:phase,
        badgeTone:phase==="COMPLETE"?"emerald":phase==="ENCODE"?"brass":"teal"});
    function tree(root,origin,title,color) {
        drawCard(svg,origin,73,426,283);
        drawPill(svg,origin+213,98,245,25,title,TONES.neutral);
        const links=[];
        function visit(node,x,y,gap) {
            if(!node)return;
            const stroke=node.value===active?P.brass:color;
            svg.appendChild(svgEl("circle",{cx:x,cy:y,r:19,fill:P.cardInner,stroke,"stroke-width":2}));
            svg.appendChild(svgEl("text",{x,y:y+4,fill:stroke,"font-size":11,"text-anchor":"middle"},node.value));
            for(const [child,dir] of [[node.left,-1],[node.right,1]])if(child) {
                const delta=gap*dir,f=20/Math.hypot(delta,62);
                links.push([[x+delta*f,y+62*f],[x+delta*(1-f),y+62*(1-f)]]);
                visit(child,x+delta,y+62,gap/2);
            }
        }
        visit(root,origin+213,144,105);
        if(!root)drawPill(svg,origin+213,216,170,30,"Empty",TONES.neutral);
        links.forEach(([a,b])=>drawArrowSegment(svg,a,b,color));
    }
    tree(source,24,"Original tree",P.indigo);
    tree(copy,470,"Reconstructed tree",P.teal);
    const first=Math.max(0,Math.min(index-5,tokens.length-12));
    drawPill(svg,460,383,768,27,masked?"Mask: 1 = left, 2 = right, 3 = both, 0 = leaf":"Preorder: 1 precedes a value, 0 marks a missing child",TONES.indigo);
    tokens.slice(first,first+12).forEach((token,j)=>drawPill(svg,75+j*70,434,65,33,token,
        first+j===index?TONES.brass:first+j<index?TONES.teal:TONES.neutral));
    if(!tokens.length)drawPill(svg,460,434,190,28,"Empty stream",TONES.neutral);
    drawPill(svg,460,501,850,43,note,{...TONES[phase==="COMPLETE"?"emerald":"neutral"],fontSize:14});
    return svg;
}

function roundTrip({root},masked) {
    let data;
    try {data=JSON.parse(root.trim().startsWith("[")?root:"["+root+"]");}
    catch {throw Error("root expects level order, e.g. [5,2,7,null,4].");}
    if(!Array.isArray(data)||data.some(v=>v!==null&&(!Number.isInteger(v)||v<0||v>10000)))
        throw Error("Use integer values 0 to 10000 and null for missing children. Use [] for empty.");
    const source=data[0]==null?null:{value:data[0]};
    const queue=source?[[source,-1,10001,0]]:[];
    let cursor=1;
    for(const [node,lo,hi,depth] of queue) {
        if(depth>3)throw Error("Use up to four levels for the side-by-side trees.");
        if(node.value<=lo||node.value>=hi)throw Error("root must be a BST with smaller left and larger right descendants.");
        for(const side of ["left","right"]) {
            const value=data[cursor++];
            if(value==null)continue;
            node[side]={value};
            queue.push([node[side],side==="left"?lo:node.value,side==="left"?node.value:hi,depth+1]);
        }
    }
    if(cursor<data.length)throw Error("Remove entries that have no parent slot.");
    const steps=[],tokens=[],holder={};
    function frame(phase,note,index,active) {
        const snap={phase,note,index,active,source,masked,tokens:tokens.slice(),copy:structuredClone(holder.root)};
        steps.push({title:phase,note,views:[{type:"custom",frameless:true,
            render(host){host.appendChild(renderSvg(snap));}}]});
    }
    function encode(node) {
        if(!node) {
            if(!masked) {
                tokens.push(0);
                frame("ENCODE","Write 0 for a missing subtree.",tokens.length-1);
            }
            return;
        }
        const marker=masked?Number(!!node.left)+2*Number(!!node.right):1;
        tokens.push(marker,node.value);
        frame("ENCODE","Write marker "+marker+" and value "+node.value+".",tokens.length-2,node.value);
        encode(node.left);
        encode(node.right);
    }
    encode(source);
    cursor=0;
    frame("REWIND","Read the serialized stream from its first token.",0);
    function decode(parent,slot) {
        if(cursor===tokens.length)return;
        const marker=tokens[cursor++];
        if(!masked&&marker===0) {
            frame("DECODE","The "+slot+" subtree is empty.",cursor-1);
            return;
        }
        const node={value:tokens[cursor++]};
        parent[slot]=node;
        frame("DECODE","Read "+marker+" and attach "+node.value+" at "+slot+".",cursor-2,node.value);
        if(!masked||(marker&1))decode(node,"left");
        if(!masked||(marker&2))decode(node,"right");
    }
    decode(holder,"root");
    frame("COMPLETE","Consumed "+cursor+" tokens. Return the reconstructed BST.",cursor);
    const result=[], pending=[holder.root];
    for(const node of pending) {
        result.push(node?.value ?? null);
        if(node) pending.push(node.left,node.right);
    }
    while(result.at(-1)===null) result.pop();
    steps.at(-1).tokens=tokens;
    steps.at(-1).result=result;
    steps.at(-1).computationComplete=true;
    return steps;
}

export default {
    id: 449,
    title: "449. Serialize and Deserialize BST \u2014 Null tokens",
    subtitle: "Compare two preorder codecs with $O(n)$ time and space.",
    stageOnly: true,
    fields: [{ "key": "root", "label": "root", "type": "text", "placeholder": "[2,1,3]" }],
    presets: [{ "name": "Example 1", "input": { "root": "2,1,3" } },
        { "name": "Example 2", "input": { "root": "5,2,7,null,4" } },
        { "name": "Example 3", "input": { "root": "null" } }],
    randomInput() {
        const r = limit => Math.floor(Math.random() * limit);
        return { root: JSON.stringify([20,8+r(4),30+r(4),r(6),null,22+r(6),37+r(4)]) };
    },
    approaches: [{ name: "Null tokens",
            subtitle: "Encode missing children explicitly and decode preorder in $O(n)$ time and space.",
            code: [
                "class Codec {",
                "    void dfs(TreeNode* root, string& data)",
                "    {",
                "        // A zero consumes one missing child slot without reading a value.",
                "        if (! root)",
                "        {",
                "            data += \" 0 \";",
                "            return ;",
                "        }",
                "",
                "        data += \" 1 \";",
                "        data += to_string(root->val);",
                "",
                "        dfs(root->left, data);",
                "        dfs(root->right, data);",
                "    }",
                "",
                "    TreeNode* travel(stringstream &ss)",
                "    {",
                "        string token;",
                "        ss >> token;",
                "",
                "        if (token == \"0\")",
                "        {",
                "            return NULL;",
                "        }",
                "        else",
                "        {",
                "            ss >> token;",
                "            TreeNode* n = new TreeNode(stoi(token));",
                "            n->left = travel(ss);",
                "            n->right = travel(ss);",
                "",
                "            return n;",
                "        }",
                "    }",
                "",
                "public:",
                "    string serialize(TreeNode* root) {",
                "        string data = \"\";",
                "",
                "        dfs(root, data);",
                "",
                "        return data;",
                "    }",
                "",
                "    TreeNode* deserialize(string data) {",
                "        stringstream ss(data);",
                "",
                "        return travel(ss);",
                "    }",
                "};"
            ],
            trace(input) { return roundTrip(input,false); } }, { name: "Child masks",
            subtitle: "Read two child-presence bits per node to reconstruct preorder in $O(n)$ time and space.",
            code: [
                "class Codec {",
                "    void ser(TreeNode* root, string& data)",
                "    {",
                "        // Missing children have no tokens because the parent mask records their absence.",
                "        if (! root)",
                "            return ;",
                "",
                "        int mask = 0;",
                "",
                "        if (root->left)",
                "            mask |= 1;",
                "",
                "        if (root->right)",
                "            mask |= 2;",
                "",
                "        data += \" \" + to_string(mask) + \" \";",
                "        data += to_string(root->val);",
                "",
                "        ser(root->left, data);",
                "        ser(root->right, data);",
                "    }",
                "",
                "    TreeNode* des(stringstream &ss)",
                "    {",
                "        string token;",
                "",
                "        if (! (ss >> token))",
                "            return NULL;",
                "",
                "        int mask = stoi(token);",
                "",
                "        ss >> token;",
                "        int v = stoi(token);",
                "",
                "        TreeNode* n = new TreeNode(v);",
                "",
                "        if (mask & 1)",
                "            n->left = des(ss);",
                "",
                "        if (mask & 2)",
                "            n->right = des(ss);",
                "",
                "        return n;",
                "    }",
                "",
                "public:",
                "    string serialize(TreeNode* root) {",
                "        string data = \"\";",
                "",
                "        ser(root, data);",
                "",
                "        return data;",
                "    }",
                "",
                "    TreeNode* deserialize(string data) {",
                "        stringstream ss(data);",
                "",
                "        return des(ss);",
                "    }",
                "};"
            ],
            trace(input) { return roundTrip(input,true); } }]
};
