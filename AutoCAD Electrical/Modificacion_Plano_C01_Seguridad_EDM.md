# C-01 · Parada de emergencia y rearme vigilado

Rev. B · 18/11/2026 · Proyecto de riego automático por humedad del suelo

El plano representa el corte inmediato de la orden del contactor como **diseño de parada categoría 0**. S0 tiene dos contactos NC de apertura positiva. KSR1 es un PSR-MC40, referencia 2700569. Su salida 13–14 abre el permiso de KP1 cuando se interrumpe cualquiera de las entradas. La pérdida de KP1 retira el mando de KM1 en ambas ramas.

Para rearmar, liberá S0 y llevá S1 a 0. El lazo de inicio vigilado pasa por S1.0, S4.1 y el contacto espejo NC de KM1. KSR1 recibe la señal por S34 y se habilita al soltar S4. Un segundo pulso, mediante S4.2 y S1.0b, permite rearmar KP1. El mando de la bomba requiere una selección de modo posterior. Un disparo de RT1 con KSR1 ya habilitado requiere el rearme de KP1.

| Función | Origen | Tramo | Destino |
| --- | --- | --- | --- |
| Alimentación KSR1 | X24.1 protegido / X24.2 | +24 V CC / 0 V | KSR1 A1 / A2 |
| Emergencia, canal 1 | +24 V protegido | S0.1 NC 11–12 | KSR1 S12 |
| Emergencia, canal 2 | +24 V protegido | S0.2 NC 21–22 | KSR1 S22 |
| Inicio vigilado, primer tramo | KSR1 A1 | S1.0 13–14 | S4.1 13 |
| Inicio vigilado, segundo tramo | S4.1 14 | Conductor de realimentación | KM1 21 |
| Inicio vigilado, último tramo | KM1 22 | Retorno del contacto espejo | KSR1 S34 |
| Habilitación del mando | +24 V protegido | KSR1 13–14 y RT1 95–96 | Nodo de rearme y retención de KP1 |
| Rearme de KP1 | Nodo después de RT1 | S1.0b 73–74 y S4.2 23–24 | KP1 A1. A2 retorna a 0 V |
| Confirmación ordinaria | Auxiliar NO de KM1 | X3.5 | A2, DI5 según I-02 |

S1 requiere siete contactos, dos de ellos exclusivos de la posición 0. La designación 73–74 identifica el segundo en el proyecto y se coteja con el programa de levas elegido. S4 requiere dos bloques NO independientes. El PSR-MC40 usa **S34** para el inicio vigilado.

Un polo principal soldado puede impedir que un contacto espejo adecuado cierre. Si el contacto 21–22 queda abierto, KSR1 no recibe el pulso completo y no habilita el rearme. Con un único KM1, EDM detecta la condición para el siguiente rearme. La capacidad de retirar energía con KM1 soldado depende de la arquitectura de potencia. La selección de redundancia, el tratamiento de cortos entre canales y el PL requerido dependen de la evaluación de riesgos y de la validación del conjunto.

El simulador enseña el corte de S0, el bloqueo con EDM abierto y los dos pasos de rearme. El cableado muestra el conductor KM1:22 → KSR1:S34. La comprobación eléctrica de los dos canales S0 y del contacto espejo pertenece al banco físico. El esquema de tierra y la autoría quedan por completar en la carátula según los datos de la instalación y del equipo.

- [Phoenix Contact · PSR-MC40, secciones 13 y 17.2](https://media.digikey.com/pdf/Data%20Sheets/Phoenix%20Contact%20PDFs/PSR-MC40_Ds.pdf)
- [Schneider Electric · Identificación de contacto espejo en TeSys D](https://www.se.com/nl/en/faqs/FA142116/)
- [IEC 60204-1 · Equipo eléctrico de máquinas](https://webstore.iec.ch/en/publication/71256)
