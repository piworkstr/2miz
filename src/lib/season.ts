// Mevsim görünümü: çiftliğin TAMAMI (manzara, binalar, ağaçlar, süsler, yabani bitkiler) aynı atmosferi yansıtır.
// Yalnız görüntüdür: kayıttaki hiçbir nesne, konum, süre ya da fiyat değişmez. Her nesnenin mevsim çizimi asıl çizimle aynı
// ölçü ve hizadadır ("<mevsim>_<ad>.webp"); oyun, o mevsimde asıl çizimin yerine onu gösterir. Mevsim çizimi olmayan nesne
// asıl çizimiyle görünür. Yeni mevsim eklemek = aşağıya bir tablo ve bir manzara eklemek.
// Kış çizimleri: binalar elle çizdirildi; geri kalanı scripts/ciftlik/kis_auto.py asıl çizimden üretir (kar birikintisi,
// karla bütünleşen taban, hafif kırağı; meyveler ve çiçekler açıkta kalır).
/* eslint-disable @typescript-eslint/no-require-imports */
import { type ImageSourcePropType } from 'react-native';
import { festOn, type Season } from './farm';

export const SEASON_SKIN: Partial<Record<Season, Record<string, ImageSourcePropType>>> = {
  kis: {
    house: require('../../assets/farm/kis_house.webp'),
    barn: require('../../assets/farm/kis_barn.webp'),
    kumes: require('../../assets/farm/kis_kumes.webp'),
    inekahiri: require('../../assets/farm/kis_inekahiri.webp'),
    agil: require('../../assets/farm/kis_agil.webp'),
    keciagili: require('../../assets/farm/kis_keciagili.webp'),
    kovan: require('../../assets/farm/kis_kovan.webp'),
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
  },
};

// Manzaranın mevsim hâli (asıl manzarayla birebir hizalı).
export const SEASON_BG: Partial<Record<Season, ImageSourcePropType>> = {
  kis: require('../../assets/farm/kis_manzara.webp'),
};

// Şu an hangi mevsim görünümü geçerli? Yaz, asıl çizimlerdir (null). Şimdilik yalnız kış var ve Kış Şenliği boyunca açık.
// Bahar ve güz çizimleri eklendiğinde buraya tarih aralıkları yazılır.
export const seasonLook = (now: number): Season | null => (festOn(now) ? 'kis' : null);
