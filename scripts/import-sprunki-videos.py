"""Save complete original YouTube videos and source metadata; never generate replacement footage."""
import sys, json, pathlib, concurrent.futures, shutil, os
sys.stdout.reconfigure(encoding="utf8")
sys.stderr.reconfigure(encoding="utf8")
ROOT = pathlib.Path(__file__).resolve().parents[1]
sys.path[:0] = [str(ROOT/'tmp/yt'), str(ROOT/'tmp/media-tools')]
import yt_dlp
OUT = ROOT/'assets/sprunki-videos'
OUT.mkdir(parents=True, exist_ok=True)
ffmpeg = os.environ.get('FFMPEG_BINARY') or shutil.which('ffmpeg') or str(ROOT/'tmp/ffmpeg-bin/package/ffmpeg.exe')
options = {'quiet': True, 'no_warnings': True, 'socket_timeout': 20, 'retries': 2}
catalog_path = OUT/'catalog.json'
previous=json.loads(catalog_path.read_text(encoding='utf8')) if catalog_path.exists() else {'videos':[]}
known={e['id']:e for e in previous['videos']}
candidates={e['id']:e for e in previous['videos']}
if '--discover' in sys.argv:
    with yt_dlp.YoutubeDL({**options, 'extract_flat': True}) as ydl:
        for query in ['ytsearch30:Sprunki incredibox original mix', 'ytsearch30:Sprunki FNF song gameplay']:
            for e in ydl.extract_info(query,download=False).get('entries',[]):
                title=(e or {}).get('title','').lower()
                if e and 25 <= (e.get('duration') or 0) <= 400 and 'sprunk' in title and not any(w in title for w in ['bluey','minecraft','teen titans','pony','bingo','gugugaga','sinner','skittles']):
                    candidates.setdefault(e['id'],e)
def download(e):
    ident=e['id']
    if ident in known and (OUT/(ident+'.mp4')).exists(): return known[ident]
    try:
        with yt_dlp.YoutubeDL({**options, 'format':'bestvideo[ext=mp4][vcodec^=avc1][height<=480]+bestaudio[ext=m4a]/best[ext=mp4][height<=480]', 'ffmpeg_location':ffmpeg, 'merge_output_format':'mp4', 'outtmpl':str(OUT/'%(id)s.%(ext)s'), 'writethumbnail':True, 'postprocessors':[{'key':'FFmpegVideoRemuxer','preferedformat':'mp4'}]}) as ydl:
            info=ydl.extract_info('https://www.youtube.com/watch?v='+ident,download=True)
        file=OUT/(ident+'.mp4')
        if not file.exists(): raise ValueError('No complete MP4')
        thumb=next((p for p in OUT.glob(ident+'.*') if p.suffix in ['.jpg','.webp','.png']),None)
        return {'id':ident,'title':info['title'],'author':info.get('uploader',''),'duration':info.get('duration',0),'source':'https://www.youtube.com/watch?v='+ident,'file':'/assets/sprunki-videos/'+file.name,'poster':'/assets/sprunki-videos/'+thumb.name if thumb else '', 'bytes':file.stat().st_size, 'horror': not ('phase 1 sprunki' in info['title'].lower())}
    except Exception as error:
        print('SKIPPED',ident,str(error)[:180],flush=True)
        return None
with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:
    results=[r for r in pool.map(download,list(candidates.values())[:30]) if r]
manifest={'version':'20261211-v1','videos':results}
catalog_path.write_text(json.dumps(manifest,ensure_ascii=False,indent=2),encoding='utf8')
(ROOT/'sprunki-video-library.js').write_text('/* Complete original videos; source links remain visible. */\n(()=>{const data='+json.dumps(manifest,ensure_ascii=False)+';if(typeof module!=="undefined")module.exports=data;else window.SprunkiVideoLibrary=data;})();\n',encoding='utf8')
print('SAVED',len(results),'videos',sum(r['bytes'] for r in results),'bytes',flush=True)
