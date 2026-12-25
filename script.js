// ============== CẤU HÌNH ==============
// 🔴 THAY LINK NÀY BẰNG LINK LINK4M CỦA BẠN 🔴
const MY_LINK4M = "https://link4m.co/st?api=6aa799491ced340acd2ee9cc&url=yourdestinationlink.com";
const SECRET_CODE = "GUNDAM2026";

// ============== DỮ LIỆU NGƯỜI CHƠI ==============
let player = JSON.parse(localStorage.getItem('player')) || {
    coins: 0,
    weapon: 'luc_thuong',
    weapons: ['luc_thuong'],
    godGun: false
};

const WEAPONS = {
    luc_thuong: { name: 'Lục thường', damage: 10, price: 0 },
    shotgun: { name: 'Shotgun', damage: 25, price: 500 },
    ak47: { name: 'AK-47', damage: 40, price: 2000 },
    laser: { name: 'Laser Gun', damage: 80, price: 8000 },
    god_gun: { name: '🔥 SÚNG THẦN CÔNG 🔥', damage: 200, price: -1 }
};

// ============== GAME STATE ==============
let game = {
    running: false,
    coins: 0,
    hp: 100,
    bullets: [],
    enemies: [],
    boss: null,
    frame: 0,
    playerX: 200,
    playerY: 450,
    canvasWidth: 400,
    canvasHeight: 500
};

// ============== CANVAS SETUP ==============
const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');

function resizeCanvas() {
    const maxWidth = Math.min(window.innerWidth - 40, 400);
    canvas.width = maxWidth;
    canvas.height = maxWidth * 1.25;
    game.canvasWidth = canvas.width;
    game.canvasHeight = canvas.height;
    game.playerY = canvas.height - 50;
    if (game.playerX > canvas.width - 20) {
        game.playerX = canvas.width / 2;
    }
}

resizeCanvas();
window.addEventListener('resize', resizeCanvas);

// ============== ĐIỀU KHIỂN CẢM ỨNG ==============
let moveLeft = false;
let moveRight = false;
let shooting = false;

const btnLeft = document.getElementById('btn-left');
const btnRight = document.getElementById('btn-right');
const btnShoot = document.getElementById('btn-shoot');

// Nút trái
btnLeft.addEventListener('touchstart', (e) => { e.preventDefault(); moveLeft = true; });
btnLeft.addEventListener('touchend', (e) => { e.preventDefault(); moveLeft = false; });
btnLeft.addEventListener('mousedown', () => moveLeft = true);
btnLeft.addEventListener('mouseup', () => moveLeft = false);
btnLeft.addEventListener('mouseleave', () => moveLeft = false);

// Nút phải
btnRight.addEventListener('touchstart', (e) => { e.preventDefault(); moveRight = true; });
btnRight.addEventListener('touchend', (e) => { e.preventDefault(); moveRight = false; });
btnRight.addEventListener('mousedown', () => moveRight = true);
btnRight.addEventListener('mouseup', () => moveRight = false);
btnRight.addEventListener('mouseleave', () => moveRight = false);

// Nút bắn (bắn liên tục khi giữ)
btnShoot.addEventListener('touchstart', (e) => { e.preventDefault(); shooting = true; });
btnShoot.addEventListener('touchend', (e) => { e.preventDefault(); shooting = false; });
btnShoot.addEventListener('mousedown', () => shooting = true);
btnShoot.addEventListener('mouseup', () => shooting = false);
btnShoot.addEventListener('mouseleave', () => shooting = false);

// Điều khiển bàn phím (cho máy tính)
document.addEventListener('keydown', e => {
    if (!game.running) return;
    if (e.key === 'ArrowLeft') moveLeft = true;
    if (e.key === 'ArrowRight') moveRight = true;
    if (e.key === ' ') shooting = true;
});

document.addEventListener('keyup', e => {
    if (e.key === 'ArrowLeft') moveLeft = false;
    if (e.key === 'ArrowRight') moveRight = false;
    if (e.key === ' ') shooting = false;
});

// ============== CHUYỂN MÀN HÌNH ==============
function showScreen(id) {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    document.getElementById(id).classList.add('active');
}

function backToMenu() {
    game.running = false;
    updateMenu();
    showScreen('menu');
}

function updateMenu() {
    document.getElementById('menu-coins').innerText = player.coins;
}

// ============== BẮT ĐẦU GAME ==============
function startGame() {
    showScreen('game');
    resizeCanvas();
    game = {
        running: true,
        coins: 0,
        hp: 100,
        bullets: [],
        enemies: [],
        boss: null,
        frame: 0,
        playerX: game.canvasWidth / 2,
        playerY: game.canvasHeight - 50,
        canvasWidth: game.canvasWidth,
        canvasHeight: game.canvasHeight,
        lastShot: 0
    };
    document.getElementById('coins').innerText = 0;
    document.getElementById('hp').innerText = 100;
    gameLoop();
    spawnEnemies();
}

// ============== VÒNG LẶP GAME ==============
function gameLoop() {
    if (!game.running) return;
    
    ctx.clearRect(0, 0, game.canvasWidth, game.canvasHeight);
    
    // Di chuyển người chơi
    if (moveLeft && game.playerX > 20) game.playerX -= 5;
    if (moveRight && game.playerX < game.canvasWidth - 20) game.playerX += 5;
    
    // Tự động bắn khi giữ nút
    if (shooting && game.frame - game.lastShot > 10) {
        game.bullets.push({
            x: game.playerX,
            y: game.playerY,
            god: player.godGun
        });
        game.lastShot = game.frame;
    }
    
    // Vẽ người chơi
    ctx.fillStyle = '#2ed573';
    ctx.fillRect(game.playerX - 20, game.playerY - 20, 40, 40);
    ctx.fillStyle = '#fff';
    ctx.font = '30px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('🧑', game.playerX, game.playerY + 10);
    
    // Vẽ và cập nhật đạn
    for (let i = game.bullets.length - 1; i >= 0; i--) {
        const b = game.bullets[i];
        b.y -= 12;
        
        ctx.fillStyle = b.god ? '#ff0' : '#fff';
        ctx.fillRect(b.x - 3, b.y, 6, 15);
        
        // Xóa đạn ngoài màn hình
        if (b.y < 0) {
            game.bullets.splice(i, 1);
            continue;
        }
        
        // Kiểm tra va chạm với zombie
        for (let j = game.enemies.length - 1; j >= 0; j--) {
            const e = game.enemies[j];
            if (Math.abs(b.x - e.x) < 25 && Math.abs(b.y - e.y) < 25) {
                e.hp -= WEAPONS[player.weapon].damage * (b.god ? 3 : 1);
                game.bullets.splice(i, 1);
                
                if (e.hp <= 0) {
                    game.coins += 20;
                    game.enemies.splice(j, 1);
                    document.getElementById('coins').innerText = game.coins;
                }
                break;
            }
        }
        
        // Kiểm tra va chạm với boss
        if (game.boss && i < game.bullets.length) {
            const b2 = game.bullets[i];
            if (Math.abs(b2.x - game.boss.x) < 60 && Math.abs(b2.y - game.boss.y) < 60) {
                game.boss.hp -= WEAPONS[player.weapon].damage * (b2.god ? 3 : 1);
                game.bullets.splice(i, 1);
                
                if (game.boss.hp <= 0) {
                    game.coins += 20000;
                    document.getElementById('coins').innerText = game.coins;
                    game.boss = null;
                }
            }
        }
    }
    
    // Vẽ zombie
    game.enemies.forEach(e => {
        e.y += 2;
        ctx.fillStyle = '#a55';
        ctx.fillRect(e.x - 20, e.y - 20, 40, 40);
        ctx.fillStyle = '#fff';
        ctx.font = '30px Arial';
        ctx.fillText('🧟', e.x, e.y + 10);
        
        if (e.y > game.canvasHeight) {
            game.hp -= 10;
            e.y = -50;
            e.x = Math.random() * (game.canvasWidth - 40) + 20;
            document.getElementById('hp').innerText = game.hp;
        }
    });
    
    // Vẽ boss
    if (game.boss) {
        game.boss.y += 0.5;
        ctx.fillStyle = '#ff0';
        ctx.font = '60px Arial';
        ctx.fillText('🤖', game.boss.x, game.boss.y + 20);
        ctx.fillStyle = '#fff';
        ctx.font = '14px Arial';
        ctx.fillText('BOSS: ' + game.boss.hp + ' HP', game.boss.x, game.boss.y - 40);
    }
    
    // Sinh boss mỗi 600 frame
    game.frame++;
    if (game.frame % 600 === 0 && !game.boss) {
        game.boss = { x: game.canvasWidth / 2, y: 80, hp: 500 };
    }
    
    // Kiểm tra chết
    if (game.hp <= 0) {
        game.running = false;
        player.coins += game.coins;
        savePlayer();
        document.getElementById('earned-coins').innerText = game.coins;
        showScreen('gameover');
        return;
    }
    
    requestAnimationFrame(gameLoop);
}

function spawnEnemies() {
    if (!game.running) return;
    game.enemies.push({
        x: Math.random() * (game.canvasWidth - 40) + 20,
        y: -30,
        hp: 30
    });
    setTimeout(spawnEnemies, 1000);
}

// ============== CỬA HÀNG ==============
function showShop() {
    document.getElementById('shop-coins').innerText = player.coins;
    const container = document.getElementById('shop-items');
    container.innerHTML = '';
    
    Object.keys(WEAPONS).forEach(key => {
        const w = WEAPONS[key];
        if (w.price === -1) return;
        
        const owned = player.weapons.includes(key);
        const div = document.createElement('div');
        div.className = 'shop-item';
        div.innerHTML = `
            <h3>${w.name}</h3>
            <p>Dame: ${w.damage}</p>
            <p>Giá: ${w.price} xu</p>
            ${owned ? '<button disabled style="background:#57606f">✅ Đã có</button>' : 
              `<button onclick="buyWeapon('${key}')">🛒 MUA</button>`}
        `;
        container.appendChild(div);
    });
    
    showScreen('shop');
}

function buyWeapon(key) {
    const w = WEAPONS[key];
    if (player.coins >= w.price) {
        player.coins -= w.price;
        player.weapons.push(key);
        player.weapon = key;
        savePlayer();
        showShop();
        alert('✅ Mua thành công! Đã trang bị: ' + w.name);
    } else {
        alert('❌ Không đủ xu! Cần thêm ' + (w.price - player.coins) + ' xu nữa');
    }
}

// ============== VƯỢT LINK ==============
function showLinkReward() {
    document.getElementById('link-msg').innerText = '';
    document.getElementById('reward-code').value = '';
    showScreen('link-reward');
}

function goToLink() {
    window.open(MY_LINK4M, '_blank');
    alert('👉 Sau khi xem xong quảng cáo, nhập mã code vào ô bên dưới!');
}

function verifyCode() {
    const code = document.getElementById('reward-code').value.trim().toUpperCase();
    const msg = document.getElementById('link-msg');
    
    if (code === SECRET_CODE) {
        if (player.godGun) {
            msg.innerText = '⚠️ Bạn đã nhận súng này rồi!';
            msg.style.color = '#ffa502';
        } else {
            player.godGun = true;
            player.weapons.push('god_gun');
            player.weapon = 'god_gun';
            savePlayer();
            msg.innerText = '🎉 CHÚC MỪNG! Đã nhận SÚNG THẦN CÔNG!';
            msg.style.color = '#2ed573';
        }
    } else {
        msg.innerText = '❌ Sai mã code!';
        msg.style.color = '#ff4757';
    }
}

// ============== LƯU DỮ LIỆU ==============
function savePlayer() {
    localStorage.setItem('player', JSON.stringify(player));
}

// ============== KHỞI ĐỘNG ==============
updateMenu();

const urlParams = new URLSearchParams(window.location.search);
if (urlParams.get('reward') === 'god_gun' && !player.godGun) {
    player.godGun = true;
    player.weapons.push('god_gun');
    player.weapon = 'god_gun';
    savePlayer();
    alert('🎉 Bạn đã nhận SÚNG THẦN CÔNG!');
}
