import type { Lang } from '@/lib/locale';

/** Demo only: prepared answers, all from facts the site already shows. Claude replaces them. */
type Script = {
  intro: string;
  /** Shown as suggestions and matched word for word. */
  answers: [question: string, answer: string][];
  /** What the visitor "says" on each press of the microphone, in turn. */
  spoken: number[];
  fallback: string;
};

export const SCRIPT: Record<Lang, Script> = {
  en: {
    intro: 'Hi, I’m Oleksandr’s AI assistant. He builds mobile apps with React Native and Expo, and web '
      + 'products with React, Next.js and Vue. Behind him are two and a half years of commercial work and '
      + 'twelve projects. Ask me about any of them.',
    answers: [
      ['Tell me about him', ''],
      [
        'Which apps has he shipped?',
        'Three apps in the App Store and Google Play, two of them built from scratch. One is a messenger '
        + 'that works without internet, over Bluetooth radios. Another is an audio guide that starts '
        + 'talking when you walk past a landmark.',
      ],
      [
        'When can he start?',
        'He is open to work now. Remote suits him, and so does hybrid or an office in Kyiv. The fastest '
        + 'way to reach him is Telegram or email.',
      ],
      [
        'What is his favourite film?',
        'That one is outside my job. I only answer questions about Oleksandr’s work: his projects, his '
        + 'stack and his experience.',
      ],
    ],
    spoken: [1, 3, 2],
    fallback: 'This is a demo with prepared answers, and this question is not among them. Once Claude is '
      + 'connected, I will answer it too.',
  },
  uk: {
    intro: 'Привіт, я AI-асистент Олександра. Він створює мобільні застосунки на React Native та Expo і '
      + 'вебпродукти на React, Next.js та Vue. За плечима в нього два з половиною роки комерційної роботи '
      + 'і дванадцять проєктів. Запитайте мене про будь-який із них.',
    answers: [
      ['Розкажи про нього', ''],
      [
        'Які застосунки він випустив?',
        'Три застосунки в App Store і Google Play, два з них він створив з нуля. Один із них — месенджер, '
        + 'який працює без інтернету, через Bluetooth. Інший — аудіогід, який починає розповідь, щойно ви '
        + 'проходите повз пам’ятку.',
      ],
      [
        'Коли він може почати?',
        'Він відкритий до роботи вже зараз. Підійде віддалено, гібридно або в офісі в Києві. Найшвидше з '
        + 'ним зв’язатися в Telegram або поштою.',
      ],
      [
        'Який його улюблений фільм?',
        'Це вже не моя робота. Я відповідаю лише на питання про роботу Олександра: його проєкти, стек і '
        + 'досвід.',
      ],
    ],
    spoken: [1, 3, 2],
    fallback: 'Це демо з готовими відповідями, і цього питання серед них немає. Коли підключимо Claude, я '
      + 'відповім і на нього.',
  },
};
