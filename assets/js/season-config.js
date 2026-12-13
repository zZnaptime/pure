/* 시즌 테마 설정 — 관리 화면의 '시즌 테마' 에서 바꿔요 (직접 고쳐도 돼요)
   mode : "auto" = 아래 기간대로 저절로 · "off" = 끄기 · 시즌 id (예: "winter") = 기간 상관없이 지금 켜기
   seasons : 시즌마다 assets/css/season-<id>.css 와 assets/js/season-<id>.js 가 짝으로 있어요
   from / to : "월-일" (해를 넘겨도 돼요 · 예: 11-17 ~ 01-05)
   heat : 여름 홈 배지 — 서울 체감온도 구간별 라벨·문구 (min 이상) · place : 윗줄 이름 · rx : 날씨를 못 불러올 때 보이는 오늘의 처방 */
window.SY_SEASON_CONF = {
  "v": 2,
  "mode": "auto",
  "seasons": [
    { "id": "winter", "name": "겨울 · 연말", "from": "11-17", "to": "01-05", "favicon": true },
    { "id": "summer", "name": "여름", "from": "07-01", "to": "08-31", "favicon": true }
  ],
  "heat": {
    "place": "AEGIS",
    "tiers": [
      { "min": 33, "label": "HEAT", "msg": "폭염 주의 · 수분 보충 필요" },
      { "min": 28, "label": "HEAT", "msg": "더위 주의 · 그늘에서 휴식" },
      { "min": 23, "label": "HEAT", "msg": "쾌적 · 산책하기 좋은 날" },
      { "min": -99, "label": "COOL", "msg": "서늘함 · 겉옷 챙기기" }
    ],
    "rx": ["아아 1잔", "에어컨 아래 대기", "물 2L 섭취", "라임 소다 한 병", "낮잠 20분", "그늘에서 휴식", "선크림 덧바르기", "수박 한 조각", "찬물 세수", "일찍 퇴근"]
  }
};
