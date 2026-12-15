import json
from app.worker.celery_app import celery_app
from app.schemas.circuit import Circuit
from app.quantum.adapters import ADAPTERS

@celery_app.task(name="app.worker.tasks.simulate_circuit")
def simulate_circuit(circuit_json: dict, backend_name: str, shots: int):
    circuit = Circuit(**circuit_json)
    
    if backend_name not in ADAPTERS:
        return {"error": f"Backend '{backend_name}' not supported.", "metadata": {}}
        
    adapter = ADAPTERS[backend_name]
    result = adapter.run(circuit, shots=shots)
    
    return result.model_dump()
