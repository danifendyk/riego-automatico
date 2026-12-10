# Phoenix Contact · Vinculación AXC 1050 en PC Worx

Abrí [RiegoAXC.mwt](Estacion%20AXC%201050/RiegoAXC.mwt) en PC Worx 6.30.3146. Mantené junto al MWT la carpeta `RiegoAXC`. La estación usa un **AXC 1050 (2700988), perfil AXC1050_30 en eCLR** con bus local **Axioline F**. La recompilación nativa de la estación dio **0 errores y 0 avisos**. [Salida del compilador](Estacion%20AXC%201050/Compilacion%20PC%20Worx.txt)

## Recurso y tarea de 10 ms

- **Configuración del bus** muestra `STD_CNF → STD_RES` debajo del recurso de la CPU y, en orden, A1 AXL F AI2 AO2 1H (2702072), A2 AXL F DI16/1 1H (2688310) y A3 AXL F DO16/1 1H (2688349).
- **Equipo físico → STD_RES → Tasks** muestra una sola instancia de `Riego_V2` dentro de `STD_TSK`. El archivo generado `STD_TSK.SET` registra `CYCLIC` con `INTERVAL := T#10ms`. El watchdog de ejecución de la tarea está en 100 ms. El temporizador de riego continuo de 45 min pertenece al programa.
- **POU lógicas → Main → Main** conserva las redes FBD de la variante didáctica. **POU lógicas → Riego_V2** contiene las variables y el ST que ejecuta la tarea. El importador PLCopen incorporó las declaraciones. El cuerpo ST se pegó desde `Riego_PCWorx_Mejorado.txt` en la hoja de código que abrió PC Worx.

## Parámetros PDI de A1

Usá la interfaz de parámetros de dispositivo de PC Worx. La tabla indica palabras de referencia para `0080h ParaTable`. Cotejá la revisión de la descripción del módulo y la lectura de los parámetros aplicados antes de habilitar señales.

| Subíndice | Campo | Valor | Significado |
| --- | --- | --- | --- |
| 1 | IN1, bornes 20/30 | `0006h` | 4–20 mA, filtro 30 Hz y promedio de 16 muestras |
| 2 | IN2, bornes 01/11 | `0000h` | 0–10 V, filtro 30 Hz y promedio de 16 muestras |
| 3 | OUT1 | `000Fh` | Inactivo. En reserva y sin variable asignada |
| 4 | OUT2 | `000Fh` | Inactivo. En reserva y sin variable asignada |
| 5 | Formato | `0000h` | IB IL |
| 6 | Reserva | `0000h` | Bits reservados en cero |

En IB IL, 4, 12 y 20 mA corresponden a 0, 15.000 y 30.000. Lo mismo vale para 0, 5 y 10 V. Para B2, `16#8002` es circuito abierto y `16#8080` es subrango cuando el rango admite ese diagnóstico. Interpretados como `INT`, equivalen a −32766 y −32640. Un valor negativo puede representar un código distinto de circuito abierto. El ST inhibe la orden automática ante cualquier valor fuera de 0–30.000 y conserva las banderas de diagnóstico. Un 0 válido equivale a 4 mA en IN1 o a 0 V en IN2. La prueba de lazo abierto confirma la respuesta real.

## Asignación de datos de proceso

Las direcciones se leyeron en **Equipo físico → STD_RES → Global_Variables** tras reabrir la estación guardada. El orden y la configuración de los módulos determinan los desplazamientos. El enlace por símbolo en **Asignación de datos de proceso** es el que utiliza este proyecto. La columna «Byte.bit del módulo» es relativa a cada módulo.

| Variable IEC | Tipo | Módulo / dato | Byte.bit del módulo | Bornes | Dirección en RiegoAXC |
| --- | --- | --- | --- | --- | --- |
| `AI_HumedadRaw` | INT | A1 / IN1_I | 0.0 | 20/30 | `%IW0` |
| `AI_ConsignaRaw` | INT | A1 / IN2_U | 2.0 | 01/11 | `%IW2` |
| `DI_ModoAuto` | BOOL | A2 / IN00 | 0.0 | 00 | `%IX4.0` |
| `DI_ModoManual` | BOOL | A2 / IN01 | 0.1 | 01 | `%IX4.1` |
| `DI_NivelOK` | BOOL | A2 / IN02 | 0.2 | 02 | `%IX4.2` |
| `DI_ProteccionesOK` | BOOL | A2 / IN03 | 0.3 | 03 | `%IX4.3` |
| `DI_KM1Activo` | BOOL | A2 / IN04 | 0.4 | 10 | `%IX4.4` |
| `DO_MarchaAuto` | BOOL | A3 / OUT0 | 0.0 | 00 | `%QX6.0` |
| `DO_PilotoMarcha` | BOOL | A3 / OUT1 | 0.1 | 01 | `%QX6.1` |
| `DO_PilotoParada` | BOOL | A3 / OUT2 | 0.2 | 02 | `%QX6.2` |
| `DO_Alarma` | BOOL | A3 / OUT3 | 0.3 | 03 | `%QX6.3` |

Los cinco contactos que alimentan A2 en I-02 son NA. Para el permiso de Automático se consulta DI1 en 1 y DI2 en 0 mediante `NOT DI_ModoManual`. El [mapa de proceso con los contactos y consultas](Estacion%20AXC%201050/Mapa%20de%20proceso%20Axioline.csv) detalla la lectura de cada entrada.

`Cmd_ResetAlarma` es una global interna BOOL, inicializada en FALSE y sin dirección de E/S. Se reconoce un flanco ascendente con S1 en 0, las señales válidas, los permisos recuperados y DI5 en 0. En un ensayo controlado, probá un pulso momentáneo y devolvé el mando interno a FALSE. S4 es parte del rearme cableado.

## Comprobaciones de banco

| Caso | Resultado esperado |
| --- | --- |
| 4, 12, 20 mA en B2 | Humedad de 0, 50, 100 % |
| 0, 5, 10 V en P1 | Consigna de 35, 55, 75 % |
| B2 en circuito abierto o fuera de rango, en Automático | Dato inválido, DO1 pasa a 0 y se memoriza alarma |
| Consigna 55 % y banda 10 puntos | Arranca a 45 %, retiene a 50 % y para a 55 % |
| B1 pierde nivel y lo recupera | Se corta el mando. TON exige 1,5 s de nivel y la variante ST conserva alarma hasta reconocimiento |
| DO1 y DI5 difieren durante 2 s en Automático | Se memoriza alarma y se elimina la orden automática. El estado de DI5 no demuestra por sí solo que se soldaron los polos |
| Orden de marcha automática continua durante 45 min | Termina la orden y se memoriza alarma de tiempo máximo. Los cambios de DI5 se supervisan por separado y no reinician ese reloj |
| Pulso interno de reconocimiento con S1 en 0 | La alarma se borra con permisos recuperados, entradas válidas y KM1 sin confirmación |

Compilá con **Build → Make** y verificá la única instancia en tarea, el intervalo y las 11 asignaciones. Los tiempos de 2 s y 45 min pertenecen al control de proceso. El EDM del relé KSR1 usa el contacto espejo NC de KM1 y se verifica independientemente según C-01.

## Resultados de la verificación sin PLC

- `Riego_V2_PLCopen.xml` pasa la validación con `TC6_XML_V10.xsd` de la instalación de PC Worx. La ayuda de PC Worx separa la importación PLCopen de la configuración de E/S del proyecto nativo.
- El ST sin modificaciones de prueba compiló con IronPLC 0.241.0 en una configuración de ensayo de 10 ms. La ejecución confirmó los tiempos configurados de 2 s y 45 min.
- En el banco virtual pasaron 18 comprobaciones de histéresis, falta de nivel, rotura de hilo, bloqueo y reconocimiento de alarmas y discrepancia de KM1 en ambas direcciones. El ensayo del límite de riego usó 1 s en una copia de prueba e incluyó un microcorte de DI5. El archivo de entrega conserva 45 min.
- El resultado nativo y la tabla corresponden a la estación guardada. Quedan pendientes la lectura PDI desde el módulo real, la comprobación de las 11 E/S en el gabinete y los ensayos de la parada de emergencia y el EDM.

- [Phoenix Contact · AXC 1050, referencia 2700988](https://www.phoenixcontact.com/gb/products/2700988)
- [Phoenix Contact · PC Worx, tipo de tarea y asignación de proceso](https://media.digikey.com/pdf/Data%20Sheets/Phoenix%20Contact%20PDFs/PC_WorX_QSG.pdf)
- [Phoenix Contact · AXL F AI2 AO2 1H, datos de proceso y ParaTable](https://www.allelcoelec.jp/datasheets.18/2702072.pdf)
- [IronPLC · Comprobación, compilación y ejecución IEC 61131-3](https://www.ironplc.com/how-to-guides/getting-started/check-compile-run-from-cli.html)
