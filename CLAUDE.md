# CLAUDE.md

Las reglas del proyecto son compartidas con Codex y viven en `AGENTS.md`; esta
nota sólo añade lo específico de Claude Code. Si hay conflicto, gana `AGENTS.md`.

@AGENTS.md

## Herramientas de Claude Code en este repositorio

- **Skills** (`.claude/skills/`): `/convergia-web-project-context` y
  `/convergia-web-docs-maintainer`. Son enlaces simbólicos a `.agents/skills/`;
  una sola fuente para ambos agentes. Donde una skill diga `$nombre`
  (sintaxis Codex), en Claude se invoca como `/nombre`.
- **Comandos** (`.claude/commands/`): `/validar` corre lint, typecheck, pruebas y,
  si se pide, build; `/cerrar-hito` revisa `ai-docs/` antes de terminar.
- **Subagentes** (`.claude/agents/`): `convergia-web-context-scout` (lee
  `ai-docs/`, código y docs de Next.js y devuelve un resumen corto, sin editar) y
  `convergia-web-docs-auditor` (compara `ai-docs/` contra el código y reporta
  enlaces rotos o contradicciones). Úsalos para búsquedas amplias y así no llenar
  el contexto principal.
- **Settings** (`.claude/settings.json`): bloquean leer `.env*` y `.vercel/`, y
  piden confirmación para `git push`, despliegues de Vercel y workflows de GitHub.
  Preferencias personales van en `.claude/settings.local.json` (ignorado por git).

## Manejo de contexto

- Empieza por `ai-docs/00-index.md` y abre sólo los nodos necesarios. Los nodos
  `03-componentes` y `04-integraciones` son grandes: busca con `rg` la sección
  que necesitas en vez de leerlos completos.
- Para APIs de Next.js lee sólo la guía puntual de `node_modules/next/dist/docs/`,
  o delega la consulta en `convergia-web-context-scout`.
- No abras `node_modules/`, `.next/`, `output/`, `.playwright-cli/` ni
  `package-lock.json` salvo que la tarea lo exija.
- Al compactar, el hook de `.claude/settings.json` reinyecta `ai-docs/00-index.md`.
  Antes de `/compact`, deja al día el nodo de `ai-docs/` que cambió.
- En tareas largas, guarda decisiones en `ai-docs/`, no sólo en la conversación.

## Comandos frecuentes

- Desarrollo: `npm run dev`
- Validación: `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`
  (lo mismo que CI en `.github/workflows/ci.yml`)
- Pruebas puntuales: `npm run test:recordings`, `npm run test:imports`,
  `npm run test:telephony`
- Salud sin llamadas: `GET /api/health`
