import sys,io,re,json,base64
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'tmp/notation-python'))
from fontTools.ttLib import TTFont as Font
from svglib.svglib import svg2rlg
from reportlab.graphics import renderPDF
from reportlab.pdfgen import canvas
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.pagesizes import A4,landscape
from xml.etree import ElementTree as ET
ET.register_namespace('','http://www.w3.org/2000/svg')
ET.register_namespace('xlink','http://www.w3.org/1999/xlink')
raw=(ROOT/'assets/violin-score-easy/page-1.svg').read_text(encoding='utf-8')
font=Font(io.BytesIO(base64.b64decode(re.search(r'base64,([^)]*)\)',raw,re.S).group(1))))
font.flavor=None
fontpath=ROOT/'tmp/notation/bravura.ttf';fontpath.parent.mkdir(parents=True,exist_ok=True);font.save(fontpath)
pdfmetrics.registerFont(TTFont('Chinese',r'C:\Windows\Fonts\simhei.ttf'))
pdfmetrics.registerFont(TTFont('Bravura',str(fontpath)))
W,H=A4
OUT=ROOT/'output/pdf/colorful-bunch-violin-easy-a4.pdf'
c=canvas.Canvas(str(OUT),pagesize=(W,H));c.setTitle('Colorful Bunch - Violin rhythm study')
manifest=json.loads((ROOT/'assets/violin-score-easy/manifest.json').read_text())
def text(s,x,y,size=9):
 c.setFont('Chinese',size);c.drawString(x,y,s)
def fixfonts(g):
 for x in getattr(g,'contents',[]):
  if hasattr(x,'text'):x.fontName='Bravura' if any(0xE000<=ord(t)<=0xF8FF for t in x.text) else 'Chinese'
  fixfonts(x)
def drawsvg(file,top,bottom):
 tree=ET.fromstring(file.read_text(encoding='utf-8'))
 for parent in tree.iter():
  for child in list(parent):
   if child.get('class')=='tempo':parent.remove(child)
 drawing=svg2rlg(io.BytesIO(ET.tostring(tree)));fixfonts(drawing)
 scale=min((W-72)/drawing.width,(top-bottom)/drawing.height)
 drawing.scale(scale,scale);renderPDF.draw(drawing,c,(W-drawing.width*scale)/2,top-drawing.height*scale)
for page in range(1,manifest['pages']+1):
 text('Colorful Bunch · 分级版小提琴谱',36,H-28,14)
 text('左侧对手保留原节奏；右侧我方简化为单音，以四分、八分音符为主。',36,H-46,9)
 text('两边有音才合奏，休止不演奏。音位 E4 / G4 / B4 / D5，非原调音高听写。',36,H-61,8)
 c.setFont('Bravura',13);c.drawString(W-105,H-29,'\ueca5');text('= 133',W-90,H-27,10)
 drawsvg(ROOT/f'assets/violin-score-easy/page-{page}.svg',H-74,38)
 text(f'A4 竖向 · 4/4 · 简化节奏 · 第 {page} / {manifest["pages"]} 页',36,24,8);c.showPage()
c.save();print(OUT)
