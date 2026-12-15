import avatarFranko1886 from '../assets/real/portrait_franko_1886.jpg';
import avatarKhmelnytsky1651 from '../assets/real/portrait_khmelnytsky_1651.jpg';
import avatarLesia1901 from '../assets/real/portrait_lesia_1901.jpg';
import avatarOlhaNesterov from '../assets/real/portrait_olha_nesterov.jpg';
import avatarShevchenko1859 from '../assets/real/portrait_shevchenko_1859.jpg';
import avatarYaroslav1939 from '../assets/real/portrait_yaroslav_1939.jpg';
import type { ProfileAvatar } from '../types';

export const PROFILE_AVATARS: ProfileAvatar[] = [
  {
    id: 'shevchenko',
    name: 'Тарас Шевченко',
    era: 'XIX ст. · Кобзар',
    motto: 'Борітеся — поборете!',
    imageUrl: avatarShevchenko1859,
    authenticityLabel: 'Автентичне зображення',
    authenticityNote:
      'Автентична прижиттєва фотографія Тараса Шевченка 1859 р. (з фондів Національного музею Тараса Шевченка).',
  },
  {
    id: 'olha',
    name: 'Княгиня Ольга',
    era: 'X ст. · Русь-Україна',
    motto: 'Мудрість і державна дипломатія',
    imageUrl: avatarOlhaNesterov,
    authenticityLabel: 'Художня реконструкція',
    authenticityNote:
      'Прижиттєвих портретів княгині Ольги (X ст.) не збереглося. Подано класичну історико-художню реконструкцію 1892 р. (М. Нестеров).',
  },
  {
    id: 'yaroslav',
    name: 'Ярослав Мудрий',
    era: 'XI ст. · «Руська правда»',
    motto: 'Книги — мов ріки, що наповнюють світ мудрістю',
    imageUrl: avatarYaroslav1939,
    authenticityLabel: 'Художня реконструкція',
    authenticityNote:
      'Науково-антропологічна реконструкція зовнішності князя (М. Герасимов, 1939 р.) за черепом із саркофага Софії Київської та фрескою XI ст.',
  },
  {
    id: 'khmelnytskyi',
    name: 'Богдан Хмельницький',
    era: 'XVII ст. · Гетьманщина',
    motto: 'Творець козацької держави',
    imageUrl: avatarKhmelnytsky1651,
    authenticityLabel: 'Автентичне зображення',
    authenticityNote:
      'Автентична прижиттєва гравюра Віллема Гондіуса (1651 р.), виконана з натурного рисунка А. ван Вестерфельда.',
  },
  {
    id: 'lesia',
    name: 'Леся Українка',
    era: 'Кінець XIX – поч. XX ст.',
    motto: 'Contra spem spero — без надії сподіваюсь',
    imageUrl: avatarLesia1901,
    authenticityLabel: 'Автентичне зображення',
    authenticityNote:
      'Автентична прижиттєва фотографія Лесі Українки 1901 р. із музейних архівів України.',
  },
  {
    id: 'franko',
    name: 'Іван Франко',
    era: 'XIX – поч. XX ст. · Каменяр',
    motto: 'Лупайте сю скалу!',
    imageUrl: avatarFranko1886,
    authenticityLabel: 'Автентичне зображення',
    authenticityNote:
      'Автентична прижиттєва світлина Івана Франка (1886 р.) із фондів Літературно-меморіального музею у Львові.',
  },
];
