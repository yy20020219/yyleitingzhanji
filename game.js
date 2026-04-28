/**
 * 雷霆战机 - 竖版飞行射击游戏
 * 纯 HTML5 Canvas + 原生 JavaScript 实现
 */

// ==================== 游戏配置 ====================
const GAME_CONFIG = {
    width: 480,
    height: 800,
    playerSpeed: 5,
    maxHealth: 100,
    weaponTypes: {
        NORMAL: { name: '普通弹', damage: 10, speed: 10, fireRate: 200, color: '#00ffff' },
        SPREAD: { name: '散射弹', damage: 8, speed: 8, fireRate: 250, color: '#ff00ff' },
        LASER: { name: '激光', damage: 25, speed: 15, fireRate: 500, color: '#ff0000' }
    },
    enemyTypes: {
        SMALL: { name: '小型敌机', health: 20, speed: 2, score: 100, width: 40, height: 40, color: '#ff6600' },
        MEDIUM: { name: '中型敌机', health: 50, speed: 1.5, score: 300, width: 60, height: 60, color: '#ff3300' },
        BOSS: { name: 'Boss', health: 300, speed: 1, score: 1000, width: 120, height: 120, color: '#990000' }
    },
    powerUpTypes: {
        WEAPON_SPREAD: { name: '散射弹', color: '#ff00ff', type: 'weapon', weaponIndex: 1 },
        WEAPON_LASER: { name: '激光', color: '#ff0000', type: 'weapon', weaponIndex: 2 },
        WEAPON_UPGRADE: { name: '武器升级', color: '#ffff00', type: 'upgrade' },
        HEALTH: { name: '生命恢复', color: '#00ff00', type: 'health' },
        SHIELD: { name: '护盾', color: '#00ffff', type: 'shield' }
    },
    dropRates: {
        SMALL: 0.15,
        MEDIUM: 0.35,
        BOSS: 1.0
    }
};

// ==================== 游戏状态 ====================
const GameState = {
    MENU: 'menu',
    PLAYING: 'playing',
    PAUSED: 'paused',
    GAMEOVER: 'gameover'
};

// ==================== 游戏类 ====================
class Game {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.state = GameState.MENU;
        this.score = 0;
        this.lastTime = 0;
        this.deltaTime = 0;
        
        this.player = null;
        this.bullets = [];
        this.enemyBullets = [];
        this.enemies = [];
        this.powerUps = [];
        this.explosions = [];
        this.particles = [];
        this.stars = [];
        
        this.keys = {};
        this.mouse = { x: 0, y: 0, pressed: false };
        this.isDragging = false;
        
        this.enemySpawnTimer = 0;
        this.bossSpawned = false;
        
        this.init();
        this.setupEventListeners();
        this.createStars();
    }
    
    init() {
        this.ctx.imageSmoothingEnabled = false;
    }
    
    createStars() {
        this.stars = [];
        for (let i = 0; i < 100; i++) {
            this.stars.push({
                x: Math.random() * GAME_CONFIG.width,
                y: Math.random() * GAME_CONFIG.height,
                speed: 0.5 + Math.random() * 2,
                size: 0.5 + Math.random() * 2
            });
        }
    }
    
    setupEventListeners() {
        window.addEventListener('keydown', (e) => {
            this.keys[e.key.toLowerCase()] = true;
            if (e.key === 'p' || e.key === 'P') {
                if (this.state === GameState.PLAYING) {
                    this.pause();
                } else if (this.state === GameState.PAUSED) {
                    this.resume();
                }
            }
            if (e.key === '1') this.switchWeapon(0);
            if (e.key === '2') this.switchWeapon(1);
            if (e.key === '3') this.switchWeapon(2);
        });
        
        window.addEventListener('keyup', (e) => {
            this.keys[e.key.toLowerCase()] = false;
        });
        
        this.canvas.addEventListener('mousedown', (e) => {
            this.mouse.pressed = true;
            const rect = this.canvas.getBoundingClientRect();
            this.mouse.x = (e.clientX - rect.left) * (GAME_CONFIG.width / rect.width);
            this.mouse.y = (e.clientY - rect.top) * (GAME_CONFIG.height / rect.height);
            this.isDragging = true;
        });
        
        this.canvas.addEventListener('mousemove', (e) => {
            if (this.isDragging) {
                const rect = this.canvas.getBoundingClientRect();
                this.mouse.x = (e.clientX - rect.left) * (GAME_CONFIG.width / rect.width);
                this.mouse.y = (e.clientY - rect.top) * (GAME_CONFIG.height / rect.height);
            }
        });
        
        this.canvas.addEventListener('mouseup', () => {
            this.mouse.pressed = false;
            this.isDragging = false;
        });
        
        this.canvas.addEventListener('mouseleave', () => {
            this.mouse.pressed = false;
            this.isDragging = false;
        });
        
        this.canvas.addEventListener('touchstart', (e) => {
            e.preventDefault();
            const touch = e.touches[0];
            const rect = this.canvas.getBoundingClientRect();
            this.mouse.x = (touch.clientX - rect.left) * (GAME_CONFIG.width / rect.width);
            this.mouse.y = (touch.clientY - rect.top) * (GAME_CONFIG.height / rect.height);
            this.isDragging = true;
        });
        
        this.canvas.addEventListener('touchmove', (e) => {
            e.preventDefault();
            if (this.isDragging) {
                const touch = e.touches[0];
                const rect = this.canvas.getBoundingClientRect();
                this.mouse.x = (touch.clientX - rect.left) * (GAME_CONFIG.width / rect.width);
                this.mouse.y = (touch.clientY - rect.top) * (GAME_CONFIG.height / rect.height);
            }
        });
        
        this.canvas.addEventListener('touchend', (e) => {
            e.preventDefault();
            this.isDragging = false;
        });
        
        document.getElementById('startBtn').addEventListener('click', () => this.start());
        document.getElementById('pauseBtn').addEventListener('click', () => this.pause());
        document.getElementById('resumeBtn').addEventListener('click', () => this.resume());
        document.getElementById('restartBtn').addEventListener('click', () => this.restart());
        document.getElementById('restartBtnPause').addEventListener('click', () => this.restart());
        document.getElementById('menuBtn').addEventListener('click', () => this.goToMenu());
    }
    
    start() {
        this.state = GameState.PLAYING;
        this.score = 0;
        this.bullets = [];
        this.enemyBullets = [];
        this.enemies = [];
        this.powerUps = [];
        this.explosions = [];
        this.particles = [];
        this.enemySpawnTimer = 0;
        this.bossSpawned = false;
        
        this.player = new Player(
            GAME_CONFIG.width / 2,
            GAME_CONFIG.height - 100
        );
        
        this.hideAllScreens();
        document.getElementById('gameInfo').classList.remove('hidden');
        this.updateUI();
        
        this.lastTime = performance.now();
        this.gameLoop();
    }
    
    pause() {
        if (this.state === GameState.PLAYING) {
            this.state = GameState.PAUSED;
            document.getElementById('pauseScreen').classList.remove('hidden');
        }
    }
    
    resume() {
        if (this.state === GameState.PAUSED) {
            this.state = GameState.PLAYING;
            document.getElementById('pauseScreen').classList.add('hidden');
            this.lastTime = performance.now();
            this.gameLoop();
        }
    }
    
    restart() {
        this.hideAllScreens();
        this.start();
    }
    
    goToMenu() {
        this.state = GameState.MENU;
        this.hideAllScreens();
        document.getElementById('startScreen').classList.remove('hidden');
    }
    
    gameOver() {
        this.state = GameState.GAMEOVER;
        document.getElementById('finalScoreValue').textContent = this.score;
        document.getElementById('gameOverScreen').classList.remove('hidden');
        document.getElementById('gameInfo').classList.add('hidden');
    }
    
    hideAllScreens() {
        document.getElementById('startScreen').classList.add('hidden');
        document.getElementById('pauseScreen').classList.add('hidden');
        document.getElementById('gameOverScreen').classList.add('hidden');
        document.getElementById('gameInfo').classList.add('hidden');
    }
    
    switchWeapon(index) {
        if (this.player) {
            this.player.switchWeapon(index);
            this.updateUI();
        }
    }
    
    updateUI() {
        document.getElementById('scoreValue').textContent = this.score;
        
        const healthPercent = (this.player.health / GAME_CONFIG.maxHealth) * 100;
        document.getElementById('healthFill').style.width = healthPercent + '%';
        
        const weaponTypes = Object.keys(GAME_CONFIG.weaponTypes);
        document.getElementById('weaponType').textContent = 
            GAME_CONFIG.weaponTypes[weaponTypes[this.player.currentWeaponIndex]].name;
        
        const weaponLevel = this.player.weaponLevels[this.player.currentWeaponIndex];
        document.getElementById('weaponLevel').textContent = 'Lv.' + weaponLevel;
        
        const shieldStatus = document.getElementById('shieldStatus');
        if (this.player.shieldActive) {
            shieldStatus.classList.remove('hidden');
        } else {
            shieldStatus.classList.add('hidden');
        }
    }
    
    gameLoop(currentTime = performance.now()) {
        if (this.state !== GameState.PLAYING) return;
        
        this.deltaTime = currentTime - this.lastTime;
        this.lastTime = currentTime;
        
        this.update();
        this.render();
        
        requestAnimationFrame((t) => this.gameLoop(t));
    }
    
    update() {
        this.updateStars();
        this.player.update(this.keys, this.mouse, this.isDragging, this.deltaTime);
        this.player.shoot(this.bullets, this.deltaTime);
        
        this.spawnEnemies();
        this.updateEnemies();
        this.updatePowerUps();
        this.updateBullets();
        this.updateEnemyBullets();
        this.updateExplosions();
        this.updateParticles();
        this.checkCollisions();
        
        if (this.player.health <= 0) {
            this.gameOver();
        }
        
        this.updateUI();
    }
    
    updateStars() {
        for (let star of this.stars) {
            star.y += star.speed;
            if (star.y > GAME_CONFIG.height) {
                star.y = 0;
                star.x = Math.random() * GAME_CONFIG.width;
            }
        }
    }
    
    spawnEnemies() {
        this.enemySpawnTimer += this.deltaTime;
        
        let spawnInterval = 2000;
        if (this.score > 1000) spawnInterval = 1500;
        if (this.score > 3000) spawnInterval = 1000;
        if (this.score > 5000) spawnInterval = 800;
        
        if (this.enemySpawnTimer >= spawnInterval) {
            this.enemySpawnTimer = 0;
            
            let type = 'SMALL';
            const rand = Math.random();
            
            if (this.score > 2000 && rand > 0.7) {
                type = 'MEDIUM';
            }
            
            if (this.score > 0 && this.score % 5000 < 100 && !this.bossSpawned && this.score > 0) {
                type = 'BOSS';
                this.bossSpawned = true;
                setTimeout(() => this.bossSpawned = false, 10000);
            }
            
            this.enemies.push(new Enemy(
                Math.random() * (GAME_CONFIG.width - GAME_CONFIG.enemyTypes[type].width),
                -GAME_CONFIG.enemyTypes[type].height,
                type
            ));
        }
    }
    
    updateEnemies() {
        for (let i = this.enemies.length - 1; i >= 0; i--) {
            const enemy = this.enemies[i];
            enemy.update(this.deltaTime, this.player);
            
            enemy.shoot(this.enemyBullets, this.deltaTime, this.player);
            
            if (enemy.y > GAME_CONFIG.height || enemy.health <= 0) {
                if (enemy.health <= 0) {
                    this.score += enemy.score;
                    this.createExplosion(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2, enemy.type);
                    this.createParticles(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2, enemy.color);
                    
                    this.tryDropPowerUp(enemy);
                }
                this.enemies.splice(i, 1);
            }
        }
    }
    
    tryDropPowerUp(enemy) {
        const dropRate = GAME_CONFIG.dropRates[enemy.type] || 0.2;
        
        if (Math.random() < dropRate) {
            const powerUpTypes = Object.keys(GAME_CONFIG.powerUpTypes);
            const randomType = powerUpTypes[Math.floor(Math.random() * powerUpTypes.length)];
            
            const powerUp = new PowerUp(
                enemy.x + enemy.width / 2 - 15,
                enemy.y + enemy.height / 2,
                randomType
            );
            
            this.powerUps.push(powerUp);
        }
    }
    
    updatePowerUps() {
        for (let i = this.powerUps.length - 1; i >= 0; i--) {
            const powerUp = this.powerUps[i];
            powerUp.update(this.deltaTime);
            
            if (powerUp.y > GAME_CONFIG.height + 50) {
                this.powerUps.splice(i, 1);
            }
        }
    }
    
    updateBullets() {
        for (let i = this.bullets.length - 1; i >= 0; i--) {
            const bullet = this.bullets[i];
            bullet.update(this.deltaTime);
            
            if (bullet.y < -50 || bullet.x < -50 || bullet.x > GAME_CONFIG.width + 50) {
                this.bullets.splice(i, 1);
            }
        }
    }
    
    updateEnemyBullets() {
        for (let i = this.enemyBullets.length - 1; i >= 0; i--) {
            const bullet = this.enemyBullets[i];
            bullet.update(this.deltaTime);
            
            if (bullet.y > GAME_CONFIG.height + 50 || bullet.x < -50 || bullet.x > GAME_CONFIG.width + 50) {
                this.enemyBullets.splice(i, 1);
            }
        }
    }
    
    updateExplosions() {
        for (let i = this.explosions.length - 1; i >= 0; i--) {
            const explosion = this.explosions[i];
            explosion.update(this.deltaTime);
            
            if (explosion.finished) {
                this.explosions.splice(i, 1);
            }
        }
    }
    
    updateParticles() {
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const particle = this.particles[i];
            particle.update(this.deltaTime);
            
            if (particle.life <= 0) {
                this.particles.splice(i, 1);
            }
        }
    }
    
    checkCollisions() {
        for (let i = this.bullets.length - 1; i >= 0; i--) {
            const bullet = this.bullets[i];
            
            for (let j = this.enemies.length - 1; j >= 0; j--) {
                const enemy = this.enemies[j];
                
                if (this.isColliding(bullet, enemy)) {
                    enemy.takeDamage(bullet.damage);
                    this.createParticles(bullet.x, bullet.y, bullet.color);
                    this.bullets.splice(i, 1);
                    break;
                }
            }
        }
        
        for (let i = this.enemyBullets.length - 1; i >= 0; i--) {
            const bullet = this.enemyBullets[i];
            
            if (this.isColliding(bullet, this.player)) {
                this.player.takeDamage(bullet.damage);
                this.createParticles(bullet.x, bullet.y, bullet.color);
                this.enemyBullets.splice(i, 1);
            }
        }
        
        for (let i = this.enemies.length - 1; i >= 0; i--) {
            const enemy = this.enemies[i];
            
            if (this.isColliding(enemy, this.player)) {
                this.player.takeDamage(30);
                enemy.health = 0;
                this.createExplosion(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2, enemy.type);
            }
        }
        
        this.checkPowerUpCollisions();
    }
    
    checkPowerUpCollisions() {
        for (let i = this.powerUps.length - 1; i >= 0; i--) {
            const powerUp = this.powerUps[i];
            
            if (this.isColliding(powerUp, this.player)) {
                this.applyPowerUp(powerUp);
                this.createParticles(powerUp.x + powerUp.width / 2, powerUp.y + powerUp.height / 2, powerUp.config.color);
                this.powerUps.splice(i, 1);
            }
        }
    }
    
    applyPowerUp(powerUp) {
        const config = powerUp.config;
        
        switch (config.type) {
            case 'weapon':
                this.player.switchWeapon(config.weaponIndex);
                break;
            case 'upgrade':
                this.player.upgradeWeapon();
                break;
            case 'health':
                this.player.health = Math.min(this.player.health + 30, GAME_CONFIG.maxHealth);
                break;
            case 'shield':
                this.player.activateShield();
                break;
        }
        
        this.updateUI();
    }
    
    isColliding(a, b) {
        return a.x < b.x + b.width &&
               a.x + a.width > b.x &&
               a.y < b.y + b.height &&
               a.y + a.height > b.y;
    }
    
    createExplosion(x, y, type) {
        this.explosions.push(new Explosion(x, y, type));
    }
    
    createParticles(x, y, color) {
        const particleCount = 8;
        for (let i = 0; i < particleCount; i++) {
            this.particles.push(new Particle(x, y, color));
        }
    }
    
    render() {
        this.ctx.fillStyle = '#000011';
        this.ctx.fillRect(0, 0, GAME_CONFIG.width, GAME_CONFIG.height);
        
        this.renderStars();
        
        for (let bullet of this.bullets) {
            bullet.render(this.ctx);
        }
        
        for (let bullet of this.enemyBullets) {
            bullet.render(this.ctx);
        }
        
        for (let enemy of this.enemies) {
            enemy.render(this.ctx);
        }
        
        for (let powerUp of this.powerUps) {
            powerUp.render(this.ctx);
        }
        
        this.player.render(this.ctx);
        
        for (let explosion of this.explosions) {
            explosion.render(this.ctx);
        }
        
        for (let particle of this.particles) {
            particle.render(this.ctx);
        }
    }
    
    renderStars() {
        this.ctx.fillStyle = '#ffffff';
        for (let star of this.stars) {
            this.ctx.globalAlpha = 0.3 + Math.random() * 0.5;
            this.ctx.beginPath();
            this.ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
            this.ctx.fill();
        }
        this.ctx.globalAlpha = 1;
    }
}

// ==================== 玩家类 ====================
class Player {
    constructor(x, y) {
        this.x = x - 25;
        this.y = y;
        this.width = 50;
        this.height = 60;
        this.health = GAME_CONFIG.maxHealth;
        this.speed = GAME_CONFIG.playerSpeed;
        this.currentWeaponIndex = 0;
        this.weaponTypes = Object.keys(GAME_CONFIG.weaponTypes);
        this.lastShotTime = 0;
        this.invincibleTimer = 0;
        this.invincibleDuration = 1500;
        
        this.weaponLevels = [1, 1, 1];
        this.maxWeaponLevel = 5;
        
        this.shieldActive = false;
        this.shieldTimer = 0;
        this.shieldDuration = 8000;
    }
    
    switchWeapon(index) {
        if (index >= 0 && index < this.weaponTypes.length) {
            this.currentWeaponIndex = index;
        }
    }
    
    upgradeWeapon() {
        if (this.weaponLevels[this.currentWeaponIndex] < this.maxWeaponLevel) {
            this.weaponLevels[this.currentWeaponIndex]++;
        }
    }
    
    activateShield() {
        this.shieldActive = true;
        this.shieldTimer = this.shieldDuration;
    }
    
    update(keys, mouse, isDragging, deltaTime) {
        if (this.invincibleTimer > 0) {
            this.invincibleTimer -= deltaTime;
        }
        
        if (this.shieldActive) {
            this.shieldTimer -= deltaTime;
            if (this.shieldTimer <= 0) {
                this.shieldActive = false;
            }
        }
        
        if (isDragging) {
            const targetX = mouse.x - this.width / 2;
            const targetY = mouse.y - this.height / 2;
            
            this.x += (targetX - this.x) * 0.15;
            this.y += (targetY - this.y) * 0.15;
        } else {
            if (keys['w'] || keys['arrowup']) this.y -= this.speed;
            if (keys['s'] || keys['arrowdown']) this.y += this.speed;
            if (keys['a'] || keys['arrowleft']) this.x -= this.speed;
            if (keys['d'] || keys['arrowright']) this.x += this.speed;
        }
        
        this.x = Math.max(0, Math.min(GAME_CONFIG.width - this.width, this.x));
        this.y = Math.max(0, Math.min(GAME_CONFIG.height - this.height, this.y));
    }
    
    shoot(bullets, deltaTime) {
        const weaponType = GAME_CONFIG.weaponTypes[this.weaponTypes[this.currentWeaponIndex]];
        const weaponLevel = this.weaponLevels[this.currentWeaponIndex];
        
        const fireRateMultiplier = 1 - (weaponLevel - 1) * 0.1;
        const actualFireRate = weaponType.fireRate * fireRateMultiplier;
        
        if (Date.now() - this.lastShotTime >= actualFireRate) {
            this.lastShotTime = Date.now();
            
            const bulletX = this.x + this.width / 2;
            const bulletY = this.y;
            const damage = weaponType.damage * (1 + (weaponLevel - 1) * 0.2);
            
            switch (this.weaponTypes[this.currentWeaponIndex]) {
                case 'NORMAL':
                    bullets.push(new Bullet(bulletX - 3, bulletY, 0, -weaponType.speed, damage, weaponType.color, 'normal'));
                    
                    if (weaponLevel >= 2) {
                        bullets.push(new Bullet(bulletX - 18, bulletY + 10, 0, -weaponType.speed, damage * 0.8, weaponType.color, 'normal'));
                        bullets.push(new Bullet(bulletX + 12, bulletY + 10, 0, -weaponType.speed, damage * 0.8, weaponType.color, 'normal'));
                    }
                    
                    if (weaponLevel >= 3) {
                        bullets.push(new Bullet(bulletX - 3, bulletY, -1, -weaponType.speed, damage * 0.7, weaponType.color, 'normal'));
                        bullets.push(new Bullet(bulletX - 3, bulletY, 1, -weaponType.speed, damage * 0.7, weaponType.color, 'normal'));
                    }
                    
                    if (weaponLevel >= 4) {
                        bullets.push(new Bullet(bulletX - 18, bulletY + 10, -1, -weaponType.speed, damage * 0.6, weaponType.color, 'normal'));
                        bullets.push(new Bullet(bulletX + 12, bulletY + 10, 1, -weaponType.speed, damage * 0.6, weaponType.color, 'normal'));
                    }
                    
                    if (weaponLevel >= 5) {
                        bullets.push(new Bullet(bulletX - 3, bulletY, -2, -weaponType.speed * 0.95, damage * 0.5, weaponType.color, 'normal'));
                        bullets.push(new Bullet(bulletX - 3, bulletY, 2, -weaponType.speed * 0.95, damage * 0.5, weaponType.color, 'normal'));
                    }
                    break;
                    
                case 'SPREAD':
                    bullets.push(new Bullet(bulletX - 3, bulletY, 0, -weaponType.speed, damage, weaponType.color, 'normal'));
                    bullets.push(new Bullet(bulletX - 3, bulletY, -2, -weaponType.speed, damage, weaponType.color, 'normal'));
                    bullets.push(new Bullet(bulletX - 3, bulletY, 2, -weaponType.speed, damage, weaponType.color, 'normal'));
                    
                    if (weaponLevel >= 2) {
                        bullets.push(new Bullet(bulletX - 3, bulletY, -4, -weaponType.speed * 0.9, damage * 0.8, weaponType.color, 'normal'));
                        bullets.push(new Bullet(bulletX - 3, bulletY, 4, -weaponType.speed * 0.9, damage * 0.8, weaponType.color, 'normal'));
                    }
                    
                    if (weaponLevel >= 3) {
                        bullets.push(new Bullet(bulletX - 3, bulletY, -6, -weaponType.speed * 0.85, damage * 0.7, weaponType.color, 'normal'));
                        bullets.push(new Bullet(bulletX - 3, bulletY, 6, -weaponType.speed * 0.85, damage * 0.7, weaponType.color, 'normal'));
                    }
                    
                    if (weaponLevel >= 4) {
                        bullets.push(new Bullet(bulletX - 18, bulletY + 10, 0, -weaponType.speed, damage * 0.6, weaponType.color, 'normal'));
                        bullets.push(new Bullet(bulletX + 12, bulletY + 10, 0, -weaponType.speed, damage * 0.6, weaponType.color, 'normal'));
                    }
                    
                    if (weaponLevel >= 5) {
                        bullets.push(new Bullet(bulletX - 18, bulletY + 10, -2, -weaponType.speed * 0.9, damage * 0.5, weaponType.color, 'normal'));
                        bullets.push(new Bullet(bulletX + 12, bulletY + 10, 2, -weaponType.speed * 0.9, damage * 0.5, weaponType.color, 'normal'));
                    }
                    break;
                    
                case 'LASER':
                    bullets.push(new Bullet(bulletX - 5, bulletY, 0, -weaponType.speed, damage, weaponType.color, 'laser'));
                    
                    if (weaponLevel >= 2) {
                        bullets.push(new Bullet(bulletX - 20, bulletY + 15, 0, -weaponType.speed, damage * 0.8, weaponType.color, 'laser'));
                        bullets.push(new Bullet(bulletX + 10, bulletY + 15, 0, -weaponType.speed, damage * 0.8, weaponType.color, 'laser'));
                    }
                    
                    if (weaponLevel >= 3) {
                        bullets.push(new Bullet(bulletX - 5, bulletY, -1, -weaponType.speed, damage * 0.7, weaponType.color, 'laser'));
                        bullets.push(new Bullet(bulletX - 5, bulletY, 1, -weaponType.speed, damage * 0.7, weaponType.color, 'laser'));
                    }
                    
                    if (weaponLevel >= 4) {
                        bullets.push(new Bullet(bulletX - 20, bulletY + 15, -0.5, -weaponType.speed, damage * 0.6, weaponType.color, 'laser'));
                        bullets.push(new Bullet(bulletX + 10, bulletY + 15, 0.5, -weaponType.speed, damage * 0.6, weaponType.color, 'laser'));
                    }
                    
                    if (weaponLevel >= 5) {
                        bullets.push(new Bullet(bulletX - 35, bulletY + 25, 0, -weaponType.speed * 0.95, damage * 0.5, weaponType.color, 'laser'));
                        bullets.push(new Bullet(bulletX + 25, bulletY + 25, 0, -weaponType.speed * 0.95, damage * 0.5, weaponType.color, 'laser'));
                    }
                    break;
            }
        }
    }
    
    takeDamage(amount) {
        if (this.shieldActive) {
            this.shieldTimer -= 1500;
            if (this.shieldTimer <= 0) {
                this.shieldActive = false;
            }
            return;
        }
        
        if (this.invincibleTimer <= 0) {
            this.health -= amount;
            this.invincibleTimer = this.invincibleDuration;
        }
    }
    
    render(ctx) {
        if (this.invincibleTimer > 0 && Math.floor(this.invincibleTimer / 100) % 2 === 0) {
            ctx.globalAlpha = 0.5;
        }
        
        if (this.shieldActive) {
            ctx.save();
            ctx.translate(this.x + this.width / 2, this.y + this.height / 2);
            ctx.strokeStyle = '#00ffff';
            ctx.lineWidth = 3;
            ctx.shadowColor = '#00ffff';
            ctx.shadowBlur = 20;
            ctx.globalAlpha = 0.6 + Math.sin(Date.now() * 0.005) * 0.2;
            
            ctx.beginPath();
            ctx.arc(0, 0, this.width * 0.9, 0, Math.PI * 2);
            ctx.stroke();
            
            ctx.shadowBlur = 0;
            ctx.restore();
        }
        
        ctx.save();
        ctx.translate(this.x + this.width / 2, this.y + this.height / 2);
        
        ctx.fillStyle = '#00ffff';
        ctx.beginPath();
        ctx.moveTo(0, -this.height / 2);
        ctx.lineTo(-this.width / 2, this.height / 2);
        ctx.lineTo(-this.width / 4, this.height / 3);
        ctx.lineTo(0, this.height / 2);
        ctx.lineTo(this.width / 4, this.height / 3);
        ctx.lineTo(this.width / 2, this.height / 2);
        ctx.closePath();
        ctx.fill();
        
        ctx.fillStyle = '#0088aa';
        ctx.beginPath();
        ctx.moveTo(0, -this.height / 3);
        ctx.lineTo(-this.width / 6, this.height / 4);
        ctx.lineTo(this.width / 6, this.height / 4);
        ctx.closePath();
        ctx.fill();
        
        ctx.fillStyle = '#00ffff';
        ctx.shadowColor = '#00ffff';
        ctx.shadowBlur = 15;
        ctx.beginPath();
        ctx.arc(0, -this.height / 4, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        
        const weaponLevel = this.weaponLevels[this.currentWeaponIndex];
        if (weaponLevel > 1) {
            ctx.fillStyle = '#ffff00';
            ctx.shadowColor = '#ffff00';
            ctx.shadowBlur = 10;
            ctx.font = 'bold 10px Arial';
            ctx.textAlign = 'center';
            ctx.fillText('Lv.' + weaponLevel, 0, -this.height / 4 + 12);
            ctx.shadowBlur = 0;
        }
        
        const flameOffset = Math.random() * 10;
        ctx.fillStyle = '#ff6600';
        ctx.beginPath();
        ctx.moveTo(-10, this.height / 2);
        ctx.lineTo(0, this.height / 2 + 15 + flameOffset);
        ctx.lineTo(10, this.height / 2);
        ctx.closePath();
        ctx.fill();
        
        ctx.fillStyle = '#ffff00';
        ctx.beginPath();
        ctx.moveTo(-5, this.height / 2);
        ctx.lineTo(0, this.height / 2 + 10 + flameOffset / 2);
        ctx.lineTo(5, this.height / 2);
        ctx.closePath();
        ctx.fill();
        
        ctx.restore();
        ctx.globalAlpha = 1;
    }
}

// ==================== 子弹类 ====================
class Bullet {
    constructor(x, y, vx, vy, damage, color, type = 'normal') {
        this.x = x;
        this.y = y;
        this.vx = vx;
        this.vy = vy;
        this.damage = damage;
        this.color = color;
        this.type = type;
        
        if (type === 'laser') {
            this.width = 10;
            this.height = 40;
        } else {
            this.width = 6;
            this.height = 15;
        }
    }
    
    update(deltaTime) {
        this.x += this.vx;
        this.y += this.vy;
    }
    
    render(ctx) {
        ctx.save();
        ctx.shadowColor = this.color;
        ctx.shadowBlur = 10;
        
        if (this.type === 'laser') {
            ctx.fillStyle = this.color;
            ctx.fillRect(this.x, this.y, this.width, this.height);
            
            ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
            ctx.fillRect(this.x + 2, this.y, this.width - 4, this.height);
        } else {
            ctx.fillStyle = this.color;
            ctx.beginPath();
            ctx.ellipse(this.x + this.width / 2, this.y + this.height / 2, 
                       this.width / 2, this.height / 2, 0, 0, Math.PI * 2);
            ctx.fill();
        }
        
        ctx.shadowBlur = 0;
        ctx.restore();
    }
}

// ==================== 敌人类 ====================
class Enemy {
    constructor(x, y, type) {
        this.x = x;
        this.y = y;
        this.type = type;
        this.config = GAME_CONFIG.enemyTypes[type];
        this.width = this.config.width;
        this.height = this.config.height;
        this.health = this.config.health;
        this.speed = this.config.speed;
        this.score = this.config.score;
        this.color = this.config.color;
        this.lastShotTime = 0;
        this.shootInterval = type === 'BOSS' ? 1000 : 2000;
        this.movePattern = Math.floor(Math.random() * 3);
        this.moveTimer = 0;
        this.direction = Math.random() > 0.5 ? 1 : -1;
    }
    
    update(deltaTime, player) {
        this.moveTimer += deltaTime;
        
        switch (this.movePattern) {
            case 0:
                this.y += this.speed;
                break;
            case 1:
                this.y += this.speed;
                this.x += Math.sin(this.moveTimer * 0.003) * 2;
                break;
            case 2:
                this.y += this.speed;
                this.x += this.direction * 1.5;
                if (this.x <= 0 || this.x >= GAME_CONFIG.width - this.width) {
                    this.direction *= -1;
                }
                break;
        }
        
        this.x = Math.max(0, Math.min(GAME_CONFIG.width - this.width, this.x));
    }
    
    shoot(bullets, deltaTime, player) {
        if (Date.now() - this.lastShotTime >= this.shootInterval && this.y > 0) {
            this.lastShotTime = Date.now();
            
            const bulletX = this.x + this.width / 2;
            const bulletY = this.y + this.height;
            
            if (this.type === 'BOSS') {
                bullets.push(new Bullet(bulletX - 3, bulletY, -3, 4, 15, '#ff0000', 'normal'));
                bullets.push(new Bullet(bulletX - 3, bulletY, 0, 4, 15, '#ff0000', 'normal'));
                bullets.push(new Bullet(bulletX - 3, bulletY, 3, 4, 15, '#ff0000', 'normal'));
            } else {
                bullets.push(new Bullet(bulletX - 3, bulletY, 0, 4, 10, '#ff6600', 'normal'));
            }
        }
    }
    
    takeDamage(amount) {
        this.health -= amount;
    }
    
    render(ctx) {
        ctx.save();
        ctx.translate(this.x + this.width / 2, this.y + this.height / 2);
        
        if (this.type === 'SMALL') {
            ctx.fillStyle = this.color;
            ctx.beginPath();
            ctx.moveTo(0, -this.height / 2);
            ctx.lineTo(-this.width / 2, this.height / 2);
            ctx.lineTo(this.width / 2, this.height / 2);
            ctx.closePath();
            ctx.fill();
            
            ctx.fillStyle = '#ffcc00';
            ctx.beginPath();
            ctx.arc(0, 0, 5, 0, Math.PI * 2);
            ctx.fill();
        } else if (this.type === 'MEDIUM') {
            ctx.fillStyle = this.color;
            ctx.beginPath();
            ctx.moveTo(0, -this.height / 2);
            ctx.lineTo(-this.width / 2, 0);
            ctx.lineTo(-this.width / 3, this.height / 2);
            ctx.lineTo(this.width / 3, this.height / 2);
            ctx.lineTo(this.width / 2, 0);
            ctx.closePath();
            ctx.fill();
            
            ctx.fillStyle = '#ffcc00';
            ctx.beginPath();
            ctx.arc(0, 0, 8, 0, Math.PI * 2);
            ctx.fill();
            
            ctx.fillStyle = '#ffcc00';
            ctx.beginPath();
            ctx.arc(-this.width / 4, 0, 4, 0, Math.PI * 2);
            ctx.fill();
            
            ctx.fillStyle = '#ffcc00';
            ctx.beginPath();
            ctx.arc(this.width / 4, 0, 4, 0, Math.PI * 2);
            ctx.fill();
        } else if (this.type === 'BOSS') {
            ctx.fillStyle = this.color;
            ctx.beginPath();
            ctx.moveTo(0, -this.height / 2);
            ctx.lineTo(-this.width / 2, -this.height / 4);
            ctx.lineTo(-this.width / 2, this.height / 4);
            ctx.lineTo(-this.width / 4, this.height / 2);
            ctx.lineTo(this.width / 4, this.height / 2);
            ctx.lineTo(this.width / 2, this.height / 4);
            ctx.lineTo(this.width / 2, -this.height / 4);
            ctx.closePath();
            ctx.fill();
            
            ctx.fillStyle = '#ff3333';
            ctx.beginPath();
            ctx.arc(0, 0, 20, 0, Math.PI * 2);
            ctx.fill();
            
            ctx.fillStyle = '#ff6600';
            ctx.beginPath();
            ctx.arc(0, 0, 10, 0, Math.PI * 2);
            ctx.fill();
            
            ctx.fillStyle = '#ff3333';
            for (let i = -2; i <= 2; i++) {
                if (i !== 0) {
                    ctx.beginPath();
                    ctx.arc(i * 20, -this.height / 4, 6, 0, Math.PI * 2);
                    ctx.fill();
                }
            }
            
            const healthPercent = this.health / this.config.health;
            ctx.fillStyle = '#333';
            ctx.fillRect(-this.width / 2, -this.height / 2 - 15, this.width, 8);
            ctx.fillStyle = healthPercent > 0.5 ? '#00ff00' : healthPercent > 0.25 ? '#ffff00' : '#ff0000';
            ctx.fillRect(-this.width / 2, -this.height / 2 - 15, this.width * healthPercent, 8);
        }
        
        ctx.restore();
    }
}

// ==================== 爆炸特效类 ====================
class Explosion {
    constructor(x, y, type) {
        this.x = x;
        this.y = y;
        this.type = type;
        this.frame = 0;
        this.maxFrames = 20;
        this.finished = false;
        this.radius = type === 'BOSS' ? 80 : type === 'MEDIUM' ? 50 : 30;
    }
    
    update(deltaTime) {
        this.frame++;
        if (this.frame >= this.maxFrames) {
            this.finished = true;
        }
    }
    
    render(ctx) {
        const progress = this.frame / this.maxFrames;
        const currentRadius = this.radius * progress;
        const alpha = 1 - progress;
        
        ctx.save();
        ctx.globalAlpha = alpha;
        
        ctx.fillStyle = '#ff6600';
        ctx.beginPath();
        ctx.arc(this.x, this.y, currentRadius, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.fillStyle = '#ffff00';
        ctx.beginPath();
        ctx.arc(this.x, this.y, currentRadius * 0.6, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(this.x, this.y, currentRadius * 0.3, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.restore();
    }
}

// ==================== 粒子类 ====================
class Particle {
    constructor(x, y, color) {
        this.x = x;
        this.y = y;
        this.color = color;
        this.size = 2 + Math.random() * 4;
        this.speedX = (Math.random() - 0.5) * 6;
        this.speedY = (Math.random() - 0.5) * 6;
        this.life = 1;
        this.decay = 0.02 + Math.random() * 0.02;
    }
    
    update(deltaTime) {
        this.x += this.speedX;
        this.y += this.speedY;
        this.life -= this.decay;
        this.speedX *= 0.98;
        this.speedY *= 0.98;
    }
    
    render(ctx) {
        ctx.save();
        ctx.globalAlpha = this.life;
        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size * this.life, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
}

// ==================== 道具类 ====================
class PowerUp {
    constructor(x, y, type) {
        this.x = x;
        this.y = y;
        this.type = type;
        this.config = GAME_CONFIG.powerUpTypes[type];
        this.width = 30;
        this.height = 30;
        this.speed = 2;
        this.rotation = 0;
        this.pulseTimer = 0;
    }
    
    update(deltaTime) {
        this.y += this.speed;
        this.rotation += 0.05;
        this.pulseTimer += deltaTime;
    }
    
    render(ctx) {
        ctx.save();
        ctx.translate(this.x + this.width / 2, this.y + this.height / 2);
        ctx.rotate(this.rotation);
        
        const pulse = 1 + Math.sin(this.pulseTimer * 0.005) * 0.1;
        ctx.scale(pulse, pulse);
        
        ctx.shadowColor = this.config.color;
        ctx.shadowBlur = 15;
        
        ctx.fillStyle = this.config.color;
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
            const angle = (i * Math.PI * 2) / 6 - Math.PI / 2;
            const x = Math.cos(angle) * (this.width / 2);
            const y = Math.sin(angle) * (this.height / 2);
            if (i === 0) {
                ctx.moveTo(x, y);
            } else {
                ctx.lineTo(x, y);
            }
        }
        ctx.closePath();
        ctx.fill();
        
        ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
            const angle = (i * Math.PI * 2) / 6 - Math.PI / 2;
            const x = Math.cos(angle) * (this.width / 4);
            const y = Math.sin(angle) * (this.height / 4);
            if (i === 0) {
                ctx.moveTo(x, y);
            } else {
                ctx.lineTo(x, y);
            }
        }
        ctx.closePath();
        ctx.fill();
        
        ctx.fillStyle = this.config.color;
        ctx.font = 'bold 12px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        
        let icon = '';
        switch (this.config.type) {
            case 'weapon':
                icon = 'W';
                break;
            case 'upgrade':
                icon = '↑';
                break;
            case 'health':
                icon = '+';
                break;
            case 'shield':
                icon = 'S';
                break;
        }
        
        ctx.fillText(icon, 0, 0);
        
        ctx.shadowBlur = 0;
        ctx.restore();
    }
}

// ==================== 启动游戏 ====================
window.addEventListener('load', () => {
    const game = new Game();
});
