from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def test_circuit_diagram():
    payload = {
        "circuit": {
            "qubits": 2,
            "classical_bits": 0,
            "gates": [
                {"name": "h", "targets": [0]},
                {"name": "cx", "targets": [1], "controls": [0]},
            ],
            "measurements": [],
        }
    }
    response = client.post("/api/circuit-diagram", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert data["format"] == "text"
    assert "diagram" in data
    assert data["qubits"] == 2
    assert data["depth"] >= 1


def test_circuit_diagram_requires_input():
    response = client.post("/api/circuit-diagram", json={})
    assert response.status_code == 400


def test_challenges_grade_bell_state():
    payload = {
        "challenge_id": "bell-state",
        "circuit": {
            "qubits": 2,
            "classical_bits": 0,
            "gates": [
                {"name": "h", "targets": [0]},
                {"name": "cx", "targets": [1], "controls": [0]},
            ],
            "measurements": [],
        },
    }
    response = client.post("/api/challenges/grade", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert data["passed"] is True
    assert data["score"] >= 95
    assert data["xp_awarded"] == 100
    assert len(data["test_cases"]) >= 2


def test_challenges_grade_vqe_h2():
    payload = {
        "challenge_id": "vqe-h2",
        "circuit": {
            "qubits": 2,
            "classical_bits": 0,
            "gates": [
                {"name": "ry", "targets": [0], "params": {"theta": -0.45}},
                {"name": "cx", "targets": [1], "controls": [0]},
            ],
            "measurements": [],
        },
    }
    response = client.post("/api/challenges/grade", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert data["passed"] is True


def test_challenges_grade_error_code():
    payload = {
        "challenge_id": "error-code",
        "circuit": {
            "qubits": 3,
            "classical_bits": 0,
            "gates": [
                {"name": "cx", "targets": [1], "controls": [0]},
                {"name": "cx", "targets": [2], "controls": [0]},
            ],
            "measurements": [],
        },
    }
    response = client.post("/api/challenges/grade", json=payload)
    assert response.status_code == 200
    assert response.json()["passed"] is True


def test_challenges_grade_grover_rejects_naive_x_gates():
    payload = {
        "challenge_id": "grover-101",
        "circuit": {
            "qubits": 3,
            "classical_bits": 0,
            "gates": [
                {"name": "x", "targets": [0]},
                {"name": "x", "targets": [2]},
            ],
            "measurements": [],
        },
    }
    response = client.post("/api/challenges/grade", json=payload)
    assert response.status_code == 200
    assert response.json()["passed"] is False


def test_challenges_grade_grover_valid_circuit():
    # 1 Grover iteration for |101>: H^3 -> oracle (X(1), H(2), CCX(0,1,2), H(2), X(1)) -> diffuser
    gates = [
        {"name": "h", "targets": [0]},
        {"name": "h", "targets": [1]},
        {"name": "h", "targets": [2]},
        # Oracle for |101>
        {"name": "x", "targets": [1]},
        {"name": "h", "targets": [2]},
        {"name": "ccx", "targets": [2], "controls": [0, 1]},
        {"name": "h", "targets": [2]},
        {"name": "x", "targets": [1]},
        # Diffuser
        {"name": "h", "targets": [0]},
        {"name": "h", "targets": [1]},
        {"name": "h", "targets": [2]},
        {"name": "x", "targets": [0]},
        {"name": "x", "targets": [1]},
        {"name": "x", "targets": [2]},
        {"name": "h", "targets": [2]},
        {"name": "ccx", "targets": [2], "controls": [0, 1]},
        {"name": "h", "targets": [2]},
        {"name": "x", "targets": [0]},
        {"name": "x", "targets": [1]},
        {"name": "x", "targets": [2]},
        {"name": "h", "targets": [0]},
        {"name": "h", "targets": [1]},
        {"name": "h", "targets": [2]},
    ]
    payload = {
        "challenge_id": "grover-101",
        "circuit": {
            "qubits": 3,
            "classical_bits": 0,
            "gates": gates,
            "measurements": [],
        },
    }
    response = client.post("/api/challenges/grade", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert data["passed"] is True
    assert data["probabilities"]["101"] >= 0.70


def test_circuit_optimize_and_non_adjacent_cnot_guard():
    payload = {
        "qubits": 2,
        "classical_bits": 0,
        "gates": [
            {"name": "h", "targets": [0]},
            {"name": "h", "targets": [0]},  # Adjacent cancellation
            {"name": "cx", "targets": [1], "controls": [0]},
        ],
        "measurements": [],
    }
    response = client.post("/api/circuit/optimize", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert data["cancellations_found"] == 1

    # H(0), CX(0,1), H(0) must NOT be flagged as adjacent cancellation
    non_adj = {
        "qubits": 2,
        "classical_bits": 0,
        "gates": [
            {"name": "h", "targets": [0]},
            {"name": "cx", "targets": [1], "controls": [0]},
            {"name": "h", "targets": [0]},
        ],
        "measurements": [],
    }
    res2 = client.post("/api/circuit/optimize", json=non_adj)
    assert res2.status_code == 200
    assert res2.json()["cancellations_found"] == 0


def test_cohort_analytics():
    response = client.get("/api/cohort/analytics")
    assert response.status_code == 200
    data = response.json()
    assert "summary" in data
    assert "modules" in data
    assert "students" in data
    assert data["summary"]["total_students"] > 0
    assert len(data["modules"]) == 16


def test_ai_tutor_kb():
    response = client.post(
        "/api/ai-tutor",
        json={"messages": [{"role": "user", "content": "Explain the Hadamard gate"}]},
    )
    assert response.status_code == 200
    assert "Hadamard" in response.json()["reply"]


def test_health_and_api_health():
    for path in ("/health", "/api/health"):
        response = client.get(path)
        assert response.status_code == 200
        data = response.json()
        assert data["service"] == "qfree-backend"
        assert data["status"] == "ok"


def test_resolve_database_url_vercel_and_postgres_aliases(monkeypatch):
    from app.database import resolve_database_url

    for var in (
        "DATABASE_URL",
        "POSTGRES_URL",
        "POSTGRES_PRISMA_URL",
        "POSTGRES_URL_NON_POOLING",
        "POSTGRES_SERVER",
        "VERCEL",
    ):
        monkeypatch.delenv(var, raising=False)

    assert resolve_database_url() == "sqlite:///./qfree.db"

    monkeypatch.setenv("VERCEL", "1")
    assert resolve_database_url() == "sqlite:////tmp/qfree.db"

    monkeypatch.setenv("POSTGRES_URL", "postgres://user:pass@neon.tech/qfree")
    assert resolve_database_url() == "postgresql://user:pass@neon.tech/qfree"


def test_cors_origins_includes_vercel_hosts(monkeypatch):
    from app.core.config import Settings

    monkeypatch.setenv("VERCEL_URL", "qfree-preview.vercel.app")
    s = Settings()
    assert "https://qfree-preview.vercel.app" in s.cors_origins_list

