"""Menyuntik animasi bawaan PowerPoint ke deck pptxgenjs. python gerak.py masuk.pptx gerak.json keluar.pptx
gerak.json: {nomorSlide: {auto: bool, klik: [[{n: objectName, e: masuk|keluar|jalur, g: fade|zoom|muncul|naik, d: tunda ms, t: durasi ms, p: [x0,y0,x1,y1]}]]}}"""
import sys, json, re, zipfile
from lxml import etree
P = 'http://schemas.openxmlformats.org/presentationml/2006/main'
src, spec, out = sys.argv[1:4]; spec = json.load(open(spec))
TGT = '<p:cBhvr{add}><p:cTn id="{id}" dur="{dur}"{fill}{x}/><p:tgtEl><p:spTgt spid="{sp}"/></p:tgtEl>{attr}</p:cBhvr>'
def timing(root, s):
    ids, pic = {}, set()
    for el in root.iter('{%s}cNvPr' % P):
        ids[el.get('name')] = el.get('id')
        if el.getparent().tag.endswith('nvPicPr'): pic.add(el.get('id'))
    c = [2]; grp = {}; bld = []
    def nid(): c[0] += 1; return c[0]
    def efek(f, jenis):
        sp = ids[f['n']]; d, t, e, g = f.get('d', 0), f.get('t', 400), f['e'], f.get('g', 'fade'); ga = ''
        if sp not in pic:
            k = grp.get(sp, 0); grp[sp] = k + 1; ga = ' grpId="%d"' % k; bld.append('<p:bldP spid="%s" grpId="%d" animBg="1"/>' % (sp, k))
        cls = {'masuk': 'entr', 'keluar': 'exit', 'jalur': 'path'}[e]
        pid, sub = {'fade': (10, 0), 'zoom': (53, 16), 'muncul': (1, 0), 'naik': (42, 0)}[g] if e != 'jalur' else (0, 0)
        top = nid(); B = []
        vis = lambda v, dl: '<p:set><p:cBhvr><p:cTn id="%d" dur="1" fill="hold"><p:stCondLst><p:cond delay="%d"/></p:stCondLst></p:cTn><p:tgtEl><p:spTgt spid="%s"/></p:tgtEl><p:attrNameLst><p:attrName>style.visibility</p:attrName></p:attrNameLst></p:cBhvr><p:to><p:strVal val="%s"/></p:to></p:set>' % (nid(), dl, sp, v)
        num = lambda a, x, y: '<p:anim calcmode="lin" valueType="num"><p:cBhvr additive="base"><p:cTn id="%d" dur="%d" fill="hold"/><p:tgtEl><p:spTgt spid="%s"/></p:tgtEl><p:attrNameLst><p:attrName>%s</p:attrName></p:attrNameLst></p:cBhvr><p:tavLst><p:tav tm="0"><p:val>%s</p:val></p:tav><p:tav tm="100000"><p:val>%s</p:val></p:tav></p:tavLst></p:anim>' % (nid(), t, sp, a, x, y)
        fade = lambda tr: '<p:animEffect transition="%s" filter="fade"><p:cBhvr><p:cTn id="%d" dur="%d"/><p:tgtEl><p:spTgt spid="%s"/></p:tgtEl></p:cBhvr></p:animEffect>' % (tr, nid(), t, sp)
        if e == 'masuk':
            B.append(vis('visible', 0))
            if g == 'zoom': B += [num('ppt_w', '<p:fltVal val="0"/>', '<p:strVal val="#ppt_w"/>'), num('ppt_h', '<p:fltVal val="0"/>', '<p:strVal val="#ppt_h"/>')]
            if g != 'muncul': B.append(fade('in'))
            if g == 'naik': B += [num('ppt_x', '<p:strVal val="#ppt_x"/>', '<p:strVal val="#ppt_x"/>'), num('ppt_y', '<p:strVal val="#ppt_y+.06"/>', '<p:strVal val="#ppt_y"/>')]
        elif e == 'keluar': B += [fade('out'), vis('hidden', max(0, t - 1))]
        else:
            x0, y0, x1, y1 = f['p']
            B.append('<p:animMotion origin="layout" path="M %.5f %.5f L %.5f %.5f E" pathEditMode="relative" ptsTypes="AA"><p:cBhvr><p:cTn id="%d" dur="%d" fill="hold"/><p:tgtEl><p:spTgt spid="%s"/></p:tgtEl><p:attrNameLst><p:attrName>ppt_x</p:attrName><p:attrName>ppt_y</p:attrName></p:attrNameLst></p:cBhvr></p:animMotion>' % (x0, y0, x1, y1, nid(), max(1, t), sp))
        ease = ' accel="40000" decel="40000"' if e == 'jalur' else ''
        return '<p:par><p:cTn id="%d" presetID="%d" presetClass="%s" presetSubtype="%d"%s fill="hold"%s nodeType="%s"><p:stCondLst><p:cond delay="%d"/></p:stCondLst><p:childTnLst>%s</p:childTnLst></p:cTn></p:par>' % (top, pid, cls, sub, ease, ga, jenis, d, ''.join(B))
    luar = []
    for i, k in enumerate(s['klik']):
        a, b = nid(), nid(); oto = s.get('auto') and i == 0
        isi = ''.join(efek(f, ('afterEffect' if oto else 'clickEffect') if j == 0 else 'withEffect') for j, f in enumerate(k))
        mulai = '<p:cond delay="indefinite"/>' + ('<p:cond evt="onBegin" delay="0"><p:tn val="2"/></p:cond>' if oto else '')
        luar.append('<p:par><p:cTn id="%d" fill="hold"><p:stCondLst>%s</p:stCondLst><p:childTnLst><p:par><p:cTn id="%d" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst>%s</p:childTnLst></p:cTn></p:par></p:childTnLst></p:cTn></p:par>' % (a, mulai, b, isi))
    return '<p:timing xmlns:p="%s"><p:tnLst><p:par><p:cTn id="1" dur="indefinite" restart="never" nodeType="tmRoot"><p:childTnLst><p:seq concurrent="1" nextAc="seek"><p:cTn id="2" dur="indefinite" nodeType="mainSeq"><p:childTnLst>%s</p:childTnLst></p:cTn><p:prevCondLst><p:cond evt="onPrev" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:prevCondLst><p:nextCondLst><p:cond evt="onNext" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:nextCondLst></p:seq></p:childTnLst></p:cTn></p:par></p:tnLst>%s</p:timing>' % (P, ''.join(luar), '<p:bldLst>%s</p:bldLst>' % ''.join(bld) if bld else '')
zi, zo = zipfile.ZipFile(src), zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED)
for it in zi.infolist():
    b = zi.read(it); m = re.fullmatch(r'ppt/slides/slide(\d+)\.xml', it.filename)
    if m:
        r = etree.fromstring(b); r.append(etree.fromstring('<p:transition xmlns:p="%s" spd="med"><p:fade/></p:transition>' % P))
        if m[1] in spec: r.append(etree.fromstring(timing(r, spec[m[1]])))
        b = etree.tostring(r, xml_declaration=True, encoding='UTF-8', standalone=True)
    zo.writestr(it, b)
zo.close()
