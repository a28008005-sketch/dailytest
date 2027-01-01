/* ════════════════════════════════════════════════════════════════
   웨일리 몬스터 카드 — 모은 몬스터·바다 친구를 카드로 모으고, 마켓데이에 인쇄해 마켓 달러로 써요.
   앞부분(카드 목록·그리기)은 브라우저와 인쇄용 PDF 만들기(노드)에서 함께 씁니다.
   ════════════════════════════════════════════════════════════════ */
(function (root) {
'use strict';
const RAR = {
  N: { name: '노멀', val: 1, col: '#8fa7bf', col2: '#c9d6e3', stars: 1 },
  R: { name: '레어', val: 2, col: '#2f7cf0', col2: '#8cc0ff', stars: 2 },
  SR: { name: '슈퍼레어', val: 5, col: '#8a4dff', col2: '#d2b8ff', stars: 3 },
  UR: { name: '울트라레어', val: 10, col: '#e8a400', col2: '#ffe27a', stars: 4 },
  LR: { name: '레전드', val: 20, col: '#ff4f8b', col2: '#ffd1e3', stars: 5 },
  SEC: { name: '시크릿', val: 50, col: '#1b1530', col2: '#ffd75e', stars: 6 },
};
const ORDER = ['N', 'R', 'SR', 'UR', 'LR', 'SEC'];
const TYPES = {
  '물': '#2f9be8', '불': '#ff6a3d', '풀': '#43b552', '번개': '#f2b705', '바람': '#36c2b4', '땅': '#b07a45',
  '얼음': '#5cc8f0', '빛': '#f5b731', '어둠': '#6a4fb0', '강철': '#7f8fa3', '꿈': '#ff7fbf', '우주': '#3b2a9a',
};
// [아이디, 이름, 종류, 타입, 등급, 그림, 대표 단어(영어·뜻), 한 줄 소개]
const RAW = [
  // 바다 친구 (캡슐 뽑기)
  ['whale', '웨일리', '꼬마 고래', '물', 'N', 'arcade/img/whale_happy.webp', 'whale', '고래', '고래영어 바다의 첫 친구. 웃으면 물줄기가 퐁!'],
  ['clown', '방울이', '흰동가리', '물', 'N', 'arcade/img/clown.webp', 'fish', '물고기', '말미잘 집을 지키는 씩씩한 막내'],
  ['crab', '집게', '빨간 게', '땅', 'N', 'arcade/img/crab.webp', 'crab', '게', '옆으로 걸어도 길은 절대 안 잃어요'],
  ['jelly', '해파링', '아기 해파리', '꿈', 'N', 'arcade/img/jelly.webp', 'jellyfish', '해파리', '둥둥 떠다니며 노래를 불러요'],
  ['puffer', '뽀글이', '복어', '물', 'N', 'arcade/img/puffer.webp', 'balloon', '풍선', '놀라면 풍선처럼 빵빵!'],
  ['seahorse', '해마루', '해마', '바람', 'N', 'arcade/img/seahorse.webp', 'horse', '말', '꼬리로 해초를 꼭 잡고 쉬어요'],
  ['squid', '오징', '오징어', '물', 'N', 'arcade/img/squid.webp', 'ink', '잉크', '먹물로 그림 그리기가 취미'],
  ['star', '별이', '불가사리', '빛', 'N', 'arcade/img/star.webp', 'star', '별', '밤이면 하늘 별과 이야기해요'],
  ['penguin', '펭펭', '펭귄', '얼음', 'N', 'arcade/img/penguin.webp', 'ice', '얼음', '얼음 미끄럼틀의 챔피언'],
  ['octo', '문문', '문어', '물', 'R', 'arcade/img/octo.webp', 'octopus', '문어', '여덟 팔로 책 여덟 권을 동시에!'],
  ['turtle', '거북돌이', '바다거북', '땅', 'R', 'arcade/img/turtle.webp', 'slow', '느린', '느려도 끝까지 가는 바다 여행가'],
  ['seal', '몽실', '아기 물범', '얼음', 'R', 'arcade/img/seal.webp', 'soft', '부드러운', '하얀 털이 구름처럼 몽실몽실'],
  ['otter', '달수', '수달', '물', 'R', 'arcade/img/otter.webp', 'shell', '조개', '배 위에서 조개를 똑똑 깨요'],
  ['shark', '샤키', '아기 상어', '물', 'R', 'arcade/img/shark.webp', 'fast', '빠른', '바다에서 제일 빠른 지느러미'],
  ['sq_octo', '책 읽는 문문 공주', '문어 공주', '꿈', 'SR', 'expedition/img/sq_octo.webp', 'princess', '공주', '해저 도서관의 책을 다 읽었대요'],
  ['sq_seal', '방패 기사 몽실', '물범 기사', '강철', 'SR', 'expedition/img/sq_seal.webp', 'shield', '방패', '닻 방패로 친구들을 지켜요'],
  ['sq_turtle', '등불 거북', '등불 거북', '빛', 'SR', 'expedition/img/sq_turtle.webp', 'lantern', '등불', '깊은 바다 길을 밝혀 주는 안내자'],
  ['hero_nav', '별자리 항해사 웨일리', '항해사 고래', '우주', 'SR', 'expedition/img/hero_nav.webp', 'compass', '나침반', '별을 읽고 길을 찾는 항해사'],
  ['hero_smith', '발명가 웨일리', '발명가 고래', '강철', 'SR', 'expedition/img/hero_smith.webp', 'invent', '발명하다', '망치 하나로 무엇이든 뚝딱'],
  ['hero', '물빛 기사 웨일리', '기사 고래', '물', 'LR', 'expedition/img/hero.webp', 'brave', '용감한', '해저 왕국을 지키는 물빛 기사'],
  ['hero_captain', '캡틴 웨일리', '선장 고래', '바람', 'LR', 'expedition/img/hero_captain.webp', 'captain', '선장', '일곱 바다를 누빈 전설의 선장'],
  ['sub', '황금 잠수함', '보물 잠수함', '강철', 'LR', 'expedition/img/sub.webp', 'treasure', '보물', '가장 깊은 바다의 보물을 찾아요'],
  // 몬스터 (몬스터 잡기·카드 팩)
  ['fire_pup', '파이로', '불꽃 강아지', '불', 'N', 'game/mon/fire_pup.webp', 'puppy', '강아지', '꼬리를 흔들면 불꽃이 반짝'],
  ['water_bun', '퐁퐁', '물방울 토끼', '물', 'N', 'game/mon/water_bun.webp', 'rabbit', '토끼', '깡총 뛸 때마다 물방울이 퐁퐁'],
  ['leaf_ham', '초롱', '새싹 햄스터', '풀', 'N', 'game/mon/leaf_ham.webp', 'seed', '씨앗', '볼 주머니에 씨앗을 가득 모아요'],
  ['ice_cat', '프로스티', '얼음 고양이', '얼음', 'N', 'game/mon/ice_cat.webp', 'cold', '차가운', '발바닥이 닿는 곳마다 눈꽃이 피어요'],
  ['cloud_sheep', '뭉게', '구름 양', '바람', 'N', 'game/mon/cloud_sheep.webp', 'cloud', '구름', '낮잠을 자면 하늘로 둥실'],
  ['flower_kit', '플로라', '꽃 고양이', '풀', 'N', 'game/mon/flower_kit.webp', 'flower', '꽃', '머리 위 꽃에서 달콤한 향기가 나요'],
  ['jelly_pup', '몽글', '젤리 강아지', '꿈', 'N', 'game/mon/jelly_pup.webp', 'jelly', '젤리', '말랑말랑 안기면 기분이 좋아져요'],
  ['mush_frog', '머쉬', '버섯 개구리', '풀', 'N', 'game/mon/mush_frog.webp', 'frog', '개구리', '비 오는 날 버섯 모자로 노래해요'],
  ['ghost_mallow', '부기', '마시멜로 유령', '어둠', 'N', 'game/mon/ghost_mallow.webp', 'ghost', '유령', '무섭지 않은 유령, 사실 겁이 많아요'],
  ['rock_bear', '록키', '바위 곰', '땅', 'R', 'game/mon/rock_bear.webp', 'strong', '힘센', '바위를 번쩍! 하지만 꿀을 제일 좋아해요'],
  ['star_bat', '미르', '별 박쥐', '어둠', 'R', 'game/mon/star_bat.webp', 'night', '밤', '밤하늘에 별을 하나씩 달아요'],
  ['thunder_hog', '스파키', '찌릿 고슴도치', '번개', 'R', 'game/mon/thunder_hog.webp', 'electric', '전기의', '가시마다 찌릿찌릿 전기가 흘러요'],
  ['lava_lizard', '라바리', '용암 도마뱀', '불', 'R', 'game/mon/lava_lizard.webp', 'hot', '뜨거운', '뜨거운 돌 위에서 낮잠을 자요'],
  ['moon_owl', '루나', '달빛 부엉이', '빛', 'R', 'game/mon/moon_owl.webp', 'moon', '달', '보름달이 뜨면 지혜가 두 배'],
  ['crystal_fawn', '루미', '수정 아기사슴', '빛', 'R', 'game/mon/crystal_fawn.webp', 'shiny', '반짝이는', '뿔에서 무지개 빛이 흘러요'],
  ['rainbow_snail', '레니', '무지개 달팽이', '꿈', 'R', 'game/mon/rainbow_snail.webp', 'rainbow', '무지개', '지나간 길에 무지개가 남아요'],
  ['blue_wolf', '블루팡', '푸른 늑대', '물', 'R', 'game/mon/blue_wolf.webp', 'wolf', '늑대', '파도처럼 빠르게 달리는 바다 늑대'],
  ['ice_fox', '스노리', '눈꽃 여우', '얼음', 'R', 'game/mon/ice_fox.webp', 'snow', '눈', '꼬리를 흔들면 첫눈이 내려요'],
  ['candy_dragon', '캔디롱', '사탕 아기용', '꿈', 'SR', 'game/mon/candy_dragon.webp', 'sweet', '달콤한', '불 대신 사탕을 뿜는 아기용'],
  ['crow_knight', '카락', '까마귀 기사', '어둠', 'SR', 'game/mon/crow_knight.webp', 'knight', '기사', '검은 날개로 밤의 숲을 지켜요'],
  ['forest_stag', '엘크린', '숲의 사슴왕', '풀', 'SR', 'game/mon/forest_stag.webp', 'forest', '숲', '발걸음마다 새싹이 돋아요'],
  ['magma_turtle', '마그모', '화산 거북', '불', 'SR', 'game/mon/magma_turtle.webp', 'volcano', '화산', '등껍질 위에 작은 화산이 있어요'],
  ['mecha_beetle', '볼트', '기계 장수풍뎅이', '강철', 'SR', 'game/mon/mecha_beetle.webp', 'robot', '로봇', '날개를 펴면 제트 엔진이 부웅'],
  ['ninja_panther', '쉐도', '그림자 표범', '어둠', 'SR', 'game/mon/ninja_panther.webp', 'shadow', '그림자', '그림자 속을 소리 없이 달려요'],
  ['wind_falcon', '윈디', '바람 매', '바람', 'SR', 'game/mon/wind_falcon.webp', 'wind', '바람', '태풍보다 빠른 날갯짓'],
  ['storm_shark', '썬더핀', '폭풍 상어', '물', 'SR', 'game/mon/storm_shark.webp', 'storm', '폭풍', '지느러미에 번개 구름을 달고 다녀요'],
  ['lava_rhino', '볼카노', '용암 코뿔소', '불', 'SR', 'game/mon/lava_rhino.webp', 'horn', '뿔', '용암 뿔로 바위벽도 쾅!'],
  ['thunder_tiger', '라이가', '천둥 호랑이', '번개', 'UR', 'game/mon/thunder_tiger.webp', 'thunder', '천둥', '포효 한 번에 하늘이 번쩍'],
  ['solar_lion', '레오솔', '태양 사자', '빛', 'UR', 'game/mon/solar_lion.webp', 'sun', '태양', '갈기가 아침 해처럼 빛나요'],
  ['thunder_eagle', '볼테온', '번개 독수리', '번개', 'UR', 'game/mon/thunder_eagle.webp', 'eagle', '독수리', '구름 위에서 번개를 부르는 왕'],
  ['sea_serpent', '세렌', '파도 바다용', '물', 'UR', 'game/mon/sea_serpent.webp', 'wave', '파도', '바다의 파도를 노래로 다스려요'],
  ['rune_golem', '룬가드', '룬 골렘', '땅', 'UR', 'game/mon/rune_golem.webp', 'ancient', '고대의', '천 년 동안 유적을 지킨 수호자'],
  ['crystal_dragon', '크리스타', '수정 드래곤', '얼음', 'UR', 'game/mon/crystal_dragon.webp', 'crystal', '수정', '비늘 하나하나가 보석이에요'],
  ['galaxy_dragon', '갤럭시온', '은하 드래곤', '우주', 'LR', 'game/mon/galaxy_dragon.webp', 'galaxy', '은하', '날개 안에 별이 가득한 우주의 용'],
  ['phoenix', '솔라피닉', '태양 불사조', '불', 'LR', 'game/mon/phoenix.webp', 'phoenix', '불사조', '쓰러져도 다시 날아오르는 불꽃새'],
  // 시크릿 (정말 구하기 힘든 카드)
  ['sec_whale', '무지개 웨일리', '시크릿 · 무지개 고래', '꿈', 'SEC', 'arcade/img/whale_wow.webp', 'dream', '꿈', '모든 바다 친구가 꿈꾸는 전설의 무지개 고래'],
  ['sec_galaxy', '황금 갤럭시온', '시크릿 · 황금 은하룡', '우주', 'SEC', 'game/mon/galaxy_dragon.webp', 'gold', '금', '천 번에 한 번, 황금빛으로 나타나는 은하룡'],
  ['sec_phoenix', '새벽빛 솔라피닉', '시크릿 · 새벽 불사조', '빛', 'SEC', 'game/mon/phoenix.webp', 'dawn', '새벽', '새벽이 올 때만 보이는 불사조'],
  // 새 바다 친구 (2026.12.30 캡슐 뽑기 확장)
  ['clown_happy', '방긋 방울이', '흰동가리', '물', 'N', 'arcade/img/clown_happy.webp', 'happy', '행복한', '웃음 소리가 산호초까지 울려요'],
  ['clown_wow', '깜짝 방울이', '흰동가리', '물', 'N', 'arcade/img/clown_wow.webp', 'surprise', '놀라다', '새 단어를 보면 눈이 동그래져요'],
  ['crab_happy', '신난 집게', '빨간 게', '땅', 'N', 'arcade/img/crab_happy.webp', 'dance', '춤추다', '집게를 딱딱 치며 춤을 춰요'],
  ['crab_swim', '헤엄치는 집게', '빨간 게', '물', 'N', 'arcade/img/crab_swim.webp', 'swim', '헤엄치다', '걷는 것보다 헤엄이 더 빨라요'],
  ['octo_happy', '방긋 문문', '아기 문어', '꿈', 'N', 'arcade/img/octo_happy.webp', 'smile', '미소', '여덟 팔로 동시에 손을 흔들어요'],
  ['turtle_happy', '방긋 거북돌이', '아기 거북', '땅', 'N', 'arcade/img/turtle_happy.webp', 'friend', '친구', '등껍질에 친구를 태워 줘요'],
  ['seal_happy', '방긋 몽실', '아기 물범', '얼음', 'N', 'arcade/img/seal_happy.webp', 'snow', '눈', '눈 오는 날이 제일 좋아요'],
  ['seal_swim', '헤엄치는 몽실', '아기 물범', '물', 'N', 'arcade/img/seal_swim.webp', 'wave', '파도', '파도를 타고 미끄러져요'],
  ['m_crab', '기사 꽃게', '꽃게 기사', '강철', 'R', 'expedition/img/m_crab.webp', 'knight', '기사', '투구를 쓰고 산호 성을 지켜요'],
  ['m_jelly', '마법사 해파링', '해파리 마법사', '꿈', 'R', 'expedition/img/m_jelly.webp', 'magic', '마법', '빛나는 구슬로 주문을 외워요'],
  ['m_angler', '등불 아귀', '심해 아귀', '어둠', 'R', 'expedition/img/m_angler.webp', 'deep', '깊은', '깜깜한 바다에서 등불을 켜요'],
  ['m_urchin', '돌주먹 성게', '성게 골렘', '땅', 'R', 'expedition/img/m_urchin.webp', 'strong', '힘센', '가시보다 주먹이 더 단단해요'],
  ['m_shark', '해적 선장 샤키', '해적 상어', '바람', 'SR', 'expedition/img/m_shark.webp', 'pirate', '해적', '보물 지도는 늘 모자 속에 있어요'],
  ['gh_seahorse', '유령 기사 해마루', '해마 기사', '어둠', 'SR', 'expedition/img/gh_seahorse.webp', 'ghost', '유령', '달밤에만 은빛 창을 들어요'],
  ['gh_shark', '그림자 닌자 샤키', '닌자 상어', '어둠', 'SR', 'expedition/img/gh_shark.webp', 'shadow', '그림자', '그림자 속으로 사라졌다 나타나요'],
  ['gh_manta', '별빛 만타', '룬 만타', '우주', 'SR', 'expedition/img/gh_manta.webp', 'galaxy', '은하', '날개에 별자리 지도가 새겨져 있어요'],
  ['hero_sniper', '정찰병 웨일리', '정찰 고래', '바람', 'SR', 'expedition/img/hero_sniper.webp', 'target', '목표', '먼 곳까지 한눈에 살펴요'],
  ['gh_kraken', '보랏빛 크라켄', '왕관 크라켄', '어둠', 'LR', 'expedition/img/gh_kraken.webp', 'crown', '왕관', '깊은 바다의 왕관을 쓴 크라켄'],
  ['boss', '보물왕 크라켄', '크라켄 대왕', '불', 'LR', 'expedition/img/boss.webp', 'king', '왕', '황금 보물상자를 품은 바다의 왕'],
  ['m_gold', '황금 해파리', '황금 해파리', '빛', 'LR', 'expedition/img/m_gold.webp', 'gold', '금', '머리에 금화가 가득한 행운의 해파리'],
  // 새 전설 (2026.12.31)
  ['leg_aurora', '오로라 용왕 웨일리', '전설 · 바다 용왕', '꿈', 'LR', 'island/img/leg_aurora.webp', 'legend', '전설', '무지개 비늘과 용의 날개를 가진 바다의 왕'],
  ['leg_diamond', '다이아 기사 웨일리', '전설 · 다이아 기사', '얼음', 'LR', 'island/img/leg_diamond.webp', 'diamond', '다이아몬드', '얼음 수정 갑옷으로 산호성을 지켜요'],
  ['leg_phoenix', '불사조 황금 웨일리', '전설 · 황금 불사조', '불', 'LR', 'island/img/leg_phoenix.webp', 'golden', '황금의', '불꽃 날개를 펴면 금화가 쏟아져요'],
  ['leg_shadow', '번개 그림자 웨일리', '전설 · 번개 그림자', '번개', 'LR', 'island/img/leg_shadow.webp', 'thunder', '천둥', '천둥이 치는 밤에만 나타나는 그림자 고래'],
  // 새 캡슐 친구 48종 (2026.12.31)
  ['w_cap', '홈런 웨일리', '야구 소년 고래', '바람', 'N', 'island/img/w_cap.webp', 'homerun', '홈런', '모자를 거꾸로 쓰면 홈런이 나와요'],
  ['w_beanie', '포근 비니 웨일리', '겨울 고래', '얼음', 'N', 'island/img/w_beanie.webp', 'warm', '따뜻한', '추운 날에도 비니 하나면 포근해요'],
  ['w_bunny', '깡총 웨일리', '토끼귀 고래', '꿈', 'N', 'island/img/w_bunny.webp', 'jump', '뛰다', '깡총깡총 뛰면 파도가 춤춰요'],
  ['w_party', '빵빠레 웨일리', '파티 고래', '꿈', 'N', 'island/img/w_party.webp', 'party', '파티', '생일 친구를 제일 먼저 축하해요'],
  ['w_phones', '비트 웨일리', '음악 고래', '바람', 'N', 'island/img/w_phones.webp', 'music', '음악', '바닷속 노래를 헤드폰으로 들어요'],
  ['w_straw', '여름방학 웨일리', '여름 고래', '빛', 'N', 'island/img/w_straw.webp', 'summer', '여름', '밀짚모자를 쓰고 해변에서 낮잠을 자요'],
  ['w_prop', '빙글콥터 웨일리', '프로펠러 고래', '바람', 'N', 'island/img/w_prop.webp', 'fly', '날다', '모자 프로펠러로 하늘을 빙글빙글'],
  ['w_shades', '쿨쿨 선글 웨일리', '멋쟁이 고래', '빛', 'N', 'island/img/w_shades.webp', 'cool', '멋진', '눈부신 햇살도 선글라스면 문제없어요'],
  ['w_heart', '러브러브 웨일리', '하트 고래', '꿈', 'N', 'island/img/w_heart.webp', 'love', '사랑', '친구를 보면 하트가 뿅뿅 나와요'],
  ['w_dive', '풍덩 다이버 웨일리', '다이버 고래', '물', 'N', 'island/img/w_dive.webp', 'dive', '잠수하다', '고글을 쓰고 깊은 바다로 풍덩'],
  ['w_3d', '팝콘 영화관 웨일리', '영화 고래', '꿈', 'N', 'island/img/w_3d.webp', 'movie', '영화', '3D 안경으로 보면 물고기가 튀어나와요'],
  ['w_sprout', '새싹 블록 웨일리', '새싹 고래', '풀', 'N', 'island/img/w_sprout.webp', 'grass', '풀', '머리 위 블록에서 새싹이 자라요'],
  ['w_picnic', '소풍 가는 웨일리', '소풍 고래', '풀', 'N', 'island/img/w_picnic.webp', 'picnic', '소풍', '가방에 김밥과 과자를 가득 챙겨요'],
  ['w_torch', '동굴 탐험 웨일리', '탐험 고래', '불', 'N', 'island/img/w_torch.webp', 'cave', '동굴', '횃불을 들고 바닷속 동굴을 탐험해요'],
  ['w_berry', '딸기우유 웨일리', '딸기 고래', '꿈', 'N', 'island/img/w_berry.webp', 'pink', '분홍색', '딸기우유를 마시면 몸이 분홍빛'],
  ['w_nerd', '똑똑 안경 웨일리', '안경 고래', '빛', 'N', 'island/img/w_nerd.webp', 'smart', '똑똑한', '동글 안경을 쓰면 단어가 쏙쏙'],
  ['w_zombie', '좀비런 웨일리', '좀비 고래', '어둠', 'R', 'island/img/w_zombie.webp', 'zombie', '좀비', '느릿느릿 걷지만 단어 시험은 백점'],
  ['w_robot', '삐뽀 로봇 웨일리', '로봇 고래', '강철', 'R', 'island/img/w_robot.webp', 'robot', '로봇', '삐뽀삐뽀 계산은 누구보다 빨라요'],
  ['w_blockcool', '블록 쿨가이 웨일리', '블록 고래', '땅', 'R', 'island/img/w_blockcool.webp', 'block', '블록', '네모네모 블록으로 만든 멋쟁이'],
  ['w_magic', '마술사 신사 웨일리', '마술사 고래', '꿈', 'R', 'island/img/w_magic.webp', 'magic', '마술', '모자에서 비둘기 대신 물고기가 나와요'],
  ['w_angel', '꼬마 천사 웨일리', '천사 고래', '빛', 'R', 'island/img/w_angel.webp', 'angel', '천사', '하얀 날개로 길 잃은 친구를 도와요'],
  ['w_devil', '꼬마 악마 웨일리', '꼬마 악마 고래', '어둠', 'R', 'island/img/w_devil.webp', 'naughty', '장난꾸러기', '장난은 치지만 마음은 착해요'],
  ['w_rock', '록스타 웨일리', '록스타 고래', '번개', 'R', 'island/img/w_rock.webp', 'guitar', '기타', '기타 한 번에 파도가 춤춰요'],
  ['w_archer', '숲의 궁수 웨일리', '궁수 고래', '풀', 'R', 'island/img/w_archer.webp', 'arrow', '화살', '나뭇잎 바람을 타고 화살을 쏴요'],
  ['w_super', '슈퍼 히어로 웨일리', '히어로 고래', '바람', 'R', 'island/img/w_super.webp', 'hero', '영웅', '망토를 펄럭이며 친구를 구해요'],
  ['w_miner', '보석 광부 웨일리', '광부 고래', '땅', 'R', 'island/img/w_miner.webp', 'diamond', '다이아몬드', '곡괭이로 반짝이는 보석을 찾아요'],
  ['w_lumber', '나무꾼 웨일리', '나무꾼 고래', '풀', 'R', 'island/img/w_lumber.webp', 'tree', '나무', '황금 도끼로 섬에 나무집을 지어요'],
  ['w_princess', '딸기 공주 웨일리', '공주 고래', '꿈', 'R', 'island/img/w_princess.webp', 'princess', '공주', '왕관을 쓰면 하트가 쏟아져요'],
  ['w_pirate', '해적왕 웨일리', '해적 고래', '물', 'SR', 'island/img/w_pirate.webp', 'treasure', '보물', '보물상자를 메고 일곱 바다를 누벼요'],
  ['w_viking', '바이킹 대장 웨일리', '바이킹 고래', '강철', 'SR', 'island/img/w_viking.webp', 'brave', '용감한', '돌 망치로 얼음 바다를 깨요'],
  ['w_samurai', '사무라이 웨일리', '사무라이 고래', '바람', 'SR', 'island/img/w_samurai.webp', 'sword', '검', '바람처럼 빠른 다이아 검'],
  ['w_wizard', '대마법사 웨일리', '마법사 고래', '꿈', 'SR', 'island/img/w_wizard.webp', 'wizard', '마법사', '지팡이를 휘두르면 보라 연기가 피어올라요'],
  ['w_knight', '왕국 기사 웨일리', '기사 고래', '강철', 'SR', 'island/img/w_knight.webp', 'knight', '기사', '빨간 망토의 왕국 수호 기사'],
  ['w_astro', '우주비행사 웨일리', '우주 고래', '빛', 'SR', 'island/img/w_astro.webp', 'space', '우주', '제트팩을 켜면 무지개 꼬리가 생겨요'],
  ['w_ninja', '바람 닌자 웨일리', '닌자 고래', '바람', 'SR', 'island/img/w_ninja.webp', 'fast', '빠른', '나뭇잎 바람과 함께 사라져요'],
  ['w_cyber', '사이버 전사 웨일리', '사이버 고래', '번개', 'SR', 'island/img/w_cyber.webp', 'laser', '레이저', '번개 바이저로 미래를 봐요'],
  ['w_zknight', '좀비 기사 웨일리', '좀비 기사 고래', '어둠', 'SR', 'island/img/w_zknight.webp', 'night', '밤', '횃불을 든 한밤의 기사'],
  ['w_deep', '심해 탐험대 웨일리', '심해 탐험 고래', '물', 'SR', 'island/img/w_deep.webp', 'deep', '깊은', '로켓 제트팩으로 가장 깊은 바다까지'],
  ['w_lavapup', '용암 꼬마용 웨일리', '꼬마용 고래', '불', 'SR', 'island/img/w_lavapup.webp', 'fire', '불', '뿔에서 작은 불꽃이 피어나요'],
  ['w_blockking', '블록 보물왕 웨일리', '블록 왕 고래', '땅', 'SR', 'island/img/w_blockking.webp', 'king', '왕', '블록 왕국의 보물을 지키는 왕'],
  ['leg_volcano', '화산 드래곤 웨일리', '전설 · 화산 드래곤', '불', 'LR', 'island/img/leg_volcano.webp', 'volcano', '화산', '화산이 깨어나면 하늘로 날아올라요'],
  ['leg_rainbow', '무지개 천사 웨일리', '전설 · 무지개 천사', '빛', 'LR', 'island/img/leg_rainbow.webp', 'rainbow', '무지개', '비가 그치면 무지개를 타고 나타나요'],
  ['leg_mecha', '메가 메카 웨일리', '전설 · 메가 메카', '강철', 'LR', 'island/img/leg_mecha.webp', 'power', '힘', '번개 날개로 바다를 한 바퀴'],
  ['leg_blockemp', '블록 제왕 웨일리', '전설 · 블록 제왕', '땅', 'LR', 'island/img/leg_blockemp.webp', 'emperor', '황제', '블록 세상을 다스리는 황금 왕관'],
  ['leg_zking', '한밤의 좀비 대왕', '전설 · 좀비 대왕', '어둠', 'LR', 'island/img/leg_zking.webp', 'midnight', '한밤중', '자정이 되면 박쥐 날개를 펼쳐요'],
  ['leg_goldpirate', '황금 해적왕 웨일리', '전설 · 황금 해적왕', '빛', 'LR', 'island/img/leg_goldpirate.webp', 'gold', '금', '황금 동전 비를 내리는 해적왕'],
  ['leg_icequeen', '빙하 여왕 웨일리', '전설 · 빙하 여왕', '얼음', 'LR', 'island/img/leg_icequeen.webp', 'ice', '얼음', '얼음 수정으로 바다를 반짝이게 해요'],
  ['leg_galaxy', '은하 수호자 웨일리', '전설 · 은하 수호자', '어둠', 'LR', 'island/img/leg_galaxy.webp', 'galaxy', '은하', '별 사이를 날며 바다를 지켜요'],
  // 새 캡슐 친구 40종 + 탐험 한정 친구 10종 (2027.1.1)
  ['w_goggle', '레이서 웨일리', '레이서 고래', '바람', 'N', 'island/img/w_goggle.webp', 'race', '경주', '고글을 쓰면 파도보다 빨라요'],
  ['w_gamer0', '게이머 웨일리', '게이머 고래', '번개', 'N', 'island/img/w_gamer0.webp', 'game', '게임', '픽셀 안경으로 보면 바다가 게임 화면'],
  ['w_tophat', '꼬마 신사 웨일리', '신사 고래', '꿈', 'N', 'island/img/w_tophat.webp', 'gentle', '점잖은', '모자를 벗고 꾸벅 인사해요'],
  ['w_halo', '착한 아이 웨일리', '착한 고래', '빛', 'N', 'island/img/w_halo.webp', 'kind', '친절한', '머리 위 링이 반짝이면 착한 일을 해요'],
  ['w_horns', '장난꾸러기 웨일리', '장난꾸러기 고래', '어둠', 'N', 'island/img/w_horns.webp', 'joke', '농담', '뿔은 가짜지만 웃음은 진짜'],
  ['w_splash', '물장구 웨일리', '물장구 고래', '물', 'N', 'island/img/w_splash.webp', 'splash', '첨벙', '꼬리를 치면 물보라가 둥글게'],
  ['w_leaf', '나뭇잎 웨일리', '나뭇잎 고래', '풀', 'N', 'island/img/w_leaf.webp', 'leaf', '나뭇잎', '바람이 불면 나뭇잎이 빙글빙글'],
  ['w_hearts', '사랑둥이 웨일리', '사랑둥이 고래', '꿈', 'N', 'island/img/w_hearts.webp', 'heart', '하트', '친구 이름을 부르면 하트가 뿅'],
  ['w_mustache', '콧수염 아저씨 웨일리', '콧수염 고래', '바람', 'N', 'island/img/w_mustache.webp', 'funny', '웃긴', '콧수염을 씰룩이면 모두 웃어요'],
  ['w_school', '등교하는 웨일리', '학교 가는 고래', '풀', 'N', 'island/img/w_school.webp', 'school', '학교', '가방 메고 3D 안경 쓰고 등교해요'],
  ['w_busking', '버스킹 웨일리', '버스킹 고래', '바람', 'N', 'island/img/w_busking.webp', 'sing', '노래하다', '해변에서 기타 치며 노래해요'],
  ['w_greenie', '초록 좀비 웨일리', '초록 고래', '어둠', 'N', 'island/img/w_greenie.webp', 'green', '초록색', '초록색이지만 무섭지 않아요'],
  ['w_progamer', '프로게이머 웨일리', '프로게이머 고래', '번개', 'R', 'island/img/w_progamer.webp', 'player', '선수', '블록 세상 게임 대회 우승'],
  ['w_robotdj', '로봇 DJ 웨일리', '로봇 DJ 고래', '강철', 'R', 'island/img/w_robotdj.webp', 'dance', '춤추다', '음표를 뿌리면 모두 춤춰요'],
  ['w_snow', '눈꽃 웨일리', '눈꽃 고래', '얼음', 'R', 'island/img/w_snow.webp', 'snow', '눈', '눈이 오면 가장 먼저 나와요'],
  ['w_rich', '부자 웨일리', '부자 고래', '빛', 'R', 'island/img/w_rich.webp', 'coin', '동전', '꼬리를 흔들면 동전이 와르르'],
  ['w_berrybun', '딸기 토끼 웨일리', '딸기 토끼 고래', '꿈', 'R', 'island/img/w_berrybun.webp', 'rabbit', '토끼', '토끼 귀로 작은 소리도 잘 들어요'],
  ['w_pilot', '비행사 웨일리', '비행사 고래', '바람', 'R', 'island/img/w_pilot.webp', 'pilot', '조종사', '글라이더로 하늘을 날아요'],
  ['w_vikingkid', '꼬마 바이킹 웨일리', '꼬마 바이킹', '강철', 'R', 'island/img/w_vikingkid.webp', 'ship', '배', '뿔 투구 쓰고 배를 타요'],
  ['w_babydragon', '아기 용 웨일리', '아기 용 고래', '풀', 'R', 'island/img/w_babydragon.webp', 'dragon', '용', '작은 뿔에서 새싹이 자라요'],
  ['w_shadowkid', '그림자 꼬마 웨일리', '그림자 꼬마', '어둠', 'R', 'island/img/w_shadowkid.webp', 'shadow', '그림자', '그림자 속에 쏙 숨어요'],
  ['w_lavacool', '용암 쿨가이 웨일리', '용암 멋쟁이', '불', 'R', 'island/img/w_lavacool.webp', 'hot', '뜨거운', '선글라스 덕분에 눈부시지 않아요'],
  ['w_goldknight', '황금 기사 웨일리', '황금 기사 고래', '빛', 'SR', 'island/img/w_goldknight.webp', 'shield', '방패', '삼지창으로 바다 마을을 지켜요'],
  ['w_druid', '숲의 마법사 웨일리', '숲의 마법사', '풀', 'SR', 'island/img/w_druid.webp', 'forest', '숲', '지팡이로 꽃을 피워요'],
  ['w_icemage', '얼음 마법사 웨일리', '얼음 마법사', '얼음', 'SR', 'island/img/w_icemage.webp', 'freeze', '얼리다', '얼음 마법으로 파도를 멈춰요'],
  ['w_thunderhero', '번개 히어로 웨일리', '번개 히어로', '번개', 'SR', 'island/img/w_thunderhero.webp', 'thunder', '천둥', '번개처럼 달려와 친구를 구해요'],
  ['w_pinkpirate', '핑크 해적 웨일리', '핑크 해적', '물', 'SR', 'island/img/w_pinkpirate.webp', 'pirate', '해적', '활을 쏘는 분홍 해적'],
  ['w_jetracer', '로켓 레이서 웨일리', '로켓 레이서', '번개', 'SR', 'island/img/w_jetracer.webp', 'rocket', '로켓', '로켓 제트팩으로 무지개 길을 달려요'],
  ['w_musicking', '음악왕 웨일리', '음악왕 고래', '꿈', 'SR', 'island/img/w_musicking.webp', 'king', '왕', '기타 한 곡이면 바다가 춤춰요'],
  ['w_shadowsamurai', '그림자 사무라이 웨일리', '그림자 사무라이', '어둠', 'SR', 'island/img/w_shadowsamurai.webp', 'quiet', '조용한', '연기 속에서 조용히 나타나요'],
  ['w_goldminer', '황금 광부 웨일리', '황금 광부', '땅', 'SR', 'island/img/w_goldminer.webp', 'mine', '광산', '곡괭이로 황금을 캐요'],
  ['w_wingknight', '날개 기사 웨일리', '날개 기사 고래', '빛', 'SR', 'island/img/w_wingknight.webp', 'wing', '날개', '하얀 날개로 하늘을 지켜요'],
  ['leg_thunderking', '천둥 황제 웨일리', '전설 · 천둥 황제', '번개', 'LR', 'island/img/leg_thunderking.webp', 'emperor', '황제', '불사조 날개와 천둥 왕관의 황제'],
  ['leg_frostdragon', '서리 드래곤 웨일리', '전설 · 서리 드래곤', '얼음', 'LR', 'island/img/leg_frostdragon.webp', 'frost', '서리', '숨을 쉬면 바다가 반짝 얼어요'],
  ['leg_shadowninja', '어둠 닌자 대왕', '전설 · 어둠 닌자', '어둠', 'LR', 'island/img/leg_shadowninja.webp', 'secret', '비밀', '박쥐 날개로 밤하늘을 날아요'],
  ['leg_rainbowmecha', '무지개 메카 웨일리', '전설 · 무지개 메카', '강철', 'LR', 'island/img/leg_rainbowmecha.webp', 'machine', '기계', '무지개 길을 남기는 메카 고래'],
  ['leg_sunphoenix', '태양 불사조 웨일리', '전설 · 태양 불사조', '불', 'LR', 'island/img/leg_sunphoenix.webp', 'sun', '태양', '태양처럼 뜨거운 날개'],
  ['leg_forestking', '숲의 대왕 웨일리', '전설 · 숲의 대왕', '풀', 'LR', 'island/img/leg_forestking.webp', 'nature', '자연', '지팡이를 들면 온 숲이 깨어나요'],
  ['leg_starpirate', '별빛 해적 웨일리', '전설 · 별빛 해적', '어둠', 'LR', 'island/img/leg_starpirate.webp', 'star', '별', '제트팩으로 별 사이를 누비는 해적'],
  ['leg_pixeldragon', '블록 드래곤 웨일리', '전설 · 블록 드래곤', '땅', 'LR', 'island/img/leg_pixeldragon.webp', 'build', '짓다', '블록으로 만든 날개의 드래곤'],
  ['p_beach', '해변 서퍼 웨일리', '탐험 · 해변 서퍼', '물', 'SR', 'island/img/p_beach.webp', 'surf', '파도타기', '햇살 해변에서만 만날 수 있어요'],
  ['p_reef', '산호 수호자 웨일리', '탐험 · 산호 수호자', '물', 'SR', 'island/img/p_reef.webp', 'coral', '산호', '산호 숲을 지키는 잠수부'],
  ['p_cloud', '구름 여행자 웨일리', '탐험 · 구름 여행자', '바람', 'SR', 'island/img/p_cloud.webp', 'cloud', '구름', '구름 하늘섬을 날아다녀요'],
  ['p_candy', '사탕 공주 웨일리', '탐험 · 사탕 공주', '꿈', 'SR', 'island/img/p_candy.webp', 'candy', '사탕', '달콤 사탕섬의 공주님'],
  ['p_forest', '숲 지킴이 웨일리', '탐험 · 숲 지킴이', '풀', 'SR', 'island/img/p_forest.webp', 'wood', '나무', '비밀의 숲을 지켜요'],
  ['p_castle', '바다 왕국 임금 웨일리', '탐험 · 바다 임금', '빛', 'LR', 'island/img/p_castle.webp', 'castle', '성', '바다 왕국 성의 임금님'],
  ['p_port', '보물섬 선장 웨일리', '탐험 · 보물섬 선장', '빛', 'LR', 'island/img/p_port.webp', 'treasure', '보물', '가라앉은 옛 도시의 보물을 찾아요'],
  ['p_lava', '화염 사무라이 웨일리', '탐험 · 화염 사무라이', '불', 'LR', 'island/img/p_lava.webp', 'volcano', '화산', '불꽃 화산섬의 검객'],
  ['p_abyss', '심해 탐험가 웨일리', '탐험 · 심해 탐험가', '어둠', 'LR', 'island/img/p_abyss.webp', 'deep', '깊은', '심해 보물 동굴의 마법사'],
  ['p_space', '우주 기사 웨일리', '탐험 · 우주 기사', '강철', 'LR', 'island/img/p_space.webp', 'planet', '행성', '별빛 우주 정거장의 기사'],
];
const CARDS = RAW.map((r, i) => ({ id: r[0], no: i + 1, name: r[1], kind: r[2], type: r[3], rar: r[4], img: r[5], en: r[6], ko: r[7], lore: r[8], sec: r[4] === 'SEC', sea: r[4] !== 'SEC' && !r[5].startsWith('game/mon/'), mon: r[4] !== 'SEC' && r[5].startsWith('game/mon/') }));
const BY = Object.fromEntries(CARDS.map((c) => [c.id, c]));
const POWER = { N: 40, R: 70, SR: 110, UR: 160, LR: 220, SEC: 300 };

/* ── 카드 한 장 그리기 (w × h, 비율 63:88) ── */
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function hx(hex, k) { const n = parseInt(hex.slice(1), 16); const f = (v) => Math.max(0, Math.min(255, Math.round(v * k))); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; }
function fit(c, text, max, size, font) { let s = size; c.font = `${s}px ${font}`; while (c.measureText(text).width > max && s > 8) { s -= 1; c.font = `${s}px ${font}`; } return s; }
function starPath(c, x, y, r) { c.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? r * 0.45 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); }
function rainbow(c, x0, y0, x1, y1, a = 1) { const g = c.createLinearGradient(x0, y0, x1, y1); ['#ff5f6d', '#ffb347', '#ffe66d', '#7cf29c', '#5cc6ff', '#a78bfa', '#ff7fbf'].forEach((col, i, arr) => g.addColorStop(i / (arr.length - 1), col)); return g; }
function seeded(n) { let a = n * 9301 + 49297; return () => { a = (a * 9301 + 49297) % 233280; return a / 233280; }; }
/* o: { word:[en,ko], owner, serial, date, print, font, getImg } */
function drawCard(c, card, W, H, o = {}) {
  const R = RAR[card.rar], T = TYPES[card.type] || '#5cc6ff', u = W / 630, font = o.font || "Jua, 'Apple SD Gothic Neo', sans-serif", F = (px) => `${Math.round(px * u)}px ${font}`;
  const getImg = o.getImg; const im = getImg && getImg(card.img);
  c.save(); c.textBaseline = 'middle'; c.textAlign = 'left';
  // 바깥 테두리
  const rad = 34 * u; let border;
  if (card.rar === 'LR') border = rainbow(c, 0, 0, W, H);
  else if (card.rar === 'SEC') { border = c.createLinearGradient(0, 0, W, H); border.addColorStop(0, '#2a1f4d'); border.addColorStop(0.5, '#120c24'); border.addColorStop(1, '#3a2a10'); }
  else { border = c.createLinearGradient(0, 0, W, H); border.addColorStop(0, R.col2); border.addColorStop(0.45, R.col); border.addColorStop(1, hx(R.col, 0.72)); }
  c.fillStyle = border; rr(c, 0, 0, W, H, rad); c.fill();
  if (card.rar === 'UR' || card.rar === 'SEC') { // 금박 테
    const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#fff3b0'); g.addColorStop(0.3, '#e0a400'); g.addColorStop(0.55, '#fff6c8'); g.addColorStop(0.8, '#b98100'); g.addColorStop(1, '#ffe27a');
    c.lineWidth = 10 * u; c.strokeStyle = g; rr(c, 7 * u, 7 * u, W - 14 * u, H - 14 * u, rad - 6 * u); c.stroke();
  }
  // 안쪽 판
  const ix = 26 * u, iy = 26 * u, iw = W - 52 * u, ih = H - 52 * u;
  const inner = c.createLinearGradient(0, iy, 0, iy + ih);
  if (card.rar === 'SEC') { inner.addColorStop(0, '#2b2150'); inner.addColorStop(1, '#151030'); } else { inner.addColorStop(0, '#fffdf6'); inner.addColorStop(1, '#eef5fb'); }
  c.fillStyle = inner; rr(c, ix, iy, iw, ih, 22 * u); c.fill();
  const ink = card.rar === 'SEC' ? '#ffe9a6' : '#0A3A63', sub = card.rar === 'SEC' ? '#d9c98a' : '#4b6b88';
  // 윗줄: 타입 구슬 + 이름 + 등급
  const ty = iy + 46 * u;
  c.fillStyle = T; c.beginPath(); c.arc(ix + 42 * u, ty, 26 * u, 0, Math.PI * 2); c.fill();
  c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.arc(ix + 35 * u, ty - 8 * u, 8 * u, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = F(card.type.length > 1 ? 15 : 22); c.fillText(card.type, ix + 42 * u, ty + 3 * u);
  c.textAlign = 'left'; c.fillStyle = ink; const ns = fit(c, card.name, iw - 230 * u, 50 * u, font); c.fillText(card.name, ix + 82 * u, ty + 3 * u);
  // 등급 배지
  const bw = 112 * u, bx = ix + iw - bw - 10 * u; c.fillStyle = card.rar === 'LR' ? rainbow(c, bx, 0, bx + bw, 0) : card.rar === 'SEC' ? '#ffd75e' : R.col; rr(c, bx, ty - 24 * u, bw, 48 * u, 24 * u); c.fill();
  c.fillStyle = card.rar === 'SEC' ? '#1b1530' : '#fff'; c.textAlign = 'center'; c.font = F(card.rar.length > 2 ? 26 : 30); c.fillText(card.rar, bx + bw / 2, ty + 2 * u);
  // 그림 창
  const ax = ix + 18 * u, ay = iy + 88 * u, aw = iw - 36 * u, ah = (o.print ? 400 : 440) * u;
  c.save(); rr(c, ax, ay, aw, ah, 20 * u); c.clip();
  const bg = c.createRadialGradient(ax + aw / 2, ay + ah * 0.45, 10 * u, ax + aw / 2, ay + ah / 2, aw * 0.75);
  if (card.rar === 'SEC') { bg.addColorStop(0, card.id === 'sec_galaxy' ? '#ffe27a' : '#fff6d6'); bg.addColorStop(0.5, card.id === 'sec_galaxy' ? '#b98100' : '#ff9cd2'); bg.addColorStop(1, '#2b1650'); }
  else { bg.addColorStop(0, '#ffffff'); bg.addColorStop(0.45, hx(T, 1.25)); bg.addColorStop(1, hx(T, 0.75)); }
  c.fillStyle = bg; c.fillRect(ax, ay, aw, ah);
  // 빛줄기
  c.globalAlpha = card.rar === 'N' ? 0.12 : 0.22; c.fillStyle = '#fff'; const cxp = ax + aw / 2, cyp = ay + ah * 0.55;
  for (let i = 0; i < 16; i++) { const a0 = (i / 16) * Math.PI * 2, a1 = a0 + Math.PI / 32; c.beginPath(); c.moveTo(cxp, cyp); c.lineTo(cxp + Math.cos(a0) * aw, cyp + Math.sin(a0) * aw); c.lineTo(cxp + Math.cos(a1) * aw, cyp + Math.sin(a1) * aw); c.fill(); }
  c.globalAlpha = 1;
  // 홀로그램 (레어 이상)
  if (ORDER.indexOf(card.rar) >= 2) { c.globalAlpha = card.rar === 'SR' ? 0.18 : 0.3; c.fillStyle = rainbow(c, ax, ay, ax + aw, ay + ah); for (let i = -4; i < 10; i++) { c.beginPath(); c.moveTo(ax + i * 90 * u, ay); c.lineTo(ax + i * 90 * u + 40 * u, ay); c.lineTo(ax + i * 90 * u - 160 * u, ay + ah); c.lineTo(ax + i * 90 * u - 200 * u, ay + ah); c.fill(); } c.globalAlpha = 1; }
  // 반짝이
  const rnd = seeded(card.no); const nsp = [3, 5, 10, 16, 22, 30][ORDER.indexOf(card.rar)];
  for (let i = 0; i < nsp; i++) { c.fillStyle = card.rar === 'SEC' || card.rar === 'UR' ? '#fff3b0' : '#ffffff'; c.globalAlpha = 0.5 + rnd() * 0.5; starPath(c, ax + rnd() * aw, ay + rnd() * ah, (4 + rnd() * 10) * u); c.fill(); }
  c.globalAlpha = 1;
  // 바닥 그림자 + 캐릭터
  c.fillStyle = 'rgba(0,0,0,.18)'; c.beginPath(); c.ellipse(cxp, ay + ah - 46 * u, aw * 0.3, 18 * u, 0, 0, Math.PI * 2); c.fill();
  if (im && (im.naturalWidth || im.width)) {
    const iw0 = im.naturalWidth || im.width, ih0 = im.naturalHeight || im.height; const s = Math.min((aw * 0.86) / iw0, (ah * 0.86) / ih0);
    const dw = iw0 * s, dh = ih0 * s;
    if (card.id === 'sec_galaxy' && c.filter !== undefined) c.filter = 'sepia(1) saturate(3) hue-rotate(5deg) brightness(1.08)';
    if (card.id === 'sec_phoenix' && c.filter !== undefined) c.filter = 'hue-rotate(-25deg) saturate(1.4) brightness(1.1)';
    if (card.id === 'sec_whale' && c.filter !== undefined) c.filter = 'saturate(1.5) brightness(1.08)';
    c.drawImage(im, cxp - dw / 2, ay + ah - 40 * u - dh, dw, dh); c.filter = 'none';
    if (card.id === 'sec_whale') { c.globalAlpha = 0.28; c.globalCompositeOperation = 'color'; c.fillStyle = rainbow(c, cxp - dw / 2, 0, cxp + dw / 2, 0); c.fillRect(cxp - dw / 2, ay + ah - 40 * u - dh, dw, dh); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; }
  }
  c.restore();
  c.lineWidth = 5 * u; c.strokeStyle = card.rar === 'SEC' ? '#ffd75e' : 'rgba(255,255,255,.9)'; rr(c, ax, ay, aw, ah, 20 * u); c.stroke();
  // 번호·종류
  const ly = ay + ah + 30 * u; c.textAlign = 'left'; c.fillStyle = sub; c.font = F(22); c.fillText(`No.${String(card.no).padStart(3, '0')} · ${card.kind}`, ax + 4 * u, ly);
  c.textAlign = 'right'; c.fillStyle = card.rar === 'SEC' ? '#ffd75e' : '#ffb800'; c.font = F(24); c.fillText('★'.repeat(R.stars > 5 ? 5 : R.stars) + (R.stars > 5 ? '✦' : ''), ax + aw - 4 * u, ly);
  // 워드 파워 상자
  const wy = ly + 26 * u, wh = o.print ? 112 * u : 128 * u; c.fillStyle = card.rar === 'SEC' ? 'rgba(255,215,94,.12)' : hx(T, 1.0); c.globalAlpha = card.rar === 'SEC' ? 1 : 0.12; rr(c, ax, wy, aw, wh, 18 * u); c.fill(); c.globalAlpha = 1;
  c.lineWidth = 3 * u; c.strokeStyle = card.rar === 'SEC' ? '#ffd75e' : hx(T, 0.9); rr(c, ax, wy, aw, wh, 18 * u); c.stroke();
  const word = o.word || [card.en, card.ko];
  c.textAlign = 'left'; c.fillStyle = sub; c.font = F(20); c.fillText('워드 파워', ax + 18 * u, wy + 26 * u);
  c.textAlign = 'right'; c.fillStyle = card.rar === 'SEC' ? '#ffd75e' : hx(T, 0.8); c.font = F(26); c.fillText(`파워 ${POWER[card.rar]}`, ax + aw - 18 * u, wy + 26 * u);
  c.textAlign = 'left'; c.fillStyle = ink; const ws = fit(c, word[0], aw * 0.55, 44 * u, font); c.fillText(word[0], ax + 18 * u, wy + 72 * u);
  const wx = ax + 18 * u + c.measureText(word[0]).width + 14 * u; c.fillStyle = sub; fit(c, word[1], ax + aw - 18 * u - wx, 26 * u, font); c.fillText(word[1], wx, wy + 74 * u);
  if (!o.print) { c.fillStyle = sub; c.font = F(19); fit(c, card.lore, aw - 36 * u, 19 * u, font); c.fillText(card.lore, ax + 18 * u, wy + 108 * u); }
  // 아래: 마켓 달러 동전 + 브랜드
  const by = iy + ih - 44 * u; const coinX = ix + iw - 66 * u;
  const cg = c.createRadialGradient(coinX - 10 * u, by - 12 * u, 4 * u, coinX, by, 46 * u); cg.addColorStop(0, '#fff6c8'); cg.addColorStop(0.6, '#ffc531'); cg.addColorStop(1, '#c98a00');
  c.fillStyle = 'rgba(0,0,0,.2)'; c.beginPath(); c.arc(coinX, by + 4 * u, 46 * u, 0, Math.PI * 2); c.fill();
  c.fillStyle = cg; c.beginPath(); c.arc(coinX, by, 46 * u, 0, Math.PI * 2); c.fill(); c.lineWidth = 4 * u; c.strokeStyle = '#a86f00'; c.stroke();
  c.fillStyle = '#7a4a00'; c.textAlign = 'center'; c.font = F(R.val >= 10 ? 34 : 38); c.fillText('$' + R.val, coinX, by + 8 * u);
  c.font = F(11); c.fillText('MARKET', coinX, by - 24 * u);
  c.textAlign = 'left'; c.fillStyle = sub; c.font = F(20); c.fillText(`${R.name} · 마켓데이 ${R.val}달러`, ix + 18 * u, by - 12 * u);
  c.font = F(17); c.fillText('Gorae English · Whaley Cards', ix + 18 * u, by + 16 * u);
  if (o.print) { // 인쇄용: 이름·발행일·일련번호
    const py = wy + wh + 10 * u; c.fillStyle = card.rar === 'SEC' ? 'rgba(255,255,255,.08)' : '#fff'; rr(c, ax, py, aw, 50 * u, 12 * u); c.fill(); c.strokeStyle = sub; c.lineWidth = 2 * u; c.setLineDash([6 * u, 5 * u]); rr(c, ax, py, aw, 50 * u, 12 * u); c.stroke(); c.setLineDash([]);
    c.fillStyle = ink; c.font = F(20); c.textAlign = 'left'; c.fillText(`이름 ${o.owner || '__________'}`, ax + 14 * u, py + 25 * u);
    c.textAlign = 'right'; c.font = F(16); c.fillText(`${o.date || ''} 발행  No.${o.serial || '________'}`, ax + aw - 14 * u, py + 25 * u);
    if (o.useTxt) { c.textAlign = 'center'; c.font = F(17); c.fillStyle = card.rar === 'SEC' ? '#ffd75e' : '#d2335c'; fit(c, o.useTxt, aw - 20 * u, 17 * u, font); c.fillText(o.useTxt, ax + aw / 2, py + 50 * u + 18 * u); }
  }
  c.restore();
}
function drawBack(c, W, H, o = {}) {
  const u = W / 630, font = o.font || "Jua, sans-serif"; c.save();
  const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#0d4f86'); g.addColorStop(1, '#062843'); c.fillStyle = g; rr(c, 0, 0, W, H, 34 * u); c.fill();
  c.lineWidth = 10 * u; c.strokeStyle = '#ffc531'; rr(c, 14 * u, 14 * u, W - 28 * u, H - 28 * u, 26 * u); c.stroke();
  c.globalAlpha = 0.12; c.fillStyle = '#fff'; for (let y = 0; y < 9; y++) for (let x = 0; x < 6; x++) { c.beginPath(); c.arc(60 * u + x * 105 * u + (y % 2) * 52 * u, 60 * u + y * 100 * u, 16 * u, 0, Math.PI * 2); c.fill(); } c.globalAlpha = 1;
  const im = o.getImg && o.getImg('arcade/img/whale_happy.webp'); if (im && (im.naturalWidth || im.width)) { const s = (300 * u) / (im.naturalHeight || im.height); c.drawImage(im, W / 2 - ((im.naturalWidth || im.width) * s) / 2, H / 2 - 220 * u, (im.naturalWidth || im.width) * s, 300 * u); }
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#ffc531'; c.font = `${Math.round(64 * u)}px ${font}`; c.fillText('WHALEY CARDS', W / 2, H / 2 + 140 * u);
  c.fillStyle = '#fff'; c.font = `${Math.round(26 * u)}px ${font}`; c.fillText('고래영어학원 마켓데이 카드', W / 2, H / 2 + 200 * u);
  c.font = `${Math.round(20 * u)}px ${font}`; c.globalAlpha = 0.85; c.fillText('한 장은 한 번만 쓸 수 있어요', W / 2, H / 2 + 240 * u); c.restore();
}
const W_API = { RAR, ORDER, TYPES, CARDS, BY, POWER, drawCard, drawBack };
if (typeof module !== 'undefined' && module.exports) module.exports = W_API;
root.WCARDS = W_API;
})(typeof window !== 'undefined' ? window : globalThis);

/* ════════════ 화면 (브라우저에서만) ════════════ */
(function () {
if (typeof document === 'undefined' || !document.getElementById('app')) return;
const { RAR, ORDER, CARDS, BY, drawCard, drawBack } = window.WCARDS;
S.cards = S.cards || {}; S.cardWord = S.cardWord || {}; S.printed = S.printed || {}; S.spent = S.spent || [];
// 지금 가진 장수 = 모은 장수 - 마켓데이 쿠폰으로 바꾼 장수
const have = (id) => Math.max(0, (S.cards[id] || 0) - (S.printed[id] || 0));
window.cardHave = have;
// 시범판: 처음 열면 예시로 카드 몇 장을 넣어 둬요 (학원 앱에서는 몬스터 잡기에서 모은 몬스터를 가져와요)
if (!S.cardsSeeded) { S.cardsSeeded = true; Object.keys(S.friends || {}).forEach((id) => BY[id] && (S.cards[id] = (S.cards[id] || 0) + 1)); if (!CFG.legacy) ['fire_pup', 'water_bun', 'blue_wolf', 'moon_owl', 'candy_dragon', 'fire_pup'].forEach((id) => (S.cards[id] = (S.cards[id] || 0) + 1)); save(); }

const getImg = (p) => { const i = IMG[p] || img(p); return i && i.complete && i.naturalWidth ? i : null; };
CARDS.forEach((c) => img(c.img));
// 카드 그림은 한 번만 그려 두고 다시 써요 (화면이 버벅이지 않게)
const THUMB = {};
function thumb(card, done) {
  const key = card.id + '|' + (S.cardWord[card.id] ? S.cardWord[card.id][0] : '');
  if (THUMB[key]) return done(THUMB[key]);
  const im = IMG[card.img] || img(card.img);
  const go = () => { const cv = document.createElement('canvas'); cv.width = 315; cv.height = 440; drawCard(cv.getContext('2d'), card, 315, 440, { getImg, word: S.cardWord[card.id] }); try { THUMB[key] = cv.toDataURL('image/png'); } catch (e) { THUMB[key] = backURL || ''; } done(THUMB[key]); };
  if (im.complete && im.naturalWidth) go(); else { im.addEventListener('load', go, { once: true }); im.addEventListener('error', go, { once: true }); }
}
const BACK = (() => { const cv = document.createElement('canvas'); cv.width = 315; cv.height = 440; drawBack(cv.getContext('2d'), 315, 440, { getImg }); return cv.toDataURL(); });
let backURL = null;

/* ── 화면 틀 ── */
const sec = document.createElement('section'); sec.className = 'screen'; sec.id = 'cards';
sec.innerHTML = `<div class="chead"><div><h2>몬스터 카드</h2><p id="cSum"></p></div>
  <div class="cbtns"><button class="b3 pink" id="cPack">🎴 카드 팩 열기 <small>진주 20</small></button><button class="b3 gold" id="cPrint">🛍️ 마켓데이 카드로 바꾸기</button><button class="b3 ghost" id="cImport" style="display:none">몬스터 잡기에서 가져오기</button></div></div>
  <div class="cfil" id="cFil"></div><div class="cgrid" id="cGrid"></div>`;
document.querySelector('main').appendChild(sec);
const det = document.createElement('div'); det.className = 'modal'; det.id = 'cardModal'; det.innerHTML = '<div class="cdet" id="cDet"></div>'; document.body.appendChild(det);
const pk = document.createElement('div'); pk.className = 'overlay'; pk.id = 'packOv'; pk.innerHTML = '<div class="pack" id="pack"><div class="pk-top"></div><div class="pk-body"><img alt=""><b>WHALEY<br>CARDS</b><small>몬스터 카드 3장</small></div></div><div class="pcards" id="pCards"></div><p class="phint" id="pHint">팩을 눌러 열어요!</p><button class="b3 gold" id="pDone" style="display:none">좋아요!</button>';
document.body.appendChild(pk);
const pr = document.createElement('div'); pr.className = 'modal'; pr.id = 'printModal'; pr.innerHTML = '<div class="mbox panel" id="prBox" style="width:min(1000px,100%);overflow:auto"></div>'; document.body.appendChild(pr);
const sheet = document.createElement('div'); sheet.id = 'printSheet'; document.body.appendChild(sheet);
const st = document.createElement('style');
st.textContent = `#cards{flex-direction:column;gap:10px}
.chead{display:flex;align-items:center;gap:12px;flex-wrap:wrap}.chead h2{margin:0;font-size:30px;font-weight:400;text-shadow:0 3px 0 #0A3A63}.chead p{margin:2px 0 0;font-size:16px}
.cbtns{margin-left:auto;display:flex;gap:10px;flex-wrap:wrap}.cbtns .b3{font-size:18px;padding:10px 16px}.cbtns small{font-size:13px;opacity:.85}
.cfil{display:flex;gap:6px;flex-wrap:wrap}.cfil button{padding:6px 12px;border-radius:12px;background:rgba(255,255,255,.18);font-size:15px}.cfil button.on{background:#fff;color:#0A3A63}
.cgrid{flex:1;overflow:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(128px,1fr));gap:12px;padding:4px 2px 14px;align-content:start}
.cc{position:relative;aspect-ratio:63/88;border-radius:12px;background:#0d4f86 center/cover;box-shadow:0 6px 14px rgba(0,0,0,.25);padding:0;overflow:hidden}
.cc img{width:100%;height:100%;display:block}
.cc.no img{filter:grayscale(1) brightness(.35) contrast(.8)}
.cc.no::after{content:'?';position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:44px;color:rgba(255,255,255,.7)}
.cc .n{position:absolute;right:6px;top:6px;background:#ff3d6e;color:#fff;border-radius:10px;padding:1px 8px;font-size:14px}
.cc .rl{position:absolute;left:6px;bottom:6px;background:rgba(6,40,67,.75);color:#fff;border-radius:8px;padding:1px 6px;font-size:12px}
.cc.SR,.cc.UR,.cc.LR,.cc.SEC{box-shadow:0 0 0 2px rgba(255,255,255,.5),0 6px 18px rgba(0,0,0,.3)}
.cdet{position:relative;display:flex;gap:22px;align-items:center;max-width:960px;width:100%;max-height:100%}
.cbig{position:relative;flex:none;width:min(400px,42vh,80vw);aspect-ratio:63/88;border-radius:22px;overflow:hidden;box-shadow:0 20px 50px rgba(0,0,0,.45)}
.cbig img{width:100%;height:100%;display:block}
.shine{position:absolute;inset:0;pointer-events:none;background:linear-gradient(115deg,transparent 30%,rgba(255,255,255,.55) 45%,rgba(255,180,255,.25) 50%,rgba(150,230,255,.3) 55%,transparent 70%);background-size:260% 100%;mix-blend-mode:overlay;animation:shinemove 3.2s linear infinite}
@keyframes shinemove{from{background-position:120% 0}to{background-position:-120% 0}}
.cinfo{flex:1;min-width:0;color:#fff}.cinfo h2{margin:0;font-size:34px;font-weight:400}.cinfo p{font-size:17px;line-height:1.5;margin:8px 0}
.cinfo .vv{display:inline-flex;align-items:center;gap:8px;background:#ffc531;color:#0A3A63;border-radius:14px;padding:6px 14px;font-size:20px}
.pack{position:relative;width:min(240px,50vw);aspect-ratio:3/4.2;cursor:pointer;animation:packbob 1.6s ease-in-out infinite}
.pack .pk-top{position:absolute;left:0;right:0;top:0;height:16%;border-radius:18px 18px 4px 4px;background:repeating-linear-gradient(90deg,#ffd75e 0 10px,#ffb800 10px 20px);transition:transform .5s,opacity .5s}
.pack .pk-body{position:absolute;left:0;right:0;top:14%;bottom:0;border-radius:6px 6px 22px 22px;background:linear-gradient(135deg,#ff5f93,#8a4dff 55%,#2f7cf0);display:flex;flex-direction:column;align-items:center;justify-content:center;color:#fff;text-align:center;box-shadow:inset 0 0 0 6px rgba(255,255,255,.35),0 18px 40px rgba(0,0,0,.4);overflow:hidden}
.pack .pk-body::after{content:'';position:absolute;inset:0;background:linear-gradient(115deg,transparent 35%,rgba(255,255,255,.5) 50%,transparent 65%);background-size:250% 100%;animation:shinemove 2.4s linear infinite}
.pack img{width:56%;filter:drop-shadow(0 6px 0 rgba(0,0,0,.2))}.pack b{font-weight:400;font-size:28px;line-height:1;text-shadow:0 3px 0 rgba(0,0,0,.25)}.pack small{font-size:14px;margin-top:6px}
.pack.shake{animation:capsh .4s 3}.pack.open .pk-top{transform:translate(40px,-80px) rotate(30deg);opacity:0}.pack.gone{transform:translateY(60vh);opacity:0;transition:transform .5s,opacity .5s;animation:none}
@keyframes packbob{50%{transform:translateY(-10px) rotate(-2deg)}}
.pcards{position:absolute;inset:0;display:none;align-items:center;justify-content:center;gap:min(24px,3vw);pointer-events:none}.pcards.on{display:flex;pointer-events:auto}
.pc{position:relative;width:min(230px,28vw,34vh);aspect-ratio:63/88;border-radius:14px;cursor:pointer;transition:transform .25s ease;transform:translateY(40px);opacity:0}
.pc.in{transform:none;opacity:1;transition:transform .45s cubic-bezier(.3,1.5,.5,1),opacity .3s}
.pc img{width:100%;height:100%;border-radius:14px;display:block;box-shadow:0 14px 30px rgba(0,0,0,.4)}
.pc.flip{animation:flipx .42s ease}
@keyframes flipx{50%{transform:scaleX(0)}}
.pc.glow img{box-shadow:0 0 30px var(--gc),0 0 70px var(--gc)}
.pc .nw{position:absolute;right:-8px;top:-10px;background:#ff3d6e;color:#fff;border-radius:12px;padding:3px 10px;font-size:16px;z-index:2}
.phint{position:absolute;bottom:12%;color:#fff;font-size:20px;text-shadow:0 2px 0 rgba(0,0,0,.4)}
#pDone{position:absolute;bottom:6%}
#printSheet{display:none}
.prl{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px;margin:10px 0}
.pri{display:flex;gap:8px;align-items:center;background:#eef6ff;border-radius:14px;padding:8px;color:#0A3A63;font-size:15px}
.pri img{width:52px;border-radius:6px}.pri input{width:52px;font-family:inherit;font-size:16px;padding:4px;border-radius:8px;border:2px solid #cfe2f2}
.prprev{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.prprev img{width:90px;border-radius:6px}
@media print{body>*:not(#printSheet){display:none!important}#printSheet{display:block!important}#printSheet .pg{width:190mm;display:grid;grid-template-columns:repeat(3,63mm);grid-auto-rows:88mm;gap:0;page-break-after:always;margin:0 auto}#printSheet img{width:63mm;height:88mm;display:block}@page{size:A4;margin:8mm}}
@media (orientation:portrait){.cdet{flex-direction:column;overflow:auto}.cbig{width:min(320px,70vw)}.cgrid{grid-template-columns:repeat(auto-fill,minmax(100px,1fr))}}`;
document.head.appendChild(st);
// 탭: 도감 자리에 카드
const tabDex = document.querySelector('.tabs button[data-go="dex"]'); if (tabDex) { tabDex.dataset.go = 'cards'; tabDex.innerHTML = '<i>🎴</i>카드'; }

let filt = 'all';
const total = () => CARDS.reduce((a, c) => a + have(c.id) * RAR[c.rar].val, 0);
const spentVal = () => S.spent.reduce((a, x) => a + (x.v || 0), 0);
function render() {
  const own = CARDS.filter((c) => S.cards[c.id]).length, copies = CARDS.reduce((a, c) => a + have(c.id), 0);
  $('#cSum').innerHTML = `${own} / ${CARDS.length}종 · 가진 카드 ${copies}장 · 모두 합쳐 <b style="color:#ffd75e">${total()} 마켓 달러</b>${S.spent.length ? ` · 마켓데이로 보낸 카드 ${S.spent.length}장(${spentVal()}달러)` : ''}`;
  $('#cFil').innerHTML = [['all', '전체'], ['mon', '몬스터'], ['sea', '바다 친구'], ...ORDER.map((r) => [r, RAR[r].name])].map(([k, n]) => `<button class="${filt === k ? 'on' : ''}" data-f="${k}">${n}</button>`).join('');
  $$('#cFil button').forEach((b) => b.onclick = () => { filt = b.dataset.f; render(); });
  const list = CARDS.filter((c) => filt === 'all' || (filt === 'mon' && (c.mon || c.sec)) || (filt === 'sea' && c.sea) || c.rar === filt);
  backURL = backURL || BACK();
  $('#cGrid').innerHTML = list.map((c) => { const n = have(c.id); return `<button class="cc ${n ? '' : 'no'} ${c.rar}" data-id="${c.id}"><img data-id="${c.id}" src="${n ? backURL : backURL}" alt="">${n > 1 ? `<span class="n">×${n}</span>` : ''}${n ? '' : `<span class="rl">${RAR[c.rar].name}</span>`}</button>`; }).join('');
  // 그림은 차례로 채워요
  const imgs = [...$('#cGrid').querySelectorAll('img[data-id]')]; let k = 0;
  const pump = () => { const t0 = performance.now(); while (k < imgs.length && performance.now() - t0 < 12) { const el = imgs[k++]; const c = BY[el.dataset.id]; thumb(c, (u) => (el.src = u)); } if (k < imgs.length) requestAnimationFrame(pump); };
  requestAnimationFrame(pump);
  $$('#cGrid .cc').forEach((b) => b.onclick = () => openCard(BY[b.dataset.id]));
  $('#cImport').style.display = CFG.legacy ? '' : 'none';
}
function openCard(c) {
  const n = S.cards[c.id] || 0; sfx('pop');
  if (!n) { toast(`<b>${RAR[c.rar].name}</b> 카드예요. ${c.sea ? '캡슐 뽑기' : c.sec ? '카드 팩에서 아주 가끔' : '카드 팩이나 게임 보상'}으로 만날 수 있어요`); return; }
  const cv = document.createElement('canvas'); cv.width = 630; cv.height = 880; drawCard(cv.getContext('2d'), c, 630, 880, { getImg, word: S.cardWord[c.id] });
  const w = S.cardWord[c.id] || [c.en, c.ko];
  let big = ''; try { big = cv.toDataURL(); } catch (e) {}
  $('#cDet').innerHTML = `<div class="cbig"><img src="${big}" alt="">${ORDER.indexOf(c.rar) >= 2 ? '<div class="shine"></div>' : ''}</div>
    <div class="cinfo"><h2>${esc(c.name)}</h2><p>${esc(c.kind)} · ${esc(c.type)} 타입 · ${RAR[c.rar].name}<br>${esc(c.lore)}</p>
      <span class="vv">💰 마켓데이 ${RAR[c.rar].val}달러</span><p>가진 카드 ${n}장 · 인쇄한 카드 ${S.printed[c.id] || 0}장</p>
      <div style="display:flex;gap:10px;flex-wrap:wrap"><button class="b3 blue" id="cSay">🔊 ${esc(w[0])} · ${esc(w[1])}</button><button class="b3 ghost" id="cClose">닫기</button></div></div>`;
  det.classList.add('on'); $('#cSay').onclick = () => say(w[0]); $('#cClose').onclick = () => det.classList.remove('on');
}
det.onclick = (e) => { if (e.target === det) det.classList.remove('on'); };

/* ── 카드 뽑기 (팩·게임 보상) ── */
const RATE = [['N', 58], ['R', 28], ['SR', 10], ['UR', 3.2], ['LR', 0.6], ['SEC', 0.2]];
function drawOne(minR) {
  let x = Math.random() * 100, r = 'N'; for (const [k, p] of RATE) { if (x < p) { r = k; break; } x -= p; }
  if (minR && ORDER.indexOf(r) < ORDER.indexOf(minR)) r = minR;
  const pool = CARDS.filter((c) => c.rar === r && (c.mon || c.sec)); const c = pool[Math.floor(Math.random() * pool.length)];
  const isNew = !S.cards[c.id]; S.cards[c.id] = (S.cards[c.id] || 0) + 1;
  const L = LV[S.lv], d = L && L.days[S.day]; if (d && d[1].length) { const w = pick(d[1]); S.cardWord[c.id] = [w[0], w[1]]; }
  return { c, isNew };
}
window.giveCard = function (n = 1, minR) { const out = []; for (let i = 0; i < n; i++) out.push(drawOne(i === n - 1 ? minR : null)); save(); return out; };

async function openPack(cards) {
  const pack = $('#pack'), pc = $('#pCards'); pack.className = 'pack'; pc.className = 'pcards'; pc.innerHTML = ''; $('#pDone').style.display = 'none'; $('#pHint').textContent = '팩을 눌러 열어요!';
  pack.querySelector('img').src = A('arcade/img/whale_wow.webp'); pk.className = 'overlay on';
  await new Promise((r) => (pack.onclick = r)); pack.onclick = null;
  pack.classList.add('shake'); GS.roll(); await sleep(1100); pack.classList.add('open'); sfx('whoosh'); GS.open(0); flash('w'); await sleep(450); pack.classList.add('gone');
  backURL = backURL || BACK();
  pc.innerHTML = cards.map(({ c, isNew }, i) => `<div class="pc" data-i="${i}" style="--gc:${RAR[c.rar].col}"><img src="${backURL}" alt=""></div>`).join(''); pc.classList.add('on');
  [...pc.children].forEach((el, i) => setTimeout(() => el.classList.add('in'), 120 + i * 160));
  $('#pHint').textContent = '카드를 눌러 뒤집어요!'; let left = cards.length;
  [...pc.children].forEach((el, i) => el.onclick = () => {
    if (el.dataset.open) return; el.dataset.open = 1; const { c, isNew } = cards[i]; const t = ORDER.indexOf(c.rar);
    el.classList.add('flip'); setTimeout(() => thumb(c, (u) => { el.querySelector('img').src = u; if (t >= 2) el.classList.add('glow'); if (isNew) el.insertAdjacentHTML('beforeend', '<span class="nw">NEW</span>'); }), 210);
    const r = el.getBoundingClientRect(); setTimeout(() => { burst(r.left + r.width / 2, r.top + r.height / 2, t >= 3 ? ['#ffd75e', '#fff', '#ff7a00'] : t === 2 ? ['#b06bff', '#fff'] : ['#7fd8ff', '#fff'], 20 + t * 15, 6 + t); GS.open(Math.min(3, Math.max(0, t - 1))); if (t >= 4) { bigmsg(c.sec ? '시크릿 카드!!' : '레전드 카드!'); rain(['#ffd75e', '#fff', '#ff7fbf'], 160); } else if (t === 3) bigmsg('울트라레어!'); }, 230);
    if (--left === 0) { $('#pHint').textContent = ''; $('#pDone').style.display = ''; }
  });
  await new Promise((r) => ($('#pDone').onclick = r)); pk.className = 'overlay'; render(); hud();
}
$('#cPack').onclick = () => { if (S.pearls < 20) { toast('진주가 20개 필요해요. 게임을 하면 진주가 모여요!'); sfx('bonk'); return; } S.pearls -= 20; hud(); openPack(giveCard(3, 'R')); };
window.openCardPack = openPack;

/* ── 몬스터 잡기에서 모은 몬스터 가져오기 (학원 앱 안에서만) ── */
function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function rng(seed) { let a = seed; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const MONS = ['fire_pup', 'water_bun', 'leaf_ham', 'ice_cat', 'rock_bear', 'cloud_sheep', 'star_bat', 'candy_dragon', 'thunder_hog', 'flower_kit', 'jelly_pup', 'lava_lizard', 'moon_owl', 'mush_frog', 'crystal_fawn', 'rainbow_snail', 'ghost_mallow', 'blue_wolf', 'thunder_eagle', 'crystal_dragon', 'lava_rhino', 'sea_serpent', 'ninja_panther', 'ice_fox', 'forest_stag', 'solar_lion', 'storm_shark', 'mecha_beetle', 'phoenix', 'galaxy_dragon', 'thunder_tiger', 'rune_golem', 'wind_falcon', 'crow_knight', 'magma_turtle'];
const CUTE = MONS.slice(0, 17), COOL = MONS.slice(17);
function speciesOf(en, shiny) { const R = rng(hashStr(en.toLowerCase())); const list = shiny ? COOL : CUTE; return list[Math.floor(R() * list.length)]; }
window.speciesOf = speciesOf;
$('#cImport').onclick = () => {
  let dex = {};
  try { const p = JSON.parse(localStorage.getItem('swv.profile') || 'null'); if (p && p.studentId) { const m = (JSON.parse(localStorage.getItem('swv.progress.' + p.studentId) || '{}').mon) || {}; for (const k in m) dex[k] = { n: m[k][0], shiny: !!m[k][1] }; } else dex = JSON.parse(localStorage.getItem('wmon.dex') || '{}') || {}; } catch (e) {}
  S.imported = S.imported || {}; let n = 0;
  for (const k in dex) { if (S.imported[k]) continue; const en = k.split('|')[0]; const sp = speciesOf(en, dex[k].shiny); if (!BY[sp]) continue; S.cards[sp] = (S.cards[sp] || 0) + 1; S.cardWord[sp] = [en, '']; S.imported[k] = 1; n++; }
  save(); render(); toast(n ? `몬스터 잡기에서 잡은 몬스터 <b>${n}마리</b>가 카드가 되었어요!` : '새로 가져올 몬스터가 없어요');
};

/* ── 마켓데이 규칙: 한 마켓데이에 30달러까지, 인쇄 뒤 첫 마켓데이에만 ── */
const MK = window.WHALE_MARKET || { cap: 30, days: [] };
const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const dotToDash = (t) => String(t || '').split('.').join('-');
function marketWindow() {
  const today = ymd(new Date()), days = (MK.days || []).slice().sort();
  const next = days.find((x) => x >= today) || '', prev = days.filter((x) => x < today).pop() || '';
  let from = prev; if (!prev) { const d = new Date(); d.setDate(d.getDate() - 29); from = ymd(d); }
  return { next, from, inc: !prev }; // inc: 날짜가 없을 때는 from 당일도 포함
}
function usedThisMarket() {
  const w = marketWindow();
  return S.spent.filter((x) => { const d = dotToDash(x.date); return w.inc ? d >= w.from : d > w.from; }).reduce((a, x) => a + (x.v || 0), 0);
}
function useText() {
  const w = marketWindow(); if (!w.next) return '인쇄 뒤 첫 마켓데이에만 쓸 수 있어요';
  const [y, m, d] = w.next.split('-'); return `${+m}월 ${+d}일 마켓데이에만 쓸 수 있어요`;
}
window.WMARKET = { marketWindow, usedThisMarket, useText, cap: () => MK.cap || 30 };

/* ── 마켓데이 인쇄 ── */
function printUI() {
  const owned = CARDS.filter((c) => (S.cards[c.id] || 0) - (S.printed[c.id] || 0) > 0);
  $('#prBox').innerHTML = `<h2>🖨️ 마켓데이 카드로 바꾸기<button id="prX">✕</button></h2>
    <p style="color:#4b6b88;margin:0">고른 카드는 내 카드에서 빠지고, 이름·날짜·일련번호가 찍힌 마켓데이 카드로 인쇄돼요. 마켓데이에 이 카드를 내면 적힌 달러만큼 쓸 수 있어요. 선생님과 함께 바꿔요.</p>
    <p id="prCap" style="margin:8px 0 0;font-size:17px;color:#0a3a63"></p>
    <div class="myname" style="margin-top:10px">카드 주인 이름 <input id="prName" maxlength="10" value="${esc(S.name || '')}"></div>
    ${owned.length ? `<div class="prl">${owned.map((c) => `<label class="pri"><img data-id="${c.id}" alt=""><span style="flex:1">${esc(c.name)}<br><small>${RAR[c.rar].val}달러 · ${(S.cards[c.id] || 0) - (S.printed[c.id] || 0)}장</small></span><input type="number" min="0" max="${(S.cards[c.id] || 0) - (S.printed[c.id] || 0)}" value="0" data-id="${c.id}"></label>`).join('')}</div>` : '<p>인쇄할 수 있는 카드가 없어요.</p>'}
    <div class="mfoot"><span id="prSum">0장 · 0달러</span><button class="b3 gold" id="prGo">바꾸고 인쇄하기</button></div><div class="prprev" id="prPrev"></div>`;
  $$('#prBox img[data-id]').forEach((el) => thumb(BY[el.dataset.id], (u) => (el.src = u)));
  const CAP = MK.cap || 30, left = () => Math.max(0, CAP - usedThisMarket());
  $('#prCap').innerHTML = `이번 마켓데이까지 바꿀 수 있는 돈 <b style="color:#d2335c">${left()}달러</b> 남았어요 (한 사람 ${CAP}달러까지) · ${useText()}`;
  const sum = () => { let n = 0, v = 0; $$('#prBox input[data-id]').forEach((i) => { const k = Math.max(0, Math.min(+i.max, +i.value || 0)); n += k; v += k * RAR[BY[i.dataset.id].rar].val; }); $('#prSum').innerHTML = v > left() ? `${n}장 · ${v}달러 <b style="color:#d2335c">(${left()}달러까지 바꿀 수 있어요)</b>` : `${n}장 · ${v}달러`; if ($('#prGo').dataset.sure) { delete $('#prGo').dataset.sure; $('#prGo').textContent = '바꾸고 인쇄하기'; } return n; };
  $$('#prBox input[data-id]').forEach((i) => (i.oninput = sum));
  $('#prX').onclick = () => pr.classList.remove('on');
  $('#prGo').onclick = () => {
    const name = ($('#prName').value || '').trim(); if (!name) { toast('카드 주인 이름을 써 주세요'); return; } S.name = name;
    const pick_ = []; $$('#prBox input[data-id]').forEach((i) => { const k = Math.max(0, Math.min(+i.max, +i.value || 0)); for (let j = 0; j < k; j++) pick_.push(BY[i.dataset.id]); });
    if (!pick_.length) { toast('바꿀 카드 수를 골라 주세요'); return; }
    const val_ = pick_.reduce((a, c) => a + RAR[c.rar].val, 0);
    if (val_ > left()) { toast(left() <= 0 ? `이번 마켓데이에 바꿀 수 있는 ${CAP}달러를 다 썼어요. 다음 마켓데이를 기다려요` : pick_.some((c) => RAR[c.rar].val > CAP) ? `${CAP}달러보다 비싼 카드는 한도 때문에 바꿀 수 없어요. 선생님께 여쭤봐요` : `이번 마켓데이에는 <b>${left()}달러</b>까지 바꿀 수 있어요. 카드를 조금 줄여 주세요`); return; }
    if (!$('#prGo').dataset.sure) { $('#prGo').dataset.sure = '1'; $('#prGo').textContent = `${pick_.length}장(${val_}달러) 정말 바꿀게요`; toast(`카드 <b>${pick_.length}장</b>이 내 카드에서 빠지고 <b>${val_}달러</b> 마켓데이 카드가 돼요. 한 번 더 누르면 바꿔요`); return; }
    const d = new Date(), date = `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
    const urls = pick_.map((c) => { const cv = document.createElement('canvas'); cv.width = 744; cv.height = 1039; const serial = 'WE' + String(d.getFullYear()).slice(2) + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0') + '-' + Math.random().toString(36).slice(2, 6).toUpperCase();
      const useTxt = useText(), useOn = marketWindow().next || '';
      drawCard(cv.getContext('2d'), c, 744, 1039, { getImg, print: true, owner: name, date, serial, useTxt, word: S.cardWord[c.id] }); S.printed[c.id] = (S.printed[c.id] || 0) + 1;
      S.spent.push({ id: c.id, serial, date, v: RAR[c.rar].val, owner: name, use: useOn });
      let u = ''; try { u = cv.toDataURL('image/png'); } catch (e) {} return u; });
    save(); const pages = []; for (let i = 0; i < urls.length; i += 9) pages.push(urls.slice(i, i + 9));
    sheet.innerHTML = pages.map((p) => `<div class="pg">${p.map((u) => `<img src="${u}" alt="">`).join('')}</div>`).join('');
    $('#prPrev').innerHTML = urls.map((u) => `<img src="${u}" alt="">`).join('');
    let ok = false; try { if (CFG.legacy) { window.print(); ok = true; } } catch (e) {}
    toast(ok ? `${urls.length}장을 인쇄 창으로 보냈어요` : `${urls.length}장을 인쇄 준비했어요. 이 시범판에서는 인쇄 창이 막혀 있어서, 학원 앱에서 인쇄돼요`);
    render();
  };
  pr.classList.add('on');
}
$('#cPrint').onclick = printUI;

window.__cardsRender = render;
window.cardThumb = (id, done) => BY[id] && thumb(BY[id], done);
window.openCardDetail = (id) => BY[id] && openCard(BY[id]);
})();
