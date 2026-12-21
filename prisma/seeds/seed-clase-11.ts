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
      videoUrl: 'https://youtube.com/shorts/TG8anv6sZzw?si=2e013rhXhTncI2Ue',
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
      videoUrl: 'https://youtube.com/shorts/TG8anv6sZzw?si=2e013rhXhTncI2Ue',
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

  const grammarItems = [
    { q: 'Complete with the correct auxiliary: "________ you work in an office?"', es: 'Completa con el auxiliar correcto: "¿Trabajas en una oficina?"', opts: ['Do', 'Does', 'Is', 'Are'], ans: 'Do', exp: 'Bloque 2 (You): Las preguntas en presente simple usan "Do".', spoken: 'Do you work in an office?' },
    { q: 'Complete with the correct auxiliary: "________ Maria work on Sunday?"', es: 'Completa con el auxiliar correcto: "¿María trabaja el domingo?"', opts: ['Does', 'Do', 'Is', 'Has'], ans: 'Does', exp: 'Bloque 3 (Maria/She): Las preguntas para 3ra persona usan "Does".', spoken: 'Does Maria work on Sunday?' },
    { q: 'Choose the correct negative form: "I ________ work at night."', es: 'Elige la forma negativa correcta: "Yo no trabajo en la noche"', opts: ["don't", "doesn't", 'not', 'am not work'], ans: "don't", exp: 'Bloque 1 (I): La negación en presente usa "don\'t".', spoken: "I don't work at night." },
    { q: 'Choose the correct negative form: "She ________ study on Saturday."', es: 'Elige la forma negativa correcta: "Ella no estudia el sábado"', opts: ["doesn't", "don't", 'not study', 'is not study'], ans: "doesn't", exp: 'Bloque 3 (She): La negación para 3ra persona usa "doesn\'t".', spoken: "She doesn't study on Saturday." },
    { q: 'What happens to the verb after DOES in a question? "Does she ________ in an office?"', es: '¿Qué le pasa al verbo tras DOES en una pregunta?: "¿Trabaja ella en una oficina?"', opts: ['work', 'works', 'working', 'worked'], ans: 'work', exp: 'Regla de Oro: Cuando se usa el auxiliar DOES, el verbo principal descansa en forma base.', spoken: 'Does she work in an office?' },
    { q: 'Identify DO as a main verb: "I ________ my homework every afternoon."', es: 'Identifica DO como verbo principal: "Hago mi tarea todas las tardes"', opts: ['do', 'does', 'make', 'am'], ans: 'do', exp: 'Como verbo principal, "do" significa hacer la tarea.', spoken: 'I do my homework every afternoon.' },
    { q: 'Complete the sentence: "We ________ not study at night."', es: 'Completa la oración: "Nosotros no estudiamos en la noche"', opts: ['do', 'does', 'are', 'is'], ans: 'do', exp: 'Sujeto "We" utiliza el auxiliar "do" para negar.', spoken: 'We do not study at night.' },
    { q: 'Identify the error: "She doesn\'t works here."', es: 'Identifica el error en: "She doesn\'t works here"', opts: ['"works" should be "work"', '"doesn\'t" should be "don\'t"', '"here" should be "there"', 'No error'], ans: '"works" should be "work"', exp: 'Tras "doesn\'t", el verbo no debe llevar -s.', spoken: "She doesn't work here." },
    { q: 'Choose the correct short answer: "Do you study English?" — "Yes, I ________."', es: 'Elige la respuesta corta correcta: "¿Estudias inglés?" — "Sí."', opts: ['do', 'does', 'am', 'study'], ans: 'do', exp: 'Respuesta corta afirmativa para "Do you...?": "Yes, I do."', spoken: 'Yes, I do.' },
    { q: 'Choose the correct short answer: "Does Luis live here?" — "No, he ________."', es: 'Elige la respuesta corta correcta: "¿Luis vive aquí?" — "No."', opts: ["doesn't", "don't", "isn't", 'not'], ans: "doesn't", exp: 'Respuesta corta negativa para "Does he...?": "No, he doesn\'t."', spoken: "No, he doesn't." }
  ];

  const readingItems = [
    { q: 'What does Alex do in the library every afternoon?', es: '¿Qué hace Alex en la biblioteca todas las tardes?', opts: ['he does his homework', 'he works in an office', 'he plays soccer', 'he drives a car'], ans: 'he does his homework', exp: 'Comprensión: Alex dice "I do my homework in the library".', spoken: 'Alex does his homework in the library every afternoon.' },
    { q: 'Where does Maria work according to the text?', es: '¿Dónde trabaja María según el texto?', opts: ['in an office', 'in a library', 'at a school', 'at home'], ans: 'in an office', exp: 'Comprensión: "Maria works in an office".', spoken: 'Maria works in an office.' },
    { q: 'Does Maria work on Sunday?', es: '¿Trabaja María el domingo?', opts: ['No, she does not work on Sunday', 'Yes, she works on Sunday', 'She works only on Sunday', "The text doesn't say"], ans: 'No, she does not work on Sunday', exp: 'Comprensión: "she does not work on Sunday".', spoken: 'Maria does not work on Sunday.' },
    { q: 'Does Luis study English with them?', es: '¿Estudia Luis inglés con ellos?', opts: ['Yes, he studies every day', "No, he doesn't study", 'He studies only on Sunday', 'He works in an office'], ans: 'Yes, he studies every day', exp: 'Comprensión: "Yes, he studies every day".', spoken: 'Yes, he studies English every day.' },
    { q: 'When do we NOT study according to the text?', es: '¿Cuándo NO estudiamos según el texto?', opts: ['at night', 'in the afternoon', 'every day', 'in the library'], ans: 'at night', exp: 'Comprensión: "We do not study at night".', spoken: 'We do not study at night.' },
    { q: 'Which auxiliary is used for Maria in "she does not work"?', es: '¿Qué auxiliar se usa para María en la negación?', opts: ['does', 'do', 'is', 'are'], ans: 'does', exp: 'Análisis gramatical: Maria (3ra persona) usa "does".', spoken: 'She does not work.' },
    { q: 'Why is "do" used in "Do you work in an office?"', es: '¿Por qué se usa "do" al principio de la pregunta?', opts: ['Because it is a question in Simple Present for "you"', 'Because "do" means work', 'Because "office" requires "do"', 'Because it is past tense'], ans: 'Because it is a question in Simple Present for "you"', exp: 'El auxiliar "Do" encabeza preguntas para sujeto "you".', spoken: 'Do you work in an office?' },
    { q: 'Why does "work" lose its -s in "she does not work"?', es: '¿Por qué "work" no lleva -s en "she does not work"?', opts: ['Because the auxiliary "does" already carries the 3rd person change', 'Before "work" is plural', 'Because it is Sunday', 'Because Alex is speaking'], ans: 'Because the auxiliary "does" already carries the 3rd person change', exp: 'El auxiliar DOES absorbe el cambio sintáctico.', spoken: 'She does not work on Sunday.' },
    { q: 'In "I do my homework", what function does "do" have?', es: 'En "I do my homework", ¿qué función tiene "do"?', opts: ['Main verb (hacer)', 'Auxiliary engine', 'Modal verb', 'Preposition'], ans: 'Main verb (hacer)', exp: 'En esta frase es el verbo principal que significa hacer.', spoken: 'I do my homework.' },
    { q: 'Where do Alex and his friends study?', es: '¿Dónde estudian Alex y sus amigos?', opts: ['in the library', 'in an office', 'at home', 'in a car'], ans: 'in the library', exp: 'Comprensión: "in the library every afternoon".', spoken: 'Alex and his friends study in the library.' }
  ];

  const listeningItems = grammarItems.map((item) => ({
    q: `Listen: "${item.spoken}"`, es: item.es, opts: item.opts, ans: item.ans, exp: `Audio: ${item.exp}`, spoken: item.spoken
  }));

  const writingItems = grammarItems.map((item) => ({
    q: `Translate: "${item.es}"`, es: item.es, opts: item.opts, ans: item.ans, exp: `Traducción: ${item.spoken}`, spoken: item.spoken
  }));

  const speakingItems = grammarItems.map((item) => ({
    q: `Repeat: "${item.spoken}"`, es: item.es, opts: item.opts, ans: item.ans, exp: `Práctica oral: ${item.exp}`, spoken: item.spoken
  }));

  const skillsMap = [
    { skill: Skill.GRAMMAR, list: grammarItems },
    { skill: Skill.READING, list: readingItems },
    { skill: Skill.LISTENING, list: listeningItems },
    { skill: Skill.WRITING, list: writingItems },
    { skill: Skill.SPEAKING, list: speakingItems }
  ];

  for (const { skill, list } of skillsMap) {
    for (let i = 0; i < list.length; i++) {
      const item = list[i];
      const n = i + 1;
      const id = `CLASE_11_${skill}_${String(n).padStart(2, '0')}`;
      const audioObj = { segments: [{ text: item.spoken, lang: 'en', voiceGender: 'female' }] };
      await prisma.exercise.create({
        data: {
          id, lessonId, skill, itemNumber: n, questionType: 'multiple_choice',
          questionText: item.q, translationSentence: item.es, optionsJson: item.opts,
          correctAnswer: item.ans, explanation: item.exp, points: 10, active: true,
          audioTTS: audioObj as any,
        },
      });
    }
  }
  console.log(`🎉 50 ejercicios creados para CLASE_11 (El Auxiliar DO) con audioTTS completo`);
}

main()
  .catch((e) => { console.error('❌ Error durante la siembra:', e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });
