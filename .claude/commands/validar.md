---
description: Validaciones locales seguras del frontend (lint, typecheck, pruebas y build opcional)
allowed-tools: Bash(npm run lint), Bash(npm run typecheck), Bash(npm test), Bash(npm run test:*), Bash(npm run build), Bash(git status:*)
---

Ejecuta, en este orden, y resume el resultado en español:

1. `npm run lint`
2. `npm run typecheck`
3. `npm test` (si $ARGUMENTS nombra recordings, imports o telephony, corre sólo
   `npm run test:<nombre>`).
4. `npm run build` sólo si $ARGUMENTS incluye `build` o si cambiaron rutas,
   configuración de Next.js o dependencias.
5. `git status --short` para listar lo que cambió.

No despliegues, no consultes producción y no origines llamadas. Si algo falla,
muestra sólo las líneas relevantes del error y propone la corrección. Si Turbopack
falla al abrir un puerto local, repórtalo como limitación conocida (ver
`ai-docs/05-operacion.md`) sin tocar lockfiles ni dependencias.
