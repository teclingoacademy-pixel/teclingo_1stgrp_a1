import { prisma } from '../../src/lib/prisma';
import { Skill } from '../../src/generated/prisma/client';

async function main() {
  console.log('🚀 Sembrando CLASE_12 — Adverbios de Frecuencia (Always, Usually, Sometimes, Never)');

  const lessonId = 'CLASE_12';

  await prisma.lesson.upsert({
    where: { id: lessonId },
    update: {
      level: 'A1',
      title: 'CLASE 12 TECLINGO: Adverbios de Frecuencia (Always, Usually, Sometimes, Never)',
      description: 'Aprende a indicar la frecuencia con la que realizas tus actividades cotidianas usando Always, Usually, Sometimes y Never, respetando su posición con el verbo TO BE y verbos principales en el nivel A1.',
      order: 12,
      isPublished: true,
      videoUrl: 'https://youtube.com/shorts/fqDHphNvIlo?si=XImx2zJxmK685WQb',
      tituloVideo: 'Adverbios de Frecuencia (Always, Usually, Sometimes, Never)',
      temaPrincipal: 'Adverbios de Frecuencia (Always, Usually, Sometimes, Never)',
      tipoContenido: 'original',
      duracionMin: 15,
      semana: 0,
      sesion: 'A',
    },
    create: {
      id: lessonId,
      level: 'A1',
      title: 'CLASE 12 TECLINGO: Adverbios de Frecuencia (Always, Usually, Sometimes, Never)',
      description: 'Aprende a indicar la frecuencia con la que realizas tus actividades cotidianas usando Always, Usually, Sometimes y Never, respetando su posición con el verbo TO BE y verbos principales en el nivel A1.',
      order: 12,
      isPublished: true,
      videoUrl: 'https://youtube.com/shorts/fqDHphNvIlo?si=XImx2zJxmK685WQb',
      tituloVideo: 'Adverbios de Frecuencia (Always, Usually, Sometimes, Never)',
      temaPrincipal: 'Adverbios de Frecuencia (Always, Usually, Sometimes, Never)',
      tipoContenido: 'original',
      duracionMin: 15,
      semana: 0,
      sesion: 'A',
    },
  });
  console.log('✅ Lección');

  const scriptEs = `¡Bienvenido a la Clase 12 de Teclingo! Hoy aprenderemos a expresar con qué frecuencia realizas tus hábitos diarios usando los Adverbios de Frecuencia.

1. Los 4 Adverbios Clave:
- ALWAYS (Siempre - 100%): I always study in the morning.
- USUALLY (Usualmente / Normalmente - 80%): I usually eat breakfast at 8 am.
- SOMETIMES (A veces - 50%): I sometimes drink coffee in the afternoon.
- NEVER (Nunca - 0%): I never work on Sunday.

2. Regla de Oro sobre la Posición en la Oración:
- ANTES de los verbos principales (work, study, eat, play): Sujeto + Adverbio + Verbo Principal. (ej. She ALWAYS works here).
- DESPUÉS del verbo TO BE (am, is, are): Sujeto + Verbo TO BE + Adverbio. (ej. He IS ALWAYS happy).

3. Atención con "NEVER":
- NEVER ya es una palabra negativa. No uses "don't" ni "doesn't" con never. (Di: "I never eat meat", NO "I don't never eat meat").

Enfoque Global: Comunica la frecuencia de tus rutinas con precisión natural. ¡Excelente trabajo!`;

  const scriptEn = `Welcome to Teclingo Class 12! Today we learn how to express how often you do your daily habits using Adverbs of Frequency.

1. The 4 Key Adverbs:
- ALWAYS (100%): I always study in the morning.
- USUALLY (80%): I usually eat breakfast at 8 am.
- SOMETIMES (50%): I sometimes drink coffee in the afternoon.
- NEVER (0%): I never work on Sunday.

2. Golden Rule on Sentence Position:
- BEFORE main verbs (work, study, eat, play): Subject + Adverb + Main Verb. (e.g., She ALWAYS works here).
- AFTER verb TO BE (am, is, are): Subject + Verb TO BE + Adverb. (e.g., He IS ALWAYS happy).

3. Pay Attention to "NEVER":
- NEVER is already negative. Do not use "don't" or "doesn't" with never. (Say: "I never eat meat", NOT "I don't never eat meat").

Global Focus: Communicate the frequency of your routines naturally and accurately. Great job!`;

  await prisma.teacherScript.upsert({
    where: { lessonId },
    update: { title: 'Guion del Tutor - Clase 12', content: scriptEs, contentEn: scriptEn, duration: 180 },
    create: { lessonId, title: 'Guion del Tutor - Clase 12', content: scriptEs, contentEn: scriptEn, duration: 180 },
  });
  console.log('✅ TeacherScript');

  await prisma.textBase.deleteMany({ where: { lessonId } });
  await prisma.textBase.create({
    data: {
      lessonId,
      title: 'Texto Base - Clase 12 (Adverbios de Frecuencia)',
      content: 'Hello! I am Alex. I always wake up early in the morning. I usually study in the library with my friends. In the afternoon, I sometimes drink coffee at the cafe. I am always happy to learn English. However, I never work on Sunday because I rest with my family.',
      translation: '¡Hola! Soy Alex. Siempre me despierto temprano en la mañana. Usualmente estudio en la biblioteca con mis amigos. En la tarde, a veces tomo café en la cafetería. Siempre estoy feliz de aprender inglés. Sin embargo, nunca trabajo el domingo porque descanso con mi familia.',
      wordCount: 58,
      difficulty: 1,
      timeAudioSec: 36,
      vocabList: ['always', 'usually', 'sometimes', 'never', 'morning', 'afternoon', 'library', 'cafe', 'Sunday', 'friends', 'family', 'early', 'happy'],
      verbsList: ['am', 'wake', 'study', 'drink', 'work', 'rest'],
      active: true,
    },
  });
  console.log('✅ TextBase');

  await prisma.vocabularyItem.deleteMany({ where: { lessonId } });
  const lib = [
    { t: 'always', tr: 'siempre (100%)', tp: 'adverb' },
    { t: 'usually', tr: 'usualmente / normalmente (80%)', tp: 'adverb' },
    { t: 'sometimes', tr: 'a veces (50%)', tp: 'adverb' },
    { t: 'never', tr: 'nunca (0%)', tp: 'adverb' },
    { t: 'morning', tr: 'mañana (período del día)', tp: 'noun' },
    { t: 'afternoon', tr: 'tarde (período del día)', tp: 'noun' },
    { t: 'library', tr: 'biblioteca', tp: 'noun' },
    { t: 'cafe', tr: 'cafetería', tp: 'noun' },
    { t: 'Sunday', tr: 'domingo', tp: 'noun' },
    { t: 'friends', tr: 'amigos', tp: 'noun' },
    { t: 'family', tr: 'familia', tp: 'noun' },
    { t: 'early', tr: 'temprano', tp: 'adverb' },
    { t: 'happy', tr: 'feliz / contento', tp: 'adjective' },
  ];
  for (const item of lib) {
    await prisma.vocabularyItem.create({
      data: { lessonId, term: item.t, translation: item.tr, type: item.tp, ttsText: item.t, lang: 'en' },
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
    { q: 'Choose the correct adverb for 100% frequency: "I ________ study in the morning."', es: 'Elige el adverbio para 100% de frecuencia: "Siempre estudio en la mañana."', opts: ['always', 'usually', 'sometimes', 'never'], ans: 'always', exp: 'Always expresa 100% de frecuencia en una rutina.', spoken: 'I always study in the morning.' },
    { q: 'Choose the correct adverb for 80% frequency: "I ________ eat breakfast at 8 am."', es: 'Elige el adverbio para 80% de frecuencia: "Usualmente desayuno a las 8 am."', opts: ['usually', 'always', 'sometimes', 'never'], ans: 'usually', exp: 'Usually expresa un hábito frecuente (80%).', spoken: 'I usually eat breakfast at 8 am.' },
    { q: 'Choose the correct adverb for 50% frequency: "She ________ drinks coffee."', es: 'Elige el adverbio para 50% de frecuencia: "Ella a veces toma café."', opts: ['sometimes', 'always', 'usually', 'never'], ans: 'sometimes', exp: 'Sometimes indica una frecuencia ocasional (50%).', spoken: 'She sometimes drinks coffee.' },
    { q: 'Choose the correct adverb for 0% frequency: "He ________ works on Sunday."', es: 'Elige el adverbio para 0% de frecuencia: "Él nunca trabaja el domingo."', opts: ['never', 'always', 'usually', 'sometimes'], ans: 'never', exp: 'Never indica cero frecuencia (0%).', spoken: 'He never works on Sunday.' },
    { q: 'Choose the correct position before main verbs: "They ________ play soccer."', es: 'Elige la posición correcta antes del verbo principal: "Ellos siempre juegan fútbol."', opts: ['always', 'are always', 'always are', 'play always'], ans: 'always', exp: 'Los adverbios de frecuencia van ANTES del verbo principal.', spoken: 'They always play soccer.' },
    { q: 'Choose the correct position after verb TO BE: "She ________ happy."', es: 'Elige la posición correcta después del verbo TO BE: "Ella siempre está feliz."', opts: ['is always', 'always is', 'is usually not', 'always be'], ans: 'is always', exp: 'Los adverbios de frecuencia van DESPUÉS del verbo TO BE.', spoken: 'She is always happy.' },
    { q: 'Identify the rule for NEVER: Why is "I don\'t never eat meat" incorrect?', es: '¿Por qué es incorrecto decir "I don\'t never eat meat"?', opts: ['Never is already negative, no need for don\'t', 'Never requires does', 'Never goes at the end', 'No error'], ans: 'Never is already negative, no need for don\'t', exp: 'Never ya expresa negación, por lo que no debe combinarse con don\'t.', spoken: 'I never eat meat.' },
    { q: 'Complete the sentence with verb TO BE: "We ________ late for class."', es: 'Completa la oración con el verbo TO BE: "Nosotros nunca llegamos tarde a clase."', opts: ['are never', 'never are', 'do never', 'never be'], ans: 'are never', exp: 'Con el verbo TO BE (are), el adverbio va después: "are never".', spoken: 'We are never late for class.' },
    { q: 'Identify the correct word order: "I ________ a book."', es: 'Identifica el orden correcto de las palabras: "Yo usualmente leo un libro."', opts: ['usually read', 'read usually', 'am usually read', 'read a book usually'], ans: 'usually read', exp: 'El orden estándar es Sujeto + Adverbio + Verbo principal.', spoken: 'I usually read a book.' },
    { q: 'Choose the correct sentence structure: "He ________ late on Monday."', es: 'Elige la estructura correcta: "Él a veces está atrasado el lunes."', opts: ['is sometimes', 'sometimes is', 'does sometimes', 'is sometimes be'], ans: 'is sometimes', exp: 'Verbo TO BE (is) + Adverbio (sometimes).', spoken: 'He is sometimes late on Monday.' }
  ];

  const readingItems = [
    { q: 'How often does Alex wake up early in the morning?', es: '¿Con qué frecuencia se despierta temprano Alex?', opts: ['always', 'usually', 'sometimes', 'never'], ans: 'always', exp: 'Texto: "I always wake up early in the morning."', spoken: 'I always wake up early in the morning.' },
    { q: 'Where does Alex usually study?', es: '¿Dónde estudia usualmente Alex?', opts: ['in the library', 'at the cafe', 'at home', 'in an office'], ans: 'in the library', exp: 'Texto: "I usually study in the library..."', spoken: 'I usually study in the library.' },
    { q: 'What does Alex sometimes drink in the afternoon?', es: '¿Qué toma a veces Alex en la tarde?', opts: ['coffee', 'tea', 'water', 'juice'], ans: 'coffee', exp: 'Texto: "...I sometimes drink coffee at the cafe."', spoken: 'I sometimes drink coffee at the cafe.' },
    { q: 'How often is Alex happy to learn English?', es: '¿Con qué frecuencia está feliz Alex de aprender inglés?', opts: ['always', 'sometimes', 'never', 'usually'], ans: 'always', exp: 'Texto: "I am always happy to learn English."', spoken: 'I am always happy to learn English.' },
    { q: 'How often does Alex work on Sunday?', es: '¿Con qué frecuencia trabaja Alex el domingo?', opts: ['never', 'always', 'usually', 'sometimes'], ans: 'never', exp: 'Texto: "However, I never work on Sunday..."', spoken: 'I never work on Sunday.' },
    { q: 'Why does Alex never work on Sunday?', es: '¿Por qué nunca trabaja Alex el domingo?', opts: ['because he rests with his family', 'because he is sick', 'because he studies in library', 'because of rain'], ans: 'because he rests with his family', exp: 'Texto: "...because I rest with my family."', spoken: 'I never work on Sunday because I rest with my family.' },
    { q: 'Where is the adverb "always" placed relative to "am"?', es: '¿Dónde se ubica "always" con respecto a "am" en el texto?', opts: ['after am', 'before am', 'at the end', 'at the start'], ans: 'after am', exp: 'Texto: "I am always happy..." (después del verbo TO BE).', spoken: 'I am always happy.' },
    { q: 'Where is the adverb "usually" placed relative to "study"?', es: '¿Dónde se ubica "usually" con respecto a "study"?', opts: ['before study', 'after study', 'at the end', 'after library'], ans: 'before study', exp: 'Texto: "I usually study..." (antes del verbo principal).', spoken: 'I usually study.' },
    { q: 'Which adverb in the text represents 0% frequency?', es: '¿Qué adverbio en el texto representa 0% de frecuencia?', opts: ['never', 'always', 'usually', 'sometimes'], ans: 'never', exp: 'Never representa 0%.', spoken: 'I never work on Sunday.' },
    { q: 'Which adverb in the text represents 100% frequency?', es: '¿Qué adverbio en el texto representa 100% de frecuencia?', opts: ['always', 'usually', 'sometimes', 'never'], ans: 'always', exp: 'Always representa 100%.', spoken: 'I always wake up early.' }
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
      const id = `CLASE_12_${skill}_${String(n).padStart(2, '0')}`;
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
  console.log(`🎉 50 ejercicios creados para CLASE_12 (Adverbios de Frecuencia) con audioTTS completo`);
}

main()
  .catch((e) => { console.error('❌ Error durante la siembra:', e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });
