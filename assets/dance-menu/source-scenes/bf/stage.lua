function onCreate()
	-- background shit
	makeLuaSprite('sky', 'backdrop/1-bf', -250, -80);
	addLuaSprite('sky', false);
	setScrollFactor('sky',0.2,0.2);
	scaleObject('sky',0.8,0.8)
	makeLuaSprite('layer1', 'backdrop/2-bf', -150, 450);
	addLuaSprite('layer1', false);
	scaleObject('layer1',0.8,0.8);
	setScrollFactor('layer1',0.35,0.35)
	makeLuaSprite('layer2', 'backdrop/3-bf', -200, 700);
	addLuaSprite('layer2', false);
	scaleObject('layer2',0.9,0.9);
	setScrollFactor('layer2',0.6,0.6)
	makeLuaSprite('layer3', 'backdrop/4-bf', -100, 1050);
	addLuaSprite('layer3', false);
	scaleObject('layer3',0.95,0.95);
	setScrollFactor('layer3',1,1);
	makeAnimatedLuaSprite('girlfriend','backdrop/girlfriend',1510,830)addAnimationByPrefix('girlfriend','dance','anim',24.4,true);
	objectPlayAnimation('girlfriend','dance',false)
	setScrollFactor('girlfriend', 1, 1);
	scaleObject('girlfriend',0.95,0.95);
	addLuaSprite('girlfriend', true);
	makeLuaSprite('gradient', 'backdrop/6-bf', -400, -125);
	addLuaSprite('gradient', true);
	scaleObject('gradient',0.85,0.85);
	setScrollFactor('gradient',0,0);
	makeLuaSprite('overlay', 'backdrop/5', -100, -125);
	addLuaSprite('overlay', true);
	scaleObject('overlay',0.9,0.9);
	setScrollFactor('overlay',0,0);
	close(true)
end