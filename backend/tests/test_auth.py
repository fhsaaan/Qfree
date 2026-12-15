from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.main import app
from app.database import Base, get_db

SQLALCHEMY_DATABASE_URL = "sqlite:///:memory:"

engine = create_engine(
    SQLALCHEMY_DATABASE_URL,
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base.metadata.create_all(bind=engine)


def override_get_db():
    try:
        db = TestingSessionLocal()
        yield db
    finally:
        db.close()


app.dependency_overrides[get_db] = override_get_db

client = TestClient(app)


def test_register_user():
    response = client.post(
        "/api/auth/register",
        json={
            "email": "test@qfree.com",
            "password": "securepassword",
            "display_name": "Test Learner",
        },
    )
    assert response.status_code == 200
    data = response.json()
    assert data["email"] == "test@qfree.com"
    assert data["display_name"] == "Test Learner"
    assert data["role"] == "student"
    assert "id" in data


def test_login_and_me():
    response = client.post(
        "/api/auth/login",
        data={"username": "test@qfree.com", "password": "securepassword"},
    )
    assert response.status_code == 200
    token = response.json()["access_token"]

    response = client.get(
        "/api/auth/me",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert response.status_code == 200
    assert response.json()["email"] == "test@qfree.com"


def test_cannot_self_register_as_admin():
    response = client.post(
        "/api/auth/register",
        json={"email": "hacker@qfree.com", "password": "securepassword", "role": "admin"},
    )
    assert response.status_code == 422


def test_instructor_registration_and_profile_update():
    reg = client.post(
        "/api/auth/register",
        json={
            "email": "prof@qfree.com",
            "password": "securepassword",
            "role": "instructor",
            "display_name": "Prof. Ada",
        },
    )
    assert reg.status_code == 200
    assert reg.json()["role"] == "instructor"

    login = client.post(
        "/api/auth/login",
        data={"username": "prof@qfree.com", "password": "securepassword"},
    )
    token = login.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    patch = client.patch(
        "/api/auth/me",
        json={"display_name": "Dr. Ada Lovelace", "research_focus": "Fault Tolerance"},
        headers=headers,
    )
    assert patch.status_code == 200
    assert patch.json()["display_name"] == "Dr. Ada Lovelace"
    assert patch.json()["research_focus"] == "Fault Tolerance"


def test_saved_circuits_and_progress_persistence():
    login = client.post(
        "/api/auth/login",
        data={"username": "test@qfree.com", "password": "securepassword"},
    )
    token = login.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # Save a circuit
    create_res = client.post(
        "/api/circuits",
        json={
            "name": "Bell Pair",
            "qubits": 2,
            "gates": [
                {"id": "h0", "type": "H", "qubit": 0, "step": 0},
                {"id": "cx0", "type": "CNOT", "qubit": 0, "target": 1, "step": 1},
            ],
        },
        headers=headers,
    )
    assert create_res.status_code == 200
    circuit_id = create_res.json()["id"]

    list_res = client.get("/api/circuits", headers=headers)
    assert list_res.status_code == 200
    assert any(c["id"] == circuit_id and c["name"] == "Bell Pair" for c in list_res.json())

    touch_res = client.patch(f"/api/circuits/{circuit_id}/touch", headers=headers)
    assert touch_res.status_code == 200
    assert touch_res.json()["accessedAt"] is not None

    del_res = client.delete(f"/api/circuits/{circuit_id}", headers=headers)
    assert del_res.status_code == 200
    assert del_res.json()["deleted"] is True

    # Sync progress
    sync_res = client.put(
        "/api/progress",
        json={
            "streak_days": 3,
            "last_login_date": "2026-12-07",
            "xp": 250,
            "level": 1,
            "module_progress": {
                "m01": {"id": "m01", "completedLessons": ["m1-l1-why-quantum"], "isCompleted": False, "score": 0}
            },
            "completed_challenges": ["bell-state"],
            "quiz_scores": {"m1-l1-why-quantum": 100},
            "activity_log": {"2026-12-07": {"active": True, "modulesCompleted": 0}},
        },
        headers=headers,
    )
    assert sync_res.status_code == 200
    assert sync_res.json()["xp"] == 250

    get_prog = client.get("/api/progress", headers=headers)
    assert get_prog.status_code == 200
    assert get_prog.json()["completed_challenges"] == ["bell-state"]
