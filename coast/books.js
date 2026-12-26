// @ts-check
// 6 curated WeRead Pixel Books with verified readerLink URLs, real WeRead highlights, and 24x34 pixel covers.

import { BOOK_COVER_ICONS } from './assets/covers/cover-data.js';

export const BOOKS = [
  {
    id: 'meditations',
    title: '沉思录',
    shortTitle: '沉思录',
    author: '[古罗马] 奥勒留',
    translator: '梁实秋 译',
    statsLabel: '227 条划线 · 4 想法',
    spineColor: 0x3475cf,
    readerLink: 'https://weread.qq.com/web/reader/5ce32e707198e43e5ce7fe4',
    highlights: [
      '所以从今以后，你该退隐到自己那块小天地里去，不要过分紧张、不要急躁，要从容自持。',
      '不仅要减少动作，不必需的思想也要删灭——减少妄念，不必需的动作也就无从而生。',
      '最能培养高尚胸襟的事，莫过于对人生遭遇的一切，做确实而有条理的研究。',
    ],
    icon: BOOK_COVER_ICONS.meditations,
  },
  {
    id: 'razors_edge',
    title: '刀锋',
    shortTitle: '刀锋',
    author: '[英] 毛姆',
    translator: '王晋华 译',
    statsLabel: '12 条划线',
    spineColor: 0xb03820,
    readerLink: 'https://weread.qq.com/web/reader/41f3285071db384b41fae8e',
    highlights: [
      '而这些都不是凭借道听途说就能知晓的事物，唯有你自己经历过，你才能了解。',
      '他说，“喜欢改变。这既是我们的弱点，也是我们的优点。”',
      '也许在他生命最终结束的时候，他留在这个世界上的印迹，就犹如一块石子扔进河里后水面浮现的涟漪。',
    ],
    icon: BOOK_COVER_ICONS.razors_edge,
  },
  {
    id: 'thousand_brains',
    title: '千脑智能',
    shortTitle: '千脑智能',
    author: '杰夫·霍金斯',
    translator: '廖璐、熊宇轩 译',
    statsLabel: '155 条划线 · 2 想法',
    spineColor: 0x228479,
    readerLink: 'https://weread.qq.com/web/reader/45a329e0813ab7190g012b04',
    highlights: [
      '重大的发现几乎总是伴随着令人困惑的复杂观察。有了正确的理论框架后，这种复杂性并没有消失，但它不再令人困惑了。',
      '参考系是所有信息在大脑中的存储结构，你所知道的每一个事实都与参考系中的一个位置相对应。',
      '我们无法同时感知世界上的一切事物，所以需要通过运动来学习。',
    ],
    icon: BOOK_COVER_ICONS.thousand_brains,
  },
  {
    id: 'reveries',
    title: '一个孤独漫步者的遐想',
    shortTitle: '孤独漫步者',
    author: '[法] 卢梭',
    translator: '陈阳 译',
    statsLabel: '已读完 · 144 划线',
    spineColor: 0x496d44,
    readerLink: 'https://weread.qq.com/web/reader/ba2320105ce5fbba28c9c30',
    highlights: [
      '我从来不认为人的自由在于想做什么就做什么，而是在于想不做什么就不做什么。',
      '在岛上，我终于可以将一整天的时间毫无阻碍、毫无顾忌地花在我感兴趣的事物上，或者只是随心所欲地无所事事。',
      '许多研究高深学问的人比我知识渊博得多，但他们的学问相对于他们自身而言是外在的。',
    ],
    icon: BOOK_COVER_ICONS.reveries,
  },
  {
    id: 'stoner',
    title: '斯通纳',
    shortTitle: '斯通纳',
    author: '约翰·威廉斯',
    translator: '杨向荣 译',
    statsLabel: '已读完 · 26 划线 20 想法',
    spineColor: 0xdc9630,
    readerLink: 'https://weread.qq.com/web/reader/a0b329e05cb070a0b0f1092',
    highlights: [
      '他们学会了在一起而不必非要说话，养成安静的习惯。',
      '爱不是最终目标而是一个过程，借助这个过程，一个人想去了解另一个人。',
      '这种领悟他无法言传，但是，一旦有了，就会改变自己，所以不会有人弄错它的存在。',
    ],
    icon: BOOK_COVER_ICONS.stoner,
  },
  {
    id: 'baron',
    title: '树上的男爵',
    shortTitle: '树上的男爵',
    author: '伊塔洛·卡尔维诺',
    translator: '吴正仪 译',
    statsLabel: '已读完 · 31 划线 17 想法',
    spineColor: 0xd8c6a8,
    readerLink: 'https://weread.qq.com/web/reader/34c32750717cc24734cf9a6',
    highlights: [
      '一个人甘心情愿地给自己立一条严格的规矩，并且坚持到底，因为无论对他还是对别人，没有这条规矩他将不是他自己。',
      '在他做的时候宣告他的想法。他不会在还没有做时就扬言要如何如何。',
      '显而易见的是现在我们生活在一个没有奇迹的世界，人们最简单的个性被抹杀了。',
    ],
    icon: BOOK_COVER_ICONS.baron,
  },
];

export function getBookById(id) {
  return BOOKS.find((b) => b.id === id) || BOOKS[0];
}
