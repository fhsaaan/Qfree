import ast
import tempfile
import os
import sys

ALLOWED_IMPORTS = {"qiskit", "cirq", "pennylane", "numpy", "math"}

class SandboxSecurityError(Exception):
    pass

def validate_imports(code_str: str):
    """
    Parses the AST of the provided python code and checks all imports
    against the ALLOWED_IMPORTS list.
    """
    try:
        tree = ast.parse(code_str)
    except SyntaxError as e:
        raise SandboxSecurityError(f"Syntax Error: {e}")
        
    for node in ast.walk(tree):
        if isinstance(node, ast.Import):
            for alias in node.names:
                base_module = alias.name.split('.')[0]
                if base_module not in ALLOWED_IMPORTS:
                    raise SandboxSecurityError(f"Import of '{base_module}' is strictly forbidden.")
        elif isinstance(node, ast.ImportFrom):
            if node.module:
                base_module = node.module.split('.')[0]
                if base_module not in ALLOWED_IMPORTS:
                    raise SandboxSecurityError(f"Import from '{base_module}' is strictly forbidden.")
        elif isinstance(node, ast.Call):
            # Block dynamic imports like __import__ or eval
            if isinstance(node.func, ast.Name):
                if node.func.id in {"eval", "exec", "__import__", "open"}:
                    raise SandboxSecurityError(f"Function '{node.func.id}' is strictly forbidden.")

def execute_in_sandbox(code_str: str, timeout: int = 10) -> str:
    """
    Executes the validated python code in an isolated Docker container.
    Enforces network, CPU, memory, and time limits.
    """
    validate_imports(code_str)
    
    try:
        import docker
        client = docker.from_env()
    except Exception as e:
        # If Docker is not available in the host environment (e.g. testing context)
        # we return a simulated error or fallback. We won't blindly execute it on host.
        return f"Sandbox execution skipped: Docker not available ({e})"

    # Write the script to a temporary file mapped to the container
    with tempfile.TemporaryDirectory() as tmpdir:
        script_path = os.path.join(tmpdir, "script.py")
        with open(script_path, "w") as f:
            f.write(code_str)
            
        try:
            # Run the container with hard limits
            container = client.containers.run(
                "python:3.11-slim",
                command=["python", "/workspace/script.py"],
                volumes={tmpdir: {'bind': '/workspace', 'mode': 'ro'}},
                working_dir="/workspace",
                network_disabled=True,
                mem_limit="128m",
                nano_cpus=500000000, # 0.5 CPU
                detach=True
            )
            
            # Wait for execution with timeout
            result = container.wait(timeout=timeout)
            
            # Retrieve output and cap at 64KB to prevent output flooding
            logs = container.logs()
            output = logs.decode("utf-8")
            if len(output) > 65536:
                output = output[:65536] + "\n...[OUTPUT TRUNCATED]..."
                
            container.remove(force=True)
            return output
            
        except Exception as e:
            return f"Execution Error: {str(e)}"
