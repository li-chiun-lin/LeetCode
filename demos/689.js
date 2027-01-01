import {
    createAtelierCanvas, drawAtelierHeader, drawPill,
    TONES, FONT_MONO
} from "../site/atelier_svg.js";

const roll = n => Math.floor(Math.random() * n);

function check(ok, message) {
    if (!ok) throw new Error(message);
}

function playback() {
    const steps = [];
    let truncated = false;
    function show(title, note, state, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 180) {
            truncated = true;
            return;
        }
        // Preserve only the visible columns around the middle window.
        const offset = Math.max(0, Math.min(state.focus-7, state.nums.length-15));
        const snapshot = {...state, offset};
        for (const key of ["nums","prefix","left","right"])
            snapshot[key] = state[key].slice(offset,offset+(key === "prefix" ? 16 : 15));
        const step = {title, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const mobile = globalThis.matchMedia?.("(max-width: 640px)").matches;
                const width = mobile ? 420 : 920;
                const svg = createAtelierCanvas(width, 440, note);
                drawAtelierHeader(svg, {width, title: "689. Maximum Sum of 3 Non-Overlapping Subarrays", badgeText: title,
                    badgeTone: done ? "emerald" : "brass"});
                const pill = (x, y, w, value, tone = "neutral", h = 34, size = 16) =>
                    drawPill(svg, x, y, w, h, String(value), {...TONES[tone], fontFamily: FONT_MONO, fontSize: size});
                const bottom = paint(snapshot, width, pill, svg);
                const lines = note.match(mobile ? /.{1,36}(?:\s|$)|\S+/g : /.{1,84}(?:\s|$)|\S+/g) || [];
                lines.forEach((line, i) => pill(width/2, bottom + 24 + i*36, width-36,
                    line.trim(), done ? "emerald" : "teal", 32, 15));
                svg.setAttribute("viewBox", "0 0 " + width + " " + (bottom + 26 + lines.length*36));
                host.appendChild(svg);
                if (mobile) queueMicrotask(() => {
                    if (host.parentElement) host.parentElement.style.minWidth = "0";
                });
            }
        }]};
        if (done) {
            Object.assign(step, {result, computationComplete: true});
            if (truncated) step.playbackTruncated = true;
        }
        steps.push(step);
        return steps;
    }
    return show;
}

function paint({nums,k,prefix,left,right,focus,starts,best,offset}, w, pill) {
    const count = Math.min(w === 420 ? 8 : 15, nums.length);
    const start = Math.max(offset,Math.min(focus-3,offset+nums.length-count));
    const pitch = Math.min(85,(w-26)/count);
    const rows = [["Index",null],["Values",nums],["Prefix through index",prefix],
        ["Best start to left",left],["Best start to right",right]];
    rows.forEach(([label,data],r) => {
        const y = 80+r*78;
        pill(w/2,y,234,label,"neutral",26,14);
        for (let j = 0; j < count; j++) {
            const i = start+j;
            const group = starts.findIndex(x => x <= i && i < x+k);
            const tone = r === 1 && group >= 0 ? ["teal","brass","indigo"][group] :
                (r === 3 ? i === starts[1]-1 : r === 4 ? i === starts[1]+k : i === focus) ? "brass" : "neutral";
            pill(w/2+(j-(count-1)/2)*pitch,y+36,pitch-3,data ? data[i-offset+(r === 2 ? 1 : 0)] : i,tone);
        }
    });
    pill(w/2,488,w-42,"Best total " + best,"emerald");
    return 520;
}

export default {
    id: 689,
    title: "689. Maximum Sum of 3 Non-Overlapping Subarrays",
    subtitle: "Precompute the best starts on both sides of each middle window.",
    stageOnly: true,
    fields: [
        {"key":"nums","label":"nums","type":"array","placeholder":"1,2,1,2,6,7,5,1"},
        {"key":"k","label":"k","type":"number","placeholder":"2"}
    ],
    presets: [
        {"name":"Separated peaks","input":{"nums":[1,2,1,2,6,7,5,1],"k":2}},
        {"name":"Equal totals","input":{"nums":[1,2,1,2,1,2,1,2,1],"k":2}},
        {"name":"Exact fit","input":{"nums":[4,1,5],"k":1}}
    ],
    randomInput() {
        const k = 1+roll(3);
        return {nums:Array.from({length:3*k+roll(5)}, () => 1+roll(15)),k};
    },
    code: `class Solution
{
public:
    vector<int> maxSumOfThreeSubarrays(vector<int>& nums, int k)
    {
        int n = nums.size();
        int maxSum = 0;
        vector<int> prefixSum(n + 1, 0);
        vector<int> left(n, 0), right(n, n - k);
        vector<int> result(3);

        // Compute prefix sums
        for (int i = 0; i < n; ++i)
        {
            prefixSum[i + 1] = prefixSum[i] + nums[i];
        }

        // Calculate the best starting index for the first subarray for each position
        int currentMax = prefixSum[k];
        for (int i = k; i < n; ++i)
        {
            int currentSum = prefixSum[i + 1] - prefixSum[i + 1 - k];
            if (currentSum > currentMax)
            {
                left[i] = i + 1 - k;
                currentMax = currentSum;
            }
            else
            {
                left[i] = left[i - 1];
            }
        }

        // Calculate the best starting index for the third subarray for each position
        currentMax = prefixSum[n] - prefixSum[n - k];
        for (int i = n - k - 1; i >= 0; --i)
        {
            int currentSum = prefixSum[i + k] - prefixSum[i];
            if (currentSum >= currentMax)
            {
                right[i] = i;
                currentMax = currentSum;
            }
            else
            {
                right[i] = right[i + 1];
            }
        }

        // Find the maximum sum of three subarrays
        for (int i = k; i <= n - 2 * k; ++i)
        {
            int l = left[i - 1];
            int r = right[i + k];
            int currentSum = (prefixSum[i + k] - prefixSum[i]) +
                             (prefixSum[l + k] - prefixSum[l]) +
                             (prefixSum[r + k] - prefixSum[r]);

            if (currentSum > maxSum)
            {
                maxSum = currentSum;
                result = {l, i, r};
            }
        }

        return result;
    }
};`.split("\n"),
    trace({nums,k}) {
        check(Array.isArray(nums) && Number.isInteger(k) && k > 0 && nums.length >= 3*k,
            "Supply at least 3k values and a positive window length.");
        const n = nums.length, show = playback();
        const prefix = Array(n+1).fill(0), left = Array(n).fill(0), right = Array(n).fill(n-k);
        let best = 0, result = [0,0,0];
        const state = (focus,starts=[]) => ({nums,k,prefix,left,right,focus,starts,best});
        for (let i = 0; i < n; i++) prefix[i+1] = prefix[i]+nums[i];
        const sum = i => prefix[i+k]-prefix[i];
        show("PREFIX","Subtract two prefix sums to get a window sum.",state(0));
        let max = prefix[k];
        for (let i = k; i < n; i++) {
            const current = sum(i+1-k);
            left[i] = current > max ? i+1-k : left[i-1];
            max = Math.max(max,current);
        }
        show("LEFT","Replace the left start only for a larger sum.",state(n-1));
        max = sum(n-k);
        for (let i = n-k-1; i >= 0; i--) {
            const current = sum(i);
            right[i] = current >= max ? i : right[i+1];
            max = Math.max(max,current);
        }
        show("RIGHT","Scanning backward, take ties to keep the earliest start.",state(0));
        for (let i = k; i <= n-2*k; i++) {
            const l = left[i-1], r = right[i+k];
            const total = sum(l)+sum(i)+sum(r);
            if (total > best) {
                best = total;
                result = [l,i,r];
            }
            show("COMPARE",sum(l) + " + " + sum(i) + " + " + sum(r) + " = " + total,state(i,[l,i,r]));
        }
        return show("COMPLETE","Start at indices " + result.join(", ") + ".",state(result[1],result),result);
    }
};
