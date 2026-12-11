"""Import complete source videos within the project's offline media budget."""
import sys,json,pathlib,concurrent.futures,shutil,os,threading
sys.stdout.reconfigure(encoding='utf8')
sys.stderr.reconfigure(encoding='utf8')
ROOT=pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'tmp/yt'))
import yt_dlp
OUT=ROOT/'assets/sprunki-videos'
OUT.mkdir(parents=True,exist_ok=True)
ffmpeg=os.environ.get('FFMPEG_BINARY') or shutil.which('ffmpeg') or str(ROOT/'tmp/ffmpeg-bin/package/ffmpeg.exe')
options={'quiet':True,'no_warnings':True,'noprogress':True,'socket_timeout':18,'retries':1}
catalog_path=OUT/'catalog.json'
previous=json.loads(catalog_path.read_text(encoding='utf8')) if catalog_path.exists() else {'videos':[]}
known={v['id']:v for v in previous['videos']}
candidates=dict(known)
MAX_BYTES=512*1024*1024
results=list(known.values())
total=sum(v['bytes'] for v in results)
lock=threading.Lock()
def checkpoint():
    manifest={'version':'20261211-v2','budgetBytes':MAX_BYTES,'videos':results}
    catalog_path.write_text(json.dumps(manifest,ensure_ascii=False,indent=2),encoding='utf8')
    (ROOT/'sprunki-video-library.js').write_text('/* Complete source videos; same-origin offline files. */\n(()=>{const data='+json.dumps(manifest,ensure_ascii=False)+';if(typeof module!=="undefined")module.exports=data;else window.SprunkiVideoLibrary=data;})();\n',encoding='utf8')
if '--discover' in sys.argv:
    with yt_dlp.YoutubeDL({**options,'extract_flat':True}) as ydl:
        for query in ['Sprunki Phase 1 original gameplay mix','Sprunki Retake full mix','Sprunki Pyramixed full mix','Sprunki Mustard mix','Sprunki FNF Colorful Bunch song','Sprunki animated music video official']:
            try:
                for e in ydl.extract_info('ytsearch30:'+query,download=False).get('entries',[]):
                    title=(e or {}).get('title','').lower()
                    if e and 25<=(e.get('duration') or 0)<=420 and 'sprunk' in title and not any(w in title for w in ['bluey','minecraft','teen titans','pony','bingo','gugugaga','sinner','skittles','italian brainrot','skibidi','real life','real instruments','garageband','toy story','mario -','all incredibox mustard versions','too easy to impossible']):candidates.setdefault(e['id'],e)
            except Exception as error:print('SEARCH SKIPPED',query,str(error)[:120],flush=True)
    (ROOT/'tmp/video-expansion-candidates.json').write_text(json.dumps(list(candidates.values()),ensure_ascii=False,indent=2),encoding='utf8')
if '--fill-space' in sys.argv:
    import re
    skipped=set(re.findall(r'CAPACITY SKIP ([\w-]+)',(ROOT/'tmp/video-expansion.log').read_text(encoding='utf8')))
    entries=json.loads((ROOT/'tmp/video-expansion-candidates.json').read_text(encoding='utf8'))
    for e in sorted(entries,key=lambda v:(0 if 'fnf' in v.get('title','').lower() else 1,v.get('duration') or 999)):
        if e['id'] in skipped:candidates.setdefault(e['id'],e)
def download(e):
    global total
    ident=e['id']
    if ident in known:return
    with lock:
        if MAX_BYTES-total<1024*1024:return
    try:
        with yt_dlp.YoutubeDL({**options,'format':'bestvideo[ext=mp4][vcodec^=avc1][height<=360]+bestaudio[ext=m4a]/best[ext=mp4][height<=360]','ffmpeg_location':ffmpeg,'merge_output_format':'mp4','outtmpl':str(OUT/'%(id)s.%(ext)s'),'writethumbnail':True,'postprocessors':[{'key':'FFmpegVideoRemuxer','preferedformat':'mp4'}]}) as ydl:info=ydl.extract_info('https://www.youtube.com/watch?v='+ident,download=True)
        file=OUT/(ident+'.mp4')
        if not file.exists():raise ValueError('No complete MP4')
        thumb=next((p for p in OUT.glob(ident+'.*') if p.suffix in ['.jpg','.webp','.png']),None)
        if not thumb:raise ValueError('No source cover')
        title=info['title']
        horror=any(w in title.lower() for w in ['horror','phase 2','phase 3','phase 4','phase 5','phase 6','phase 7','phase 8','phase 9','phase 10','scary','evil','all phases','creepy','hellish','nightmare','abandoned','foredoomed']) or ident in {'h8sdPCgQlP4','YlMggGrod38','Rl0rrnO-5uQ','DIHrLGoAx64','y2XqQaQytOw','MjXmdvo7pTM'}
        video={'id':ident,'title':title,'author':info.get('uploader','').strip(),'duration':info.get('duration',0),'source':'https://www.youtube.com/watch?v='+ident,'file':'/assets/sprunki-videos/'+file.name,'poster':'/assets/sprunki-videos/'+thumb.name,'bytes':file.stat().st_size,'horror':horror}
        with lock:
            if total+video['bytes']>MAX_BYTES:
                file.unlink();thumb.unlink();print('CAPACITY SKIP',ident,flush=True);return
            total+=video['bytes'];results.append(video);checkpoint();print('SAVED',len(results),round(total/1048576,1),'MiB',title,flush=True)
    except Exception as error:print('SKIPPED',ident,str(error)[:140],flush=True)
with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:list(pool.map(download,[v for v in candidates.values() if v['id'] not in known]))
checkpoint()
print('FINISHED',len(results),'videos',total,'bytes; budget',MAX_BYTES,flush=True)
