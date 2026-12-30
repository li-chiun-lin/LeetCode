/**
 * Interactive atelier SVG visualization for LeetCode #355: Design Twitter.
 * Grounded strictly in `0/355. Design Twitter.md`:
 *   - vector<pair<int, int>> tweets; ({tweetId, userId})
 *   - map<int, map<int, bool>> following;
 *   - getNewsFeed scans tweets backward up to 10 matching tweets.
 */

import {
    FONT_MONO,
    FONT_UI,
    PALETTE,
    createAtelierCanvas,
    drawArrowSegment,
    drawAtelierHeader,
    drawCard,
    drawPill,
    drawVectorIcon,
    estTextWidth,
    fitFontSize,
    svgEl,
} from "../site/atelier_svg.js";

function parseOps(raw) {
    const str = String(raw ?? "").trim();
    if (!str) throw new Error("Enter commands like: post 1 5, feed 1, follow 1 2, post 2 6, feed 1");
    const ops = [];
    for (const part of str.split(/[,;\n]+/)) {
        const tok = part.trim();
        if (!tok) continue;
        const pieces = tok.split(/\s+/);
        const cmd = pieces[0].toLowerCase();
        if ((cmd === "post" || cmd === "posttweet") && pieces.length === 3) {
            const u = Number(pieces[1]);
            const t = Number(pieces[2]);
            if (!Number.isInteger(u) || !Number.isInteger(t)) throw new Error(`Invalid post args in "${tok}".`);
            ops.push({ type: "post", userId: u, tweetId: t });
        } else if ((cmd === "feed" || cmd === "getnewsfeed") && pieces.length === 2) {
            const u = Number(pieces[1]);
            if (!Number.isInteger(u)) throw new Error(`Invalid feed arg in "${tok}".`);
            ops.push({ type: "feed", userId: u });
        } else if ((cmd === "follow" || cmd === "unfollow") && pieces.length === 3) {
            const a = Number(pieces[1]);
            const b = Number(pieces[2]);
            if (!Number.isInteger(a) || !Number.isInteger(b)) throw new Error(`Invalid ${cmd} args in "${tok}".`);
            ops.push({ type: cmd, followerId: a, followeeId: b });
        } else {
            throw new Error(`Unknown command "${tok}". Use: post u t | feed u | follow a b | unfollow a b`);
        }
    }
    if (ops.length < 1) throw new Error("Provide at least 1 command.");
    if (ops.length > 22) throw new Error("Please enter at most 22 commands.");
    return ops;
}

function renderTwitterSvg(snap) {
    const W = 920;
    const topY = 60;
    const topH = 198;
    const midY = 270;
    const midH = 216;
    const retY = midY + midH + 12;
    const totalH = retY + 70 + 18;

    const svg = createAtelierCanvas(W, totalH, `Design Twitter: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "355. Design Twitter",
        subtitle: `|  Reverse tweet scan + following map  |  ${snap.opLabel}`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
        width: W,
    });

    // 1. Top Card: Global Chronological `tweets` Vector
    drawCard(svg, 32, topY, 856, topH);
    svg.appendChild(
        svgEl("text", { x: 52, y: topY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "GLOBAL tweets  (oldest -> newest)")
    );
    drawPill(svg, 868 - 78, topY + 20, 156, 22, `tweets.size() = ${snap.tweets.length}`, {
        fill: PALETTE.cardInner,
        border: PALETTE.borderStrong,
        fg: PALETTE.textMuted,
        fontFamily: FONT_MONO,
        fontSize: 10.2,
        fontWeight: 600,
    });

    if (snap.tweets.length === 0) {
        drawCard(svg, 52, topY + 56, 816, 106, PALETTE.border, 1.1, PALETTE.cardInner, 9);
        svg.appendChild(
            svgEl("text", { x: 460, y: topY + 109, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12.5, "text-anchor": "middle", "dominant-baseline": "central" }, "no tweets posted yet  { }")
        );
    } else {
        const maxShow = 10;
        const start = Math.max(0, snap.tweets.length - maxShow);
        const visible = snap.tweets.slice(start);
        const gap = 10;
        const cardW = Math.min(76, Math.floor((812 - (visible.length - 1) * gap) / visible.length));
        const totalW = visible.length * cardW + (visible.length - 1) * gap;
        const x0 = (W - totalW) / 2;
        const cy = topY + 70;
        const ch = 78;

        if (start > 0) {
            svg.appendChild(svgEl("text", { x: 52, y: cy + ch / 2, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.8, "dominant-baseline": "central" }, `+${start} older`));
        }

        visible.forEach((tw, localIdx) => {
            const idx = start + localIdx;
            const x = x0 + localIdx * (cardW + gap);
            const isScan = snap.scanIdx === idx;
            const isPosted = snap.newTweetIdx === idx;
            const isMatch = snap.matchedTweetIndices.has(idx);
            const isMiss = snap.missedTweetIndices.has(idx);

            let fill = PALETTE.cardInner;
            let border = PALETTE.borderStrong;
            let fg = PALETTE.text;
            let glow = null;
            if (isPosted) {
                fill = PALETTE.brassBg;
                border = PALETTE.brass;
                fg = PALETTE.brassBright;
                glow = PALETTE.brassGlow;
            } else if (isScan && isMatch) {
                fill = PALETTE.emeraldBg;
                border = PALETTE.emerald;
                fg = PALETTE.emerald;
                glow = PALETTE.emeraldGlow;
            } else if (isScan && isMiss) {
                fill = PALETTE.crimsonBg;
                border = PALETTE.crimson;
                fg = PALETTE.crimsonBright;
                glow = PALETTE.crimsonGlow;
            } else if (isMatch) {
                fill = PALETTE.tealBg;
                border = PALETTE.teal;
                fg = PALETTE.tealBright;
            } else if (isMiss) {
                border = PALETTE.border;
                fg = PALETTE.textSubtle;
            }

            if (glow) {
                svg.appendChild(svgEl("rect", { x: x - 3.5, y: cy - 3.5, width: cardW + 7, height: ch + 7, rx: 11, fill: "none", stroke: glow, "stroke-width": 3.5 }));
            }
            drawCard(svg, x, cy, cardW, ch, border, glow ? 2 : 1.3, fill, 8);

            const tLbl = `#${tw.tweetId}`;
            svg.appendChild(svgEl("text", { x: x + cardW / 2, y: cy + 25, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(tLbl, cardW - 10, 14, 9.5, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, tLbl));
            svg.appendChild(svgEl("text", { x: x + cardW / 2, y: cy + 50, fill: PALETTE.textMuted, "font-family": FONT_MONO, "font-size": 10.2, "text-anchor": "middle", "dominant-baseline": "central" }, `u=${tw.userId}`));
            svg.appendChild(svgEl("text", { x: x + cardW / 2, y: cy + ch + 14, fill: isScan ? fg : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.5, "text-anchor": "middle", "dominant-baseline": "central" }, `[${idx}]`));

            if (isScan) {
                drawVectorIcon(svg, x + cardW / 2, cy - 11, "down", border, 0.8);
            }
            if (isMatch) {
                drawVectorIcon(svg, x + cardW - 11, cy + 12, "check", PALETTE.emerald, 0.68);
            } else if (isMiss) {
                drawVectorIcon(svg, x + cardW - 11, cy + 12, "cross", PALETTE.crimson, 0.62);
            }
        });

        svg.appendChild(
            svgEl("text", { x: 868, y: topY + topH - 16, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.8, "text-anchor": "end", "dominant-baseline": "central" }, "scan direction: right -> left (max 10)")
        );
    }

    // 2. Middle Left Card: Follow Graph (`following` map)
    drawCard(svg, 32, midY, 420, midH);
    svg.appendChild(
        svgEl("text", { x: 52, y: midY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "FOLLOW GRAPH  (following[a][b])")
    );

    const users = snap.users.slice(0, 6);
    if (users.length === 0) {
        svg.appendChild(svgEl("text", { x: 242, y: midY + 118, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12, "text-anchor": "middle", "dominant-baseline": "central" }, "no users active yet"));
    } else {
        const cx = 242;
        const cy = midY + 120;
        const radius = users.length === 1 ? 0 : users.length === 2 ? 78 : 66;
        const pos = new Map();
        users.forEach((u, i) => {
            const ang = -Math.PI / 2 + (i * 2 * Math.PI) / users.length;
            pos.set(u, [cx + Math.cos(ang) * radius, cy + Math.sin(ang) * radius]);
        });

        // Draw directed follow edges
        for (const [a, b] of snap.edges) {
            if (!pos.has(a) || !pos.has(b) || a === b) continue;
            const pa = pos.get(a);
            const pb = pos.get(b);
            const dx = pb[0] - pa[0];
            const dy = pb[1] - pa[1];
            const dist = Math.hypot(dx, dy) || 1;
            const p0 = [pa[0] + (dx / dist) * 24, pa[1] + (dy / dist) * 24];
            const p1 = [pb[0] - (dx / dist) * 24, pb[1] - (dy / dist) * 24];
            const isRecent = snap.edgeHighlight && snap.edgeHighlight[0] === a && snap.edgeHighlight[1] === b;
            drawArrowSegment(svg, p0, p1, isRecent ? PALETTE.tealBright : PALETTE.indigo, {
                width: isRecent ? 2.4 : 1.7,
                headLen: 8,
                headHalfW: 4.5,
            });
        }

        // Draw removed edge dashed indicator if unfollow just happened
        if (snap.unfollowHighlight) {
            const [a, b] = snap.unfollowHighlight;
            if (pos.has(a) && pos.has(b) && a !== b) {
                const pa = pos.get(a);
                const pb = pos.get(b);
                const dx = pb[0] - pa[0];
                const dy = pb[1] - pa[1];
                const dist = Math.hypot(dx, dy) || 1;
                const p0 = [pa[0] + (dx / dist) * 24, pa[1] + (dy / dist) * 24];
                const p1 = [pb[0] - (dx / dist) * 24, pb[1] - (dy / dist) * 24];
                drawArrowSegment(svg, p0, p1, PALETTE.crimson, { width: 1.8, dashed: "5 4" });
            }
        }

        users.forEach((u) => {
            const [ux, uy] = pos.get(u);
            const isFeedUser = snap.feedUser === u;
            svg.appendChild(
                svgEl("circle", {
                    cx: ux,
                    cy: uy,
                    r: 22,
                    fill: isFeedUser ? PALETTE.brassBg : PALETTE.cardInner,
                    stroke: isFeedUser ? PALETTE.brass : PALETTE.borderStrong,
                    "stroke-width": isFeedUser ? 2.2 : 1.5,
                })
            );
            svg.appendChild(
                svgEl("text", { x: ux, y: uy, fill: isFeedUser ? PALETTE.brassBright : PALETTE.text, "font-family": FONT_MONO, "font-size": 12.5, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, `u${u}`)
            );
        });
    }

    // 3. Middle Right Card: Collected News Feed Tray (max 10)
    drawCard(svg, 468, midY, 420, midH, snap.badgeTone === "emerald" ? PALETTE.emerald : PALETTE.border, 1.5);
    svg.appendChild(
        svgEl("text", { x: 488, y: midY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "NEWS FEED RESULT  (newest first, cap 10)")
    );
    drawPill(svg, 822, midY + 20, 88, 22, `${snap.feedResult.length} / 10`, {
        fill: PALETTE.cardInner,
        border: PALETTE.borderStrong,
        fg: PALETTE.textMuted,
        fontFamily: FONT_MONO,
        fontSize: 10.2,
        fontWeight: 600,
    });

    for (let slot = 0; slot < 10; slot += 1) {
        const col = slot % 2;
        const row = Math.floor(slot / 2);
        const sx = 488 + col * 194;
        const sy = midY + 42 + row * 31;
        const val = slot < snap.feedResult.length ? snap.feedResult[slot] : null;
        drawCard(svg, sx, sy, 184, 24, val !== null ? PALETTE.emerald : PALETTE.border, 1.1, val !== null ? PALETTE.emeraldBg : PALETTE.cardInner, 6);
        svg.appendChild(svgEl("text", { x: sx + 12, y: sy + 12, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.6, "dominant-baseline": "central" }, `${slot + 1}.`));
        svg.appendChild(
            svgEl(
                "text",
                { x: sx + 172, y: sy + 12, fill: val !== null ? PALETTE.emerald : PALETTE.borderStrong, "font-family": FONT_MONO, "font-size": 10.8, "font-weight": 700, "text-anchor": "end", "dominant-baseline": "central" },
                val !== null ? `tweet #${val}` : "--"
            )
        );
    }

    // 4. Bottom Card: Return / Status Summary
    const retCy = retY + 35;
    drawCard(svg, 32, retY, 856, 70, snap.isComplete ? PALETTE.emerald : PALETTE.border, snap.isComplete ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "LAST OUTPUT"));
    const outStr = snap.feedResult.length ? `[${snap.feedResult.join(", ")}]` : "[]";
    const outW = Math.min(480, Math.max(92, estTextWidth(outStr, 12, true) + 34));
    drawPill(svg, 152 + outW / 2, retCy, outW, 34, outStr, {
        fill: snap.badgeTone === "emerald" ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: snap.badgeTone === "emerald" ? PALETTE.emerald : PALETTE.borderStrong,
        fg: snap.badgeTone === "emerald" ? PALETTE.emerald : PALETTE.text,
        fontFamily: FONT_MONO,
        fontSize: fitFontSize(outStr, outW - 22, 12, 8.8, true),
        fontWeight: 700,
    });
    svg.appendChild(
        svgEl("text", { x: 868, y: retCy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.4, "text-anchor": "end", "dominant-baseline": "central" }, snap.footerRight || "getNewsFeed: O(T log U)")
    );

    return svg;
}

function makeStep(title, note, snap) {
    return {
        title,
        note,
        views: [
            {
                type: "custom",
                frameless: true,
                render(host) {
                    host.appendChild(renderTwitterSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 355,
    title: "355. Design Twitter",
    subtitle:
        "Appends `{tweetId, userId}` to `tweets`, tracks edges in `following[follower][followee]`, and scans `tweets` backward for up to 10 news-feed items.",
    stageOnly: true,
    presets: [
        { name: "Example 1", input: { ops: "post 1 5, feed 1, follow 1 2, post 2 6, feed 1, unfollow 1 2, feed 1" } },
        { name: "Multi-User Feed", input: { ops: "post 1 101, post 2 102, post 3 103, follow 1 2, follow 1 3, post 2 104, post 4 105, feed 1" } },
        { name: "Top-10 Cap", input: { ops: "post 1 1, post 1 2, post 1 3, post 1 4, post 1 5, post 1 6, post 1 7, post 1 8, post 1 9, post 1 10, post 1 11, post 1 12, feed 1" } },
        { name: "Unfollow & Re-follow", input: { ops: "follow 1 2, post 2 10, post 2 11, feed 1, unfollow 1 2, feed 1, follow 1 2, feed 1" } },
    ],
    fields: [
        {
            key: "ops",
            label: "operations (post u t | feed u | follow a b | unfollow a b)",
            type: "text",
            placeholder: "post 1 5, feed 1, follow 1 2, post 2 6, feed 1",
        },
    ],
    code: [
        "class Twitter {",
        "    vector<pair<int, int>> tweets;",
        "    map<int, map<int, bool>> following;",
        "public:",
        "    void postTweet(int userId, int tweetId) { tweets.push_back({tweetId, userId}); }",
        "    vector<int> getNewsFeed(int userId) {",
        "        vector<int> result;",
        "        for (int i = tweets.size() - 1; i >= 0 && result.size() < 10; --i)",
        "            if (following[userId][tweets[i].second] || tweets[i].second == userId)",
        "                result.push_back(tweets[i].first);",
        "        return result;",
        "    }",
        "    void follow(int followerId, int followeeId) { following[followerId][followeeId] = true; }",
        "    void unfollow(int followerId, int followeeId) { following[followerId][followeeId] = false; }",
        "};",
    ],
    randomInput() {
        const ops = [];
        let tid = 10 + Math.floor(Math.random() * 20);
        const users = [1, 2, 3];
        ops.push(`follow 1 2`);
        const count = 5 + Math.floor(Math.random() * 4);
        for (let i = 0; i < count; i += 1) {
            const r = Math.random();
            if (r < 0.55) {
                const u = users[Math.floor(Math.random() * users.length)];
                ops.push(`post ${u} ${tid}`);
                tid += 1;
            } else if (r < 0.8) {
                const a = 1;
                const b = 2 + Math.floor(Math.random() * 2);
                ops.push(`follow ${a} ${b}`);
            } else {
                ops.push(`unfollow 1 2`);
            }
        }
        ops.push("feed 1");
        return { ops: ops.join(", ") };
    },
    trace(input) {
        const ops = parseOps(input?.ops);
        const opResults = new Array(ops.length).fill(null);
        const tweets = [];
        const following = new Map();
        const userSet = new Set();
        const steps = [];
        let playbackTruncated = false;

        const isFollowing = (a, b) => Boolean(following.get(a)?.get(b));
        const snapshotEdges = () => {
            const edges = [];
            for (const [a, inner] of following.entries()) {
                for (const [b, flag] of inner.entries()) {
                    if (flag) edges.push([a, b]);
                }
            }
            return edges;
        };
        const sortedUsers = () => [...userSet].sort((a, b) => a - b);

        const pushStep = (title, note, extra) => {
            if (steps.length >= 178) {
                playbackTruncated = true;
                return;
            }
            steps.push(
                makeStep(title, note, {
                    tweets: tweets.map((t) => ({ ...t })),
                    users: sortedUsers(),
                    edges: snapshotEdges(),
                    feedUser: null,
                    feedResult: [],
                    scanIdx: null,
                    newTweetIdx: null,
                    matchedTweetIndices: new Set(),
                    missedTweetIndices: new Set(),
                    edgeHighlight: null,
                    unfollowHighlight: null,
                    opLabel: "",
                    badgeText: "READY",
                    badgeTone: "neutral",
                    badgeIcon: null,
                    isComplete: false,
                    footerRight: `tweets=${tweets.length} | users=${userSet.size}`,
                    ...extra,
                })
            );
        };

        pushStep("Initialize empty Twitter instance", "Ready to execute tweet, follow, unfollow, and getNewsFeed commands.", {
            opLabel: "constructor",
            badgeText: "INIT",
        });

        let lastFeed = [];
        for (let opIdx = 0; opIdx < ops.length; opIdx += 1) {
            const op = ops[opIdx];
            if (op.type === "post") {
                userSet.add(op.userId);
                tweets.push({ tweetId: op.tweetId, userId: op.userId });
                pushStep(
                    `postTweet(${op.userId}, ${op.tweetId})`,
                    `Appended {${op.tweetId}, ${op.userId}} at index ${tweets.length - 1}.`,
                    {
                        opLabel: `postTweet(${op.userId}, ${op.tweetId})`,
                        newTweetIdx: tweets.length - 1,
                        feedResult: [...lastFeed],
                        badgeText: "POST",
                        badgeTone: "brass",
                    }
                );
            } else if (op.type === "follow") {
                userSet.add(op.followerId);
                userSet.add(op.followeeId);
                if (!following.has(op.followerId)) following.set(op.followerId, new Map());
                following.get(op.followerId).set(op.followeeId, true);
                pushStep(
                    `follow(${op.followerId}, ${op.followeeId})`,
                    `Set following[${op.followerId}][${op.followeeId}] = true.`,
                    {
                        opLabel: `follow(${op.followerId}, ${op.followeeId})`,
                        edgeHighlight: [op.followerId, op.followeeId],
                        feedResult: [...lastFeed],
                        badgeText: "FOLLOW",
                        badgeTone: "teal",
                        badgeIcon: "right",
                    }
                );
            } else if (op.type === "unfollow") {
                userSet.add(op.followerId);
                userSet.add(op.followeeId);
                if (!following.has(op.followerId)) following.set(op.followerId, new Map());
                following.get(op.followerId).set(op.followeeId, false);
                pushStep(
                    `unfollow(${op.followerId}, ${op.followeeId})`,
                    `Set following[${op.followerId}][${op.followeeId}] = false.`,
                    {
                        opLabel: `unfollow(${op.followerId}, ${op.followeeId})`,
                        unfollowHighlight: [op.followerId, op.followeeId],
                        feedResult: [...lastFeed],
                        badgeText: "UNFOLLOW",
                        badgeTone: "crimson",
                        badgeIcon: "cross",
                    }
                );
            } else if (op.type === "feed") {
                userSet.add(op.userId);
                const result = [];
                const matched = new Set();
                const missed = new Set();
                for (let i = tweets.length - 1; i >= 0 && result.length < 10; i -= 1) {
                    const tw = tweets[i];
                    const ok = isFollowing(op.userId, tw.userId) || tw.userId === op.userId;
                    if (ok) {
                        result.push(tw.tweetId);
                        matched.add(i);
                    } else {
                        missed.add(i);
                    }
                    pushStep(
                        `getNewsFeed(${op.userId}): check tweets[${i}]`,
                        ok
                            ? `Tweet #${tw.tweetId} by u${tw.userId} matches -> append (${result.length}/10).`
                            : `Tweet #${tw.tweetId} by u${tw.userId} skipped (not self or followed).`,
                        {
                            opLabel: `getNewsFeed(${op.userId})`,
                            feedUser: op.userId,
                            feedResult: [...result],
                            scanIdx: i,
                            matchedTweetIndices: new Set(matched),
                            missedTweetIndices: new Set(missed),
                            badgeText: ok ? "MATCH" : "SKIP",
                            badgeTone: ok ? "emerald" : "crimson",
                            badgeIcon: ok ? "check" : "cross",
                        }
                    );
                }
                opResults[opIdx] = result;
                lastFeed = [...result];
                pushStep(
                    `getNewsFeed(${op.userId}) -> [${result.join(", ")}]`,
                    `Finished reverse scan; returned ${result.length} tweet(s).`,
                    {
                        opLabel: `getNewsFeed(${op.userId})`,
                        feedUser: op.userId,
                        feedResult: [...result],
                        matchedTweetIndices: new Set(matched),
                        missedTweetIndices: new Set(missed),
                        badgeText: "FEED READY",
                        badgeTone: "emerald",
                        badgeIcon: "check",
                        isComplete: opIdx === ops.length - 1,
                    }
                );
            }
        }

        Object.assign(steps[steps.length - 1], { result: opResults, computationComplete: true, playbackTruncated });
        return steps;
    },
};
