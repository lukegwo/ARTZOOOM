export interface Artwork {
  id: string;
  title: string;
  artist: string;
  year: string;
  themeColor: string;
  imageUrl: string;
}

/**
 * Curated public-domain masterpieces from Wikimedia Commons (all verified
 * HTTP 200 with Access-Control-Allow-Origin: * for CORS-safe Canvas export).
 * Ordered intentionally in alternating chromatic rhythm:
 * Cold -> Warm -> Bright -> Dark.
 */
export const ARTWORKS: Artwork[] = [
  {
    id: 'starry-night',
    title: '《星月夜》',
    artist: '梵高',
    year: '1889',
    themeColor: '#142038',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/e/ea/Van_Gogh_-_Starry_Night_-_Google_Art_Project.jpg/3840px-Van_Gogh_-_Starry_Night_-_Google_Art_Project.jpg',
  },
  {
    id: 'the-kiss',
    title: '《吻》',
    artist: '克林姆特',
    year: '1907–1908',
    themeColor: '#3B2F18',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/4/40/The_Kiss_-_Gustav_Klimt_-_Google_Cultural_Institute.jpg/3840px-The_Kiss_-_Gustav_Klimt_-_Google_Cultural_Institute.jpg',
  },
  {
    id: 'almond-blossom',
    title: '《盛开的杏花》',
    artist: '梵高',
    year: '1890',
    themeColor: '#375A61',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/6/68/Vincent_van_Gogh_-_Almond_blossom_-_Google_Art_Project.jpg',
  },
  {
    id: 'pearl-earring',
    title: '《戴珍珠耳环的少女》',
    artist: '维米尔',
    year: '1665',
    themeColor: '#15171A',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/0/0f/1665_Girl_with_a_Pearl_Earring.jpg/3840px-1665_Girl_with_a_Pearl_Earring.jpg',
  },
  {
    id: 'great-wave',
    title: '《神奈川冲浪里》',
    artist: '葛饰北斋',
    year: '1831',
    themeColor: '#1D3347',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/0/0a/The_Great_Wave_off_Kanagawa.jpg',
  },
  {
    id: 'sunflowers',
    title: '《向日葵》',
    artist: '梵高',
    year: '1888',
    themeColor: '#4A371C',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/b/b4/Vincent_Willem_van_Gogh_128.jpg',
  },
  {
    id: 'birth-of-venus',
    title: '《维纳斯的诞生》',
    artist: '波提切利',
    year: '1485',
    themeColor: '#44524E',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/0/0b/Sandro_Botticelli_-_La_nascita_di_Venere_-_Google_Art_Project_-_edited.jpg/3840px-Sandro_Botticelli_-_La_nascita_di_Venere_-_Google_Art_Project_-_edited.jpg',
  },
  {
    id: 'night-watch',
    title: '《夜巡》',
    artist: '伦勃朗',
    year: '1642',
    themeColor: '#1B1611',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/5/5a/The_Night_Watch_-_HD.jpg/3840px-The_Night_Watch_-_HD.jpg',
  },
  {
    id: 'wanderer-fog',
    title: '《雾海上的漫游者》',
    artist: '弗里德里希',
    year: '1818',
    themeColor: '#2A3740',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/b/b9/Caspar_David_Friedrich_-_Wanderer_above_the_sea_of_fog.jpg',
  },
  {
    id: 'impression-sunrise',
    title: '《印象·日出》',
    artist: '莫奈',
    year: '1872',
    themeColor: '#39343B',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/5/59/Monet_-_Impression%2C_Sunrise.jpg/3840px-Monet_-_Impression%2C_Sunrise.jpg',
  },
  {
    id: 'grande-jatte',
    title: '《大碗岛的星期天下午》',
    artist: '修拉',
    year: '1884–1886',
    themeColor: '#3B4F43',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/b/b7/Georges_Seurat_-_A_Sunday_on_La_Grande_Jatte_--_1884_-_Google_Art_Project.jpg/3840px-Georges_Seurat_-_A_Sunday_on_La_Grande_Jatte_--_1884_-_Google_Art_Project.jpg',
  },
  {
    id: 'starry-night-rhone',
    title: '《罗讷河上的星夜》',
    artist: '梵高',
    year: '1888',
    themeColor: '#122036',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/9/94/Starry_Night_Over_the_Rhone.jpg/3840px-Starry_Night_Over_the_Rhone.jpg',
  },
  {
    id: 'woman-with-parasol',
    title: '《撑阳伞的女人》',
    artist: '莫奈',
    year: '1875',
    themeColor: '#456478',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/1/1b/Claude_Monet_-_Woman_with_a_Parasol_-_Madame_Monet_and_Her_Son_-_Google_Art_Project.jpg/3840px-Claude_Monet_-_Woman_with_a_Parasol_-_Madame_Monet_and_Her_Son_-_Google_Art_Project.jpg',
  },
  {
    id: 'school-of-athens',
    title: '《雅典学院》',
    artist: '拉斐尔',
    year: '1509–1511',
    themeColor: '#49362B',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/4/49/%22The_School_of_Athens%22_by_Raffaello_Sanzio_da_Urbino.jpg',
  },
  {
    id: 'water-lily-bridge',
    title: '《睡莲池上的桥》',
    artist: '莫奈',
    year: '1899',
    themeColor: '#2B4638',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/1/10/Bridge_Over_a_Pond_of_Water_Lilies%2C_Claude_Monet_1899.jpg',
  },
  {
    id: 'arnolfini-portrait',
    title: '《阿尔诺芬尼夫妇像》',
    artist: '扬·凡·艾克',
    year: '1434',
    themeColor: '#1E2924',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/3/33/Van_Eyck_-_Arnolfini_Portrait.jpg/3840px-Van_Eyck_-_Arnolfini_Portrait.jpg',
  },
  {
    id: 'wheatfield-with-crows',
    title: '《麦田群鸦》',
    artist: '梵高',
    year: '1890',
    themeColor: '#1B2A3E',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/d/d3/Vincent_Van_Gogh_-_Wheatfield_with_Crows.jpg',
  },
  {
    id: 'fighting-temeraire',
    title: '《被拖去解体的无畏号战舰》',
    artist: '透纳',
    year: '1839',
    themeColor: '#4B392E',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/3/30/The_Fighting_Temeraire%2C_JMW_Turner%2C_National_Gallery.jpg/3840px-The_Fighting_Temeraire%2C_JMW_Turner%2C_National_Gallery.jpg',
  },
  {
    id: 'the-swing',
    title: '《秋千》',
    artist: '弗拉戈纳尔',
    year: '1767–1768',
    themeColor: '#2E3C33',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/e/eb/Fragonard%2C_The_Swing.jpg/3840px-Fragonard%2C_The_Swing.jpg',
  },
  {
    id: 'the-scream',
    title: '《呐喊》',
    artist: '蒙克',
    year: '1893',
    themeColor: '#2E2623',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/f/f4/The_Scream.jpg',
  },
];
