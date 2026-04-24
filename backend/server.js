const express = require("express");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json());

// ✅ VALIDATION FUNCTION
function isValidEdge(str) {
    const trimmed = str.trim();
    const regex = /^[A-Z]->[A-Z]$/;

    if (!regex.test(trimmed)) return false;

    const [parent, child] = trimmed.split("->");
    if (parent === child) return false;

    return true;
}

// ✅ BUILD GRAPH
function buildGraph(edges) {
    let graph = {};
    let childSet = new Set();

    edges.forEach(edge => {
        let [parent, child] = edge.split("->");

        if (!graph[parent]) graph[parent] = [];

        graph[parent].push(child);
        childSet.add(child);
    });

    return { graph, childSet };
}

// ✅ FIND ROOTS
function findRoots(graph, childSet) {
    let roots = [];

    for (let node in graph) {
        if (!childSet.has(node)) {
            roots.push(node);
        }
    }

    return roots;
}

// ✅ BUILD TREE + DETECT CYCLE
function buildTree(graph, node, visited) {
    if (visited.has(node)) return null; // cycle

    visited.add(node);

    let tree = {};
    let children = graph[node] || [];

    for (let child of children) {
        let subTree = buildTree(graph, child, visited);
        if (subTree === null) return null;

        tree[child] = subTree;
    }

    visited.delete(node);

    return tree;
}

// ✅ DEPTH
function getDepth(tree) {
    if (!tree || Object.keys(tree).length === 0) return 1;

    let max = 0;
    for (let key in tree) {
        max = Math.max(max, getDepth(tree[key]));
    }

    return max + 1;
}

// 🚀 MAIN API
app.post("/bfhl", (req, res) => {
    const data = req.body.data;

    let validEdges = [];
    let invalid_entries = [];
    let duplicate_edges = [];

    let seen = new Set();

    // ✅ STEP 1: VALIDATE + REMOVE DUPLICATES
    data.forEach(edge => {
        let trimmed = edge.trim();

        if (!isValidEdge(trimmed)) {
            invalid_entries.push(edge);
        } else {
            if (seen.has(trimmed)) {
                if (!duplicate_edges.includes(trimmed)) {
                    duplicate_edges.push(trimmed);
                }
            } else {
                seen.add(trimmed);
                validEdges.push(trimmed);
            }
        }
    });

    // ✅ STEP 2: BUILD GRAPH
    const { graph, childSet } = buildGraph(validEdges);

    let nodes = new Set();
    validEdges.forEach(e => {
        let [p, c] = e.split("->");
        nodes.add(p);
        nodes.add(c);
    });

    let visitedGlobal = new Set();
    let hierarchies = [];
    let total_trees = 0;
    let total_cycles = 0;

    // ✅ STEP 3: PROCESS EACH NODE GROUP
    for (let node of nodes) {
        if (visitedGlobal.has(node)) continue;

        let stack = [node];
        let component = new Set();

        // find connected component
        while (stack.length) {
            let curr = stack.pop();
            if (component.has(curr)) continue;

            component.add(curr);
            visitedGlobal.add(curr);

            let children = graph[curr] || [];
            children.forEach(c => stack.push(c));

            validEdges.forEach(e => {
                let [p, c] = e.split("->");
                if (c === curr) stack.push(p);
            });
        }

        // find root
        let root = [...component].find(n => !childSet.has(n));
        if (!root) {
            root = [...component].sort()[0]; // cycle case
        }

        let visited = new Set();
        let tree = buildTree(graph, root, visited);

        if (tree === null) {
            total_cycles++;
            hierarchies.push({
                root,
                tree: {},
                has_cycle: true
            });
        } else {
            total_trees++;
            let depth = getDepth(tree);

            hierarchies.push({
                root,
                tree: { [root]: tree },
                depth
            });
        }
    }

    // ✅ STEP 4: FIND LARGEST TREE
    let largest_tree_root = null;
    let maxDepth = 0;

    hierarchies.forEach(h => {
        if (h.depth) {
            if (
                h.depth > maxDepth ||
                (h.depth === maxDepth && h.root < largest_tree_root)
            ) {
                maxDepth = h.depth;
                largest_tree_root = h.root;
            }
        }
    });

    // ✅ FINAL RESPONSE
    res.json({
        user_id: "ShimpiKumari_17022005",
        email_id: "sk3720@srmsit.edu.in",
        college_roll_number: "RA2311003010343",
        hierarchies,
        invalid_entries,
        duplicate_edges,
        summary: {
            total_trees,
            total_cycles,
            largest_tree_root
        }
    });
});

// SERVER
app.listen(3000, () => {
    console.log("Server running on http://localhost:3000");
});