import { prisma } from '../../src/lib/prisma';
import { Skill } from '../../src/generated/prisma/client';

async function main() {
  console.log('🚀 Sembrando CLASE_11 — El Auxiliar DO (Verbo de Acción y Motor)');

  const lessonId = 'CLASE_11';

  await prisma.lesson.upsert({
    where: { id: lessonId },
    update: {
      level: 'A1',
      title: 'CLASE 11 TECLINGO: El Auxiliar DO (Verbo de Acción y Motor)',
      description: 'Aprende la doble personalidad del verbo DO como acción (hacer) y como motor auxiliar (DO/DOES) para negar y preguntar en Presente Simple en el nivel A1.',
      order: 11,
      isPublished: true,
      videoUrl: 'https://youtube.com/shorts/TG8anv6sZzw?si=yCc7pa8488x9ttX-',
      tituloVideo: 'El Auxiliar DO (Verbo de Acción y Motor)',
      temaPrincipal: 'El Auxiliar DO y DOES (Preguntas, Negaciones y Doble Función)',
      tipoContenido: 'original',
      duracionMin: 15,
      semana: 0,
      sesion: 'A',
    },
    create: {
      id: lessonId,
      level: 'A1',
      title: 'CLASE 11 TECLINGO: El Auxiliar DO (Verbo de Acción y Motor)',
      description: 'Aprende la doble personalidad del verbo DO como acción (hacer) y como motor auxiliar (DO/DOES) para negar y preguntar en Presente Simple en el nivel A1.',
      order: 11,
      isPublished: true,
      videoUrl: 'https://youtube.com/shorts/TG8anv6sZzw?si=yCc7pa8488x9ttX-',
      tituloVideo: 'El Auxiliar DO (Verbo de Acción y Motor)',
      temaPrincipal: 'El Auxiliar DO y DOES (Preguntas, Negaciones y Doble Función)',
      tipoContenido: 'original',
      duracionMin: 15,
      semana: 0,
      sesion: 'A',
    },
  });
  console.log('✅ Lección');

  const scriptEs = `¡Bienvenido a la Clase 11 de Teclingo! Hoy dominaremos el motor del Presente Simple: la palabra DO.

Paso 1: La Doble Personalidad de DO
En inglés, DO tiene dos trabajos muy importantes:
1. Como Verbo Principal: Significa 'Hacer' (ej. I do my homework - Yo hago mi tarea).
2. Como Auxiliar (Motor Gramatical): No tiene traducción al español. Funciona como un motor que nos ayuda a negar y a hacer preguntas en Presente Simple.

Paso 2: Distribución por Bloques (DO vs. DOES)
- Bloque 1 y Plurales (I, You, We, They): Usan el motor DO.
  - Negación: I do not work / I don't work.
  - Pregunta: Do you work?
- Bloque 3 (He, She, It): Usan el motor DOES.
  - Negación: She does not work / She doesn't work.
  - Pregunta: Does she work?

Paso 3: La Regla de Oro del Motor DOES
¡Presta mucha atención! Cuando el motor DOES aparece en una negación o pregunta para la tercera persona, el verbo principal descansa y pierde su letra -S final.
- Afirmativo: She works.
- Negativo: She doesn't work. (¡El verbo 'work' vuelve a su forma base sin -s!).
- Pregunta: Does she work? (¡El motor DOES ya lleva el cambio!).

Enfoque Global: DO/DOES son las herramientas indispensables para transformar afirmaciones rutinarias en preguntas y negaciones precisas. ¡Excelente trabajo!`;

  const scriptEn = `Welcome to Teclingo Class 11! Today we will master the engine of the Simple Present: the word DO.

Step 1: The Dual Personality of DO
In English, DO has two very important jobs:
1. As a Main Verb: It means 'To do' or 'To make' (e.g., I do my homework - Yo hago mi tarea).
2. As an Auxiliary (Grammar Engine): It has no Spanish translation. It works as an engine that helps us negate and ask questions in Simple Present.

Step 2: Distribution by Subject Blocks (DO vs. DOES)
- Block 1 and Plurals (I, You, We, They): Use the engine DO.
  - Negation: I do not work / I don't work.
  - Question: Do you work?
- Block 3 (He, She, It): Use the engine DOES.
  - Negation: She does not work / She doesn't work.
  - Question: Does she work?

Step 3: The Golden Rule of the DOES Engine
Pay close attention! When the engine DOES appears in a negative sentence or question for third person, the main verb rests and loses its final -S letter.
- Affirmative: She works.
- Negative: She doesn't work. (The verb 'work' returns to base form without -s!).
- Question: Does she work? (The engine DOES already carries the change!).

Global Focus: DO/DOES are essential tools for turning daily routine statements into accurate questions and negations. Great job!`;

  await prisma.teacherScript.upsert({
    where: { lessonId },
    update: { title: 'Fundamento Académico y Guion del Tutor - Clase 11', content: scriptEs, contentEn: scriptEn, duration: 180 },
    create: { lessonId, title: 'Fundamento Académico y Guion del Tutor - Clase 11', content: scriptEs, contentEn: scriptEn, duration: 180 },
  });
  console.log('✅ TeacherScript');

  await prisma.textBase.deleteMany({ where: { lessonId } });
  await prisma.textBase.create({
    data: {
      lessonId,
      title: 'Texto Base de Apoyo - Clase 11 (El Auxiliar DO y DOES)',
      content: 'Hello! I am Alex. I do my homework in the library every afternoon. Do you work in an office? Maria works in an office, but she does not work on Sunday. Does Luis study English with us? Yes, he studies every day. We do not study at night.',
      translation: '¡Hola! Yo soy Alex. Hago mi tarea en la biblioteca todas las tardes. ¿Trabajas en una oficina? María trabaja en una oficina, pero ella no trabaja el domingo. ¿Luis estudia inglés con nosotros? Sí, él estudia todos los días. Nosotros no estudiamos en la noche.',
      wordCount: 51,
      difficulty: 1,
      timeAudioSec: 32,
      vocabList: ['do', 'does', "don't", "doesn't", 'work', 'study', 'homework', 'office', 'teacher', 'student', 'library', 'class', 'computer', 'book'],
      verbsList: ['am', 'do', 'work', 'works', 'study', 'studies'],
      active: true,
    },
  });
  console.log('✅ TextBase');

  await prisma.vocabularyItem.deleteMany({ where: { lessonId } });
  const lib = [
    { term: 'do', translation: 'hacer (verbo) / auxiliar (I, You, We, They)', type: 'verb', ttsText: 'do' },
    { term: 'does', translation: 'hace (verbo) / auxiliar (He, She, It)', type: 'verb', ttsText: 'does' },
    { term: "don't", translation: 'no (contracción do not)', type: 'auxiliary', ttsText: "don't" },
    { term: "doesn't", translation: 'no (contracción does not)', type: 'auxiliary', ttsText: "doesn't" },
    { term: 'work', translation: 'trabajar / trabajo', type: 'verb', ttsText: 'work' },
    { term: 'study', translation: 'estudiar', type: 'verb', ttsText: 'study' },
    { term: 'homework', translation: 'tarea escolar', type: 'noun', ttsText: 'homework' },
    { term: 'office', translation: 'oficina', type: 'noun', ttsText: 'office' },
    { term: 'teacher', translation: 'maestro / profesora', type: 'noun', ttsText: 'teacher' },
    { term: 'student', translation: 'estudiante', type: 'noun', ttsText: 'student' },
    { term: 'library', translation: 'biblioteca', type: 'noun', ttsText: 'library' },
    { term: 'class', translation: 'clase', type: 'noun', ttsText: 'class' },
    { term: 'computer', translation: 'computadora', type: 'noun', ttsText: 'computer' },
    { term: 'book', translation: 'libro', type: 'noun', ttsText: 'book' },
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
    { skill: Skill.GRAMMAR, n: 1, type: 'multiple_choice', q: 'Complete with the correct auxiliary: "________ you work in an office?"', es: 'Completa con el auxiliar correcto: "¿Trabajas en una oficina?"', opts: ['Do', 'Does', 'Is', 'Are'], ans: 'Do', exp: 'Bloque 2 (You): Las preguntas en presente simple usan "Do".', audioTTS: 'Do you work in an office?' },
    { skill: Skill.GRAMMAR, n: 2, type: 'multiple_choice', q: 'Complete with the correct auxiliary: "________ Maria work on Sunday?"', es: 'Completa con el auxiliar correcto: "¿María trabaja el domingo?"', opts: ['Does', 'Do', 'Is', 'Has'], ans: 'Does', exp: 'Bloque 3 (Maria/She): Las preguntas para 3ra persona usan "Does".', audioTTS: 'Does Maria work on Sunday?' },
    { skill: Skill.GRAMMAR, n: 3, type: 'multiple_choice', q: 'Choose the correct negative form: "I ________ work at night."', es: 'Elige la forma negativa correcta: "Yo no trabajo en la noche"', opts: ["don't", "doesn't", 'not', 'am not work'], ans: "don't", exp: 'Bloque 1 (I): La negación en presente usa "don\'t".', audioTTS: "I don't work at night." },
    { skill: Skill.GRAMMAR, n: 4, type: 'multiple_choice', q: 'Choose the correct negative form: "She ________ study on Saturday."', es: 'Elige la forma negativa correcta: "Ella no estudia el sábado"', opts: ["doesn't", "don't", 'not study', 'is not study'], ans: "doesn't", exp: 'Bloque 3 (She): La negación para 3ra persona usa "doesn\'t".', audioTTS: "She doesn't study on Saturday." },
    { skill: Skill.GRAMMAR, n: 5, type: 'multiple_choice', q: 'What happens to the verb after DOES in a question? "Does she ________ in an office?"', es: '¿Qué le pasa al verbo tras DOES en una pregunta?: "¿Trabaja ella en una oficina?"', opts: ['work', 'works', 'working', 'worked'], ans: 'work', exp: 'Regla de Oro: Cuando se usa el auxiliar DOES, el verbo principal descansa en forma base.', audioTTS: 'Does she work in an office?' },
    { skill: Skill.GRAMMAR, n: 6, type: 'multiple_choice', q: 'Identify DO as a main verb: "I ________ my homework every afternoon."', es: 'Identifica DO como verbo principal: "Hago mi tarea todas las tardes"', opts: ['do', 'does', 'make', 'am'], ans: 'do', exp: 'Como verbo principal, "do" significa hacer la tarea.', audioTTS: 'I do my homework every afternoon.' },
    { skill: Skill.GRAMMAR, n: 7, type: 'multiple_choice', q: 'Complete the sentence: "We ________ not study at night."', es: 'Completa la oración: "Nosotros no estudiamos en la noche"', opts: ['do', 'does', 'are', 'is'], ans: 'do', exp: 'Sujeto "We" utiliza el auxiliar "do" para negar.', audioTTS: 'We do not study at night.' },
    { skill: Skill.GRAMMAR, n: 8, type: 'multiple_choice', q: 'Identify the error: "She doesn\'t works here."', es: 'Identifica el error en: "She doesn\'t works here"', opts: ['"works" should be "work"', '"doesn\'t" should be "don\'t"', '"here" should be "there"', 'No error'], ans: '"works" should be "work"', exp: 'Tras "doesn\'t", el verbo no debe llevar -s.', audioTTS: "She doesn't work here." },
    { skill: Skill.GRAMMAR, n: 9, type: 'multiple_choice', q: 'Choose the correct short answer: "Do you study English?" — "Yes, I ________."', es: 'Elige la respuesta corta correcta: "¿Estudias inglés?" — "Sí."', opts: ['do', 'does', 'am', 'study'], ans: 'do', exp: 'Respuesta corta afirmativa para "Do you...?": "Yes, I do."', audioTTS: 'Yes, I do.' },
    { skill: Skill.GRAMMAR, n: 10, type: 'multiple_choice', q: 'Choose the correct short answer: "Does Luis live here?" — "No, he ________."', es: 'Elige la respuesta corta correcta: "¿Luis vive aquí?" — "No."', opts: ["doesn't", "don't", "isn't", 'not'], ans: "doesn't", exp: 'Respuesta corta negativa para "Does he...?": "No, he doesn\'t."', audioTTS: "No, he doesn't." },
    { skill: Skill.READING, n: 1, type: 'multiple_choice', q: 'What does Alex do in the library every afternoon?', es: '¿Qué hace Alex en la biblioteca todas las tardes?', opts: ['he does his homework', 'he works in an office', 'he plays soccer', 'he drives a car'], ans: 'he does his homework', exp: 'Comprensión: Alex dice "I do my homework in the library".' },
    { skill: Skill.READING, n: 2, type: 'multiple_choice', q: 'Where does Maria work according to the text?', es: '¿Dónde trabaja María según el texto?', opts: ['in an office', 'in a library', 'at a school', 'at home'], ans: 'in an office', exp: 'Comprensión: "Maria works in an office".' },
    { skill: Skill.READING, n: 3, type: 'multiple_choice', q: 'Does Maria work on Sunday?', es: '¿Trabaja María el domingo?', opts: ['No, she does not work on Sunday', 'Yes, she works on Sunday', 'She works only on Sunday', "The text doesn't say"], ans: 'No, she does not work on Sunday', exp: 'Comprensión: "she does not work on Sunday".' },
    { skill: Skill.READING, n: 4, type: 'multiple_choice', q: 'Does Luis study English with them?', es: '¿Estudia Luis inglés con ellos?', opts: ['Yes, he studies every day', "No, he doesn't study", 'He studies only on Sunday', 'He works in an office'], ans: 'Yes, he studies every day', exp: 'Comprensión: "Yes, he studies every day".' },
    { skill: Skill.READING, n: 5, type: 'multiple_choice', q: 'When do we NOT study according to the text?', es: '¿Cuándo NO estudiamos según el texto?', opts: ['at night', 'in the afternoon', 'every day', 'in the library'], ans: 'at night', exp: 'Comprensión: "We do not study at night".' },
    { skill: Skill.READING, n: 6, type: 'multiple_choice', q: 'Which auxiliary is used for Maria in "she does not work"?', es: '¿Qué auxiliar se usa para María en la negación?', opts: ['does', 'do', 'is', 'are'], ans: 'does', exp: 'Análisis gramatical: Maria (3ra persona) usa "does".' },
    { skill: Skill.READING, n: 7, type: 'multiple_choice', q: 'Why is "do" used in "Do you work in an office?"', es: '¿Por qué se usa "do" al principio de la pregunta?', opts: ['Because it is a question in Simple Present for "you"', 'Because "do" means work', 'Because "office" requires "do"', 'Because it is past tense'], ans: 'Because it is a question in Simple Present for "you"', exp: 'El auxiliar "Do" encabeza preguntas para sujeto "you".' },
    { skill: Skill.READING, n: 8, type: 'multiple_choice', q: 'Why does "work" lose its -s in "she does not work"?', es: '¿Por qué "work" no lleva -s en "she does not work"?', opts: ['Because the auxiliary "does" already carries the 3rd person change', 'Because "work" is plural', 'Because it is Sunday', 'Because Alex is speaking'], ans: 'Because the auxiliary "does" already carries the 3rd person change', exp: 'El auxiliar DOES absorbe el cambio sintáctico.' },
    { skill: Skill.READING, n: 9, type: 'multiple_choice', q: 'In "I do my homework", what function does "do" have?', es: 'En "I do my homework", ¿qué función tiene "do"?', opts: ['Main verb (hacer)', 'Auxiliary engine', 'Modal verb', 'Preposition'], ans: 'Main verb (hacer)', exp: 'En esta frase es el verbo principal que significa hacer.' },
    { skill: Skill.READING, n: 10, type: 'multiple_choice', q: 'Where do Alex and his friends study?', es: '¿Dónde estudian Alex y sus amigos?', opts: ['in the library', 'in an office', 'at home', 'in a car'], ans: 'in the library', exp: 'Comprensión: "in the library every afternoon".' },
    { skill: Skill.LISTENING, n: 1, type: 'multiple_choice', q: 'What does Alex state he does in the audio?', es: '¿Qué afirma Alex que hace en el audio?', opts: ['he does his homework in the library', 'he works on Sunday', 'he drives a car', 'he swims in the pool'], ans: 'he does his homework in the library', exp: 'Audio TTS: "I do my homework in the library every afternoon."', audioTTS: 'I do my homework in the library every afternoon.' },
    { skill: Skill.LISTENING, n: 2, type: 'multiple_choice', q: 'Which question was asked about working in the audio?', es: '¿Qué pregunta sobre trabajar se escuchó en el audio?', opts: ['Do you work in an office?', 'Does Maria study English?', 'Do you have a book?', 'Does he drive a car?'], ans: 'Do you work in an office?', exp: 'Audio TTS: "Do you work in an office?"', audioTTS: 'Do you work in an office?' },
    { skill: Skill.LISTENING, n: 3, type: 'multiple_choice', q: 'What day does Maria NOT work in the recording?', es: '¿Qué día NO trabaja María en la grabación?', opts: ['on Sunday', 'on Saturday', 'on Monday', 'every day'], ans: 'on Sunday', exp: 'Audio TTS: "Maria works in an office, but she does not work on Sunday."', audioTTS: 'Maria works in an office, but she does not work on Sunday.' },
    { skill: Skill.LISTENING, n: 4, type: 'multiple_choice', q: 'What question was asked about Luis in the audio?', es: '¿Qué pregunta sobre Luis se escuchó en el audio?', opts: ['Does Luis study English with us?', 'Does Luis work in an office?', 'Do Luis play soccer?', 'Is Luis a teacher?'], ans: 'Does Luis study English with us?', exp: 'Audio TTS: "Does Luis study English with us?"', audioTTS: 'Does Luis study English with us?' },
    { skill: Skill.LISTENING, n: 5, type: 'multiple_choice', q: 'How frequently does Luis study according to the audio?', es: '¿Con qué frecuencia estudia Luis según el audio?', opts: ['every day', 'on Sunday', 'at night', 'in the morning'], ans: 'every day', exp: 'Audio TTS: "Yes, he studies every day."', audioTTS: 'Yes, he studies every day.' },
    { skill: Skill.LISTENING, n: 6, type: 'multiple_choice', q: 'When do we NOT study in the audio recording?', es: '¿Cuándo NO estudiamos según el audio?', opts: ['at night', 'in the afternoon', 'every day', 'on Monday'], ans: 'at night', exp: 'Audio TTS: "We do not study at night."', audioTTS: 'We do not study at night.' },
    { skill: Skill.LISTENING, n: 7, type: 'multiple_choice', q: 'Which negative sentence did you hear in the audio?', es: '¿Qué oración negativa escuchaste en el audio?', opts: ["I don't work on Sunday.", "She doesn't swim.", "They don't have a car.", "He isn't here."], ans: "I don't work on Sunday.", exp: 'Audio TTS: "I don\'t work on Sunday."', audioTTS: "I don't work on Sunday." },
    { skill: Skill.LISTENING, n: 8, type: 'multiple_choice', q: 'Which question format did you hear in the recording?', es: '¿Qué formato de pregunta escuchaste en la grabación?', opts: ['Does she study in the library?', 'Do she study in the library?', 'Is she study in the library?', 'Has she study in the library?'], ans: 'Does she study in the library?', exp: 'Audio TTS: "Does she study in the library?"', audioTTS: 'Does she study in the library?' },
    { skill: Skill.LISTENING, n: 9, type: 'multiple_choice', q: 'Which short answer was spoken in the audio?', es: '¿Qué respuesta corta se dijo en el audio?', opts: ['Yes, I do.', 'Yes, I am.', 'No, I am not.', 'Yes, I can.'], ans: 'Yes, I do.', exp: 'Audio TTS: "Yes, I do."', audioTTS: 'Yes, I do.' },
    { skill: Skill.LISTENING, n: 10, type: 'multiple_choice', q: 'Which short answer was spoken for 3rd person in the audio?', es: '¿Qué respuesta corta de 3ra persona se escuchó?', opts: ["No, she doesn't.", "No, she don't.", "No, she isn't.", "No, she hasn't."], ans: "No, she doesn't.", exp: 'Audio TTS: "No, she doesn\'t."', audioTTS: "No, she doesn't." },
    { skill: Skill.WRITING, n: 1, type: 'translation', q: 'Translate into English: "Hago mi tarea todas las tardes."', es: 'Traduce al inglés: "Hago mi tarea todas las tardes"', opts: ['I do my homework every afternoon.', 'I make my homework every afternoon.', 'I am my homework every afternoon.', 'I does my homework every afternoon.'], ans: 'I do my homework every afternoon.', exp: 'Traducción exacta: "I do my homework every afternoon."' },
    { skill: Skill.WRITING, n: 2, type: 'translation', q: 'Translate into English: "¿Trabajas en una oficina?"', es: 'Traduce al inglés: "¿Trabajas en una oficina?"', opts: ['Do you work in an office?', 'Does you work in an office?', 'Are you work in an office?', 'Do you works in an office?'], ans: 'Do you work in an office?', exp: 'Traducción exacta: "Do you work in an office?"' },
    { skill: Skill.WRITING, n: 3, type: 'translation', q: 'Translate into English: "Ella no trabaja el domingo."', es: 'Traduce al inglés: "Ella no trabaja el domingo"', opts: ['She does not work on Sunday.', 'She do not work on Sunday.', 'She is not work on Sunday.', "She doesn't works on Sunday."], ans: 'She does not work on Sunday.', exp: 'Traducción exacta: "She does not work on Sunday."' },
    { skill: Skill.WRITING, n: 4, type: 'translation', q: 'Translate into English: "¿Luis estudia inglés con nosotros?"', es: 'Traduce al inglés: "¿Luis estudia inglés con nosotros?"', opts: ['Does Luis study English with us?', 'Do Luis study English with us?', 'Is Luis study English with us?', 'Does Luis studies English with us?'], ans: 'Does Luis study English with us?', exp: 'Traducción exacta: "Does Luis study English with us?"' },
    { skill: Skill.WRITING, n: 5, type: 'translation', q: 'Translate into English: "Nosotros no estudiamos en la noche."', es: 'Traduce al inglés: "Nosotros no estudiamos en la noche"', opts: ['We do not study at night.', 'We does not study at night.', 'We are not study at night.', "We don't studies at night."], ans: 'We do not study at night.', exp: 'Traducción exacta: "We do not study at night."' },
    { skill: Skill.WRITING, n: 6, type: 'translation', q: 'Translate into English: "Yo no trabajo el domingo."', es: 'Traduce al inglés: "Yo no trabajo el domingo"', opts: ["I don't work on Sunday.", "I doesn't work on Sunday.", 'I am not work on Sunday.', 'I not work on Sunday.'], ans: "I don't work on Sunday.", exp: 'Traducción exacta: "I don\'t work on Sunday."' },
    { skill: Skill.WRITING, n: 7, type: 'translation', q: 'Translate into English: "¿Ella estudia en la biblioteca?"', es: 'Traduce al inglés: "¿Ella estudia en la biblioteca?"', opts: ['Does she study in the library?', 'Do she study in the library?', 'Is she study in the library?', 'Does she studies in library?'], ans: 'Does she study in the library?', exp: 'Traducción exacta: "Does she study in the library?"' },
    { skill: Skill.WRITING, n: 8, type: 'translation', q: 'Translate into English: "Sí, yo lo hago."', es: 'Traduce al inglés: "Sí, yo lo hago (Respuesta corta)"', opts: ['Yes, I do.', 'Yes, I am.', 'Yes, I make.', 'Yes, I does.'], ans: 'Yes, I do.', exp: 'Traducción exacta: "Yes, I do."' },
    { skill: Skill.WRITING, n: 9, type: 'translation', q: 'Translate into English: "No, ella no lo hace."', es: 'Traduce al inglés: "No, ella no lo hace (Respuesta corta)"', opts: ["No, she doesn't.", "No, she don't.", "No, she isn't.", 'No, she not.'], ans: "No, she doesn't.", exp: 'Traducción exacta: "No, she doesn\'t."' },
    { skill: Skill.WRITING, n: 10, type: 'translation', q: 'Translate into English: "María trabaja en una oficina."', es: 'Traduce al inglés: "María trabaja en una oficina"', opts: ['Maria works in an office.', 'Maria work in an office.', 'Maria does work in an office.', 'Maria is work in office.'], ans: 'Maria works in an office.', exp: 'Traducción exacta: "Maria works in an office."' },
    { skill: Skill.SPEAKING, n: 1, type: 'audio_repeat', q: 'Repeat clearly: "I do my homework in the library."', es: 'Repite con claridad: "Hago mi tarea en la biblioteca"', opts: ['I do my homework in the library.', 'I make my homework in the library.', 'I am my homework in library.', 'I does my homework in library.'], ans: 'I do my homework in the library.', exp: 'Pronunciación: "do my homework" continuo.', audioTTS: 'I do my homework in the library.' },
    { skill: Skill.SPEAKING, n: 2, type: 'audio_repeat', q: 'Repeat clearly: "Do you work in an office?"', es: 'Repite con claridad: "¿Trabajas en una oficina?"', opts: ['Do you work in an office?', 'Does you work in an office?', 'Are you work in an office?', 'Do you works in office?'], ans: 'Do you work in an office?', exp: 'Intonación interrogativa: "Do you work...?"', audioTTS: 'Do you work in an office?' },
    { skill: Skill.SPEAKING, n: 3, type: 'audio_repeat', q: 'Repeat clearly: "She does not work on Sunday."', es: 'Repite con claridad: "Ella no trabaja el domingo"', opts: ['She does not work on Sunday.', 'She do not work on Sunday.', 'She is not work on Sunday.', "She doesn't works on Sunday."], ans: 'She does not work on Sunday.', exp: 'Pronunciación: Enuncia claramente "does not work".', audioTTS: 'She does not work on Sunday.' },
    { skill: Skill.SPEAKING, n: 4, type: 'audio_repeat', q: 'Repeat clearly: "Does Luis study English with us?"', es: 'Repite con claridad: "¿Luis estudia inglés con nosotros?"', opts: ['Does Luis study English with us?', 'Do Luis study English with us?', 'Is Luis study English with us?', 'Does Luis studies English with us?'], ans: 'Does Luis study English with us?', exp: 'Intonación: "Does Luis study...?"', audioTTS: 'Does Luis study English with us?' },
    { skill: Skill.SPEAKING, n: 5, type: 'audio_repeat', q: 'Read aloud: "We do not study at night."', es: 'Lee en voz alta: "Nosotros no estudiamos en la noche"', opts: ['We do not study at night.', 'We does not study at night.', 'We are not study at night.', "We don't studies at night."], ans: 'We do not study at night.', exp: 'Fluidez oral: Ritmo continuo "do not study at night".', audioTTS: 'We do not study at night.' },
    { skill: Skill.SPEAKING, n: 6, type: 'audio_repeat', q: 'Read aloud: "I don\'t work on Sunday."', es: 'Lee en voz alta: "Yo no trabajo el domingo"', opts: ["I don't work on Sunday.", "I doesn't work on Sunday.", 'I am not work on Sunday.', 'I not work on Sunday.'], ans: "I don't work on Sunday.", exp: 'Pronunciación: Enuncia con claridad "don\'t work".', audioTTS: "I don't work on Sunday." },
    { skill: Skill.SPEAKING, n: 7, type: 'audio_repeat', q: 'Read aloud: "Does she study in the library?"', es: 'Lee en voz alta: "¿Estudia ella en la biblioteca?"', opts: ['Does she study in the library?', 'Do she study in the library?', 'Is she study in the library?', 'Does she studies in library?'], ans: 'Does she study in the library?', exp: 'Fluidez oral: "Does she study...".', audioTTS: 'Does she study in the library?' },
    { skill: Skill.SPEAKING, n: 8, type: 'audio_repeat', q: 'Read aloud: "Yes, I do."', es: 'Lee en voz alta: "Sí, yo lo hago"', opts: ['Yes, I do.', 'Yes, I am.', 'Yes, I make.', 'Yes, I does.'], ans: 'Yes, I do.', exp: 'Pronunciación natural: "Yes, I do."', audioTTS: 'Yes, I do.' },
    { skill: Skill.SPEAKING, n: 9, type: 'audio_repeat', q: 'Answer in English: "Does Maria work on Sunday?" (No)', es: 'Responde en inglés: "No, ella no lo hace"', opts: ["No, she doesn't.", "No, she don't.", "No, she isn't.", 'No, she not.'], ans: "No, she doesn't.", exp: 'Respuesta oral corta negativa para 3ra persona.', audioTTS: "No, she doesn't." },
    { skill: Skill.SPEAKING, n: 10, type: 'audio_repeat', q: 'Read aloud: "Maria works in an office."', es: 'Lee en voz alta: "María trabaja en una oficina"', opts: ['Maria works in an office.', 'Maria work in an office.', 'Maria does work in an office.', 'Maria is work in office.'], ans: 'Maria works in an office.', exp: 'Fluidez oral: Pronuncia la "s" final en "works".', audioTTS: 'Maria works in an office.' },
  ];

  for (const ex of E) {
    const id = `CLASE_11_${ex.skill}_${String(ex.n).padStart(2, '0')}`;
    const audioTTS = ex.audioTTS ? { segments: [{ text: ex.audioTTS, lang: 'en', voiceGender: 'female' }] } : null;
    await prisma.exercise.create({
      data: { id, lessonId, skill: ex.skill, itemNumber: ex.n, questionType: ex.type, questionText: ex.q, translationSentence: ex.es, optionsJson: ex.opts, correctAnswer: ex.ans, explanation: ex.exp, points: 10, active: true, audioTTS: audioTTS as any },
    });
  }
  console.log(`🎉 50 ejercicios creados con audioTTS completo para CLASE_11`);
}

main()
  .catch((e) => { console.error('❌ Error durante la siembra:', e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });
