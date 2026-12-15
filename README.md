# Riego Automático por Humedad del Suelo
### Sistema Integral de Control, Automatización y Seguridad de Gabinete Industrial

## Presentación interactiva

[Abrir presentación](https://danifendyk.github.io/riego-automatico/00%20-%20Exposici%C3%B3n.html) · [Guion para exponer](Guion%20para%20exponer.pdf) · [Descargar proyecto completo](https://danifendyk.github.io/riego-automatico/Riego-automatico-completo.zip)

Usá las flechas para cambiar de lámina y Espacio para recorrer los ejemplos. En **Guion** podés abrir la ventana del orador. Para presentar sin conexión, descomprimí el proyecto completo y abrí **00 - Exposición.html**.

## Abrir el proyecto

Descomprimí el ZIP completo. Abrí [01 - Diseno funcional.html](01%20-%20Diseno%20funcional.html) en Chrome o Edge desde la carpeta extraída. Conservá la estructura de carpetas para que se carguen el simulador, los planos y las capturas. El recorrido funciona sin Internet y se abre directamente en el navegador.

Al comienzo, **Resumen técnico** reúne la función del sistema, los circuitos de potencia y mando, el PLC AXC 1050, los módulos y las once señales con sus direcciones. Ahí también figuran los planos, los programas y el estado de las pruebas.

En **Prácticas** podés observar la histéresis, la falta de agua, el rearme de emergencia y el mando manual. Cada paso muestra qué señales cambian y permite abrir el plano, el cable o el bloque correspondiente. **Capturas** lleva a la galería con resultados de la simulación.

Para guardar una nueva captura desde el HTML abierto como archivo, elegí la carpeta **Imagenes** cuando el navegador la solicite. También podés ejecutar `Abrir simulador.cmd` con Python instalado para servir la página en tu equipo.

- [Planos Rev. B con carátula](AutoCAD%20Electrical/Planos%20de%20riego.pdf)
- [Guía de vinculación del AXC 1050](Phoenix%20Contact/Guia_Vinculacion_AXC1050_PCWorx.md)
- [Guía de Siemens S7-1200 y pruebas](Siemens/Guia_TIA_Portal.md)
- [Capturas y archivos WebP](Verificacion/Capturas%20y%20archivos%20WebP.md)

---

## 1. Descripción del Proyecto

Este proyecto comprende la ingeniería de automatización para un sistema de riego presurizado por electrobomba trifásica con control de nivel en depósito y lazo cerrado por humedad de suelo.

El sistema cuenta con:
* **Mando bivalente (Manual / 0 / Automático)** mediante selector de levas $S1$.
* **Doble cadena de permisos**: interbloqueo cableado directo y supervisión digital en PLC.
* **Control automático por banda de histéresis regulable** con sensor de humedad de 4–20 mA ($B2$) y consigna por potenciómetro de 0–10 V ($P1$).
* **Seguridad funcional integrada**: parada de emergencia tipo golpe de puño ($S0$), supervisión de sobrecarga térmica ($RT1$), protección contra marcha en seco ($B1$) y rearme vigilado ($S4$).
* **Maqueta interactiva de simulación en navegador**: cálculo de procesos físicos, trazado de cableado de bornera a bornera, inspección de fallas y oscilograma en tiempo real.

---

## 2. Diagrama de Proceso e Instrumentación (P&ID)

```mermaid
flowchart LR
    subgraph Deposito ["Depósito de Agua"]
        TK1[("Cisterna / Depósito")]
        B1["Sensor de Nivel Mínimo (B1)"]
    end

    subgraph Bombeo ["Planta de Bombeo"]
        M1["Electrobomba M1 (3~ 380 V)"]
        KM1["Contactor Principal KM1"]
        RT1["Relé Térmico RT1"]
        VRet["Válvula de Retención"]
    end

    subgraph Tablero ["Gabinete de Control"]
        PLC["PLC (AXC 1050 / S7-1200)"]
        S1["Selector M-0-A (S1)"]
        P1["Potenciómetro Consigna (P1)"]
        H1["Pilotos H1-H3"]
    end

    subgraph Campo ["Sector de Riego"]
        B2["Transmisor de Humedad (B2) 4-20 mA"]
        Asp["Cabezal de Riego / Aspersores"]
    end

    TK1 -->|Succión| M1
    M1 -->|Impulsión| VRet --> Asp
    B1 -.->|Nivel OK| Tablero
    B2 -.->|Humedad Suelo| Tablero
    PLC -->|Mando KA1| KM1
    KM1 -->|Potencia| RT1 --> M1
```

---

## 3. Asignación de Entradas y Salidas (I/O Mapping)

| Canal | Tipo | Bornera | Variable PLC (Siemens / PC Worx) | Elemento de Campo | Función / Rango |
|:---:|:---:|:---:|:---|:---|:---|
| **AI1** | Analógica | `X2.1 - X2.2` | `AI_HumedadRaw` | Transmisor de humedad $B2$ | 4–20 mA (0–100 % suelo) |
| **AI2** | Analógica | `X2.3 - X2.5` | `AI_ConsignaRaw` | Potenciómetro $P1$ | 0–10 V (Consigna 35–75 %) |
| **DI1** | Digital | `X3.1` | `DI_ModoAuto` | S1.A 53–54 · NA | 1 = Automático seleccionado |
| **DI2** | Digital | `X3.2` | `DI_ModoManual` | S1.M 63–64 · NA | 1 = Manual seleccionado. Automático requiere DI2 en 0 |
| **DI3** | Digital | `X3.3` | `DI_NivelOK` | KN1 33–34 · NA | 1 = Nivel suficiente. 0 = Permiso de nivel ausente |
| **DI4** | Digital | `X3.4` | `DI_ProteccionesOK` | KP1 43–44 · NA | 1 = Permiso de mando disponible. 0 = Permiso ausente |
| **DI5** | Digital | `X3.5` | `DI_KM1Activo` | KM1 13–14 · NA | 1 = Auxiliar cerrado. 0 = Sin confirmación de KM1 accionado |
| **DO1** | Digital | `X4.1` | `DO_MarchaAuto` | Relé de interfase $KA1$ | Orden de marcha automática hacia bobina $KM1$ |
| **DO2** | Digital | `X4.2` | `DO_PilotoMarcha` | Piloto verde $H1$ | Bomba en funcionamiento (copia DI5) |
| **DO3** | Digital | `X4.3` | `DO_PilotoParada` | Piloto blanco $H2$ | Bomba en reposo sin falla |
| **DO4** | Digital | `X4.4` | `DO_Alarma` | Piloto rojo $H3$ | Falla activa o memorizada |

Con el conexionado de I-02, un contacto cerrado aplica +24 V CC y el PLC lee 1. El contacto lógico directo consulta 1 y el negado consulta 0. S0 y el espejo de KM1 21–22 son NC y pertenecen a C-01. [Ver la tabla de consultas 1 y 0](01%20-%20Diseno%20funcional.html#contactos-entradas).

---

## 4. Estructura de Archivos del Proyecto

```
📁 Riego automatico/
├── 📄 01 - Diseno funcional.html     # Plataforma web principal y simulador interactivo
├── 📄 Seguridad del tablero.html     # Análisis de riesgos, normativas y seguridad
├── 📄 README.md                      # Portada y documentación maestra
├── 📄 .gitignore                     # Configuración de exclusiones de versionado Git
│
├── 📁 AutoCAD Electrical/            # Planos de ingeniería eléctrica normalizados
│   ├── P-01.dwg                      # Potencia y alimentación general (380 V)
│   ├── C-01.dwg                      # Esquema de mando y circuito de seguridad (24 V CC)
│   ├── I-01.dwg                      # Entradas analógicas (B2 y P1)
│   ├── I-02.dwg                      # Entradas digitales (Selector y contactos de estado)
│   ├── O-01.dwg                      # Salidas digitales (Pilotos y relé KA1)
│   ├── T-01.dwg                      # Disposición mecánica interior y puerta del gabinete
│   ├── Planos de riego.pdf           # Juego completo de láminas exportadas
│   └── Riego automatico.wdp          # Proyecto AutoCAD Electrical
│
├── 📁 Siemens/                       # Programación para TIA Portal (S7-1200)
│   ├── Riego_S7_1200.scl             # Bloque FB_Riego estándar en Structured Control Language
│   └── Riego_S7_1200_Mejorado.scl    # FB_Riego_V2 (discrepancia de KM1, filtros y límite de riego)
│
├── 📁 Phoenix Contact/               # Programación para PC Worx (AXC 1050)
│   ├── Riego - fuente IEC.txt        # Código fuente IEC 61131-3 en Texto Estructurado
│   ├── Riego_PCWorx_Mejorado.txt     # Código fuente V2 con tratamiento de discrepancia
│   ├── Riego_PLCopen.xml             # Exportación estándar PLCopen XML
│   └── Estacion AXC 1050/            # RiegoAXC.mwt, 11 E/S y resultado de compilación
│
├── 📁 CADe_SIMU/                     # Ensayos de simulación electromecánica
│   ├── Riego - Automatico.cad        # Mando automático cableado
│   └── Riego - Manual.cad            # Mando manual cableado
│
└── 📁 Imagenes/                      # Núcleo modular del simulador web interactivo
    ├── tablero.js                    # Motor gráfico Canvas del gabinete y puerta
    ├── cableado.js & cableado-tablero.js # Ruteo de conductores borne a borne
    ├── diagnostico.js                # Algoritmo de diagnóstico y árbol de causas
    ├── campo.js                      # Modelo dinámico de suelo y depósito
    ├── tendencias.js                 # Graficador temporal de variables en vivo
    ├── cronograma.js                 # Oscilograma de maniobras
    ├── ensayos.js                    # Banco de ensayos del simulador
    └── tablero.css                   # Estilos y visualización responsiva
```

---

## 5. Lógica de Control por Histéresis

El sistema implementa una banda de histéresis para evitar arranques y paradas continuas:
* **Consigna ($P1$):** Ajustable entre $35\,\%$ y $75\,\%$.
* **Ancho de Histéresis:** Por defecto $10\,\%$ (configurable).
* **Umbral de Arranque:** $Consigna - 10\,\%$.

$$\text{Arranque} \iff \text{Humedad} \le (\text{Consigna} - 10\,\%)$$
$$\text{Parada} \iff \text{Humedad} \ge \text{Consigna}$$

Si la humedad se encuentra **dentro de la banda** (entre arranque y parada), el bloque biestable $RS$ conserva el estado anterior, garantizando estabilidad hidráulica y térmica.

---

## 6. Normas Técnicas y Marco Regulatorio

* **AEA 90364:** Reglamentación para la Ejecución de Instalaciones Eléctricas en Inmuebles (secciones de conductor, caídas de tensión y esquemas de puesta a tierra).
* **IEC 60204-1:** Seguridad de las máquinas - Equipamiento eléctrico de las máquinas (categorías de parada 0/1, pulsador de parada de emergencia y colores de pulsadores/pilotos).
* **ISO 13849-1:** Seguridad de las máquinas - Partes de los sistemas de mando relativas a la seguridad (Performance Level y arquitectura de doble canal).
* **Ley 19.587 / Dec. 351/79 (Argentina):** Higiene y Seguridad en el Trabajo (Cap. 14 e Instalaciones Eléctricas Anexo VI).

---

## 7. Instrucciones para Ejecutar el Simulador

1. No requiere instalación de servidores ni dependencias (`Node.js`, `Python`, etc.).
2. Abrir directamente el archivo `01 - Diseno funcional.html` en cualquier navegador web moderno (Edge, Chrome, Firefox).
3. Interactuar con:
   * Selector $S1$ en la puerta.
   * Deslizadores de humedad ($B2$) y nivel de agua.
   * Banco de ensayos automáticos para verificación de secuencias.
