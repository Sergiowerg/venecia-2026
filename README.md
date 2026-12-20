# Venezia a due

App de viaje para dos (app Android nativa + web instalable) para Venecia, 23–26 de diciembre de 2026.

- **Hoy**: cuenta atrás, próximo plan, tiempo del día y qué ponerse.
- **Plan**: horario día a día que mezcla el plan y las reservas, con “ahora” en vivo.
- **Mapa**: mercadillos navideños, pista de hielo, luces, visitas, cafés, compras e islas. Mantén pulsado para marcar el apartamento.
- **Cartera**: todas las reservas como billetes, con código copiable.
- **Tiempo y mareas**: previsión por días, humedad, viento, marea (acqua alta) y recomendaciones de ropa.
- **Traductor**: frases por situaciones con voz italiana, dictado y traducción libre.
- **Murano · Torcello · Burano**: guía para el 24 con ruta e imprescindibles.
- **Maletas**: lista de cada uno y compartida, con maleta animada que se llena.

Acceso privado con **nombre + PIN**, máximo **2 personas**. Los datos se sincronizan en tiempo real entre los dos móviles (Firebase) y funcionan sin conexión. Todos los iconos son vectoriales ([Lucide](https://lucide.dev), licencia ISC); la app no usa emojis.

## Qué NO hay en este repositorio

Ni claves, ni nombres completos, ni códigos de reserva, ni nº de billetes:

- La configuración de Firebase va en `.env.local` (ignorado por git) y como **secrets de GitHub Actions**.
- Los códigos de reserva se importan desde la app (Ajustes → *Importar archivo*) con un JSON que se guarda **fuera del repo** (`private/` está en `.gitignore`).

## App Android (Android Studio)

El proyecto nativo está en [`android/`](android) (Capacitor 8). Requisitos: Android Studio (trae Java y el SDK) y Node 22.

```bash
npm install
npm run apk            # compila la web, sincroniza y genera android/app/build/outputs/apk/debug/app-debug.apk
npm run android:open   # abre el proyecto en Android Studio (botón Run para instalar en el móvil por USB)
```

Para instalar el APK en el móvil: pásalo al teléfono y ábrelo (Android pedirá permitir “instalar apps de origen desconocido”).
Cada vez que se sube a `main`, GitHub Actions también genera el APK (pestaña *Actions* → último run → artefacto `venezia-a-due-apk`).

Otros scripts: `npm run android:sync` (copiar cambios web a Android) y `npm run android:assets` (regenerar icono y pantalla de arranque desde `public/icon.svg`).

## Firebase (base de datos y acceso)

- **Auth** con email/contraseña: cada perfil es una cuenta interna; la contraseña se deriva del PIN. Firebase bloquea temporalmente tras muchos intentos fallidos.
- **Firestore**: `meta/members` (máximo 2 perfiles, solo nombre y color) e `items/*` (plan, reservas, maletas…).
- Reglas en [`firebase/firestore.rules`](firebase/firestore.rules): solo los 2 miembros leen y escriben; nadie puede añadirse como tercero.

Desplegar reglas y proveedores (con la CLI de Firebase y sesión iniciada):

```bash
firebase deploy --only firestore,auth
```

## Web (GitHub Pages)

Mismo código, desplegado en cada push. La URL es `https://<usuario>.github.io/<repo>/` y se puede instalar desde Chrome (⋮ → Instalar app).
Secrets necesarios en GitHub: `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_APP_ID`.
Sin ellos, la app funciona en **modo local** (datos solo en ese móvil).

## Desarrollo

```bash
npm install
cp .env.example .env.local   # rellena la configuración web de Firebase
npm run dev
```

## Fuentes de datos

- Tiempo: [Open-Meteo](https://open-meteo.com) · Marea estimada: Open-Meteo Marine (referencia oficial: Centro Maree del Comune di Venezia).
- Mapa: © colaboradores de [OpenStreetMap](https://www.openstreetmap.org/copyright).
- Traducción libre: MyMemory.
- Navidad 2026: programa del Comune di Venezia y guías locales (confirmad fechas en veneziaunica.it).
