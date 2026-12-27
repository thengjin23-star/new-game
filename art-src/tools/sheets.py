SHEETS={
 'people1':((5,2),'lin_chen shen_qingge song_he villager sun_zg su_qingyao hu_sanniang qian_banxian zhao_hu ye_guhan'),
 'people2':((5,2),'yan_bo a_luo a_shan han_san lao_qin kang_tuotou yue_niang song_fuzi liao_kong huo_bao'),
 'people3':((5,2),'a_lan bing_sou han_yi gu_yuan xiao_qi shangguan_jin ge_yunheng xie_xuanlang wei_changgeng deng_sou'),
 'people4':((5,2),'chao_niang a_lian shigu yan_jiu bu_qiao yun_niang wang_er a_tu xuanwei haishi'),
 'hero':((6,2),'hero_m0 hero_m1 hero_m2 hero_m3 hero_m4 hero_m5 hero_f0 hero_f1 hero_f2 hero_f3 hero_f4 hero_f5'),
 'folk1':((6,2),'one_eyed bearded foe masked tianjiao performer watchman sly pirate vulture vulture_bare xuesha'),
 'folk2':((6,2),'zhao_uncle man sanxiu sanxiu2 old_sanxiu hermit one_eared sword_woman disciple disciple2 disciple_f sect_elder'),
 'folk3':((6,2),'zhou_yan star_guard star_officer guard imperial_guard retainer xie_ancestor clerk steward keeper hostess merchant'),
}
def cells():
    for f,((C,R),names) in SHEETS.items():
        for i,n in enumerate(names.split()): yield n,f,C,R,i
