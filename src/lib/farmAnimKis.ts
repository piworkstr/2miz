// Kış Şenliği: hayvanların atkılı, bereli kareleri (scripts/ciftlik/anim_kis.py üretir). Yapı farmAnim.ts ile aynıdır.
/* eslint-disable @typescript-eslint/no-require-imports */
export const ANIM_KIS = {
  tavuk: {
    k: 1.4,
    ax: 0.498,
    h: 0.8782,
    f: {
      idle: require('../../assets/farm/anim/kis/tavuk_idle.webp'),
      blink: require('../../assets/farm/anim/kis/tavuk_blink.webp'),
      peck: require('../../assets/farm/anim/kis/tavuk_peck.webp'),
      flap: require('../../assets/farm/anim/kis/tavuk_flap.webp'),
      walk: require('../../assets/farm/anim/kis/tavuk_walk.webp'),
    },
  },
  civciv: {
    k: 1.2976,
    ax: 0.5598,
    h: 1.0459,
    f: {
      idle: require('../../assets/farm/anim/kis/civciv_idle.webp'),
      peck: require('../../assets/farm/anim/kis/civciv_peck.webp'),
      walk: require('../../assets/farm/anim/kis/civciv_walk.webp'),
    },
  },
  inek: {
    k: 1.24,
    ax: 0.3938,
    h: 0.6882,
    f: {
      idle: require('../../assets/farm/anim/kis/inek_idle.webp'),
      blink: require('../../assets/farm/anim/kis/inek_blink.webp'),
      graze: require('../../assets/farm/anim/kis/inek_graze.webp'),
      chew: require('../../assets/farm/anim/kis/inek_chew.webp'),
      lie: require('../../assets/farm/anim/kis/inek_lie.webp'),
      sleep: require('../../assets/farm/anim/kis/inek_sleep.webp'),
      walk: require('../../assets/farm/anim/kis/inek_walk.webp'),
    },
  },
  yalak: { k: 1.01, ax: 0.3467, h: 0.6485, f: { idle: require('../../assets/farm/anim/kis/yalak_idle.webp') } },
  koyun: {
    k: 1.22,
    ax: 0.3986,
    h: 0.8754,
    f: {
      idle: require('../../assets/farm/anim/kis/koyun_idle.webp'),
      graze: require('../../assets/farm/anim/kis/koyun_graze.webp'),
      lie: require('../../assets/farm/anim/kis/koyun_lie.webp'),
      blink: require('../../assets/farm/anim/kis/koyun_blink.webp'),
    },
  },
  keci: {
    k: 1.496,
    ax: 0.5869,
    h: 0.7166,
    f: { idle: require('../../assets/farm/anim/kis/keci_idle.webp'), jump: require('../../assets/farm/anim/kis/keci_jump.webp') },
  },
  dog: {
    k: 1.49,
    ax: 0.4026,
    h: 0.7852,
    f: {
      sit: require('../../assets/farm/anim/kis/dog_sit.webp'),
      happy: require('../../assets/farm/anim/kis/dog_happy.webp'),
      stand: require('../../assets/farm/anim/kis/dog_stand.webp'),
      run1: require('../../assets/farm/anim/kis/dog_run1.webp'),
      run2: require('../../assets/farm/anim/kis/dog_run2.webp'),
      sleep: require('../../assets/farm/anim/kis/dog_sleep.webp'),
      bow: require('../../assets/farm/anim/kis/dog_bow.webp'),
      blink: require('../../assets/farm/anim/kis/dog_blink.webp'),
    },
  },
};
