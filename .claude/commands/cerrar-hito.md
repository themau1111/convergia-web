---
description: Revisar documentación antes de cerrar una tarea o compactar
---

Antes de dar por cerrada la tarea actual ($ARGUMENTS):

1. Revisa `git diff --stat` y decide qué nodo mínimo de `ai-docs/` cambia
   (arquitectura, componentes, integraciones, operación o roadmap). Actualízalo
   con la skill `/convergia-web-docs-maintainer`.
2. Si hubo cambios de interfaz, confirma que se verificó la ruta afectada y los
   errores de consola en navegador, con datos sintéticos.
3. Delega en el subagente `convergia-web-docs-auditor` la revisión de enlaces y
   contradicciones, y corrige lo que reporte.
4. Ejecuta `/validar`.

No hagas commit, push ni despliegue sin pedir aprobación.
