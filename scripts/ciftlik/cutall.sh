set -e
python3 cut.py sheets/b1.png keciagili,kovan,mandira,atolye,konserve,asci,degirmen,firin
python3 cut.py sheets/c1.png havuc,domates,misir,gul,cilek,aycicegi,kabak,pamuk crop
python3 cut.py sheets/c2.png patates,sogan,kavun,karpuz,sekerkamisi,yulaf,kahve,nane crop
python3 cut.py sheets/c3.png 'lale!,lavanta!,vanilya!,sprout!,young!,hay,planter,sepet'
python3 cut.py sheets/t1.png elma,kiraz,armut,zeytin,avokado,kakao,limon,hcevizi
python3 cut.py sheets/t2.png findik,y_cali,y_hus,y_kaya,y_kutuk,y_mese,sus_cam,sus_sogut
python3 cut.py sheets/an.png tavuk,koyun,inek,keci,ari,dog,agil,inekahiri
python3 cut.py sheets/w2.png yag,meyvesuyu,tatli,cikolataci,cicekci,sekerci,dondurmaci,kahveci
python3 cut.py sheet1.png 'house,soil_raw,-,dirt_raw,cobble_raw,barn,kumes,tree'
python3 cut.py sheets/d1.png sera,bench,well,fountain,posta,lamba,kopru,golet
python3 cut.py sheets/d2.png salincak,cardak,pazar,sus_gulcali,sus_lavanta,sus_kusevi,sus_kusbanyo,sus_korkuluk
python3 cut.py sheets/d3.png sus_elarabasi,sus_kulube,sus_piknikmasa,sus_kampatesi,sus_hamak,sus_kalpcali,sus_kemer,sus_traktor
python3 cut.py sheets/d4.png sus_kalpheykel,sus_piknikortu,sus_cicekbahce,sus_iskele,cit_raw,duvar_raw,elmas,kalpaltin
python3 cut.py sheets/body.png body_f0,body_f1,body_f2,body_m0,body_m1,body_m2 x 3
python3 fix.py
