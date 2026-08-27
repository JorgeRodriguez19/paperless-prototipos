/* Copia los prototipos desde las carpetas de trabajo hacia public/.
   Uso: npm run sync

   LA FUENTE DE VERDAD son los index.html de las carpetas de trabajo:
       ..\Sello Recibido\prototipo\index.html
       ..\Vale de Entrada\prototipo\index.html
   Este script sólo los copia. Si se edita un prototipo, hay que correr `npm run sync`
   y volver a commitear, o el sitio publicado se queda con la versión vieja.

   Sólo hace falta en la máquina de desarrollo: lo que se despliega es el contenido
   ya copiado de public/, que sí va commiteado. */
const fs = require('fs');
const path = require('path');

const RAIZ = __dirname;
const APPS = [
  { origen: path.join(RAIZ, '..', 'Sello Recibido', 'prototipo'), destino: 'sello-de-recibido' },
  { origen: path.join(RAIZ, '..', 'Vale de Entrada', 'prototipo'), destino: 'vale-de-entrada' }
];

let copiados = 0, errores = 0;

for (const app of APPS) {
  const destino = path.join(RAIZ, 'public', app.destino);

  if (!fs.existsSync(app.origen)) {
    console.error(`  ERROR  no existe la carpeta de origen: ${app.origen}`);
    errores++;
    continue;
  }

  fs.mkdirSync(path.join(destino, 'img'), { recursive: true });

  // el prototipo
  fs.copyFileSync(path.join(app.origen, 'index.html'), path.join(destino, 'index.html'));
  console.log(`  ok  ${app.destino}/index.html`);
  copiados++;

  // sus imágenes
  const dirImg = path.join(app.origen, 'img');
  if (fs.existsSync(dirImg)) {
    for (const f of fs.readdirSync(dirImg)) {
      fs.copyFileSync(path.join(dirImg, f), path.join(destino, 'img', f));
      console.log(`  ok  ${app.destino}/img/${f}`);
      copiados++;
    }
  }
}

console.log(`\n${copiados} archivos copiados${errores ? `, ${errores} errores` : ''}.`);
if (errores) process.exit(1);
console.log('Recuerda: git add -A && git commit && git push  para que Railway lo publique.');
