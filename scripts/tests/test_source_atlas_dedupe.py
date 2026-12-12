import importlib.util,pathlib,unittest
from PIL import Image
path=pathlib.Path(__file__).resolve().parents[1]/'pack-source-runtime-atlases.py'
spec=importlib.util.spec_from_file_location('source_pack',path);module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module)
class SourceAtlasTests(unittest.TestCase):
 def test_identical_raster_cells_share_storage_without_changing_motion_timing(self):
  im=Image.new('RGBA',(6,2));im.paste((255,0,0,255),(0,0,2,2));im.paste((0,255,0,255),(2,0,4,2));im.paste((255,0,0,255),(4,0,6,2))
  anim={'idle':{'frames':[0,1,2,1],'fps':24,'loop':True}}
  out,mapped,indices=module.deduplicate_atlas(im,anim,[2,2],3)
  self.assertEqual(indices,{0:0,1:1,2:0});self.assertEqual(mapped['idle']['frames'],[0,1,0,1]);self.assertEqual(mapped['idle']['fps'],24);self.assertTrue(mapped['idle']['loop']);self.assertEqual(anim['idle']['frames'],[0,1,2,1])
  for before,after in zip(anim['idle']['frames'],mapped['idle']['frames']):self.assertEqual(im.crop((before*2,0,before*2+2,2)).tobytes(),out.crop((after*2,0,after*2+2,2)).tobytes())
if __name__=='__main__':unittest.main()
