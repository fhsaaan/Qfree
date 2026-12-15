import pytest
from app.quantum.sandbox import validate_imports, SandboxSecurityError

def test_ast_allowlist_valid():
    valid_code = """
import qiskit
from pennylane import numpy as np
import math

def build_circuit():
    qc = qiskit.QuantumCircuit(2)
    qc.h(0)
    qc.cx(0, 1)
    return qc
"""
    # Should not raise any exception
    validate_imports(valid_code)

def test_ast_allowlist_forbidden_import():
    forbidden_code = """
import os
os.system('echo "Hacked"')
"""
    with pytest.raises(SandboxSecurityError, match="strictly forbidden"):
        validate_imports(forbidden_code)

def test_ast_allowlist_forbidden_import_from():
    forbidden_code = """
from subprocess import Popen
"""
    with pytest.raises(SandboxSecurityError, match="strictly forbidden"):
        validate_imports(forbidden_code)

def test_ast_allowlist_forbidden_functions():
    forbidden_code = """
eval("print('Bad')")
"""
    with pytest.raises(SandboxSecurityError, match="strictly forbidden"):
        validate_imports(forbidden_code)

    forbidden_code_2 = """
__import__("os").system("ls")
"""
    with pytest.raises(SandboxSecurityError, match="strictly forbidden"):
        validate_imports(forbidden_code_2)
