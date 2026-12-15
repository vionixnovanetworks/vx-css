#!/usr/bin/env python3
"""Build vx font bundle: Latin-subset .woff files + css + licence notices.
usage: make-fonts.py OUTDIR"""
import sys, os, shutil, json
from fontTools.ttLib import TTFont
from fontTools import subset
from fontTools.varLib import instancer

OUT = sys.argv[1]
G = '/usr/share/fonts/truetype/google-fonts/ofl/'
UNI = list(range(0x20,0x7f))+list(range(0xa0,0x250))+list(range(0x1e00,0x1f00))+list(range(0x2010,0x2028))+list(range(0x2030,0x2040))+[0x20ac,0x20a8,0x2122,0x2212,0x2190,0x2192,0x2191,0x2193,0x2022,0x2026,0x00d7,0x2215]
# (key, display, category, dir, [(weight, file, pin)], variable?)
FAM = [
 ('inter','Inter','sans','/usr/share/fonts/opentype/inter/',[(400,'Inter-Regular.otf'),(500,'Inter-Medium.otf'),(600,'Inter-SemiBold.otf'),(700,'Inter-Bold.otf')],None),
 ('roboto','Roboto','sans',G+'roboto/',[('100 900','Roboto[wdth,wght].ttf')],{'wdth':100}),
 ('open-sans','Open Sans','sans',G+'opensans/',[('300 800','OpenSans[wdth,wght].ttf')],{'wdth':100}),
 ('montserrat','Montserrat','sans',G+'montserrat/',[('100 900','Montserrat[wght].ttf')],None),
 ('poppins','Poppins','sans','/usr/share/fonts/truetype/google-fonts/',[(300,'Poppins-Light.ttf'),(400,'Poppins-Regular.ttf'),(500,'Poppins-Medium.ttf'),(700,'Poppins-Bold.ttf')],None),
 ('dm-sans','DM Sans','sans',G+'dmsans/',[('100 1000','DMSans[opsz,wght].ttf')],{'opsz':14}),
 ('fira-sans','Fira Sans','sans',G+'firasans/',[(300,'FiraSans-Light.ttf'),(400,'FiraSans-Regular.ttf'),(500,'FiraSans-Medium.ttf'),(700,'FiraSans-Bold.ttf')],None),
 ('bitter','Bitter','serif',G+'bitter/',[('100 900','Bitter[wght].ttf')],None),
 ('crimson','Crimson Text','serif',G+'crimsontext/',[(400,'CrimsonText-Regular.ttf'),(600,'CrimsonText-SemiBold.ttf'),(700,'CrimsonText-Bold.ttf')],None),
 ('gelasio','Gelasio','serif',G+'gelasio/',[('400 700','Gelasio[wght].ttf')],None),
 ('cardo','Cardo','serif',G+'cardo/',[(400,'Cardo-Regular.ttf'),(700,'Cardo-Bold.ttf')],None),
 ('anonymous-pro','Anonymous Pro','mono',G+'anonymouspro/',[(400,'AnonymousPro-Regular.ttf'),(700,'AnonymousPro-Bold.ttf')],None),
 ('anton','Anton','display',G+'anton/',[(400,'Anton-Regular.ttf')],None),
 ('archivo-black','Archivo Black','display',G+'archivoblack/',[(400,'ArchivoBlack-Regular.ttf')],None),
]
FALL = {'sans':'ui-sans-serif,system-ui,-apple-system,"Segoe UI",Arial,sans-serif','serif':'ui-serif,Georgia,Cambria,"Times New Roman",serif','mono':'ui-monospace,SFMono-Regular,Menlo,Consolas,monospace','display':'Impact,"Arial Narrow Bold",system-ui,sans-serif'}
shutil.rmtree(OUT, ignore_errors=True)
for d in ('files','css','licenses'): os.makedirs(os.path.join(OUT,d))
allcss=[]; meta=[]; total=0
for key,name,cat,dr,faces,pin in FAM:
    css=[]; sizes=0
    for w,fn in faces:
        f=TTFont(dr+fn)
        if pin:
            import io; f=instancer.instantiateVariableFont(f,pin); b=io.BytesIO(); f.save(b); b.seek(0); f=TTFont(b)
        opts=subset.Options(); opts.layout_features=['kern','liga','calt','ccmp','locl','mark','mkmk','tnum','lnum','onum','case','ss01','frac','zero']
        opts.flavor='woff'; opts.name_IDs=[0,1,2,3,4,5,6,13,14]; opts.notdef_outline=True; opts.hinting=False; opts.desubroutinize=True
        s=subset.Subsetter(opts); s.populate(unicodes=UNI); s.subset(f)
        f.flavor='woff'
        suffix=str(w).replace(' ','-')
        out=f'{key}-{suffix}.woff'
        f.save(os.path.join(OUT,'files',out)); sz=os.path.getsize(os.path.join(OUT,'files',out)); sizes+=sz
        css.append('@font-face{font-family:"%s";font-style:normal;font-weight:%s;font-display:swap;src:url("../files/%s") format("woff")}'%(name,w,out))
    # licence notice
    t=TTFont(dr+faces[0][1],lazy=True); n=t['name']
    copy=(n.getDebugName(0) or '').strip()
    open(os.path.join(OUT,'licenses',key+'.txt'),'w').write(f'{name}\n{copy}\nLicensed under the SIL Open Font License 1.1 (see OFL.txt in this folder).\n')
    open(os.path.join(OUT,'css',key+'.css'),'w').write('\n'.join(css)+'\n')
    allcss+=css; total+=sizes
    meta.append({'key':key,'name':name,'category':cat,'weights':[str(w) for w,_ in faces],'kb':round(sizes/1024),'stack':'"%s",%s'%(name,FALL[cat])})
    print(f'{name:14s} {sizes//1024:5d} KB')
open(os.path.join(OUT,'fonts.css'),'w').write('/* vx-css bundled fonts (all OFL). Browsers only download the families you use. */\n'+'\n'.join(allcss).replace('../files/','files/')+'\n')
shutil.copy(G+'opensans/OFL.txt',os.path.join(OUT,'licenses','OFL.txt'))
json.dump(meta,open(os.path.join(OUT,'fonts.json'),'w'),indent=1)
print('total',total//1024,'KB')
