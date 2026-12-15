import time
from typing import Any, Dict, List, Optional
from celery.result import AsyncResult
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.api.auth import get_current_user, get_or_create_profile
from app.database import get_db
from app.models.progress import LearnerProfile, SavedCircuit
from app.models.user import User, UserRole
from app.quantum.adapters import ADAPTERS, circuit_to_qiskit_circuit
from app.quantum.analyzer import analyze_and_optimize_circuit
from app.quantum.grading import grade_challenge
from app.schemas.circuit import Circuit, SimulationRequest
from app.schemas.user import (
    ProgressSyncPayload,
    SavedCircuitCreate,
    SavedCircuitResponse,
)
from app.worker.celery_app import celery_app
from app.worker.tasks import simulate_circuit

router = APIRouter()

CURRICULUM_MODULES = [
    {"id": "m00", "title": "Math & Python Primer"},
    {"id": "m01", "title": "Qubits & Measurement"},
    {"id": "m02", "title": "Single-Qubit Gates"},
    {"id": "m03", "title": "Entanglement & Bell States"},
    {"id": "m04", "title": "Circuit Model & SDKs"},
    {"id": "m05", "title": "Quantum Protocols"},
    {"id": "m06", "title": "Oracle Algorithms & Deutsch-Jozsa"},
    {"id": "m07", "title": "Grover's Search"},
    {"id": "m08", "title": "QFT & Phase Estimation"},
    {"id": "m09", "title": "Shor's Algorithm"},
    {"id": "m10", "title": "VQE & Hybrid Algorithms"},
    {"id": "m11", "title": "QAOA & Optimization"},
    {"id": "m12", "title": "Quantum Machine Learning"},
    {"id": "m13", "title": "Advanced Algorithms"},
    {"id": "m14", "title": "Error Mitigation"},
    {"id": "m15", "title": "Hardware Scaling"},
]


class DiagramRequest(BaseModel):
    circuit: Optional[Circuit] = None
    qasm: Optional[str] = None
    format: Optional[str] = "text"


class ChallengeGradeRequest(BaseModel):
    challenge_id: str
    circuit: Circuit


@router.post("/simulate")
def simulate(req: SimulationRequest):
    if req.options.backend_name not in ADAPTERS:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported backend '{req.options.backend_name}'. Supported backends: {list(ADAPTERS.keys())}",
        )
    if req.circuit.qubits > 16:
        raise HTTPException(status_code=400, detail=f"Maximum 16 qubits supported, requested {req.circuit.qubits}")
    if req.options.shots < 1 or req.options.shots > 100000:
        raise HTTPException(status_code=400, detail=f"Shots must be between 1 and 100000, requested {req.options.shots}")

    task = simulate_circuit.delay(
        circuit_json=req.circuit.model_dump(),
        backend_name=req.options.backend_name,
        shots=req.options.shots,
    )
    return {"job_id": task.id, "status": "PENDING"}


@router.post("/simulate-sync")
def simulate_sync(req: SimulationRequest):
    """Synchronous simulation endpoint — runs directly without Celery."""
    if req.options.backend_name not in ADAPTERS:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported backend '{req.options.backend_name}'. Supported backends: {list(ADAPTERS.keys())}",
        )
    if req.circuit.qubits > 16:
        raise HTTPException(status_code=400, detail=f"Maximum 16 qubits supported, requested {req.circuit.qubits}")
    if req.options.shots < 1 or req.options.shots > 100000:
        raise HTTPException(status_code=400, detail=f"Shots must be between 1 and 100000, requested {req.options.shots}")

    adapter = ADAPTERS[req.options.backend_name]
    try:
        result = adapter.run(req.circuit, req.options.shots)
        return result.model_dump()
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Simulation error: {str(e)}")


@router.get("/jobs/{job_id}")
def get_job_status(job_id: str):
    task_result = AsyncResult(job_id, app=celery_app)
    if task_result.failed():
        return {"job_id": job_id, "status": task_result.status, "result": None, "error": str(task_result.result)}
    return {
        "job_id": job_id,
        "status": task_result.status,
        "result": task_result.result if task_result.ready() else None,
    }


@router.get("/backends")
def list_backends():
    return {
        "backends": list(ADAPTERS.keys()),
        "details": {
            "qiskit": {"name": "Qiskit Aer", "provider": "IBM Quantum / Open Source", "type": "Statevector & Shot Simulator", "max_qubits": 16},
            "cirq": {"name": "Google Cirq", "provider": "Google Quantum AI", "type": "Universal Density & Statevector", "max_qubits": 16},
            "pennylane": {"name": "PennyLane", "provider": "Xanadu", "type": "Differentiable Quantum Hardware/Sim", "max_qubits": 16},
            "qbraid": {"name": "qBraid", "provider": "qBraid Quantum Cloud", "type": "Multi-Device Quantum Cloud Runtime", "max_qubits": 16},
        },
    }


@router.post("/circuit-diagram")
def render_circuit_diagram(req: DiagramRequest):
    """Renders formatted ASCII circuit diagram from circuit or QASM."""
    if not req.circuit and not req.qasm:
        raise HTTPException(status_code=400, detail="Must provide either circuit or qasm")

    try:
        from qiskit import QuantumCircuit

        if req.circuit:
            qc = circuit_to_qiskit_circuit(req.circuit)
        else:
            try:
                import qiskit.qasm3

                qc = qiskit.qasm3.loads(req.qasm or "")
            except Exception:
                qc = QuantumCircuit.from_qasm_str(req.qasm or "")

        diagram_text = str(qc.draw(output="text"))
        return {
            "diagram": diagram_text,
            "format": "text",
            "qubits": qc.num_qubits,
            "depth": qc.depth(),
            "gate_count": len(qc.data),
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Circuit diagram rendering error: {str(e)}")


@router.post("/challenges/grade")
def grade_challenge_submission(req: ChallengeGradeRequest):
    """Automated challenge grading comparing submitted circuit against test requirements."""
    try:
        return grade_challenge(req.challenge_id, req.circuit)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Grading error: {str(e)}")


@router.post("/circuit/optimize")
def optimize_circuit_endpoint(circuit: Circuit):
    """Static circuit analyzer: depth, cancellations, NISQ recommendations."""
    try:
        return analyze_and_optimize_circuit(circuit)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Optimization error: {str(e)}")


# ─── SAVED CIRCUITS (DB-PERSISTED) ───────────────────────────────────────────

def _serialize_saved_circuit(row: SavedCircuit) -> SavedCircuitResponse:
    payload = row.circuit_json or {}
    return SavedCircuitResponse(
        id=str(row.id),
        name=row.name,
        qubits=int(payload.get("qubits", 1)),
        gates=list(payload.get("gates", [])),
        createdAt=int(payload.get("createdAt", int(time.time() * 1000))),
        accessedAt=payload.get("accessedAt"),
    )


@router.get("/circuits", response_model=List[SavedCircuitResponse])
def list_saved_circuits(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rows = (
        db.query(SavedCircuit)
        .filter(SavedCircuit.user_id == current_user.id)
        .order_by(SavedCircuit.id.desc())
        .all()
    )
    return [_serialize_saved_circuit(r) for r in rows]


@router.post("/circuits", response_model=SavedCircuitResponse)
def create_saved_circuit(
    payload: SavedCircuitCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    now_ms = int(time.time() * 1000)
    row = SavedCircuit(
        user_id=current_user.id,
        name=payload.name.strip(),
        circuit_json={
            "qubits": payload.qubits,
            "gates": payload.gates,
            "createdAt": payload.createdAt or now_ms,
            "accessedAt": payload.accessedAt,
        },
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return _serialize_saved_circuit(row)


@router.patch("/circuits/{circuit_id}/touch", response_model=SavedCircuitResponse)
def touch_saved_circuit(
    circuit_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    row = (
        db.query(SavedCircuit)
        .filter(SavedCircuit.id == circuit_id, SavedCircuit.user_id == current_user.id)
        .first()
    )
    if not row:
        raise HTTPException(status_code=404, detail="Saved circuit not found")
    updated = dict(row.circuit_json or {})
    updated["accessedAt"] = int(time.time() * 1000)
    row.circuit_json = updated
    db.commit()
    db.refresh(row)
    return _serialize_saved_circuit(row)


@router.delete("/circuits/{circuit_id}")
def delete_saved_circuit(
    circuit_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    row = (
        db.query(SavedCircuit)
        .filter(SavedCircuit.id == circuit_id, SavedCircuit.user_id == current_user.id)
        .first()
    )
    if not row:
        raise HTTPException(status_code=404, detail="Saved circuit not found")
    db.delete(row)
    db.commit()
    return {"deleted": True, "id": str(circuit_id)}


# ─── USER PROGRESS SYNC (DB-PERSISTED) ────────────────────────────────────────

@router.get("/progress", response_model=ProgressSyncPayload)
def get_user_progress(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    profile = get_or_create_profile(db, current_user)
    return ProgressSyncPayload(
        streak_days=profile.streak_days,
        last_login_date=profile.last_login_date,
        xp=profile.xp,
        level=profile.level,
        module_progress=profile.module_progress or {},
        completed_challenges=profile.completed_challenges or [],
        quiz_scores=profile.quiz_scores or {},
        activity_log=profile.activity_log or {},
    )


@router.put("/progress", response_model=ProgressSyncPayload)
def sync_user_progress(
    payload: ProgressSyncPayload,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    profile = get_or_create_profile(db, current_user)
    profile.streak_days = payload.streak_days
    profile.last_login_date = payload.last_login_date
    profile.xp = payload.xp
    profile.level = payload.level
    profile.module_progress = payload.module_progress
    profile.completed_challenges = payload.completed_challenges
    profile.quiz_scores = payload.quiz_scores
    profile.activity_log = payload.activity_log
    db.commit()
    db.refresh(profile)
    return ProgressSyncPayload(
        streak_days=profile.streak_days,
        last_login_date=profile.last_login_date,
        xp=profile.xp,
        level=profile.level,
        module_progress=profile.module_progress or {},
        completed_challenges=profile.completed_challenges or [],
        quiz_scores=profile.quiz_scores or {},
        activity_log=profile.activity_log or {},
    )


# ─── COHORT ANALYTICS ─────────────────────────────────────────────────────────

@router.get("/cohort/analytics")
def get_cohort_analytics(db: Session = Depends(get_db)):
    """Instructor cohort-level progress and assessment analytics computed from DB when students exist."""
    student_users = db.query(User).filter(User.role == UserRole.student).all()

    if student_users:
        profiles = {
            p.user_id: p
            for p in db.query(LearnerProfile).filter(
                LearnerProfile.user_id.in_([u.id for u in student_users])
            ).all()
        }
        roster: List[Dict[str, Any]] = []
        total_progress = 0.0
        total_quiz_scores: List[float] = []
        total_challenges = 0
        at_risk = 0
        mod_completions: Dict[str, int] = {m["id"]: 0 for m in CURRICULUM_MODULES}
        mod_scores: Dict[str, List[float]] = {m["id"]: [] for m in CURRICULUM_MODULES}
        challenge_counts: Dict[str, int] = {"bell-state": 0, "vqe-h2": 0, "error-code": 0, "grover-101": 0}

        for user in student_users:
            prof = profiles.get(user.id)
            mod_prog = (prof.module_progress if prof else {}) or {}
            quiz_map = (prof.quiz_scores if prof else {}) or {}
            completed_ch = (prof.completed_challenges if prof else []) or []

            completed_mods = sum(1 for m in CURRICULUM_MODULES if (mod_prog.get(m["id"]) or {}).get("isCompleted"))
            pct = round((completed_mods / len(CURRICULUM_MODULES)) * 100)
            total_progress += pct
            if pct < 50:
                at_risk += 1

            for m in CURRICULUM_MODULES:
                m_entry = mod_prog.get(m["id"]) or {}
                if m_entry.get("isCompleted"):
                    mod_completions[m["id"]] += 1
                    if isinstance(m_entry.get("score"), (int, float)):
                        mod_scores[m["id"]].append(float(m_entry["score"]))

            for ch_id in completed_ch:
                if ch_id in challenge_counts:
                    challenge_counts[ch_id] += 1
            total_challenges += len(completed_ch)
            total_quiz_scores.extend(float(v) for v in quiz_map.values())

            status_label = (
                "excellent" if pct >= 85 else
                "good" if pct >= 60 else
                "needs_help" if pct >= 40 else
                "at_risk"
            )
            roster.append({
                "id": user.id,
                "name": (prof.display_name if prof and prof.display_name else user.email.split("@")[0]),
                "email": user.email,
                "role": user.role.value,
                "progress": pct,
                "quizzes_taken": len(quiz_map),
                "challenges_solved": len(completed_ch),
                "last_active": (prof.last_login_date if prof and prof.last_login_date else "Recently"),
                "status": status_label,
            })

        n_students = len(student_users)
        avg_quiz = round(sum(total_quiz_scores) / len(total_quiz_scores), 1) if total_quiz_scores else 0.0
        return {
            "is_demo_data": False,
            "summary": {
                "total_students": n_students,
                "active_today": sum(1 for r in roster if r["last_active"] != "Recently"),
                "avg_course_progress": round(total_progress / n_students, 1),
                "avg_quiz_score": avg_quiz,
                "challenges_submitted": total_challenges,
                "at_risk_students": at_risk,
            },
            "modules": [
                {
                    "id": m["id"],
                    "title": m["title"],
                    "completion_rate": round((mod_completions[m["id"]] / n_students) * 100),
                    "avg_score": round(sum(mod_scores[m["id"]]) / len(mod_scores[m["id"]]))
                    if mod_scores[m["id"]]
                    else 0,
                }
                for m in CURRICULUM_MODULES
            ],
            "challenges": [
                {"id": "bell-state", "title": "Daily Dirac (Bell State)", "attempts": max(1, challenge_counts["bell-state"]), "pass_rate": round((challenge_counts["bell-state"] / n_students) * 100, 1)},
                {"id": "vqe-h2", "title": "Daily VQE (H2 Ground State)", "attempts": max(1, challenge_counts["vqe-h2"]), "pass_rate": round((challenge_counts["vqe-h2"] / n_students) * 100, 1)},
                {"id": "error-code", "title": "Error Code (Bit-Flip)", "attempts": max(1, challenge_counts["error-code"]), "pass_rate": round((challenge_counts["error-code"] / n_students) * 100, 1)},
                {"id": "grover-101", "title": "Weekly Grover (|101>)", "attempts": max(1, challenge_counts["grover-101"]), "pass_rate": round((challenge_counts["grover-101"] / n_students) * 100, 1)},
            ],
            "students": roster,
        }

    # Baseline demo dataset when no real student accounts are registered yet
    demo_rates = [96, 91, 84, 78, 72, 65, 59, 52, 45, 38, 34, 28, 22, 18, 14, 11]
    demo_scores = [92, 88, 85, 82, 80, 81, 76, 74, 71, 69, 73, 70, 68, 66, 64, 62]
    return {
        "is_demo_data": True,
        "summary": {
            "total_students": 142,
            "active_today": 38,
            "avg_course_progress": 68.4,
            "avg_quiz_score": 87.2,
            "challenges_submitted": 429,
            "at_risk_students": 7,
        },
        "modules": [
            {
                "id": m["id"],
                "title": m["title"],
                "completion_rate": demo_rates[idx],
                "avg_score": demo_scores[idx],
            }
            for idx, m in enumerate(CURRICULUM_MODULES)
        ],
        "challenges": [
            {"id": "bell-state", "title": "Daily Dirac (Bell State)", "attempts": 138, "pass_rate": 92.0},
            {"id": "vqe-h2", "title": "Daily VQE (H2 Ground State)", "attempts": 112, "pass_rate": 74.1},
            {"id": "error-code", "title": "Error Code (Bit-Flip)", "attempts": 95, "pass_rate": 68.4},
            {"id": "grover-101", "title": "Weekly Grover (|101>)", "attempts": 84, "pass_rate": 58.3},
        ],
        "students": [
            {"id": 1, "name": "Aarav Sharma", "email": "aarav.s@iitb.ac.in", "role": "student", "progress": 92, "quizzes_taken": 14, "challenges_solved": 4, "last_active": "10 mins ago", "status": "excellent"},
            {"id": 2, "name": "Priya Patel", "email": "priya.p@delhitechen.edu", "role": "student", "progress": 85, "quizzes_taken": 12, "challenges_solved": 3, "last_active": "1 hour ago", "status": "good"},
            {"id": 3, "name": "Rohan Iyer", "email": "rohan.i@bits-pilani.ac.in", "role": "student", "progress": 78, "quizzes_taken": 10, "challenges_solved": 3, "last_active": "3 hours ago", "status": "good"},
            {"id": 4, "name": "Ananya Sen", "email": "ananya.sen@nitrkl.ac.in", "role": "student", "progress": 42, "quizzes_taken": 5, "challenges_solved": 1, "last_active": "2 days ago", "status": "needs_help"},
            {"id": 5, "name": "Kavita Rao", "email": "kavita.rao@iiit.ac.in", "role": "student", "progress": 96, "quizzes_taken": 15, "challenges_solved": 4, "last_active": "Just now", "status": "excellent"},
            {"id": 6, "name": "Vikram Malhotra", "email": "vikram.m@dtu.ac.in", "role": "student", "progress": 25, "quizzes_taken": 3, "challenges_solved": 0, "last_active": "5 days ago", "status": "at_risk"},
            {"id": 7, "name": "Meera Joshi", "email": "meera.j@manipal.edu", "role": "student", "progress": 88, "quizzes_taken": 13, "challenges_solved": 4, "last_active": "30 mins ago", "status": "good"},
        ],
    }
