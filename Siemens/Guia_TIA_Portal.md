# Riego en Siemens S7-1200

La fuente `Riego_S7_1200.scl` genera `FB_Riego`, equivalente a la secuencia base del HTML. `Riego_S7_1200_Mejorado.scl` genera `FB_Riego_V2`, que agrega memoria de alarma, supervisión de DI5, tiempo máximo de orden automática, filtrado de B2 y reposo entre arranques.

## Preparar el hardware

En la configuración de dispositivos usá una CPU S7-1200 con entradas y salidas digitales de 24 V CC acordes con el tablero. Agregá un **SM 1231 AI 4 × 16 bit** (6ES7231-5ND32-0XB0). Configurá el canal de B2 en **4–20 mA** y el de P1 en **±10 V**, usando el tramo positivo de 0 a 10 V. Activá el diagnóstico de canal que corresponda y revisá el estado de los canales sin uso.

La tabla identifica las once E/S del proyecto. Las direcciones muestran un ejemplo con las E/S digitales en el byte 0 y las analógicas a partir del byte 64. Confirmá los bytes en la vista de dispositivos y usá los bornes propios de la CPU y del SM 1231. Las borneras X2, X3 y X4 identifican el lado de campo del tablero.

| Etiqueta | Tipo | Dirección de ejemplo | Bornera / elemento |
| --- | --- | --- | --- |
| AI_HumedadRaw | Int | %IW64 | X2.2, retorno del transmisor B2 |
| AI_ConsignaRaw | Int | %IW66 | X2.4, cursor de P1 |
| DI_ModoAuto | Bool | %I0.0 | X3.1, S1 en Automático |
| DI_ModoManual | Bool | %I0.1 | X3.2, S1 en Manual |
| DI_NivelOK | Bool | %I0.2 | X3.3, permiso de KN1 |
| DI_ProteccionesOK | Bool | %I0.3 | X3.4, permiso de KP1 |
| DI_KM1Activo | Bool | %I0.4 | X3.5, auxiliar de KM1 |
| DO_MarchaAuto | Bool | %Q0.0 | X4.1, relé KA1 |
| DO_PilotoMarcha | Bool | %Q0.1 | X4.2, H1 |
| DO_PilotoParada | Bool | %Q0.2 | X4.3, H2 |
| DO_Alarma | Bool | %Q0.3 | X4.4, H3 |

En el plano I-02, DI1 a DI5 reciben contactos físicos NA. En el programa SCL, `NOT DI_ModoManual` consulta DI2 en 0 para el permiso de Automático. La [tabla de contactos de entrada](../01%20-%20Diseno%20funcional.html#contactos-entradas) muestra qué significa cada lectura 1 y 0.

## Generar y llamar al bloque

1. Agregá la fuente SCL en **Fuentes externas** y elegí **Generar bloques a partir de la fuente**.
2. Insertá en OB1 una llamada al FB elegido. Creá su DB de instancia cuando TIA lo solicite. Conectá las etiquetas de la tabla a los parámetros del mismo nombre.
3. Para V2, creá en un DB global un BOOL interno `Cmd_ResetAlarma`, inicializado en FALSE. Conectalo a la entrada del FB. Se reconoce un flanco ascendente en posición 0, con KM1 sin confirmación, permisos recuperados y analógicas válidas. S4 cumple el rearme cableado de C-01.
4. Para reconstruir la marcha en FBD, usá `TON` para nivel, `<=` y `>=` para los dos umbrales y un `SR` con parada prioritaria en el pin R1. Conectá en S la petición de inicio junto con el permiso. Conectá en R1 el fin de riego o la pérdida del permiso. Confirmá la asignación de pines en el bloque de TIA.
5. Compilá los bloques y el hardware antes de simular. Usá una sola instancia que escriba las cuatro salidas.

En el S7-1200, `SR` tiene prioridad de reset. El `RS` del FBD de PC Worx tiene la misma función lógica con la nomenclatura de esa plataforma. [STEP 7 · SR de parada prioritaria](https://docs.tia.siemens.cloud/r/en-us/v20/fbd-s7-1200-s7-1500/bit-logic-operations-s7-1200-s7-1500/sr-set/reset-flip-flop-s7-1200-s7-1500)

### Llamada de V2 desde OB1 en SCL

Este ejemplo usa `DB_Riego_V2` como instancia de `FB_Riego_V2` y `DB_Mandos_Riego` como DB global con el BOOL interno de rearme. Las once etiquetas físicas son las de la tabla de hardware.

```scl
"DB_Riego_V2"(
    AI_HumedadRaw     := "AI_HumedadRaw",
    AI_ConsignaRaw    := "AI_ConsignaRaw",
    DI_ModoAuto       := "DI_ModoAuto",
    DI_ModoManual     := "DI_ModoManual",
    DI_NivelOK        := "DI_NivelOK",
    DI_ProteccionesOK := "DI_ProteccionesOK",
    DI_KM1Activo      := "DI_KM1Activo",
    Cmd_ResetAlarma   := "DB_Mandos_Riego".Cmd_ResetAlarma,
    DO_MarchaAuto     => "DO_MarchaAuto",
    DO_PilotoMarcha   => "DO_PilotoMarcha",
    DO_PilotoParada   => "DO_PilotoParada",
    DO_Alarma         => "DO_Alarma"
);
```

La llamada deja los parámetros de ajuste con sus valores iniciales. Para observar el ensayo, agregá `HumedadFiltrada`, `Consigna`, `UmbralArranque`, `NivelEstableOK`, `FalloDiscrepanciaCierre` y `AlarmaMemorizada` del DB de instancia a una tabla de observación. [STEP 7 · Bloques de función y DB de instancia](https://docs.tia.siemens.cloud/r/en-us/v20/programming-basics/blocks-in-the-user-program/function-blocks-fb)

## Prueba sugerida en PLCSIM

1. Con la CPU virtual en RUN, cargá las entradas en una tabla SIM. Dejá ambos modos en FALSE, DI3 y DI4 en TRUE, DI5 en FALSE y las dos analógicas en 13.824. El FB V2 puede memorizar alarma antes de que se apliquen esos valores.
2. Con el selector en 0 y los valores anteriores aplicados, cambiá `Cmd_ResetAlarma` de FALSE a TRUE y volvé a FALSE. Confirmá `AlarmaMemorizada = FALSE` y esperá la habilitación de nivel de 1,5 s.
3. Para histéresis, pasá DI1 a TRUE y aplicá de a un valor de B2. Al aparecer DO1, poné DI5 en TRUE antes de que venza el TON de discrepancia. Al caer DO1, devolvé DI5 a FALSE. Si vas a observar cada paso más de 2 s, incorporá la confirmación de DI5 en la secuencia SIM.
4. Para probar la discrepancia de cierre, volvé a pedir marcha desde reposo y mantené DI5 en FALSE hasta observar la alarma. Registrá el caso, las entradas aplicadas, las salidas observadas y el resultado.

| Caso | Estímulo | Resultado esperado |
| --- | --- | --- |
| Escala nominal | 0 / 13.824 / 27.648 en B2 | 0 / 50 / 100 % |
| Consigna | 0 / 13.824 / 27.648 en P1 | 35 / 55 / 75 % |
| Histéresis | Consigna 55 %. B2: 13.824 → 12.441 → 13.824 → 15.207 | Espera, marcha, retención y parada |
| Pérdida de agua | DI_NivelOK en FALSE durante la marcha | DO1 en 0 y H3 activo. En V2, se requiere reconocimiento después de recuperar el permiso |
| Entrada inválida | B2 = 32767 en Automático | DO1 en 0, alarma y bandera B2_Codigo7FFF |
| Discrepancia de KM1 | Mantener DI5 en 0 durante una orden, o DI5 en 1 sin orden en Automático | V2 memoriza alarma tras 2 s |
| Rearme V2 | Pasar por 0 con el comando de reset sostenido. Soltar y volver a activar | Solo un flanco nuevo en las condiciones válidas reconoce la alarma |
| Reposo V2 | Confirmar marcha con DI5, parar y volver a pedir marcha antes de que venza el reposo | Se mantiene detenido. El reposo predeterminado es 60 s |

Para comparar V2 con la demostración de histéresis del HTML, usá `Cfg_FiltroAlpha = 1.0` en el banco de pruebas. Así la lectura cambia en el mismo ciclo. Los enteros 12.441 y 15.207 se ubican a los lados correctos de 45 % y 55 %, según la resolución del SM 1231. El código **32767 / 16#7FFF** identifica un valor inválido y su causa se confirma en el diagnóstico del módulo.

La lógica V2 pasó 20 comprobaciones en un banco IEC independiente. Se adaptó la sintaxis específica de Siemens para esa prueba. Se verificaron histéresis, reposo, escalado, corte por nivel, discrepancia en ambos sentidos y reconocimiento de alarma. Para probar el límite de riego se usó 1 s en el banco. La fuente conserva 45 min.

La compilación nativa de STEP 7 y la prueba en PLCSIM requieren ese entorno. Este equipo usa Windows 11 Home 25H2. La documentación de instalación de TIA Portal V21 enumera Home 24H2 para la edición Basic. Confirmá una combinación admitida y el acceso a la descarga antes de programar la instalación. La prueba V21 de Siemens pide registro. Para este proyecto alcanzan STEP 7 Basic y S7-PLCSIM de la misma versión. El diagnóstico de DI5 y el EDM del contacto espejo NC de KM1 corresponden a vías separadas. [Requisitos de TIA Portal V21](https://docs.tia.siemens.cloud/r/en-us/v21/installation/system-requirements-for-installation/general-software-and-hardware-requirements) · [Descarga oficial STEP 7 y S7-PLCSIM V21](https://support.industry.siemens.com/cs/ww/en/view/109989774)

- [Siemens · SM 1231 AI 4 × 16 bit](https://support.industry.siemens.com/teddatasheet/?caller=SIOS&format=pdf&language=en&mlfbs=6ES7231-5ND32-0XB0)
- [Siemens · Rangos y diagnóstico analógico del S7-1200](https://support.industry.siemens.com/cs/attachments/download/109478148/s71200_manual_update_en-US_en-US.pdf)

## Descargas V21 para este proyecto

La [página oficial de prueba de Siemens](https://support.industry.siemens.com/cs/ww/en/view/109989774) lista dos archivos para STEP 7 y el simulador. El ISO principal `TIA_Portal_STEP7_Safety_WinCC_V21.iso` ocupa 8,1 GB y el de simulación `S7-PLCSIM_V21.iso` ocupa 2,5 GB. Siemens pide iniciar sesión para descargar y puede verificar el acceso a PLCSIM. El DVD 2 y los paquetes de idioma se descargan según el catálogo de hardware y el idioma que se necesiten.

El 19 de noviembre de 2026, el enlace de descarga de STEP 7 abrió la pantalla de identificación de Siemens Industry Online Support en la sesión de Chrome disponible. La prueba en la nube también solicitó identificación. Los dos ISO y el entorno de ingeniería quedaron pendientes. [Prueba oficial de TIA Portal en la nube](https://support.industry.siemens.com/cs/document/109772248/tia-portal-cloud-test-free-for-21-days-(trial))

Las [instrucciones de instalación de STEP 7](Instalacion%20V21/Instalacion%20STEP%207%20V21.pdf), el [manual de PLCSIM](Instalacion%20V21/Manual%20S7-PLCSIM%20V21.pdf) y las [notas de compatibilidad de PLCSIM](Instalacion%20V21/Notas%20S7-PLCSIM%20V21.pdf) están disponibles localmente.
