"""Crop actual source idle-frame head pixels. No drawing or generated imagery."""
import pathlib,json,shutil
from PIL import Image
R=pathlib.Path(__file__).resolve().parents[1];m=json.loads((R/'assets/dance-video/original-sprunkin/metadata.json').read_text(encoding='utf8'))
for id,a in m['characters'].items():
 if id in ['sprunkin-wenda','sprunkin-wenda-dark','sprunkin-bf','sprunkin-bf-dark']:
  source='face' if 'wenda' in id else 'sprunkibf';shutil.copyfile(R/'tmp/timeline-review/original-sprunkin'/('icon-'+source+'.png'),R/'assets/dance-video/original-sprunkin'/('icon-'+id+'.png'));continue
 im=Image.open(R/a['image'].removeprefix('./')).convert('RGBA');w,h=a['cell'];anim=a['animations'].get('idle') or next(iter(a['animations'].values()));f=anim['frames'][0];cell=im.crop((f%a['columns']*w,f//a['columns']*h,f%a['columns']*w+w,f//a['columns']*h+h));b=cell.getbbox();head=cell.crop((b[0],b[1],b[2],round(b[1]+(b[3]-b[1])*.62)));out=Image.new('RGBA',(160,160));head.thumbnail((156,156),Image.Resampling.LANCZOS);out.alpha_composite(head,((160-head.width)//2,(160-head.height)//2));out.save(R/'assets/dance-video/original-sprunkin'/('icon-'+id+'.png'),optimize=True)
