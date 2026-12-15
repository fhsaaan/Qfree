from typing import List, Optional, Dict, Any, Union
from pydantic import BaseModel, Field

class Gate(BaseModel):
    name: str = Field(..., description="Gate name e.g. H, X, Y, Z, CNOT, RX, RY, RZ")
    targets: List[int] = Field(..., description="Target qubit indices")
    controls: Optional[List[int]] = Field(default=None, description="Control qubit indices")
    params: Optional[Dict[str, float]] = Field(default=None, description="Gate parameters e.g. theta")

class Measurement(BaseModel):
    qubit: int
    cbit: int

class Circuit(BaseModel):
    qubits: int = Field(..., ge=1)
    classical_bits: int = Field(default=0, ge=0)
    gates: List[Gate] = Field(default_factory=list)
    measurements: List[Measurement] = Field(default_factory=list)

class SimulationOptions(BaseModel):
    shots: int = Field(default=1024, ge=1)
    backend_name: str = Field(default="qiskit")

class SimulationRequest(BaseModel):
    circuit: Circuit
    options: SimulationOptions = Field(default_factory=SimulationOptions)

class SimulationResult(BaseModel):
    counts: Optional[Dict[str, int]] = None
    probabilities: Optional[Dict[str, float]] = None
    statevector: Optional[List[List[float]]] = None
    metadata: Dict[str, Any] = Field(default_factory=dict)
