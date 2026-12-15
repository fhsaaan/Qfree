# qfree - Threat Model for Secure Code Execution

## Trust Boundaries
* **Untrusted Entity**: The end-user (Student/Instructor) providing arbitrary Python code via the "Code-mode circuit" editor.
* **Trusted Entity**: The `qfree` backend infrastructure, Celery workers, and the host machine.
* **Boundary**: The Execution Sandbox (Docker Container) isolating the untrusted code from the host system and internal network.

## Identified Threats

### 1. Remote Code Execution (RCE) on Host
* **Threat**: A user writes a script that escapes the Python environment and executes arbitrary commands on the backend server.
* **Mitigation**: 
  * Code is executed strictly inside a minimal `python:3.11-slim` Docker container.
  * Container runs with restricted privileges (non-root user).
  * OS-level syscalls are limited by Docker's default seccomp profile.

### 2. Network Reconnaissance and SSRF
* **Threat**: User code attempts to curl/request internal AWS/GCP metadata endpoints, database ports, or Redis.
* **Mitigation**: 
  * The container is launched with `--network none`. No network interfaces (other than loopback) are available to the sandbox.

### 3. Resource Exhaustion (Denial of Service - DoS)
* **Threat**: User writes an infinite loop (`while True: pass`) or allocates massive arrays (`[0]*10**10`) to crash the worker node.
* **Mitigation**:
  * **CPU Limits**: Enforced via Docker `--cpus=0.5`.
  * **Memory Limits**: Enforced via Docker `-m 128m`. The process will be OOM-killed if it exceeds this.
  * **Timeouts**: The backend monitors the container and aggressively SIGKILLs it if execution exceeds 10 seconds.
  * **Output Cap**: Standard output/error is truncated at 64KB to prevent logging storage exhaustion.

### 4. Malicious Imports (File System Access)
* **Threat**: User imports `os`, `subprocess`, or `sys` to read environment variables, sensitive API keys, or /etc/passwd.
* **Mitigation**:
  * **AST Allowlist**: Before the container even launches, the backend parses the script's Abstract Syntax Tree (AST). If any import is found outside the allowlist (`qiskit`, `cirq`, `pennylane`, `numpy`, `math`), the script is instantly rejected.
  * **No Secrets in Sandbox**: The container environment is completely sanitized. No `.env` files or API keys are mounted.

## Residual Risks
* **Zero-day Docker escapes**: Mitigated by running the workers in an ephemeral cloud environment (e.g., heavily isolated VMs).
* **Quantum Library Vulnerabilities**: A vulnerability in `qiskit` or `pennylane` parsing logic could cause a crash, but it remains trapped inside the container memory limits.
