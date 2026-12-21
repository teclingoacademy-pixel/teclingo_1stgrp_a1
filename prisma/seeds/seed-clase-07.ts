import { prisma } from '../../src/lib/prisma';
import { Skill } from '../../src/generated/prisma/client';

async function main() {
  console.log('🚀 Sembrando CLASE_07 — Artículos Definidos e Indefinidos (A, AN, THE)');

  const lessonId = 'CLASE_07';

  await prisma.lesson.upsert({
    where: { id: lessonId },
    update: {
      level: 'A1',
      title: 'CLASE 07 TECLINGO: Artículos Definidos e Indefinidos (A, AN, THE)',
      description: 'Aprende a diferenciar el uso de A, AN y THE para referirte a objetos generales, sonidos vocálicos/consonánticos y elementos específicos en el nivel A1.',
      order: 7,
      isPublished: true,
      videoUrl: 'https://youtube.com/shorts/zGt6AXU5y5I?si=0gqXba1P_Qkdmzyl',
      tituloVideo: 'Artículos Definidos e Indefinidos (A, AN, THE)',
      temaPrincipal: 'Artículos Definidos e Indefinidos (A, AN, THE)',
      tipoContenido: 'original',
      duracionMin: 15,
      semana: 0,
      sesion: 'A',
    },
    create: {
      id: lessonId,
      level: 'A1',
      title: 'CLASE 07 TECLINGO: Artículos Definidos e Indefinidos (A, AN, THE)',
      description: 'Aprende a diferenciar el uso de A, AN y THE para referirte a objetos generales, sonidos vocálicos/consonánticos y elementos específicos en el nivel A1.',
      order: 7,
      isPublished: true,
      videoUrl: 'https://youtube.com/shorts/zGt6AXU5y5I?si=0gqXba1P_Qkdmzyl',
      tituloVideo: 'Artículos Definidos e Indefinidos (A, AN, THE)',
      temaPrincipal: 'Artículos Definidos e Indefinidos (A, AN, THE)',
      tipoContenido: 'original',
      duracionMin: 15,
      semana: 0,
      sesion: 'A',
    },
  });
  console.log('✅ Lección');

  const scriptEs = `¡Bienvenido a la Clase 07 de Teclingo! Hoy aprenderemos a dominar los artículos A, AN y THE.

1. Artículo Indefinido A (Un / Una):
- Se usa delante de sustantivos singulares que comienzan con SONIDO DE CONSONANTE.
  - Ejemplo: a book (un libro), a car (un auto), a teacher (un profesor).

2. Artículo Indefinido AN (Un / Una):
- Se usa delante de sustantivos singulares que comienzan con SONIDO DE VOCAL (a, e, i, o, u o 'h' muda).
  - Ejemplo: an apple (una manzana), an office (una oficina), an hour (una hora).

3. Artículo Definido THE (El, La, Los, Las):
- Se usa para referirse a objetos o personas ESPECÍFICAS, conocidas por ambos hablantes o únicas en su tipo.
  - Ejemplo: the sun (el sol), the book on the table (el libro sobre la mesa), the students (los estudiantes).

4. Sin Artículo (Zero Article):
- Para generalidades en plural no se usa artículo. (ej. I love cats / Me gustan los gatos en general).

Enfoque Global: Escucha el primer sonido de la palabra para elegir A o AN, y usa THE para lo específico. ¡Excelente trabajo!`;

  const scriptEn = `Welcome to Teclingo Class 07! Today we will master the articles A, AN, and THE.

1. Indefinite Article A:
- Used before singular nouns starting with a CONSONANT SOUND.
  - Example: a book, a car, a teacher.

2. Indefinite Article AN:
- Used before singular nouns starting with a VOWEL SOUND (a, e, i, o, u or silent 'h').
  - Example: an apple, an office, an hour.

3. Definite Article THE:
- Used for SPECIFIC objects or people known to both speakers, or unique items.
  - Example: the sun, the book on the table, the students.

4. Zero Article:
- General plurals take no article. (e.g., I love cats).

Global Focus: Listen to the first sound of the word to choose A or AN, and use THE for specific things. Great job!`;

  await prisma.teacherScript.upsert({
    where: { lessonId },
    update: { title: 'Guion del Tutor - Clase 07', content: scriptEs, contentEn: scriptEn, duration: 180 },
    create: { lessonId, title: 'Guion del Tutor - Clase 07', content: scriptEs, contentEn: scriptEn, duration: 180 },
  });
  console.log('✅ TeacherScript');

  await prisma.textBase.deleteMany({ where: { lessonId } });
  await prisma.textBase.create({
    data: {
      lessonId,
      title: 'Texto Base - Clase 07 (Artículos A, AN, THE)',
      content: 'Hello! I am Alex. I have a book and an apple in my backpack. The book is for my English class. I see a teacher in the classroom. She is an excellent teacher. Look at the sun! The sun is shining today. We study at the library every afternoon.',
      translation: '¡Hola! Soy Alex. Tengo un libro y una manzana en mi mochila. El libro es para mi clase de inglés. Veo a una profesora en el salón. Ella es una excelente profesora. ¡Mira el sol! El sol está brillando hoy. Estudiamos en la biblioteca todas las tardes.',
      wordCount: 56,
      difficulty: 1,
      timeAudioSec: 35,
      vocabList: ['a', 'an', 'the', 'book', 'apple', 'backpack', 'teacher', 'excellent', 'sun', 'library', 'classroom', 'morning', 'afternoon'],
      verbsList: ['am', 'have', 'is', 'see', 'look', 'study'],
      active: true,
    },
  });
  console.log('✅ TextBase');

  await prisma.vocabularyItem.deleteMany({ where: { lessonId } });
  const lib = [
    { t: 'a', tr: 'un / una (sonido consonante)', tp: 'article' },
    { t: 'an', tr: 'un / una (sonido vocal)', tp: 'article' },
    { t: 'the', tr: 'el / la / los / las (específico)', tp: 'article' },
    { t: 'book', tr: 'libro', tp: 'noun' },
    { t: 'apple', tr: 'manzana', tp: 'noun' },
    { t: 'backpack', tr: 'mochila', tp: 'noun' },
    { t: 'teacher', tr: 'profesor / profesora', tp: 'noun' },
    { t: 'excellent', tr: 'excelente', tp: 'adjective' },
    { t: 'sun', tr: 'sol', tp: 'noun' },
    { t: 'library', tr: 'biblioteca', tp: 'noun' },
    { t: 'classroom', tr: 'salón de clase', tp: 'noun' },
    { t: 'hour', tr: 'hora', tp: 'noun' },
    { t: 'office', tr: 'oficina', tp: 'noun' },
    { t: 'car', tr: 'auto / coche', tp: 'noun' },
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
    { q: 'Choose the correct article for consonant sound: "I have ________ book."', es: 'Elige el artículo para sonido consonante: "Tengo un libro."', opts: ['a', 'an', 'the', 'no article'], ans: 'a', exp: 'Se usa "a" delante de palabras que empiezan con sonido de consonante (book).', spoken: 'I have a book.' },
    { q: 'Choose the correct article for vowel sound: "She eats ________ apple."', es: 'Elige el artículo para sonido vocálico: "Ella come una manzana."', opts: ['an', 'a', 'the', 'no article'], ans: 'an', exp: 'Se usa "an" delante de palabras que empiezan con sonido de vocal (apple).', spoken: 'She eats an apple.' },
    { q: 'Choose the correct article for silent H: "I will arrive in ________ hour."', es: 'Elige el artículo para H muda: "Llegaré en una hora."', opts: ['an', 'a', 'the', 'no article'], ans: 'an', exp: 'Hour comienza con "h" muda (sonido de vocal), por lo que lleva "an".', spoken: 'I will arrive in an hour.' },
    { q: 'Choose the article for specific items: "Look at ________ sun!"', es: 'Elige el artículo para cosas únicas o específicas: "¡Mira el sol!"', opts: ['the', 'a', 'an', 'no article'], ans: 'the', exp: 'Se usa "the" para elementos únicos y específicos como el sol (the sun).', spoken: 'Look at the sun!' },
    { q: 'Choose the article for specific locations: "We study at ________ library in our school."', es: 'Elige el artículo para lugares específicos: "Estudiamos en la biblioteca de nuestra escuela."', opts: ['the', 'a', 'an', 'no article'], ans: 'the', exp: 'Al referirse a una biblioteca específica, se usa "the library".', spoken: 'We study at the library in our school.' },
    { q: 'Choose the article for profession starting with consonant: "He is ________ teacher."', es: 'Elige el artículo para profesión con consonante: "Él es un profesor."', opts: ['a', 'an', 'the', 'no article'], ans: 'a', exp: 'Se usa "a" antes de profesiones en singular que inician con consonante.', spoken: 'He is a teacher.' },
    { q: 'Choose the article for profession starting with vowel: "She is ________ English teacher."', es: 'Elige el artículo para profesión con vocal: "Ella es una profesora de inglés."', opts: ['an', 'a', 'the', 'no article'], ans: 'an', exp: 'Se usa "an" porque English comienza con sonido de vocal.', spoken: 'She is an English teacher.' },
    { q: 'Choose the correct article for specific plural items: "________ books on the desk are mine."', es: 'Elige el artículo para plurales específicos: "Los libros sobre el escritorio son míos."', opts: ['The', 'A', 'An', 'No article'], ans: 'The', exp: 'Para plurales específicos se utiliza "the".', spoken: 'The books on the desk are mine.' },
    { q: 'Identify when NO article is needed for general plurals: "I love ________ cats."', es: 'Identifica la opción para plurales generales: "Me gustan los gatos en general."', opts: ['no article', 'the', 'a', 'an'], ans: 'no article', exp: 'Los sustantivos en plural general no llevan artículo (I love cats).', spoken: 'I love cats.' },
    { q: 'Identify the error: "She is an teacher."', es: 'Identifica el error en: "She is an teacher."', opts: ['"an" should be "a"', '"teacher" should be plural', '"is" should be "are"', 'No error'], ans: '"an" should be "a"', exp: 'Teacher empieza con consonante (t), por lo que debe llevar "a" y no "an".', spoken: 'She is a teacher.' }
  ];

  const readingItems = [
    { q: 'What does Alex have in his backpack?', es: '¿Qué tiene Alex en su mochila?', opts: ['a book and an apple', 'a car and a house', 'a computer', 'the books'], ans: 'a book and an apple', exp: 'Texto: "I have a book and an apple in my backpack."', spoken: 'Alex has a book and an apple in his backpack.' },
    { q: 'Why is "an" used before "apple" in the text?', es: '¿Por qué se usa "an" antes de "apple" en el texto?', opts: ['Because apple starts with a vowel sound', 'Because it is plural', 'Because it is specific', 'Because apple is a verb'], ans: 'Because apple starts with a vowel sound', exp: 'Apple inicia con el sonido vocálico /æ/.', spoken: 'An apple starts with a vowel sound.' },
    { q: 'Which article is used before "book" when mentioned second time in the text?', es: '¿Qué artículo se usa antes de "book" cuando se menciona por segunda vez?', opts: ['the', 'a', 'an', 'no article'], ans: 'the', exp: 'Texto: "The book is for my English class" (ya es específico).', spoken: 'The book is for my English class.' },
    { q: 'What kind of teacher is in the classroom?', es: '¿Qué tipo de profesora hay en el salón?', opts: ['an excellent teacher', 'a bad teacher', 'a new student', 'an old teacher'], ans: 'an excellent teacher', exp: 'Texto: "She is an excellent teacher."', spoken: 'She is an excellent teacher.' },
    { q: 'Why is "an" used before "excellent teacher"?', es: '¿Por qué se usa "an" antes de "excellent teacher"?', opts: ['Because excellent starts with a vowel sound', 'Because teacher is plural', 'Because it is specific', 'Because of the sun'], ans: 'Because excellent starts with a vowel sound', exp: 'Excellent comienza con la vocal /e/.', spoken: 'An excellent teacher.' },
    { q: 'Which article is used before "sun" in the text?', es: '¿Qué artículo se usa antes de "sun" en el texto?', opts: ['the', 'a', 'an', 'no article'], ans: 'the', exp: 'Texto: "Look at the sun! The sun is shining today."', spoken: 'The sun is shining today.' },
    { q: 'Where do they study every afternoon?', es: '¿Dónde estudian todas las tardes?', opts: ['at the library', 'in a car', 'at home', 'in the park'], ans: 'at the library', exp: 'Texto: "We study at the library every afternoon."', spoken: 'We study at the library every afternoon.' },
    { q: 'Which article is used for "classroom"?', es: '¿Qué artículo se usa para "classroom" en el texto?', opts: ['the', 'a', 'an', 'no article'], ans: 'the', exp: 'Texto: "I see a teacher in the classroom."', spoken: 'I see a teacher in the classroom.' },
    { q: 'Which article is used before "English class"?', es: '¿Qué artículo se usa para "English class"?', opts: ['an', 'a', 'the', 'no article'], ans: 'the', exp: 'Texto: "for my English class".', spoken: 'The book is for my English class.' },
    { q: 'Which article is used for unique natural objects like the sun?', es: '¿Qué artículo se usa para objetos naturales únicos como el sol?', opts: ['the', 'a', 'an', 'no article'], ans: 'the', exp: 'El sol es único y lleva el artículo definido "the".', spoken: 'The sun is unique.' }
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
      const id = `CLASE_07_${skill}_${String(n).padStart(2, '0')}`;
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
  console.log(`🎉 50 ejercicios creados para CLASE_07 (Artículos A, AN, THE) con audioTTS perfecto`);
}

main()
  .catch((e) => { console.error('❌ Error durante la siembra:', e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });
