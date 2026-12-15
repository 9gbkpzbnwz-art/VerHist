import type { PortraitAuthenticity } from '../types';

export interface TopicFigurePortrait {
  id: string;
  name: string;
  role: string;
  achievement: string;
  eraId: number;
  topicNumbers: number[];
  linkedLessonId: string;
  linkedLessonIds: string[];
  topicTitles: string[];
  timeframe: string;
  imageUrl: string;
  authenticityLabel: PortraitAuthenticity;
  authenticityNote: string;
  wikiPageTitle: string;
}

export const ALL_TOPIC_PORTRAITS: TopicFigurePortrait[] = [
  {
    "id": "fig-vikentiy_khvoyka",
    "name": "Вікентій Хвойка",
    "role": "Археолог",
    "achievement": "У 1893 р. відкрив трипільську та згодом черняхівську і зарубинецьку культури.",
    "eraId": 1,
    "topicNumbers": [
      1
    ],
    "linkedLessonId": "topic-1",
    "linkedLessonIds": [
      "topic-1"
    ],
    "topicTitles": [
      "Вступ до історії. Стародавня історія України"
    ],
    "timeframe": "1 млн р. тому – IV ст. н. е.",
    "imageUrl": "/assets/portraits/vikentiy_khvoyka.jpg",
    "authenticityLabel": "Автентичне зображення",
    "authenticityNote": "Автентична документальна фотографія з музейного або державного архіву.",
    "wikiPageTitle": "Хвойка Вікентій В'ячеславович"
  },
  {
    "id": "fig-borys_mozolevskyy",
    "name": "Борис Мозолевський",
    "role": "Археолог",
    "achievement": "У 1971 р. знайшов золоту скіфську пектораль у кургані Товста Могила.",
    "eraId": 1,
    "topicNumbers": [
      1
    ],
    "linkedLessonId": "topic-1",
    "linkedLessonIds": [
      "topic-1"
    ],
    "topicTitles": [
      "Вступ до історії. Стародавня історія України"
    ],
    "timeframe": "1 млн р. тому – IV ст. н. е.",
    "imageUrl": "/assets/portraits/borys_mozolevskyy.jpg",
    "authenticityLabel": "Художня реконструкція",
    "authenticityNote": "Пізніший історичний портрет або художньо-наукова реконструкція (прижиттєві портрети доби не збереглися).",
    "wikiPageTitle": "Мозолевський Борис Миколайович"
  },
  {
    "id": "fig-atey",
    "name": "Атей",
    "role": "Цар Великої Скіфії",
    "achievement": "Об’єднав скіфські племена у IV ст. до н. е., карбував власну монету, воював із Філіппом II Македонським.",
    "eraId": 1,
    "topicNumbers": [
      1
    ],
    "linkedLessonId": "topic-1",
    "linkedLessonIds": [
      "topic-1"
    ],
    "topicTitles": [
      "Вступ до історії. Стародавня історія України"
    ],
    "timeframe": "1 млн р. тому – IV ст. н. е.",
    "imageUrl": "/assets/portraits/atey.jpg",
    "authenticityLabel": "Автентичне зображення",
    "authenticityNote": "Автентичне нумізматичне зображення скіфського царя на монеті IV ст. до н. е.",
    "wikiPageTitle": "Атей (цар скіфів)"
  },
  {
    "id": "fig-herodot",
    "name": "Геродот",
    "role": "Давньогрецький історик",
    "achievement": "У праці «Історія» («Мельпомена») детально описав скіфів-орачів, царських скіфів та їхні звичаї.",
    "eraId": 1,
    "topicNumbers": [
      1
    ],
    "linkedLessonId": "topic-1",
    "linkedLessonIds": [
      "topic-1"
    ],
    "topicTitles": [
      "Вступ до історії. Стародавня історія України"
    ],
    "timeframe": "1 млн р. тому – IV ст. н. е.",
    "imageUrl": "/assets/portraits/herodot.jpg",
    "authenticityLabel": "Автентичне зображення",
    "authenticityNote": "Античний мармуровий портретний бюст («батька історії»); класична грецька скульптурна традиція.",
    "wikiPageTitle": "Геродот"
  },
  {
    "id": "fig-knyahynya_olha",
    "name": "Княгиня Ольга",
    "role": "Правителька Русі (945–964)",
    "achievement": "Провела податкову реформу («уроки», «погости»), налагодила дипломатію з Візантією.",
    "eraId": 1,
    "topicNumbers": [
      2
    ],
    "linkedLessonId": "topic-2",
    "linkedLessonIds": [
      "topic-2"
    ],
    "topicTitles": [
      "Русь-Україна (Київська держава): виникнення та розквіт"
    ],
    "timeframe": "IX – середина XI ст.",
    "imageUrl": "/assets/portraits/knyahynya_olha.jpg",
    "authenticityLabel": "Художня реконструкція",
    "authenticityNote": "Пізніший живописний образ (М. Нестеров, 1892 р.); прижиттєві портрети X ст. не збереглися.",
    "wikiPageTitle": "Ольга (княгиня київська)"
  },
  {
    "id": "fig-svyatoslav_ihorovych",
    "name": "Святослав Ігорович",
    "role": "Князь-воїн (964–972)",
    "achievement": "Розгромив Хозарський каганат, провів Дунайські походи.",
    "eraId": 1,
    "topicNumbers": [
      2
    ],
    "linkedLessonId": "topic-2",
    "linkedLessonIds": [
      "topic-2"
    ],
    "topicTitles": [
      "Русь-Україна (Київська держава): виникнення та розквіт"
    ],
    "timeframe": "IX – середина XI ст.",
    "imageUrl": "/assets/portraits/svyatoslav_ihorovych.jpg",
    "authenticityLabel": "Художня реконструкція",
    "authenticityNote": "Пізніший історичний портрет або художньо-наукова реконструкція (прижиттєві портрети доби не збереглися).",
    "wikiPageTitle": "Святослав Ігорович"
  },
  {
    "id": "fig-volodymyr_velykyy",
    "name": "Володимир Великий",
    "role": "Великий князь Київський (980–1015)",
    "achievement": "Охрестив Русь (988), провів адмінреформу (замінив племінних вождів на синів), карбував власні монети.",
    "eraId": 1,
    "topicNumbers": [
      2
    ],
    "linkedLessonId": "topic-2",
    "linkedLessonIds": [
      "topic-2"
    ],
    "topicTitles": [
      "Русь-Україна (Київська держава): виникнення та розквіт"
    ],
    "timeframe": "IX – середина XI ст.",
    "imageUrl": "/assets/portraits/volodymyr_velykyy.jpg",
    "authenticityLabel": "Художня реконструкція",
    "authenticityNote": "Пізніший історичний портрет або художньо-наукова реконструкція (прижиттєві портрети доби не збереглися).",
    "wikiPageTitle": "Володимир Святославич"
  },
  {
    "id": "fig-yaroslav_mudryy",
    "name": "Ярослав Мудрий",
    "role": "Великий князь Київський (1019–1054)",
    "achievement": "Упорядкував «Руську правду», розбив печенігів, звів Софію Київську.",
    "eraId": 1,
    "topicNumbers": [
      2
    ],
    "linkedLessonId": "topic-2",
    "linkedLessonIds": [
      "topic-2"
    ],
    "topicTitles": [
      "Русь-Україна (Київська держава): виникнення та розквіт"
    ],
    "timeframe": "IX – середина XI ст.",
    "imageUrl": "/assets/portraits/yaroslav_mudryy.jpg",
    "authenticityLabel": "Художня реконструкція",
    "authenticityNote": "Наукова пластична реконструкція 1939 р. за черепом із саркофага Софії Київської (М. Герасимов).",
    "wikiPageTitle": "Ярослав Мудрий"
  },
  {
    "id": "fig-ilarion",
    "name": "Іларіон",
    "role": "Митрополит Київський (з 1051)",
    "achievement": "Перший митрополит із місцевого духовенства, автор «Слова про закон і благодать».",
    "eraId": 1,
    "topicNumbers": [
      2
    ],
    "linkedLessonId": "topic-2",
    "linkedLessonIds": [
      "topic-2"
    ],
    "topicTitles": [
      "Русь-Україна (Київська держава): виникнення та розквіт"
    ],
    "timeframe": "IX – середина XI ст.",
    "imageUrl": "/assets/portraits/ilarion.jpg",
    "authenticityLabel": "Художня реконструкція",
    "authenticityNote": "Пізніший історичний портрет або художньо-наукова реконструкція (прижиттєві портрети доби не збереглися).",
    "wikiPageTitle": "Іларіон (митрополит Київський)"
  },
  {
    "id": "fig-volodymyr_monomakh",
    "name": "Володимир Мономах",
    "role": "Князь Київський (1113–1125)",
    "achievement": "Ініціатор з’їздів князів, автор «Повчання дітям» і «Статуту».",
    "eraId": 1,
    "topicNumbers": [
      3
    ],
    "linkedLessonId": "topic-3",
    "linkedLessonIds": [
      "topic-3"
    ],
    "topicTitles": [
      "Русь за роздробленості. Галицько-Волинська держава"
    ],
    "timeframe": "Друга пол. XI – перша пол. XIV ст.",
    "imageUrl": "/assets/portraits/volodymyr_monomakh.jpg",
    "authenticityLabel": "Художня реконструкція",
    "authenticityNote": "Пізніший історичний портрет або художньо-наукова реконструкція (прижиттєві портрети доби не збереглися).",
    "wikiPageTitle": "Володимир Мономах"
  },
  {
    "id": "fig-roman_mstyslavych",
    "name": "Роман Мстиславич",
    "role": "Засновник Галицько-Волинської держави",
    "achievement": "У 1199 р. об’єднав Галичину й Волинь, приборкав галицьке боярство.",
    "eraId": 1,
    "topicNumbers": [
      3
    ],
    "linkedLessonId": "topic-3",
    "linkedLessonIds": [
      "topic-3"
    ],
    "topicTitles": [
      "Русь за роздробленості. Галицько-Волинська держава"
    ],
    "timeframe": "Друга пол. XI – перша пол. XIV ст.",
    "imageUrl": "/assets/portraits/roman_mstyslavych.jpg",
    "authenticityLabel": "Художня реконструкція",
    "authenticityNote": "Пізніший історичний портрет або художньо-наукова реконструкція (прижиттєві портрети доби не збереглися).",
    "wikiPageTitle": "Роман Мстиславич"
  },
  {
    "id": "fig-danylo_halytskyy",
    "name": "Данило Галицький",
    "role": "Король Русі (1238–1264)",
    "achievement": "Переміг під Ярославом (1245), коронувався 1253 р., заклав Холм і Львів.",
    "eraId": 1,
    "topicNumbers": [
      3
    ],
    "linkedLessonId": "topic-3",
    "linkedLessonIds": [
      "topic-3"
    ],
    "topicTitles": [
      "Русь за роздробленості. Галицько-Волинська держава"
    ],
    "timeframe": "Друга пол. XI – перша пол. XIV ст.",
    "imageUrl": "/assets/portraits/danylo_halytskyy.jpg",
    "authenticityLabel": "Художня реконструкція",
    "authenticityNote": "Пізніший історичний портрет або художньо-наукова реконструкція (прижиттєві портрети доби не збереглися).",
    "wikiPageTitle": "Данило Галицький"
  },
  {
    "id": "fig-nestor_litopysets",
    "name": "Нестор Літописець",
    "role": "Чернець Києво-Печерського монастиря",
    "achievement": "Упорядник «Повісті минулих літ» (поч. XII ст.).",
    "eraId": 1,
    "topicNumbers": [
      3
    ],
    "linkedLessonId": "topic-3",
    "linkedLessonIds": [
      "topic-3"
    ],
    "topicTitles": [
      "Русь за роздробленості. Галицько-Волинська держава"
    ],
    "timeframe": "Друга пол. XI – перша пол. XIV ст.",
    "imageUrl": "/assets/portraits/nestor_litopysets.jpg",
    "authenticityLabel": "Художня реконструкція",
    "authenticityNote": "Пізніший історичний портрет або художньо-наукова реконструкція (прижиттєві портрети доби не збереглися).",
    "wikiPageTitle": "Нестор Літописець"
  },
  {
    "id": "fig-olherd",
    "name": "Ольгерд",
    "role": "Великий князь Литовський",
    "achievement": "Розбив татар на Синіх Водах (1362), приєднав Київщину, Поділля та Чернігово-Сіверщину.",
    "eraId": 2,
    "topicNumbers": [
      4
    ],
    "linkedLessonId": "topic-4",
    "linkedLessonIds": [
      "topic-4"
    ],
    "topicTitles": [
      "Українські землі у складі ВКЛ та інших держав"
    ],
    "timeframe": "Друга пол. XIV – перша пол. XVI ст.",
    "imageUrl": "/assets/portraits/olherd.jpg",
    "authenticityLabel": "Художня реконструкція",
    "authenticityNote": "Пізніший історичний портрет або художньо-наукова реконструкція (прижиттєві портрети доби не збереглися).",
    "wikiPageTitle": "Ольгерд"
  },
  {
    "id": "fig-kostyantyn_ostrozkyy",
    "name": "Костянтин Острозький",
    "role": "Князь, великий гетьман литовський",
    "achievement": "У 1514 р. здобув блискучу перемогу над московським військом у битві під Оршею.",
    "eraId": 2,
    "topicNumbers": [
      4
    ],
    "linkedLessonId": "topic-4",
    "linkedLessonIds": [
      "topic-4"
    ],
    "topicTitles": [
      "Українські землі у складі ВКЛ та інших держав"
    ],
    "timeframe": "Друга пол. XIV – перша пол. XVI ст.",
    "imageUrl": "/assets/portraits/kostyantyn_ostrozkyy.jpg",
    "authenticityLabel": "Художня реконструкція",
    "authenticityNote": "Пізніший історичний портрет або художньо-наукова реконструкція (прижиттєві портрети доби не збереглися).",
    "wikiPageTitle": "Костянтин Острозький"
  },
  {
    "id": "fig-yuriy_drohobych",
    "name": "Юрій Дрогобич",
    "role": "Учений, астроном, ректор",
    "achievement": "Опублікував у 1483 р. в Римі першу друковану книгу українського автора («Прогностична оцінка 1483 року»).",
    "eraId": 2,
    "topicNumbers": [
      4
    ],
    "linkedLessonId": "topic-4",
    "linkedLessonIds": [
      "topic-4"
    ],
    "topicTitles": [
      "Українські землі у складі ВКЛ та інших держав"
    ],
    "timeframe": "Друга пол. XIV – перша пол. XVI ст.",
    "imageUrl": "/assets/portraits/yuriy_drohobych.jpg",
    "authenticityLabel": "Художня реконструкція",
    "authenticityNote": "Пізніший історичний портрет або художньо-наукова реконструкція (прижиттєві портрети доби не збереглися).",
    "wikiPageTitle": "Юрій Дрогобич"
  },
  {
    "id": "fig-dmytro_lyubart_hedyminovych",
    "name": "Дмитро (Любарт) Гедимінович",
    "role": "Князь волинський і луцький",
    "achievement": "Розбудував знаменитий Верхній замок у Луцьку (замок Любарта).",
    "eraId": 2,
    "topicNumbers": [
      4
    ],
    "linkedLessonId": "topic-4",
    "linkedLessonIds": [
      "topic-4"
    ],
    "topicTitles": [
      "Українські землі у складі ВКЛ та інших держав"
    ],
    "timeframe": "Друга пол. XIV – перша пол. XVI ст.",
    "imageUrl": "/assets/portraits/dmytro_lyubart_hedyminovych.jpg",
    "authenticityLabel": "Художня реконструкція",
    "authenticityNote": "Пізніший історичний портрет або художньо-наукова реконструкція (прижиттєві портрети доби не збереглися).",
    "wikiPageTitle": "Любарт"
  },
  {
    "id": "fig-dmytro_vyshnevetskyy_bayda",
    "name": "Дмитро Вишневецький (Байда)",
    "role": "Православний князь",
    "achievement": "Збудував у 1556 р. укріплення на о. Мала Хортиця, започаткувавши Запорозьку Січ.",
    "eraId": 2,
    "topicNumbers": [
      5
    ],
    "linkedLessonId": "topic-5",
    "linkedLessonIds": [
      "topic-5"
    ],
    "topicTitles": [
      "Українські землі у складі Речі Посполитої (XVI ст.)"
    ],
    "timeframe": "Друга половина XVI ст.",
    "imageUrl": "/assets/portraits/dmytro_vyshnevetskyy_bayda.jpg",
    "authenticityLabel": "Художня реконструкція",
    "authenticityNote": "Пізніший історичний портрет або художньо-наукова реконструкція (прижиттєві портрети доби не збереглися).",
    "wikiPageTitle": "Дмитро Вишневецький"
  },
  {
    "id": "fig-vasyl_kostyantyn_ostrozkyy",
    "name": "Василь-Костянтин Острозький",
    "role": "Князь, київський воєвода",
    "achievement": "Засновник Острозької академії (1576) та видавець Острозької Біблії (1581), захисник православ’я.",
    "eraId": 2,
    "topicNumbers": [
      5
    ],
    "linkedLessonId": "topic-5",
    "linkedLessonIds": [
      "topic-5"
    ],
    "topicTitles": [
      "Українські землі у складі Речі Посполитої (XVI ст.)"
    ],
    "timeframe": "Друга половина XVI ст.",
    "imageUrl": "/assets/portraits/vasyl_kostyantyn_ostrozkyy.jpg",
    "authenticityLabel": "Автентичне зображення",
    "authenticityNote": "Історичний олійний портрет XVI ст. князя — засновника Острозької академії.",
    "wikiPageTitle": "Костянтин Василь Острозький"
  },
  {
    "id": "fig-ivan_fedorov",
    "name": "Іван Федоров",
    "role": "Першодрукар",
    "achievement": "Видав у Львові «Апостол» і «Буквар» (1574), в Острозі — Острозьку Біблію (1581).",
    "eraId": 2,
    "topicNumbers": [
      5
    ],
    "linkedLessonId": "topic-5",
    "linkedLessonIds": [
      "topic-5"
    ],
    "topicTitles": [
      "Українські землі у складі Речі Посполитої (XVI ст.)"
    ],
    "timeframe": "Друга половина XVI ст.",
    "imageUrl": "/assets/portraits/ivan_fedorov.jpg",
    "authenticityLabel": "Художня реконструкція",
    "authenticityNote": "Пізніший історичний портрет або художньо-наукова реконструкція (прижиттєві портрети доби не збереглися).",
    "wikiPageTitle": "Іван Федоров"
  },
  {
    "id": "fig-severyn_nalyvayko",
    "name": "Северин Наливайко",
    "role": "Козацький ватажок",
    "achievement": "Очолив велике козацько-селянське повстання 1594–1596 рр.",
    "eraId": 2,
    "topicNumbers": [
      5
    ],
    "linkedLessonId": "topic-5",
    "linkedLessonIds": [
      "topic-5"
    ],
    "topicTitles": [
      "Українські землі у складі Речі Посполитої (XVI ст.)"
    ],
    "timeframe": "Друга половина XVI ст.",
    "imageUrl": "/assets/portraits/severyn_nalyvayko.jpg",
    "authenticityLabel": "Художня реконструкція",
    "authenticityNote": "Пізніший історичний портрет або художньо-наукова реконструкція (прижиттєві портрети доби не збереглися).",
    "wikiPageTitle": "Северин Наливайко"
  },
  {
    "id": "fig-ipatiy_potiy",
    "name": "Іпатій Потій",
    "role": "Єпископ, ініціатор унії",
    "achievement": "Один із головних авторів Берестейської унії 1596 р., згодом греко-католицький митрополит.",
    "eraId": 2,
    "topicNumbers": [
      5
    ],
    "linkedLessonId": "topic-5",
    "linkedLessonIds": [
      "topic-5"
    ],
    "topicTitles": [
      "Українські землі у складі Речі Посполитої (XVI ст.)"
    ],
    "timeframe": "Друга половина XVI ст.",
    "imageUrl": "/assets/portraits/ipatiy_potiy.jpg",
    "authenticityLabel": "Художня реконструкція",
    "authenticityNote": "Пізніший історичний портрет або художньо-наукова реконструкція (прижиттєві портрети доби не збереглися).",
    "wikiPageTitle": "Іпатій (Потій)"
  },
  {
    "id": "fig-petro_konashevych_sahaydachnyy",
    "name": "Петро Конашевич-Сагайдачний",
    "role": "Гетьман реєстрового козацтва",
    "achievement": "Організатор успішних морських походів (Кафа, 1616), герой Хотинської війни (1621), захисник православ’я.",
    "eraId": 2,
    "topicNumbers": [
      6
    ],
    "linkedLessonId": "topic-6",
    "linkedLessonIds": [
      "topic-6"
    ],
    "topicTitles": [
      "Українські землі у першій половині XVII ст."
    ],
    "timeframe": "1600–1647 рр.",
    "imageUrl": "/assets/portraits/petro_konashevych_sahaydachnyy.jpg",
    "authenticityLabel": "Художня реконструкція",
    "authenticityNote": "Пізніший історичний портрет або художньо-наукова реконструкція (прижиттєві портрети доби не збереглися).",
    "wikiPageTitle": "Петро Конашевич-Сагайдачний"
  },
  {
    "id": "fig-petro_mohyla",
    "name": "Петро Могила",
    "role": "Митрополит Київський (1632–1647)",
    "achievement": "Домігся легалізації православ’я, заснував Києво-Могилянський колегіум, реформував церкву («Требник»).",
    "eraId": 2,
    "topicNumbers": [
      6
    ],
    "linkedLessonId": "topic-6",
    "linkedLessonIds": [
      "topic-6"
    ],
    "topicTitles": [
      "Українські землі у першій половині XVII ст."
    ],
    "timeframe": "1600–1647 рр.",
    "imageUrl": "/assets/portraits/petro_mohyla.jpg",
    "authenticityLabel": "Автентичне зображення",
    "authenticityNote": "Автентичний прижиттєвий фотопортрет або живописне зображення XIX – поч. XX ст.",
    "wikiPageTitle": "Петро Могила"
  },
  {
    "id": "fig-yov_boretskyy",
    "name": "Йов Борецький",
    "role": "Митрополит Київський (1620–1631)",
    "achievement": "Перший митрополит відновленої 1620 року православної ієрархії.",
    "eraId": 2,
    "topicNumbers": [
      6
    ],
    "linkedLessonId": "topic-6",
    "linkedLessonIds": [
      "topic-6"
    ],
    "topicTitles": [
      "Українські землі у першій половині XVII ст."
    ],
    "timeframe": "1600–1647 рр.",
    "imageUrl": "/assets/portraits/yov_boretskyy.jpg",
    "authenticityLabel": "Художня реконструкція",
    "authenticityNote": "Пізніший історичний портрет або художньо-наукова реконструкція (прижиттєві портрети доби не збереглися).",
    "wikiPageTitle": "Йов (Борецький)"
  },
  {
    "id": "fig-taras_fedorovych_tryasylo",
    "name": "Тарас Федорович (Трясило)",
    "role": "Козацький гетьман",
    "achievement": "Очолив повстання 1630 р., здобув перемогу під Переяславом («Тарасова ніч»).",
    "eraId": 2,
    "topicNumbers": [
      6
    ],
    "linkedLessonId": "topic-6",
    "linkedLessonIds": [
      "topic-6"
    ],
    "topicTitles": [
      "Українські землі у першій половині XVII ст."
    ],
    "timeframe": "1600–1647 рр.",
    "imageUrl": "/assets/portraits/taras_fedorovych_tryasylo.jpg",
    "authenticityLabel": "Художня реконструкція",
    "authenticityNote": "Пізніший історичний портрет або художньо-наукова реконструкція (прижиттєві портрети доби не збереглися).",
    "wikiPageTitle": "Тарас Федорович"
  },
  {
    "id": "fig-bohdan_khmelnytskyy",
    "name": "Богдан Хмельницький",
    "role": "Гетьман Війська Запорозького (1648–1657)",
    "achievement": "Очолив Національно-визвольну війну, творець Української козацької держави.",
    "eraId": 2,
    "topicNumbers": [
      7
    ],
    "linkedLessonId": "topic-7",
    "linkedLessonIds": [
      "topic-7"
    ],
    "topicTitles": [
      "Національно-визвольна війна середини XVII ст."
    ],
    "timeframe": "1648–1657 рр.",
    "imageUrl": "/assets/portraits/bohdan_khmelnytskyy.jpg",
    "authenticityLabel": "Автентичне зображення",
    "authenticityNote": "Автентичний прижиттєвий мідьорит 1651 р. роботи голландського гравера Віллема Гондіуса.",
    "wikiPageTitle": "Богдан Хмельницький"
  },
  {
    "id": "fig-ivan_bohun",
    "name": "Іван Богун",
    "role": "Кальницький і вінницький полковник",
    "achievement": "Організував переправу війська з оточення під Берестечком (1651), відмовився присягати московському царю.",
    "eraId": 2,
    "topicNumbers": [
      7
    ],
    "linkedLessonId": "topic-7",
    "linkedLessonIds": [
      "topic-7"
    ],
    "topicTitles": [
      "Національно-визвольна війна середини XVII ст."
    ],
    "timeframe": "1648–1657 рр.",
    "imageUrl": "/assets/portraits/ivan_bohun.jpg",
    "authenticityLabel": "Художня реконструкція",
    "authenticityNote": "Пізніший історичний портрет або художньо-наукова реконструкція (прижиттєві портрети доби не збереглися).",
    "wikiPageTitle": "Іван Богун"
  },
  {
    "id": "fig-maksym_kryvonis",
    "name": "Максим Кривоніс",
    "role": "Козацький полковник",
    "achievement": "Командував передовими загонами під Корсунем і Пилявцями, здобув Високий Замок у Львові.",
    "eraId": 2,
    "topicNumbers": [
      7
    ],
    "linkedLessonId": "topic-7",
    "linkedLessonIds": [
      "topic-7"
    ],
    "topicTitles": [
      "Національно-визвольна війна середини XVII ст."
    ],
    "timeframe": "1648–1657 рр.",
    "imageUrl": "/assets/portraits/maksym_kryvonis.jpg",
    "authenticityLabel": "Художня реконструкція",
    "authenticityNote": "Світлина меморіальної скульптурної групи (Жовті Води); автентичні прижиттєві портрети XVII ст. не збереглися.",
    "wikiPageTitle": "Максим Кривоніс"
  },
  {
    "id": "fig-tymofiy_khmelnytskyy",
    "name": "Тимофій Хмельницький",
    "role": "Син гетьмана",
    "achievement": "Учасник Батозької битви, одружився з донькою молдавського господаря Розандою Лупул, загинув у Сучаві (1653).",
    "eraId": 2,
    "topicNumbers": [
      7
    ],
    "linkedLessonId": "topic-7",
    "linkedLessonIds": [
      "topic-7"
    ],
    "topicTitles": [
      "Національно-визвольна війна середини XVII ст."
    ],
    "timeframe": "1648–1657 рр.",
    "imageUrl": "/assets/portraits/tymofiy_khmelnytskyy.jpg",
    "authenticityLabel": "Художня реконструкція",
    "authenticityNote": "Пізніший історичний портрет або художньо-наукова реконструкція (прижиттєві портрети доби не збереглися).",
    "wikiPageTitle": "Тиміш Хмельницький"
  },
  {
    "id": "fig-ivan_vyhovskyy",
    "name": "Іван Виговський",
    "role": "Гетьман України (1657–1659)",
    "achievement": "Автор Гадяцького договору, переможець під Конотопом (1659).",
    "eraId": 2,
    "topicNumbers": [
      8
    ],
    "linkedLessonId": "topic-8",
    "linkedLessonIds": [
      "topic-8"
    ],
    "topicTitles": [
      "Козацька Україна наприкінці 50-х – 80-х рр. XVII ст. Руїна"
    ],
    "timeframe": "1657–1687 рр.",
    "imageUrl": "/assets/portraits/ivan_vyhovskyy.jpg",
    "authenticityLabel": "Художня реконструкція",
    "authenticityNote": "Пізніший історичний портрет або художньо-наукова реконструкція (прижиттєві портрети доби не збереглися).",
    "wikiPageTitle": "Іван Виговський"
  },
  {
    "id": "fig-petro_doroshenko",
    "name": "Петро Дорошенко",
    "role": "Гетьман Правобережної України (1665–1676)",
    "achievement": "У 1668 р. тимчасово об’єднав обидва береги Дніпра, відчайдушно боровся проти Андрусівського поділу.",
    "eraId": 2,
    "topicNumbers": [
      8
    ],
    "linkedLessonId": "topic-8",
    "linkedLessonIds": [
      "topic-8"
    ],
    "topicTitles": [
      "Козацька Україна наприкінці 50-х – 80-х рр. XVII ст. Руїна"
    ],
    "timeframe": "1657–1687 рр.",
    "imageUrl": "/assets/portraits/petro_doroshenko.jpg",
    "authenticityLabel": "Художня реконструкція",
    "authenticityNote": "Пізніший історичний портрет або художньо-наукова реконструкція (прижиттєві портрети доби не збереглися).",
    "wikiPageTitle": "Петро Дорошенко"
  },
  {
    "id": "fig-ivan_sirko",
    "name": "Іван Сірко",
    "role": "Кошовий отаман Запорозької Січі",
    "achievement": "Очолював Чортомлицьку Січ, провів понад 50 вдалих походів проти Криму й Османської імперії.",
    "eraId": 2,
    "topicNumbers": [
      8
    ],
    "linkedLessonId": "topic-8",
    "linkedLessonIds": [
      "topic-8"
    ],
    "topicTitles": [
      "Козацька Україна наприкінці 50-х – 80-х рр. XVII ст. Руїна"
    ],
    "timeframe": "1657–1687 рр.",
    "imageUrl": "/assets/portraits/ivan_sirko.jpg",
    "authenticityLabel": "Художня реконструкція",
    "authenticityNote": "Пізніший історичний портрет або художньо-наукова реконструкція (прижиттєві портрети доби не збереглися).",
    "wikiPageTitle": "Іван Сірко"
  },
  {
    "id": "fig-ivan_samoylovych",
    "name": "Іван Самойлович",
    "role": "Гетьман Лівобережжя (1672–1687)",
    "achievement": "Сприяв заселенню Лівобережжя («Великий згін»), уклав Конотопські статті.",
    "eraId": 2,
    "topicNumbers": [
      8
    ],
    "linkedLessonId": "topic-8",
    "linkedLessonIds": [
      "topic-8"
    ],
    "topicTitles": [
      "Козацька Україна наприкінці 50-х – 80-х рр. XVII ст. Руїна"
    ],
    "timeframe": "1657–1687 рр.",
    "imageUrl": "/assets/portraits/ivan_samoylovych.jpg",
    "authenticityLabel": "Художня реконструкція",
    "authenticityNote": "Пізніший історичний портрет або художньо-наукова реконструкція (прижиттєві портрети доби не збереглися).",
    "wikiPageTitle": "Іван Самойлович"
  },
  {
    "id": "fig-ivan_mazepa",
    "name": "Іван Мазепа",
    "role": "Гетьман України (1687–1709)",
    "achievement": "Меценат барокової культури, підняв антиросійське повстання в союзі зі Швецією.",
    "eraId": 2,
    "topicNumbers": [
      9
    ],
    "linkedLessonId": "topic-9",
    "linkedLessonIds": [
      "topic-9"
    ],
    "topicTitles": [
      "Гетьманщина наприкінці XVII – у першій пол. XVIII ст."
    ],
    "timeframe": "1687–1750 рр.",
    "imageUrl": "/assets/portraits/ivan_mazepa.jpg",
    "authenticityLabel": "Автентичне зображення",
    "authenticityNote": "Автентичний історичний портрет початку XVIII ст. (традиція гравюр і олійного живопису доби гетьманства).",
    "wikiPageTitle": "Іван Мазепа"
  },
  {
    "id": "fig-pylyp_orlyk",
    "name": "Пилип Орлик",
    "role": "Гетьман у вигнанні (1710–1742)",
    "achievement": "Автор першої європейської договірної конституції (1710 р.).",
    "eraId": 2,
    "topicNumbers": [
      9
    ],
    "linkedLessonId": "topic-9",
    "linkedLessonIds": [
      "topic-9"
    ],
    "topicTitles": [
      "Гетьманщина наприкінці XVII – у першій пол. XVIII ст."
    ],
    "timeframe": "1687–1750 рр.",
    "imageUrl": "/assets/portraits/pylyp_orlyk.jpg",
    "authenticityLabel": "Автентичне зображення",
    "authenticityNote": "Історичний портрет гетьмана в екзилі — автора Конституції 1710 р.",
    "wikiPageTitle": "Пилип Орлик"
  },
  {
    "id": "fig-pavlo_polubotok",
    "name": "Павло Полуботок",
    "role": "Наказний гетьман (1722–1724)",
    "achievement": "Боровся проти Малоросійської колегії, подав Коломацькі чолобитні, помер у Петропавловській фортеці.",
    "eraId": 2,
    "topicNumbers": [
      9
    ],
    "linkedLessonId": "topic-9",
    "linkedLessonIds": [
      "topic-9"
    ],
    "topicTitles": [
      "Гетьманщина наприкінці XVII – у першій пол. XVIII ст."
    ],
    "timeframe": "1687–1750 рр.",
    "imageUrl": "/assets/portraits/pavlo_polubotok.jpg",
    "authenticityLabel": "Автентичне зображення",
    "authenticityNote": "Автентичний прижиттєвий фотопортрет або живописне зображення XIX – поч. XX ст.",
    "wikiPageTitle": "Павло Полуботок"
  },
  {
    "id": "fig-kost_hordiyenko",
    "name": "Кость Гордієнко",
    "role": "Кошовий отаман Запорозької Січі",
    "achievement": "Привів запорожців на підтримку союзу І. Мазепи з Карлом XII у 1709 р.",
    "eraId": 2,
    "topicNumbers": [
      9
    ],
    "linkedLessonId": "topic-9",
    "linkedLessonIds": [
      "topic-9"
    ],
    "topicTitles": [
      "Гетьманщина наприкінці XVII – у першій пол. XVIII ст."
    ],
    "timeframe": "1687–1750 рр.",
    "imageUrl": "/assets/portraits/kost_hordiyenko.jpg",
    "authenticityLabel": "Художня реконструкція",
    "authenticityNote": "Пізніший історичний портрет або художньо-наукова реконструкція (прижиттєві портрети доби не збереглися).",
    "wikiPageTitle": "Гордієнко Кость"
  },
  {
    "id": "fig-kyrylo_rozumovskyy",
    "name": "Кирило Розумовський",
    "role": "Останній гетьман України (1750–1764)",
    "achievement": "Реформував суди й військо, розбудував Батурин, відстоював спадковість гетьманства.",
    "eraId": 2,
    "topicNumbers": [
      10
    ],
    "linkedLessonId": "topic-10",
    "linkedLessonIds": [
      "topic-10"
    ],
    "topicTitles": [
      "Ліквідація Гетьманщини та Запорозької Січі (XVIII ст.)"
    ],
    "timeframe": "1750–1795 рр.",
    "imageUrl": "/assets/portraits/kyrylo_rozumovskyy.jpg",
    "authenticityLabel": "Автентичне зображення",
    "authenticityNote": "Автентичний прижиттєвий парадний портрет XVIII ст. (Л. Токке).",
    "wikiPageTitle": "Кирило Розумовський"
  },
  {
    "id": "fig-petro_kalnyshevskyy",
    "name": "Петро Калнишевський",
    "role": "Останній кошовий отаман (1765–1775)",
    "achievement": "Розвивав зимівники Січі; після 1775 р. провів 25 років на засланні в Соловецькому монастирі.",
    "eraId": 2,
    "topicNumbers": [
      10
    ],
    "linkedLessonId": "topic-10",
    "linkedLessonIds": [
      "topic-10"
    ],
    "topicTitles": [
      "Ліквідація Гетьманщини та Запорозької Січі (XVIII ст.)"
    ],
    "timeframe": "1750–1795 рр.",
    "imageUrl": "/assets/portraits/petro_kalnyshevskyy.jpg",
    "authenticityLabel": "Автентичне зображення",
    "authenticityNote": "Історичний портрет останнього кошового отамана Запорозької Січі XVIII ст.",
    "wikiPageTitle": "Петро Калнишевський"
  },
  {
    "id": "fig-maksym_zaliznyak",
    "name": "Максим Залізняк",
    "role": "Запорозький козак, керівник Коліївщини (1768 р.)",
    "achievement": "Очолили гайдамацьке повстання на Правобережжі, здобули Умань.",
    "eraId": 2,
    "topicNumbers": [
      10
    ],
    "linkedLessonId": "topic-10",
    "linkedLessonIds": [
      "topic-10"
    ],
    "topicTitles": [
      "Ліквідація Гетьманщини та Запорозької Січі (XVIII ст.)"
    ],
    "timeframe": "1750–1795 рр.",
    "imageUrl": "/assets/portraits/maksym_zaliznyak.jpg",
    "authenticityLabel": "Художня реконструкція",
    "authenticityNote": "Пізніший історичний портрет або художньо-наукова реконструкція (прижиттєві портрети доби не збереглися).",
    "wikiPageTitle": "Максим Залізняк"
  },
  {
    "id": "fig-ivan_honta",
    "name": "Іван Гонта",
    "role": "Сотник надвірних козаків, один із керівників Коліївщини (1768 р.)",
    "achievement": "Очолили гайдамацьке повстання на Правобережжі, здобули Умань.",
    "eraId": 2,
    "topicNumbers": [
      10
    ],
    "linkedLessonId": "topic-10",
    "linkedLessonIds": [
      "topic-10"
    ],
    "topicTitles": [
      "Ліквідація Гетьманщини та Запорозької Січі (XVIII ст.)"
    ],
    "timeframe": "1750–1795 рр.",
    "imageUrl": "/assets/portraits/ivan_honta.jpg",
    "authenticityLabel": "Художня реконструкція",
    "authenticityNote": "Пізніший історичний портрет або художньо-наукова реконструкція (прижиттєві портрети доби не збереглися).",
    "wikiPageTitle": "Іван Ґонта"
  },
  {
    "id": "fig-hryhoriy_skovoroda",
    "name": "Григорій Сковорода",
    "role": "Мандрівний філософ, поет",
    "achievement": "Автор «Саду божественних пісень», вчення про «сродну працю» і нерівну всім рівність.",
    "eraId": 2,
    "topicNumbers": [
      10
    ],
    "linkedLessonId": "topic-10",
    "linkedLessonIds": [
      "topic-10"
    ],
    "topicTitles": [
      "Ліквідація Гетьманщини та Запорозької Січі (XVIII ст.)"
    ],
    "timeframe": "1750–1795 рр.",
    "imageUrl": "/assets/portraits/hryhoriy_skovoroda.jpg",
    "authenticityLabel": "Автентичне зображення",
    "authenticityNote": "Автентичний портрет українського філософа XVIII ст. (традиція прижиттєвих списків).",
    "wikiPageTitle": "Сковорода Григорій Савич"
  },
  {
    "id": "fig-ivan_kotlyarevskyy",
    "name": "Іван Котляревський",
    "role": "Письменник, просвітник",
    "achievement": "Автор «Енеїди» (1798) — першого твору нової української літератури народною мовою.",
    "eraId": 3,
    "topicNumbers": [
      11
    ],
    "linkedLessonId": "topic-11",
    "linkedLessonIds": [
      "topic-11"
    ],
    "topicTitles": [
      "Наддніпрянщина у складі Російської імперії (кін. XVIII – перша пол. XIX ст.)"
    ],
    "timeframe": "1795–1859 рр.",
    "imageUrl": "/assets/portraits/ivan_kotlyarevskyy.jpg",
    "authenticityLabel": "Автентичне зображення",
    "authenticityNote": "Автентичний прижиттєвий портрет початку XIX ст. автора «Енеїди».",
    "wikiPageTitle": "Котляревський Іван Петрович"
  },
  {
    "id": "fig-mykola_kostomarov",
    "name": "Микола Костомаров",
    "role": "Історик, громадський діяч",
    "achievement": "Один із засновників Кирило-Мефодіївського братства, автор «Книги буття українського народу».",
    "eraId": 3,
    "topicNumbers": [
      11
    ],
    "linkedLessonId": "topic-11",
    "linkedLessonIds": [
      "topic-11"
    ],
    "topicTitles": [
      "Наддніпрянщина у складі Російської імперії (кін. XVIII – перша пол. XIX ст.)"
    ],
    "timeframe": "1795–1859 рр.",
    "imageUrl": "/assets/portraits/mykola_kostomarov.jpg",
    "authenticityLabel": "Автентичне зображення",
    "authenticityNote": "Автентичний прижиттєвий фотопортрет або живописне зображення XIX – поч. XX ст.",
    "wikiPageTitle": "Костомаров Микола Іванович"
  },
  {
    "id": "fig-taras_shevchenko",
    "name": "Тарас Шевченко",
    "role": "Поет, художник, мислитель",
    "achievement": "Учасник радикального крила Кирило-Мефодіївського братства, автор «Кобзаря» (1840).",
    "eraId": 3,
    "topicNumbers": [
      11,
      13
    ],
    "linkedLessonId": "topic-11",
    "linkedLessonIds": [
      "topic-11",
      "topic-13"
    ],
    "topicTitles": [
      "Наддніпрянщина у складі Російської імперії (кін. XVIII – перша пол. XIX ст.)",
      "Культура України кінця XVIII – першої половини XIX ст."
    ],
    "timeframe": "1795–1859 рр.",
    "imageUrl": "/assets/portraits/taras_shevchenko.jpg",
    "authenticityLabel": "Автентичне зображення",
    "authenticityNote": "Автентична прижиттєва фотографія 1859 р. (Національний музей Тараса Шевченка).",
    "wikiPageTitle": "Шевченко Тарас Григорович"
  },
  {
    "id": "fig-mykhaylo_maksymovych",
    "name": "Михайло Максимович",
    "role": "Учений, етнограф",
    "achievement": "Перший ректор Київського університету (1834), видавець перших збірок українських народних пісень.",
    "eraId": 3,
    "topicNumbers": [
      11
    ],
    "linkedLessonId": "topic-11",
    "linkedLessonIds": [
      "topic-11"
    ],
    "topicTitles": [
      "Наддніпрянщина у складі Російської імперії (кін. XVIII – перша пол. XIX ст.)"
    ],
    "timeframe": "1795–1859 рр.",
    "imageUrl": "/assets/portraits/mykhaylo_maksymovych.jpg",
    "authenticityLabel": "Автентичне зображення",
    "authenticityNote": "Автентичний прижиттєвий фотопортрет або живописне зображення XIX – поч. XX ст.",
    "wikiPageTitle": "Максимович Михайло Олександрович"
  },
  {
    "id": "fig-markiyan_shashkevych",
    "name": "Маркіян Шашкевич",
    "role": "Духовний лідер «Руської трійці»",
    "achievement": "Ініціатор видання «Русалки Дністрової» (1837), борець за живу народну мову.",
    "eraId": 3,
    "topicNumbers": [
      12
    ],
    "linkedLessonId": "topic-12",
    "linkedLessonIds": [
      "topic-12"
    ],
    "topicTitles": [
      "Західноукраїнські землі в Австрійській імперії (кін. XVIII – перша пол. XIX ст.)"
    ],
    "timeframe": "1772–1849 рр.",
    "imageUrl": "/assets/portraits/markiyan_shashkevych.jpg",
    "authenticityLabel": "Художня реконструкція",
    "authenticityNote": "Пізніший історичний портрет або художньо-наукова реконструкція (прижиттєві портрети доби не збереглися).",
    "wikiPageTitle": "Шашкевич Маркіян Семенович"
  },
  {
    "id": "fig-hryhoriy_yakhymovych",
    "name": "Григорій Яхимович",
    "role": "Єпископ, голова ГРР",
    "achievement": "Очолив Головну руську раду (1848), виступив на захист прав українців Галичини.",
    "eraId": 3,
    "topicNumbers": [
      12
    ],
    "linkedLessonId": "topic-12",
    "linkedLessonIds": [
      "topic-12"
    ],
    "topicTitles": [
      "Західноукраїнські землі в Австрійській імперії (кін. XVIII – перша пол. XIX ст.)"
    ],
    "timeframe": "1772–1849 рр.",
    "imageUrl": "/assets/portraits/hryhoriy_yakhymovych.jpg",
    "authenticityLabel": "Автентичне зображення",
    "authenticityNote": "Автентичний прижиттєвий фотопортрет або живописне зображення XIX – поч. XX ст.",
    "wikiPageTitle": "Григорій (Яхимович)"
  },
  {
    "id": "fig-lukyan_kobylytsya",
    "name": "Лук’ян Кобилиця",
    "role": "Ватажок селянського руху",
    "achievement": "Очолив антикріпосницьке повстання гуцулів на Буковині (1843–1849), обраний депутатом австрійського парламенту.",
    "eraId": 3,
    "topicNumbers": [
      12
    ],
    "linkedLessonId": "topic-12",
    "linkedLessonIds": [
      "topic-12"
    ],
    "topicTitles": [
      "Західноукраїнські землі в Австрійській імперії (кін. XVIII – перша пол. XIX ст.)"
    ],
    "timeframe": "1772–1849 рр.",
    "imageUrl": "/assets/portraits/lukyan_kobylytsya.jpg",
    "authenticityLabel": "Художня реконструкція",
    "authenticityNote": "Пізніший історичний портрет або художньо-наукова реконструкція (прижиттєві портрети доби не збереглися).",
    "wikiPageTitle": "Лук’ян Кобилиця"
  },
  {
    "id": "fig-oleksandr_dukhnovych",
    "name": "Олександр Духнович",
    "role": "Будитель Закарпаття",
    "achievement": "Автор «Я русин був, єсм і буду», засновник культурно-освітніх товариств.",
    "eraId": 3,
    "topicNumbers": [
      12
    ],
    "linkedLessonId": "topic-12",
    "linkedLessonIds": [
      "topic-12"
    ],
    "topicTitles": [
      "Західноукраїнські землі в Австрійській імперії (кін. XVIII – перша пол. XIX ст.)"
    ],
    "timeframe": "1772–1849 рр.",
    "imageUrl": "/assets/portraits/oleksandr_dukhnovych.jpg",
    "authenticityLabel": "Автентичне зображення",
    "authenticityNote": "Автентичний прижиттєвий фотопортрет або живописне зображення XIX – поч. XX ст.",
    "wikiPageTitle": "Духнович Олександр Васильович"
  },
  {
    "id": "fig-vikentiy_beretti",
    "name": "Вікентій Беретті",
    "role": "Архітектор",
    "achievement": "Спроєктував Червоний корпус Київського університету в стилі класицизму.",
    "eraId": 3,
    "topicNumbers": [
      13
    ],
    "linkedLessonId": "topic-13",
    "linkedLessonIds": [
      "topic-13"
    ],
    "topicTitles": [
      "Культура України кінця XVIII – першої половини XIX ст."
    ],
    "timeframe": "1798–1860 рр.",
    "imageUrl": "/assets/portraits/vikentiy_beretti.jpg",
    "authenticityLabel": "Автентичне зображення",
    "authenticityNote": "Автентичний прижиттєвий фотопортрет або живописне зображення XIX – поч. XX ст.",
    "wikiPageTitle": "Беретті Вікентій Іванович"
  },
  {
    "id": "fig-vasyl_tropinin",
    "name": "Василь Тропінін",
    "role": "Художник-портретист",
    "achievement": "Автор відомих полотен «Дівчина з Поділля», «Портрет Устима Кармалюка».",
    "eraId": 3,
    "topicNumbers": [
      13
    ],
    "linkedLessonId": "topic-13",
    "linkedLessonIds": [
      "topic-13"
    ],
    "topicTitles": [
      "Культура України кінця XVIII – першої половини XIX ст."
    ],
    "timeframe": "1798–1860 рр.",
    "imageUrl": "/assets/portraits/vasyl_tropinin.jpg",
    "authenticityLabel": "Автентичне зображення",
    "authenticityNote": "Автентичний прижиттєвий фотопортрет або живописне зображення XIX – поч. XX ст.",
    "wikiPageTitle": "Тропінін Василь Андрійович"
  },
  {
    "id": "fig-hryhoriy_kvitka_osnovyanenko",
    "name": "Григорій Квітка-Основ’яненко",
    "role": "Письменник",
    "achievement": "Основоположник художньої прози нової української літератури («Конотопська відьма», «Маруся»).",
    "eraId": 3,
    "topicNumbers": [
      13
    ],
    "linkedLessonId": "topic-13",
    "linkedLessonIds": [
      "topic-13"
    ],
    "topicTitles": [
      "Культура України кінця XVIII – першої половини XIX ст."
    ],
    "timeframe": "1798–1860 рр.",
    "imageUrl": "/assets/portraits/hryhoriy_kvitka_osnovyanenko.jpg",
    "authenticityLabel": "Автентичне зображення",
    "authenticityNote": "Автентичний прижиттєвий фотопортрет або живописне зображення XIX – поч. XX ст.",
    "wikiPageTitle": "Квітка-Основ'яненко Григорій Федорович"
  },
  {
    "id": "fig-volodymyr_antonovych",
    "name": "Володимир Антонович",
    "role": "Історик, лідер Старої громади",
    "achievement": "Очолював хлопоманів та Київську громаду, засновник київської школи істориків.",
    "eraId": 3,
    "topicNumbers": [
      14
    ],
    "linkedLessonId": "topic-14",
    "linkedLessonIds": [
      "topic-14"
    ],
    "topicTitles": [
      "Наддніпрянська Україна у другій половині XIX ст."
    ],
    "timeframe": "1861–1899 рр.",
    "imageUrl": "/assets/portraits/volodymyr_antonovych.jpg",
    "authenticityLabel": "Автентичне зображення",
    "authenticityNote": "Автентичний прижиттєвий фотопортрет або живописне зображення XIX – поч. XX ст.",
    "wikiPageTitle": "Антонович Володимир Боніфатійович"
  },
  {
    "id": "fig-pavlo_chubynskyy",
    "name": "Павло Чубинський",
    "role": "Етнограф, громадський діяч",
    "achievement": "Автор тексту Державного Гімну «Ще не вмерла Україна» (1862), очолював експедиції.",
    "eraId": 3,
    "topicNumbers": [
      14
    ],
    "linkedLessonId": "topic-14",
    "linkedLessonIds": [
      "topic-14"
    ],
    "topicTitles": [
      "Наддніпрянська Україна у другій половині XIX ст."
    ],
    "timeframe": "1861–1899 рр.",
    "imageUrl": "/assets/portraits/pavlo_chubynskyy.jpg",
    "authenticityLabel": "Автентичне зображення",
    "authenticityNote": "Автентичний прижиттєвий фотопортрет або живописне зображення XIX – поч. XX ст.",
    "wikiPageTitle": "Чубинський Павло Платонович"
  },
  {
    "id": "fig-mykhaylo_drahomanov",
    "name": "Михайло Драгоманов",
    "role": "Мислитель, історик, публіцист",
    "achievement": "Ідеолог українського соціалізму й федералізму, видавав у Женеві збірник «Громада».",
    "eraId": 3,
    "topicNumbers": [
      14
    ],
    "linkedLessonId": "topic-14",
    "linkedLessonIds": [
      "topic-14"
    ],
    "topicTitles": [
      "Наддніпрянська Україна у другій половині XIX ст."
    ],
    "timeframe": "1861–1899 рр.",
    "imageUrl": "/assets/portraits/mykhaylo_drahomanov.jpg",
    "authenticityLabel": "Автентичне зображення",
    "authenticityNote": "Автентичний прижиттєвий фотопортрет або живописне зображення XIX – поч. XX ст.",
    "wikiPageTitle": "Драгоманов Михайло Петрович"
  },
  {
    "id": "fig-mykola_tereshchenko",
    "name": "Микола Терещенко",
    "role": "Підприємець, меценат",
    "achievement": "Цукрозаводчик, фінансував лікарні, школи, музеї та культурні установи Києва й Глухова.",
    "eraId": 3,
    "topicNumbers": [
      14
    ],
    "linkedLessonId": "topic-14",
    "linkedLessonIds": [
      "topic-14"
    ],
    "topicTitles": [
      "Наддніпрянська Україна у другій половині XIX ст."
    ],
    "timeframe": "1861–1899 рр.",
    "imageUrl": "/assets/portraits/mykola_tereshchenko.jpg",
    "authenticityLabel": "Автентичне зображення",
    "authenticityNote": "Автентичний прижиттєвий фотопортрет або живописне зображення XIX – поч. XX ст.",
    "wikiPageTitle": "Терещенко Микола Іванович"
  },
  {
    "id": "fig-ivan_franko",
    "name": "Іван Франко",
    "role": "Письменник, мислитель, політик",
    "achievement": "Співзасновник РУРП (1890), автор «Каменярів», активний діяч НТШ та УНДП.",
    "eraId": 3,
    "topicNumbers": [
      15
    ],
    "linkedLessonId": "topic-15",
    "linkedLessonIds": [
      "topic-15"
    ],
    "topicTitles": [
      "Західноукраїнські землі у складі Австро-Угорщини (друга пол. XIX ст.)"
    ],
    "timeframe": "1860–1899 рр.",
    "imageUrl": "/assets/portraits/ivan_franko.jpg",
    "authenticityLabel": "Автентичне зображення",
    "authenticityNote": "Автентична прижиттєва світлина 1886 р. (Музей Івана Франка у Львові).",
    "wikiPageTitle": "Франко Іван Якович"
  },
  {
    "id": "fig-yulian_bachynskyy",
    "name": "Юліан Бачинський",
    "role": "Публіцист, громадський діяч",
    "achievement": "У праці «Україна irredenta» (1895) науково обґрунтував потребу політичної незалежності України.",
    "eraId": 3,
    "topicNumbers": [
      15
    ],
    "linkedLessonId": "topic-15",
    "linkedLessonIds": [
      "topic-15"
    ],
    "topicTitles": [
      "Західноукраїнські землі у складі Австро-Угорщини (друга пол. XIX ст.)"
    ],
    "timeframe": "1860–1899 рр.",
    "imageUrl": "/assets/portraits/yulian_bachynskyy.jpg",
    "authenticityLabel": "Автентичне зображення",
    "authenticityNote": "Автентичний прижиттєвий фотопортрет або живописне зображення XIX – поч. XX ст.",
    "wikiPageTitle": "Бачинський Юліан Олександрович"
  },
  {
    "id": "fig-anatol_vakhnyanyn",
    "name": "Анатоль Вахнянин",
    "role": "Композитор, громадський діяч",
    "achievement": "Перший голова товариства «Просвіта» (1868).",
    "eraId": 3,
    "topicNumbers": [
      15
    ],
    "linkedLessonId": "topic-15",
    "linkedLessonIds": [
      "topic-15"
    ],
    "topicTitles": [
      "Західноукраїнські землі у складі Австро-Угорщини (друга пол. XIX ст.)"
    ],
    "timeframe": "1860–1899 рр.",
    "imageUrl": "/assets/portraits/anatol_vakhnyanyn.jpg",
    "authenticityLabel": "Автентичне зображення",
    "authenticityNote": "Автентичний прижиттєвий фотопортрет або живописне зображення XIX – поч. XX ст.",
    "wikiPageTitle": "Вахнянин Анатоль Климентійович"
  },
  {
    "id": "fig-vasyl_nahirnyy",
    "name": "Василь Нагірний",
    "role": "Архітектор, організатор кооперації",
    "achievement": "Засновник «Народної торговлі» — першої української споживчої кооперації в Галичині.",
    "eraId": 3,
    "topicNumbers": [
      15
    ],
    "linkedLessonId": "topic-15",
    "linkedLessonIds": [
      "topic-15"
    ],
    "topicTitles": [
      "Західноукраїнські землі у складі Австро-Угорщини (друга пол. XIX ст.)"
    ],
    "timeframe": "1860–1899 рр.",
    "imageUrl": "/assets/portraits/vasyl_nahirnyy.jpg",
    "authenticityLabel": "Автентичне зображення",
    "authenticityNote": "Автентичний прижиттєвий фотопортрет або живописне зображення XIX – поч. XX ст.",
    "wikiPageTitle": "Нагірний Василь Степанович"
  },
  {
    "id": "fig-mykola_lysenko",
    "name": "Микола Лисенко",
    "role": "Композитор, диригент",
    "achievement": "Основоположник української класичної музики, автор «Тараса Бульби» і «Молитви за Україну».",
    "eraId": 3,
    "topicNumbers": [
      16
    ],
    "linkedLessonId": "topic-16",
    "linkedLessonIds": [
      "topic-16"
    ],
    "topicTitles": [
      "Культура України у другій половині XIX – на початку XX ст."
    ],
    "timeframe": "1861–1914 рр.",
    "imageUrl": "/assets/portraits/mykola_lysenko.jpg",
    "authenticityLabel": "Автентичне зображення",
    "authenticityNote": "Автентичний прижиттєвий фотопортрет або живописне зображення XIX – поч. XX ст.",
    "wikiPageTitle": "Лисенко Микола Віталійович"
  },
  {
    "id": "fig-mariya_zankovetska",
    "name": "Марія Заньковецька",
    "role": "Актриса «Театру корифеїв»",
    "achievement": "Зірка української сцени, прославилася ролями у п’єсах «Наталка Полтавка», «Безталанна».",
    "eraId": 3,
    "topicNumbers": [
      16
    ],
    "linkedLessonId": "topic-16",
    "linkedLessonIds": [
      "topic-16"
    ],
    "topicTitles": [
      "Культура України у другій половині XIX – на початку XX ст."
    ],
    "timeframe": "1861–1914 рр.",
    "imageUrl": "/assets/portraits/mariya_zankovetska.jpg",
    "authenticityLabel": "Автентичне зображення",
    "authenticityNote": "Автентичний прижиттєвий фотопортрет або живописне зображення XIX – поч. XX ст.",
    "wikiPageTitle": "Заньковецька Марія Костянтинівна"
  },
  {
    "id": "fig-vasyl_krychevskyy",
    "name": "Василь Кричевський",
    "role": "Архітектор, графік",
    "achievement": "Творець українського архітектурного модерну (Будинок земства в Полтаві) та автор проєкту малого Герба УНР (1918).",
    "eraId": 3,
    "topicNumbers": [
      16
    ],
    "linkedLessonId": "topic-16",
    "linkedLessonIds": [
      "topic-16"
    ],
    "topicTitles": [
      "Культура України у другій половині XIX – на початку XX ст."
    ],
    "timeframe": "1861–1914 рр.",
    "imageUrl": "/assets/portraits/vasyl_krychevskyy.jpg",
    "authenticityLabel": "Автентичне зображення",
    "authenticityNote": "Автентичний прижиттєвий фотопортрет або живописне зображення XIX – поч. XX ст.",
    "wikiPageTitle": "Кричевський Василь Григорович"
  },
  {
    "id": "fig-solomiya_krushelnytska",
    "name": "Соломія Крушельницька",
    "role": "Оперна співачка",
    "achievement": "Тріумфувала на провідних сценах світу (зокрема врятувала «Мадам Баттерфляй» Пуччіні), популяризувала українські пісні.",
    "eraId": 3,
    "topicNumbers": [
      16
    ],
    "linkedLessonId": "topic-16",
    "linkedLessonIds": [
      "topic-16"
    ],
    "topicTitles": [
      "Культура України у другій половині XIX – на початку XX ст."
    ],
    "timeframe": "1861–1914 рр.",
    "imageUrl": "/assets/portraits/solomiya_krushelnytska.jpg",
    "authenticityLabel": "Автентичне зображення",
    "authenticityNote": "Автентичний прижиттєвий фотопортрет або живописне зображення XIX – поч. XX ст.",
    "wikiPageTitle": "Крушельницька Соломія Амвросіївна"
  },
  {
    "id": "fig-mykola_mikhnovskyy",
    "name": "Микола Міхновський",
    "role": "Адвокат, політичний діяч",
    "achievement": "Автор брошури «Самостійна Україна» (1900), ідеолог українського самостійництва та засновник УНП (1902).",
    "eraId": 3,
    "topicNumbers": [
      17
    ],
    "linkedLessonId": "topic-17",
    "linkedLessonIds": [
      "topic-17"
    ],
    "topicTitles": [
      "Наддніпрянська Україна на початку XX ст."
    ],
    "timeframe": "1900–1914 рр.",
    "imageUrl": "/assets/portraits/mykola_mikhnovskyy.jpg",
    "authenticityLabel": "Автентичне зображення",
    "authenticityNote": "Автентичний прижиттєвий фотопортрет або живописне зображення XIX – поч. XX ст.",
    "wikiPageTitle": "Міхновський Микола Іванович"
  },
  {
    "id": "fig-yevhen_chykalenko",
    "name": "Євген Чикаленко",
    "role": "Меценат, видавець",
    "achievement": "Головний спонсор газети «Рада» та діяч ТУП («Любити Україну не тільки до глибини душі, а й до глибини кишені»).",
    "eraId": 3,
    "topicNumbers": [
      17
    ],
    "linkedLessonId": "topic-17",
    "linkedLessonIds": [
      "topic-17"
    ],
    "topicTitles": [
      "Наддніпрянська Україна на початку XX ст."
    ],
    "timeframe": "1900–1914 рр.",
    "imageUrl": "/assets/portraits/yevhen_chykalenko.jpg",
    "authenticityLabel": "Автентичне зображення",
    "authenticityNote": "Автентичний прижиттєвий фотопортрет або живописне зображення XIX – поч. XX ст.",
    "wikiPageTitle": "Чикаленко Євген Харлампійович"
  },
  {
    "id": "fig-illya_shrah",
    "name": "Ілля Шраг",
    "role": "Адвокат, депутат",
    "achievement": "Очолив Українську парламентську громаду в I Державній думі (1906).",
    "eraId": 3,
    "topicNumbers": [
      17
    ],
    "linkedLessonId": "topic-17",
    "linkedLessonIds": [
      "topic-17"
    ],
    "topicTitles": [
      "Наддніпрянська Україна на початку XX ст."
    ],
    "timeframe": "1900–1914 рр.",
    "imageUrl": "/assets/portraits/illya_shrah.jpg",
    "authenticityLabel": "Автентичне зображення",
    "authenticityNote": "Автентичний прижиттєвий фотопортрет або живописне зображення XIX – поч. XX ст.",
    "wikiPageTitle": "Шраг Ілля Людвигович"
  },
  {
    "id": "fig-borys_hrinchenko",
    "name": "Борис Грінченко",
    "role": "Письменник, мовознавець",
    "achievement": "Упорядкував 4-томний «Словарь української мови» (1907–1909), очолював Київську «Просвіту».",
    "eraId": 3,
    "topicNumbers": [
      17
    ],
    "linkedLessonId": "topic-17",
    "linkedLessonIds": [
      "topic-17"
    ],
    "topicTitles": [
      "Наддніпрянська Україна на початку XX ст."
    ],
    "timeframe": "1900–1914 рр.",
    "imageUrl": "/assets/portraits/borys_hrinchenko.jpg",
    "authenticityLabel": "Автентичне зображення",
    "authenticityNote": "Автентичний прижиттєвий фотопортрет або живописне зображення XIX – поч. XX ст.",
    "wikiPageTitle": "Грінченко Борис Дмитрович"
  },
  {
    "id": "fig-andrey_sheptytskyy",
    "name": "Андрей Шептицький",
    "role": "Митрополит Галицький УГКЦ (1901–1944)",
    "achievement": "Духовний лідер і меценат, засновник Національного музею у Львові, захисник освіти й кооперації.",
    "eraId": 3,
    "topicNumbers": [
      18
    ],
    "linkedLessonId": "topic-18",
    "linkedLessonIds": [
      "topic-18"
    ],
    "topicTitles": [
      "Західноукраїнські землі у складі Австро-Угорщини на поч. XX ст."
    ],
    "timeframe": "1900–1914 рр.",
    "imageUrl": "/assets/portraits/andrey_sheptytskyy.jpg",
    "authenticityLabel": "Автентичне зображення",
    "authenticityNote": "Автентичний прижиттєвий фотопортрет або живописне зображення XIX – поч. XX ст.",
    "wikiPageTitle": "Андрей (Шептицький)"
  },
  {
    "id": "fig-kyrylo_trylovskyy",
    "name": "Кирило Трильовський",
    "role": "Громадсько-політичний діяч",
    "achievement": "Засновник масового фізкультурно-протипожежного та стрілецького руху «Січ» (1900).",
    "eraId": 3,
    "topicNumbers": [
      18
    ],
    "linkedLessonId": "topic-18",
    "linkedLessonIds": [
      "topic-18"
    ],
    "topicTitles": [
      "Західноукраїнські землі у складі Австро-Угорщини на поч. XX ст."
    ],
    "timeframe": "1900–1914 рр.",
    "imageUrl": "/assets/portraits/kyrylo_trylovskyy.jpg",
    "authenticityLabel": "Автентичне зображення",
    "authenticityNote": "Автентичний прижиттєвий фотопортрет або живописне зображення XIX – поч. XX ст.",
    "wikiPageTitle": "Трильовський Кирило Йосифович"
  },
  {
    "id": "fig-ivan_boberskyy",
    "name": "Іван Боберський",
    "role": "Педагог, «батько українського тіловиховання»",
    "achievement": "Очолив спортивно-патріотичне товариство «Сокіл» у Львові, автор української спортивної термінології.",
    "eraId": 3,
    "topicNumbers": [
      18
    ],
    "linkedLessonId": "topic-18",
    "linkedLessonIds": [
      "topic-18"
    ],
    "topicTitles": [
      "Західноукраїнські землі у складі Австро-Угорщини на поч. XX ст."
    ],
    "timeframe": "1900–1914 рр.",
    "imageUrl": "/assets/portraits/ivan_boberskyy.jpg",
    "authenticityLabel": "Автентичне зображення",
    "authenticityNote": "Автентичний прижиттєвий фотопортрет або живописне зображення XIX – поч. XX ст.",
    "wikiPageTitle": "Боберський Іван Миколайович"
  },
  {
    "id": "fig-kost_levytskyy",
    "name": "Кость Левицький",
    "role": "Політик, правник",
    "achievement": "Один із лідерів УНДП, організатор кооперативного руху, голова Головної української ради (1914).",
    "eraId": 3,
    "topicNumbers": [
      18,
      19
    ],
    "linkedLessonId": "topic-18",
    "linkedLessonIds": [
      "topic-18",
      "topic-19"
    ],
    "topicTitles": [
      "Західноукраїнські землі у складі Австро-Угорщини на поч. XX ст.",
      "Україна в роки Першої світової війни"
    ],
    "timeframe": "1900–1914 рр.",
    "imageUrl": "/assets/portraits/kost_levytskyy.jpg",
    "authenticityLabel": "Автентичне зображення",
    "authenticityNote": "Автентичний прижиттєвий фотопортрет або живописне зображення XIX – поч. XX ст.",
    "wikiPageTitle": "Левицький Кость Антонович"
  },
  {
    "id": "fig-dmytro_vitovskyy",
    "name": "Дмитро Вітовський",
    "role": "Офіцер УСС, військовий діяч",
    "achievement": "Сотник УСС, провів культурно-просвітню роботу на Волині, пізніше — командир Листопадового чину (1918).",
    "eraId": 4,
    "topicNumbers": [
      19,
      21
    ],
    "linkedLessonId": "topic-19",
    "linkedLessonIds": [
      "topic-19",
      "topic-21"
    ],
    "topicTitles": [
      "Україна в роки Першої світової війни",
      "Українська Держава П. Скоропадського та Директорія УНР"
    ],
    "timeframe": "1914–1917 рр.",
    "imageUrl": "/assets/portraits/dmytro_vitovskyy.jpg",
    "authenticityLabel": "Автентичне зображення",
    "authenticityNote": "Автентична документальна фотографія з музейного або державного архіву.",
    "wikiPageTitle": "Вітовський Дмитро Дмитрович (батько)"
  },
  {
    "id": "fig-mykhaylo_halushchynskyy",
    "name": "Михайло Галущинський",
    "role": "Перший комендант УСС",
    "achievement": "Очолював легіон УСС під час розгортання формування в 1914–1915 рр.",
    "eraId": 4,
    "topicNumbers": [
      19
    ],
    "linkedLessonId": "topic-19",
    "linkedLessonIds": [
      "topic-19"
    ],
    "topicTitles": [
      "Україна в роки Першої світової війни"
    ],
    "timeframe": "1914–1917 рр.",
    "imageUrl": "/assets/portraits/mykhaylo_halushchynskyy.jpg",
    "authenticityLabel": "Автентичне зображення",
    "authenticityNote": "Автентична документальна фотографія з музейного або державного архіву.",
    "wikiPageTitle": "Галущинський Михайло Миколайович"
  },
  {
    "id": "fig-olena_stepaniv",
    "name": "Олена Степанів",
    "role": "Хорунжа УСС",
    "achievement": "Перша в світі жінка-офіцер у модерній регулярній армії, учасниця боїв на горі Маківка.",
    "eraId": 4,
    "topicNumbers": [
      19
    ],
    "linkedLessonId": "topic-19",
    "linkedLessonIds": [
      "topic-19"
    ],
    "topicTitles": [
      "Україна в роки Першої світової війни"
    ],
    "timeframe": "1914–1917 рр.",
    "imageUrl": "/assets/portraits/olena_stepaniv.jpg",
    "authenticityLabel": "Автентичне зображення",
    "authenticityNote": "Автентична документальна фотографія з музейного або державного архіву.",
    "wikiPageTitle": "Степанів Олена Іванівна"
  },
  {
    "id": "fig-mykhaylo_hrushevskyy",
    "name": "Михайло Грушевський",
    "role": "Голова Української Центральної Ради",
    "achievement": "Ідейний лідер УЦР, творець української парламентської республіки.",
    "eraId": 4,
    "topicNumbers": [
      20
    ],
    "linkedLessonId": "topic-20",
    "linkedLessonIds": [
      "topic-20"
    ],
    "topicTitles": [
      "Початок Української революції. Центральна Рада"
    ],
    "timeframe": "Березень 1917 – квітень 1918 рр.",
    "imageUrl": "/assets/portraits/mykhaylo_hrushevskyy.jpg",
    "authenticityLabel": "Автентичне зображення",
    "authenticityNote": "Автентична документальна фотографія з музейного або державного архіву.",
    "wikiPageTitle": "Грушевський Михайло Сергійович"
  },
  {
    "id": "fig-volodymyr_vynnychenko",
    "name": "Володимир Винниченко",
    "role": "Голова Генерального Секретаріату",
    "achievement": "Автор ключових текстів Універсалів, очолював перший український уряд 1917 р.",
    "eraId": 4,
    "topicNumbers": [
      20
    ],
    "linkedLessonId": "topic-20",
    "linkedLessonIds": [
      "topic-20"
    ],
    "topicTitles": [
      "Початок Української революції. Центральна Рада"
    ],
    "timeframe": "Березень 1917 – квітень 1918 рр.",
    "imageUrl": "/assets/portraits/volodymyr_vynnychenko.jpg",
    "authenticityLabel": "Автентичне зображення",
    "authenticityNote": "Автентична документальна фотографія з музейного або державного архіву.",
    "wikiPageTitle": "Винниченко Володимир Кирилович"
  },
  {
    "id": "fig-symon_petlyura",
    "name": "Симон Петлюра",
    "role": "Генеральний секретар військових справ",
    "achievement": "Організатор українізації армії, керівник оборони УНР, отаман Гайдамацького коша Слобідської України.",
    "eraId": 4,
    "topicNumbers": [
      20,
      22
    ],
    "linkedLessonId": "topic-20",
    "linkedLessonIds": [
      "topic-20",
      "topic-22"
    ],
    "topicTitles": [
      "Початок Української революції. Центральна Рада",
      "Боротьба за відновлення державності (1919–1921 рр.)"
    ],
    "timeframe": "Березень 1917 – квітень 1918 рр.",
    "imageUrl": "/assets/portraits/symon_petlyura.jpg",
    "authenticityLabel": "Автентичне зображення",
    "authenticityNote": "Автентична документальна фотографія з музейного або державного архіву.",
    "wikiPageTitle": "Петлюра Симон Васильович"
  },
  {
    "id": "fig-petro_bolbochan",
    "name": "Петро Болбочан",
    "role": "Полковник Армії УНР",
    "achievement": "У квітні 1918 р. очолив переможний Кримський похід, визволив Сімферополь і Севастополь від більшовиків.",
    "eraId": 4,
    "topicNumbers": [
      20
    ],
    "linkedLessonId": "topic-20",
    "linkedLessonIds": [
      "topic-20"
    ],
    "topicTitles": [
      "Початок Української революції. Центральна Рада"
    ],
    "timeframe": "Березень 1917 – квітень 1918 рр.",
    "imageUrl": "/assets/portraits/petro_bolbochan.jpg",
    "authenticityLabel": "Автентичне зображення",
    "authenticityNote": "Автентична документальна фотографія з музейного або державного архіву.",
    "wikiPageTitle": "Болбочан Петро Федорович"
  },
  {
    "id": "fig-pavlo_skoropadskyy",
    "name": "Павло Скоропадський",
    "role": "Гетьман Української Держави (1918)",
    "achievement": "Стабілізував державний апарат і фінанси, заснував УАН, мережу гімназій та університетів.",
    "eraId": 4,
    "topicNumbers": [
      21
    ],
    "linkedLessonId": "topic-21",
    "linkedLessonIds": [
      "topic-21"
    ],
    "topicTitles": [
      "Українська Держава П. Скоропадського та Директорія УНР"
    ],
    "timeframe": "Квітень 1918 – осінь 1919 рр.",
    "imageUrl": "/assets/portraits/pavlo_skoropadskyy.jpg",
    "authenticityLabel": "Автентичне зображення",
    "authenticityNote": "Автентична документальна фотографія з музейного або державного архіву.",
    "wikiPageTitle": "Скоропадський Павло Петрович"
  },
  {
    "id": "fig-volodymyr_vernadskyy",
    "name": "Володимир Вернадський",
    "role": "Науковець, філософ",
    "achievement": "Перший президент Української академії наук (1918).",
    "eraId": 4,
    "topicNumbers": [
      21
    ],
    "linkedLessonId": "topic-21",
    "linkedLessonIds": [
      "topic-21"
    ],
    "topicTitles": [
      "Українська Держава П. Скоропадського та Директорія УНР"
    ],
    "timeframe": "Квітень 1918 – осінь 1919 рр.",
    "imageUrl": "/assets/portraits/volodymyr_vernadskyy.jpg",
    "authenticityLabel": "Автентичне зображення",
    "authenticityNote": "Автентична документальна фотографія з музейного або державного архіву.",
    "wikiPageTitle": "Вернадський Володимир Іванович"
  },
  {
    "id": "fig-yevhen_petrushevych",
    "name": "Євген Петрушевич",
    "role": "Президент ЗУНР",
    "achievement": "Очолив Українську Національну Раду ЗУНР, з червня 1919 р. — диктатор ЗУНР.",
    "eraId": 4,
    "topicNumbers": [
      21
    ],
    "linkedLessonId": "topic-21",
    "linkedLessonIds": [
      "topic-21"
    ],
    "topicTitles": [
      "Українська Держава П. Скоропадського та Директорія УНР"
    ],
    "timeframe": "Квітень 1918 – осінь 1919 рр.",
    "imageUrl": "/assets/portraits/yevhen_petrushevych.jpg",
    "authenticityLabel": "Автентичне зображення",
    "authenticityNote": "Автентична документальна фотографія з музейного або державного архіву.",
    "wikiPageTitle": "Петрушевич Євген Омелянович"
  },
  {
    "id": "fig-mykhaylo_omelyanovych_pavlenko",
    "name": "Михайло Омелянович-Павленко",
    "role": "Командувач Армії УНР",
    "achievement": "Провів успішний Перший Зимовий похід (1919–1920), зберіг боєздатну українську армію.",
    "eraId": 4,
    "topicNumbers": [
      22
    ],
    "linkedLessonId": "topic-22",
    "linkedLessonIds": [
      "topic-22"
    ],
    "topicTitles": [
      "Боротьба за відновлення державності (1919–1921 рр.)"
    ],
    "timeframe": "Осінь 1919 – 1921 рр.",
    "imageUrl": "/assets/portraits/mykhaylo_omelyanovych_pavlenko.jpg",
    "authenticityLabel": "Автентичне зображення",
    "authenticityNote": "Автентична документальна фотографія з музейного або державного архіву.",
    "wikiPageTitle": "Омелянович-Павленко Михайло Володимирович"
  },
  {
    "id": "fig-nestor_makhno",
    "name": "Нестор Махно",
    "role": "Керівник селянського анархістського руху",
    "achievement": "Створив Революційну повстанську армію, воював проти гетьманців, білогвардійців Денікіна і Врангеля, згодом проти більшовиків.",
    "eraId": 4,
    "topicNumbers": [
      22
    ],
    "linkedLessonId": "topic-22",
    "linkedLessonIds": [
      "topic-22"
    ],
    "topicTitles": [
      "Боротьба за відновлення державності (1919–1921 рр.)"
    ],
    "timeframe": "Осінь 1919 – 1921 рр.",
    "imageUrl": "/assets/portraits/nestor_makhno.jpg",
    "authenticityLabel": "Автентичне зображення",
    "authenticityNote": "Автентична документальна фотографія з музейного або державного архіву.",
    "wikiPageTitle": "Махно Нестор Іванович"
  },
  {
    "id": "fig-yuriy_tyutyunnyk",
    "name": "Юрій Тютюнник",
    "role": "Генерал-хорунжий Армії УНР",
    "achievement": "Очолив Другий Зимовий похід (листопад 1921 р.).",
    "eraId": 4,
    "topicNumbers": [
      22
    ],
    "linkedLessonId": "topic-22",
    "linkedLessonIds": [
      "topic-22"
    ],
    "topicTitles": [
      "Боротьба за відновлення державності (1919–1921 рр.)"
    ],
    "timeframe": "Осінь 1919 – 1921 рр.",
    "imageUrl": "/assets/portraits/yuriy_tyutyunnyk.jpg",
    "authenticityLabel": "Автентичне зображення",
    "authenticityNote": "Автентична документальна фотографія з музейного або державного архіву.",
    "wikiPageTitle": "Тютюнник Юрій Йосипович"
  },
  {
    "id": "fig-mykola_skrypnyk",
    "name": "Микола Скрипник",
    "role": "Нарком освіти УСРР (1927–1933)",
    "achievement": "Найактивніший організатор українізації освіти, преси та харківського правопису 1928 р.",
    "eraId": 5,
    "topicNumbers": [
      23
    ],
    "linkedLessonId": "topic-23",
    "linkedLessonIds": [
      "topic-23"
    ],
    "topicTitles": [
      "УСРР в умовах НЕПу та українізації"
    ],
    "timeframe": "1921–1928 рр.",
    "imageUrl": "/assets/portraits/mykola_skrypnyk.jpg",
    "authenticityLabel": "Автентичне зображення",
    "authenticityNote": "Автентична документальна фотографія з музейного або державного архіву.",
    "wikiPageTitle": "Скрипник Микола Олексійович"
  },
  {
    "id": "fig-mykola_khvylovyy",
    "name": "Микола Хвильовий",
    "role": "Письменник, публіцист",
    "achievement": "Лідер ВАПЛІТЕ, автор гасла «Геть від Москви!» у літературній дискусії.",
    "eraId": 5,
    "topicNumbers": [
      23
    ],
    "linkedLessonId": "topic-23",
    "linkedLessonIds": [
      "topic-23"
    ],
    "topicTitles": [
      "УСРР в умовах НЕПу та українізації"
    ],
    "timeframe": "1921–1928 рр.",
    "imageUrl": "/assets/portraits/mykola_khvylovyy.jpg",
    "authenticityLabel": "Автентичне зображення",
    "authenticityNote": "Автентична документальна фотографія з музейного або державного архіву.",
    "wikiPageTitle": "Микола Хвильовий"
  },
  {
    "id": "fig-les_kurbas",
    "name": "Лесь Курбас",
    "role": "Режисер-новатор",
    "achievement": "Засновник авангардного театру «Березіль» у Києві й Харкові.",
    "eraId": 5,
    "topicNumbers": [
      23
    ],
    "linkedLessonId": "topic-23",
    "linkedLessonIds": [
      "topic-23"
    ],
    "topicTitles": [
      "УСРР в умовах НЕПу та українізації"
    ],
    "timeframe": "1921–1928 рр.",
    "imageUrl": "/assets/portraits/les_kurbas.jpg",
    "authenticityLabel": "Автентичне зображення",
    "authenticityNote": "Автентична документальна фотографія з музейного або державного архіву.",
    "wikiPageTitle": "Лесь Курбас"
  },
  {
    "id": "fig-oleksandr_dovzhenko",
    "name": "Олександр Довженко",
    "role": "Кінорежисер",
    "achievement": "Творець шедеврів українського поетичного німого кіно («Звенигора», «Земля»).",
    "eraId": 5,
    "topicNumbers": [
      23
    ],
    "linkedLessonId": "topic-23",
    "linkedLessonIds": [
      "topic-23"
    ],
    "topicTitles": [
      "УСРР в умовах НЕПу та українізації"
    ],
    "timeframe": "1921–1928 рр.",
    "imageUrl": "/assets/portraits/oleksandr_dovzhenko.jpg",
    "authenticityLabel": "Автентичне зображення",
    "authenticityNote": "Автентична документальна фотографія з музейного або державного архіву.",
    "wikiPageTitle": "Довженко Олександр Петрович"
  },
  {
    "id": "fig-vasyl_lypkivskyy",
    "name": "Василь Липківський",
    "role": "Митрополит УАПЦ",
    "achievement": "Перший митрополит відродженої Української автокефальної православної церкви (1921).",
    "eraId": 5,
    "topicNumbers": [
      23
    ],
    "linkedLessonId": "topic-23",
    "linkedLessonIds": [
      "topic-23"
    ],
    "topicTitles": [
      "УСРР в умовах НЕПу та українізації"
    ],
    "timeframe": "1921–1928 рр.",
    "imageUrl": "/assets/portraits/vasyl_lypkivskyy.jpg",
    "authenticityLabel": "Автентичне зображення",
    "authenticityNote": "Автентична документальна фотографія з музейного або державного архіву.",
    "wikiPageTitle": "Василь (Липківський)"
  },
  {
    "id": "fig-serhiy_yefremov",
    "name": "Сергій Єфремов",
    "role": "Академік ВУАН, літературознавець",
    "achievement": "Оголошений головним обвинуваченим у сфабрикованій справі «Спілки визволення України» (1930).",
    "eraId": 5,
    "topicNumbers": [
      24
    ],
    "linkedLessonId": "topic-24",
    "linkedLessonIds": [
      "topic-24"
    ],
    "topicTitles": [
      "Тоталітарний режим в Україні (1929–1938 рр.)"
    ],
    "timeframe": "1929–1938 рр.",
    "imageUrl": "/assets/portraits/serhiy_yefremov.jpg",
    "authenticityLabel": "Автентичне зображення",
    "authenticityNote": "Автентична документальна фотографія з музейного або державного архіву.",
    "wikiPageTitle": "Єфремов Сергій Олександрович"
  },
  {
    "id": "fig-garet_dzhons",
    "name": "Ґарет Джонс",
    "role": "Британський журналіст",
    "achievement": "Першим у західній пресі (1933 р.) відкрито розповів світові правду про Голодомор в Україні.",
    "eraId": 5,
    "topicNumbers": [
      24
    ],
    "linkedLessonId": "topic-24",
    "linkedLessonIds": [
      "topic-24"
    ],
    "topicTitles": [
      "Тоталітарний режим в Україні (1929–1938 рр.)"
    ],
    "timeframe": "1929–1938 рр.",
    "imageUrl": "/assets/portraits/garet_dzhons.jpg",
    "authenticityLabel": "Автентичне зображення",
    "authenticityNote": "Автентична документальна фотографія з музейного або державного архіву.",
    "wikiPageTitle": "Ґарет Джонс"
  },
  {
    "id": "fig-mykola_kulish",
    "name": "Микола Куліш",
    "role": "Драматург («Мина Мазайло»)",
    "achievement": "Співпрацював із театром «Березіль», розстріляний у Сандармосі в листопаді 1937 р.",
    "eraId": 5,
    "topicNumbers": [
      24
    ],
    "linkedLessonId": "topic-24",
    "linkedLessonIds": [
      "topic-24"
    ],
    "topicTitles": [
      "Тоталітарний режим в Україні (1929–1938 рр.)"
    ],
    "timeframe": "1929–1938 рр.",
    "imageUrl": "/assets/portraits/mykola_kulish.jpg",
    "authenticityLabel": "Автентичне зображення",
    "authenticityNote": "Автентична документальна фотографія з музейного або державного архіву.",
    "wikiPageTitle": "Куліш Микола Гурович"
  },
  {
    "id": "fig-rafael_lemkin",
    "name": "Рафаель Лемкін",
    "role": "Юрист, автор терміну «геноцид»",
    "achievement": "Кваліфікував Голодомор та нищення української еліти як класичний приклад радянського геноциду української нації.",
    "eraId": 5,
    "topicNumbers": [
      24
    ],
    "linkedLessonId": "topic-24",
    "linkedLessonIds": [
      "topic-24"
    ],
    "topicTitles": [
      "Тоталітарний режим в Україні (1929–1938 рр.)"
    ],
    "timeframe": "1929–1938 рр.",
    "imageUrl": "/assets/portraits/rafael_lemkin.jpg",
    "authenticityLabel": "Автентичне зображення",
    "authenticityNote": "Автентична документальна фотографія з музейного або державного архіву.",
    "wikiPageTitle": "Рафал Лемкін"
  },
  {
    "id": "fig-yevhen_konovalets",
    "name": "Євген Коновалець",
    "role": "Полковник Армії УНР, голова Проводу ОУН",
    "achievement": "Очолив УВО (1920) та ОУН (1929), розбудував підпільну мережу боротьби за незалежність.",
    "eraId": 5,
    "topicNumbers": [
      25
    ],
    "linkedLessonId": "topic-25",
    "linkedLessonIds": [
      "topic-25"
    ],
    "topicTitles": [
      "Західноукраїнські землі у міжвоєнний період"
    ],
    "timeframe": "1921–1939 рр.",
    "imageUrl": "/assets/portraits/yevhen_konovalets.jpg",
    "authenticityLabel": "Автентичне зображення",
    "authenticityNote": "Автентична документальна фотографія з музейного або державного архіву.",
    "wikiPageTitle": "Коновалець Євген Михайлович"
  },
  {
    "id": "fig-stepan_bandera",
    "name": "Степан Бандера",
    "role": "Крайовий провідник ОУН",
    "achievement": "Очолив ОУН на західноукраїнських землях у 1930-х рр., засуджений на Варшавському процесі.",
    "eraId": 5,
    "topicNumbers": [
      25
    ],
    "linkedLessonId": "topic-25",
    "linkedLessonIds": [
      "topic-25"
    ],
    "topicTitles": [
      "Західноукраїнські землі у міжвоєнний період"
    ],
    "timeframe": "1921–1939 рр.",
    "imageUrl": "/assets/portraits/stepan_bandera.jpg",
    "authenticityLabel": "Автентичне зображення",
    "authenticityNote": "Автентична документальна фотографія з музейного або державного архіву.",
    "wikiPageTitle": "Бандера Степан Андрійович"
  },
  {
    "id": "fig-avhustyn_voloshyn",
    "name": "Августин Волошин",
    "role": "Священник, президент Карпатської України",
    "achievement": "Лідер українофільського руху Закарпаття, проголосив незалежність Карпатської України в березні 1939 р.",
    "eraId": 5,
    "topicNumbers": [
      25
    ],
    "linkedLessonId": "topic-25",
    "linkedLessonIds": [
      "topic-25"
    ],
    "topicTitles": [
      "Західноукраїнські землі у міжвоєнний період"
    ],
    "timeframe": "1921–1939 рр.",
    "imageUrl": "/assets/portraits/avhustyn_voloshyn.jpg",
    "authenticityLabel": "Автентичне зображення",
    "authenticityNote": "Автентична документальна фотографія з музейного або державного архіву.",
    "wikiPageTitle": "Волошин Августин Іванович"
  },
  {
    "id": "fig-dmytro_dontsov",
    "name": "Дмитро Донцов",
    "role": "Публіцист, філософ",
    "achievement": "Автор книги «Націоналізм» (1926), ідеолог українського інтегрального націоналізму.",
    "eraId": 5,
    "topicNumbers": [
      25
    ],
    "linkedLessonId": "topic-25",
    "linkedLessonIds": [
      "topic-25"
    ],
    "topicTitles": [
      "Західноукраїнські землі у міжвоєнний період"
    ],
    "timeframe": "1921–1939 рр.",
    "imageUrl": "/assets/portraits/dmytro_dontsov.jpg",
    "authenticityLabel": "Автентичне зображення",
    "authenticityNote": "Автентична документальна фотографія з музейного або державного архіву.",
    "wikiPageTitle": "Донцов Дмитро Іванович"
  },
  {
    "id": "fig-roman_shukhevych_taras_chuprynka",
    "name": "Роман Шухевич (Тарас Чупринка)",
    "role": "Головнокомандувач УПА (1943–1950)",
    "achievement": "Очолив УПА та підпілля ОУН у боротьбі на два фронти — проти нацистського та радянського режимів.",
    "eraId": 5,
    "topicNumbers": [
      26
    ],
    "linkedLessonId": "topic-26",
    "linkedLessonIds": [
      "topic-26"
    ],
    "topicTitles": [
      "Україна в роки Другої світової війни"
    ],
    "timeframe": "1939–1945 рр.",
    "imageUrl": "/assets/portraits/roman_shukhevych_taras_chuprynka.jpg",
    "authenticityLabel": "Автентичне зображення",
    "authenticityNote": "Автентична документальна фотографія з музейного або державного архіву.",
    "wikiPageTitle": "Шухевич Роман Осипович"
  },
  {
    "id": "fig-sydir_kovpak",
    "name": "Сидір Ковпак",
    "role": "Командир радянського партизанського з’єднання",
    "achievement": "Провів глибокі рейди Правобережжям та Карпатський рейд (1943).",
    "eraId": 5,
    "topicNumbers": [
      26
    ],
    "linkedLessonId": "topic-26",
    "linkedLessonIds": [
      "topic-26"
    ],
    "topicTitles": [
      "Україна в роки Другої світової війни"
    ],
    "timeframe": "1939–1945 рр.",
    "imageUrl": "/assets/portraits/sydir_kovpak.jpg",
    "authenticityLabel": "Автентичне зображення",
    "authenticityNote": "Автентична документальна фотографія з музейного або державного архіву.",
    "wikiPageTitle": "Ковпак Сидір Артемович"
  },
  {
    "id": "fig-yaroslav_stetsko",
    "name": "Ярослав Стецько",
    "role": "Голова уряду УДП (1941)",
    "achievement": "Очолив Українське державне правління після Акта 30 червня 1941 р., в’язень концтабору Заксенгаузен.",
    "eraId": 5,
    "topicNumbers": [
      26
    ],
    "linkedLessonId": "topic-26",
    "linkedLessonIds": [
      "topic-26"
    ],
    "topicTitles": [
      "Україна в роки Другої світової війни"
    ],
    "timeframe": "1939–1945 рр.",
    "imageUrl": "/assets/portraits/yaroslav_stetsko.jpg",
    "authenticityLabel": "Автентичне зображення",
    "authenticityNote": "Автентична документальна фотографія з музейного або державного архіву.",
    "wikiPageTitle": "Стецько Ярослав Семенович"
  },
  {
    "id": "fig-ivan_kozhedub",
    "name": "Іван Кожедуб",
    "role": "Радянський льотчик-ас",
    "achievement": "Тричі Герой Радянського Союзу, найрезультативніший пілот антигітлерівської коаліції (64 збиті літаки).",
    "eraId": 5,
    "topicNumbers": [
      26
    ],
    "linkedLessonId": "topic-26",
    "linkedLessonIds": [
      "topic-26"
    ],
    "topicTitles": [
      "Україна в роки Другої світової війни"
    ],
    "timeframe": "1939–1945 рр.",
    "imageUrl": "/assets/portraits/ivan_kozhedub.jpg",
    "authenticityLabel": "Автентичне зображення",
    "authenticityNote": "Автентична документальна фотографія з музейного або державного архіву.",
    "wikiPageTitle": "Кожедуб Іван Микитович"
  },
  {
    "id": "fig-amet_khan_sultan",
    "name": "Амет-Хан Султан",
    "role": "Кримськотатарський льотчик-ас",
    "achievement": "Двічі Герой Радянського Союзу, проявив видатну мужність, попри сталінську депортацію його народу.",
    "eraId": 5,
    "topicNumbers": [
      26
    ],
    "linkedLessonId": "topic-26",
    "linkedLessonIds": [
      "topic-26"
    ],
    "topicTitles": [
      "Україна в роки Другої світової війни"
    ],
    "timeframe": "1939–1945 рр.",
    "imageUrl": "/assets/portraits/amet_khan_sultan.jpg",
    "authenticityLabel": "Автентичне зображення",
    "authenticityNote": "Автентична документальна фотографія з музейного або державного архіву.",
    "wikiPageTitle": "Амет-Хан Султан"
  },
  {
    "id": "fig-yosyf_slipyy",
    "name": "Йосиф Сліпий",
    "role": "Митрополит УГКЦ (з 1944), кардинал",
    "achievement": "Очолив УГКЦ після смерті А. Шептицького, провів 18 років у радянських таборах за відмову зректися віри.",
    "eraId": 6,
    "topicNumbers": [
      27
    ],
    "linkedLessonId": "topic-27",
    "linkedLessonIds": [
      "topic-27"
    ],
    "topicTitles": [
      "Україна в перші повоєнні роки (1945 – поч. 1950-х рр.)"
    ],
    "timeframe": "1945–1953 рр.",
    "imageUrl": "/assets/portraits/yosyf_slipyy.jpg",
    "authenticityLabel": "Автентичне зображення",
    "authenticityNote": "Автентична документальна фотографія з музейного або державного архіву.",
    "wikiPageTitle": "Йосиф (Сліпий)"
  },
  {
    "id": "fig-volodymyr_sosyura",
    "name": "Володимир Сосюра",
    "role": "Поет",
    "achievement": "Зазнав жорсткого цькування в 1951 р. під час «ждановщини» за патріотичний вірш «Любіть Україну».",
    "eraId": 6,
    "topicNumbers": [
      27
    ],
    "linkedLessonId": "topic-27",
    "linkedLessonIds": [
      "topic-27"
    ],
    "topicTitles": [
      "Україна в перші повоєнні роки (1945 – поч. 1950-х рр.)"
    ],
    "timeframe": "1945–1953 рр.",
    "imageUrl": "/assets/portraits/volodymyr_sosyura.jpg",
    "authenticityLabel": "Автентичне зображення",
    "authenticityNote": "Автентична документальна фотографія з музейного або державного архіву.",
    "wikiPageTitle": "Сосюра Володимир Миколайович"
  },
  {
    "id": "fig-yevhen_paton",
    "name": "Євген Патон",
    "role": "Вчений у галузі електрозварювання і мостобудування",
    "achievement": "Керував спорудженням першого у світі суцільнозварного моста через Дніпро в Києві (1953).",
    "eraId": 6,
    "topicNumbers": [
      27
    ],
    "linkedLessonId": "topic-27",
    "linkedLessonIds": [
      "topic-27"
    ],
    "topicTitles": [
      "Україна в перші повоєнні роки (1945 – поч. 1950-х рр.)"
    ],
    "timeframe": "1945–1953 рр.",
    "imageUrl": "/assets/portraits/yevhen_paton.jpg",
    "authenticityLabel": "Автентичне зображення",
    "authenticityNote": "Автентична документальна фотографія з музейного або державного архіву.",
    "wikiPageTitle": "Патон Євген Оскарович"
  },
  {
    "id": "fig-kateryna_bilokur",
    "name": "Катерина Білокур",
    "role": "Художниця народного декоративного живопису",
    "achievement": "Авторка всесвітньо визнаних квіткових полотен («Цар-Колос», «Богданівські яблука»), творчістю якої захоплювався П. Пікассо.",
    "eraId": 6,
    "topicNumbers": [
      27
    ],
    "linkedLessonId": "topic-27",
    "linkedLessonIds": [
      "topic-27"
    ],
    "topicTitles": [
      "Україна в перші повоєнні роки (1945 – поч. 1950-х рр.)"
    ],
    "timeframe": "1945–1953 рр.",
    "imageUrl": "/assets/portraits/kateryna_bilokur.jpg",
    "authenticityLabel": "Автентичне зображення",
    "authenticityNote": "Автентична документальна фотографія з музейного або державного архіву.",
    "wikiPageTitle": "Білокур Катерина Василівна"
  },
  {
    "id": "fig-levko_lukyanenko",
    "name": "Левко Лук’яненко",
    "role": "Юрист, дисидент",
    "achievement": "Засновник УРСС (1959), у 1961 р. засуджений до розстрілу (замінено на 15 років таборів); пізніше — автор Акта незалежності України (1991).",
    "eraId": 6,
    "topicNumbers": [
      28,
      30
    ],
    "linkedLessonId": "topic-28",
    "linkedLessonIds": [
      "topic-28",
      "topic-30"
    ],
    "topicTitles": [
      "Україна в умовах десталінізації («Відлига»)",
      "Розпад СРСР та відродження незалежності України"
    ],
    "timeframe": "1953–1964 рр.",
    "imageUrl": "/assets/portraits/levko_lukyanenko.jpg",
    "authenticityLabel": "Автентичне зображення",
    "authenticityNote": "Автентична документальна фотографія з музейного або державного архіву.",
    "wikiPageTitle": "Лук'яненко Левко Григорович"
  },
  {
    "id": "fig-vasyl_symonenko",
    "name": "Василь Симоненко",
    "role": "Поет-шістдесятник",
    "achievement": "Творець патріотичної лірики («Ти знаєш, що ти — людина», «Лебеді материнства»), зазнав переслідувань за викриття Биківні.",
    "eraId": 6,
    "topicNumbers": [
      28
    ],
    "linkedLessonId": "topic-28",
    "linkedLessonIds": [
      "topic-28"
    ],
    "topicTitles": [
      "Україна в умовах десталінізації («Відлига»)"
    ],
    "timeframe": "1953–1964 рр.",
    "imageUrl": "/assets/portraits/vasyl_symonenko.jpg",
    "authenticityLabel": "Автентичне зображення",
    "authenticityNote": "Автентична документальна фотографія з музейного або державного архіву.",
    "wikiPageTitle": "Симоненко Василь Андрійович"
  },
  {
    "id": "fig-alla_horska",
    "name": "Алла Горська",
    "role": "Художниця, правозахисниця",
    "achievement": "Організаторка Клубу творчої молоді, авторка мозаїк та вітража «Шевченко. Мати» (знищеного владою у 1964 р.).",
    "eraId": 6,
    "topicNumbers": [
      28
    ],
    "linkedLessonId": "topic-28",
    "linkedLessonIds": [
      "topic-28"
    ],
    "topicTitles": [
      "Україна в умовах десталінізації («Відлига»)"
    ],
    "timeframe": "1953–1964 рр.",
    "imageUrl": "/assets/portraits/alla_horska.jpg",
    "authenticityLabel": "Автентичне зображення",
    "authenticityNote": "Автентична документальна фотографія з музейного або державного архіву.",
    "wikiPageTitle": "Горська Алла Олександрівна"
  },
  {
    "id": "fig-serhiy_korolov",
    "name": "Сергій Корольов",
    "role": "Конструктор ракетно-космічних систем",
    "achievement": "Уродженець Житомира, керівник першого запуску супутника (1957) та пілотованого космічного польоту (1961).",
    "eraId": 6,
    "topicNumbers": [
      28
    ],
    "linkedLessonId": "topic-28",
    "linkedLessonIds": [
      "topic-28"
    ],
    "topicTitles": [
      "Україна в умовах десталінізації («Відлига»)"
    ],
    "timeframe": "1953–1964 рр.",
    "imageUrl": "/assets/portraits/serhiy_korolov.jpg",
    "authenticityLabel": "Автентичне зображення",
    "authenticityNote": "Автентична документальна фотографія з музейного або державного архіву.",
    "wikiPageTitle": "Корольов Сергій Павлович"
  },
  {
    "id": "fig-vyacheslav_chornovil",
    "name": "В’ячеслав Чорновіл",
    "role": "Журналіст, дисидент, політик",
    "achievement": "Видавав «Український вісник» (1970), автор «Лиха з розуму», багаторічний політв’язень.",
    "eraId": 6,
    "topicNumbers": [
      29
    ],
    "linkedLessonId": "topic-29",
    "linkedLessonIds": [
      "topic-29"
    ],
    "topicTitles": [
      "Україна в період загострення кризи радянської системи («Застій»)"
    ],
    "timeframe": "1965–1985 рр.",
    "imageUrl": "/assets/portraits/vyacheslav_chornovil.jpg",
    "authenticityLabel": "Автентичне зображення",
    "authenticityNote": "Автентична документальна фотографія з музейного або державного архіву.",
    "wikiPageTitle": "В’ячеслав Чорновіл"
  },
  {
    "id": "fig-vasyl_stus",
    "name": "Василь Стус",
    "role": "Поет, перекладач, правозахисник",
    "achievement": "Член УГГ, символ незламності українського духу, загинув у радянському таборі Перм-36 у вересні 1985 р.",
    "eraId": 6,
    "topicNumbers": [
      29
    ],
    "linkedLessonId": "topic-29",
    "linkedLessonIds": [
      "topic-29"
    ],
    "topicTitles": [
      "Україна в період загострення кризи радянської системи («Застій»)"
    ],
    "timeframe": "1965–1985 рр.",
    "imageUrl": "/assets/portraits/vasyl_stus.jpg",
    "authenticityLabel": "Автентичне зображення",
    "authenticityNote": "Автентична документальна фотографія з музейного або державного архіву.",
    "wikiPageTitle": "Стус Василь Семенович"
  },
  {
    "id": "fig-ivan_dzyuba",
    "name": "Іван Дзюба",
    "role": "Літературознавець, публіцист",
    "achievement": "Автор знаменитого трактату «Інтернаціоналізм чи русифікація?» (1965) та виступу в кінотеатрі «Україна».",
    "eraId": 6,
    "topicNumbers": [
      29
    ],
    "linkedLessonId": "topic-29",
    "linkedLessonIds": [
      "topic-29"
    ],
    "topicTitles": [
      "Україна в період загострення кризи радянської системи («Застій»)"
    ],
    "timeframe": "1965–1985 рр.",
    "imageUrl": "/assets/portraits/ivan_dzyuba.jpg",
    "authenticityLabel": "Автентичне зображення",
    "authenticityNote": "Автентична документальна фотографія з музейного або державного архіву.",
    "wikiPageTitle": "Дзюба Іван Михайлович"
  },
  {
    "id": "fig-mykola_rudenko",
    "name": "Микола Руденко",
    "role": "Письменник, філософ",
    "achievement": "Засновник і керівник Української Гельсінської групи (1976).",
    "eraId": 6,
    "topicNumbers": [
      29
    ],
    "linkedLessonId": "topic-29",
    "linkedLessonIds": [
      "topic-29"
    ],
    "topicTitles": [
      "Україна в період загострення кризи радянської системи («Застій»)"
    ],
    "timeframe": "1965–1985 рр.",
    "imageUrl": "/assets/portraits/mykola_rudenko.jpg",
    "authenticityLabel": "Автентичне зображення",
    "authenticityNote": "Автентична документальна фотографія з музейного або державного архіву.",
    "wikiPageTitle": "Руденко Микола Данилович"
  },
  {
    "id": "fig-ivan_drach",
    "name": "Іван Драч",
    "role": "Поет, громадський діяч",
    "achievement": "Перший голова Народного Руху України (1989).",
    "eraId": 6,
    "topicNumbers": [
      30
    ],
    "linkedLessonId": "topic-30",
    "linkedLessonIds": [
      "topic-30"
    ],
    "topicTitles": [
      "Розпад СРСР та відродження незалежності України"
    ],
    "timeframe": "1985–1991 рр.",
    "imageUrl": "/assets/portraits/ivan_drach.jpg",
    "authenticityLabel": "Автентичне зображення",
    "authenticityNote": "Автентична документальна фотографія з музейного або державного архіву.",
    "wikiPageTitle": "Драч Іван Федорович"
  },
  {
    "id": "fig-leonid_kravchuk",
    "name": "Леонід Кравчук",
    "role": "Голова Верховної Ради, перший Президент України (1991–1994)",
    "achievement": "Головував на засіданні 24 серпня 1991 р., підписав Біловезькі угоди (8 грудня 1991 р.).",
    "eraId": 6,
    "topicNumbers": [
      30
    ],
    "linkedLessonId": "topic-30",
    "linkedLessonIds": [
      "topic-30"
    ],
    "topicTitles": [
      "Розпад СРСР та відродження незалежності України"
    ],
    "timeframe": "1985–1991 рр.",
    "imageUrl": "/assets/portraits/leonid_kravchuk.jpg",
    "authenticityLabel": "Автентичне зображення",
    "authenticityNote": "Автентична документальна фотографія з музейного або державного архіву.",
    "wikiPageTitle": "Кравчук Леонід Макарович"
  },
  {
    "id": "fig-oles_doniy",
    "name": "Олесь Доній",
    "role": "Студентський лідер",
    "achievement": "Один із головних організаторів та лідерів «Революції на граніті» (жовтень 1990 р.).",
    "eraId": 6,
    "topicNumbers": [
      30
    ],
    "linkedLessonId": "topic-30",
    "linkedLessonIds": [
      "topic-30"
    ],
    "topicTitles": [
      "Розпад СРСР та відродження незалежності України"
    ],
    "timeframe": "1985–1991 рр.",
    "imageUrl": "/assets/portraits/oles_doniy.jpg",
    "authenticityLabel": "Автентичне зображення",
    "authenticityNote": "Автентична документальна фотографія з музейного або державного архіву.",
    "wikiPageTitle": "Доній Олесь Сергійович"
  },
  {
    "id": "fig-leonid_kuchma",
    "name": "Леонід Кучма",
    "role": "Другий Президент України (1994–2005)",
    "achievement": "Забезпечив ухвалення Конституції (1996), введення гривні, проводив політику «багатовекторності».",
    "eraId": 6,
    "topicNumbers": [
      31
    ],
    "linkedLessonId": "topic-31",
    "linkedLessonIds": [
      "topic-31"
    ],
    "topicTitles": [
      "Україна в умовах незалежності (1991–2013 рр.)"
    ],
    "timeframe": "1991–2013 рр.",
    "imageUrl": "/assets/portraits/leonid_kuchma.jpg",
    "authenticityLabel": "Автентичне зображення",
    "authenticityNote": "Автентична документальна фотографія з музейного або державного архіву.",
    "wikiPageTitle": "Кучма Леонід Данилович"
  },
  {
    "id": "fig-viktor_yushchenko",
    "name": "Віктор Ющенко",
    "role": "Третій Президент України (2005–2010)",
    "achievement": "Очолив Помаранчеву революцію, вивів політику національної пам’яті на державний рівень, Україна вступила до СОТ (2008).",
    "eraId": 6,
    "topicNumbers": [
      31
    ],
    "linkedLessonId": "topic-31",
    "linkedLessonIds": [
      "topic-31"
    ],
    "topicTitles": [
      "Україна в умовах незалежності (1991–2013 рр.)"
    ],
    "timeframe": "1991–2013 рр.",
    "imageUrl": "/assets/portraits/viktor_yushchenko.jpg",
    "authenticityLabel": "Автентичне зображення",
    "authenticityNote": "Автентична документальна фотографія з музейного або державного архіву.",
    "wikiPageTitle": "Ющенко Віктор Андрійович"
  },
  {
    "id": "fig-leonid_kadenyuk",
    "name": "Леонід Каденюк",
    "role": "Перший космонавт незалежної України",
    "achievement": "У листопаді–грудні 1997 р. здійснив космічний політ на американському шатлі «Колумбія».",
    "eraId": 6,
    "topicNumbers": [
      31
    ],
    "linkedLessonId": "topic-31",
    "linkedLessonIds": [
      "topic-31"
    ],
    "topicTitles": [
      "Україна в умовах незалежності (1991–2013 рр.)"
    ],
    "timeframe": "1991–2013 рр.",
    "imageUrl": "/assets/portraits/leonid_kadenyuk.jpg",
    "authenticityLabel": "Автентичне зображення",
    "authenticityNote": "Автентична документальна фотографія з музейного або державного архіву.",
    "wikiPageTitle": "Каденюк Леонід Костянтинович"
  },
  {
    "id": "fig-ruslana_lyzhychko",
    "name": "Руслана Лижичко",
    "role": "Співачка",
    "achievement": "Переможниця «Євробачення-2004» у Стамбулі, активна учасниця Помаранчевої революції.",
    "eraId": 6,
    "topicNumbers": [
      31
    ],
    "linkedLessonId": "topic-31",
    "linkedLessonIds": [
      "topic-31"
    ],
    "topicTitles": [
      "Україна в умовах незалежності (1991–2013 рр.)"
    ],
    "timeframe": "1991–2013 рр.",
    "imageUrl": "/assets/portraits/ruslana_lyzhychko.jpg",
    "authenticityLabel": "Автентичне зображення",
    "authenticityNote": "Автентична документальна фотографія з музейного або державного архіву.",
    "wikiPageTitle": "Лижичко Руслана Степанівна"
  },
  {
    "id": "fig-petro_poroshenko",
    "name": "Петро Порошенко",
    "role": "П’ятий Президент України (2014–2019)",
    "achievement": "Підписав Угоду про асоціацію з ЄС, домігся безвізового режиму, сприяв отриманню Томосу ПЦУ та розбудові ЗСУ.",
    "eraId": 6,
    "topicNumbers": [
      32
    ],
    "linkedLessonId": "topic-32",
    "linkedLessonIds": [
      "topic-32"
    ],
    "topicTitles": [
      "Творення нової України. Російсько-українська війна"
    ],
    "timeframe": "2013 – сьогодення",
    "imageUrl": "/assets/portraits/petro_poroshenko.jpg",
    "authenticityLabel": "Автентичне зображення",
    "authenticityNote": "Автентична документальна фотографія з музейного або державного архіву.",
    "wikiPageTitle": "Порошенко Петро Олексійович"
  },
  {
    "id": "fig-volodymyr_zelenskyy",
    "name": "Володимир Зеленський",
    "role": "Шостий Президент України (з 2019)",
    "achievement": "Очолив оборону держави під час повномасштабного вторгнення РФ, мобілізував міжнародну коаліцію, Україна стала кандидатом в ЄС (2022).",
    "eraId": 6,
    "topicNumbers": [
      32
    ],
    "linkedLessonId": "topic-32",
    "linkedLessonIds": [
      "topic-32"
    ],
    "topicTitles": [
      "Творення нової України. Російсько-українська війна"
    ],
    "timeframe": "2013 – сьогодення",
    "imageUrl": "/assets/portraits/volodymyr_zelenskyy.jpg",
    "authenticityLabel": "Автентичне зображення",
    "authenticityNote": "Автентична документальна фотографія з музейного або державного архіву.",
    "wikiPageTitle": "Зеленський Володимир Олександрович"
  },
  {
    "id": "fig-mytropolyt_epifaniy",
    "name": "Митрополит Епіфаній",
    "role": "Предстоятель Православної церкви України",
    "achievement": "Обраний на Об’єднавчому соборі 2018 р., отримав Томос про автокефалію ПЦУ (6 січня 2019 р.).",
    "eraId": 6,
    "topicNumbers": [
      32
    ],
    "linkedLessonId": "topic-32",
    "linkedLessonIds": [
      "topic-32"
    ],
    "topicTitles": [
      "Творення нової України. Російсько-українська війна"
    ],
    "timeframe": "2013 – сьогодення",
    "imageUrl": "/assets/portraits/mytropolyt_epifaniy.jpg",
    "authenticityLabel": "Автентичне зображення",
    "authenticityNote": "Автентична документальна фотографія з музейного або державного архіву.",
    "wikiPageTitle": "Епіфаній (митрополит Київський)"
  },
  {
    "id": "fig-serhiy_nihoyan",
    "name": "Сергій Нігоян",
    "role": "Учасник Революції Гідності",
    "achievement": "Один із перших загиблих героїв Небесної Сотні (22 січня 2014 р. на вул. Грушевського).",
    "eraId": 6,
    "topicNumbers": [
      32
    ],
    "linkedLessonId": "topic-32",
    "linkedLessonIds": [
      "topic-32"
    ],
    "topicTitles": [
      "Творення нової України. Російсько-українська війна"
    ],
    "timeframe": "2013 – сьогодення",
    "imageUrl": "/assets/portraits/serhiy_nihoyan.jpg",
    "authenticityLabel": "Автентичне зображення",
    "authenticityNote": "Автентична документальна фотографія з музейного або державного архіву.",
    "wikiPageTitle": "Нігоян Сергій Гагікович"
  }
];

const PORTRAIT_BY_LOWER_NAME = new Map<string, TopicFigurePortrait>(
  ALL_TOPIC_PORTRAITS.map((p) => [p.name.toLowerCase(), p]),
);

export function getPortraitForFigureName(name: string): TopicFigurePortrait | undefined {
  const lower = name.trim().toLowerCase();
  return PORTRAIT_BY_LOWER_NAME.get(lower);
}

export function getPortraitsForLesson(lessonId: string): TopicFigurePortrait[] {
  return ALL_TOPIC_PORTRAITS.filter((p) => p.linkedLessonIds.includes(lessonId));
}
