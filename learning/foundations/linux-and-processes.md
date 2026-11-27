# Linux & Processes

> **Domain:** foundations
> **Target level:** Intermediate (week level; Linux tools Advanced per `init.md` L285)
> **Source specs:** feature-004 (Week 4) — `planning/ai-native-security-platform-engineer/features/feature-004-linux-networking-distsys.md`
> **Prerequisites:** [[request-lifecycle]], comfort in a terminal
> **Feeds into:** [[networking-tcp-tls-dns]], [[distributed-systems]], [[kubernetes]], [[platform-engineering]]

---

## 1. Introduction

Everything above the wire — APIs, SIEM ingest, MCP servers, agents — runs as **processes** on **Linux** hosts. A process is an isolated address space with a PID and file descriptors; a thread is a unit of scheduling that shares its process's memory. This note covers the process/thread model, the signal-driven lifecycle (which decides how services shut down cleanly), the tools to inspect a live system, and the kernel features (cgroups, namespaces) that make containers possible.

## 2. Learning objectives

- Distinguish a process from a thread and know when to reach for each.
- Explain the fork/exec lifecycle and process states (running/sleeping/zombie).
- Handle `SIGTERM` vs `SIGKILL` and implement graceful shutdown.
- Inspect a live box: `ps`, `top/htop`, `/proc`, `lsof`, `ss`, `strace`.
- Explain how cgroups and namespaces underpin containers.

## 3. Why this topic exists

The role explicitly requires Linux. Platform engineers debug at this layer: a "slow API" is often connection-pool exhaustion, a zombie-leaking parent, or a container hitting its cgroup memory limit. Graceful shutdown (honoring `SIGTERM`) is what makes zero-downtime Kubernetes deploys possible ([[kubernetes]]). Without process-level literacy, container behavior is magic.

## 4. Industry adoption

Linux is the near-universal server OS. Containers are just Linux processes with **namespaces** (isolation) and **cgroups** (resource limits) — the foundation of Docker and Kubernetes ([[kubernetes]]). `systemd` supervises services; the tools here (`ss`, `lsof`, `strace`) are standard SRE/platform debugging kit.

## 5. Architecture overview

```mermaid
flowchart TD
    K[Linux kernel] --> SCHED[scheduler]
    K --> NS[namespaces<br/>pid/net/mnt/user]
    K --> CG[cgroups<br/>cpu/memory limits]
    SCHED --> P1[Process A<br/>PID, address space, FDs]
    SCHED --> P2[Process B]
    P1 --> T1[thread]
    P1 --> T2[thread]
    NS --> CT[Container = process + namespaces + cgroups]
    CG --> CT
```

Prose: the kernel schedules threads onto CPUs, isolates processes via namespaces, and bounds their resources via cgroups. A container is not a new primitive — it is a process wrapped in these kernel features.

## 6. Core concepts

### 6.1 Processes and threads

- **Process:** isolated address space, own PID, own file descriptors.
- **Thread:** shares the parent process's address space; cheaper to create, but shares memory (concurrency hazards).
- **When:** processes for isolation/fault-containment; threads for shared-memory concurrency within one service.

### 6.2 Lifecycle and states

- Created via **fork** (copy) + **exec** (replace image).
- States: **running**, **sleeping** (waiting on I/O), **zombie** (exited, awaiting parent reap), **stopped**.
- A **zombie** is a finished child not yet reaped by its parent — harmless singly, a leak in bulk.

### 6.3 Signals

| Signal | Meaning | Use |
| ------ | ------- | --- |
| `SIGTERM` | polite "please stop" | **graceful** shutdown — drain then exit |
| `SIGKILL` | forced kill (uncatchable) | last resort; no cleanup |
| `SIGINT` | interrupt (Ctrl-C) | interactive stop |
| `SIGHUP` | hangup / reload | often "reload config" |

Kubernetes sends `SIGTERM`, waits the grace period, then `SIGKILL` — so services must catch `SIGTERM` to finish in-flight work.

### 6.4 Inspection tools

- `ps` / `top -H` / `htop` — processes and per-thread CPU.
- `/proc/<pid>/` — kernel's live view (fds, status, limits).
- `lsof` — open files and sockets.
- `ss` — sockets/ports (modern `netstat`).
- `strace` — trace system calls (see what a process actually asks the kernel).

### 6.5 cgroups & namespaces

- **Namespaces** isolate what a process *sees* (PIDs, network, mounts, users).
- **cgroups** limit what it can *use* (CPU, memory). Exceeding a memory cgroup → OOM-kill.
- Together they define a container ([[kubernetes]]).

## 7. Important terminologies

| Term | Meaning |
| ---- | ------- |
| PID | Process identifier |
| Fork / exec | Duplicate a process / replace its image |
| Zombie | Exited child not yet reaped |
| File descriptor | Integer handle to an open file/socket |
| Signal | Async notification to a process |
| Graceful shutdown | Stop accepting work, drain in-flight, then exit |
| cgroup | Kernel resource-limit group |
| Namespace | Kernel isolation boundary |
| OOM-kill | Kernel killing a process over its memory limit |

## 8. Dependencies

```mermaid
flowchart LR
    LX[linux-and-processes] --> NET[[networking-tcp-tls-dns]]
    LX --> K8S[[kubernetes]]
    LX --> OBS[[observability-platforms]]
    LX --> DS[[distributed-systems]]
    CG[cgroups] --> LX
    NS[namespaces] --> LX
```

Builds on the kernel. Depended on by container platforms, observability (process metrics), and distributed-systems behavior (graceful shutdown, failure).

## 9. Design principles

- **Catch `SIGTERM`** and drain — never rely on `SIGKILL` for correctness.
- Bound resources explicitly (cgroup limits) rather than trusting apps to behave.
- Least-privilege OS users; drop capabilities in containers ([[threat-modeling-and-platform-security]]).
- Reap children; don't leak zombies (use a proper init/PID 1 in containers).
- One concern per process where isolation matters.

## 10. Real-world examples

- **Kubernetes pod termination:** `preStop` hook → `SIGTERM` → grace period → `SIGKILL` ([[kubernetes]]).
- **OOM-kill:** a container over its memory cgroup is killed; the platform restarts it — visible in metrics ([[observability-platforms]]).
- **`strace` a hung service:** see it blocked on a `read()` from an unresponsive upstream — a distributed timeout problem ([[distributed-systems]]).

## 11. Best practices

- Implement a `SIGTERM` handler in every long-running service.
- Set CPU/memory limits; monitor OOM events.
- Use `ss -tulpn` and `lsof -i` to find who holds a port before debugging blind.
- Run containers as non-root; drop unneeded Linux capabilities.
- Prefer readiness/liveness signals over guessing process health.

## 12. Security considerations

- Least-privilege users; drop capabilities; read-only root filesystems where possible.
- Namespaces isolate but are **not** a security boundary as strong as a VM — kernel is shared.
- Restrict `strace`/`ptrace` on prod hosts (it can read another process's memory).
- Secrets in process environment leak via `/proc/<pid>/environ` — prefer files/secret stores ([[threat-modeling-and-platform-security]]).

## 13. Performance considerations

- Threads share memory (cheap context switch) but contend on locks; processes isolate but cost more.
- Watch file-descriptor limits — connection-heavy services exhaust FDs (`ulimit`, cgroup pids).
- cgroup CPU throttling can cause mysterious tail latency ([[distributed-systems]]).
- `top -H` reveals which thread burns CPU.

## 14. Common mistakes

- Ignoring `SIGTERM` → k8s `SIGKILL`s mid-request → dropped/duplicated work.
- Leaking zombies (no reaper as PID 1 in a container).
- Blaming the app for latency that is really cgroup CPU throttling.
- Running containers as root out of habit.
- Reaching for `netstat` where `ss` is the current tool.

## 15. Practical implementations

**Inspect a live system:**

```bash
ps -eLf | head        # threads (LWP) per process
top -H                # per-thread CPU
ss -tulpn             # TCP/UDP listeners with PIDs
lsof -i :443          # who holds port 443
strace -p <pid>       # syscalls of a running process
cat /proc/<pid>/limits  # this process's resource limits
```

**Graceful shutdown honoring SIGTERM (Python):**

```python
import signal, time
shutting_down = False

def handle(sig, frame):
    global shutting_down
    shutting_down = True          # stop taking new work; drain then exit

signal.signal(signal.SIGTERM, handle)

while not shutting_down:
    do_one_unit_of_work()
drain_in_flight()                 # finish what's running
```

## 16. Hands-on exercises

See `planning/ai-native-security-platform-engineer/exercises/m1-foundations.md` (E13–E16).

- Use `ss`/`lsof` to find which process owns a listening port.
- Add a `SIGTERM` handler to a service; send it `kill -TERM` and confirm clean drain.
- `strace` a curl to a slow endpoint; identify the blocking syscall.
- **Micro-drill:** from memory, map each of the six inspection tools to what it shows.

## 17. Revision notes

- Process = isolated address space; thread = shared-memory scheduling unit.
- Lifecycle: fork/exec; states running/sleeping/zombie; reap children.
- `SIGTERM` = graceful (catchable), `SIGKILL` = forced (not).
- Tools: `ps`, `top -H`, `/proc`, `lsof`, `ss`, `strace`.
- Container = process + namespaces (isolation) + cgroups (limits).

## 18. Interview questions

1. Process vs thread — and when do you choose each?
2. Walk the fork/exec lifecycle and name the process states.
3. What is a zombie process and how does it arise?
4. `SIGTERM` vs `SIGKILL` — why does graceful shutdown depend on the difference?
5. How do namespaces and cgroups combine to make a container?
6. A container keeps getting OOM-killed — how do you confirm and fix?
7. Which tool tells you which process holds a socket, and how?

## 19. References

- **The Linux `man-pages` project** — <https://man7.org/linux/man-pages/>
- `signal(7)`, `proc(5)`, `cgroups(7)`, `namespaces(7)` — <https://man7.org/linux/man-pages/>

## 20. Completion criteria

- [ ] Inspect processes/threads/ports/sockets on a live Linux box.
- [ ] Explain the process lifecycle and states without notes.
- [ ] Implement and verify a `SIGTERM` graceful-shutdown handler.
- [ ] Explain how cgroups + namespaces define a container.
- [ ] Diagnose an OOM-kill from metrics/limits.
