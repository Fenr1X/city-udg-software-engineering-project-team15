"""Run integrated regression against disposable services; never calls a real LLM.

Prerequisites: packaged backend JAR, Java 17+, Node, npm-installed modules,
and Playwright Chromium (Edge on Windows). Build/unit checks are separate.
"""
import json
import os
from pathlib import Path
import secrets
import shutil
import socket
import subprocess
import time
import urllib.error
import urllib.request
from datetime import datetime, timezone

ROOT = Path(__file__).resolve().parents[1]


def main():
    started = datetime.now(timezone.utc).isoformat()
    run = ROOT / ".local-run" / ("submission-" + datetime.now().strftime("%Y%m%d-%H%M%S"))
    run.mkdir(parents=True)
    jar = ROOT / "code/backend/target/collab-doc-backend-0.1.0-SNAPSHOT.jar"
    if not jar.is_file():
        raise SystemExit("Package code/backend first (mvn package).")
    for port in (18080, 18081, 18082, 18765, 1236, 1237, 1238, 1239, 11236, 11237, 11238, 11239, 5174, 5175, 5177, 5178):
        with socket.socket() as check:
            if check.connect_ex(("127.0.0.1", port)) == 0:
                raise SystemExit(f"Test port {port} is occupied; close its service first.")
    java = next((ROOT / ".local-tools").glob("jdk-*/bin/java.exe"), None)
    java = str(java) if java else shutil.which("java")
    if not java:
        raise SystemExit("Java 17+ is required.")
    env = {k: v for k, v in os.environ.items() if not k.startswith("LLM_")}
    env.pop("DEVCOLLAB_CODEX_LLM_CONFIG", None)
    env.update(BACKEND_URL="http://127.0.0.1:18080",
               SECURITY_TEST_JWT_SECRET=secrets.token_hex(48))
    env["COLLAB_JWT_SECRET"] = env["SECURITY_TEST_JWT_SECRET"]
    results = []
    backend_log = (run / "backend.log").open("w", encoding="utf-8")
    server = subprocess.Popen([java, "-Xmx192m", "-XX:ActiveProcessorCount=2", "-jar", str(jar),
        "--spring.profiles.active=standalone", "--server.port=18080",
        "--spring.datasource.url=jdbc:h2:file:" + (run / "testdb").as_posix() +
        ";MODE=MySQL;DATABASE_TO_LOWER=TRUE;DEFAULT_NULL_ORDERING=HIGH"],
        cwd=ROOT, env=env, stdout=backend_log, stderr=subprocess.STDOUT)
    try:
        for _ in range(120):
            if server.poll() is not None:
                raise RuntimeError("Isolated backend exited; see private backend.log.")
            try:
                urllib.request.urlopen(env["BACKEND_URL"] + "/api/users/me", timeout=1)
            except urllib.error.HTTPError as error:
                if error.code == 401:
                    break
            except (urllib.error.URLError, TimeoutError):
                pass
            time.sleep(.5)
        else:
            raise RuntimeError("Isolated backend did not become ready.")
        for name, script, args in [
            ("kanban", "kanban.e2e.mjs", []),
            ("security", "security.e2e.mjs", []),
            ("editor-ai", "editor-ai.e2e.mjs", []),
            ("concurrency", "member-f-browser.e2e.mjs", ["--concurrency-only"]),
            ("resources-session", "resources-session.e2e.mjs", ["--isolated"]),
        ]:
            before = datetime.now(timezone.utc).isoformat()
            with (run / (name + ".log")).open("w", encoding="utf-8") as log:
                result = subprocess.run([shutil.which("node"), "tests/" + script, *args],
                    cwd=ROOT / "code/frontend", env=env, stdout=log, stderr=subprocess.STDOUT,
                    timeout=420)
            results.append(dict(name=name, startedAt=before, exitCode=result.returncode))
            print(f"{name}: {'PASS' if result.returncode == 0 else 'FAIL'}", flush=True)
            if result.returncode:
                raise RuntimeError(f"{name} failed; see {run / (name + '.log')}")
        for name in ("kanban.json", "security.json", "editor-ai.json", "member-f-browser-concurrency.json", "resources-session.json"):
            source = ROOT / "code/frontend/test-results" / name
            if source.is_file():
                shutil.copy2(source, run / name)
    finally:
        server.terminate()
        try:
            server.wait(timeout=15)
        except subprocess.TimeoutExpired:
            server.kill()
            server.wait(timeout=5)
        backend_log.close()
        (run / "run.json").write_text(json.dumps(dict(startedAt=started,
            finishedAt=datetime.now(timezone.utc).isoformat(), suites=results,
            realModelCalls=0, isolatedData=True), indent=2) + "\n", encoding="utf-8")
        print(f"Run artifacts (private, inspect before publication): {run}", flush=True)


if __name__ == "__main__":
    main()
