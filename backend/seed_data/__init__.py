from seed_data.courses_structure import COURSES, DEPENDENCIES
from seed_data.q_dsa import QUESTIONS_DSA
from seed_data.q_git_version_control import QUESTIONS_GIT_VERSION_CONTROL
from seed_data.q_oop_concepts import QUESTIONS_OOP_CONCEPTS
from seed_data.q_python_fundamentals import QUESTIONS_PYTHON_FUNDAMENTALS
from seed_data.q_sql_databases import QUESTIONS_SQL_DATABASES
from seed_data.q_web_dev import QUESTIONS_WEB_DEV

ALL_QUESTIONS: dict[str, dict[str, list[dict]]] = {
    "python-fundamentals": QUESTIONS_PYTHON_FUNDAMENTALS,
    "dsa-foundations": QUESTIONS_DSA,
    "web-development": QUESTIONS_WEB_DEV,
    "sql-databases": QUESTIONS_SQL_DATABASES,
    "oop-concepts": QUESTIONS_OOP_CONCEPTS,
    "git-version-control": QUESTIONS_GIT_VERSION_CONTROL,
}

__all__ = ["COURSES", "DEPENDENCIES", "ALL_QUESTIONS"]
