import { prisma } from '../../src/lib/prisma';
import { Skill } from '../../src/generated/prisma/client';

async function main() {
  console.log('🚀 Sembrando CLASE_12 — El Presente Continuo (Acciones Momentáneas y el Verbo -ING)');

  const lessonId = 'CLASE_12';

  // ═══════ 1. LECCIÓN ═══════
  await prisma.lesson.upsert({
    where: { id: lessonId },
    update: {
      level: 'A1',
      title: 'CLASE 12 TECLINGO: El Presente Continuo (Acciones Momentáneas y el Verbo -ING)',
      description: 'Aprende a expresar acciones que están sucediendo en este preciso momento utilizando la fórmula Sujeto + Verbo TO BE + Verbo con terminación -ING en el nivel A1.',
      order: 12,
      isPublished: true,
      videoUrl: 'https://youtube.com/shorts/fqDHphNvIlo?si=yz2WP3eU2Lki9u37',
      tituloVideo: 'El Presente Continuo (Acciones Momentáneas y el Verbo -ING)',
      temaPrincipal: 'El Presente Continuo (Sujeto + TO BE + Verbo -ING)',
      tipoContenido: 'original',
      duracionMin: 15,
      semana: 0,
      sesion: 'A',
    },
    create: {
      id: lessonId,
      level: 'A1',
      title: 'CLASE 12 TECLINGO: El Presente Continuo (Acciones Momentáneas y el Verbo -ING)',
      description: 'Aprende a expresar acciones que están sucediendo en este preciso momento utilizando la fórmula Sujeto + Verbo TO BE + Verbo con terminación -ING en el nivel A1.',
      order: 12,
      isPublished: true,
      videoUrl: 'https://youtube.com/shorts/fqDHphNvIlo?si=yz2WP3eU2Lki9u37',
      tituloVideo: 'El Presente Continuo (Acciones Momentáneas y el Verbo -ING)',
      temaPrincipal: 'El Presente Continuo (Sujeto + TO BE + Verbo -ING)',
      tipoContenido: 'original',
      duracionMin: 15,
      semana: 0,
      sesion: 'A',
    },
  });
  console.log('✅ Lección');

  // ═══════ 2. TEACHER SCRIPT BILINGÜE ═══════
  const scriptEs = `¡Bienvenido a la Clase 12 de Teclingo! Hoy dominaremos el Presente Continuo, el tiempo verbal que usamos para hablar de lo que está sucediendo en este preciso momento (¡AHORA MISMO!).

Fórmula Maestra del Presente Continuo:
SUJETO + VERBO TO BE (am / is / are) + VERBO CON -ING

1. Estructura por Bloques de Sujeto:
- Bloque 1 (I): I am working (Yo estoy trabajando).
- Bloque 3 (He, She, It): She is reading a book (Ella está leyendo un libro) / He is studying (Él está estudiando).
- Bloque Plural (You, We, They): We are learning English (Estamos aprendiendo inglés) / They are playing soccer (Ellos están jugando fútbol).

2. Regla de la Terminación -ING (Gerundio):
El -ING equivale a la terminación -ando o -endo en español.
- work -> working (trabajando)
- read -> reading (leyendo)
- study -> studying (estudiando)
- play -> playing (jugando)

3. Diferencia Crucial: Presente Simple vs. Presente Continuo:
- Presente Simple (Rutina): I work every day (Yo trabajo todos los días).
- Presente Continuo (Acción en progreso AHORA): I am working right now (Yo estoy trabajando justo ahora).

Enfoque Global: Recuerda que el Presente Continuo SIEMPRE requiere dos piezas inseparables: el verbo TO BE y el verbo principal terminado en -ING. ¡Excelente trabajo!`;

  const scriptEn = `Welcome to Teclingo Class 12! Today we will master the Present Continuous, the tense we use to talk about what is happening right at this moment (RIGHT NOW!).

Master Formula of Present Continuous:
SUBJECT + VERB TO BE (am / is / are) + VERB WITH -ING

1. Structure by Subject Blocks:
- Block 1 (I): I am working.
- Block 3 (He, She, It): She is reading a book / He is studying.
- Plural Block (You, We, They): We are learning English / They are playing soccer.

2. Rule of the -ING Ending (Gerund):
The -ING ending is equivalent to -ando or -endo in Spanish.
- work -> working
- read -> reading
- study -> studying
- play -> playing

3. Crucial Difference: Simple Present vs. Present Continuous:
- Simple Present (Routine): I work every day.
- Present Continuous (Action in progress NOW): I am working right now.

Global Focus: Remember that Present Continuous ALWAYS requires both pieces: the verb TO BE and the main verb ending in -ING. Great job!`;

  await prisma.teacherScript.upsert({
    where: { lessonId },
    update: {
      title: 'Fundamento Académico y Guion del Tutor - Clase 12',
      content: scriptEs,
      contentEn: scriptEn,
      duration: 180,
    },
    create: {
      lessonId,
      title: 'Fundamento Académico y Guion del Tutor - Clase 12',
      content: scriptEs,
      contentEn: scriptEn,
      duration: 180,
    },
  });
  console.log('✅ TeacherScript');

  // ═══════ 3. TEXTBASE ═══════
  await prisma.textBase.deleteMany({ where: { lessonId } });
  await prisma.textBase.create({
    data: {
      lessonId,
      title: 'Texto Base de Apoyo - Clase 12 (El Presente Continuo y el Verbo -ING)',
      content: 'Hello! I am Alex. Right now, I am studying English in my room. Maria is working in the office today. She is reading an important email. Luis and Carlos are playing soccer in the park. We are learning new verbs together. Are you listening to the teacher? Yes, I am listening carefully.',
      translation: '¡Hola! Yo soy Alex. En este momento, estoy estudiando inglés en mi cuarto. María está trabajando en la oficina hoy. Ella está leyendo un correo electrónico importante. Luis y Carlos están jugando fútbol en el parque. Estamos aprendiendo nuevos verbos juntos. ¿Estás escuchando al profesor? Sí, estoy escuchando atentamente.',
      wordCount: 52,
      difficulty: 1,
      timeAudioSec: 32,
      vocabList: ['now', 'right now', 'today', 'working', 'studying', 'reading', 'playing', 'listening', 'learning', 'eating', 'writing', 'room', 'park', 'email'],
      verbsList: ['am', 'is', 'are', 'studying', 'working', 'reading', 'playing', 'learning', 'listening'],
      active: true,
    },
  });
  console.log('✅ TextBase');

  // ═══════ 4. LIBRERÍA DE VOCABULARIO ═══════
  await prisma.vocabularyItem.deleteMany({ where: { lessonId } });
  const lib = [
    { term: 'now', translation: 'ahora / en este momento', type: 'adverb', ttsText: 'now' },
    { term: 'right now', translation: 'justo ahora / ahora mismo', type: 'phrase', ttsText: 'right now' },
    { term: 'today', translation: 'hoy', type: 'adverb', ttsText: 'today' },
    { term: 'working', translation: 'trabajando', type: 'verb', ttsText: 'working' },
    { term: 'studying', translation: 'estudiando', type: 'verb', ttsText: 'studying' },
    { term: 'reading', translation: 'leyendo', type: 'verb', ttsText: 'reading' },
    { term: 'playing', translation: 'jugando / tocando', type: 'verb', ttsText: 'playing' },
    { term: 'listening', translation: 'escuchando', type: 'verb', ttsText: 'listening' },
    { term: 'learning', translation: 'aprendiendo', type: 'verb', ttsText: 'learning' },
    { term: 'eating', translation: 'comiendo', type: 'verb', ttsText: 'eating' },
    { term: 'writing', translation: 'escribiendo', type: 'verb', ttsText: 'writing' },
    { term: 'room', translation: 'cuarto / habitación', type: 'noun', ttsText: 'room' },
    { term: 'park', translation: 'parque', type: 'noun', ttsText: 'park' },
    { term: 'email', translation: 'correo electrónico', type: 'noun', ttsText: 'email' },
  ];

  for (const item of lib) {
    await prisma.vocabularyItem.create({
      data: {
        lessonId,
        term: item.term,
        translation: item.translation,
        type: item.type,
        ttsText: item.ttsText,
        lang: 'en',
      },
    });
  }
  console.log(`✅ Librería: ${lib.length}`);

  // ═══════ 5. EJERCICIOS (50 con audioTTS completo) ═══════
  const existingEx = await prisma.exercise.findMany({
    where: { lessonId },
    select: { id: true },
  });
  const exIds = existingEx.map(e => e.id);
  if (exIds.length > 0) {
    await prisma.submission.deleteMany({ where: { exerciseId: { in: exIds } } });
    await prisma.examQuestion.deleteMany({ where: { exerciseId: { in: exIds } } });
  }
  await prisma.exercise.deleteMany({ where: { lessonId } });

  const E = [
    // --- GRAMMAR (10) ---
    { skill: Skill.GRAMMAR, n: 1, type: 'multiple_choice', q: 'Complete in Present Continuous: "I am ________ English right now."', es: 'Completa en Presente Continuo: "Estoy estudiando inglés justo ahora"', opts: ['studying', 'study', 'studies', 'to study'], ans: 'studying', exp: 'Fórmula Presente Continuo: TO BE (am) + Verbo con -ING (studying).', audioTTS: 'I am studying English right now.' },
    { skill: Skill.GRAMMAR, n: 2, type: 'multiple_choice', q: 'Complete in Present Continuous: "Maria is ________ an important email."', es: 'Completa en Presente Continuo: "María está leyendo un correo importante"', opts: ['reading', 'read', 'reads', 'to read'], ans: 'reading', exp: 'Bloque 3 (She/Maria): TO BE (is) + Verbo -ING (reading).', audioTTS: 'Maria is reading an important email.' },
    { skill: Skill.GRAMMAR, n: 3, type: 'multiple_choice', q: 'Choose the correct form for plural subject: "Luis and Carlos ________ playing soccer."', es: 'Elige la forma correcta para sujeto plural: "Luis y Carlos están jugando fútbol"', opts: ['are', 'is', 'am', 'be'], ans: 'are', exp: 'Sujeto Plural (They / Luis and Carlos) requiere el verbo TO BE "are".', audioTTS: 'Luis and Carlos are playing soccer.' },
    { skill: Skill.GRAMMAR, n: 4, type: 'multiple_choice', q: 'Choose the correct negative form: "She ________ working today."', es: 'Elige la forma negativa correcta: "Ella no está trabajando hoy"', opts: ["is not", "are not", "am not", "not is"], ans: "is not", exp: 'La negación en Presente Continuo para 3ra persona es "is not" o "isn\'t".', audioTTS: 'She is not working today.' },
    { skill: Skill.GRAMMAR, n: 5, type: 'multiple_choice', q: 'Form the question correctly: "________ you listening to the teacher?"', es: 'Forma la pregunta correctamente: "¿Estás escuchando al profesor?"', opts: ['Are', 'Is', 'Do', 'Does'], ans: 'Are', exp: 'Para hacer preguntas en Presente Continuo se coloca el verbo TO BE (Are) al inicio.', audioTTS: 'Are you listening to the teacher?' },
    { skill: Skill.GRAMMAR, n: 6, type: 'multiple_choice', q: 'Identify the difference: "I work every day" vs "I am working right now". Which shows an action in progress NOW?', es: 'Identifica la diferencia: ¿Cuál muestra una acción en progreso AHORA?', opts: ['I am working right now.', 'I work every day.', 'Both are identical.', 'Neither of them.'], ans: 'I am working right now.', exp: 'El Presente Continuo (am working) se refiere a acciones en progreso en el momento actual.', audioTTS: 'I am working right now.' },
    { skill: Skill.GRAMMAR, n: 7, type: 'multiple_choice', q: 'Complete the sentence: "We are ________ new verbs together."', es: 'Completa la oración: "Estamos aprendiendo nuevos verbos juntos"', opts: ['learning', 'learn', 'learns', 'to learn'], ans: 'learning', exp: 'Tras "are", el verbo principal debe llevar la terminación -ING.', audioTTS: 'We are learning new verbs together.' },
    { skill: Skill.GRAMMAR, n: 8, type: 'multiple_choice', q: 'Identify the error: "He is read a book right now."', es: 'Identifica el error en: "He is read a book right now"', opts: ['"read" should be "reading"', '"is" should be "are"', '"right now" should be "every day"', 'No error'], ans: '"read" should be "reading"', exp: 'Falta la terminación -ING en el verbo principal tras "is".', audioTTS: 'He is reading a book right now.' },
    { skill: Skill.GRAMMAR, n: 9, type: 'multiple_choice', q: 'Choose the correct short answer: "Are you studying?" — "Yes, I ________."', es: 'Elige la respuesta corta correcta: "¿Estás estudiando?" — "Sí."', opts: ['am', 'do', 'are', 'is'], ans: 'am', exp: 'Respuesta corta afirmativa para "Are you...?": "Yes, I am."', audioTTS: 'Yes, I am.' },
    { skill: Skill.GRAMMAR, n: 10, type: 'multiple_choice', q: 'Choose the correct short answer: "Is she working today?" — "No, she ________."', es: 'Elige la respuesta corta correcta: "¿Ella está trabajando hoy?" — "No."', opts: ["isn't", "doesn't", "aren't", "am not"], ans: "isn't", exp: 'Respuesta corta negativa para "Is she...?": "No, she isn\'t."', audioTTS: "No, she isn't." },

    // --- READING (10) ---
    { skill: Skill.READING, n: 1, type: 'multiple_choice', q: 'What is Alex doing in his room right now?', es: '¿Qué está haciendo Alex en su cuarto justo ahora?', opts: ['he is studying English', 'he is playing soccer', 'he is eating lunch', 'he is driving a car'], ans: 'he is studying English', exp: 'Comprensión: Alex dice "I am studying English in my room".' },
    { skill: Skill.READING, n: 2, type: 'multiple_choice', q: 'Where is Maria working today?', es: '¿Dónde está trabajando María hoy?', opts: ['in the office', 'in the park', 'in her room', 'at the library'], ans: 'in the office', exp: 'Comprensión: "Maria is working in the office today".' },
    { skill: Skill.READING, n: 3, type: 'multiple_choice', q: 'What is Maria reading according to the text?', es: '¿Qué está leyendo María según el texto?', opts: ['an important email', 'a big book', 'a newspaper', 'a notebook'], ans: 'an important email', exp: 'Comprensión: "She is reading an important email".' },
    { skill: Skill.READING, n: 4, type: 'multiple_choice', q: 'What are Luis and Carlos doing in the park?', es: '¿Qué están haciendo Luis y Carlos en el parque?', opts: ['they are playing soccer', 'they are studying English', 'they are reading books', 'they are working'], ans: 'they are playing soccer', exp: 'Comprensión: "Luis and Carlos are playing soccer in the park".' },
    { skill: Skill.READING, n: 5, type: 'multiple_choice', q: 'What are we learning together according to the text?', es: '¿Qué estamos aprendiendo juntos según el texto?', opts: ['new verbs', 'new nouns', 'new numbers', 'new songs'], ans: 'new verbs', exp: 'Comprensión: "We are learning new verbs together".' },
    { skill: Skill.READING, n: 6, type: 'multiple_choice', q: 'Is Alex listening to the teacher carefully?', es: '¿Está Alex escuchando al profesor atentamente?', opts: ['Yes, he is listening carefully', 'No, he is sleeping', 'He is not listening', 'The text doesn\'t say'], ans: 'Yes, he is listening carefully', exp: 'Comprensión: "Yes, I am listening carefully".' },
    { skill: Skill.READING, n: 7, type: 'multiple_choice', q: 'Why is "are" used in "Luis and Carlos are playing"?', es: '¿Por qué se usa "are" en "Luis and Carlos are playing"?', opts: ['Because the subject is plural (They)', 'Because playing is a verb', 'Because it is a question', 'Because park is singular'], ans: 'Because the subject is plural (They)', exp: 'Sujeto compuesto (Luis y Carlos = Ellos) exige "are".' },
    { skill: Skill.READING, n: 8, type: 'multiple_choice', q: 'What ending does the verb take in Present Continuous?', es: '¿Qué terminación toma el verbo en Presente Continuo?', opts: ['-ING', '-S', '-ED', '-ES'], ans: '-ING', exp: 'En Presente Continuo los verbos llevan la terminación -ING.' },
    { skill: Skill.READING, n: 9, type: 'multiple_choice', q: 'What auxiliary verb is paired with -ING verbs in Present Continuous?', es: '¿Qué verbo auxiliar acompaña a los verbos con -ING?', opts: ['TO BE (am, is, are)', 'DO / DOES', 'CAN', 'HAVE / HAS'], ans: 'TO BE (am, is, are)', exp: 'La fórmula requiere el verbo TO BE como auxiliar.' },
    { skill: Skill.READING, n: 10, type: 'multiple_choice', q: 'Where are Luis and Carlos playing soccer?', es: '¿Dónde están jugando fútbol Luis y Carlos?', opts: ['in the park', 'in the room', 'in the office', 'at the school'], ans: 'in the park', exp: 'Comprensión: "playing soccer in the park".' },

    // --- LISTENING (10) ---
    { skill: Skill.LISTENING, n: 1, type: 'multiple_choice', q: 'What activity did Alex state he is doing right now?', es: '¿Qué actividad afirmó Alex que está haciendo justo ahora?', opts: ['studying English', 'working in an office', 'playing soccer', 'reading an email'], ans: 'studying English', exp: 'Audio TTS: "I am studying English in my room."', audioTTS: 'I am studying English in my room.' },
    { skill: Skill.LISTENING, n: 2, type: 'multiple_choice', q: 'Where is Maria working today in the audio?', es: '¿Dónde está trabajando María hoy según el audio?', opts: ['in the office', 'in the library', 'at home', 'in the park'], ans: 'in the office', exp: 'Audio TTS: "Maria is working in the office today."', audioTTS: 'Maria is working in the office today.' },
    { skill: Skill.LISTENING, n: 3, type: 'multiple_choice', q: 'What is Maria reading in the audio recording?', es: '¿Qué está leyendo María en la grabación?', opts: ['an important email', 'a clean book', 'a lesson plan', 'a newspaper'], ans: 'an important email', exp: 'Audio TTS: "She is reading an important email."', audioTTS: 'She is reading an important email.' },
    { skill: Skill.LISTENING, n: 4, type: 'multiple_choice', q: 'What sport are Luis and Carlos playing in the audio?', es: '¿Qué deporte están jugando Luis y Carlos en el audio?', opts: ['soccer', 'basketball', 'tennis', 'baseball'], ans: 'soccer', exp: 'Audio TTS: "Luis and Carlos are playing soccer in the park."', audioTTS: 'Luis and Carlos are playing soccer in the park.' },
    { skill: Skill.LISTENING, n: 5, type: 'multiple_choice', q: 'What are we learning together in the recording?', es: '¿Qué estamos aprendiendo juntos en la grabación?', opts: ['new verbs', 'new words', 'english grammar', 'new sentences'], ans: 'new verbs', exp: 'Audio TTS: "We are learning new verbs together."', audioTTS: 'We are learning new verbs together.' },
    { skill: Skill.LISTENING, n: 6, type: 'multiple_choice', q: 'Which question did you hear in the audio?', es: '¿Qué pregunta escuchaste en el audio?', opts: ['Are you listening to the teacher?', 'Are you studying English?', 'Is she reading a book?', 'Are they playing soccer?'], ans: 'Are you listening to the teacher?', exp: 'Audio TTS: "Are you listening to the teacher?"', audioTTS: 'Are you listening to the teacher?' },
    { skill: Skill.LISTENING, n: 7, type: 'multiple_choice', q: 'What response was given in the audio?', es: '¿Qué respuesta se dio en el audio?', opts: ['Yes, I am listening carefully.', 'No, I am not working.', 'Yes, we are playing.', 'No, she isn\'t.'], ans: 'Yes, I am listening carefully.', exp: 'Audio TTS: "Yes, I am listening carefully."', audioTTS: 'Yes, I am listening carefully.' },
    { skill: Skill.LISTENING, n: 8, type: 'multiple_choice', q: 'Which sentence with Present Continuous did you hear?', es: '¿Qué oración en Presente Continuo escuchaste?', opts: ['I am working right now.', 'I work every day.', 'I will work tomorrow.', 'I worked yesterday.'], ans: 'I am working right now.', exp: 'Audio TTS: "I am working right now."', audioTTS: 'I am working right now.' },
    { skill: Skill.LISTENING, n: 9, type: 'multiple_choice', q: 'Which negative sentence was spoken in the audio?', es: '¿Qué oración negativa se dijo en el audio?', opts: ["She is not working today.", "She does not work today.", "She can't work today.", "She was not working."], ans: "She is not working today.", exp: 'Audio TTS: "She is not working today."', audioTTS: "She is not working today." },
    { skill: Skill.LISTENING, n: 10, type: 'multiple_choice', q: 'Which plural statement was spoken in the recording?', es: '¿Qué afirmación plural se escuchó en la grabación?', opts: ['We are learning new verbs together.', 'They work in an office.', 'We study in the library.', 'They are at home.'], ans: 'We are learning new verbs together.', exp: 'Audio TTS: "We are learning new verbs together."', audioTTS: 'We are learning new verbs together.' },

    // --- WRITING (10) ---
    { skill: Skill.WRITING, n: 1, type: 'translation', q: 'Translate into English: "Estoy estudiando inglés en este momento."', es: 'Traduce al inglés: "Estoy estudiando inglés en este momento"', opts: ['I am studying English right now.', 'I study English right now.', 'I am study English right now.', 'I studying English right now.'], ans: 'I am studying English right now.', exp: 'Traducción exacta: "I am studying English right now."' },
    { skill: Skill.WRITING, n: 2, type: 'translation', q: 'Translate into English: "María está trabajando en la oficina hoy."', es: 'Traduce al inglés: "María está trabajando en la oficina hoy"', opts: ['Maria is working in the office today.', 'Maria works in the office today.', 'Maria is work in the office today.', 'Maria working in office today.'], ans: 'Maria is working in the office today.', exp: 'Traducción exacta: "Maria is working in the office today."' },
    { skill: Skill.WRITING, n: 3, type: 'translation', q: 'Translate into English: "Ella está leyendo un correo importante."', es: 'Traduce al inglés: "Ella está leyendo un correo importante"', opts: ['She is reading an important email.', 'She reads an important email.', 'She is read an important email.', 'She reading an important email.'], ans: 'She is reading an important email.', exp: 'Traducción exacta: "She is reading an important email."' },
    { skill: Skill.WRITING, n: 4, type: 'translation', q: 'Translate into English: "Luis y Carlos están jugando fútbol en el parque."', es: 'Traduce al inglés: "Luis y Carlos están jugando fútbol en el parque"', opts: ['Luis and Carlos are playing soccer in the park.', 'Luis and Carlos is playing soccer in the park.', 'Luis and Carlos play soccer in the park.', 'Luis and Carlos are play soccer.'], ans: 'Luis and Carlos are playing soccer in the park.', exp: 'Traducción exacta: "Luis and Carlos are playing soccer in the park."' },
    { skill: Skill.WRITING, n: 5, type: 'translation', q: 'Translate into English: "Estamos aprendiendo nuevos verbos juntos."', es: 'Traduce al inglés: "Estamos aprendiendo nuevos verbos juntos"', opts: ['We are learning new verbs together.', 'We learn new verbs together.', 'We are learn new verbs together.', 'We learning new verbs together.'], ans: 'We are learning new verbs together.', exp: 'Traducción exacta: "We are learning new verbs together."' },
    { skill: Skill.WRITING, n: 6, type: 'translation', q: 'Translate into English: "¿Estás escuchando al profesor?"', es: 'Traduce al inglés: "¿Estás escuchando al profesor?"', opts: ['Are you listening to the teacher?', 'Do you listening to the teacher?', 'Is you listening to the teacher?', 'Are you listen to the teacher?'], ans: 'Are you listening to the teacher?', exp: 'Traducción exacta: "Are you listening to the teacher?"' },
    { skill: Skill.WRITING, n: 7, type: 'translation', q: 'Translate into English: "Sí, estoy escuchando atentamente."', es: 'Traduce al inglés: "Sí, estoy escuchando atentamente"', opts: ['Yes, I am listening carefully.', 'Yes, I listen carefully.', 'Yes, I am listen carefully.', 'Yes, I listening carefully.'], ans: 'Yes, I am listening carefully.', exp: 'Traducción exacta: "Yes, I am listening carefully."' },
    { skill: Skill.WRITING, n: 8, type: 'translation', q: 'Translate into English: "Ella no está trabajando hoy."', es: 'Traduce al inglés: "Ella no está trabajando hoy"', opts: ['She is not working today.', 'She does not working today.', 'She is not work today.', 'She not is working today.'], ans: 'She is not working today.', exp: 'Traducción exacta: "She is not working today."' },
    { skill: Skill.WRITING, n: 9, type: 'translation', q: 'Translate into English: "¿Estás trabajando justo ahora?"', es: 'Traduce al inglés: "¿Estás trabajando justo ahora?"', opts: ['Are you working right now?', 'Do you working right now?', 'Is you working right now?', 'Are you work right now?'], ans: 'Are you working right now?', exp: 'Traducción exacta: "Are you working right now?"' },
    { skill: Skill.WRITING, n: 10, type: 'translation', q: 'Translate into English: "Ellos están comiendo en la oficina."', es: 'Traduce al inglés: "Ellos están comiendo en la oficina"', opts: ['They are eating in the office.', 'They is eating in the office.', 'They eat in the office.', 'They are eat in the office.'], ans: 'They are eating in the office.', exp: 'Traducción exacta: "They are eating in the office."' },

    // --- SPEAKING (10) ---
    { skill: Skill.SPEAKING, n: 1, type: 'audio_repeat', q: 'Repeat clearly: "I am studying English right now."', es: 'Repite con claridad: "Estoy estudiando inglés en este momento"', opts: ['I am studying English right now.', 'I study English right now.', 'I am study English right now.', 'I studying English right now.'], ans: 'I am studying English right now.', exp: 'Pronunciación: "am studying" continuo.', audioTTS: 'I am studying English right now.' },
    { skill: Skill.SPEAKING, n: 2, type: 'audio_repeat', q: 'Repeat clearly: "Maria is working in the office today."', es: 'Repite con claridad: "María está trabajando en la oficina hoy"', opts: ['Maria is working in the office today.', 'Maria works in the office today.', 'Maria is work in office today.', 'Maria working in office today.'], ans: 'Maria is working in the office today.', exp: 'Pronunciación: Enuncia con claridad "is working in".', audioTTS: 'Maria is working in the office today.' },
    { skill: Skill.SPEAKING, n: 3, type: 'audio_repeat', q: 'Repeat clearly: "She is reading an important email."', es: 'Repite con claridad: "Ella está leyendo un correo importante"', opts: ['She is reading an important email.', 'She reads an important email.', 'She is read an important email.', 'She reading an important email.'], ans: 'She is reading an important email.', exp: 'Fluidez oral: Une "reading an important email".', audioTTS: 'She is reading an important email.' },
    { skill: Skill.SPEAKING, n: 4, type: 'audio_repeat', q: 'Repeat clearly: "Luis and Carlos are playing soccer in the park."', es: 'Repite con claridad: "Luis y Carlos están jugando fútbol en el parque"', opts: ['Luis and Carlos are playing soccer in the park.', 'Luis and Carlos is playing soccer in the park.', 'Luis and Carlos play soccer in park.', 'Luis and Carlos are play soccer.'], ans: 'Luis and Carlos are playing soccer in the park.', exp: 'Pronunciación: "are playing soccer".', audioTTS: 'Luis and Carlos are playing soccer in the park.' },
    { skill: Skill.SPEAKING, n: 5, type: 'audio_repeat', q: 'Read aloud: "We are learning new verbs together."', es: 'Lee en voz alta: "Estamos aprendiendo nuevos verbos juntos"', opts: ['We are learning new verbs together.', 'We learn new verbs together.', 'We are learn new verbs together.', 'We learning new verbs together.'], ans: 'We are learning new verbs together.', exp: 'Fluidez oral: Ritmo fluido "are learning new verbs".', audioTTS: 'We are learning new verbs together.' },
    { skill: Skill.SPEAKING, n: 6, type: 'audio_repeat', q: 'Read aloud: "Are you listening to the teacher?"', es: 'Lee en voz alta: "¿Estás escuchando al profesor?"', opts: ['Are you listening to the teacher?', 'Do you listening to the teacher?', 'Is you listening to the teacher?', 'Are you listen to teacher?'], ans: 'Are you listening to the teacher?', exp: 'Intonación interrogativa: "Are you listening...?"', audioTTS: 'Are you listening to the teacher?' },
    { skill: Skill.SPEAKING, n: 7, type: 'audio_repeat', q: 'Read aloud: "Yes, I am listening carefully."', es: 'Lee en voz alta: "Sí, estoy escuchando atentamente"', opts: ['Yes, I am listening carefully.', 'Yes, I listen carefully.', 'Yes, I am listen carefully.', 'Yes, I listening carefully.'], ans: 'Yes, I am listening carefully.', exp: 'Pronunciación: "listening carefully".', audioTTS: 'Yes, I am listening carefully.' },
    { skill: Skill.SPEAKING, n: 8, type: 'audio_repeat', q: 'Read aloud: "She is not working today."', es: 'Lee en voz alta: "Ella no está trabajando hoy"', opts: ['She is not working today.', 'She does not working today.', 'She is not work today.', 'She not is working today.'], ans: 'She is not working today.', exp: 'Fluidez oral: "is not working today".', audioTTS: 'She is not working today.' },
    { skill: Skill.SPEAKING, n: 9, type: 'audio_repeat', q: 'Answer in English: "Are you studying right now?" (Yes)', es: 'Responde en inglés: "Sí, estoy estudiando"', opts: ['Yes, I am studying right now.', 'Yes, I study right now.', 'Yes, I do study.', 'Yes, I am study.'], ans: 'Yes, I am studying right now.', exp: 'Respuesta oral en Presente Continuo.', audioTTS: 'Yes, I am studying right now.' },
    { skill: Skill.SPEAKING, n: 10, type: 'audio_repeat', q: 'Read aloud: "They are eating in the office."', es: 'Lee en voz alta: "Ellos están comiendo en la oficina"', opts: ['They are eating in the office.', 'They is eating in the office.', 'They eat in the office.', 'They are eat in office.'], ans: 'They are eating in the office.', exp: 'Fluidez oral: Pronuncia con claridad "are eating".', audioTTS: 'They are eating in the office.' },
  ];

  for (const ex of E) {
    const id = `CLASE_12_${ex.skill}_${String(ex.n).padStart(2, '0')}`;
    const audioTTS = ex.audioTTS
      ? { segments: [{ text: ex.audioTTS, lang: 'en', voiceGender: 'female' }] }
      : null;

    await prisma.exercise.create({
      data: {
        id,
        lessonId,
        skill: ex.skill,
        itemNumber: ex.n,
        questionType: ex.type,
        questionText: ex.q,
        translationSentence: ex.es,
        optionsJson: ex.opts,
        correctAnswer: ex.ans,
        explanation: ex.exp,
        points: 10,
        active: true,
        audioTTS: audioTTS as any,
      },
    });
  }
  console.log(`🎉 50 ejercicios creados con audioTTS completo para CLASE_12`);
}

main()
  .catch((e) => {
    console.error('❌ Error durante la siembra:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
