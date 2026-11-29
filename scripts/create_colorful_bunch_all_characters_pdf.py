import json, math, os, subprocess
from pathlib import Path
from reportlab.pdfgen import canvas
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.pagesizes import landscape, A4
from reportlab.lib.colors import HexColor
ROOT=Path(__file__).resolve().parents[1]
DATA=json.loads(subprocess.check_output(['node','-e',"const s=require('./colorful-bunch-violin-score'),t=require('./dance-reference-data').tracks.find(t=>t.id==='reference-colorful-bunch');process.stdout.write(JSON.stringify({...s.build(t),names:s.names}));"],cwd=ROOT,text=True,encoding='utf-8'))
OUT=ROOT/'output/pdf/colorful-bunch-all-characters-violin-score.pdf'
pdfmetrics.registerFont(TTFont('Chinese',r'C:\Windows\Fonts\simhei.ttf'))
pdfmetrics.registerFont(TTFont('Music',r'C:\Windows\Fonts\seguisym.ttf'))
W,H=landscape(A4); LEFT=108; RIGHT=W-36; GAP=7; BAR=(RIGHT-LEFT)/2
INK=HexColor('#202631'); MUTED=HexColor('#5d6774')
def text(c,s,x,y,size=8,color=INK):
 c.setFillColor(color);c.setFont('Chinese',size);c.drawString(x,y,s)
def clock(t):return f'{int(t)//60}:{int(t)%60:02d}'
def xpos(t,system):
 b=(t-system['from'])/DATA['barSeconds'];i=min(1,max(0,int(b+1e-7)));return LEFT+i*BAR+11+(b-i)*(BAR-22)
def bank(c,system,entry,top):
 color=HexColor('#315dbc') if entry['side']=='player' else INK
 text(c,'声部 II' if entry['side']=='player' else '声部 I',25,top-5,8)
 for i,name in enumerate(entry['characters']):text(c,DATA['names'].get(name,name),25,top-19-i*10,7.5)
 c.setLineWidth(.55);c.setStrokeColor(INK)
 for i in range(5):c.line(LEFT,top-i*GAP,RIGHT,top-i*GAP)
 c.setFont('Music',37);c.setFillColor(INK);c.drawCentredString(88,top-35,'𝄞')
 for b in range(3):c.line(LEFT+b*BAR,top,LEFT+b*BAR,top-4*GAP)
 for b in range(2):
  lo=system['from']+b*DATA['barSeconds'];hi=lo+DATA['barSeconds']
  if not any(lo-.000001<=n['time']<hi-.000001 for n in entry['notes']):
   c.setFillColor(INK);c.rect(LEFT+(b+.5)*BAR-4,top-GAP-3,8,3,fill=1,stroke=0)
 for i,n in enumerate(entry['notes']):
  x=xpos(n['time'],system);y=top-4*GAP+n['lane']*GAP;hold=n.get('hold',0)
  following=next((m['time'] for m in entry['notes'][i+1:] if m['sourceSide']==n['sourceSide']),n['time']+DATA['beat']/2)
  duration=hold/DATA['beat'] if hold>0 else min(.5,max(.125,(following-n['time'])/DATA['beat']))
  down=n['sourceSide']=='gf';c.setFillColor(color);c.setStrokeColor(color);c.setLineWidth(.65)
  c.ellipse(x-3.1,y-2.1,x+3.1,y+2.1,fill=0 if duration>=2 else 1,stroke=1)
  if duration<4:
   sx=x-2.6 if down else x+2.6;sy=y-24 if down else y+24;c.line(sx,y,sx,sy)
   flags=0 if duration>=.99 else min(3,max(1,round(math.log2(1/max(duration,.125)))))
   for flag in range(flags):
    fy=sy+flag*5 if down else sy-flag*5;p=c.beginPath();p.moveTo(sx,fy);p.curveTo(sx+6,fy+2 if down else fy-2,sx+7,fy+6 if down else fy-6,sx+4,fy+10 if down else fy-10);c.drawPath(p)
  if hold>.02:
   stop=min(RIGHT-3,xpos(min(n['time']+hold,system['to']-.00001),system));stop=max(x+7,stop)
   p=c.beginPath();p.moveTo(x+4,y+4);p.curveTo(x+(stop-x)*.33,y+11,x+(stop-x)*.66,y+11,stop,y+4);c.drawPath(p)
PAGES=[];page=[];used=0
for system in DATA['systems']:
 size=26+62*max(1,len(system['banks']))
 if used+size>H-108 and page:PAGES.append(page);page=[];used=0
 page.append(system);used+=size
if page:PAGES.append(page)
OUT.parent.mkdir(parents=True,exist_ok=True)
c=canvas.Canvas(str(OUT),pagesize=(W,H),pageCompression=1)
c.setTitle('Colorful Bunch - 完整角色小提琴原谱对照')
c.setSubject('Original chart timing and existing E4/G4/B4/D5 lane mapping; all 1815 source notes, no thinning.')
for number,systems in enumerate(PAGES,1):
 text(c,'Colorful Bunch · 完整角色小提琴谱',28,H-28,17)
 text(c,'原曲 4:22  |  133 BPM  |  4/4  |  所有演奏角色  |  同时演奏按上下两行对齐，独奏只画有音符的声部',28,H-45,8,MUTED)
 text(c,'沿用原谱四音位：← E4、↓ G4、↑ B4、→ D5。这是箭头节奏转写练习谱，非原调音高听写；长音保留延续线。',28,H-59,7,MUTED)
 c.setStrokeColor(HexColor('#c7cdd4'));c.line(28,H-67,W-28,H-67)
 y=H-84
 for s in systems:
  text(c,f"第 {s['index']*2+1}-{s['index']*2+2} 小节    {clock(s['from'])} - {clock(s['to'])}",LEFT,y,7.5,MUTED)
  if len(s['banks'])==2:
   c.setStrokeColor(INK);c.setLineWidth(1.1);c.line(LEFT-7,y-22,LEFT-7,y-22-62-28);c.line(LEFT-7,y-22,LEFT-2,y-22);c.line(LEFT-7,y-22-62-28,LEFT-2,y-22-62-28)
  for k,entry in enumerate(s['banks']):bank(c,s,entry,y-22-k*62)
  if not s['banks']:text(c,'原曲停顿',LEFT,y-30,9,MUTED)
  y-=26+62*max(1,len(s['banks']))
 text(c,f"原始音符 1815 个，未抽样删减 · 上下声部按原曲时间对齐 · 第 {number} / {len(PAGES)} 页",28,15,7,MUTED)
 c.showPage()
c.save()
# Preserve the supplementary-plane treble clef's Unicode mapping as UTF-16.
from pypdf import PdfReader, PdfWriter
from pypdf.generic import NameObject, DecodedStreamObject
reader=PdfReader(str(OUT));writer=PdfWriter();writer.clone_document_from_reader(reader)
for page in writer.pages:
 for value in page['/Resources'].get('/Font',{}).values():
  font=value.get_object();mapping=font.get('/ToUnicode')
  if mapping:
   raw=mapping.get_object().get_data()
   if b'<1D11E>' in raw:
    fixed=DecodedStreamObject();fixed.set_data(raw.replace(b'<1D11E>',b'<D834DD1E>'));font[NameObject('/ToUnicode')]=writer._add_object(fixed)
fixed_path=OUT.with_suffix('.fixed.pdf')
with fixed_path.open('wb') as stream:writer.write(stream)
os.replace(fixed_path,OUT)
print(json.dumps({'file':str(OUT),'pages':len(PAGES),'notes':DATA['noteCount']},ensure_ascii=False))
