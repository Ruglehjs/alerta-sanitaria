"""PM2 runs this process in foreground. Each job has its own resource limits."""
import os
import resource
import subprocess
import sys
import time
from datetime import datetime, timezone

from worker.refresh import BASE, event

PERIOD = 6*3600


def next_run(timestamp):
    return (int(timestamp)//PERIOD+1)*PERIOD


def limits():
    resource.setrlimit(resource.RLIMIT_CPU, (300, 320))
    if sys.platform.startswith("linux"):
        resource.setrlimit(resource.RLIMIT_AS, (1536*1024**2, 1536*1024**2))


def cycle():
    args = [sys.executable, "-m", "worker.refresh"]
    if os.getenv("MEDICIONAGUA_TARGET") in ("preview", "production"):
        args.append("--publish")
    result = subprocess.run(args, cwd=BASE, timeout=960, preexec_fn=limits)
    event("finished", exit=result.returncode)


if __name__ == "__main__":
    while True:
        try:
            cycle()
        except Exception as exc:
            event("cycle_failed", kind=type(exc).__name__)
        wake = next_run(time.time())
        event("scheduled", next=datetime.fromtimestamp(wake, timezone.utc).isoformat())
        time.sleep(max(1, wake-time.time()))
