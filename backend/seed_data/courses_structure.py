"""Course, concept, and prerequisite dependency definitions for Learnova AI."""

COURSES = [
    {
        "slug": "python-fundamentals",
        "title": "Python Fundamentals",
        "description": "Build a solid foundation in Python syntax, variables, data types, control flow, loops, and reusable functions.",
        "difficulty": "beginner",
        "concepts": [
            ("variables", "Variables", "Variable assignment, naming rules, dynamic typing, and scope basics.", 1),
            ("data-types", "Data Types", "Core Python types: int, float, str, bool, list, dict, tuple, and set.", 2),
            ("if-else", "If-Else", "Conditional branching, truthiness, comparison operators, and elif chains.", 3),
            ("for-loops", "For Loops", "Iterating over sequences, range(), enumerate(), and list comprehensions.", 4),
            ("while-loops", "While Loops", "Condition-controlled repetition, break, continue, and loop invariants.", 5),
            ("functions", "Functions", "Defining functions, parameters, default arguments, return values, and scope.", 6),
        ],
    },
    {
        "slug": "dsa-foundations",
        "title": "Data Structures & Algorithms",
        "description": "Master core data structures, complexity intuition, sorting, trees, and graph algorithms through prerequisite-mapped concepts.",
        "difficulty": "intermediate",
        "concepts": [
            ("big-o-intuition", "Big-O Intuition", "Time and space complexity analysis, best/average/worst cases, and growth rates.", 1),
            ("arrays-hash-maps", "Arrays & Hash Maps", "Constant-time lookups, frequency counting, and sliding window patterns.", 2),
            ("linked-lists", "Linked Lists", "Singly and doubly linked nodes, pointer manipulation, and in-place reversal.", 3),
            ("stacks-queues", "Stacks & Queues", "LIFO and FIFO abstractions, monotonic stacks, and deque operations.", 4),
            ("recursion-backtracking", "Recursion & Backtracking", "Base cases, call stack frames, and pruning search trees.", 5),
            ("sorting-basics", "Sorting Basics", "Comparison sorts, stability, merge sort, quicksort, and O(n log n) bounds.", 6),
            ("binary-trees", "Binary Trees & Traversals", "DFS (preorder, inorder, postorder), BFS level-order, and tree depth.", 7),
            ("graph-traversal", "Graph Traversal (BFS & DFS)", "Adjacency lists, visited sets, cycle detection, and shortest paths.", 8),
        ],
    },
    {
        "slug": "web-development",
        "title": "Web Development",
        "description": "Learn modern web engineering from semantic HTML and CSS layouts to JavaScript, DOM manipulation, and React state.",
        "difficulty": "beginner",
        "concepts": [
            ("html-basics", "HTML Basics", "Semantic elements, document structure, forms, links, and accessibility attributes.", 1),
            ("css-basics", "CSS Basics", "Selectors, specificity, the box model, Flexbox, Grid, and responsive units.", 2),
            ("js-fundamentals", "JS Fundamentals", "let/const, closures, promises, array methods, and event loop basics.", 3),
            ("dom-manipulation", "DOM Manipulation", "Querying nodes, event delegation, attributes, and avoiding layout thrashing.", 4),
            ("react-components", "React Components", "JSX, props, component composition, keys, and declarative rendering.", 5),
            ("react-state", "React State", "useState, useEffect, lifting state up, immutability, and derived state.", 6),
        ],
    },
    {
        "slug": "sql-databases",
        "title": "SQL & Databases",
        "description": "Design relational schemas and write accurate SQL queries using filtering, joins, aggregations, and indexes.",
        "difficulty": "beginner",
        "concepts": [
            ("tables-schema", "Tables & Schema", "Primary keys, foreign keys, data types, NOT NULL, and normalization basics.", 1),
            ("select-where", "SELECT & WHERE", "Filtering rows, NULL handling, LIKE, IN, ORDER BY, and LIMIT.", 2),
            ("joins", "JOINs", "INNER, LEFT, RIGHT, and FULL OUTER joins across related tables.", 3),
            ("aggregations", "Aggregations", "COUNT, SUM, AVG, GROUP BY, HAVING, and WHERE vs HAVING.", 4),
            ("indexes", "Indexes", "B-tree index intuition, lookup speedups, composite indexes, and write tradeoffs.", 5),
        ],
    },
    {
        "slug": "oop-concepts",
        "title": "OOP Concepts",
        "description": "Model software cleanly with classes, encapsulation, inheritance hierarchies, and runtime polymorphism.",
        "difficulty": "intermediate",
        "concepts": [
            ("classes-objects", "Classes & Objects", "Blueprints, instances, constructors, attributes, and methods.", 1),
            ("encapsulation", "Encapsulation", "Information hiding, access modifiers, invariants, and getters/setters.", 2),
            ("inheritance", "Inheritance", "Base and derived classes, super(), method overriding, and composition vs inheritance.", 3),
            ("polymorphism", "Polymorphism", "Dynamic dispatch, interfaces/abstract classes, and duck typing.", 4),
        ],
    },
    {
        "slug": "git-version-control",
        "title": "Git & Version Control",
        "description": "Collaborate safely with Git commits, branching workflows, merge vs rebase, and pull request reviews.",
        "difficulty": "beginner",
        "concepts": [
            ("commits", "Commits", "Working tree, staging area, commit snapshots, diffs, and meaningful messages.", 1),
            ("branches", "Branches", "Lightweight pointers, HEAD, creating/switching branches, and fast-forward.", 2),
            ("merge-vs-rebase", "Merge vs Rebase", "Three-way merges, linear history with rebase, conflicts, and golden rules.", 3),
            ("pull-requests", "Pull Requests", "Code review workflows, squash vs merge commits, and resolving review feedback.", 4),
        ],
    },
]

# (course_slug, prerequisite_concept_slug, dependent_concept_slug)
DEPENDENCIES = [
    # Python Fundamentals
    ("python-fundamentals", "variables", "data-types"),
    ("python-fundamentals", "data-types", "if-else"),
    ("python-fundamentals", "if-else", "for-loops"),
    ("python-fundamentals", "if-else", "while-loops"),
    ("python-fundamentals", "for-loops", "functions"),
    ("python-fundamentals", "while-loops", "functions"),
    # Data Structures & Algorithms (extends existing edges)
    ("dsa-foundations", "big-o-intuition", "arrays-hash-maps"),
    ("dsa-foundations", "big-o-intuition", "recursion-backtracking"),
    ("dsa-foundations", "arrays-hash-maps", "linked-lists"),
    ("dsa-foundations", "linked-lists", "stacks-queues"),
    ("dsa-foundations", "arrays-hash-maps", "sorting-basics"),
    ("dsa-foundations", "big-o-intuition", "sorting-basics"),
    ("dsa-foundations", "arrays-hash-maps", "binary-trees"),
    ("dsa-foundations", "recursion-backtracking", "binary-trees"),
    ("dsa-foundations", "binary-trees", "graph-traversal"),
    # Web Development
    ("web-development", "html-basics", "css-basics"),
    ("web-development", "html-basics", "js-fundamentals"),
    ("web-development", "css-basics", "dom-manipulation"),
    ("web-development", "js-fundamentals", "dom-manipulation"),
    ("web-development", "dom-manipulation", "react-components"),
    ("web-development", "react-components", "react-state"),
    # SQL & Databases
    ("sql-databases", "tables-schema", "select-where"),
    ("sql-databases", "select-where", "joins"),
    ("sql-databases", "joins", "aggregations"),
    ("sql-databases", "select-where", "indexes"),
    # OOP Concepts
    ("oop-concepts", "classes-objects", "encapsulation"),
    ("oop-concepts", "classes-objects", "inheritance"),
    ("oop-concepts", "inheritance", "polymorphism"),
    # Git & Version Control
    ("git-version-control", "commits", "branches"),
    ("git-version-control", "branches", "merge-vs-rebase"),
    ("git-version-control", "merge-vs-rebase", "pull-requests"),
]
