# 🛶 Venezia a due

App de viaje para dos (PWA instalable en Android) para Venecia, 23–26 de diciembre de 2026.

- **Hoy**: cuenta atrás, próximo plan, tiempo del día y qué ponerse.
- **Plan**: horario día a día que mezcla el plan y las reservas, con “ahora” en vivo.
- **Mapa**: mercadillos navideños, pista de hielo, luces, visitas, cafés, compras e islas. Mantén pulsado para marcar el apartamento.
- **Cartera**: todas las reservas como billetes, con código copiable.
- **Tiempo y mareas**: previsión por días, humedad, viento, marea (acqua alta) y recomendaciones de ropa.
- **Traductor**: frases por situaciones con voz italiana, dictado y traducción libre.
- **Murano · Torcello · Burano**: guía para el 24 con ruta e imprescindibles.
- **Maletas**: lista de cada uno y compartida, con maleta animada que se llena.

Acceso privado con **nombre + PIN**, máximo **2 personas**. Los datos se sincronizan entre los dos móviles y funcionan sin conexión.

## 🔒 Qué NO hay en este repositorio

Ni claves, ni nombres completos, ni códigos de reserva, ni nº de billetes. Esos datos:

- Las claves de Supabase van como **secrets de GitHub Actions**.
- Los códigos de reserva se importan desde la app (Ajustes → *Importar archivo*) con un JSON que se guarda **fuera del repo** (`private/` está en `.gitignore`) y viven solo en vuestra base de datos.

## Puesta en marcha (una vez)

1. **Supabase** (gratis): crea un proyecto → *SQL Editor* → pega y ejecuta [`supabase/schema.sql`](supabase/schema.sql).
2. En Supabase → *Project Settings → API keys*: copia la **Project URL** y la clave **publishable / anon**.
3. En GitHub → *Settings → Secrets and variables → Actions* → crea:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. En GitHub → *Settings → Pages* → *Source*: **GitHub Actions**.
5. Re-ejecuta el workflow *Desplegar en GitHub Pages* (pestaña *Actions*). La app queda en `https://<usuario>.github.io/<repo>/`.
6. Abre esa URL en **Chrome de Android** → ⋮ → **Instalar app**.
7. Cada uno crea su perfil con su PIN (el tercero ya no puede registrarse).
8. Uno de los dos importa el JSON privado de reservas (Ajustes → Importar archivo).

Sin los secrets, la app funciona igual en **modo local** (datos solo en ese móvil).

### Seguridad de la base de datos

- Tablas con RLS activado y sin políticas: la clave pública no puede leerlas.
- Todo pasa por funciones `app_*` que exigen un token de sesión.
- PIN con bcrypt; 5 fallos seguidos bloquean ese usuario 15 min.

## Desarrollo

```bash
npm install
cp .env.example .env   # opcional: tus claves de Supabase
npm run dev
npm run build
```

## Fuentes de datos

- Tiempo: [Open-Meteo](https://open-meteo.com) · Marea estimada: Open-Meteo Marine (referencia oficial: Centro Maree del Comune di Venezia).
- Mapa: © colaboradores de [OpenStreetMap](https://www.openstreetmap.org/copyright).
- Traducción libre: MyMemory.
- Navidad 2026: programa del Comune di Venezia y guías locales (confirmad fechas en veneziaunica.it).
