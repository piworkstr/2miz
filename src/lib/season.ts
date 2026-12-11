// Mevsim görünümü: çiftliğin TAMAMI (manzara, binalar, ağaçlar, süsler, yabani bitkiler, çitler) aynı atmosferi yansıtır.
// Yalnız görüntüdür: kayıttaki hiçbir nesne, konum, süre ya da fiyat değişmez. Her nesnenin mevsim çizimi asıl çizimle aynı
// ölçü ve hizadadır ("<mevsim>_<ad>.webp"); oyun, o mevsimde asıl çizimin yerine onu gösterir. Mevsim çizimi olmayan nesne
// asıl çizimiyle görünür. Yeni mevsim çizimi eklemek = ilgili tabloya satır eklemek.
// Üretim: kış binaları ve kış manzarası elle çizdirildi; geri kalan her şey asıl çizimden betikle üretilir
// (scripts/ciftlik/kis_auto.py: kar; mevsim_auto.py: güz yaprakları, bahar çiçekleri, güz manzarası).
// Bu dosya betik çıktısıdır; elle düzenleme yerine betiği çalıştırıp yeniden üretin.
/* eslint-disable @typescript-eslint/no-require-imports */
import { type ImageSourcePropType } from 'react-native';
import { seasonOf, type Season } from './farm';

export const SEASON_SKIN: Partial<Record<Season, Record<string, ImageSourcePropType>>> = {
  kis: {
    house: require('../../assets/farm/kisd_house.webp'),
    barn: require('../../assets/farm/kisd_barn.webp'),
    kumes: require('../../assets/farm/kisd_kumes.webp'),
    inekahiri: require('../../assets/farm/kisd_inekahiri.webp'),
    agil: require('../../assets/farm/kisd_agil.webp'),
    keciagili: require('../../assets/farm/kisd_keciagili.webp'),
    kovan: require('../../assets/farm/kisd_kovan.webp'),
    asci: require('../../assets/farm/kis_asci.webp'),
    atolye: require('../../assets/farm/kis_atolye.webp'),
    bench: require('../../assets/farm/kis_bench.webp'),
    cardak: require('../../assets/farm/kis_cardak.webp'),
    cicekci: require('../../assets/farm/kis_cicekci.webp'),
    cikolataci: require('../../assets/farm/kis_cikolataci.webp'),
    degirmen: require('../../assets/farm/kis_degirmen.webp'),
    dondurmaci: require('../../assets/farm/kis_dondurmaci.webp'),
    fence: require('../../assets/farm/kis_fence.webp'),
    firin: require('../../assets/farm/kis_firin.webp'),
    fountain: require('../../assets/farm/kis_fountain.webp'),
    golet: require('../../assets/farm/kis_golet.webp'),
    hay: require('../../assets/farm/kis_hay.webp'),
    kahveci: require('../../assets/farm/kis_kahveci.webp'),
    konserve: require('../../assets/farm/kis_konserve.webp'),
    kopru: require('../../assets/farm/kis_kopru.webp'),
    lamba: require('../../assets/farm/kis_lamba.webp'),
    mandira: require('../../assets/farm/kis_mandira.webp'),
    meyvesuyu: require('../../assets/farm/kis_meyvesuyu.webp'),
    planter: require('../../assets/farm/kis_planter.webp'),
    posta: require('../../assets/farm/kis_posta.webp'),
    salincak: require('../../assets/farm/kis_salincak.webp'),
    sekerci: require('../../assets/farm/kis_sekerci.webp'),
    sera: require('../../assets/farm/kis_sera.webp'),
    sus_cam: require('../../assets/farm/kis_sus_cam.webp'),
    sus_cicekbahce: require('../../assets/farm/kis_sus_cicekbahce.webp'),
    sus_elarabasi: require('../../assets/farm/kis_sus_elarabasi.webp'),
    sus_gulcali: require('../../assets/farm/kis_sus_gulcali.webp'),
    sus_hamak: require('../../assets/farm/kis_sus_hamak.webp'),
    sus_iskele: require('../../assets/farm/kis_sus_iskele.webp'),
    sus_kalpcali: require('../../assets/farm/kis_sus_kalpcali.webp'),
    sus_kalpheykel: require('../../assets/farm/kis_sus_kalpheykel.webp'),
    sus_kampatesi: require('../../assets/farm/kis_sus_kampatesi.webp'),
    sus_kemer: require('../../assets/farm/kis_sus_kemer.webp'),
    sus_korkuluk: require('../../assets/farm/kis_sus_korkuluk.webp'),
    sus_kulube: require('../../assets/farm/kis_sus_kulube.webp'),
    sus_kusbanyo: require('../../assets/farm/kis_sus_kusbanyo.webp'),
    sus_kusevi: require('../../assets/farm/kis_sus_kusevi.webp'),
    sus_lavanta: require('../../assets/farm/kis_sus_lavanta.webp'),
    sus_piknikmasa: require('../../assets/farm/kis_sus_piknikmasa.webp'),
    sus_piknikortu: require('../../assets/farm/kis_sus_piknikortu.webp'),
    sus_sogut: require('../../assets/farm/kis_sus_sogut.webp'),
    sus_traktor: require('../../assets/farm/kis_sus_traktor.webp'),
    tatli: require('../../assets/farm/kis_tatli.webp'),
    tree: require('../../assets/farm/kis_tree.webp'),
    well: require('../../assets/farm/kis_well.webp'),
    yag: require('../../assets/farm/kis_yag.webp'),
    elma: require('../../assets/farm/kis_elma.webp'),
    kiraz: require('../../assets/farm/kis_kiraz.webp'),
    armut: require('../../assets/farm/kis_armut.webp'),
    zeytin: require('../../assets/farm/kis_zeytin.webp'),
    avokado: require('../../assets/farm/kis_avokado.webp'),
    kakao: require('../../assets/farm/kis_kakao.webp'),
    limon: require('../../assets/farm/kis_limon.webp'),
    findik: require('../../assets/farm/kis_findik.webp'),
    y_cali: require('../../assets/farm/kis_y_cali.webp'),
    y_hus: require('../../assets/farm/kis_y_hus.webp'),
    y_kaya: require('../../assets/farm/kis_y_kaya.webp'),
    y_kutuk: require('../../assets/farm/kis_y_kutuk.webp'),
    y_mese: require('../../assets/farm/kis_y_mese.webp'),
    pazar: require('../../assets/farm/kis_pazar.webp'),
    sepet: require('../../assets/farm/kis_sepet.webp'),
    yol_tas: require('../../assets/farm/kis_yol_tas.webp'),
  },
  guz: {
    golet: require('../../assets/farm/guz_golet.webp'),
    lamba: require('../../assets/farm/guz_lamba.webp'),
    sus_cicekbahce: require('../../assets/farm/guz_sus_cicekbahce.webp'),
    sus_gulcali: require('../../assets/farm/guz_sus_gulcali.webp'),
    sus_kalpcali: require('../../assets/farm/guz_sus_kalpcali.webp'),
    sus_kemer: require('../../assets/farm/guz_sus_kemer.webp'),
    sus_lavanta: require('../../assets/farm/guz_sus_lavanta.webp'),
    sus_piknikortu: require('../../assets/farm/guz_sus_piknikortu.webp'),
    sus_sogut: require('../../assets/farm/guz_sus_sogut.webp'),
    tree: require('../../assets/farm/guz_tree.webp'),
    elma: require('../../assets/farm/guz_elma.webp'),
    kiraz: require('../../assets/farm/guz_kiraz.webp'),
    armut: require('../../assets/farm/guz_armut.webp'),
    avokado: require('../../assets/farm/guz_avokado.webp'),
    kakao: require('../../assets/farm/guz_kakao.webp'),
    limon: require('../../assets/farm/guz_limon.webp'),
    findik: require('../../assets/farm/guz_findik.webp'),
    y_cali: require('../../assets/farm/guz_y_cali.webp'),
    y_hus: require('../../assets/farm/guz_y_hus.webp'),
    y_kaya: require('../../assets/farm/guz_y_kaya.webp'),
    y_mese: require('../../assets/farm/guz_y_mese.webp'),
    kovan: require('../../assets/farm/guz_kovan.webp'),
  },
  bahar: {
    sus_sogut: require('../../assets/farm/bahar_sus_sogut.webp'),
    tree: require('../../assets/farm/bahar_tree.webp'),
    elma: require('../../assets/farm/bahar_elma.webp'),
    kiraz: require('../../assets/farm/bahar_kiraz.webp'),
    armut: require('../../assets/farm/bahar_armut.webp'),
    zeytin: require('../../assets/farm/bahar_zeytin.webp'),
    avokado: require('../../assets/farm/bahar_avokado.webp'),
    kakao: require('../../assets/farm/bahar_kakao.webp'),
    limon: require('../../assets/farm/bahar_limon.webp'),
    findik: require('../../assets/farm/bahar_findik.webp'),
    y_hus: require('../../assets/farm/bahar_y_hus.webp'),
    y_mese: require('../../assets/farm/bahar_y_mese.webp'),
  },
};

// Manzaranın mevsim hâli (asıl manzarayla birebir hizalı). Bahar ve yaz asıl manzarayı kullanır.
export const SEASON_BG: Partial<Record<Season, ImageSourcePropType>> = {
  kis: require('../../assets/farm/kis_manzara.webp'),
  guz: require('../../assets/farm/guz_manzara.webp'),
};

// Geçerli mevsim görünümü takvimden gelir (Aralık–Şubat kış, Mart–Mayıs bahar, Haziran–Ağustos yaz, Eylül–Kasım güz).
// Yaz asıl çizimlerdir (null).
export const seasonLook = (now: number): Season | null => {
  const s = seasonOf(now);
  return s === 'yaz' ? null : s;
};

// Kış Şenliği ışıkları: yalnız şenlik süresince kış çiziminin yerine geçer (ağaçlarda renkli ampul dizileri).
// Üretim: scripts/ciftlik/senlik_auto.py
export const FEST_SKIN: Record<string, ImageSourcePropType> = {
  // ışıklı, çelenkli binalar (şenlik dışındaki kışta sade karlı hâlleri görünür: kisd_)
  house: require('../../assets/farm/kis_house.webp'),
  barn: require('../../assets/farm/kis_barn.webp'),
  kumes: require('../../assets/farm/kis_kumes.webp'),
  inekahiri: require('../../assets/farm/kis_inekahiri.webp'),
  agil: require('../../assets/farm/kis_agil.webp'),
  keciagili: require('../../assets/farm/kis_keciagili.webp'),
  kovan: require('../../assets/farm/kis_kovan.webp'),
  // ışıklı ağaç ve çalılar
  elma: require('../../assets/farm/sen_elma.webp'),
  kiraz: require('../../assets/farm/sen_kiraz.webp'),
  armut: require('../../assets/farm/sen_armut.webp'),
  zeytin: require('../../assets/farm/sen_zeytin.webp'),
  avokado: require('../../assets/farm/sen_avokado.webp'),
  kakao: require('../../assets/farm/sen_kakao.webp'),
  limon: require('../../assets/farm/sen_limon.webp'),
  findik: require('../../assets/farm/sen_findik.webp'),
  tree: require('../../assets/farm/sen_tree.webp'),
  sus_cam: require('../../assets/farm/sen_sus_cam.webp'),
  sus_sogut: require('../../assets/farm/sen_sus_sogut.webp'),
  y_mese: require('../../assets/farm/sen_y_mese.webp'),
  y_hus: require('../../assets/farm/sen_y_hus.webp'),
  y_cali: require('../../assets/farm/sen_y_cali.webp'),
  sus_gulcali: require('../../assets/farm/sen_sus_gulcali.webp'),
  sus_kalpcali: require('../../assets/farm/sen_sus_kalpcali.webp'),
};
