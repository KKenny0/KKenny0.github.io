// @ts-check
import { makeIcon } from './engine/ui/ui.js';

const FC = {
  '#': 0x171418,
  'w': 0xf6efe2,
  's': 0xa8b4c4,
  'g': 0x5c687a,
  'k': 0x2a3140,
  'T': 0x16524e,
  't': 0x228479,
  'm': 0x8ce5d2,
  'G': 0x294630,
  'l': 0x759958,
  'p': 0xacc47a,
  'A': 0x7a4814,
  'a': 0xdc9630,
  'y': 0xf6c964,
  'r': 0xe0582c,
  'o': 0xf58b4e,
};

function icon16(rows) {
  return makeIcon(rows.join('/'), FC);
}

export const FITNESS_MODES = [
  {
    id: 'run',
    label: '跑步',
    short: '跑',
    color: 0x44b8a6,
    accent: 0x8ce5d2,
    albumId: 'dawn_fm',
    moteSpeed: 1.35,
    note: '用稳定有氧配速清空脑内缓存，长跑时常配连贯合成器节拍维持步频。',
    icon: icon16([
      '................',
      '................',
      '.....#####......',
      '....#ttttt#.....',
      '...#ttmmttt#....',
      '...#ttwtttt##...',
      '..#tttttttttt#..',
      '.#ttttmmtttttt#.',
      '.#ttTTTTTTTTtt#.',
      '.#wwwwwwwwwwww#.',
      '.#wssssssssssw#.',
      '..############..',
      '................',
      '................',
      '................',
      '................',
    ]),
  },
  {
    id: 'yoga',
    label: '瑜伽',
    short: '瑜',
    color: 0x759958,
    accent: 0xacc47a,
    albumId: 'never_enough',
    moteSpeed: 0.52,
    note: '配合呼吸与关节活动度练习，放慢注意力节奏，让身体从伏案状态松弛下来。',
    icon: icon16([
      '................',
      '.......##.......',
      '......#pp#......',
      '.....#pllp#.....',
      '...###pllp###...',
      '..#pp#pllp#pp#..',
      '.#pllp#ll#pllp#.',
      '.#plll#ll#lllp#.',
      '..#GllGllGllG#..',
      '...##GGGGGG##...',
      '..#GGGGGGGGGG#..',
      '...##########...',
      '................',
      '................',
      '................',
      '................',
    ]),
  },
  {
    id: 'strength',
    label: '力量训练',
    short: '力',
    color: 0x6c80a2,
    accent: 0xb2c2d8,
    albumId: 'fall_off',
    moteSpeed: 1.0,
    note: '规律做复合力量训练，关注渐进负荷与核心稳定，为高强度工程工作托底。',
    icon: icon16([
      '................',
      '................',
      '..###......###..',
      '.#sss#....#sss#.',
      '.#sks#....#sks#.',
      '.#sks######sks#.',
      '#ksks#gggg#sksk#',
      '#ksks#ssss#sksk#',
      '#ksks#gggg#sksk#',
      '.#sks######sks#.',
      '.#sks#....#sks#.',
      '.#sss#....#sss#.',
      '..###......###..',
      '................',
      '................',
      '................',
    ]),
  },
  {
    id: 'hybrid',
    label: '综合体能',
    short: '综',
    color: 0xdc9630,
    accent: 0xf6c964,
    albumId: 'dream_river',
    moteSpeed: 1.2,
    note: '把有氧耐力、力量与爆发交替编排进周循环，持续打磨长期体能基线。',
    icon: icon16([
      '................',
      '.....######.....',
      '....#aaaaaa#....',
      '...#ay#..#ya#...',
      '...#aa#..#aa#...',
      '..############..',
      '.#AyyyyyyyyyyA#.',
      '.#Ayaaa##aaayA#.',
      '.#Aaaa#yy#aaaA#.',
      '.#Aaa#yryy#aaA#.',
      '.#Aaaa#yy#aaaA#.',
      '.#Aaaaa##aaaaA#.',
      '..#AAAAAAAAAA#..',
      '...##########...',
      '................',
      '................',
    ]),
  },
];

export function getFitnessById(id) {
  return FITNESS_MODES.find((f) => f.id === id) || FITNESS_MODES[0];
}

// Initial realistic 4-week cross-training stamp grid (28 cells: null or 'run'|'yoga'|'strength'|'hybrid')
export function createInitialFitnessGrid() {
  return [
    'run', null, 'strength', 'yoga', 'run', 'hybrid', 'yoga',
    'strength', 'run', null, 'yoga', 'strength', 'run', null,
    'run', 'yoga', 'strength', null, 'hybrid', 'run', 'yoga',
    'strength', null, 'run', 'yoga', 'strength', 'hybrid', null,
  ];
}
