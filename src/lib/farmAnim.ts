// Hayvan animasyon kareleri (scripts/ciftlik/anim.py üretir). Bir hayvanın bütün kareleri aynı tuvaldedir:
// k = tuval genişliği / duran hayvanın genişliği, ax = ayak ortasının tuvaldeki yatay yeri (0..1), h = yükseklik / genişlik.
/* eslint-disable @typescript-eslint/no-require-imports */
export const ANIM = {
  tavuk: {
    k: 1.4118,
    ax: 0.4983,
    h: 0.8792,
    f: {
      idle: require('../../assets/farm/anim/tavuk_idle.webp'),
      blink: require('../../assets/farm/anim/tavuk_blink.webp'),
      peck: require('../../assets/farm/anim/tavuk_peck.webp'),
      flap: require('../../assets/farm/anim/tavuk_flap.webp'),
      walk: require('../../assets/farm/anim/tavuk_walk.webp'),
    },
  },
  civciv: {
    k: 1.2262,
    ax: 0.549,
    h: 0.9903,
    f: {
      idle: require('../../assets/farm/anim/civciv_idle.webp'),
      peck: require('../../assets/farm/anim/civciv_peck.webp'),
      walk: require('../../assets/farm/anim/civciv_walk.webp'),
    },
  },
  inek: {
    k: 1.24,
    ax: 0.3938,
    h: 0.6855,
    f: {
      idle: require('../../assets/farm/anim/inek_idle.webp'),
      blink: require('../../assets/farm/anim/inek_blink.webp'),
      graze: require('../../assets/farm/anim/inek_graze.webp'),
      chew: require('../../assets/farm/anim/inek_chew.webp'),
      lie: require('../../assets/farm/anim/inek_lie.webp'),
      sleep: require('../../assets/farm/anim/inek_sleep.webp'),
      walk: require('../../assets/farm/anim/inek_walk.webp'),
    },
  },
  yalak: { k: 1.01, ax: 0.3437, h: 0.6485, f: { idle: require('../../assets/farm/anim/yalak_idle.webp') } },
  koyun: {
    k: 1.22,
    ax: 0.4012,
    h: 0.7574,
    f: {
      idle: require('../../assets/farm/anim/koyun_idle.webp'),
      graze: require('../../assets/farm/anim/koyun_graze.webp'),
      lie: require('../../assets/farm/anim/koyun_lie.webp'),
      blink: require('../../assets/farm/anim/koyun_blink.webp'),
    },
  },
  keci: {
    k: 1.496,
    ax: 0.5869,
    h: 0.7139,
    f: { idle: require('../../assets/farm/anim/keci_idle.webp'), jump: require('../../assets/farm/anim/keci_jump.webp') },
  },
  dog: {
    k: 1.535,
    ax: 0.4094,
    h: 0.6906,
    f: {
      sit: require('../../assets/farm/anim/dog_sit.webp'),
      happy: require('../../assets/farm/anim/dog_happy.webp'),
      stand: require('../../assets/farm/anim/dog_stand.webp'),
      run1: require('../../assets/farm/anim/dog_run1.webp'),
      run2: require('../../assets/farm/anim/dog_run2.webp'),
      sleep: require('../../assets/farm/anim/dog_sleep.webp'),
      bow: require('../../assets/farm/anim/dog_bow.webp'),
      blink: require('../../assets/farm/anim/dog_blink.webp'),
    },
  },
  ari: {
    k: 1.0222,
    ax: 0.5,
    h: 1.0652,
    f: { up: require('../../assets/farm/anim/ari_up.webp'), down: require('../../assets/farm/anim/ari_down.webp') },
  },
  kus: {
    k: 1.0167,
    ax: 0.5,
    h: 0.9262,
    f: { up: require('../../assets/farm/anim/kus_up.webp'), down: require('../../assets/farm/anim/kus_down.webp') },
  },
  yemlik: { k: 1.01, ax: 0.3363, h: 0.6535, f: { idle: require('../../assets/farm/anim/yemlik_idle.webp') } },
  kova: { k: 1.0167, ax: 0.4985, h: 1.0, f: { idle: require('../../assets/farm/anim/kova_idle.webp') } },
} as const;
// Değirmen: kule sabit, kanatlar göbeğin çevresinde döner. hub = göbeğin kuledeki yeri (0..1), sw = kanat çapı / kule genişliği.
export const MILL = {
  tower: require('../../assets/farm/anim/mill_tower.webp'),
  sails: require('../../assets/farm/anim/mill_sails.webp'),
  th: 1.2185,
  sh: 1.0209,
  hub: [0.33, 0.235],
  sw: 1.0,
} as const;
export type AnimId = keyof typeof ANIM;
