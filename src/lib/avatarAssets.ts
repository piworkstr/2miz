// Otomatik üretildi (scratchpad/av/encode.py). Çizgi avatar katmanları: 600x573 canvas, WebP (assets/avatar).
// Renklendirilebilir katman iki dosyadır: maske (tintColor ile boyanır) ve artık (_r: gölge, doku, sabit renkler).
// Bu dosya saf veridir; Baskı Merkezi (Node) de kullanır. Görsel require'ları avatarImages.ts'te.
export const ART_W = 600;
export const ART_H = 573;

export type ArtLayerName =
  | 'base'
  | 'f_notr'
  | 'f_mutlu'
  | 'f_asik'
  | 'f_heyecanli'
  | 'f_uzgun'
  | 'f_ozledim'
  | 'f_sinirli'
  | 'f_yorgun'
  | 'f_uykulu'
  | 'f_hasta'
  | 'f_ac'
  | 'f_goz'
  | 'f_kadin'
  | 'f_erkek'
  | 'f_nazik'
  | 'h_yanayrik'
  | 'h_dalgali'
  | 'h_sifir'
  | 'h_kivircik'
  | 'h_kakul'
  | 'h_geri'
  | 'h_omuz'
  | 'h_topuz_e'
  | 'h_uzunduz'
  | 'h_uzundalga'
  | 'h_kare'
  | 'h_atkuyrugu'
  | 'h_topuz'
  | 'h_uzunkivircik'
  | 'h_pixie'
  | 'h_orgu'
  | 's_kirli'
  | 's_sakal'
  | 's_biyik'
  | 's_keci'
  | 'g_yuvarlak'
  | 'g_kare'
  | 'k_basortu'
  | 'k_sapka'
  | 't_tisort'
  | 't_kapson'
  | 't_gomlek'
  | 't_kazak'
  | 't_ceket'
  | 't_vyaka'
  | 't_kot'
  | 't_bluz'
  | 't_tulum'
  | 'h_fade'
  | 'h_duz_e'
  | 'h_tepetopuz'
  | 'h_misirorgu'
  | 'h_dalga_e'
  | 'h_acikalin'
  | 'h_percem'
  | 'h_afro'
  | 'h_ciftorgu'
  | 'h_yuksekat'
  | 'h_kahkul'
  | 'h_bob'
  | 'h_ensetopuz'
  | 'h_yanatarali'
  | 'h_percemliuzun'
  | 'h_kisakivircik'
  | 's_uzun'
  | 's_kisa'
  | 's_pala'
  | 's_ince'
  | 'g_gunes'
  | 'g_pilot'
  | 'g_kedi'
  | 'g_tel'
  | 't_sweat'
  | 't_bomber'
  | 't_deri'
  | 't_bogazli'
  | 't_polo'
  | 't_kareli'
  | 't_hirka'
  | 't_forma'
  | 't_blazer'
  | 't_trenc'
  | 't_mont'
  | 't_suveter'
  | 't_esofman'
  | 't_cizgili'
  | 't_fermuarli'
  | 'e_notr'
  | 'e_nazik'
  | 'e_kadin'
  | 'e_erkek'
  | 'e_goz'
  | 'e_mutlu'
  | 'e_badem'
  | 'e_iri'
  | 'e_cekik'
  | 'e_dusuk'
  | 'e_eyeliner'
  | 'e_gurkas'
  | 'e_yesil'
  | 'e_mavi'
  | 'm_gulus'
  | 'm_dolgun'
  | 'm_duz'
  | 'm_disli'
  | 'm_carpik'
  | 'm_kahkaha'
  | 'm_dil'
  | 'n_dugme'
  | 'n_uzun'
  | 'n_kalkik'
  | 'f_saskin'
  | 'f_utangac'
  | 'f_kiskanc'
  | 'f_huzurlu'
  | 'f_gururlu'
  | 'f_endiseli'
  | 'f_sikildim'
  | 'f_minnettar'
  | 'k_bere'
  | 'k_kasket'
  | 'k_fotr'
  | 'k_kova'
  | 'k_bandana'
  | 'k_cicek'
  | 'a_kulaklik'
  | 'a_kupe'
  | 't_oversize'
  | 't_keten'
  | 't_yazlik'
  | 't_ringer'
  | 't_elbise'
  | 't_acikgomlek'
  | 't_henley'
  | 't_cizgiligomlek'
  | 't_fermuarpolo'
  | 't_batik'
  | 't_orgu'
  | 't_firfir'
  | 't_ustgomlek'
  | 't_reglan'
  | 't_hakim'
  | 't_cepli'
  | 'e_badem_i'
  | 'e_cekik_i'
  | 'e_dusuk_i'
  | 'e_erkek_i'
  | 'e_eyeliner_i'
  | 'e_goz_i'
  | 'e_gurkas_i'
  | 'e_iri_i'
  | 'e_kadin_i'
  | 'e_mavi_i'
  | 'e_nazik_i'
  | 'e_notr_i'
  | 'e_yesil_i'
  | 'f_ac_i'
  | 'f_endiseli_i'
  | 'f_erkek_i'
  | 'f_goz_i'
  | 'f_kadin_i'
  | 'f_kiskanc_i'
  | 'f_minnettar_i'
  | 'f_nazik_i'
  | 'f_notr_i'
  | 'f_saskin_i'
  | 'f_sikildim_i'
  | 'f_sinirli_i'
  | 'f_utangac_i'
  | 'f_uzgun_i'
  | 'f_yorgun_i';

export const ART_META: Record<ArtLayerName, { tint?: 'skin' | 'hair' | 'cloth' | 'eye'; base?: string }> = {
  base: { tint: 'skin', base: '#fce2c4' },
  f_notr: {},
  f_mutlu: {},
  f_asik: {},
  f_heyecanli: {},
  f_uzgun: {},
  f_ozledim: {},
  f_sinirli: {},
  f_yorgun: {},
  f_uykulu: {},
  f_hasta: {},
  f_ac: {},
  f_goz: {},
  f_kadin: {},
  f_erkek: {},
  f_nazik: {},
  h_yanayrik: { tint: 'hair', base: '#795640' },
  h_dalgali: { tint: 'hair', base: '#795640' },
  h_sifir: { tint: 'hair', base: '#795640' },
  h_kivircik: { tint: 'hair', base: '#795640' },
  h_kakul: { tint: 'hair', base: '#795640' },
  h_geri: { tint: 'hair', base: '#795640' },
  h_omuz: { tint: 'hair', base: '#795640' },
  h_topuz_e: { tint: 'hair', base: '#795640' },
  h_uzunduz: { tint: 'hair', base: '#795640' },
  h_uzundalga: { tint: 'hair', base: '#795640' },
  h_kare: { tint: 'hair', base: '#795640' },
  h_atkuyrugu: { tint: 'hair', base: '#795640' },
  h_topuz: { tint: 'hair', base: '#795640' },
  h_uzunkivircik: { tint: 'hair', base: '#795640' },
  h_pixie: { tint: 'hair', base: '#795640' },
  h_orgu: { tint: 'hair', base: '#795640' },
  s_kirli: { tint: 'hair', base: '#795640' },
  s_sakal: { tint: 'hair', base: '#795640' },
  s_biyik: { tint: 'hair', base: '#795640' },
  s_keci: { tint: 'hair', base: '#795640' },
  g_yuvarlak: {},
  g_kare: {},
  k_basortu: { tint: 'cloth', base: '#a9bb89' },
  k_sapka: { tint: 'cloth', base: '#d45748' },
  t_tisort: { tint: 'cloth', base: '#f7f2ea' },
  t_kapson: { tint: 'cloth', base: '#9eb7cd' },
  t_gomlek: { tint: 'cloth', base: '#9db6cd' },
  t_kazak: { tint: 'cloth', base: '#9db4cb' },
  t_ceket: { tint: 'cloth', base: '#8fa9c2' },
  t_vyaka: { tint: 'cloth', base: '#9db5cc' },
  t_kot: { tint: 'cloth', base: '#8fa9c1' },
  t_bluz: { tint: 'cloth', base: '#9eb6cd' },
  t_tulum: { tint: 'cloth', base: '#8da4ba' },
  h_fade: { tint: 'hair', base: '#795640' },
  h_duz_e: { tint: 'hair', base: '#795640' },
  h_tepetopuz: { tint: 'hair', base: '#795640' },
  h_misirorgu: { tint: 'hair', base: '#795640' },
  h_dalga_e: { tint: 'hair', base: '#795640' },
  h_acikalin: { tint: 'hair', base: '#795640' },
  h_percem: { tint: 'hair', base: '#795640' },
  h_afro: { tint: 'hair', base: '#795640' },
  h_ciftorgu: { tint: 'hair', base: '#795640' },
  h_yuksekat: { tint: 'hair', base: '#795640' },
  h_kahkul: { tint: 'hair', base: '#795640' },
  h_bob: { tint: 'hair', base: '#795640' },
  h_ensetopuz: { tint: 'hair', base: '#795640' },
  h_yanatarali: { tint: 'hair', base: '#795640' },
  h_percemliuzun: { tint: 'hair', base: '#795640' },
  h_kisakivircik: { tint: 'hair', base: '#795640' },
  s_uzun: { tint: 'hair', base: '#795640' },
  s_kisa: { tint: 'hair', base: '#795640' },
  s_pala: { tint: 'hair', base: '#795640' },
  s_ince: { tint: 'hair', base: '#795640' },
  g_gunes: {},
  g_pilot: {},
  g_kedi: {},
  g_tel: {},
  t_sweat: { tint: 'cloth', base: '#aab7c8' },
  t_bomber: { tint: 'cloth', base: '#a8b4c5' },
  t_deri: { tint: 'cloth', base: '#9aa7ba' },
  t_bogazli: { tint: 'cloth', base: '#a7b2c3' },
  t_polo: { tint: 'cloth', base: '#acb9ca' },
  t_kareli: { tint: 'cloth', base: '#b4b8c4' },
  t_hirka: { tint: 'cloth', base: '#a7b2c2' },
  t_forma: { tint: 'cloth', base: '#a1b1c7' },
  t_blazer: { tint: 'cloth', base: '#9aa9bb' },
  t_trenc: { tint: 'cloth', base: '#aeb6c1' },
  t_mont: { tint: 'cloth', base: '#a4b0c0' },
  t_suveter: { tint: 'cloth', base: '#a3adbc' },
  t_esofman: { tint: 'cloth', base: '#a0b0c2' },
  t_cizgili: { tint: 'cloth', base: '#bdc5cf' },
  t_fermuarli: { tint: 'cloth', base: '#a7b4c4' },
  e_notr: {},
  e_nazik: {},
  e_kadin: {},
  e_erkek: {},
  e_goz: {},
  e_mutlu: {},
  e_badem: {},
  e_iri: {},
  e_cekik: {},
  e_dusuk: {},
  e_eyeliner: {},
  e_gurkas: {},
  e_yesil: {},
  e_mavi: {},
  m_gulus: {},
  m_dolgun: {},
  m_duz: {},
  m_disli: {},
  m_carpik: {},
  m_kahkaha: {},
  m_dil: {},
  n_dugme: { tint: 'skin', base: '#fce2c4' },
  n_uzun: { tint: 'skin', base: '#fce2c4' },
  n_kalkik: { tint: 'skin', base: '#fce2c4' },
  f_saskin: {},
  f_utangac: {},
  f_kiskanc: {},
  f_huzurlu: {},
  f_gururlu: {},
  f_endiseli: {},
  f_sikildim: {},
  f_minnettar: {},
  k_bere: { tint: 'cloth', base: '#a4aebf' },
  k_kasket: { tint: 'cloth', base: '#b1b9c8' },
  k_fotr: { tint: 'cloth', base: '#9fa8bb' },
  k_kova: { tint: 'cloth', base: '#afb7c8' },
  k_bandana: { tint: 'cloth', base: '#a9b3c4' },
  k_cicek: {},
  a_kulaklik: {},
  a_kupe: {},
  t_oversize: { tint: 'cloth', base: '#a8b5c5' },
  t_keten: { tint: 'cloth', base: '#bcc2cd' },
  t_yazlik: { tint: 'cloth', base: '#aab6c6' },
  t_ringer: { tint: 'cloth', base: '#a9b6c7' },
  t_elbise: { tint: 'cloth', base: '#b8c1cd' },
  t_acikgomlek: { tint: 'cloth', base: '#a0aec1' },
  t_henley: { tint: 'cloth', base: '#adb9c9' },
  t_cizgiligomlek: { tint: 'cloth', base: '#c2c8d0' },
  t_fermuarpolo: { tint: 'cloth', base: '#a8b3c3' },
  t_batik: { tint: 'cloth', base: '#a5b7cf' },
  t_orgu: { tint: 'cloth', base: '#acb4c1' },
  t_firfir: { tint: 'cloth', base: '#b1becd' },
  t_ustgomlek: { tint: 'cloth', base: '#a6b4c6' },
  t_reglan: { tint: 'cloth', base: '#718bae' },
  t_hakim: { tint: 'cloth', base: '#bac2cf' },
  t_cepli: { tint: 'cloth', base: '#9eafc6' },
  // iris maskeleri (göz rengi): scratchpad/av/iris.py
  e_badem_i: { tint: 'eye', base: '#6b4a34' },
  e_cekik_i: { tint: 'eye', base: '#6b4a34' },
  e_dusuk_i: { tint: 'eye', base: '#6b4a34' },
  e_erkek_i: { tint: 'eye', base: '#6b4a34' },
  e_eyeliner_i: { tint: 'eye', base: '#6b4a34' },
  e_goz_i: { tint: 'eye', base: '#6b4a34' },
  e_gurkas_i: { tint: 'eye', base: '#6b4a34' },
  e_iri_i: { tint: 'eye', base: '#6b4a34' },
  e_kadin_i: { tint: 'eye', base: '#6b4a34' },
  e_mavi_i: { tint: 'eye', base: '#6b4a34' },
  e_nazik_i: { tint: 'eye', base: '#6b4a34' },
  e_notr_i: { tint: 'eye', base: '#6b4a34' },
  e_yesil_i: { tint: 'eye', base: '#6b4a34' },
  f_ac_i: { tint: 'eye', base: '#6b4a34' },
  f_endiseli_i: { tint: 'eye', base: '#6b4a34' },
  f_erkek_i: { tint: 'eye', base: '#6b4a34' },
  f_goz_i: { tint: 'eye', base: '#6b4a34' },
  f_kadin_i: { tint: 'eye', base: '#6b4a34' },
  f_kiskanc_i: { tint: 'eye', base: '#6b4a34' },
  f_minnettar_i: { tint: 'eye', base: '#6b4a34' },
  f_nazik_i: { tint: 'eye', base: '#6b4a34' },
  f_notr_i: { tint: 'eye', base: '#6b4a34' },
  f_saskin_i: { tint: 'eye', base: '#6b4a34' },
  f_sikildim_i: { tint: 'eye', base: '#6b4a34' },
  f_sinirli_i: { tint: 'eye', base: '#6b4a34' },
  f_utangac_i: { tint: 'eye', base: '#6b4a34' },
  f_uzgun_i: { tint: 'eye', base: '#6b4a34' },
  f_yorgun_i: { tint: 'eye', base: '#6b4a34' },
};
