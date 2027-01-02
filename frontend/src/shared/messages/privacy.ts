type PrivacySection = { title: string; paragraphs?: string[]; items?: string[] };

export const privacy = {
  title: 'Aviso de privacidad',
  updated: 'Última actualización: 1 de enero de 2027',
  contact: 'contacto@backlineapp.es',
  sections: [
    {
      title: 'Quién es el responsable',
      paragraphs: [
        'Jorge Cidre Fernández, como particular. Backline es un proyecto personal y gratuito, sin publicidad.',
        'Para cualquier cosa sobre tus datos, escribe a contacto@backlineapp.es.',
      ],
    },
    {
      title: 'Qué datos se guardan',
      items: [
        'Tu cuenta: nombre, correo electrónico y contraseña. La contraseña se guarda cifrada de forma que nadie puede leerla.',
        'Tu equipo: los datos que escribas de cada instrumento, como la marca, el modelo, el número de serie, dónde lo guardas, cuánto te costó, el número de factura y las notas.',
        'Tus fotos, con su nombre de archivo y su pie. Al subirlas se eliminan los datos ocultos, como la ubicación donde se hicieron.',
      ],
      paragraphs: [
        'Todo esto se conserva hasta que tú lo borres. Nada de lo que guardes caduca ni se borra solo.',
      ],
    },
    {
      title: 'Qué datos se usan por seguridad',
      items: [
        'Tu correo electrónico, antes de que exista la cuenta: si empiezas a crear una cuenta y no llegas a confirmarla con el enlace, el correo se guarda como máximo 24 horas y luego se borra solo.',
        'Tu dirección IP, que es el número con el que tu conexión sale a internet. Cuando te registras, entras, abres la demo o recuperas la contraseña, sirve para contar los intentos y frenar a quien abusa. Ese contador dura una hora como máximo, solo está en la memoria del servidor y nunca se guarda junto a tu cuenta.',
        'Avisos técnicos, como un intento de entrada fallido, con el correo oculto casi por completo. Los más antiguos se van borrando a medida que llegan otros nuevos.',
      ],
    },
    {
      title: 'Para qué se usan',
      items: [
        'Tu correo electrónico: también para enviarte el enlace con el que terminas de crear la cuenta, y para enviarte el enlace si pides recuperar la contraseña y avisarte cuando cambie.',
        'Tu cuenta, tu equipo y tus fotos: para darte el servicio que pides al registrarte.',
        'La dirección IP y los avisos técnicos: para proteger la web y a sus usuarios, que es un interés legítimo.',
      ],
      paragraphs: [
        'No se venden, no se usan para publicidad y no se toman decisiones automáticas con ellos. Sin nombre, correo y contraseña no se puede crear la cuenta; el resto es opcional.',
      ],
    },
    {
      title: 'Quién más interviene',
      items: [
        'Hetzner, que aloja la web y los datos en Finlandia.',
        'Backblaze, que guarda las copias de seguridad en la Unión Europea. Es una empresa de Estados Unidos y se acoge al Marco de Privacidad de Datos UE-EE. UU. y a las cláusulas contractuales tipo. Las copias se cifran antes de enviarse y Backblaze no tiene la clave.',
        'Mailjet, que envía los correos para crear la cuenta y recuperar la contraseña. Recibe tu dirección de correo y el contenido del mensaje, y guarda los datos en Alemania y Bélgica.',
        'IONOS, que gestiona el correo de contacto.',
      ],
    },
    {
      title: 'Cuánto tiempo se guardan',
      paragraphs: [
        'Tu cuenta, tu equipo y tus fotos, mientras tengas la cuenta. Lo que borres desaparece de la web en el momento y de las copias de seguridad en unos dos meses.',
      ],
    },
    {
      title: 'Tus derechos',
      paragraphs: [
        'Puedes pedir una copia de tus datos, corregirlos, borrarlos, llevártelos, limitar su uso u oponerte a él. Escribe a contacto@backlineapp.es desde el correo de tu cuenta y tendrás respuesta en un mes como máximo.',
        'Para borrar la cuenta entera, escribe a esa misma dirección.',
        'Si crees que no se han tratado bien, puedes reclamar ante la Agencia Española de Protección de Datos (aepd.es).',
      ],
    },
    {
      title: 'Cookies',
      paragraphs: [
        'Solo se usan las necesarias: dos para mantener tu sesión y una para recordar si prefieres el modo claro u oscuro. No hay cookies de análisis ni de publicidad.',
      ],
    },
    {
      title: 'Edad mínima',
      paragraphs: ['Para crear una cuenta debes tener al menos 14 años.'],
    },
  ] as PrivacySection[],
};
