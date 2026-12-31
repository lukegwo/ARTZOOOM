export interface Artwork {
  id: string;
  title: string;
  artist: string;
  year: string;
  themeColor: string;
  imageUrl: string;
}

/**
 * 100 curated high-resolution public-domain masterpieces from Wikimedia Commons
 * (CORS-enabled with Access-Control-Allow-Origin: * for lossless Canvas export).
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
  {
    id: 'cafe-terrace-night',
    title: '《夜间咖啡馆》',
    artist: '梵高',
    year: '1888',
    themeColor: '#19243B',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/8/86/Van_Gogh_-_Terrace_of_a_Caf%C3%A9_at_Night_%28Place_du_Forum%29_1888.jpg/3840px-Van_Gogh_-_Terrace_of_a_Caf%C3%A9_at_Night_%28Place_du_Forum%29_1888.jpg',
  },
  {
    id: 'irises-vangogh',
    title: '《鸢尾花》',
    artist: '梵高',
    year: '1889',
    themeColor: '#293B52',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/3/3e/Irises-Vincent_van_Gogh.jpg/3840px-Irises-Vincent_van_Gogh.jpg',
  },
  {
    id: 'bedroom-in-arles',
    title: '《在阿尔的卧室》',
    artist: '梵高',
    year: '1888',
    themeColor: '#2E404A',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/7/76/Vincent_van_Gogh_-_De_slaapkamer_-_Google_Art_Project.jpg/3840px-Vincent_van_Gogh_-_De_slaapkamer_-_Google_Art_Project.jpg',
  },
  {
    id: 'wheat-field-cypresses',
    title: '《麦田与柏树》',
    artist: '梵高',
    year: '1889',
    themeColor: '#374945',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/c/ce/Wheat-Field-with-Cypresses-%281889%29-Vincent-van-Gogh-Met.jpg',
  },
  {
    id: 'self-portrait-1889',
    title: '《自画像》',
    artist: '梵高',
    year: '1889',
    themeColor: '#344A54',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/7/71/Vincent_Willem_van_Gogh_102.jpg',
  },
  {
    id: 'vangogh-red-vineyard',
    title: '《红色的葡萄园》',
    artist: '梵高',
    year: '1888',
    themeColor: '#472B24',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/1/11/Vincent_van_Gogh_-_Red_Vineyard_at_Arles_%281888%29.jpg/3840px-Vincent_van_Gogh_-_Red_Vineyard_at_Arles_%281888%29.jpg',
  },
  {
    id: 'vangogh-olive-trees',
    title: '《橄榄树》',
    artist: '梵高',
    year: '1889',
    themeColor: '#344542',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/e/e8/Van_Gogh_The_Olive_Trees..jpg',
  },
  {
    id: 'vangogh-night-cafe',
    title: '《夜间咖啡厅》',
    artist: '梵高',
    year: '1888',
    themeColor: '#3B281E',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/4/45/Van_Gogh_-_The_Night_Caf%C3%A9_%281888%29.jpg/3840px-Van_Gogh_-_The_Night_Caf%C3%A9_%281888%29.jpg',
  },
  {
    id: 'vangogh-mulberry-tree',
    title: '《桑树》',
    artist: '梵高',
    year: '1889',
    themeColor: '#4A3820',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/4/43/Vincent_van_Gogh_-_Moerbeiboom.jpg',
  },
  {
    id: 'monet-san-giorgio',
    title: '《黄昏的圣乔治马焦雷岛》',
    artist: '莫奈',
    year: '1908',
    themeColor: '#3B3542',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/f/fc/Amgueddfa_Cymru_-_San_Giorgio_Maggiore_yn_y_Gwyll_-_San_Giorgio_Maggiore%2C_Twilight_-_220983.jpeg',
  },
  {
    id: 'monet-poppies',
    title: '《罂粟花田》',
    artist: '莫奈',
    year: '1873',
    themeColor: '#3D4F40',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/8/89/Claude_Monet_-_Poppy_Field_-_Google_Art_Project.jpg/3840px-Claude_Monet_-_Poppy_Field_-_Google_Art_Project.jpg',
  },
  {
    id: 'monet-magpie',
    title: '《喜鹊》',
    artist: '莫奈',
    year: '1868–1869',
    themeColor: '#4F575C',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/7/78/Claude_Monet_-_The_Magpie_-_Google_Art_Project.jpg',
  },
  {
    id: 'hokusai-red-fuji',
    title: '《凯风快晴》',
    artist: '葛饰北斋',
    year: '1831',
    themeColor: '#4C3328',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/0/00/%E3%80%8C%E5%AF%8C%E5%B6%BD%E4%B8%89%E5%8D%81%E5%85%AD%E6%99%AF_%E5%87%B1%E9%A2%A8%E5%BF%AB%E6%99%B4%E3%80%8D-South_Wind%2C_Clear_Sky_%28Gaif%C5%AB_kaisei%29%2C_also_known_as_Red_Fuji%2C_from_the_series_Thirty-six_Views_of_Mount_Fuji_%28Fugaku_sanj%C5%ABrokkei%29_MET_DP141062.jpg',
  },
  {
    id: 'hiroshige-sudden-shower',
    title: '《大桥骤雨》',
    artist: '歌川广重',
    year: '1857',
    themeColor: '#24333A',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/2/26/Utagawa_Hiroshige_-_Evening_Shower_at_Atake_and_the_Great_Bridge.jpg/3840px-Utagawa_Hiroshige_-_Evening_Shower_at_Atake_and_the_Great_Bridge.jpg',
  },
  {
    id: 'hiroshige-plum-park',
    title: '《龟户梅屋铺》',
    artist: '歌川广重',
    year: '1857',
    themeColor: '#363C38',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/a/a8/De_pruimenboomgaard_te_Kameido-Rijksmuseum_RP-P-1956-743.jpeg',
  },
  {
    id: 'friedrich-monk-sea',
    title: '《海边的修士》',
    artist: '弗里德里希',
    year: '1808–1810',
    themeColor: '#222830',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/2/21/Caspar_David_Friedrich_-_Der_M%C3%B6nch_am_Meer_-_Google_Art_Project.jpg',
  },
  {
    id: 'friedrich-chalk-cliffs',
    title: '《吕根岛的白垩悬崖》',
    artist: '弗里德里希',
    year: '1818',
    themeColor: '#384C54',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/a/a7/Caspar_David_Friedrich%27s_Chalk_Cliffs_on_R%C3%BCgen.jpg',
  },
  {
    id: 'friedrich-two-men-moon',
    title: '《两个人眺望月亮》',
    artist: '弗里德里希',
    year: '1819',
    themeColor: '#28231E',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/f/ff/Caspar_David_Friedrich_-_Two_Men_Contemplating_the_Moon_-_Google_Art_Project.jpg',
  },
  {
    id: 'friedrich-sea-of-ice',
    title: '《冰海》',
    artist: '弗里德里希',
    year: '1823–1824',
    themeColor: '#38434A',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/0/0c/Caspar_David_Friedrich_-_Das_Eismeer_-_Hamburger_Kunsthalle_-_02.jpg',
  },
  {
    id: 'friedrich-abbey-oakwood',
    title: '《橡树林中的修道院》',
    artist: '弗里德里希',
    year: '1809–1810',
    themeColor: '#25221E',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/3/32/Caspar_David_Friedrich_-_Abtei_im_Eichwald_-_Google_Art_Project.jpg',
  },
  {
    id: 'turner-rain-steam-speed',
    title: '《雨、蒸汽和速度》',
    artist: '透纳',
    year: '1844',
    themeColor: '#4A4035',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/3/35/Rain_Steam_and_Speed_the_Great_Western_Railway.jpg/3840px-Rain_Steam_and_Speed_the_Great_Western_Railway.jpg',
  },
  {
    id: 'turner-norham-castle',
    title: '《诺勒姆城堡日出》',
    artist: '透纳',
    year: '1845',
    themeColor: '#4F493F',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/3/33/Joseph_Mallord_William_Turner_-_Norham_Castle%2C_Sunrise_-_WGA23182.jpg',
  },
  {
    id: 'turner-slave-ship',
    title: '《暴风雨后的海景》',
    artist: '透纳',
    year: '1840',
    themeColor: '#4C2E24',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/2/26/Slave-ship.jpg',
  },
  {
    id: 'aivazovsky-ninth-wave',
    title: '《第九浪》',
    artist: '艾瓦佐夫斯基',
    year: '1850',
    themeColor: '#2D3A3E',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/4/4a/Hovhannes_Aivazovsky_-_The_Ninth_Wave_-_Google_Art_Project.jpg/3840px-Hovhannes_Aivazovsky_-_The_Ninth_Wave_-_Google_Art_Project.jpg',
  },
  {
    id: 'shishkin-morning-pine',
    title: '《松树林的早晨》',
    artist: '希什金',
    year: '1889',
    themeColor: '#323E2E',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/2/20/Utro_v_sosnovom_lesu.jpg/3840px-Utro_v_sosnovom_lesu.jpg',
  },
  {
    id: 'kuindzhi-moonlit-night',
    title: '《第聂伯河上的月夜》',
    artist: '库因芝',
    year: '1880',
    themeColor: '#101A1F',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/2/2b/Kuindzhi_Moonlit_night_on_the_Dnieper_1880_grm_x2.jpg',
  },
  {
    id: 'bierstadt-sierra-nevada',
    title: '《内华达山脉》',
    artist: '比尔施塔特',
    year: '1868',
    themeColor: '#313D3A',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/5/5f/Bierstadt_-_Among_the_Sierra_Nevada_Mountains_-_1868.jpg/3840px-Bierstadt_-_Among_the_Sierra_Nevada_Mountains_-_1868.jpg',
  },
  {
    id: 'church-cotopaxi',
    title: '《科托帕希火山》',
    artist: '弗雷德里克·丘奇',
    year: '1862',
    themeColor: '#4A3124',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/6/60/Cotopaxi_church.jpg/3840px-Cotopaxi_church.jpg',
  },
  {
    id: 'cole-oxbow',
    title: '《牛轭湖》',
    artist: '托马斯·科尔',
    year: '1836',
    themeColor: '#2F3A2B',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/b/b1/Cole_Thomas_The_Oxbow_%28The_Connecticut_River_near_Northampton_1836%29.jpg',
  },
  {
    id: 'constable-hay-wain',
    title: '《干草车》',
    artist: '康斯特布尔',
    year: '1821',
    themeColor: '#353C2E',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/0/0f/John_Constable_-_The_Hay_Wain_%281821%29_-_National_Gallery.jpg/3840px-John_Constable_-_The_Hay_Wain_%281821%29_-_National_Gallery.jpg',
  },
  {
    id: 'constable-salisbury',
    title: '《索尔兹伯里大教堂》',
    artist: '康斯特布尔',
    year: '1823',
    themeColor: '#35413C',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/2/22/John_Constable_-_Salisbury_Cathedral_from_the_Bishop%27s_Grounds.jpg',
  },
  {
    id: 'renoir-moulin-galette',
    title: '《煎饼磨坊的舞会》',
    artist: '雷诺阿',
    year: '1876',
    themeColor: '#2C3140',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/6/6f/Renoir%2C_Pierre-Auguste_-_Dance_at_Le_Moulin_de_la_Galette%2C_1876.jpg/3840px-Renoir%2C_Pierre-Auguste_-_Dance_at_Le_Moulin_de_la_Galette%2C_1876.jpg',
  },
  {
    id: 'renoir-boating-party',
    title: '《游艇上的午餐》',
    artist: '雷诺阿',
    year: '1881',
    themeColor: '#3C3932',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/8/8d/Pierre-Auguste_Renoir_-_Luncheon_of_the_Boating_Party_-_Google_Art_Project.jpg/3840px-Pierre-Auguste_Renoir_-_Luncheon_of_the_Boating_Party_-_Google_Art_Project.jpg',
  },
  {
    id: 'renoir-umbrellas',
    title: '《雨伞》',
    artist: '雷诺阿',
    year: '1881–1886',
    themeColor: '#2A3342',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/e/eb/Pierre-Auguste_Renoir%2C_The_Umbrellas%2C_ca._1881-86.jpg',
  },
  {
    id: 'renoir-two-sisters',
    title: '《露台上的两姐妹》',
    artist: '雷诺阿',
    year: '1881',
    themeColor: '#3A4338',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/f/f6/Two_Sisters_%28On_the_Terrace%29.jpg/3840px-Two_Sisters_%28On_the_Terrace%29.jpg',
  },
  {
    id: 'degas-blue-dancers',
    title: '《蓝色舞者》',
    artist: '德加',
    year: '1899',
    themeColor: '#283F52',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/0/08/Edgar_Degas_-_Blue_Dancers_%281898_Pushkin_Museum%29.jpg/3840px-Edgar_Degas_-_Blue_Dancers_%281898_Pushkin_Museum%29.jpg',
  },
  {
    id: 'degas-ballet-class',
    title: '《舞蹈课》',
    artist: '德加',
    year: '1874',
    themeColor: '#3E3A30',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/3/3a/Edgar_Degas_-_La_Classe_de_danse.jpg/3840px-Edgar_Degas_-_La_Classe_de_danse.jpg',
  },
  {
    id: 'caillebotte-paris-street',
    title: '《巴黎街道：雨天》',
    artist: '卡耶博特',
    year: '1877',
    themeColor: '#383B3E',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/1/17/Gustave_Caillebotte_-_Paris_Street%3B_Rainy_Day_-_Google_Art_Project.jpg/3840px-Gustave_Caillebotte_-_Paris_Street%3B_Rainy_Day_-_Google_Art_Project.jpg',
  },
  {
    id: 'caillebotte-floor-scrapers',
    title: '《刨地板的工人》',
    artist: '卡耶博特',
    year: '1875',
    themeColor: '#332C25',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/c/c0/Gustave_Caillebotte_-_The_Floor_Planers_-_Google_Art_Project.jpg/3840px-Gustave_Caillebotte_-_The_Floor_Planers_-_Google_Art_Project.jpg',
  },
  {
    id: 'cezanne-mont-sainte-victoire',
    title: '《圣维克多山》',
    artist: '塞尚',
    year: '1904',
    themeColor: '#36443F',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/0/00/Paul_C%C3%A9zanne_-_Montagne_Saint-victoire_-_Google_Art_Project.jpg',
  },
  {
    id: 'cezanne-card-players',
    title: '《玩纸牌者》',
    artist: '塞尚',
    year: '1894–1895',
    themeColor: '#2D2724',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/6/69/Les_Joueurs_de_cartes%2C_par_Paul_C%C3%A9zanne.jpg/3840px-Les_Joueurs_de_cartes%2C_par_Paul_C%C3%A9zanne.jpg',
  },
  {
    id: 'gauguin-tahitian-women',
    title: '《塔希提的女人》',
    artist: '高更',
    year: '1891',
    themeColor: '#44352B',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/7/73/Paul_Gauguin_056.jpg',
  },
  {
    id: 'gauguin-where-do-we-come',
    title: '《我们从何处来》',
    artist: '高更',
    year: '1897',
    themeColor: '#26342F',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/0/0a/Gauguin_-_Where_Do_We_Come_From%3F_What_Are_We%3F_Where_Are_We_Going%3F_%281897-98%29.jpg/3840px-Gauguin_-_Where_Do_We_Come_From%3F_What_Are_We%3F_Where_Are_We_Going%3F_%281897-98%29.jpg',
  },
  {
    id: 'morisot-cradle',
    title: '《摇篮》',
    artist: '莫里索',
    year: '1872',
    themeColor: '#3B3A3B',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/a/ac/Berthe_Morisot_008.jpg',
  },
  {
    id: 'seurat-bathers-asnieres',
    title: '《阿尼埃尔的浴者》',
    artist: '修拉',
    year: '1884',
    themeColor: '#3E4C4A',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/e/eb/Baigneurs_a_Asnieres.jpg/3840px-Baigneurs_a_Asnieres.jpg',
  },
  {
    id: 'klimt-adele-i',
    title: '《阿黛尔·布洛赫-鲍尔像 I》',
    artist: '克林姆特',
    year: '1907',
    themeColor: '#362D18',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/1/18/Gustav_Klimt%2C_1907%2C_Adele_Bloch-Bauer_I%2C_Neue_Galerie_New_York.jpg',
  },
  {
    id: 'klimt-danae',
    title: '《达娜厄》',
    artist: '克林姆特',
    year: '1907',
    themeColor: '#2F2320',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/c/c8/Gustav_Klimt_010.jpg',
  },
  {
    id: 'klimt-tree-of-life',
    title: '《生命之树》',
    artist: '克林姆特',
    year: '1909',
    themeColor: '#3A3122',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/b/b0/Klimt_-_Nine_Cartoons_for_the_Stoclet_Frieze-_Part_4%2C_Part_of_the_tree_of_life_%281910-11%29.jpg/3840px-Klimt_-_Nine_Cartoons_for_the_Stoclet_Frieze-_Part_4%2C_Part_of_the_tree_of_life_%281910-11%29.jpg',
  },
  {
    id: 'rousseau-sleeping-gypsy',
    title: '《沉睡的吉普赛人》',
    artist: '亨利·卢梭',
    year: '1897',
    themeColor: '#1E2836',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/0/06/La_Boh%C3%A9mienne_endormie.jpg/3840px-La_Boh%C3%A9mienne_endormie.jpg',
  },
  {
    id: 'rousseau-dream',
    title: '《梦》',
    artist: '亨利·卢梭',
    year: '1910',
    themeColor: '#1E3126',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/e/eb/Henri_Rousseau_-_Le_R%C3%AAve_-_Google_Art_Project.jpg/3840px-Henri_Rousseau_-_Le_R%C3%AAve_-_Google_Art_Project.jpg',
  },
  {
    id: 'rousseau-tropical-storm',
    title: '《热带风暴中的老虎》',
    artist: '亨利·卢梭',
    year: '1891',
    themeColor: '#1F3025',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/f/fa/Surprised-Rousseau.jpg',
  },
  {
    id: 'munch-madonna',
    title: '《圣母》',
    artist: '蒙克',
    year: '1894',
    themeColor: '#2C1B1B',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/5/5f/Edvard_Munch_-_Madonna_-_Google_Art_Project.jpg',
  },
  {
    id: 'franz-marc-blue-horse',
    title: '《蓝马 I》',
    artist: '弗朗茨·马尔克',
    year: '1911',
    themeColor: '#283A4E',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/8/82/Marc%2C_Franz_-_Blue_Horse_I_-_Google_Art_Project.jpg/3840px-Marc%2C_Franz_-_Blue_Horse_I_-_Google_Art_Project.jpg',
  },
  {
    id: 'redon-cyclops',
    title: '《独眼巨人》',
    artist: '雷东',
    year: '1914',
    themeColor: '#344042',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/b/be/Odilon_Redon_-_The_Cyclops%2C_c._1914.jpg',
  },
  {
    id: 'kandinsky-composition-vii',
    title: '《构图七号》',
    artist: '康定斯基',
    year: '1913',
    themeColor: '#383A42',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/0/01/Composition_VII_-_Wassily_Kandinsky%2C_GAC.jpg/3840px-Composition_VII_-_Wassily_Kandinsky%2C_GAC.jpg',
  },
  {
    id: 'vermeer-view-delft',
    title: '《代尔夫特风景》',
    artist: '维米尔',
    year: '1660–1661',
    themeColor: '#2E343D',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/a/a2/Vermeer-view-of-delft.jpg',
  },
  {
    id: 'vermeer-astronomer',
    title: '《天文学家》',
    artist: '维米尔',
    year: '1668',
    themeColor: '#232422',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/e/e4/Johannes_Vermeer_-_The_Astronomer_-_1668.jpg/3840px-Johannes_Vermeer_-_The_Astronomer_-_1668.jpg',
  },
  {
    id: 'vermeer-art-painting',
    title: '《绘画的艺术》',
    artist: '维米尔',
    year: '1666',
    themeColor: '#2E2A26',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/5/5e/Jan_Vermeer_-_The_Art_of_Painting_-_Google_Art_Project.jpg/3840px-Jan_Vermeer_-_The_Art_of_Painting_-_Google_Art_Project.jpg',
  },
  {
    id: 'botticelli-primavera',
    title: '《春》',
    artist: '波提切利',
    year: '1482',
    themeColor: '#262C22',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/3/3c/Botticelli-primavera.jpg/3840px-Botticelli-primavera.jpg',
  },
  {
    id: 'michelangelo-adam',
    title: '《创造亚当》',
    artist: '米开朗基罗',
    year: '1512',
    themeColor: '#484038',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/5/5b/Michelangelo_-_Creation_of_Adam_%28cropped%29.jpg',
  },
  {
    id: 'vinci-mona-lisa',
    title: '《蒙娜丽莎》',
    artist: '达·芬奇',
    year: '1503–1519',
    themeColor: '#2A2E25',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/e/ec/Mona_Lisa%2C_by_Leonardo_da_Vinci%2C_from_C2RMF_retouched.jpg/3840px-Mona_Lisa%2C_by_Leonardo_da_Vinci%2C_from_C2RMF_retouched.jpg',
  },
  {
    id: 'vinci-ermine',
    title: '《抱银貂的女子》',
    artist: '达·芬奇',
    year: '1489',
    themeColor: '#1C1C1F',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/b/bf/Lady_with_an_Ermine_-_Leonardo_da_Vinci_%28adjusted_levels%29.jpg/3840px-Lady_with_an_Ermine_-_Leonardo_da_Vinci_%28adjusted_levels%29.jpg',
  },
  {
    id: 'bruegel-hunters-snow',
    title: '《雪中猎人》',
    artist: '老彼得·勃鲁盖尔',
    year: '1565',
    themeColor: '#39403C',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/d/d8/Pieter_Bruegel_the_Elder_-_Hunters_in_the_Snow_%28Winter%29_-_Google_Art_Project.jpg/3840px-Pieter_Bruegel_the_Elder_-_Hunters_in_the_Snow_%28Winter%29_-_Google_Art_Project.jpg',
  },
  {
    id: 'bruegel-babel',
    title: '《巴别塔》',
    artist: '老彼得·勃鲁盖尔',
    year: '1563',
    themeColor: '#3E3A32',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/f/fc/Pieter_Bruegel_the_Elder_-_The_Tower_of_Babel_%28Vienna%29_-_Google_Art_Project_-_edited.jpg/3840px-Pieter_Bruegel_the_Elder_-_The_Tower_of_Babel_%28Vienna%29_-_Google_Art_Project_-_edited.jpg',
  },
  {
    id: 'leighton-flaming-june',
    title: '《燃烧的六月》',
    artist: '莱顿',
    year: '1895',
    themeColor: '#4A2B1D',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/8/8d/Flaming_June%2C_by_Frederic_Lord_Leighton_%281830-1896%29.jpg',
  },
  {
    id: 'sargent-carnation-lily',
    title: '《康乃馨、百合、百合、玫瑰》',
    artist: '萨金特',
    year: '1885–1886',
    themeColor: '#28362B',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/e/ed/John_Singer_Sargent_-_Carnation%2C_Lily%2C_Lily%2C_Rose_-_Google_Art_Project.jpg',
  },
  {
    id: 'sargent-madame-x',
    title: '《X夫人》',
    artist: '萨金特',
    year: '1884',
    themeColor: '#1C1B1E',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/a/a4/Madame_X_%28Madame_Pierre_Gautreau%29%2C_John_Singer_Sargent%2C_1884_%28unfree_frame_crop%29.jpg',
  },
  {
    id: 'whistler-nocturne-gold',
    title: '《黑与金的夜曲：落下的火箭》',
    artist: '惠斯勒',
    year: '1875',
    themeColor: '#121820',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/b/b1/Whistler-Nocturne_in_black_and_gold.jpg/3840px-Whistler-Nocturne_in_black_and_gold.jpg',
  },
  {
    id: 'whistler-nocturne-blue',
    title: '《蓝与金的夜曲》',
    artist: '惠斯勒',
    year: '1872–1875',
    themeColor: '#162436',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/6/66/James_Abbot_McNeill_Whistler_006.jpg',
  },
  {
    id: 'sorolla-walk-beach',
    title: '《海滩漫步》',
    artist: '索罗拉',
    year: '1909',
    themeColor: '#4A555C',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/d/d9/Joaqu%C3%ADn_Sorolla_y_Bastida_-_Strolling_along_the_Seashore_-_Google_Art_Project.jpg/3840px-Joaqu%C3%ADn_Sorolla_y_Bastida_-_Strolling_along_the_Seashore_-_Google_Art_Project.jpg',
  },
  {
    id: 'kramskoy-unknown-woman',
    title: '《无名女郎》',
    artist: '克拉姆斯柯依',
    year: '1883',
    themeColor: '#24292E',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/c/ce/Kramskoy_Portrait_of_a_Woman.jpg',
  },
  {
    id: 'delacroix-liberty',
    title: '《自由引导人民》',
    artist: '德拉克洛瓦',
    year: '1830',
    themeColor: '#2F2C2A',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/0/02/La_Libert%C3%A9_guidant_le_peuple_-_Eug%C3%A8ne_Delacroix_-_Mus%C3%A9e_du_Louvre_Peintures_RF_129_-_apr%C3%A8s_restauration_2024.jpg/3840px-La_Libert%C3%A9_guidant_le_peuple_-_Eug%C3%A8ne_Delacroix_-_Mus%C3%A9e_du_Louvre_Peintures_RF_129_-_apr%C3%A8s_restauration_2024.jpg',
  },
  {
    id: 'caravaggio-calling-matthew',
    title: '《圣马太蒙召》',
    artist: '卡拉瓦乔',
    year: '1599–1600',
    themeColor: '#1A1512',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/5/59/Caravaggio_%E2%80%94_The_Calling_of_Saint_Matthew.jpg/3840px-Caravaggio_%E2%80%94_The_Calling_of_Saint_Matthew.jpg',
  },
  {
    id: 'rembrandt-storm-galilee',
    title: '《加利利海的风暴》',
    artist: '伦勃朗',
    year: '1633',
    themeColor: '#1D2022',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/f/f3/Rembrandt_Christ_in_the_Storm_on_the_Lake_of_Galilee.jpg',
  },
  {
    id: 'goya-colossus',
    title: '《巨像》',
    artist: '戈雅',
    year: '1808–1812',
    themeColor: '#2A241E',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/b/be/El_coloso.jpg',
  },
  {
    id: 'durer-young-hare',
    title: '《野兔》',
    artist: '丢勒',
    year: '1502',
    themeColor: '#4A4338',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/4/44/Albrecht_D%C3%BCrer_-_Hare%2C_1502_-_Google_Art_Project.jpg',
  },
  {
    id: 'alma-tadema-spring',
    title: '《春》',
    artist: '阿尔玛-塔德玛',
    year: '1894',
    themeColor: '#463E38',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/4/47/Alma_Tadema_Spring.jpg/3840px-Alma_Tadema_Spring.jpg',
  },
  {
    id: 'homer-gulf-stream',
    title: '《墨西哥湾流》',
    artist: '温斯洛·霍默',
    year: '1899',
    themeColor: '#1E333A',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/b/bf/Winslow_Homer_-_The_Gulf_Stream_-_Metropolitan_Museum_of_Art.jpg/3840px-Winslow_Homer_-_The_Gulf_Stream_-_Metropolitan_Museum_of_Art.jpg',
  },
  {
    id: 'vermeer-milkmaid',
    title: '《倒牛奶的女仆》',
    artist: '维米尔',
    year: '1658',
    themeColor: '#353129',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/2/20/Johannes_Vermeer_-_Het_melkmeisje_-_Google_Art_Project.jpg/3840px-Johannes_Vermeer_-_Het_melkmeisje_-_Google_Art_Project.jpg',
  },
  {
    id: 'millais-ophelia',
    title: '《奥菲莉娅》',
    artist: '米莱斯',
    year: '1851–1852',
    themeColor: '#222D20',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/9/94/John_Everett_Millais_-_Ophelia_-_Google_Art_Project.jpg/3840px-John_Everett_Millais_-_Ophelia_-_Google_Art_Project.jpg',
  },
];
