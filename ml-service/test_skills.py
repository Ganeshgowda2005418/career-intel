from skills import extract_skills


def test_java_not_javascript():
    assert extract_skills("I know JavaScript") == ["JavaScript"]


def test_sql_variants():
    assert extract_skills("MySQL, SQLite") == ["MySQL", "SQLite"]


def test_c_vs_cpp():
    assert extract_skills("C++, C, SQL") == ["C", "C++", "SQL"]


def test_git_vs_github():
    assert extract_skills("GitHub") == ["GitHub"]

def test_new_aliases():
    assert extract_skills("GCP, C#, Node.js, Go, K8s") == ["C#", "Go", "Google Cloud", "Kubernetes", "Node.js"]
    assert not extract_skills("Go to the office and express your ideas")


def test_ranking_evidence():
    from relevance import job_evidence, hybrid
    assert "Kafka" in job_evidence("Engineer\n" + "Our company is great. " * 90 + "Build Kafka pipelines.")[:100]
    assert hybrid(.6, 1, 1) < hybrid(.6, 5, 5)
    assert hybrid(.6, 0, 0) == .6
