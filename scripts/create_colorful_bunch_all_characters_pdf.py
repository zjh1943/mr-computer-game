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
raw=(ROOT/'assets/violin-score/page-1.svg').read_text(encoding='utf-8')
font=Font(io.BytesIO(base64.b64decode(re.search(r'base64,([^)]*)\)',raw,re.S).group(1))))
font.flavor=None
fontpath=ROOT/'tmp/notation/bravura.ttf';fontpath.parent.mkdir(parents=True,exist_ok=True);font.save(fontpath)
pdfmetrics.registerFont(TTFont('Chinese',r'C:\Windows\Fonts\simhei.ttf'))
pdfmetrics.registerFont(TTFont('Bravura',str(fontpath)))
W,H=landscape(A4)
OUT=ROOT/'output/pdf/colorful-bunch-all-characters-violin-score.pdf'
c=canvas.Canvas(str(OUT),pagesize=(W,H));c.setTitle('Colorful Bunch - Violin rhythm study')
manifest=json.loads((ROOT/'assets/violin-score/manifest.json').read_text())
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
 scale=min((W-40)/drawing.width,(top-bottom)/drawing.height)
 drawing.scale(scale,scale);renderPDF.draw(drawing,c,(W-drawing.width*scale)/2,top-drawing.height*scale)
for page in range(1,manifest['pages']+1):
 text('Colorful Bunch · 左右声部小提琴节奏练习谱',24,H-26,15)
 text('左右同时出声才合奏；另一边休止时不演奏。保留全部 19 个角色的原始箭头节奏。',24,H-44)
 text('练习音位 E4 / G4 / B4 / D5；并非原调音高听写。原调未确认，不虚构升降号。',24,H-59,8)
 c.setFont('Bravura',13);c.drawString(W-110,H-30,'\ueca5');text('= 133',W-94,H-28,10)
 drawsvg(ROOT/f'assets/violin-score/page-{page}.svg',H-66,25)
 text(f'4/4 · 原曲 4:22 · 第 {page} / {manifest["pages"]} 页',24,13,8);c.showPage()
text('标准记谱符号参考（示例，不属于原曲）',24,H-35,17)
drawsvg(ROOT/'assets/violin-score/notation-guide.svg',H-65,H-260)
for i,line in enumerate(['全音符：空心、无符干，四拍。二分音符：空心、有符干，两拍。','四分音符：实心、有符干，一拍。八分音符：实心、有符尾或连梁，半拍。','4/4：每小节四拍，以四分音符为一拍。休止符表示该声部暂时不演奏。','附点增加原时值的一半；延音线把同音高的时值相连，不重复起音；数字 3 表示三连音。','升号升半音，降号降半音，还原号取消临时变化。调号应来自原曲，不能凭外观添加。','上面的一个升号只用于展示调号写法，并不表示 Colorful Bunch 的原调。','本谱保留原箭头时点和长音，使用既有四音位映射；不能作为原曲旋律的音高定稿。']):text(line,32,H-300-i*24,11)
c.showPage();c.save();print(OUT)
