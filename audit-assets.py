from pathlib import Path
import cv2,json,shutil
from PIL import Image,ImageDraw
root=Path(__file__).parent.parent
media=root/'site/public/media'; audit=root/'site/audit'
records=[]
for f in root.glob('*.mp4'):
    # Labels are spatially reversed in all four supplied rabbit videos.
    name='pricing' if f.stem=='Pricing' else ('quiz' if 'الأسئلة' in f.name else 'results')+('-ar' if 'English' in f.name else '-en')
    shutil.copy2(f,media/(name+'.mp4'))
for f in media.glob('*.mp4'):
    cap=cv2.VideoCapture(str(f)); fps=cap.get(cv2.CAP_PROP_FPS); n=cap.get(cv2.CAP_PROP_FRAME_COUNT); w=cap.get(cv2.CAP_PROP_FRAME_WIDTH); h=cap.get(cv2.CAP_PROP_FRAME_HEIGHT)
    records.append({'runtime':f.name,'source':next((x.name for x in root.glob('*.mp4') if x.stat().st_size==f.stat().st_size),f.stem+' URL in Master Prompt'),'width':w,'height':h,'fps':fps,'duration':n/fps,'format':'MP4 / H.264'})
    sheet=Image.new('RGB',(1200,250),'#181818'); d=ImageDraw.Draw(sheet)
    for j,ratio in enumerate([0,.5,.97]):
        cap.set(cv2.CAP_PROP_POS_FRAMES,int((n-1)*ratio)); ok,frame=cap.read()
        if ok:
            im=Image.fromarray(cv2.cvtColor(frame,cv2.COLOR_BGR2RGB)); thumb=im.copy(); thumb.thumbnail((400,225)); sheet.paste(thumb,(j*400,25)); d.text((j*400+8,5),f'{ratio*n/fps:.2f}s',fill='white')
            if (f.stem in ['home','about','pricing'] and j==1) or (f.stem not in ['home','about','pricing'] and j==2): im.save(media/(f.stem+'.jpg'),quality=90)
    sheet.save(audit/(f.stem+'-contact.jpg')); cap.release()
(audit/'metadata.json').write_text(json.dumps(records,ensure_ascii=False,indent=2),encoding='utf8')
overview=Image.new('RGB',(1200,250*len(records)))
for i,r in enumerate(records): overview.paste(Image.open(audit/(Path(r['runtime']).stem+'-contact.jpg')),(0,i*250))
overview.save(audit/'all-contact.jpg')
print('Audited',len(records),'videos')
