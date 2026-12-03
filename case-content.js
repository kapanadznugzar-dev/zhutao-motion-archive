const portfolioCategories = {
  all: '全部', film: '短片', series: '剧集', game: '游戏影游', tvc: 'TVC',
  commerce: '竖屏种草', feed: '推广信息流', brand: '品牌设计', ip: '角色 IP',
};

const portfolioShopping = new Set(['tvc', 'commerce', 'feed']);

const portfolioCaseNotes = {
  protocol: {
    line: '实验设施里的三条视觉线索',
    context: '人物、空间和样本容器共用冷色调。图集可以逐项对照它们如何以不同方式引导视线。',
    sections: [
      ['人物轮廓', '青年采用低饱和的灰黑轮廓。表情设定板补充了近景中能读到的反应。', [0, 3]],
      ['实验设施', '培养槽、工业通道和权限门提供不同的空间尺度。蓝白灯光把它们连成同一个设施。', [1, 4, 5]],
      ['发光样本', '透明器皿让内部的光成为醒目的信息点。六视图可以对照容器在镜头中的形态。', [2, 6]],
    ],
  },
  redmoon: {
    line: '白衣、雪林与一把长剑',
    context: '以家族冤案为故事背景，重点看人物造型、雪林与庭院的空间层次，以及长剑如何贯穿人物动作。',
    sections: [
      ['人物造型', '白衣角色与雪地同处低饱和画面，衣料的折痕、发饰和持剑姿态让人物保持辨识度。', [0, 3]],
      ['雪林与庭院', '雪松岔路和传统庭院分别展示开阔纵深与有边界的建筑空间。', [1, 4, 5]],
      ['佩剑设定', '道具图集中可以放大查看剑柄、护手和剑鞘的轮廓。', [2, 6]],
    ],
  },
  arcade: {
    line: '霓虹灯下的千禧街机厅',
    context: '青年进入街机厅之后，店内人物、跳舞的少女与机台构成连续的空间体验。可从设定图对照片段。',
    sections: [
      ['角色与表情', '表情设定板提供角色在互动镜头里的不同反应。', [0]],
      ['机台与空间', '机台沿通道排列，形成纵深。彩色屏幕和霓虹反光交代了场景的年代感。', [1]],
      ['道具细节', '六视图提供从不同角度观察道具的依据，可对照画面里出现的轮廓。', [2]],
    ],
  },
  daynesta: {
    line: '从商品包装到广告关键帧',
    context: '将产品六视、标签特写和广告画面并置，观察同一瓶产品在不同光线和画面尺度下的识别度。',
    sections: [
      ['包装与标签', '外观六视用于核对瓶形与包装比例。特写补充标签、瓶盖及材质细节。', [0, 1]],
      ['广告关键帧', '对照正片与关键静帧，可以观察产品和成分画面如何交替出现。', [2, 3]],
    ],
  },
  frankie: {
    line: '品牌色如何在包装与传播画面里延续',
    context: '将平面、产品和生活方式场景放在一起，观察色块、字标和构图如何一起建立识别度。',
    sections: [
      ['品牌画面', '查看品牌主视觉及配色。可放大对照文字、色块和留白的关系。', [0, 1, 2, 3]],
      ['包装与传播', '其余设计稿展示品牌视觉在产品、平面画面和人像场景中的不同用法。', [4, 5, 6, 7]],
    ],
  },
  googa: {
    line: '从角色轮廓到应用场景',
    context: '圆润的比例、姿态变化和明快配色贯穿这组图像，可连着查看角色造型与应用画面。',
    sections: [
      ['形象与动作', '对照几组角色主视觉，查看轮廓、姿态和色彩关系的变化。', [0, 1, 2, 3]],
      ['延展画面', '查看角色进入其他画面后，比例、姿态和主色如何随应用变化。', [4, 5, 6]],
    ],
  },
};

function casePageHref(id, section) {
  const locationParams = new URLSearchParams(location.search);
  const params = new URLSearchParams({project: id});
  const originSection = section || locationParams.get('return') || location.hash.slice(1);
  if (['home', 'featured', 'cases', 'portfolio', 'lab'].includes(originSection)) params.set('return', originSection);
  for (const key of ['nebula', 'category', 'q', 'format']) {
    if (locationParams.has(key)) params.set(key, locationParams.get(key));
  }
  return './case.html?' + params;
}

function caseReturnHref() {
  const params = new URLSearchParams(location.search);
  const next = new URLSearchParams();
  for (const key of ['nebula', 'category', 'q', 'format']) {
    if (params.has(key)) next.set(key, params.get(key));
  }
  const section = params.get('return');
  const anchor = section === 'home' ? 'nebula-atlas' : ['featured', 'cases', 'portfolio', 'lab'].includes(section) ? section : 'portfolio';
  return './' + (next.size ? '?' + next : '') + '#' + anchor;
}

function caseAssetType(label, index, category) {
  if (/关键画面|影片截图|分镜/i.test(label)) return '关键画面';
  if (/场景|实验室|空间|雪松|古晶洞|废墟/i.test(label)) return '场景';
  if (/道具|容器|佩剑|晶体核/i.test(label)) return '道具';
  if (/角色|表情|青年|女子|Ethan/i.test(label)) return '角色';
  if (/产品外观|六视|包装/i.test(label)) return '产品外观';
  if (/特写|细节/i.test(label)) return '细节';
  if (['film', 'series', 'game'].includes(category) && index < 3) return ['角色', '场景', '道具'][index];
  return '视觉设定';
}
