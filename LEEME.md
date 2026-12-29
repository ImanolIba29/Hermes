# Hermes: publicar con Supabase y GitHub Pages
1. Crea un proyecto NUEVO en supabase.com.
2. SQL Editor: ejecuta `hermes.sql` una sola vez.
3. Authentication > Users > Add user (con "Auto Confirm User"): 10001@hermes.example a 10004@hermes.example.
4. SQL Editor: ejecuta `usuarios.sql`.
5. Authentication > Sign In / Providers: desactiva el registro de usuarios nuevos.
6. Pon la URL y la clave pública (anon / publishable) en `config.js`. Nunca la service_role.
7. Sube todo a GitHub y activa Settings > Pages (rama main, carpeta raíz).

Con `config.js` vacío funciona en modo demostración (abre index.html): los datos quedan solo en ese navegador.

## Primer uso (como Gerente)
Proveedor > cliente > Catálogos (precios) > arribo > morteado > tostado > orden > vender.

## Notas
- Arribos y procesos no se editan; se corrige con un ajuste de inventario.
- Cada pantalla carga hasta 1000 registros por tabla.
