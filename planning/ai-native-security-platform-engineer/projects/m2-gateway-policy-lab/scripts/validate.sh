#!/usr/bin/env bash
# M2 lab config-presence check (the runnable check for this declarative project).
# Fails (exit 1) until you've added the required policies/config. This is expected
# to fail on the fresh template and pass once you complete the TODOs.
set -uo pipefail
cd "$(dirname "$0")/.."

fail=0
check() {  # check <description> <file> <grep-pattern>
  # strip full-line comments so TODO hints that mention the keyword don't false-pass
  if sed 's/#.*//' "$2" 2>/dev/null | grep -qE "$3"; then
    echo "PASS: $1"
  else
    echo "TODO: $1  (add to $2)"
    fail=1
  fi
}

check "readiness probe present"      k8s/deployment.yaml 'readinessProbe'
check "liveness probe present"       k8s/deployment.yaml 'livenessProbe'
check "resource limits present"      k8s/deployment.yaml 'resources'
check "config/secret injected"       k8s/deployment.yaml 'envFrom|secretRef|configMapRef'
check "HPA manifest exists"          k8s/hpa.yaml         'HorizontalPodAutoscaler'
check "gateway JWT plugin"           gateway/kong.yaml    'name:\s*jwt'
check "gateway rate-limiting plugin" gateway/kong.yaml    'rate-limiting'
check "gateway request-transformer"  gateway/kong.yaml    'request-transformer'
check "second vendor service"        gateway/kong.yaml    'vendor'

if [ "$fail" -eq 0 ]; then
  echo "ALL CHECKS PASS — M2 lab config complete."
else
  echo "Incomplete — finish the TODO items above (see TODO.md)."
fi
exit "$fail"
