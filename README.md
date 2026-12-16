# Agenda 2027

App de agenda compartida entre dos personas, de diciembre de 2026 a diciembre de 2027: vistas de semana, mes y año, todas las notas que quieran por día (cada una con su color, hora y persona) planes sin fecha, notas libres y finanzas (cuánto hay, cuánto apartar de cada pago y cuánto queda libre). Las festividades están en `fechas.js`.
Se instala desde el navegador (botón de cuenta, arriba a la derecha) y abre sin internet.
Para probarla sin tocar los datos reales, agrega `?prueba` a la dirección.
GitHub aloja la página; Firebase (plan gratuito) guarda los datos y los sincroniza.

## 1. Preparar Firebase

1. Entra a https://console.firebase.google.com y crea un proyecto. No necesitas Analytics.
2. Abre **Authentication**, actívalo y, en los métodos de acceso, habilita **Google**.
3. Abre **Firestore Database** y crea una base de datos en **modo de producción**.
4. En la pestaña **Reglas** de Firestore, reemplaza todo por esto. Pon los dos correos de Google en minúsculas y publica:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /dias/{dia} {
      allow read, write: if request.auth != null
        && request.auth.token.email_verified == true
        && request.auth.token.email in [
          'TU_CORREO@gmail.com',
          'CORREO_DE_LA_OTRA_PERSONA@gmail.com'
        ];
    }
  }
}
```

Escribe los correos solo en Firebase, no en este archivo: el repositorio es público.

5. En la **configuración del proyecto**, registra una app **web** (`</>`). Copia `apiKey`, `authDomain`, `projectId` y `appId` en `config.js`.
   Esos cuatro datos no son secretos; quien protege la agenda son las reglas del paso 4.

## 2. Publicar en GitHub

1. En https://github.com/new crea un repositorio **público** llamado `agenda-2027`.
2. Elige **uploading an existing file**, arrastra todos los archivos de esta carpeta y confirma con **Commit changes**.
3. Ve a **Settings → Pages**, elige **Deploy from a branch**, rama `main`, carpeta `/ (root)`, y guarda.
4. En unos minutos la agenda estará en `https://TU_USUARIO.github.io/agenda-2027/`.

## 3. Autorizar la dirección

En Firebase, **Authentication → Settings → Authorized domains**, agrega `TU_USUARIO.github.io`.
Sin este paso, el botón de Google muestra `auth/unauthorized-domain`.

## 4. Compartir

Manda el enlace a la otra persona. Cada quien entra con su cuenta de Google y los dos pueden leer y editar.
Cualquiera puede abrir la página, pero solo esos dos correos pueden ver o cambiar los datos.

Para comprobarlo, abran la agenda los dos y cambien el color de un día: debe aparecer en la otra pantalla en segundos.
