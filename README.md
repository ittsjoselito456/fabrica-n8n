# Fábrica de agentes en n8n

n8n en Docker con un agente por departamento, un Director que reparte las preguntas y la IA de Google Gemini. Sin conexión a A3 ni LabWare LIMS.

## Arrancar

Con Docker Desktop en marcha, en esta carpeta:

    docker compose up -d

La primera vez tarda unos minutos. Para ver cómo va:

    docker compose logs -f

Abre http://localhost:5678 y crea la cuenta de propietario. **Hazlo nada más arrancar**: la primera persona que entra se queda como propietaria. Después activa la verificación en dos pasos en los ajustes de tu usuario.

## Poner la clave de Gemini

1. En n8n, abre Credentials > **Gemini Synkotech**.
2. Pega la clave en **API Key** y guarda. No cambies **Host**: es la salida controlada hacia Google.

No escribas la clave en archivos ni en chats. n8n la guarda cifrada.

## Uso

Abre **Panel de agentes.html** con doble clic: tiene un enlace a cada chat y formulario.

- **90 · Guardar información** y **91 · Importar Excel**: formularios para meter datos.
- **00 · Director**: pregunta y él elige el departamento.
- **Voz**: abre http://localhost:5678/voz/ con la sesión de n8n iniciada. El audio de tu pregunta va a Gemini para pasarlo a texto; la respuesta la lee la voz instalada en Windows.
- **01 a 15**: cada agente tiene también su propio chat.
- Los datos están en la tabla `fabrica_datos` (sección Data tables). Se crea con el primer uso.

La primera vez que uses un chat o formulario, n8n te pide permiso para usar tu cuenta: pulsa «Allow access».

## Cambiar o crear agentes

- **Cambiar**: abre el flujo, edita el nodo «Configuración del agente» y publica.
- **Crear**: duplica un flujo, cambia ese nodo y publica. Para que el Director lo conozca, añádelo en sus nodos «Decidir departamento», «Elegido» y «Respuesta», y en «Llamar al agente», que busca por el ID del flujo. Añádelo también a la lista de los formularios.

## Límites

- Cada respuesta usa como máximo 100 registros del departamento, elegidos por palabras en común con la pregunta entre los 1.000 más recientes. No sirve para sumar ni contar tablas grandes.
- La IA puede equivocarse. No la uses para decidir sobre calidad, regulatorio, dinero o personal sin revisión.
- Quien tenga cuenta en este n8n puede preguntar a todos los agentes: no hay permisos por departamento.

## Seguridad

- Solo se abre desde este equipo (127.0.0.1).
- n8n está en una red de Docker sin salida a internet ni a la red de la empresa. La única excepción es la API de Gemini, a través de `puerta`.
- Cada pregunta envía a Google el mensaje, los últimos mensajes de esa conversación y hasta 100 registros del departamento.
- Los nodos de comandos, SSH, Git y archivos están desactivados, igual que la API pública y los nodos de terceros.
- n8n cifra las credenciales, pero **no** los datos de la tabla. Activa BitLocker en el equipo.
- No guardes contraseñas, datos de pacientes ni información que no haga falta.

## Copias de seguridad

    docker compose stop n8n
    docker compose cp n8n:/home/node/.n8n ./copia-n8n
    docker compose start n8n

La copia contiene todos los datos y la clave de cifrado: guárdala cifrada y fuera de este equipo. **`docker compose down -v` borra todo.**

## Actualizar

Para cambiar el modelo, edita el nodo «Gemini» de cada flujo. Para actualizar n8n, haz una copia, cambia la versión de `n8n` en `docker-compose.yml` y ejecuta `docker compose up -d`. La versión fijada es la 2.50.19, con la que se probaron los flujos. Revisa los avisos de seguridad de n8n con regularidad.
