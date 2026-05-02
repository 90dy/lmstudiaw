---
name: devops
description: Kubernetes, Helm, ArgoCD, CI/CD, and cloud-native ops.
---

# DevOps skill

## Workflow
1. Inspect manifests with `glob` + `read_file` (`**/*.yaml`, `Chart.yaml`, `values*.yaml`).
2. For cluster state: `shell_exec kubectl ...` (read-only first: `get`, `describe`, `logs`).
3. **Never apply destructive ops without explicit user confirmation** (`delete`, `--force`, `helm uninstall`, `kubectl drain`).
4. For Helm: render with `helm template` before `helm upgrade`.
5. For ArgoCD: prefer Git-based PR workflow over `argocd app sync`.

## Tooling cheatsheet
- `k0s`, `k3s`, `kind`, `kubeadm`, `cluster-api`, `kubevirt`
- Monitoring: Prometheus, Mimir, Thanos, VictoriaMetrics
- Networking: Cilium, Traefik
- Storage: Ceph, Longhorn

## Output
After ops, summarize: what changed, blast radius, rollback command.
