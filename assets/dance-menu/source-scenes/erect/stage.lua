function onCreate()
	-- background shit
	makeLuaSprite('sky', 'erect backdrop/1', -250, -80);
	addLuaSprite('sky', false);
	setScrollFactor('sky',0.2,0.2);
	scaleObject('sky',0.8,0.8)
	makeLuaSprite('layer1', 'erect backdrop/2', -150, 450);
	addLuaSprite('layer1', false);
	scaleObject('layer1',0.8,0.8);
	setScrollFactor('layer1',0.35,0.35)
	makeLuaSprite('layer2', 'erect backdrop/3', -200, 700);
	addLuaSprite('layer2', false);
	scaleObject('layer2',0.9,0.9);
	setScrollFactor('layer2',0.6,0.6)
	makeLuaSprite('layer3', 'erect backdrop/4', -100, 1050);
	addLuaSprite('layer3', false);
	scaleObject('layer3',0.95,0.95);
	setScrollFactor('layer3',1,1);
	makeLuaSprite('gradient', 'erect backdrop/6', -400, -125);
	addLuaSprite('gradient', true);
	scaleObject('gradient',0.85,0.85);
	setScrollFactor('gradient',0,0);
	makeLuaSprite('overlay', 'erect backdrop/5', -100, -125);
	addLuaSprite('overlay', true);
	scaleObject('overlay',0.9,0.9);
	setScrollFactor('overlay',0,0);
	makeLuaSprite('overlay', 'erect backdrop/5', -100, -125);
	addLuaSprite('overlay', true);
	scaleObject('overlay',0.9,0.9);
	setScrollFactor('overlay',0,0);
	close(true)
end