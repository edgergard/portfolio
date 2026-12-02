import { CVS, type CvDoc, type CvVariant } from './cv';

const LOCATION = 'Київ, Україна (віддалено / гібрид / офіс)';

const EDUCATION: CvDoc['education'] = [
  {
    institution: 'Національний університет харчових технологій',
    programme: 'Бакалавр з інженерії програмного забезпечення (навчаюся)',
    kind: 'university',
    period: '2026 – донині',
  },
  { institution: 'Mate Academy', programme: 'Курс Fullstack-розробки (сертифікат)', kind: 'course', period: '2023' },
  {
    institution: 'Київський політехнічний інститут імені Ігоря Сікорського',
    programme: 'Автоматизація та комп’ютерно-інтегровані технології',
    kind: 'university',
    period: '2019 – 2022',
  },
];

const LANGUAGES: CvDoc['languages'] = [
  { name: 'Українська', level: 'Рідна' },
  { name: 'Англійська', level: 'C1', note: 'Просунутий · EF SET C2' },
];

const PERIOD_PECODE = 'жов. 2025 – жов. 2026';
const PERIOD_HYS = 'квіт. 2024 – жов. 2025';

export const CVS_UA: Record<CvVariant, CvDoc> = {
  'react-native': {
    ...CVS['react-native'],
    title: 'React Native-розробник',
    location: LOCATION,
    summary:
      'React Native-розробник із 2,5+ роками досвіду у веб- і мобільній розробці. З Claude Code налаштував тестування в CI та працював з ШІ-інструментами, щоб налагоджувати API-запити в месенджері на Bluetooth. Інтегрував API аналізу зображень у два застосунки з камерою та створив гід без рук, який за допомогою OpenAI text-to-speech озвучує визначні місця, поки користувач проходить повз. Автоматизував збірки та завантаження iOS і Android через GitHub Actions та EAS.',
    experience: [
      {
        company: 'Pecode',
        role: 'React Native / Frontend-розробник',
        period: PERIOD_PECODE,
        bullets: [
          '7 мобільних і 2 веб-проєкти під NDA, усі на TypeScript',
          'Випустив 3 застосунки в App Store та Google Play і подав на рев’ю оновлені збірки ще 2 застосунків.',
          'Підготував понад 10 оцінок проєктів на пресейлі; спілкувався безпосередньо з клієнтами, робив code review та допомагав онбордити розробників.',
          'Виправляв сторонні залежності, щоб усунути баги, які блокували розробку.',
        ],
        projects: [
          {
            title: 'Офлайн-месенджер на mesh-мережі',
            stack: 'Expo, react-native-ble-plx, Firebase, Mapbox',
            bullets: [
              'З нуля створив мобільний застосунок, що з’єднує телефони з пристроями MeshCore через BLE для особистих і групових повідомлень та відстеження геолокації друзів на офлайн-картах Mapbox.',
              'Синхронізував збережені повідомлення після повторного BLE-підключення. У тестах із двома пристроями MeshCore синхронізація зазвичай займала до 2 секунд.',
              'Разом із бекенд-розробником інтегрував автентифікацію Firebase (вхід через Apple / Google) та push-сповіщення.',
              'Співпрацював із бекенд-розробником із США та провів передачу застосунку між акаунтами Apple Developer.',
            ],
          },
          {
            title: 'Аудіогід на основі ШІ',
            stack: 'Expo, Firebase, OpenAI API, NFC',
            bullets: [
              'Як єдиний розробник створив і випустив застосунок, включно з налаштуванням та інтеграцією Firebase.',
              'Запускав озвучення OpenAI поблизу визначних місць із заблокованим телефоном. Перевірив відтворення у фоні на прогулянках до 1 години та маршрутах до 15 точок.',
              'Додав зчитування NFC-міток і відтворення аудіо за дотиком до мітки для використання в приміщеннях.',
              'Автоматизував збірки та завантаження в App Store Connect і Google Play Console після злиття PR через GitHub Actions, EAS Build та EAS Submit. Скоротив ручний час на пару збірок iOS і Android приблизно з 1 години до 5 хвилин або менше.',
            ],
          },
          {
            title: 'Два застосунки з ШІ-аналізом зображень',
            stack: 'React Native CLI, RevenueCat',
            bullets: [
              'Один застосунок перейняв від іншого розробника, а інший розвивав як єдиний мобільний розробник. Роздавав збірки через TestFlight та подав понад 10 оновлень на App Review в обох застосунках.',
              'Інтегрував ML API аналізу зображень, автентифікацію, історію сканувань і підписки RevenueCat.',
            ],
          },
          {
            title: 'Pecode: додаткові проєкти',
            bullets: [
              'ШІ-застосунок для тренувань: реалізував тижневі, місячні та річні плани RevenueCat, знижену річну пропозицію та безкоштовний пробний період. Виправив баги та подав обидві мобільні збірки за 3 дні після передачі.',
              'Маркетплейс: провів аудит наявного застосунку для Мексики, виніс жорстко закодовану конфігурацію в змінні середовища, оновив React Native і залежності, відрефакторив дубльований код та налаштував ESLint.',
              'Більярдні турніри (Expo, Replit): відрефакторив успадкований код і виправив помилки розрахунків та стану, через які з гравців стягували більше погодженої комісії 5%. Додав вхід через Apple і Google та push-сповіщення.',
              'Домашні послуги (Expo, Zustand): зробив близько 5 екранів з арабським RTL та інтегрував REST API у команді з шести осіб.',
              'Веб: створив лідогенераційний сайт на Next.js, який отримав 95–100 у Lighthouse за всіма чотирма категоріями на всьому сайті (близько 20 сторінок) на десктопі та мобільних. Також розробив функції керування документами на Next.js і Supabase.',
            ],
          },
        ],
      },
      {
        company: 'HYS Enterprise',
        role: 'React Native / Frontend-розробник',
        period: PERIOD_HYS,
        bullets: [
          'Працював у кросфункціональних командах до 9 людей і напряму спілкувався з міжнародними клієнтами англійською.',
          'Створював екрани та оновлення в реальному часі для MVP mHealth на React Native, Redux Toolkit і NativeWind. Робоче демо команда мала через 3 місяці після мого приходу.',
          'Створив адмін-портал на Next.js із CRUD та кешуванням TanStack Query, що скоротило стани завантаження на сторінках більш ніж на 50%.',
          'Реалізував B2B-інтерфейси на Vue / Pinia, REST-інтеграції, багатомовність і валідацію форм через VeeValidate.',
          'Мігрував 70% сайту з Vue на React за 2 місяці, на місяць раніше за початкову оцінку в 3 місяці. Додав логування сесій у PostHog, тож причину помилок, про які повідомляли користувачі, знаходили за хвилини замість годин.',
        ],
      },
    ],
    skills: [
      { group: 'Основа', items: ['TypeScript', 'JavaScript', 'React Native CLI', 'Expo', 'React Navigation', 'Expo Router'] },
      {
        group: 'Мобільна розробка',
        items: ['BLE', 'NFC', 'Mapbox', 'геолокація у фоні', 'Reanimated', 'AsyncStorage', 'deep linking', 'push-сповіщення', 'i18n / RTL', 'NativeWind'],
      },
      {
        group: 'Дані',
        items: ['Firebase Auth / Cloud Messaging', 'Zustand', 'Redux Toolkit', 'TanStack Query', 'React Hook Form', 'REST API'],
      },
      {
        group: 'Доставка та інструменти',
        items: [
          'GitHub Actions',
          'EAS Build / Submit',
          'App Store Connect',
          'TestFlight',
          'Google Play Console',
          'Xcode',
          'Android Studio',
          'Git',
          'Claude Code та ChatGPT Codex (розробка з ШІ)',
        ],
      },
      {
        group: 'Веб',
        items: ['React', 'Next.js', 'Vue', 'Tailwind CSS', 'Supabase', 'базове налаштування тестів: Jest, React Testing Library, Playwright'],
      },
    ],
    education: EDUCATION,
    languages: LANGUAGES,
  },
  frontend: {
    ...CVS.frontend,
    title: 'Frontend-розробник (React / Next.js)',
    location: LOCATION,
    summary:
      'Frontend-розробник із 2,5+ роками досвіду створення TypeScript-застосунків на React, Next.js і Vue. На платформі Next.js із Supabase я з Claude Code розширив можливості зберігання та керування документами й опрацював виправлення безпеки в наявній кодовій базі. Також переглянув згенерований ШІ проєкт Base44, щоб оцінити обсяг робіт для його подальшої розробки. Мій вебдосвід включає міграцію з Vue на React та сайт, який отримав 95–100 у Lighthouse на десктопі та мобільних.',
    experience: [
      {
        company: 'Pecode',
        role: 'Frontend / React Native-розробник',
        period: PERIOD_PECODE,
        bullets: [
          '2 веб- і 7 мобільних проєктів під NDA, усі на TypeScript',
          'Підготував понад 10 пресейл-оцінок, зокрема аналіз експортованої кодової бази Base44.',
          'Спілкувався безпосередньо з клієнтами, робив code review та допомагав онбордити розробників.',
        ],
        projects: [
          {
            title: 'Лідогенераційний сайт для американської металургійної компанії',
            stack: 'Next.js, Tailwind CSS, Strapi, Vercel',
            bullets: [
              'Як єдиний розробник створив і розгорнув сайт, працюючи з дизайнером над заміною застарілого сайту клієнта.',
              'Реалізував метадані, Open Graph, sitemap, robots.txt, JSON-LD та SSR / SSG; оптимізував зображення, продуктивність і доступність.',
              'Отримав 95–100 у всіх чотирьох категоріях Lighthouse на десктопі та мобільних на всьому сайті (близько 20 сторінок).',
              'Інтегрував Strapi як headless CMS, щоб клієнт міг самостійно оновлювати тексти й зображення на сайті.',
              'Створив форму запиту розрахунку та калькулятор цін для збору лідів.',
            ],
          },
          {
            title: 'Платформа керування документами',
            stack: 'Next.js, Supabase',
            bullets: [
              'Реалізував зберігання документів і функції керування ними, інтегрував запити до бази даних Supabase та усунув проблеми безпеки в наявній платформі.',
            ],
          },
          {
            title: 'Додаткова мобільна розробка та автоматизація',
            bullets: [
              'Випустив 3 застосунки на React Native в App Store і Google Play та подав на рев’ю оновлені збірки ще 2 застосунків.',
              'Автоматизував збірки та завантаження iOS і Android для аудіогіда через GitHub Actions, EAS Build та EAS Submit. Скоротив ручний час на пару збірок приблизно з 1 години до 5 хвилин або менше.',
            ],
          },
        ],
      },
      {
        company: 'HYS Enterprise',
        role: 'Frontend / React Native-розробник',
        period: PERIOD_HYS,
        bullets: ['Працював у кросфункціональних командах до 9 людей і напряму спілкувався з міжнародними клієнтами англійською.'],
        projects: [
          {
            title: 'Адмін-портал',
            stack: 'Next.js, Tailwind CSS, Zustand, TanStack Query',
            bullets: [
              'Створив CRUD-інтерфейси для керування даними користувачів та інтегрував потоки даних на основі API.',
              'Додав кешування TanStack Query для повторного використання отриманих даних, що скоротило стани завантаження на сторінках більш ніж на 50%.',
            ],
          },
          {
            title: 'B2B-портал',
            stack: 'Vue, Pinia, Tailwind CSS, VeeValidate',
            bullets: [
              'Реалізував frontend-інтерфейси та REST API-інтеграції у співпраці з бекенд-командою.',
              'Додав підтримку i18n для близько 10 європейських мов. Реалізував live-валідацію через VeeValidate на кожному екрані найбільшої форми (близько 8 екранів).',
            ],
          },
          {
            title: 'Міграція з Vue на React',
            stack: 'React, Vite, Redux Toolkit, React Hook Form',
            bullets: [
              'Мігрував 70% сайту з Vue на React за 2 місяці, на місяць раніше за початкову оцінку в 3 місяці. Додав логування сесій у PostHog, тож причину помилок, про які повідомляли користувачі, знаходили за хвилини замість годин.',
            ],
          },
          {
            title: 'MVP mHealth',
            stack: 'React Native, Redux Toolkit, Redux Persist, NativeWind',
            bullets: [
              'Створив мобільні інтерфейси та оновлення в реальному часі для MVP. Робоче демо команда мала через 3 місяці після мого приходу.',
            ],
          },
        ],
      },
    ],
    skills: [
      { group: 'Основа', items: ['TypeScript', 'JavaScript', 'React', 'Next.js (SSR / SSG)', 'Vue', 'HTML5', 'CSS3'] },
      {
        group: 'UI та дані',
        items: ['Tailwind CSS', 'SCSS', 'shadcn/ui', 'Redux Toolkit', 'Zustand', 'Pinia', 'TanStack Query', 'React Hook Form', 'VeeValidate', 'REST API', 'i18n'],
      },
      {
        group: 'Якість вебу',
        items: ['адаптивний дизайн', 'доступність', 'технічне SEO', 'Lighthouse', 'оптимізація зображень'],
      },
      {
        group: 'Сервіси та доставка',
        items: [
          'Supabase',
          'Firebase',
          'Strapi',
          'Vercel',
          'GitHub Actions',
          'Git',
          'Claude Code та ChatGPT Codex (розробка з ШІ)',
          'додатковий мобільний досвід з React Native та Expo',
        ],
      },
      { group: 'Базове налаштування тестів', items: ['Jest', 'React Testing Library', 'Playwright'] },
    ],
    education: EDUCATION,
    languages: LANGUAGES,
  },
};
