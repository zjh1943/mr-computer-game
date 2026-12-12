"""Verify source registration and the generated original Sprunkin data pack."""
import collections, importlib.util, json, pathlib, tempfile, unittest
from PIL import Image

ROOT=pathlib.Path(__file__).resolve().parents[2]
spec=importlib.util.spec_from_file_location('original',ROOT/'scripts/import-sprunkin-original.py')
original=importlib.util.module_from_spec(spec);spec.loader.exec_module(original)

class OriginalSprunkin(unittest.TestCase):
    def test_animation_offsets_change_shared_registration(self):
        with tempfile.TemporaryDirectory() as temp:
            path=pathlib.Path(temp);im=Image.new('RGBA',(10,10));im.paste((255,0,0,255),(2,3,4,5));im.save(path/'sample.png')
            (path/'sample.xml').write_text('<TextureAtlas><SubTexture name="pose0000" x="0" y="0" width="10" height="10" frameX="-4" frameY="-5" frameWidth="14" frameHeight="15"/></TextureAtlas>')
            previous=(original.IMAGES,original.OUT);original.IMAGES=original.OUT=path
            try:
                data=original.pack('sample',{'image':'sample','animations':[{'anim':'idle','name':'pose','fps':24,'offsets':[0,0]},{'anim':'singLEFT','name':'pose','fps':24,'offsets':[3,1]}]})
            finally:original.IMAGES,original.OUT=previous
            self.assertNotEqual(data['animations']['idle']['frames'],data['animations']['singLEFT']['frames'])
            a,b=data['registration']['frames'];scale=data['registration']['scale']
            self.assertAlmostEqual(a['cellDraw'][0]-b['cellDraw'][0],3*scale,delta=1)
            self.assertAlmostEqual(a['cellDraw'][1]-b['cellDraw'][1],scale,delta=1)

    def test_full_source_chart_and_animation_sequences(self):
        path=ROOT/'assets/dance-video/original-sprunkin';data=json.loads((path/'metadata.json').read_text(encoding='utf8'))
        notes=data['track']['notes'];self.assertEqual(len(notes),938)
        self.assertEqual(collections.Counter(n['side'] for n in notes),{'dad':495,'player':443})
        self.assertEqual(collections.Counter(n['type'] for n in notes),{'':817,'Alt Animation':119,'Hey!':2})
        self.assertEqual(notes[0]['time'],3.8);self.assertEqual(data['track']['sourceStart'],0)
        for key,conf in data['characters'].items():
            with Image.open(ROOT/conf['image'][2:]) as image:self.assertLessEqual(max(image.size),16384)
            for name,anim in conf['animations'].items():
                self.assertEqual(len(anim['frames']),anim['sourceFrameCount'],(key,name))
                self.assertEqual(anim['fps'],24)
                self.assertTrue(all(0<=i<len(conf['registration']['frames']) for i in anim['frames']))
        self.assertTrue(data['characters']['sprunkin-wenda-dark']['registration']['offsetsBaked'])
        for direction in ['LEFT','DOWN','UP','RIGHT']:
            self.assertIn('sing'+direction+'-alt',data['characters']['sprunkin-wenda-dark']['animations'])

if __name__=='__main__':unittest.main()
