import { prisma } from '../../src/lib/prisma';
import { Skill } from '../../src/generated/prisma/client';


async function main() {
  console.log('🚀 Sembrando CLASE_10 — El Poder de CAN (Habilidades y Auxiliares Modales)');

  const lessonId = 'CLASE_10';

  await prisma.lesson.upsert({
    where: { id: lessonId },
    update: {
      level: 'A1',
      title: 'CLASE 10 TECLINGO: El Poder de CAN (Habilidades y Auxiliares Modales)',
      description: 'Aprende a expresar habilidades, posibilidades y peticiones utilizando el auxiliar modal CAN y su forma negativa CAN\'T en el nivel A1.',
      order: 10,
      isPublished: true,
      videoUrl: 'https://youtube.com/shorts/1GCh0CI5TOk?si=bvt8KsK4XEUalG7d',
      tituloVideo: 'El Poder de CAN (Habilidades y Auxiliares Modales)',
      temaPrincipal: 'El Auxiliar Modal CAN (Habilidades y Permisos)',
      tipoContenido: 'original',
      duracionMin: 15,
      semana: 0,
      sesion: 'A',
    },
    create: {
      id: lessonId,
      level: 'A1',
      title: 'CLASE 10 TECLINGO: El Poder de CAN (Habilidades y Auxiliares Modales)',
      description: 'Aprende a expresar habilidades, posibilidades y peticiones utilizando el auxiliar modal CAN y su forma negativa CAN\'T en el nivel A1.',
      order: 10,
      isPublished: true,
      videoUrl: 'https://youtube.com/shorts/1GCh0CI5TOk?si=bvt8KsK4XEUalG7d',
      tituloVideo: 'El Poder de CAN (Habilidades y Auxiliares Modales)',
      temaPrincipal: 'El Auxiliar Modal CAN (Habilidades y Permisos)',
      tipoContenido: 'original',
      duracionMin: 15,
      semana: 0,
      sesion: 'A',
    },
  });
  console.log('✅ Lección');

  const scriptEs = `¡Bienvenido a la Clase 10 de Teclingo! Hoy dominaremos el verbo modal CAN, que significa Poder o Saber hacer algo.

Este auxiliar es uno de los más sencillos y poderosos en inglés porque NO cambia con ninguna persona.

1. Regla de Oro de CAN (Sin Cambios en 3ra Persona):
A diferencia del Presente Simple donde agregábamos -S o cambiábamos a HAS, CAN se mantiene IGUAL para todos los pronombres (I, You, He, She, It, We, They).
- I can speak English: Yo puedo hablar inglés.
- She can drive a car: Ella puede manejar un carro. (¡Nunca digas 'She cans'!).
- They can swim: Ellos pueden nadar.

2. Negación (CANNOT / CAN'T):
Para decir que no puedes o no sabes hacer algo, agregamos NOT o usamos la contracción CAN'T.
- I cannot dance / I can't dance: Yo no puedo bailar.
- He can't speak French: Él no puede hablar francés.

3. Preguntas (Auxiliar al Inicio):
Para preguntar si alguien tiene la habilidad, movemos CAN al principio de la oración.
- Can you help me?: ¿Puedes ayudarme?
- Can she drive?: ¿Puede ella manejar?

Enfoque Global: El verbo que acompaña a CAN siempre va en su forma base (sin 'to', sin '-ing', sin '-s'). ¡Excelente trabajo!`;

  const scriptEn = `Welcome to Teclingo Class 10! Today we will master the modal verb CAN, which means To be able to or To know how to do something.

This auxiliary is one of the simplest and most powerful in English because it DOES NOT change with any person.

1. Golden Rule of CAN (No Third Person Changes):
Unlike Simple Present where we added -S or changed to HAS, CAN stays the SAME for all pronouns (I, You, He, She, It, We, They).
- I can speak English: Yo puedo hablar inglés.
- She can drive a car: Ella puede manejar un carro. (Never say 'She cans'!).
- They can swim: Ellos pueden nadar.

2. Negation (CANNOT / CAN'T):
To say you cannot or do not know how to do something, add NOT or use the contraction CAN'T.
- I cannot dance / I can't dance: Yo no puedo bailar.
- He can't speak French: Él no puede hablar francés.

3. Questions (Auxiliary First):
To ask if someone has an ability, move CAN to the beginning of the sentence.
- Can you help me?: ¿Puedes ayudarme?
- Can she drive?: ¿Puede ella manejar?

Global Focus: The verb following CAN is always in its base form (without 'to', without '-ing', without '-s'). Great job!`;

  await prisma.teacherScript.upsert({
    where: { lessonId },
    update: { title: 'Fundamento Académico y Guion del Tutor - Clase 10', content: scriptEs, contentEn: scriptEn, duration: 180 },
    create: { lessonId, title: 'Fundamento Académico y Guion del Tutor - Clase 10', content: scriptEs, contentEn: scriptEn, duration: 180 },
  });
  console.log('✅ TeacherScript');

  await prisma.textBase.deleteMany({ where: { lessonId } });
  await prisma.textBase.create({
    data: {
      lessonId,
      title: 'Texto Base de Apoyo - Clase 10 (El Poder de CAN)',
      content: 'Hello! I am Alex. I can speak English and I can use a computer. Maria can drive a car to the office. Luis can play soccer, but he cannot dance. We can study together in the library. Can you swim? Yes, we can swim very well.',
      translation: '¡Hola! Yo soy Alex. Puedo hablar inglés y puedo usar una computadora. María puede manejar un carro a la oficina. Luis puede jugar fútbol, pero no puede bailar. Podemos estudiar juntos en la biblioteca. ¿Puedes nadar? Sí, podemos nadar muy bien.',
      wordCount: 50,
      difficulty: 1,
      timeAudioSec: 30,
      vocabList: ['can', 'cannot', 'speak', 'use', 'drive', 'play', 'swim', 'dance', 'computer', 'car', 'office', 'library'],
      verbsList: ['am', 'can', 'speak', 'use', 'drive', 'play', 'dance', 'study', 'swim'],
      active: true,
    },
  });
  console.log('✅ TextBase');

  await prisma.vocabularyItem.deleteMany({ where: { lessonId } });
  const lib = [
    { term: 'can', translation: 'poder / saber (habilidad)', type: 'modal', ttsText: 'can' },
    { term: 'cannot', translation: 'no poder / no saber', type: 'modal', ttsText: 'cannot' },
    { term: "can't", translation: 'no poder (contracción)', type: 'modal', ttsText: "can't" },
    { term: 'speak', translation: 'hablar', type: 'verb', ttsText: 'speak' },
    { term: 'use', translation: 'usar / utilizar', type: 'verb', ttsText: 'use' },
    { term: 'drive', translation: 'manejar / conducir', type: 'verb', ttsText: 'drive' },
    { term: 'play', translation: 'jugar / tocar (instrumento)', type: 'verb', ttsText: 'play' },
    { term: 'swim', translation: 'nadar', type: 'verb', ttsText: 'swim' },
    { term: 'dance', translation: 'bailar', type: 'verb', ttsText: 'dance' },
    { term: 'computer', translation: 'computadora', type: 'noun', ttsText: 'computer' },
    { term: 'car', translation: 'carro / automóvil', type: 'noun', ttsText: 'car' },
    { term: 'office', translation: 'oficina', type: 'noun', ttsText: 'office' },
    { term: 'library', translation: 'biblioteca', type: 'noun', ttsText: 'library' },
    { term: 'soccer', translation: 'fútbol', type: 'noun', ttsText: 'soccer' },
  ];
  for (const item of lib) {
    await prisma.vocabularyItem.create({
      data: { lessonId, term: item.term, translation: item.translation, type: item.type, ttsText: item.ttsText, lang: 'en' },
    });
  }
  console.log(`✅ Librería: ${lib.length}`);

  const existingEx = await prisma.exercise.findMany({ where: { lessonId }, select: { id: true } });
  const exIds = existingEx.map(e => e.id);
  if (exIds.length > 0) {
    await prisma.submission.deleteMany({ where: { exerciseId: { in: exIds } } });
    await prisma.examQuestion.deleteMany({ where: { exerciseId: { in: exIds } } });
  }
  await prisma.exercise.deleteMany({ where: { lessonId } });

  const E = [
    { skill: Skill.GRAMMAR, n: 1, type: 'multiple_choice', q: 'Complete with the correct modal: "I ________ speak English very well."', es: 'Completa con el modal correcto: "Puedo hablar inglés muy bien"', opts: ['can', 'cans', 'am can', 'is can'], ans: 'can', exp: 'El modal CAN no cambia jamás con ninguna persona.', audioTTS: 'I can speak English very well.' },
    { skill: Skill.GRAMMAR, n: 2, type: 'multiple_choice', q: 'Complete with the correct modal: "She ________ drive a car to work."', es: 'Completa con el modal correcto: "Ella puede manejar un carro al trabajo"', opts: ['can', 'cans', 'is can', 'has can'], ans: 'can', exp: 'Regla de Oro: She usa CAN (nunca cans).', audioTTS: 'She can drive a car to work.' },
    { skill: Skill.GRAMMAR, n: 3, type: 'multiple_choice', q: 'Choose the correct negative form: "Luis ________ dance at the party."', es: 'Elige la forma negativa correcta: "Luis no puede bailar en la fiesta"', opts: ["can't", 'not can', 'no can', 'is not can'], ans: "can't", exp: 'La negación de CAN es CANNOT o CAN\'T.', audioTTS: "Luis can't dance at the party." },
    { skill: Skill.GRAMMAR, n: 4, type: 'multiple_choice', q: 'Choose the correct question format: "________ you swim in the pool?"', es: 'Elige el formato de pregunta correcto: "¿Puedes nadar en la alberca?"', opts: ['Can', 'Do can', 'Are can', 'Is can'], ans: 'Can', exp: 'Para preguntar, coloca CAN al inicio de la oración.', audioTTS: 'Can you swim in the pool?' },
    { skill: Skill.GRAMMAR, n: 5, type: 'multiple_choice', q: 'Identify the correct verb form after CAN: "We can ________ a computer."', es: 'Identifica la forma verbal correcta tras CAN: "Podemos usar una computadora"', opts: ['use', 'to use', 'using', 'uses'], ans: 'use', exp: 'Tras el modal CAN el verbo va en forma base sin "to".', audioTTS: 'We can use a computer.' },
    { skill: Skill.GRAMMAR, n: 6, type: 'multiple_choice', q: 'Complete with the negative form: "They ________ play soccer today."', es: 'Completa con la forma negativa: "Ellos no pueden jugar fútbol hoy"', opts: ['cannot', 'not can', "don't can", "doesn't can"], ans: 'cannot', exp: 'La forma negativa completa es CANNOT (una sola palabra).', audioTTS: 'They cannot play soccer today.' },
    { skill: Skill.GRAMMAR, n: 7, type: 'multiple_choice', q: 'Choose the correct sentence: "He can play the guitar."', es: 'Elige la oración correcta', opts: ['He can play the guitar.', 'He cans play the guitar.', 'He can plays the guitar.', 'He can to play the guitar.'], ans: 'He can play the guitar.', exp: 'CAN y el verbo principal permanecen en forma base.', audioTTS: 'He can play the guitar.' },
    { skill: Skill.GRAMMAR, n: 8, type: 'multiple_choice', q: 'Identify the error: "She can to drive a car."', es: 'Identifica el error en la oración: "She can to drive a car"', opts: ['"to" should be removed', '"can" should be "cans"', '"drive" should be "drives"', 'No error'], ans: '"to" should be removed', exp: 'Nunca se coloca "to" después del modal CAN.', audioTTS: 'She can drive a car.' },
    { skill: Skill.GRAMMAR, n: 9, type: 'multiple_choice', q: 'Complete the question: "________ Maria speak English?"', es: 'Completa la pregunta: "¿Puede María hablar inglés?"', opts: ['Can', 'Does can', 'Is can', 'Has can'], ans: 'Can', exp: 'CAN funciona como su propio auxiliar en preguntas.', audioTTS: 'Can Maria speak English?' },
    { skill: Skill.GRAMMAR, n: 10, type: 'multiple_choice', q: 'Choose the correct short answer: "Can you swim?" — "Yes, I ________."', es: 'Elige la respuesta corta correcta: "¿Puedes nadar?" — "Sí, puedo."', opts: ['can', 'do', 'am', 'can swim well'], ans: 'can', exp: 'Respuesta corta afirmativa: Yes, I can.', audioTTS: 'Yes, I can.' },
    { skill: Skill.READING, n: 1, type: 'multiple_choice', q: 'What two abilities does Alex mention in the text?', es: '¿Qué dos habilidades menciona Alex en el texto?', opts: ['speak English and use a computer', 'drive a car and swim', 'dance and play soccer', 'cook and study'], ans: 'speak English and use a computer', exp: 'Comprensión: Alex dice "I can speak English and I can use a computer".' },
    { skill: Skill.READING, n: 2, type: 'multiple_choice', q: 'Where can Maria drive her car?', es: '¿A dónde puede manejar María su carro?', opts: ['to the office', 'to the library', 'to the park', 'to the school'], ans: 'to the office', exp: 'Comprensión: "Maria can drive a car to the office".' },
    { skill: Skill.READING, n: 3, type: 'multiple_choice', q: 'What sport can Luis play according to the text?', es: '¿Qué deporte puede jugar Luis según el texto?', opts: ['soccer', 'basketball', 'tennis', 'baseball'], ans: 'soccer', exp: 'Comprensión: "Luis can play soccer".' },
    { skill: Skill.READING, n: 4, type: 'multiple_choice', q: 'What activity CANNOT Luis do?', es: '¿Qué actividad NO puede hacer Luis?', opts: ['dance', 'play soccer', 'use a computer', 'speak English'], ans: 'dance', exp: 'Comprensión: "but he cannot dance".' },
    { skill: Skill.READING, n: 5, type: 'multiple_choice', q: 'Where can we study together?', es: '¿Dónde podemos estudiar juntos?', opts: ['in the library', 'in the office', 'in the car', 'at home'], ans: 'in the library', exp: 'Comprensión: "We can study together in the library".' },
    { skill: Skill.READING, n: 6, type: 'multiple_choice', q: 'Can we swim very well according to the text?', es: '¿Podemos nadar muy bien según el texto?', opts: ['Yes, we can swim very well', 'No, we cannot swim', 'Only Alex can swim', 'Only Maria can swim'], ans: 'Yes, we can swim very well', exp: 'Comprensión: "Yes, we can swim very well".' },
    { skill: Skill.READING, n: 7, type: 'multiple_choice', q: 'Why is CAN used in "I can speak English"?', es: '¿Por qué se usa CAN en "I can speak English"?', opts: ['To express ability', 'To express past time', 'To indicate possession', 'To show location'], ans: 'To express ability', exp: 'CAN se utiliza para expresar habilidad.' },
    { skill: Skill.READING, n: 8, type: 'multiple_choice', q: 'Does Maria need an "s" on CAN ("Maria cans")?', es: '¿Necesita María una "s" en CAN ("Maria cans")?', opts: ['No, CAN never takes an "s"', 'Yes, because Maria is 3rd person', 'Yes, in questions', 'Yes, in present tense'], ans: 'No, CAN never takes an "s"', exp: 'CAN nunca lleva "s" en 3ra persona.' },
    { skill: Skill.READING, n: 9, type: 'multiple_choice', q: 'What is the full negative word for "can\'t" in the text?', es: '¿Cuál es la palabra negativa completa para "can\'t" en el texto?', opts: ['cannot', 'can not', 'not can', 'no can'], ans: 'cannot', exp: 'En el texto se usa "cannot".' },
    { skill: Skill.READING, n: 10, type: 'multiple_choice', q: 'How is the question "Can you swim?" structured?', es: '¿Cómo está estructurada la pregunta "Can you swim?"', opts: ['CAN + subject + base verb', 'Subject + CAN + verb', 'Verb + subject + CAN', 'DO + subject + CAN'], ans: 'CAN + subject + base verb', exp: 'Estructura interrogativa: CAN + Sujeto + Verbo Base.' },
    { skill: Skill.LISTENING, n: 1, type: 'multiple_choice', q: 'Which ability did Alex state in the audio?', es: '¿Qué habilidad afirmó Alex en el audio?', opts: ['speak English', 'drive a truck', 'cook dinner', 'play guitar'], ans: 'speak English', exp: 'Audio TTS: "I can speak English and I can use a computer."', audioTTS: 'I can speak English and I can use a computer.' },
    { skill: Skill.LISTENING, n: 2, type: 'multiple_choice', q: 'Where can Maria drive her car in the recording?', es: '¿A dónde puede manejar su carro María en la grabación?', opts: ['to the office', 'to the library', 'to the bank', 'to the park'], ans: 'to the office', exp: 'Audio TTS: "Maria can drive a car to the office."', audioTTS: 'Maria can drive a car to the office.' },
    { skill: Skill.LISTENING, n: 3, type: 'multiple_choice', q: 'What can Luis play according to the audio?', es: '¿Qué puede jugar Luis según el audio?', opts: ['soccer', 'tennis', 'piano', 'video games'], ans: 'soccer', exp: 'Audio TTS: "Luis can play soccer, but he cannot dance."', audioTTS: 'Luis can play soccer, but he cannot dance.' },
    { skill: Skill.LISTENING, n: 4, type: 'multiple_choice', q: 'What can Luis NOT do in the audio?', es: '¿Qué NO puede hacer Luis en el audio?', opts: ['dance', 'play soccer', 'swim', 'use a computer'], ans: 'dance', exp: 'Audio TTS: "Luis can play soccer, but he cannot dance."', audioTTS: 'Luis can play soccer, but he cannot dance.' },
    { skill: Skill.LISTENING, n: 5, type: 'multiple_choice', q: 'Where can we study together in the recording?', es: '¿Dónde podemos estudiar juntos en la grabación?', opts: ['in the library', 'in the office', 'at home', 'in class'], ans: 'in the library', exp: 'Audio TTS: "We can study together in the library."', audioTTS: 'We can study together in the library.' },
    { skill: Skill.LISTENING, n: 6, type: 'multiple_choice', q: 'What question was asked in the audio?', es: '¿Qué pregunta se hizo en el audio?', opts: ['Can you swim?', 'Can you drive?', 'Can you speak English?', 'Can you dance?'], ans: 'Can you swim?', exp: 'Audio TTS: "Can you swim?"', audioTTS: 'Can you swim?' },
    { skill: Skill.LISTENING, n: 7, type: 'multiple_choice', q: 'What response was given to "Can you swim?"', es: '¿Qué respuesta se dio a "¿Puedes nadar?"', opts: ['Yes, we can swim very well.', 'No, we cannot swim.', 'Yes, I can drive.', 'No, I cannot dance.'], ans: 'Yes, we can swim very well.', exp: 'Audio TTS: "Yes, we can swim very well."', audioTTS: 'Yes, we can swim very well.' },
    { skill: Skill.LISTENING, n: 8, type: 'multiple_choice', q: 'Which device can Alex use in the recording?', es: '¿Qué dispositivo puede usar Alex en la grabación?', opts: ['a computer', 'a phone', 'a television', 'a radio'], ans: 'a computer', exp: 'Audio TTS: "I can use a computer."', audioTTS: 'I can use a computer.' },
    { skill: Skill.LISTENING, n: 9, type: 'multiple_choice', q: 'Which negative contraction did you hear for ability?', es: '¿Qué palabra negativa escuchaste para no poder?', opts: ["can't", 'cannot', 'not can', 'no can'], ans: "can't", exp: 'Audio TTS: "He can\'t dance at the party."', audioTTS: "He can't dance at the party." },
    { skill: Skill.LISTENING, n: 10, type: 'multiple_choice', q: 'What request did you hear in the recording?', es: '¿Qué petición escuchaste en la grabación?', opts: ['Can you help me with my homework?', 'Can you open the door?', 'Can you drive the car?', 'Can you buy a book?'], ans: 'Can you help me with my homework?', exp: 'Audio TTS: "Can you help me with my homework?"', audioTTS: 'Can you help me with my homework?' },
    { skill: Skill.WRITING, n: 1, type: 'translation', q: 'Translate into English: "Puedo hablar inglés."', es: 'Traduce al inglés: "Puedo hablar inglés"', opts: ['I can speak English.', 'I cans speak English.', 'I am speak English.', 'I can to speak English.'], ans: 'I can speak English.', exp: 'Traducción exacta: "I can speak English."' },
    { skill: Skill.WRITING, n: 2, type: 'translation', q: 'Translate into English: "Ella puede manejar un carro."', es: 'Traduce al inglés: "Ella puede manejar un carro"', opts: ['She can drive a car.', 'She cans drive a car.', 'She is drive a car.', 'She can to drive a car.'], ans: 'She can drive a car.', exp: 'Traducción exacta: "She can drive a car."' },
    { skill: Skill.WRITING, n: 3, type: 'translation', q: 'Translate into English: "Luis no puede bailar."', es: 'Traduce al inglés: "Luis no puede bailar"', opts: ["Luis can't dance.", 'Luis no can dance.', 'Luis not can dance.', "Luis doesn't can dance."], ans: "Luis can't dance.", exp: 'Traducción exacta: "Luis can\'t dance."' },
    { skill: Skill.WRITING, n: 4, type: 'translation', q: 'Translate into English: "¿Puedes nadar en la alberca?"', es: 'Traduce al inglés: "¿Puedes nadar en la alberca?"', opts: ['Can you swim in the pool?', 'Do you can swim in the pool?', 'Are you swim in the pool?', 'Can you to swim in pool?'], ans: 'Can you swim in the pool?', exp: 'Traducción exacta: "Can you swim in the pool?"' },
    { skill: Skill.WRITING, n: 5, type: 'translation', q: 'Translate into English: "Podemos usar una computadora."', es: 'Traduce al inglés: "Podemos usar una computadora"', opts: ['We can use a computer.', 'We cans use a computer.', 'We are use a computer.', 'We can to use computer.'], ans: 'We can use a computer.', exp: 'Traducción exacta: "We can use a computer."' },
    { skill: Skill.WRITING, n: 6, type: 'translation', q: 'Translate into English: "Ellos no pueden jugar fútbol hoy."', es: 'Traduce al inglés: "Ellos no pueden jugar fútbol hoy"', opts: ['They cannot play soccer today.', 'They not can play soccer today.', "They don't can play soccer today.", "They can't playing soccer today."], ans: 'They cannot play soccer today.', exp: 'Traducción exacta: "They cannot play soccer today."' },
    { skill: Skill.WRITING, n: 7, type: 'translation', q: 'Translate into English: "Él puede tocar la guitarra."', es: 'Traduce al inglés: "Él puede tocar la guitarra"', opts: ['He can play the guitar.', 'He cans play the guitar.', 'He is play the guitar.', 'He can plays guitar.'], ans: 'He can play the guitar.', exp: 'Traducción exacta: "He can play the guitar."' },
    { skill: Skill.WRITING, n: 8, type: 'translation', q: 'Translate into English: "¿Puede María estudiar en la biblioteca?"', es: 'Traduce al inglés: "¿Puede María estudiar en la biblioteca?"', opts: ['Can Maria study in the library?', 'Does Maria can study in library?', 'Is Maria can study in library?', 'Can Maria to study in library?'], ans: 'Can Maria study in the library?', exp: 'Traducción exacta: "Can Maria study in the library?"' },
    { skill: Skill.WRITING, n: 9, type: 'translation', q: 'Translate into English: "Yo puedo ayudar a mi maestro."', es: 'Traduce al inglés: "Yo puedo ayudar a mi maestro"', opts: ['I can help my teacher.', 'I cans help my teacher.', 'I am help my teacher.', 'I can to help my teacher.'], ans: 'I can help my teacher.', exp: 'Traducción exacta: "I can help my teacher."' },
    { skill: Skill.WRITING, n: 10, type: 'translation', q: 'Translate into English: "Sí, podemos nadar muy bien."', es: 'Traduce al inglés: "Sí, podemos nadar muy bien"', opts: ['Yes, we can swim very well.', 'Yes, we do swim very well.', 'Yes, we are swim very well.', 'Yes, we can to swim very well.'], ans: 'Yes, we can swim very well.', exp: 'Traducción exacta: "Yes, we can swim very well."' },
    { skill: Skill.SPEAKING, n: 1, type: 'audio_repeat', q: 'Repeat clearly: "I can speak English."', es: 'Repite con claridad: "Puedo hablar inglés"', opts: ['I can speak English.', 'I cans speak English.', 'I am speak English.', 'I can to speak English.'], ans: 'I can speak English.', exp: 'Pronunciación: "can speak English" continuo.', audioTTS: 'I can speak English.' },
    { skill: Skill.SPEAKING, n: 2, type: 'audio_repeat', q: 'Repeat clearly: "She can drive a car."', es: 'Repite con claridad: "Ella puede manejar un carro"', opts: ['She can drive a car.', 'She cans drive a car.', 'She is drive a car.', 'She can to drive a car.'], ans: 'She can drive a car.', exp: 'Pronunciación: Enuncia con claridad "can drive a".', audioTTS: 'She can drive a car.' },
    { skill: Skill.SPEAKING, n: 3, type: 'audio_repeat', q: 'Repeat clearly: "Luis can\'t dance."', es: 'Repite con claridad: "Luis no puede bailar"', opts: ["Luis can't dance.", 'Luis no can dance.', 'Luis not can dance.', "Luis doesn't can dance."], ans: "Luis can't dance.", exp: 'Pronunciación: Enfatiza la "t" final en "can\'t".', audioTTS: "Luis can't dance." },
    { skill: Skill.SPEAKING, n: 4, type: 'audio_repeat', q: 'Repeat clearly: "Can you swim in the pool?"', es: 'Repite con claridad: "¿Puedes nadar en la alberca?"', opts: ['Can you swim in the pool?', 'Do you can swim in the pool?', 'Are you swim in the pool?', 'Can you to swim in pool?'], ans: 'Can you swim in the pool?', exp: 'Intonación interrogativa: "Can you swim...?".', audioTTS: 'Can you swim in the pool?' },
    { skill: Skill.SPEAKING, n: 5, type: 'audio_repeat', q: 'Read aloud: "We can use a computer in the office."', es: 'Lee en voz alta: "Podemos usar una computadora en la oficina"', opts: ['We can use a computer in the office.', 'We cans use a computer in office.', 'We are use computer in office.', 'We can to use computer in office.'], ans: 'We can use a computer in the office.', exp: 'Fluidez oral: "use a computer".', audioTTS: 'We can use a computer in the office.' },
    { skill: Skill.SPEAKING, n: 6, type: 'audio_repeat', q: 'Read aloud: "They cannot play soccer today."', es: 'Lee en voz alta: "Ellos no pueden jugar fútbol hoy"', opts: ['They cannot play soccer today.', 'They not can play soccer today.', "They don't can play soccer today.", "They can't playing soccer today."], ans: 'They cannot play soccer today.', exp: 'Pronunciación: Enuncia claramente "cannot".', audioTTS: 'They cannot play soccer today.' },
    { skill: Skill.SPEAKING, n: 7, type: 'audio_repeat', q: 'Read aloud: "He can play the guitar very well."', es: 'Lee en voz alta: "Él puede tocar la guitarra muy bien"', opts: ['He can play the guitar very well.', 'He cans play the guitar very well.', 'He is play the guitar very well.', 'He can plays guitar very well.'], ans: 'He can play the guitar very well.', exp: 'Fluidez oral: Ritmo continuo en "play the guitar".', audioTTS: 'He can play the guitar very well.' },
    { skill: Skill.SPEAKING, n: 8, type: 'audio_repeat', q: 'Read aloud: "We can study together in the library."', es: 'Lee en voz alta: "Podemos estudiar juntos en la biblioteca"', opts: ['We can study together in the library.', 'We cans study together in library.', 'We are study together in library.', 'We can to study together in library.'], ans: 'We can study together in the library.', exp: 'Pronunciación: "study together".', audioTTS: 'We can study together in the library.' },
    { skill: Skill.SPEAKING, n: 9, type: 'audio_repeat', q: 'Answer in English: "Can Maria speak English?" (Yes)', es: 'Responde en inglés: "Sí, ella puede hablar inglés"', opts: ['Yes, she can speak English.', 'Yes, she cans speak English.', 'Yes, she is speak English.', 'Yes, she can to speak English.'], ans: 'Yes, she can speak English.', exp: 'Respuesta oral afirmativa con CAN.', audioTTS: 'Yes, she can speak English.' },
    { skill: Skill.SPEAKING, n: 10, type: 'audio_repeat', q: 'Read aloud: "Yes, we can swim very well."', es: 'Lee en voz alta: "Sí, podemos nadar muy bien"', opts: ['Yes, we can swim very well.', 'Yes, we do swim very well.', 'Yes, we are swim very well.', 'Yes, we can to swim very well.'], ans: 'Yes, we can swim very well.', exp: 'Fluidez oral: "we can swim".', audioTTS: 'Yes, we can swim very well.' },
  ];

  for (const ex of E) {
    const id = `CLASE_10_${ex.skill}_${String(ex.n).padStart(2, '0')}`;
    const audioTTS = ex.audioTTS ? { segments: [{ text: ex.audioTTS, lang: 'en', voiceGender: 'female' }] } : null;
    await prisma.exercise.create({
      data: { id, lessonId, skill: ex.skill, itemNumber: ex.n, questionType: ex.type, questionText: ex.q, translationSentence: ex.es, optionsJson: ex.opts, correctAnswer: ex.ans, explanation: ex.exp, points: 10, active: true, audioTTS: audioTTS as any },
    });
  }
  console.log(`🎉 50 ejercicios creados con audioTTS completo para CLASE_10`);
}

main()
  .catch((e) => { console.error('❌ Error durante la siembra:', e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });
