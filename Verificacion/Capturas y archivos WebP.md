# Imágenes WebP y capturas del simulador

Los 31 WebP de componentes están en `Imagenes/catalogo` y los 5 WebP de láminas para captura están en `Imagenes/planos`. Los dos archivos JavaScript guardan nombres y URLs relativas. Pasaron de 1.153.658 bytes en conjunto a 1.523 bytes. El navegador descarga los archivos de imagen por separado y puede almacenarlos en caché.

## Cómo guardar capturas

- **HTTP local.** Abrí `Abrir simulador.cmd`. Requiere Python y abre el proyecto en el navegador mediante una dirección 127.0.0.1. Usá **Guardar captura**, **Guardar cableado** o **Guardar PNG con estados**. El servidor se ejecuta en la computadora, incluso sin Internet.
- **HTML directo.** Abrí `01 - Diseno funcional.html` en Chrome o Edge. La primera vez que pulses un botón de exportación que usa imágenes, elegí la carpeta **Imagenes** completa en el selector. El navegador puede pedir que confirmes el acceso a esa carpeta. El simulador lee los WebP seleccionados y los reutiliza durante esa pestaña. Si la cerrás o recargás, volvé a elegir la carpeta al exportar.

## Por qué el canvas necesita el acceso

Un navegador puede mostrar una foto local y, a la vez, bloquear la lectura de sus píxeles. Los navegadores modernos suelen tratar las páginas `file:///` como orígenes opacos. Una foto con URL local puede tener un origen distinto al del documento. Cuando se dibuja en el canvas, la superficie pierde la condición de origen limpio y `toDataURL()` lanza un error de seguridad, habitualmente **Tainted canvas may not be exported**. Esa condición también pasa a otro canvas si se copia el primero. Borrar el dibujo con `clearRect` no restaura el origen limpio.

Las imágenes incrustadas como `data:image/webp;base64,…` permitían dibujar los bytes que el documento ya tenía, evitando cargar los archivos WebP desde URLs `file` independientes. Base64 agrega aproximadamente un tercio al tamaño de los bytes y obliga a procesar todas las imágenes como parte del JavaScript.

Con HTTP local, el HTML y las imágenes se sirven desde el mismo origen. En el modo de archivo, el selector concede acceso a los archivos elegidos. El código crea URLs `blob:` desde los objetos `File` en la misma página, reinicializa el canvas y lo vuelve a dibujar con esas imágenes. Ambos modos conservan la seguridad del navegador.

## Extraer desde una copia de los JavaScript originales

El extractor usa solo módulos incluidos con Node.js. Pasale la carpeta con los dos archivos originales en base64 y la carpeta `Imagenes` de destino.

```powershell
node .\Verificacion\extraer-webp.cjs "C:\ruta\JS-originales" ".\Imagenes"
```

El extractor valida los WebP y conserva un archivo existente si coincide byte por byte. Si el archivo existente pertenece a una revisión distinta, elegí una carpeta de destino aparte.

- [MDN · Imágenes de otros orígenes y lectura de Canvas](https://developer.mozilla.org/en-US/docs/Web/HTML/How_to/CORS_enabled_image)
- [MDN · Política del mismo origen y archivos locales](https://developer.mozilla.org/en-US/docs/Web/Security/Same-origin_policy)
