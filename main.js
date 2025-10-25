
const width = 540;
const height = 887;


var GAME_START = false;


const COLOR = [
	{background: 'ebebeb', walls: '808080'},
	{background: 'deeaf0', walls: '627480'},
	{background: 'f4e8e1', walls: '806962'},
	{background: 'e8f1dd', walls: '738062'},
	{background: 'e6e1f4', walls: '6a6280'},
	{background: '727272', walls: 'ffffff'},
	{background: '006984', walls: '00beec'},
	{background: '288400', walls: '80ec00'},
	{background: '002484', walls: '0069ec'},
	{background: '84003e', walls: 'ec0064'},
];


var game = new Phaser.Game(width, height, Phaser.AUTO, '');


var gameState = {};

gameState.load = function() { };
gameState.main = function() { };


gameState.load.prototype = {
	preload: function() {

		
		game.scale.scaleMode = Phaser.ScaleManager.SHOW_ALL;
		game.scale.setShowAll();
		window.addEventListener('resize', function () {
			game.scale.refresh();
		});

		
		game.scale.pageAlignHorizontally = true;
	 	game.scale.pageAlignVertically = true;

		
		game.load.atlas('spikes', 'img/sprite-spikes.png', 'data/spikes.json');
		
		game.load.atlas('bird', 'img/sprite-bird.png', 'data/bird.json');
   		
   		game.load.image('trail', 'img/trail-bird.png');
		
		game.load.image('wall', 'img/background-walls.png');
		
		game.load.image('candy', 'img/candy.png');
		
		game.load.image('circle', 'img/circle-score.png');
		
		game.load.image('btnReplay', 'img/btn-replay.png');
		game.load.image('panelScore', 'img/panel-score.png');


		game.load.physics('physicsData', 'data/physics-data.json');

		game.load.audio('jump', 'audio/jump.mp3');
		game.load.audio('death', 'audio/death.wav');
		game.load.audio('point', 'audio/point.wav');
		game.load.audio('candy', 'audio/candy.wav');

		game.load.audio('background-music', 'audio/background.mp3');
	},

	create: function() {
		game.state.start('main');
	}
};


gameState.main.prototype = {
	create: function() {
		
   		game.physics.startSystem(Phaser.Physics.P2JS);

		this.backgroundMusic = game.add.audio('background-music');
        this.backgroundMusic.volume = 0.03;
        this.backgroundMusic.loop = true;
        this.backgroundMusic.play();

		
		game.input.onDown.add(this.jump, this);

		
		
		game.stage.backgroundColor = '#' + COLOR[0].background;		

		

    	game.physics.p2.restitution = 1;
		game.physics.p2.gravity.y = 0;

		
	    
		var widthWalls = 20;
		var widthWallBottom = 120;

		

		this.backgroundProperties = {
			left: widthWalls, 
			top: widthWalls, 
			right: game.width - widthWalls, 
			bottom: game.height - widthWallBottom,
			width: game.width - widthWalls * 2,
			height: game.height - widthWallBottom - widthWalls,
		};

    	
	    
	    this.candyIsEaten = true;
	    this.candyHit = false;

	    

	    
	    this.level = 0;

	    
	    this.score = 0;
	    this.candyScore = 0;

		
		this.circleScore = game.add.sprite(0, 0, 'circle');
		
		this.circleScore.position = {
			x: game.width / 2 - this.circleScore.width / 2, 
			y: this.backgroundProperties.top + this.backgroundProperties.height / 2 - this.circleScore.height / 2
		};
		
		this.txtBigScore = game.add.text(100, 100, zeroFill(this.score, 2), { font: '110px bigScoreFont', fill: '#ebebeb', align: 'center' });
		
		this.txtBigScore.position = {
			x: game.width / 2 - this.txtBigScore.width / 2, 
			y: this.backgroundProperties.top + this.backgroundProperties.height / 2 - this.txtBigScore.height / 2 + 10
		};

	    
		this.txtGainCandy = game.add.text(100, 100, '+1', { font: '45px scoreFont', fill: '#ea07ffa9', align: 'center' });
		this.txtGainCandy.alpha = 0;

		

		
		this.bird = game.add.sprite(0, 0, 'bird');
		
		this.bird.position = {
			x: game.width / 2, 
			y: this.backgroundProperties.top + this.backgroundProperties.height / 2 - 20
		};
		game.physics.p2.enable(this.bird, false);

		
		this.bird.animations.add('fly', [2,0]);
		
		
		

		this.bird.body.clearShapes();
		
		this.bird.body.loadPolygon('physicsData', 'bird-right');

		this.bird.body.fixedRotation = true;
		
		this.bird.body.damping = 0;

		this.xBirdVelocity = 250;
		this.birdIsDead = false;

		
		this.tweenBird = game.add.tween(this.bird.body);
    	this.tweenBird.to({ y: this.bird.y + 40 }, 600, Phaser.Easing.Quadratic.InOut, true, 0, -1, true);
    	this.bird.animations.frame = 1;
    	this.tweenBird.onLoop.add(function(target, tween) {
    		this.bird.animations.frame = (this.bird.animations.frame + 1) % 2;
    	}, this);

	    
   		this.bird.body.onBeginContact.add(this.blockHit, this);
		
   		
		this.emitter = game.add.emitter(game.world.centerX, 200);
		this.emitter.makeParticles('trail');
		this.emitter.maxParticles = 3;
		this.emitter.setScale(1, 0, 1, 0, 2000);
		this.emitter.setAlpha(1, 0, 2000);
		this.emitter.gravity = 0;
		this.emitter.setXSpeed(0, 0);
		this.emitter.setYSpeed(0, 0);


		

		this.spikes = {
			top: {group: game.add.group(), numberPossibles: 7, frame: 3},
			bottom: {group: game.add.group(), numberPossibles: 7, frame: 0},
			left: {group: game.add.group(), numberPossibles: 10, frame: 1},
			right: {group: game.add.group(), numberPossibles: 10, frame: 2}
		};

		this.minNumberSpikes = 2;
		this.maxNumberSpikes = 3;

   		this.spikes.top.group.enableBody = true;
     	this.spikes.top.group.physicsBodyType = Phaser.Physics.P2JS;

   		this.spikes.bottom.group.enableBody = true;
     	this.spikes.bottom.group.physicsBodyType = Phaser.Physics.P2JS;

   		this.spikes.left.group.enableBody = true;
     	this.spikes.left.group.physicsBodyType = Phaser.Physics.P2JS;

   		this.spikes.right.group.enableBody = true;
     	this.spikes.right.group.physicsBodyType = Phaser.Physics.P2JS;

		

		this.wallLeft = this.createWall(widthWalls / 2, game.world.height / 2, widthWalls, game.world.height, 'wallLeft');
		this.wallRight = this.createWall(game.world.width - widthWalls / 2, game.world.height / 2, widthWalls, game.world.height, 'wallRight');
		this.wallTop = this.createWall(game.world.width / 2, widthWalls / 2, game.world.width, widthWalls, 'wallTop');
		this.wallBottom = this.createWall(game.world.width / 2, game.world.height - widthWallBottom / 2, game.world.width, widthWallBottom, 'wallBottom');
		this.createSpikes('top');
		this.createSpikes('bottom');
	},

	
	startGame: function() {
		game.physics.p2.gravity.y = 1400;
		this.bird.body.velocity.x = this.xBirdVelocity;
		this.tweenBird.stop();
	},

	
	jump: function() {
		
		
		game.sound.play('jump', 0.05);

		
		this.bird.body.velocity.y = -500;

		
		this.bird.animations.stop('fly');
		this.bird.animations.play('fly', 4, false);

		
		this.emitter.on = false;
		this.emitter = game.add.emitter(game.world.centerX, 200);
		this.emitter.makeParticles('trail');
		this.emitter.setScale(1, 0, 1, 0, 1500);
		this.emitter.setAlpha(1, 0, 1500);
		this.emitter.gravity = 0;
		this.emitter.setXSpeed(0, 0);
		this.emitter.setYSpeed(0, 0);
    	this.emitter.start(false, 1500, 130, 4);

    	
		if(!GAME_START) {
			this.startGame();
			GAME_START = true;
		}
	},

	blockHit: function(body, shapeA, shapeB, equation) {
		
		if(body != undefined && !this.birdIsDead) {
			
			if(body.sprite.key == 'wallRight') {
				this.bird.body.velocity.x = -this.xBirdVelocity;
				this.bird.body.clearShapes();
				
				this.bird.body.loadPolygon('physicsData', 'bird-left');
				this.bird.scale.x = -this.bird.scale.x;
				this.createCandy('left');
				this.increaseScore();
				this.createSpikes('left');
			
			} else if(body.sprite.key == 'wallLeft') {
				this.bird.body.velocity.x = this.xBirdVelocity;
				this.bird.scale.x = -this.bird.scale.x;
				this.bird.body.clearShapes();
				
				this.bird.body.loadPolygon('physicsData', 'bird-right');
				this.createCandy('right');
				this.increaseScore();
				this.createSpikes('right');
			
			} else if(body.sprite.key == 'candy' && !this.candyHit) {
				this.eatCandy();
			
			} else if(body.sprite.key == 'spikeTop' || body.sprite.key == 'spikeBottom' || body.sprite.key == 'spikeLeft' || body.sprite.key == 'spikeRight') {
				this.death();
			}
		}
	},

	
	eatCandy: function() {
		
		
		game.sound.play('candy');

		this.candyHit = true;
		
		this.txtGainCandy.alpha = 1;
		this.txtGainCandy.y = this.candy.y - this.candy.height;
		this.txtGainCandy.x = this.candy.x - this.candy.width / 2;
		game.add.tween(this.txtGainCandy).to({ alpha: 0, y: this.txtGainCandy.y - 50 }, 800, Phaser.Easing.Linear.None, true);
		this.candyScore++;
		
		game.add.tween(this.candy).to({ alpha: 0 }, 100, Phaser.Easing.Quadratic.InOut, true).onComplete.add(function() {
			this.candy.destroy();
			this.candyHit = false;
			this.candyIsEaten = true;
		}, this);
	},

	
	increaseScore: function() {

		
		game.sound.play('point', 3);

		this.score++;
		this.txtBigScore.setText(zeroFill(this.score, 2));

		
		if(this.score % 5 == 0) {
			this.level++;
			if(COLOR[this.level] != undefined) {
				
				for(var key in this.spikes) {
					for(var keyChild in this.spikes[key].group.children) {
						this.spikes[key].group.children[keyChild].tint = '0x' + COLOR[this.level].walls;
					}
				}
				
				this.wallLeft.tint = '0x' + COLOR[this.level].walls;
				this.wallRight.tint = '0x' + COLOR[this.level].walls;
				this.wallTop.tint = '0x' + COLOR[this.level].walls;
				this.wallBottom.tint = '0x' + COLOR[this.level].walls;
				
				game.stage.backgroundColor = '#' + COLOR[this.level].background;
				this.txtBigScore.fill = '#' + COLOR[this.level].background;
				
				if(this.xBirdVelocity + 15 <= 400)
					this.xBirdVelocity += 15;
				else
					this.xBirdVelocity = 400;
			}
		}

		
		if(this.score % 10 == 0 && this.maxNumberSpikes < 6) {
			this.minNumberSpikes++;
			this.maxNumberSpikes++;
		}
	},

	
	createSpikes: function(position) {

		
		var spike = game.add.sprite(0, 0, 'spikes', this.spikes[position].frame);

		
		if(position == 'top' || position == 'bottom') {
			var zoneOccupedByOne = this.backgroundProperties.width / this.spikes[position].numberPossibles;
			var xPositionSpike = this.backgroundProperties.left + zoneOccupedByOne / 2;
			
			
			for(var i = 0; i < this.spikes[position].numberPossibles; i++) {
				
				var spikeToAdd = game.add.sprite(0, 0, 'spikes', this.spikes[position].frame);
				spikeToAdd.tint = '0x' + COLOR[this.level].walls;

				game.physics.p2.enable(spikeToAdd);
				spikeToAdd.body.kinematic = true;
				spikeToAdd.body.clearShapes();
				
				spikeToAdd.body.loadPolygon('physicsData', 'spike-' + position);
				spikeToAdd.body.data.shapes[0].sensor = true;
				
				spikeToAdd.body.x = xPositionSpike;

				if(position == 'top') {
					spikeToAdd.key = 'spikeTop';
					spikeToAdd.body.y = this.backgroundProperties[position] + spike.height / 2 - 1;
				} else {
					spikeToAdd.key = 'spikeBottom';
					spikeToAdd.body.y = this.backgroundProperties[position] - spike.height / 2 + 1;
				}

				this.spikes[position].group.add(spikeToAdd);
				xPositionSpike = xPositionSpike + zoneOccupedByOne;
			}

		
		} else if(position == 'left' || position == 'right') {
			this.calculateRandomsSpikes(this.spikes[position].numberPossibles, getRandomInt(this.minNumberSpikes, this.maxNumberSpikes), spike, position);
		}

		spike.destroy();
	},

	
	calculateRandomsSpikes: function(numberSpikesPossible, numberSpikes, spike, position) {
		
		var arraySpikes = [];
		
		var zoneOccupedByOne = this.backgroundProperties.height / numberSpikesPossible;
		var yPositionSpike = this.backgroundProperties.top + zoneOccupedByOne / 2;
		
		
		var keySpikeToAdd = (position == 'left') ? 'spikeLeft' : 'spikeRight';
		var xToHideOldSpikes = (position == 'left') ? (this.backgroundProperties['right'] + spike.width / 2 + 1) : (this.backgroundProperties['left'] - spike.width / 2 - 1);
		var xToHideNewSpikes = (position == 'left') ? (this.backgroundProperties['left'] - spike.width / 2 - 1) : (this.backgroundProperties['right'] + spike.width / 2 + 1);
		var xToShowSpikes = (position == 'left') ? (this.backgroundProperties[position] + spike.width / 2 - 1) : (this.backgroundProperties[position] - spike.width / 2 + 1);
		
		
		var groupSpikesToDelete = (position == 'left') ? (this.spikes['right'].group) : (this.spikes['left'].group);

		
		for(var i = 0; i < groupSpikesToDelete.length; i++) {
			var spikeToDelete = groupSpikesToDelete.getAt(i);
			game.add.tween(spikeToDelete.body).to({ x: xToHideOldSpikes }, 100, Phaser.Easing.Quadratic.InOut, true).onComplete.add(function() {
				groupSpikesToDelete.removeAll(true);
			}, this);
		}

		
		for(var i = 0; i < numberSpikesPossible; i++)
			arraySpikes[i] = undefined;

		var inserted = false;
		for(var i = 0; i < numberSpikes; i++) {
			inserted = false;
			while(!inserted) {
				
				var key = getRandomInt(0, numberSpikesPossible - 1);
				
				if(arraySpikes[key] == undefined) {
					var spikeToAdd = game.add.sprite(0, 0, 'spikes', this.spikes[position].frame);
					game.physics.p2.enable(spikeToAdd);

					
					if(COLOR[this.level] != undefined)
						spikeToAdd.tint = '0x' + COLOR[this.level].walls;
					else
						spikeToAdd.tint = '0x' + COLOR[COLOR.length - 1].walls;

					spikeToAdd.body.kinematic = true;
					spikeToAdd.body.clearShapes();
					
					spikeToAdd.body.loadPolygon('physicsData', 'spike-' + position);
					spikeToAdd.body.data.shapes[0].sensor = true;
					spikeToAdd.body.y = yPositionSpike + zoneOccupedByOne * key;
					spikeToAdd.body.x = xToHideNewSpikes;
					spikeToAdd.key = keySpikeToAdd;

					this.spikes[position].group.add(spikeToAdd);
					inserted = true;
					arraySpikes[key] = spike;
				}
			}
		}

		
		for(var i = 0; i < this.spikes[position].group.length; i++) {
			var spikeToDisplay = this.spikes[position].group.getAt(i);
			game.add.tween(spikeToDisplay.body).to({ x: xToShowSpikes }, 100, Phaser.Easing.Quadratic.InOut, true);
		}
	},

	
	createCandy: function(position) {

		if(this.candyIsEaten) {
			
			this.candy = game.add.sprite(0, 0, 'candy');

			var positionCandy = {x: 0, y: Math.random() * (this.backgroundProperties.height - this.backgroundProperties.top - this.candy.height * 4) + this.backgroundProperties.top + this.candy.height * 2};

			if(position == 'right')
				positionCandy.x = this.backgroundProperties.right - this.candy.width * 1.5;
			else if(position == 'left')
				positionCandy.x = this.backgroundProperties.left + this.candy.width * 1.5;

			this.candy.position = positionCandy;

			

			game.physics.p2.enable(this.candy, false);

	    	

	    	this.candy.body.data.shapes[0].sensor = true;
	    	this.candy.body.data.gravityScale = 0;
	    	this.candyIsEaten = false;

	    	
	    	this.candy.alpha = 0;
	    	game.add.tween(this.candy).to({ alpha: 1 }, 100, Phaser.Easing.Linear.None, true);
	    	game.add.tween(this.candy.body).to({ y: this.candy.y + 20}, 500, Phaser.Easing.Linear.None, true, 0, -1, true);
	    }
	},

	
	createWall: function(x, y, width, height, key) {
		var wall = game.add.sprite(x, y, 'wall');
		wall.key = key;
		wall.width = width;
		wall.height = height;
		game.physics.p2.enable(wall, false);
		wall.body.kinematic = true;
		wall.body.damping = 0;
		wall.tint = '0x' + COLOR[0].walls;

		return wall;
	},

	update: function() {
		
		if(this.birdIsDead)
			this.bird.rotation -= 0.2;

		
		if(this.bird.scale == -1) {
			this.emitter.emitX = this.bird.x + this.bird.width / 4;
		} else {
			this.emitter.emitX = this.bird.x - this.bird.width / 4;
		}
		this.emitter.emitY = this.bird.y;
	},

	
	death: function() {	
		
		game.sound.play('death');
		this.backgroundMusic.stop();

		game.input.onDown.removeAll();
		this.bird.animations.stop('fly');
		this.bird.animations.frame = 3;
		this.birdIsDead = true;
    	game.physics.p2.restitution = 0.5;

    	
    	game.add.tween(this.candy).to({ alpha: 0 }, 500, Phaser.Easing.Linear.None, true, 1000);
    	game.add.tween(this.bird).to({ alpha: 0 }, 500, Phaser.Easing.Linear.None, true, 1000).onComplete.add(function() {
    		this.menu();
    	}, this);
		
		var self = this;
	},

	
	menu: function() {
	
		
		this.btnReplay = game.add.group();
		this.spriteBtnReplay = game.add.sprite(0, 0, 'btnReplay');
		this.txtReplay = game.add.text(0, 0, 'AGAIN', { font: '55px scoreFont', fill: 'white', align: 'center' });
		this.txtReplay.x = this.spriteBtnReplay.width / 2 - this.txtReplay.width / 2;
		
		this.btnReplay.add(this.spriteBtnReplay);
		this.btnReplay.add(this.txtReplay);
		this.btnReplay.y = game.height / 2;
		this.btnReplay.x = game.width / 2 - this.btnReplay.width / 2;
		
		
		this.panelScore = game.add.group();
		this.spritePanelScore = game.add.sprite(0, 0, 'panelScore');
		this.txtPanelScore = game.add.text(0, 5, this.score + '', { font: '70px scoreFont', fill: 'white', align: 'center' });
		this.txtPanelScore.x = this.spritePanelScore.width / 2 - this.txtPanelScore.width / 2;
		
		this.panelScore.add(this.spritePanelScore);
		this.panelScore.add(this.txtPanelScore);
		this.panelScore.y = game.height / 2 - this.panelScore.height - 30;
		this.panelScore.x = game.width / 2 - this.panelScore.width / 2;
		
		
		this.finalCandyScore = game.add.group();
		this.spriteCandyScore = game.add.sprite(0, 0, 'candy');
		this.txtFinalCandyScore = game.add.text(80, -5, this.candyScore + '', { font: '45px scoreFont', fill: '#ea00ffff', align: 'center' });
		
		this.finalCandyScore.add(this.spriteCandyScore);
		this.finalCandyScore.add(this.txtFinalCandyScore);
		this.finalCandyScore.y = game.height / 2 + 200;
		this.finalCandyScore.x = game.width / 2 - this.finalCandyScore.width / 2;

		this.btnReplay.alpha = this.panelScore.alpha = this.finalCandyScore.alpha = 0;

		var self = this;
		
		game.add.tween(self.panelScore).to({ alpha: 1 }, 300, Phaser.Easing.Linear.None, true).onComplete.add(function() {
			game.add.tween(self.btnReplay).to({ alpha: 1 }, 300, Phaser.Easing.Linear.None, true).onComplete.add(function() {
				game.add.tween(self.finalCandyScore).to({ alpha: 1 }, 600, Phaser.Easing.Linear.None, true);
			});
		});

    	
		this.spriteBtnReplay.inputEnabled = true;
		this.spriteBtnReplay.events.onInputDown.add(function() {
			self.spriteBtnReplay.tint = 0xbdbdbd;
		});
		this.spriteBtnReplay.events.onInputUp.add(function() {
			self.spriteBtnReplay.tint = 0xffffff;
			self.restart();
		});
	},

	restart: function() {
		GAME_START = false;
		this.backgroundMusic.stop();
		game.state.start('main');
	}
};



game.state.add('load', gameState.load);
game.state.add('main', gameState.main);

game.state.start('load');