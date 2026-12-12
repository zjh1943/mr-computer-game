"""Import original Sprunkin chart/art as inert data; never run downloaded code."""
import json, math, pathlib, re, shutil, subprocess
import xml.etree.ElementTree as ET
from PIL import Image, ImageDraw

ROOT=pathlib.Path(__file__).resolve().parents[1]
SRC=ROOT/'tmp/timeline-review/original-sprunkin'
OUT=ROOT/'assets/dance-video/original-sprunkin'
URL='./assets/dance-video/original-sprunkin/'
IMAGES=SRC/'assets/shared/images'

def load(path):return json.loads(path.read_text(encoding='utf8'))

def pack(key,conf):
    image=IMAGES/(conf['image']+'.png');raw=Image.open(image).convert('RGBA')
    atlas=[dict(n.attrib) for n in ET.parse(image.with_suffix('.xml')).getroot()]
    frames=[];animations={};bounds=[]
    for anim in conf['animations']:
        chosen=sorted([f for f in atlas if f['name'].startswith(anim['name'])],key=lambda f:f['name'])
        if anim.get('indices'):chosen=[chosen[i] for i in anim['indices']]
        if not chosen:raise ValueError((key,anim['anim'],'no original frames'))
        indices=[];ox,oy=anim.get('offsets',[0,0])
        for f in chosen:
            f=dict(f);x,y,w,h=[int(f[k]) for k in ('x','y','width','height')]
            crop=raw.crop((x,y,x+w,y+h));bb=crop.getbbox() or (0,0,w,h)
            dx=-int(f.get('frameX',0))-ox;dy=-int(f.get('frameY',0))-oy
            # Animation offsets are subtracted BEFORE deriving shared bounds.
            # Deduplication includes offsets, preserving per-animation registration.
            identity=(f['name'],ox,oy)
            old=next((i for i,r in enumerate(frames) if r['identity']==identity),None)
            if old is None:
                old=len(frames);frames.append(dict(identity=identity,source=f,offsets=[ox,oy],bb=bb,dx=dx,dy=dy))
                bounds.append((dx+bb[0],dy+bb[1],dx+bb[2],dy+bb[3]))
            indices.append(old)
        animations[anim['anim']]={'frames':indices,'fps':anim['fps'],'loop':bool(anim.get('loop',False)),
                                 'sourcePrefix':anim['name'],'sourceOffsets':[ox,oy],'sourceFrameCount':len(chosen)}
    left=min(b[0] for b in bounds);top=min(b[1] for b in bounds)
    right=max(b[2] for b in bounds);bottom=max(b[3] for b in bounds)
    cw,ch,cols=(256,360,8) if key=='sprunkin-computer' else (320,480,8)
    scale=min((cw-8)/(right-left),(ch-8)/(bottom-top))
    sheet=Image.new('RGBA',(cw*cols,ch*math.ceil(len(frames)/cols)));registered=[]
    for i,f in enumerate(frames):
        bb=f['bb'];x,y,w,h=[int(f['source'][k]) for k in ('x','y','width','height')]
        crop=raw.crop((x+bb[0],y+bb[1],x+bb[2],y+bb[3]))
        crop=crop.resize((max(1,round(crop.width*scale)),max(1,round(crop.height*scale))),Image.Resampling.LANCZOS)
        dx=round(4+(f['dx']+bb[0]-left)*scale);dy=round(ch-4-(bottom-top)*scale+(f['dy']+bb[1]-top)*scale)
        sheet.alpha_composite(crop,(i%cols*cw+dx,i//cols*ch+dy))
        registered.append({'sourceFrame':f['source']['name'],'sourceOffsets':f['offsets'],'sourceTrim':[f['dx']+f['offsets'][0],f['dy']+f['offsets'][1]],'cellDraw':[dx,dy]})
    sheet.save(OUT/(key+'.png'),optimize=True)
    result={'image':URL+key+'.png','cell':[cw,ch],'columns':cols,'animations':animations,'flip':bool(conf.get('flip_x',False)),
            'sourceImage':conf['image'],'sourcePosition':conf.get('position',[0,0]),'sourceScale':conf.get('scale',1),
            'singDuration':conf.get('sing_duration',4),'registration':{'bounds':[left,top,right,bottom],'scale':scale,
            'originCell':[4-left*scale,ch-4-(bottom-top)*scale-top*scale],
            'sourceUnitsPerCellPixel':1/scale,'offsetsBaked':True,'frames':registered}}
    print(key,len(frames),'registered frames',flush=True)
    return result

def stage_conf(image,items,position):
    return {'image':'sprunkiBg/'+image,'position':position,'animations':[{'anim':key,'name':prefix,'fps':24,'loop':True} for key,prefix in items]}

def first_frame(image):
    path=IMAGES/(image+'.png');im=Image.open(path).convert('RGBA')
    if not path.with_suffix('.xml').exists():return im
    f=dict(ET.parse(path.with_suffix('.xml')).getroot()[0].attrib)
    x,y,w,h=[int(f[k]) for k in ('x','y','width','height')]
    canvas=Image.new('RGBA',(int(f.get('frameWidth',w)),int(f.get('frameHeight',h))))
    canvas.alpha_composite(im.crop((x,y,x+w,y+h)),(-int(f.get('frameX',0)),-int(f.get('frameY',0))))
    return canvas

def backgrounds():
    # A documented static view of original Lua layers, without character art.
    # Parallax uses the original Flixel scroll factors. Animated layers use
    # source frame zero; full atlases are retained separately for animation.
    camera=[650,550];zoom=.7;scroll=[camera[0]-640/zoom,camera[1]-360/zoom]
    result={}
    for phase in ('normal','horror','red'):
        canvas=Image.new('RGBA',(1280,720),'#82fcfc' if phase=='normal' else '#000000')
        layers=[]
        if phase=='horror':layers.append(('sprunkiBg/gradientSky',-700,-100,.1,.1,3,1.3,False))
        if phase=='red':canvas=Image.new('RGBA',(1280,720),'#ff0000')
        if phase!='red':
            layers += [('sprunkiBg/hillbehind',-40,500,.4,.4,1,1,phase!='normal'),('sprunkiBg/hillfront',-430,680,.9,.9,1,1,phase!='normal'),
                       ('sprunkiBg/cloud' if phase=='normal' else 'sprunkiBg/cloudevil',-150 if phase=='normal' else 400,100,.2,.2,1,1,False)]
        if phase!='normal':layers.append(('sprunkiBg/evilBG',-300,-239.25,1,1,1.5,1.5,False))
        for name,x,y,sfx,sfy,sx,sy,black in layers:
            im=first_frame(name)
            if black:
                alpha=im.getchannel('A');im=Image.new('RGBA',im.size,'black');im.putalpha(alpha)
            im=im.resize((max(1,round(im.width*sx*zoom)),max(1,round(im.height*sy*zoom))),Image.Resampling.LANCZOS)
            canvas.alpha_composite(im,(round((x-scroll[0]*sfx)*zoom),round((y-scroll[1]*sfy)*zoom)))
        canvas.convert('RGB').save(OUT/('background-'+phase+'.png'),optimize=True)
        result[phase]={'image':URL+'background-'+phase+'.png','camera':camera,'zoom':zoom,'layers':layers,'staticSnapshot':True}
    return result

def original_layers():
    """Retain source resolution/trim for animated scene art and overlays."""
    folder=OUT/'layers';folder.mkdir(exist_ok=True);result={}
    definitions=[('evilSky','gradientSky',[-700,-100],[3,1.3],[.1,.1],1),
      ('fabs','thecat',[-300,-239.25],[1,1],[1,1],.05),
      ('hill2','hillbehind',[-40,500],[1,1],[.4,.4],1),('hill','hillfront',[-430,680],[1,1],[.9,.9],1),
      ('cloud','cloud',[-150,100],[1,1],[.2,.2],1),('cloud2','cloudevil',[400,100],[1,1],[.2,.2],1),
      ('evilsprite','evilBG',[-300,-239.25],[1.5,1.5],[1,1],1),('babyb','black',[-95,353],[1,1],[1,1],1),
      ('lens','dirtyOverlay',[-290,-40],[1.5,1.5],[0,0],.5),('vignette','vignette',[-310,-40],[1.9,1.9],[0,0],1),
      ('film','grain',[0,0],[1,1],[0,0],1)]
    for key,name,position,scale,scroll,alpha in definitions:
        source=IMAGES/'sprunkiBg'/f'{name}.png';shutil.copy2(source,folder/source.name)
        atlas=source.with_suffix('.xml');frames=None
        if atlas.exists():
            frames=[dict(n.attrib) for n in ET.parse(atlas).getroot()];shutil.copy2(atlas,folder/atlas.name)
        result[key]={'image':URL+'layers/'+source.name,'position':position,'scale':scale,'scrollFactor':scroll,'alpha':alpha,'fps':24,'loop':True,'frames':frames}
    return result

def main():
    OUT.mkdir(parents=True,exist_ok=True);characters={}
    for key,filename in [('sprunkin-wenda','wenda'),('sprunkin-wenda-dark','wendaevil'),('sprunkin-bf','sprunkibf'),('sprunkin-bf-dark','sprunkibfdark')]:
        characters[key]=pack(key,load(SRC/'assets/characters'/f'{filename}.json'))
    for key,conf in [('sprunkin-gray',stage_conf('gray',[('normal','gray0'),('scared','gray scared'),('left','gray look left'),('right','gray look right')],[480,353])),
                     ('sprunkin-dancer',stage_conf('guySprunki',[('normal','guy0'),('scared','guy evil')],[520,372])),
                     ('sprunkin-computer',stage_conf('funcomputer',[('shake','screen'),('evil','talking'),('black2','blackscreen')],[1100,463]))]:characters[key]=pack(key,conf)
    chart=load(SRC/'assets/data/sprunkin/sprunkin.json')['song'];notes=[];bpms=[];sectionTime=0;step=0;bpm=chart['bpm'];sectionStarts=[];sections=[]
    for section in chart['notes']:
        if section.get('changeBPM'):bpm=section['bpm'];bpms.append({'time':sectionTime,'bpm':bpm,'step':step})
        sectionStarts.append((step,sectionTime,bpm))
        sections.append({'time':sectionTime,'step':step,'mustHitSection':bool(section['mustHitSection']),'bpm':bpm})
        for raw in section['sectionNotes']:
            lane=int(raw[1]);player=bool(section['mustHitSection'])^(lane>=4);typ=raw[3] if len(raw)>3 else ''
            alt=typ=='Alt Animation' or bool(section.get('altAnim') and not player)
            notes.append({'time':raw[0]/1000,'lane':lane%4,'side':'player' if player else 'dad','hit':player,'hold':raw[2]/1000,
                          'type':typ,'animation':'hey' if typ=='Hey!' else 'sing'+['LEFT','DOWN','UP','RIGHT'][lane%4]+('-alt' if alt else ''),'animate':typ!='No Animation'})
        steps=section.get('sectionBeats',section.get('lengthInSteps',16)/4)*4;sectionTime+=steps*60/bpm/4;step+=steps
    notes.sort(key=lambda n:(n['time'],n['side'],n['lane']))
    events=[]
    for time,items in chart.get('events',[]):
        for name,v1,v2 in items:
            event={'time':time/1000,'name':name,'value1':v1,'value2':v2}
            if name=='Change Character':event.update(side={'bf':'player','dad':'dad'}.get(v1,v1),character={'wendaevil':'sprunkin-wenda-dark','sprunkibfdark':'sprunkin-bf-dark'}.get(v2,v2))
            events.append(event)
    def step_time(wanted):
        start,time,bpm=next(s for s in reversed(sectionStarts) if s[0]<=wanted)
        return time+(wanted-start)*60/bpm/4
    effects=[];script=(SRC/'assets/data/sprunkin/script.lua').read_text(encoding='utf8')
    matches=list(re.finditer(r'if curStep == (\d+) then',script))
    for i,m in enumerate(matches):
        block=script[m.end():matches[i+1].start() if i+1<len(matches) else len(script)]
        effects.append({'time':step_time(int(m[1])),'step':int(m[1]),'sourceLua':block.strip()})
    phaseEvents=[{'time':step_time(s),'step':s,'phase':phase} for s,phase in [(648,'black'),(672,'horror'),(1248,'red'),(2336,'white')]]
    audio=SRC/'assets/songs/sprunkin/Inst.mp3';shutil.copy2(audio,OUT/'Inst.mp3')
    ff=ROOT/'tmp/ffmpeg-bin/package/ffmpeg.exe'
    probe=subprocess.run([str(ff),'-i',str(audio)],capture_output=True,text=True).stderr
    durationMatch=re.search(r'Duration: (\d+):(\d+):([\d.]+)',probe);h,m,s=map(float,durationMatch.groups());duration=h*3600+m*60+s
    bg=backgrounds()
    manifest={'source':'https://sprunkin.com/game/fnf-sprunkin/','playableSource':'https://sprunkin.com/game/sprunkin-playable/','modSource':'https://gamebanana.com/mods/548826',
              'assetMirror':'https://gamaverse.com/c/f/g/fnf-sprunkin-incredibox-sprunki-1752071487/','characters':characters,'backgrounds':bg,'layers':original_layers(),
              'stage':load(SRC/'assets/stages/sprunki.json'),
              'backgroundActors':[{'id':'gray','character':'sprunkin-gray','position':[480,353],'animation':'normal'},
                  {'id':'funcpu','character':'sprunkin-computer','position':[1100,463],'animation':'shake','visible':False}]+
                  [{'id':'basic'+str(i+1),'character':'sprunkin-dancer','position':[x,372],'animation':'normal'} for i,x in enumerate([520,210,-100,-410,1120,1430])],
              'track':{'id':'original-sprunkin','name':"Sprunkin'",'bpm':chart['bpm'],'bpmChanges':bpms,'duration':duration,'sourceStart':0,'audioFile':URL+'Inst.mp3',
                       'initial':{'dad':'sprunkin-wenda','player':'sprunkin-bf','gf':None},'notes':notes,'sections':sections,'events':events,'effectEvents':effects,'backgroundEvents':phaseEvents,'rawEvents':chart['events']},
              'audioSource':{'manifest':'manifest/songs.json','listedStems':['Inst.mp3'],'voicesListed':False,'note':'Only Inst.mp3 is present in the authoritative playable manifest; no invented Voices stem.'}}
    (OUT/'metadata.json').write_text(json.dumps(manifest,ensure_ascii=False,separators=(',',':')),encoding='utf8')
    sourceOut=OUT/'source';sourceOut.mkdir(exist_ok=True)
    for path in [SRC/'assets/data/sprunkin/sprunkin.json',SRC/'assets/stages/sprunki.lua',SRC/'assets/data/sprunkin/script.lua',SRC/'assets/data/sprunkin/guys.lua',SRC/'PROVENANCE.json']:
        shutil.copy2(path,sourceOut/path.name)
    for name in ('wenda','wendaevil','sprunkibf','sprunkibfdark'):
        shutil.copy2(SRC/'assets/characters'/f'{name}.json',sourceOut/f'{name}.json')
    shutil.copy2(SRC/'assets/stages/sprunki.json',sourceOut/'stage.json')
    contact=Image.new('RGB',(1600,4*480),'#ddd');draw=ImageDraw.Draw(contact)
    for row,key in enumerate(list(characters)[:4]):
        conf=characters[key];sheet=Image.open(OUT/(key+'.png'))
        for col,anim in enumerate(['idle','singLEFT','singDOWN','singUP','singRIGHT']):
            i=conf['animations'][anim]['frames'][0];frame=sheet.crop((i%8*320,i//8*480,i%8*320+320,i//8*480+480))
            # Original Character.hx reverses configured flip_x for isPlayer.
            if bool(conf['flip']) != (row>=2):frame=frame.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
            contact.paste(frame,(col*320,row*480),frame);draw.text((col*320+4,row*480+4),key+' '+anim,fill='black')
    contact.save(OUT/'contact-sheet.png',optimize=True)
    (OUT/'README.md').write_text("""# Original Sprunkin source pack

Source: https://sprunkin.com/game/fnf-sprunkin/ and https://gamebanana.com/mods/548826
Playable port: https://sprunkin.com/game/sprunkin-playable/
Asset mirror: https://gamaverse.com/fnf-sprunkin-incredibox-sprunki-game/

Credits listed by the source: Rivermusic_ (composer, artist, programmer),
Speedz (composer), punkett (composer, animator), itchyluff (programmer),
Cval (charter), Fabs. Original source sprites and music, not new illustrations.
No explicit license was present in the retrieved manifest or source page.

Rebuild with `python scripts/import-sprunkin-original.py` after placing the
retrieved original files in `tmp/timeline-review/original-sprunkin`.
Only inert JSON/XML/Lua text and source images/audio are read. No downloaded
script is executed. No production game JavaScript is written by this importer.

`metadata.json` contains all 938 original chart heads (including 119 Alt
Animation and two Hey notes), original hold lengths, all chart events, BPM
changes and source Lua step events converted using the original BPM map.
Audio and chart begin at original song time zero. The songs manifest lists
Inst.mp3 only. No additional Voices stem is supplied by that manifest.

Every configured animation keeps its source frame order, count, FPS, loop and
animation offsets. Atlas trim and animation offsets are baked into a shared
per-character registration. Use registration.originCell and
registration.sourceUnitsPerCellPixel for original world placement and scale;
do not normalize each pose's bounds or apply sourceOffsets again. Source
position and flip are metadata rather than invented pose changes.

`layers` additionally retains original-resolution scene PNGs/XML and actual
animated background frame lists (evilBG 12, thecat 38, grain 29), positions,
scales, scroll factors and FPS. The stage renderer uses these original layers.
Player-facing orientation is configured flip_x XOR isPlayer, following the
original engine; the contact sheet applies that rule to the BF rows.

The three background PNGs are documented static snapshots of original Lua
layers at camera (650,550), zoom 0.7. Animated background layers use their
first source frame. They do not claim to reproduce every camera tween,
shader, cloud drift or overlay; original Lua is retained in source/ for those
effects. Main character atlases preserve every configured source frame.
The original GPU shader installed at source step 1568 remains unimplemented;
the stage renderer does not substitute a different shader.
""",encoding='utf8')
    print('Imported',len(notes),'notes;',len(events),'chart events;',len(effects),'source step events; duration',duration,flush=True)

if __name__=='__main__':main()
