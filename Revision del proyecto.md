# Revisión del proyecto de riego

19 de noviembre de 2026

## Uso del simulador

Abrí `01 - Diseno funcional.html`. **Resumen técnico** reúne los equipos, el diseño y las 11 direcciones cotejadas con PC Worx. Elegí un ensayo en **Prácticas**. En **Montaje** se accede a los recorridos sobre el gabinete y en **Capturas** están los resultados registrados.

Cada estado queda detenido para observarlo. La explicación aparece junto con las señales y el botón **Mostrar**, que abre el cable, el bloque o el plano correspondiente. **Siguiente paso** continúa la maniobra.

1. **Histéresis** muestra espera a 50 %, arranque a 45 %, retención a 50 % y parada a 55 %.
2. **Falta y reposición de agua** muestra el corte por B1, la alarma, la reposición y la confirmación del nivel mediante TON.
3. **Emergencia y rearme** muestra la caída de KSR1 y KP1, la liberación de S0, los dos pulsos de S4 en posición 0 y el regreso a Automático. El banco de ensayos también fuerza abierto el contacto espejo para observar el bloqueo.
4. **Marcha y parada manual** muestra la espera, el pulso de S2 y la parada por S3. Permite explicar por qué KM1 y H1 pueden estar activos con DO1 en 0.

Para repetir, abrí **Campo → Prácticas guiadas**, elegí el escenario y pulsá **En bucle**. El tiempo de observación permite elegir pausas de 3, 5, 8 o 12 segundos, o avanzar manualmente con **Paso a paso**.

## Mejoras de esta revisión

- Se conectaron las explicaciones de cada maniobra con su vista correspondiente.
- Los accesos de montaje seleccionan el circuito y, cuando corresponde, el conductor concreto sobre el gabinete.
- Al mostrar el cableado durante una práctica, el gabinete se ubica por encima de la barra de controles.
- Se agregó la demostración manual, disponible también como práctica y en bucle.
- El diagnóstico identifica la pausa del TON durante la observación. La reanudación conserva la validación de 1,5 s.
- Se incorporaron aclaraciones sobre potencia, mando, señales, borneras, orden y confirmación, histéresis, temporizador y salidas analógicas en reserva.
- Se aclaró la diferencia entre el indicador ámbar de falta de agua del simulador y el piloto H3 de alarma general del tablero.

## Comprobaciones realizadas

| Área | Resultado |
| --- | --- |
| Demostraciones | 17 pasos comprobados, con explicaciones y enlaces al destino correcto. La navegación conserva el estado de la práctica. |
| Repetición y observación | Bucle manual comprobado durante tres vueltas. También se comprobaron los bucles de humedad, agua y emergencia, la pausa y la reanudación. |
| Ensayos del HTML | Histéresis 4/4, agua 4/4, emergencia y EDM 7/7, analógicas 3/3, manual 3/3 y confirmación del contactor 4/4. |
| Tablero y cableado | 126 tramos con dos extremos, incluidos los canales S0 y el lazo EDM. Se comprobaron la selección, el enlace al plano, la ampliación y la captura PNG. |
| Interfaz | Índice con accesos directos, opciones de los controles visibles y capturas ampliables. Cableado visible por encima de los controles de práctica a 1280 × 720 y 375 × 812. |
| Recursos locales | Las referencias de archivo de los dos HTML se verificaron. Las 31 imágenes de catálogo cargan localmente. |
| JavaScript | Archivos y código integrado sin errores de sintaxis en la revisión. |
| FBD exportado | XML legible, 113 identificadores únicos y ninguna conexión a un identificador ausente. Se revisó la coherencia de la secuencia con las fuentes IEC y SCL. |
| Proyecto CAD | El WDP referencia la carátula y las seis láminas. El PDF incluye el índice navegable y C-01 Rev. B. |

La prueba específica de estas mejoras se conserva en `Verificacion/revision-simulador.cjs`. Se ejecuta con Node.js y Google Chrome instalado en su ruta habitual de Windows.

## Estado de los entregables

| Herramienta | Archivo disponible | Alcance de la revisión |
| --- | --- | --- |
| HTML | `01 - Diseno funcional.html` | Simulación, cableado, planos y ensayos comprobados en navegador. |
| Phoenix Contact | `Phoenix Contact/Estacion AXC 1050/RiegoAXC.mwt` | CPU enlazada a STD_RES, A1 en formato Inline, 11 E/S asignadas y direcciones leídas del proyecto guardado. Riego V2 se ejecuta en STD_TSK cíclica de 10 ms. Las redes FBD se abrieron en el editor. Recompilación con 0 errores y 0 avisos. |
| Siemens | Fuentes base y V2, y `Siemens/Guia_TIA_Portal.md` | 20 comprobaciones de lógica V2 en un banco IEC independiente. Quedaron documentadas la llamada desde OB1 y las pruebas en PLCSIM. La descarga requiere acceso a Siemens Industry Online Support. Compilación y simulación nativas pendientes. |
| AutoCAD Electrical | `AutoCAD Electrical/Riego automatico.wdp` y siete DWG | Carátula, C-01 Rev. B con EDM e índice PDF verificados. |
| CADe_SIMU | `CADe_SIMU/Riego - Manual.cad` y `Riego - Automatico.cad` | Ambas láminas actualizadas y verificadas en CADe_SIMU 4.2. En Manual se comprobó la retención después de soltar S2, el paro por S3 y el corte por B1. En Automático se comprobaron la marcha con DO1, el corte con B1 abierto aun con DO1 activo y la reposición del nivel con DO1 retirado. H1 siguió el auxiliar de KM1. |

La simulación conserva el alcance didáctico del proyecto. La validación de hardware y de la función S0/KSR1 sigue identificada como pendiente en la documentación existente.

En CADe_SIMU, S2 y S3 usan contactos mantenidos para representar pulsación y liberación con dos clics separados. El mando virtual usa 24 Vca. En C-01 Rev. B se especifica el mando de 24 Vcc y se desarrolla KSR1 con EDM. La [captura Manual](Verificacion/Evidencia%20del%20simulador/04%20-%20CADe%20manual%20con%20KM1%20retenido.jpg) muestra S2 abierto, KM1 retenido y H1 encendido. La [captura Automático](Verificacion/Evidencia%20del%20simulador/05%20-%20CADe%20automatico%20con%20B1%20abierto.jpg) muestra DO1 activo, B1 abierto y KM1 apagado.

El [registro del simulador](Verificacion/Evidencia%20del%20simulador/Resultados%20observados%20del%20simulador.csv) conserva las 25 respuestas observadas de la verificación. El [protocolo del tablero](Seguridad%20del%20tablero.html) deja los resultados físicos para registrar en el banco y en el emplazamiento.
