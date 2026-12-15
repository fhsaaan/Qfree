import os
import re
from typing import List, Optional
from fastapi import APIRouter
from pydantic import BaseModel

router = APIRouter()


class Message(BaseModel):
    role: str  # "user" or "assistant"
    content: str


class TutorRequest(BaseModel):
    messages: List[Message]
    context: Optional[str] = None


class TutorResponse(BaseModel):
    reply: str
    suggestions: List[str] = []


QUANTUM_KB = {
    "hadamard": "The **Hadamard gate (H)** creates equal superposition: `H|0⟩ = (|0⟩+|1⟩)/√2` and `H|1⟩ = (|0⟩-|1⟩)/√2`. Applying `H` twice returns the original state (`H·H = I`).",
    "cnot": "The **CNOT (CX) gate** is a 2-qubit entangling gate. When the control qubit is `|1⟩`, it flips the target qubit. Paired with a Hadamard gate (`H` on `q[0]`, `CX(0→1)`), it produces the `|Φ+⟩` Bell state.",
    "bell": "A **Bell state** is a maximally entangled 2-qubit state. The canonical state `|Φ+⟩ = (|00⟩+|11⟩)/√2` is created by applying `H` to `q[0]` followed by `CNOT(0→1)`.",
    "superposition": "**Superposition** means a qubit exists in a linear combination `α|0⟩ + β|1⟩` (`|α|² + |β|² = 1`) until measured. Interference between complex amplitudes is what enables quantum speedups.",
    "entanglement": "**Quantum entanglement** is a correlation where a multi-qubit state cannot be factored into single-qubit states. Measuring one qubit immediately correlates with the outcome of its partner.",
    "bloch": "The **Bloch sphere** represents any pure single-qubit state `|ψ⟩ = cos(θ/2)|0⟩ + e^(iφ)sin(θ/2)|1⟩` on a unit sphere. `|0⟩` sits at the north pole, `|1⟩` at the south pole, and `|+⟩`/`|−⟩` on the equator.",
    "grover": "**Grover's algorithm** searches an unstructured space of `N` items in `O(√N)` queries instead of `O(N)`. Each iteration applies an **oracle** (phase-flipping the marked state) followed by the **diffuser** (inversion about the mean).",
    "shor": "**Shor's algorithm** factors integers in polynomial time using Quantum Phase Estimation + modular exponentiation for period finding, threatening classical RSA and ECC cryptography on fault-tolerant hardware.",
    "vqe": "**VQE (Variational Quantum Eigensolver)** uses a shallow parameterized circuit `U(θ)` on quantum hardware and a classical optimizer to minimize `⟨ψ(θ)|H|ψ(θ)⟩`, bounding ground-state energy from above.",
    "qaoa": "**QAOA (Quantum Approximate Optimization Algorithm)** alternates cost and mixer Hamiltonians to find approximate solutions to combinatorial optimization problems like MaxCut.",
    "qasm": "**OpenQASM 3.0** is an open quantum assembly language. In the Circuit Lab, switch to the **QASM** tab to inspect or edit OpenQASM 3.0 code and sync it back to the visual canvas.",
    "measurement": "**Quantum measurement** projects `α|0⟩ + β|1⟩` onto `|0⟩` with probability `|α|²` and `|1⟩` with probability `|β|²`. Omit measurement gates in the Lab to inspect the exact statevector and Bloch sphere.",
    "qiskit": "**Qiskit Aer** is IBM's high-performance quantum simulator. Select `Qiskit Aer` in the Circuit Lab backend dropdown to run statevector or shot-based simulations.",
    "pennylane": "**PennyLane** by Xanadu focuses on differentiable quantum programming and hybrid QML/VQE loops. Select `PennyLane` in the Circuit Lab backend dropdown.",
    "cirq": "**Cirq** is Google Quantum AI's circuit framework tailored for NISQ devices. Select `Cirq` in the Circuit Lab backend dropdown to compare results.",
    "qft": "The **Quantum Fourier Transform (QFT)** maps computational basis states to frequency-domain phase states in `O(n²)` gates and powers Phase Estimation and Shor's algorithm.",
    "deutsch": "The **Deutsch–Jozsa algorithm** determines whether a promised Boolean function is constant or balanced in a single oracle query using phase kickback and interference.",
    "teleportation": "**Quantum teleportation** transfers an unknown single-qubit state using one shared Bell pair and 2 classical bits without physically sending the qubit or violating no-cloning.",
    "error correction": "**Quantum error correction** (e.g., 3-qubit bit-flip code, Shor 9-qubit code, surface codes) protects logical qubits by encoding information into entangled states and measuring stabilizer syndromes.",
    "rotat": "**Rotation gates** (`Rx(θ)`, `Ry(θ)`, `Rz(θ)`) rotate a qubit state by angle `θ` around the X, Y, or Z axis of the Bloch sphere. Click any placed `Rx`/`Ry`/`Rz` gate in the Lab to set its angle in radians.",
}


def get_kb_response(user_text: str) -> Optional[str]:
    """Match keywords cleanly using word prefixes/boundaries."""
    lower = user_text.lower()
    for keyword, answer in QUANTUM_KB.items():
        if re.search(rf"\b{re.escape(keyword)}", lower):
            return answer
    return None


def generate_response(messages: List[Message], context: Optional[str]) -> TutorResponse:
    """
    Uses Gemini or OpenAI if configured via environment variables,
    and falls back to the built-in quantum computing knowledge base.
    """
    last_user_msg = next((m.content for m in reversed(messages) if m.role == "user"), "")

    api_key = os.getenv("GOOGLE_API_KEY") or os.getenv("GEMINI_API_KEY")
    if api_key and api_key.strip():
        try:
            import google.generativeai as genai  # type: ignore

            genai.configure(api_key=api_key.strip())
            model = genai.GenerativeModel("gemini-2.0-flash")

            system_prompt = (
                "You are a quantum computing AI tutor embedded in the qFREE learning platform. "
                "Help students understand quantum algorithms, circuit design, and quantum programming concisely and accurately."
            )
            if context:
                system_prompt += f"\n\nThe student is currently viewing: {context}"

            history = [
                {"role": "user" if m.role == "user" else "model", "parts": [m.content]}
                for m in messages[:-1]
            ]
            chat = model.start_chat(history=history)
            response = chat.send_message(f"{system_prompt}\n\nStudent: {last_user_msg}")
            return TutorResponse(
                reply=response.text,
                suggestions=[
                    "Can you show me a code example?",
                    "How does this relate to the Circuit Lab?",
                    "What should I learn next?",
                ],
            )
        except Exception:
            pass

    openai_key = os.getenv("OPENAI_API_KEY")
    if openai_key and openai_key.strip():
        try:
            import openai  # type: ignore

            client = openai.OpenAI(api_key=openai_key.strip())
            system_content = (
                "You are a quantum computing AI tutor for the qFREE platform. "
                "Help students understand quantum algorithms, circuits, and programming concisely."
            )
            if context:
                system_content += f" The student is on: {context}"

            completion = client.chat.completions.create(
                model="gpt-4o-mini",
                messages=[
                    {"role": "system", "content": system_content},
                    *[{"role": m.role, "content": m.content} for m in messages],
                ],
                max_tokens=500,
            )
            reply = completion.choices[0].message.content or ""
            if reply:
                return TutorResponse(
                    reply=reply,
                    suggestions=[
                        "Can you explain this more simply?",
                        "Show me a circuit example",
                        "What are common mistakes here?",
                    ],
                )
        except Exception:
            pass

    kb_answer = get_kb_response(last_user_msg)
    if kb_answer:
        return TutorResponse(
            reply=kb_answer,
            suggestions=[
                "Can you give me an example circuit?",
                "How do I implement this in the Circuit Lab?",
                "What should I learn next?",
            ],
        )

    lower = last_user_msg.lower()
    if any(w in lower for w in ("hello", "hi", "hey")):
        return TutorResponse(
            reply="Hello! I'm your Quantum AI Tutor. Ask me about qubits, gates, entanglement, Grover's algorithm, Shor's algorithm, VQE, QAOA, QFT, or how to use the Circuit Lab!",
            suggestions=["Tell me about qubits", "Explain the Hadamard gate", "What is entanglement?"],
        )
    if "help" in lower or "lab" in lower:
        return TutorResponse(
            reply=(
                "I can help you with:\n"
                "- **Quantum concepts** (qubits, superposition, entanglement, Bloch sphere)\n"
                "- **Quantum gates** (H, X, Y, Z, S, T, Rx, Ry, Rz, CNOT, SWAP, Toffoli)\n"
                "- **Algorithms** (Deutsch–Jozsa, Grover, QFT, Shor, VQE, QAOA)\n"
                "- **Circuit Lab** (drag-and-drop gates, OpenQASM 3.0 editor, AI optimization, challenge grading)\n\n"
                "What would you like to explore?"
            ),
            suggestions=["Explain Bell states", "How does Grover's algorithm work?", "What is VQE?"],
        )

    return TutorResponse(
        reply=(
            f"I don't have an exact offline entry for \"{last_user_msg}\".\n\n"
            "Try asking about: **Hadamard**, **CNOT**, **Bell state**, **superposition**, **entanglement**, "
            "**Bloch sphere**, **Grover**, **Shor**, **QFT**, **VQE**, **QAOA**, **Deutsch–Jozsa**, "
            "**teleportation**, **error correction**, or **OpenQASM**."
        ),
        suggestions=["What is superposition?", "Explain Bell states", "How does Grover's algorithm work?"],
    )


@router.post("/ai-tutor", response_model=TutorResponse)
def ai_tutor(req: TutorRequest):
    """AI Tutor endpoint — uses LLM if configured, otherwise falls back to the built-in knowledge base."""
    return generate_response(req.messages, req.context)
