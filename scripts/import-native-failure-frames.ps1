param([Parameter(Mandatory=$true)][string]$ModRoot)
Add-Type -AssemblyName System.Drawing
$ErrorActionPreference='Stop'
$out=Join-Path $PSScriptRoot '../assets/dance-menu/native-failures'
New-Item -ItemType Directory -Force $out | Out-Null
$mapping=@{'gray'='graydeath';'simon-angry'='simoneddeath';'boyfriend'='boyfriend death';'pico'='pico death';'rainbrawl'='rainbrawl death'}
$manifest=@{}
foreach($id in $mapping.Keys){
 $config=Get-Content -Raw (Join-Path $ModRoot ('characters/'+$mapping[$id]+'.json')) | ConvertFrom-Json
 $base=Join-Path $ModRoot ('images/'+$config.image)
 [xml]$xml=Get-Content -Raw ($base+'.xml')
 $source=[System.Drawing.Image]::FromFile($base+'.png')
 try {
  $frames=@();$anims=@{}
  foreach($anim in $config.animations){
   if($anim.anim -notin @('firstDeath','deathLoop','deathConfirm')){continue}
   $matches=@($xml.TextureAtlas.SubTexture | Where-Object {$_.name.StartsWith($anim.name)} | Sort-Object {$_.name})
   if($anim.indices.Count){$matches=@($anim.indices | ForEach-Object {$matches[[int]$_]})}
   $indices=@()
   foreach($f in $matches){$indices+= $frames.Count;$frames+= $f}
   $anims[$anim.anim]=@{frames=$indices;fps=[double]$anim.fps;loop=[bool]$anim.loop}
  }
  if(!$frames.Count){throw "No frames for $id"}
  $maxW=1;$maxH=1
  foreach($f in $frames){$fw=if($f.frameWidth){[int]$f.frameWidth}else{[int]$f.width};$fh=if($f.frameHeight){[int]$f.frameHeight}else{[int]$f.height};$maxW=[Math]::Max($maxW,$fw);$maxH=[Math]::Max($maxH,$fh)}
  $cell=256;$cols=6;$rows=[int][Math]::Ceiling($frames.Count/$cols);$scale=[Math]::Min(244.0/$maxW,244.0/$maxH)
  $sheet=New-Object System.Drawing.Bitmap ($cols*$cell),($rows*$cell)
  $g=[System.Drawing.Graphics]::FromImage($sheet)
  try{
   $g.InterpolationMode=[System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
   for($i=0;$i -lt $frames.Count;$i++){
    $f=$frames[$i];$x=[int]$f.x;$y=[int]$f.y;$w=[int]$f.width;$h=[int]$f.height
    $ox=if($f.frameX){-[int]$f.frameX}else{0};$oy=if($f.frameY){-[int]$f.frameY}else{0}
    $dx=($i%$cols)*$cell+($cell-$maxW*$scale)/2+$ox*$scale
    $dy=[Math]::Floor($i/$cols)*$cell+$cell-6-$maxH*$scale+$oy*$scale
    $dest=New-Object System.Drawing.RectangleF ([single]$dx),([single]$dy),([single]($w*$scale)),([single]($h*$scale))
    $src=New-Object System.Drawing.Rectangle $x,$y,$w,$h
    $g.DrawImage($source,$dest,$src,[System.Drawing.GraphicsUnit]::Pixel)
   }
   $sheet.Save((Join-Path $out ($id+'.png')),[System.Drawing.Imaging.ImageFormat]::Png)
  }finally{$g.Dispose();$sheet.Dispose()}
  $manifest[$id]=@{image=('./assets/dance-menu/native-failures/'+$id+'.png');cell=256;columns=$cols;animations=$anims;source=$mapping[$id]}
  Write-Output "$id : $($frames.Count) source frames"
 }finally{$source.Dispose()}
}
$manifest | ConvertTo-Json -Depth 10 -Compress | Set-Content -Encoding utf8 (Join-Path $out 'manifest.json')
