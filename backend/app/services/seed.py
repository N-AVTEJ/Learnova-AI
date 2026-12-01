from sqlalchemy.orm import Session

from app.models.orm import Assessment, Concept, ConceptDependency, Course


def seed_initial_data(db: Session) -> None:
    """Seed initial courses, concepts, dependencies, and assessments if empty."""
    if db.query(Course).first() is not None:
        return

    dsa = Course(
        slug="dsa-foundations",
        title="Data Structures & Algorithms",
        description="Master core data structures, recursion, trees, and graph algorithms through prerequisite-mapped concepts.",
        difficulty="intermediate",
        is_published=True,
    )
    fastapi_course = Course(
        slug="python-fastapi",
        title="Python & FastAPI Engineering",
        description="Build typed, production-ready Python APIs with Pydantic validation and async FastAPI handlers.",
        difficulty="beginner",
        is_published=True,
    )
    db.add_all([dsa, fastapi_course])
    db.flush()

    c_arrays = Concept(
        course_id=dsa.id,
        slug="arrays-hash-maps",
        title="Arrays & Hash Maps",
        summary="Constant-time lookups, frequency counting, and sliding window patterns.",
        order_index=1,
    )
    c_recursion = Concept(
        course_id=dsa.id,
        slug="recursion-backtracking",
        title="Recursion & Backtracking",
        summary="Base cases, call stack frames, and pruning search trees.",
        order_index=2,
    )
    c_trees = Concept(
        course_id=dsa.id,
        slug="binary-trees",
        title="Binary Trees & Traversals",
        summary="DFS (preorder, inorder, postorder), BFS level-order, and tree depth.",
        order_index=3,
    )
    c_graphs = Concept(
        course_id=dsa.id,
        slug="graph-traversal",
        title="Graph Traversal (BFS & DFS)",
        summary="Adjacency lists, visited sets, cycle detection, and shortest paths.",
        order_index=4,
    )

    c_pydantic = Concept(
        course_id=fastapi_course.id,
        slug="type-hints-pydantic",
        title="Type Hints & Pydantic",
        summary="Schema validation, strict field constraints, and serialization in Python.",
        order_index=1,
    )
    c_async = Concept(
        course_id=fastapi_course.id,
        slug="async-fastapi",
        title="Async I/O & FastAPI Routes",
        summary="Dependency injection, async route handlers, and HTTP status semantics.",
        order_index=2,
    )

    db.add_all([c_arrays, c_recursion, c_trees, c_graphs, c_pydantic, c_async])
    db.flush()

    deps = [
        ConceptDependency(
            course_id=dsa.id,
            prerequisite_concept_id=c_arrays.id,
            dependent_concept_id=c_trees.id,
            weight=1.0,
        ),
        ConceptDependency(
            course_id=dsa.id,
            prerequisite_concept_id=c_recursion.id,
            dependent_concept_id=c_trees.id,
            weight=1.0,
        ),
        ConceptDependency(
            course_id=dsa.id,
            prerequisite_concept_id=c_trees.id,
            dependent_concept_id=c_graphs.id,
            weight=1.0,
        ),
        ConceptDependency(
            course_id=fastapi_course.id,
            prerequisite_concept_id=c_pydantic.id,
            dependent_concept_id=c_async.id,
            weight=1.0,
        ),
    ]
    db.add_all(deps)

    assessments = [
        Assessment(
            course_id=dsa.id,
            concept_id=c_arrays.id,
            title="Arrays & Hash Maps Check",
            assessment_type="diagnostic",
            passing_score=70.0,
            questions=[
                {
                    "id": "q1",
                    "type": "mcq",
                    "prompt": "What is the average-case time complexity of looking up a key in a Python dict (hash map)?",
                    "options": ["O(1)", "O(log n)", "O(n)", "O(n log n)"],
                    "correct_answer": "O(1)",
                    "explanation": "Hash maps compute a hash index directly, giving O(1) average lookup.",
                },
                {
                    "id": "q2",
                    "type": "code",
                    "prompt": "Write a Python function `two_sum(nums, target)` that returns indices of two numbers adding up to `target` in O(n) time.",
                    "starter_code": "def two_sum(nums: list[int], target: int) -> list[int]:\n    # Your code here\n    pass",
                    "rubric": "Uses a dictionary to store seen values and their indices, returning [seen[target - n], i] in a single pass.",
                },
            ],
        ),
        Assessment(
            course_id=dsa.id,
            concept_id=c_recursion.id,
            title="Recursion & Backtracking Quiz",
            assessment_type="quiz",
            passing_score=70.0,
            questions=[
                {
                    "id": "q1",
                    "type": "mcq",
                    "prompt": "What happens if a recursive function lacks a reachable base case?",
                    "options": [
                        "It raises RecursionError / stack overflow",
                        "It automatically returns None",
                        "It runs in O(1) space",
                        "It converts into a for-loop",
                    ],
                    "correct_answer": "It raises RecursionError / stack overflow",
                    "explanation": "Without a base case, stack frames accumulate until the call stack limit is exceeded.",
                },
                {
                    "id": "q2",
                    "type": "code",
                    "prompt": "Write a recursive Python function `factorial(n)` for non-negative integers.",
                    "starter_code": "def factorial(n: int) -> int:\n    # Your code here\n    pass",
                    "rubric": "Handles base case n <= 1 returning 1, and returns n * factorial(n - 1).",
                },
            ],
        ),
        Assessment(
            course_id=dsa.id,
            concept_id=c_trees.id,
            title="Binary Trees & Traversals Diagnostic",
            assessment_type="quiz",
            passing_score=70.0,
            questions=[
                {
                    "id": "q1",
                    "type": "mcq",
                    "prompt": "Which traversal visits a Binary Search Tree's nodes in sorted ascending order?",
                    "options": ["Inorder", "Preorder", "Postorder", "Level-order"],
                    "correct_answer": "Inorder",
                    "explanation": "Inorder traversal visits Left -> Node -> Right, yielding sorted values for a BST.",
                },
                {
                    "id": "q2",
                    "type": "code",
                    "prompt": "Write `max_depth(root)` to compute the maximum depth of a binary tree.",
                    "starter_code": "def max_depth(root) -> int:\n    # root has .left, .right, .val\n    pass",
                    "rubric": "Returns 0 if root is None, otherwise 1 + max(max_depth(root.left), max_depth(root.right)).",
                },
            ],
        ),
        Assessment(
            course_id=dsa.id,
            concept_id=c_graphs.id,
            title="Graph Traversal Mastery Check",
            assessment_type="mastery_check",
            passing_score=70.0,
            questions=[
                {
                    "id": "q1",
                    "type": "mcq",
                    "prompt": "Which data structure is used by Breadth-First Search (BFS) to explore nodes level by level?",
                    "options": ["Queue (FIFO)", "Stack (LIFO)", "Min-Heap", "Trie"],
                    "correct_answer": "Queue (FIFO)",
                    "explanation": "BFS processes neighbors in discovery order using a FIFO queue.",
                },
                {
                    "id": "q2",
                    "type": "mcq",
                    "prompt": "Why do we maintain a `visited` set during graph traversal?",
                    "options": [
                        "To avoid infinite loops on cycles and redundant work",
                        "To sort the graph nodes alphabetically",
                        "To convert directed edges into undirected edges",
                        "To reduce memory usage to O(1)",
                    ],
                    "correct_answer": "To avoid infinite loops on cycles and redundant work",
                    "explanation": "Graphs can contain cycles, so tracking visited nodes prevents revisiting them indefinitely.",
                },
            ],
        ),
        Assessment(
            course_id=fastapi_course.id,
            concept_id=c_pydantic.id,
            title="Pydantic & Type Validation Quiz",
            assessment_type="quiz",
            passing_score=70.0,
            questions=[
                {
                    "id": "q1",
                    "type": "mcq",
                    "prompt": "What HTTP status code does FastAPI return automatically when Pydantic request body validation fails?",
                    "options": ["422 Unprocessable Entity", "400 Bad Request", "404 Not Found", "500 Internal Server Error"],
                    "correct_answer": "422 Unprocessable Entity",
                    "explanation": "FastAPI raises RequestValidationError and responds with 422 by default.",
                },
                {
                    "id": "q2",
                    "type": "code",
                    "prompt": "Define a Pydantic `UserCreate` model with `email: str` and `age: int` constrained to >= 13.",
                    "starter_code": "from pydantic import BaseModel, Field\n\nclass UserCreate(BaseModel):\n    pass",
                    "rubric": "Defines email: str and age: int = Field(..., ge=13).",
                },
            ],
        ),
    ]
    db.add_all(assessments)
    db.commit()
